const { resolveCollectionNotifications } = require('../utils/collectionNotifications');
const prisma = require('../db');

const getNotifications = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const userId = req.user.userId;
    const notifications = await prisma.notification.findMany({
      where: { user_id: userId },
      orderBy: [{ created_at: 'desc' }, { id: 'desc' }],
      take: 30,
      select: { id: true, content: true, link: true, is_read: true, created_at: true }
    });
    const unreadCount = await prisma.notification.count({ where: { user_id: userId, is_read: false } });
    const resolved = await resolveCollectionNotifications(prisma, notifications, req.user);
    const groupIds = resolved.flatMap(n => /^\/groups\/([1-9]\d*)$/.test(n.link || '') ? [Number(n.link.split('/')[2])] : []);
    const memberships = groupIds.length ? await prisma.groupMember.findMany({ where: { user_id: userId, group_id: { in: groupIds } }, select: { group_id: true } }) : [];
    const allowed = new Set(memberships.map(m => m.group_id));
    res.json({ notifications: resolved.map(n => /^\/groups\/([1-9]\d*)$/.test(n.link || '') && !allowed.has(Number(n.link.split('/')[2])) ? { ...n, content: 'Thông báo từ một nhóm bạn không còn truy cập được.', link: null } : n), unreadCount });
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

const markAllRead = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const userId = req.user.userId;
    await prisma.notification.updateMany({ where: { user_id: userId, is_read: false }, data: { is_read: true } });
    res.json({ message: "Đã đánh dấu tất cả đã đọc" });
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

module.exports = { getNotifications, markAllRead };
