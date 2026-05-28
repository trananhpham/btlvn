// ============================================================
// CONTROLLERS/PRODUCTCONTROLLER.JS
// Tầng: Controller - Nhận request, validate, gọi Model, trả response
// ============================================================
const Product = require('../models/Product');

// Helper: kiểm tra dữ liệu sản phẩm
function validateProductInput({ name, price }) {
  const errors = [];
  if (!name || name.trim() === '') {
    errors.push('Tên sản phẩm không được để trống');
  }
  if (!price || isNaN(price) || parseFloat(price) <= 0) {
    errors.push('Giá sản phẩm phải là số và lớn hơn 0');
  }
  return errors;
}

const ProductController = {
  /**
   * GET /api/products
   * Lấy danh sách sản phẩm (hỗ trợ lọc: ?category_id=&search=&status=)
   */
  getAll(req, res) {
    try {
      const { category_id, search, status } = req.query;
      const products = Product.getAll({ category_id, search, status });
      res.json({ success: true, data: products, total: products.length });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * GET /api/products/:id
   * Lấy thông tin một sản phẩm
   */
  getById(req, res) {
    try {
      const product = Product.getById(req.params.id);
      if (!product) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
      }
      res.json({ success: true, data: product });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * POST /api/products
   * Tạo sản phẩm mới (có thể kèm upload ảnh)
   */
  create(req, res) {
    try {
      const { name, price, description, category_id, status, image_url } = req.body;

      // Validation
      const errors = validateProductInput({ name, price });
      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: errors[0], errors });
      }

      // Ưu tiên file upload, nếu không có thì dùng URL nhập tay
      const finalImageUrl = req.file
        ? `/uploads/${req.file.filename}`
        : (image_url || null);

      const validStatus = ['available', 'unavailable'].includes(status) ? status : 'available';

      const product = Product.create({
        name, price, description,
        image_url:   finalImageUrl,
        category_id, status: validStatus
      });

      res.status(201).json({ success: true, data: product, message: 'Thêm sản phẩm thành công' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * PUT /api/products/:id
   * Cập nhật sản phẩm
   */
  update(req, res) {
    try {
      const existing = Product.getById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
      }

      const { name, price, description, category_id, status, image_url } = req.body;

      // Validation
      const errors = validateProductInput({ name, price });
      if (errors.length > 0) {
        return res.status(400).json({ success: false, message: errors[0], errors });
      }

      // Nếu không upload ảnh mới thì giữ nguyên ảnh cũ
      const finalImageUrl = req.file
        ? `/uploads/${req.file.filename}`
        : (image_url || existing.Image_URL);

      const validStatus = ['available', 'unavailable'].includes(status) ? status : existing.Status;

      const product = Product.update(req.params.id, {
        name, price, description,
        image_url:   finalImageUrl,
        category_id, status: validStatus
      });

      res.json({ success: true, data: product, message: 'Cập nhật sản phẩm thành công' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * DELETE /api/products/:id
   * Xóa sản phẩm
   */
  delete(req, res) {
    try {
      const existing = Product.getById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
      }
      Product.delete(req.params.id);
      res.json({ success: true, message: 'Xóa sản phẩm thành công' });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * PATCH /api/products/:id/toggle-status
   * Đổi trạng thái còn hàng / hết hàng
   */
  toggleStatus(req, res) {
    try {
      const existing = Product.getById(req.params.id);
      if (!existing) {
        return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
      }
      const newStatus = Product.toggleStatus(req.params.id);
      res.json({
        success: true,
        data:    { id: req.params.id, status: newStatus },
        message: `Đã chuyển trạng thái sang "${newStatus === 'available' ? 'Còn hàng' : 'Hết hàng'}"`
      });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  /**
   * GET /api/stats
   * Thống kê Dashboard
   */
  getStats(req, res) {
    try {
      const stats = Product.getStats();
      res.json({ success: true, data: stats });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  }
};

module.exports = ProductController;
