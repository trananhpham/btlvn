// ============================================================
// ROUTES/API/CATEGORYROUTES.JS
// Định tuyến cho các API liên quan đến Danh mục
// ============================================================
const express            = require('express');
const router             = express.Router();
const CategoryController = require('../../controllers/categoryController');

// GET    /api/categories        → Lấy tất cả danh mục
router.get('/',    CategoryController.getAll);

// GET    /api/categories/:id    → Lấy một danh mục
router.get('/:id', CategoryController.getById);

// POST   /api/categories        → Tạo danh mục mới
router.post('/',   CategoryController.create);

// PUT    /api/categories/:id    → Cập nhật danh mục
router.put('/:id', CategoryController.update);

// DELETE /api/categories/:id    → Xóa danh mục
router.delete('/:id', CategoryController.delete);

module.exports = router;
