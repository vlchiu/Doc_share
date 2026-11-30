const prisma = require('../db');
const { readableWhere, publicDocument } = require('../utils/documentAccess');
const fail = (status, message) => Object.assign(new Error(message), { status });
const idOf = value => {
  if (!/^[1-9]\d*$/.test(String(value)) || Number(value) > 2147483647) throw fail(400, 'ID không hợp lệ.');
  return Number(value);
};
const endpoint = fn => async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try { res.json(await fn(req)); }
  catch (e) { res.status(e.status || 503).json({ message: e.status ? e.message : 'Chưa thể xử lý nhóm học tập. Vui lòng thử lại.' }); }
};
const person = { id: true, name: true, avatar_url: true };
const staff = member => ['OWNER', 'MANAGER'].includes(member.role);
const requireStaff = member => { if (!staff(member)) throw fail(403, 'Chỉ chủ nhóm hoặc quản lý được thực hiện thao tác này.'); };
function fields(body) {
  if (typeof body?.name !== 'string' || !body.name.trim() || body.name.trim().length > 120 || (body.description != null && (typeof body.description !== 'string' || body.description.length > 2000))) throw fail(400, 'Tên tối đa 120 ký tự và mô tả tối đa 2000 ký tự.');
  return { name: body.name.trim(), description: body.description?.trim() || '' };
}
async function groupLock(tx, id) {
  await tx.$queryRaw`SELECT id FROM "StudyGroup" WHERE id = ${id} FOR UPDATE`;
  const group = await tx.studyGroup.findUnique({ where: { id } });
  if (!group) throw fail(404, 'Không tìm thấy nhóm.');
  return group;
}
function inGroup(req, fn) {
  const id = idOf(req.params.id);
  return prisma.$transaction(async tx => {
    const group = await groupLock(tx, id);
    const member = await tx.groupMember.findUnique({ where: { group_id_user_id: { group_id: id, user_id: req.user.userId } } });
    if (!member) throw fail(404, 'Không tìm thấy nhóm hoặc bạn không còn là thành viên.');
    return fn(tx, group, member);
  });
}
async function notify(tx, groupId, actor, content) {
  const members = await tx.groupMember.findMany({ where: { group_id: groupId, user_id: { not: actor }, user: { is_active: true, is_email_verified: true } }, select: { user_id: true } });
  if (members.length) await tx.notification.createMany({ data: members.map(({ user_id }) => ({ user_id, content, link: `/groups/${groupId}` })) });
}
exports.list = endpoint(req => prisma.studyGroup.findMany({
  where: { members: { some: { user_id: req.user.userId } } }, orderBy: { updated_at: 'desc' },
  include: { members: { where: { user_id: req.user.userId }, select: { role: true } }, _count: { select: { members: true } } },
}));
exports.create = endpoint(async req => {
  const data = fields(req.body);
  return prisma.studyGroup.create({ data: { ...data, owner_id: req.user.userId, members: { create: { user_id: req.user.userId, role: 'OWNER' } } } });
});
exports.read = endpoint(req => inGroup(req, async (tx, group, member) => ({
  ...group, role: member.role, viewer_id: req.user.userId, members: await tx.groupMember.findMany({ where: { group_id: group.id }, include: { user: { select: person } }, orderBy: [{ joined_at: 'asc' }, { user_id: 'asc' }] }),
  invitations: staff(member) ? await tx.groupInvitation.findMany({ where: { group_id: group.id, status: 'PENDING', expires_at: { gt: new Date() } }, include: { user: { select: person } }, orderBy: { created_at: 'desc' } }) : [],
})));
exports.update = endpoint(req => inGroup(req, async (tx, group, member) => {
  requireStaff(member);
  return tx.studyGroup.update({ where: { id: group.id }, data: fields(req.body) });
}));
exports.remove = endpoint(req => inGroup(req, async (tx, group, member) => {
  if (member.role !== 'OWNER') throw fail(403, 'Chỉ chủ nhóm được xóa nhóm.');
  await tx.studyGroup.delete({ where: { id: group.id } });
  return { message: 'Đã xóa nhóm; tài liệu gốc được giữ lại.' };
}));
exports.invitations = endpoint(req => prisma.groupInvitation.findMany({
  where: { user_id: req.user.userId, status: 'PENDING', expires_at: { gt: new Date() } },
  include: { group: { select: { id: true, name: true, description: true } }, inviter: { select: person } }, orderBy: { created_at: 'desc' },
}));
exports.invite = endpoint(req => inGroup(req, async (tx, group, member) => {
  requireStaff(member);
  const email = req.body?.email;
  if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw fail(400, 'Nhập email tài khoản cần mời.');
  const user = await tx.user.findFirst({ where: { email: { equals: email.trim(), mode: 'insensitive' }, is_active: true, is_email_verified: true }, select: person });
  if (!user) throw fail(404, 'Không tìm thấy tài khoản đã xác thực có thể mời.');
  const key = { group_id: group.id, user_id: user.id };
  if (await tx.groupMember.findUnique({ where: { group_id_user_id: key } })) throw fail(409, 'Người này đã là thành viên.');
  const old = await tx.groupInvitation.findUnique({ where: { group_id_user_id: key } });
  if (old?.status === 'PENDING' && old.expires_at > new Date()) return { message: 'Lời mời đang chờ phản hồi.' };
  await tx.groupInvitation.upsert({ where: { group_id_user_id: key }, create: { ...key, invited_by: req.user.userId, expires_at: new Date(Date.now() + 7 * 86400000) }, update: { invited_by: req.user.userId, status: 'PENDING', expires_at: new Date(Date.now() + 7 * 86400000), created_at: new Date() } });
  await tx.notification.create({ data: { user_id: user.id, content: 'Bạn có lời mời tham gia nhóm học tập. Mở danh sách lời mời để phản hồi.', link: '/groups?tab=invitations' } });
  return { message: 'Đã gửi lời mời trong ứng dụng (hiệu lực 7 ngày).' };
}));
exports.respond = endpoint(async req => {
  const id = idOf(req.params.invitationId);
  const action = req.body?.action;
  if (!['accept', 'decline'].includes(action)) throw fail(400, 'Phản hồi không hợp lệ.');
  return prisma.$transaction(async tx => {
    const initial = await tx.groupInvitation.findFirst({ where: { id, user_id: req.user.userId } });
    if (!initial) throw fail(404, 'Không tìm thấy lời mời.');
    await groupLock(tx, initial.group_id);
    const invite = await tx.groupInvitation.findUnique({ where: { id } });
    if (!invite || invite.status !== 'PENDING' || invite.expires_at <= new Date()) throw fail(409, 'Lời mời đã xử lý, thu hồi hoặc hết hạn.');
    await tx.groupInvitation.update({ where: { id }, data: { status: action === 'accept' ? 'ACCEPTED' : 'DECLINED' } });
    if (action === 'accept') {
      await tx.groupMember.upsert({ where: { group_id_user_id: { group_id: invite.group_id, user_id: req.user.userId } }, create: { group_id: invite.group_id, user_id: req.user.userId }, update: {} });
      await notify(tx, invite.group_id, req.user.userId, 'Nhóm học tập có thành viên mới.');
    }
    return { group_id: invite.group_id, message: action === 'accept' ? 'Đã tham gia nhóm.' : 'Đã từ chối lời mời.' };
  });
});
exports.cancelInvite = endpoint(req => inGroup(req, async (tx, group, member) => {
  requireStaff(member);
  await tx.groupInvitation.updateMany({ where: { id: idOf(req.params.invitationId), group_id: group.id, status: 'PENDING' }, data: { status: 'CANCELLED' } });
  return { message: 'Đã thu hồi lời mời.' };
}));
exports.changeRole = endpoint(req => inGroup(req, async (tx, group, member) => {
  if (member.role !== 'OWNER') throw fail(403, 'Chỉ chủ nhóm được phân quyền.');
  const userId = idOf(req.params.userId);
  if (userId === group.owner_id || !['MANAGER', 'MEMBER'].includes(req.body?.role)) throw fail(400, 'Vai trò không hợp lệ.');
  const changed = await tx.groupMember.updateMany({ where: { group_id: group.id, user_id: userId }, data: { role: req.body.role } });
  if (!changed.count) throw fail(404, 'Không tìm thấy thành viên.');
  await tx.notification.create({ data: { user_id: userId, content: 'Vai trò của bạn trong nhóm học tập vừa được cập nhật.', link: `/groups/${group.id}` } });
  return { message: 'Đã cập nhật vai trò.' };
}));
exports.transfer = endpoint(req => inGroup(req, async (tx, group, member) => {
  if (member.role !== 'OWNER') throw fail(403, 'Chỉ chủ nhóm được chuyển quyền.');
  const userId = idOf(req.body?.user_id);
  const target = await tx.groupMember.findUnique({ where: { group_id_user_id: { group_id: group.id, user_id: userId } } });
  if (!target || userId === group.owner_id) throw fail(400, 'Chọn thành viên khác trong nhóm.');
  await tx.groupMember.update({ where: { group_id_user_id: { group_id: group.id, user_id: group.owner_id } }, data: { role: 'MEMBER' } });
  await tx.groupMember.update({ where: { group_id_user_id: { group_id: group.id, user_id: userId } }, data: { role: 'OWNER' } });
  await tx.studyGroup.update({ where: { id: group.id }, data: { owner_id: userId } });
  await notify(tx, group.id, req.user.userId, 'Nhóm học tập đã chuyển chủ nhóm.');
  return { message: 'Đã chuyển quyền chủ nhóm.' };
}));
exports.removeMember = endpoint(req => inGroup(req, async (tx, group, member) => {
  const userId = idOf(req.params.userId);
  const target = await tx.groupMember.findUnique({ where: { group_id_user_id: { group_id: group.id, user_id: userId } } });
  if (!target) return { message: 'Thành viên không còn trong nhóm.' };
  if (target.role === 'OWNER') throw fail(400, 'Chủ nhóm cần chuyển quyền trước khi rời nhóm.');
  if (userId !== req.user.userId && !(member.role === 'OWNER' || (member.role === 'MANAGER' && target.role === 'MEMBER'))) throw fail(403, 'Bạn không được xóa thành viên này.');
  // Owner-authorized grants expire when their author leaves; public bookmarks can remain.
  await tx.groupDocument.deleteMany({ where: { group_id: group.id, shared_by: userId, owner_grant: true } });
  await tx.groupMember.delete({ where: { group_id_user_id: { group_id: group.id, user_id: userId } } });
  await tx.groupInvitation.updateMany({ where: { group_id: group.id, OR: [{ user_id: userId }, { invited_by: userId }], status: 'PENDING' }, data: { status: 'CANCELLED' } });
  await tx.notification.create({ data: { user_id: userId, content: 'Bạn đã rời hoặc được đưa ra khỏi một nhóm học tập.', link: '/groups' } });
  return { message: userId === req.user.userId ? 'Đã rời nhóm.' : 'Đã đưa thành viên ra khỏi nhóm.' };
}));
exports.documents = endpoint(req => inGroup(req, async (tx, group) => {
  const rows = await tx.groupDocument.findMany({ where: { group_id: group.id, document: readableWhere(req.user) }, include: { document: { include: { user: { select: person }, category: true } } }, orderBy: { created_at: 'desc' } });
  return rows.map(row => ({ ...row, document: publicDocument(row.document) }));
}));
exports.share = endpoint(req => inGroup(req, async (tx, group) => {
  const documentId = idOf(req.body?.document_id);
  const doc = await tx.document.findUnique({ where: { id: documentId } });
  if (!doc || doc.deleted_at || doc.removed_by_admin || doc.status !== 'APPROVED' || (doc.visibility === 'PRIVATE' && doc.user_id !== req.user.userId)) throw fail(403, 'Chỉ chia sẻ tài liệu đã duyệt: tài liệu công khai hoặc tài liệu riêng tư của chính bạn.');
  const key = { group_id: group.id, document_id: documentId };
  const old = await tx.groupDocument.findUnique({ where: { group_id_document_id: key } });
  const own = doc.user_id === req.user.userId;
  if (old && (!own || old.owner_grant)) return { message: 'Tài liệu đã có trong nhóm.' };
  await tx.groupDocument.upsert({ where: { group_id_document_id: key }, create: { ...key, shared_by: req.user.userId, owner_grant: own }, update: { shared_by: req.user.userId, owner_grant: own } });
  await notify(tx, group.id, req.user.userId, 'Nhóm học tập vừa được chia sẻ thêm tài liệu.');
  return { message: 'Đã chia sẻ tài liệu vào nhóm.' };
}));
exports.unshare = endpoint(req => inGroup(req, async (tx, group, member) => {
  const documentId = idOf(req.params.documentId);
  const share = await tx.groupDocument.findUnique({ where: { group_id_document_id: { group_id: group.id, document_id: documentId } } });
  if (share && !staff(member) && share.shared_by !== req.user.userId) throw fail(403, 'Chỉ người chia sẻ hoặc quản lý được gỡ tài liệu.');
  await tx.groupDocument.deleteMany({ where: { group_id: group.id, document_id: documentId } });
  return { message: 'Đã gỡ liên kết khỏi nhóm và các bộ của nhóm. Tài liệu gốc được giữ lại.' };
}));
exports.collections = endpoint(req => inGroup(req, async (tx, group, member) => {
  const rows = await tx.groupCollection.findMany({ where: { group_id: group.id }, include: { items: { where: { share: { document: readableWhere(req.user) } }, include: { share: { include: { document: { include: { user: { select: person } } } } } }, orderBy: { created_at: 'asc' } } }, orderBy: { id: 'desc' } });
  return rows.map(row => ({ ...row, can_manage: staff(member) || row.created_by === req.user.userId, items: row.items.map(i => publicDocument(i.share.document)) }));
}));
exports.createCollection = endpoint(req => inGroup(req, async (tx, group) => {
  const result = await tx.groupCollection.create({ data: { ...fields(req.body), group_id: group.id, created_by: req.user.userId } });
  await notify(tx, group.id, req.user.userId, 'Nhóm học tập có bộ sưu tập mới.');
  return result;
}));
async function managedCollection(tx, group, member, req) {
  const collection = await tx.groupCollection.findFirst({ where: { id: idOf(req.params.collectionId), group_id: group.id } });
  if (!collection) throw fail(404, 'Không tìm thấy bộ sưu tập của nhóm.');
  if (!staff(member) && collection.created_by !== req.user.userId) throw fail(403, 'Chỉ người tạo bộ hoặc quản lý nhóm được chỉnh sửa.');
  return collection;
}
exports.updateCollection = endpoint(req => inGroup(req, async (tx, group, member) => {
  const c = await managedCollection(tx, group, member, req);
  return tx.groupCollection.update({ where: { id: c.id }, data: fields(req.body) });
}));
exports.deleteCollection = endpoint(req => inGroup(req, async (tx, group, member) => {
  const c = await managedCollection(tx, group, member, req);
  await tx.groupCollection.delete({ where: { id: c.id } });
  return { message: 'Đã xóa bộ; tài liệu của nhóm được giữ lại.' };
}));
exports.addCollectionItem = endpoint(req => inGroup(req, async (tx, group, member) => {
  const c = await managedCollection(tx, group, member, req), documentId = idOf(req.body?.document_id);
  const share = await tx.groupDocument.findFirst({ where: { group_id: group.id, document_id: documentId, document: readableWhere(req.user) } });
  if (!share) throw fail(404, 'Tài liệu phải được chia sẻ vào nhóm và có quyền xem.');
  const key = { collection_id: c.id, document_id: documentId };
  if (!await tx.groupCollectionItem.findUnique({ where: { collection_id_document_id: key } })) {
    await tx.groupCollectionItem.create({ data: { ...key, group_id: group.id } });
    await notify(tx, group.id, req.user.userId, 'Bộ sưu tập của nhóm vừa được thêm tài liệu.');
  }
  return { message: 'Đã thêm vào bộ của nhóm.' };
}));
exports.removeCollectionItem = endpoint(req => inGroup(req, async (tx, group, member) => {
  const c = await managedCollection(tx, group, member, req);
  await tx.groupCollectionItem.deleteMany({ where: { collection_id: c.id, document_id: idOf(req.params.documentId) } });
  return { message: 'Đã bỏ tài liệu khỏi bộ.' };
}));
exports.posts = endpoint(req => inGroup(req, async (tx, group) => {
  const page = req.query.page ? idOf(req.query.page) : 1;
  if (page > 10000) throw fail(400, 'Trang vượt giới hạn.');
  const where = { group_id: group.id };
  const rows = await tx.groupPost.findMany({ where, include: { user: { select: person } }, orderBy: { id: 'desc' }, skip: (page - 1) * 20, take: 20 });
  return { posts: rows, page, totalPages: Math.max(1, Math.ceil(await tx.groupPost.count({ where }) / 20)) };
}));
exports.post = endpoint(req => inGroup(req, async (tx, group) => {
  const content = req.body?.content, requestId = req.body?.request_id;
  if (typeof content !== 'string' || !content.trim() || content.length > 4000 || typeof requestId !== 'string' || !/^[a-zA-Z0-9-]{8,80}$/.test(requestId)) throw fail(400, 'Nội dung từ 1 đến 4000 ký tự và mã yêu cầu hợp lệ.');
  const key = { group_id: group.id, user_id: req.user.userId, request_id: requestId };
  const old = await tx.groupPost.findUnique({ where: { group_id_user_id_request_id: key } });
  if (old) { if (old.content !== content.trim()) throw fail(409, 'Mã yêu cầu đã dùng cho nội dung khác.'); return old; }
  const result = await tx.groupPost.create({ data: { ...key, content: content.trim() } });
  await notify(tx, group.id, req.user.userId, 'Nhóm học tập có thảo luận mới.');
  return result;
}));
exports.deletePost = endpoint(req => inGroup(req, async (tx, group, member) => {
  const post = await tx.groupPost.findFirst({ where: { id: idOf(req.params.postId), group_id: group.id } });
  if (post && !staff(member) && post.user_id !== req.user.userId) throw fail(403, 'Bạn không được xóa thảo luận này.');
  await tx.groupPost.deleteMany({ where: { id: idOf(req.params.postId), group_id: group.id } });
  return { message: 'Đã xóa thảo luận.' };
}));
