const prisma = require('../db');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const person = { id: true, name: true, avatar_url: true, role: true, is_active: true, is_email_verified: true };
const member = userId => ({ OR: [{ low_id: userId }, { high_id: userId }] });
const fail = (status, message) => Object.assign(new Error(message), { status });
const wrap = action => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try { await action(req, res); }
  catch (e) { res.status(e.status || 503).json({ message: e.status ? e.message : 'Chưa thể xử lý tin nhắn. Vui lòng thử lại.' }); }
};
function number(value, fallback) {
  if (value === undefined) return fallback;
  if (!/^[1-9]\d*$/.test(String(value)) || !Number.isSafeInteger(Number(value))) throw fail(400, 'Tham số không hợp lệ.');
  return Number(value);
}
function publicPerson(user) {
  return { id: user.id, name: user.name, avatar_url: user.avatar_url, role: user.role,
    available: user.is_active && user.is_email_verified };
}
async function owned(req, db = prisma, lock = false) {
  if (!UUID.test(req.params.id || '')) throw fail(400, 'Mã hội thoại không hợp lệ.');
  // Lock only the caller's thread, including for concurrent send/read operations.
  if (lock) await db.$queryRaw`SELECT id FROM "DirectThread" WHERE id = ${req.params.id} AND (low_id = ${req.user.userId} OR high_id = ${req.user.userId}) FOR UPDATE`;
  const thread = await db.directThread.findFirst({ where: { id: req.params.id, ...member(req.user.userId) }, include: { low: { select: person }, high: { select: person } } });
  if (!thread) throw fail(404, 'Không tìm thấy hội thoại.');
  return thread;
}
function view(thread, userId) {
  const peer = thread.low_id === userId ? thread.high : thread.low;
  return { id: thread.id, peer: publicPerson(peer), updated_at: thread.updated_at };
}
exports.people = wrap(async (req, res) => {
  const q = req.query.q ?? '';
  if (typeof q !== 'string' || q.length > 100) throw fail(400, 'Tên tìm kiếm tối đa 100 ký tự.');
  const admins = req.query.admin === '1';
  if (!admins && q.trim().length < 2) return res.json({ users: [] });
  const users = await prisma.user.findMany({ where: { id: { not: req.user.userId }, is_active: true, is_email_verified: true,
    ...(admins ? { role: 'ADMIN' } : {}), ...(q.trim() ? { name: { contains: q.trim(), mode: 'insensitive' } } : {}),
  }, select: person, orderBy: [{ name: 'asc' }, { id: 'asc' }], take: 20 });
  res.json({ users: users.map(publicPerson) });
});
exports.open = wrap(async (req, res) => {
  const peerId = number(req.body?.recipientId);
  if (!peerId || peerId === req.user.userId) throw fail(400, 'Hãy chọn người khác để nhắn tin.');
  const peer = await prisma.user.findFirst({ where: { id: peerId, is_active: true, is_email_verified: true }, select: person });
  if (!peer) throw fail(404, 'Người nhận hiện không khả dụng.');
  const low_id = Math.min(peerId, req.user.userId), high_id = Math.max(peerId, req.user.userId);
  const thread = await prisma.directThread.upsert({ where: { low_id_high_id: { low_id, high_id } }, create: { low_id, high_id }, update: {}, select: { id: true, updated_at: true } });
  res.json({ ...thread, peer: publicPerson(peer) });
});
exports.list = wrap(async (req, res) => {
  const page = number(req.query.page, 1);
  if (page > 10000) throw fail(400, 'Trang vượt giới hạn.');
  const rows = await prisma.directThread.findMany({ where: member(req.user.userId), include: {
    low: { select: person }, high: { select: person }, messages: { orderBy: { id: 'desc' }, take: 1 },
  }, orderBy: [{ updated_at: 'desc' }, { id: 'desc' }], take: 31, skip: (page - 1) * 30 });
  const threads = await Promise.all(rows.slice(0, 30).map(async row => ({ ...view(row, req.user.userId),
    lastMessage: row.messages[0] || null,
    unreadCount: await prisma.directMessage.count({ where: { thread_id: row.id, sender_id: { not: req.user.userId },
      id: { gt: row.low_id === req.user.userId ? row.low_read_id : row.high_read_id } } }),
  })));
  res.json({ threads, hasMore: rows.length > 30, viewerId: req.user.userId });
});
exports.unread = wrap(async (req, res) => {
  const [result] = await prisma.$queryRaw`SELECT count(*)::int AS count FROM "DirectMessage" m JOIN "DirectThread" t ON t.id = m.thread_id
    WHERE m.sender_id <> ${req.user.userId} AND ((t.low_id = ${req.user.userId} AND m.id > t.low_read_id) OR (t.high_id = ${req.user.userId} AND m.id > t.high_read_id))`;
  res.json({ count: result.count });
});
exports.messages = wrap(async (req, res) => {
  const thread = await owned(req);
  const before = number(req.query.before), after = req.query.after === '0' ? 0 : number(req.query.after);
  const hasAfter = after !== undefined;
  if (before && hasAfter) throw fail(400, 'Chỉ chọn một hướng tải tin nhắn.');
  const rows = await prisma.directMessage.findMany({ where: { thread_id: thread.id,
    ...(before ? { id: { lt: before } } : hasAfter ? { id: { gt: after } } : {}),
  }, orderBy: { id: hasAfter ? 'asc' : 'desc' }, take: 51 });
  const messages = rows.slice(0, 50);
  res.json({ thread: view(thread, req.user.userId), viewerId: req.user.userId,
    messages: hasAfter ? messages : messages.reverse(), hasMore: rows.length > 50 });
});
exports.send = wrap(async (req, res) => {
  const { content, requestId } = req.body || {};
  if (typeof content !== 'string' || !content.trim() || content.length > 4000 || !UUID.test(requestId || '')) throw fail(400, 'Tin nhắn cần từ 1 đến 4000 ký tự và mã gửi hợp lệ.');
  const message = await prisma.$transaction(async tx => {
    const thread = await owned(req, tx, true);
    const peer = thread.low_id === req.user.userId ? thread.high : thread.low;
    if (!peer.is_active || !peer.is_email_verified) throw fail(403, 'Người nhận hiện không thể nhận tin nhắn.');
    const previous = await tx.directMessage.findUnique({ where: { thread_id_sender_id_request_id: {
      thread_id: thread.id, sender_id: req.user.userId, request_id: requestId,
    } } });
    if (previous) {
      if (previous.content !== content.trim()) throw fail(409, 'Mã gửi đã dùng cho nội dung khác.');
      return previous;
    }
    const row = await tx.directMessage.create({ data: { thread_id: thread.id, sender_id: req.user.userId, request_id: requestId, content: content.trim() } });
    await tx.directThread.update({ where: { id: thread.id }, data: { updated_at: new Date() } });
    return row;
  });
  res.json({ message });
});
exports.read = wrap(async (req, res) => {
  const through = number(req.body?.throughId);
  if (!through) throw fail(400, 'Thiếu mốc tin nhắn đã đọc.');
  await prisma.$transaction(async tx => {
    const thread = await owned(req, tx, true);
    const message = await tx.directMessage.findFirst({ where: { id: through, thread_id: thread.id } });
    if (!message) throw fail(400, 'Mốc tin nhắn không thuộc hội thoại.');
    const field = thread.low_id === req.user.userId ? 'low_read_id' : 'high_read_id';
    await tx.directThread.update({ where: { id: thread.id }, data: { [field]: Math.max(thread[field], through) } });
  });
  res.json({ message: 'Đã cập nhật trạng thái đọc.' });
});
