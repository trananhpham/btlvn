// ============================================================
// CONTROLLERS/CATEGORYCONTROLLER.JS
// Tầng: Controller - Nhận request, gọi Model, trả response
// ============================================================
const Category = require('../models/Category');

const CategoryController = {
  /**
   * GET /api/categories
   * Lấy tất cả danh mục
   */
  getAll(req, res) {
    try {
      const categories = Category.getAll();
      res.json({ success: true, data: categories });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * GET /api/categories/:id
   * Lấy một danh mục theo Id
   */
  getById(req, res) {
    try {
      const category = Category.getById(req.params.id);
      if (!category) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });
      }
      res.json({ success: true, data: category });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * POST /api/categories
   * Tạo danh mục mới
   */
  create(req, res) {
    try {
      const { name, description } = req.body;

      // Validation
      if (!name || name.trim() === '') {
        return res.status(400).json({ success: false, message: 'Tên danh mục không được để trống' });
      }

      const category = Category.create({ name, description });
      res.status(201).json({ success: true, data: category, message: 'Tạo danh mục thành công' });
    } catch (err) {
      if (err.message.includes('UNIQUE')) {
        return res.status(400).json({ success: false, message: 'Tên danh mục đã tồn tại' });
      }
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * PUT /api/categories/:id
   * Cập nhật danh mục
   */
  update(req, res) {
    try {
      const existing = Category.getById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });
      }

      const { name, description } = req.body;
      if (!name || name.trim() === '') {
        return res.status(400).json({ success: false, message: 'Tên danh mục không được để trống' });
      }

      const updated = Category.update(req.params.id, { name, description });
      res.json({ success: true, data: updated, message: 'Cập nhật danh mục thành công' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * DELETE /api/categories/:id
   * Xóa danh mục
   */
  delete(req, res) {
    try {
      const existing = Category.getById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });
      }
      Category.delete(req.params.id);
      res.json({ success: true, message: 'Xóa danh mục thành công' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};

module.exports = CategoryController;
