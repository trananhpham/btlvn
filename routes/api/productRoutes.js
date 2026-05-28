// ============================================================
// ROUTES/API/PRODUCTROUTES.JS
// Định tuyến cho các API liên quan đến Sản phẩm
// ============================================================
const express           = require('express');
const router            = express.Router();
const ProductController = require('../../controllers/productController');
const upload            = require('../../middleware/upload');

// GET    /api/products              → Lấy danh sách (hỗ trợ ?category_id=&search=&status=)
router.get('/',    ProductController.getAll);

// GET    /api/stats                 → Thống kê dashboard (đặt trước /:id để không bị override)
// (định nghĩa trong app.js)

// GET    /api/products/:id          → Lấy một sản phẩm
router.get('/:id', ProductController.getById);

// POST   /api/products              → Tạo sản phẩm mới (kèm upload ảnh tùy chọn)
router.post('/', upload.single('image'), ProductController.create);

// PUT    /api/products/:id          → Cập nhật sản phẩm (kèm upload ảnh tùy chọn)
router.put('/:id', upload.single('image'), ProductController.update);

// DELETE /api/products/:id          → Xóa sản phẩm
router.delete('/:id', ProductController.delete);

// PATCH  /api/products/:id/toggle-status → Đổi trạng thái
router.patch('/:id/toggle-status', ProductController.toggleStatus);

module.exports = router;
