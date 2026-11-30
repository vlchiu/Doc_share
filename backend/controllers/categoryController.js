const prisma = require('../db');

const getCategories = async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { documents: { where: { status: 'APPROVED', visibility: 'PUBLIC', deleted_at: null, removed_by_admin: false } } } } },
      orderBy: { id: 'asc' }
    });
    res.status(200).json(categories);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

const createCategory = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: "Không có quyền" });
    const { name, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: "Tên danh mục không được để trống" });

    const existing = await prisma.category.findFirst({ where: { name: { equals: name.trim(), mode: 'insensitive' } } });
    if (existing) return res.status(400).json({ message: "Danh mục này đã tồn tại" });

    const cat = await prisma.category.create({ data: { name: name.trim(), description: description?.trim() || null } });
    res.status(201).json(cat);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

const updateCategory = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: "Không có quyền" });
    const { id } = req.params;
    const { name, description } = req.body;
    if (!name?.trim()) return res.status(400).json({ message: "Tên danh mục không được để trống" });

    const existing = await prisma.category.findUnique({ where: { id: parseInt(id) } });
    if (!existing) return res.status(404).json({ message: "Không tìm thấy danh mục" });

    const cat = await prisma.category.update({
      where: { id: parseInt(id) },
      data: { name: name.trim(), description: description?.trim() || null }
    });
    res.json(cat);
  } catch (error) {
    res.status(500).json({ message: "Lỗi server" });
  }
};

const deleteCategory = async (req, res) => {
  try {
    if (req.user.role !== 'ADMIN') return res.status(403).json({ message: "Không có quyền" });
    const { id } = req.params;
    const count = await prisma.document.count({ where: { category_id: parseInt(id) } });
    if (count > 0) return res.status(400).json({ message: `Không thể xóa — danh mục đang có ${count} tài liệu, bao gồm tài liệu trong thùng rác.` });

    await prisma.category.delete({ where: { id: parseInt(id) } });
    res.json({ message: "Đã xóa danh mục" });
  } catch (error) {
    if (error.code === 'P2003') return res.status(409).json({ message: 'Danh mục vẫn đang được tài liệu sử dụng. Vui lòng tải lại danh sách.' });
    res.status(500).json({ message: "Lỗi server" });
  }
};

module.exports = { getCategories, createCategory, updateCategory, deleteCategory };
