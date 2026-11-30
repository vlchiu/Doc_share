const prisma = require('../db');
const { publicDocument } = require('../utils/documentAccess');
exports.update = async (req, res) => {
  if (!['PUBLIC', 'PRIVATE'].includes(req.body?.visibility)) return res.status(400).json({ message: 'Quyền hiển thị không hợp lệ.' });
  try {
    const doc = req.document;
    if (doc.user_id !== req.user.userId) return res.status(403).json({ message: 'Chỉ chủ tài liệu được đổi quyền hiển thị.' });
    const result = await prisma.$transaction(async tx => {
      const changed = await tx.document.updateMany({ where: { id: doc.id, user_id: req.user.userId, content_version: doc.content_version, deleted_at: null, removed_by_admin: false }, data: { visibility: req.body.visibility, content_version: { increment: 1 } } });
      if (!changed.count) return null;
      if (req.body.visibility === 'PRIVATE') await tx.notification.updateMany({ where: { link: `/documents/${doc.id}`, user_id: { not: doc.user_id } }, data: { content: 'Thông tin tài liệu đã thay đổi. Quyền xem được kiểm tra khi mở.' } });
      return tx.document.findUnique({ where: { id: doc.id } });
    });
    if (!result) return res.status(409).json({ message: 'Tài liệu đã thay đổi. Vui lòng tải lại.' });
    res.json({ message: 'Đã cập nhật quyền hiển thị.', document: publicDocument(result) });
  } catch { res.status(503).json({ message: 'Chưa cập nhật được quyền tài liệu.' }); }
};
