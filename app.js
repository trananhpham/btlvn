// ============================================================
// APP.JS - Cấu hình Express Application
// Đây là nơi gắn kết tất cả middleware và routes
// ============================================================
const express        = require('express');
const path           = require('path');

const app = express();

// ============================================================
// MIDDLEWARE TOÀN CỤC
// ============================================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// ============================================================
// Hàm khởi tạo routes (gọi SAU khi db đã sẵn sàng)
// ============================================================
function initRoutes(db) {
  // Inject db vào Models
  const Product  = require('./models/Product');
  const Category = require('./models/Category');
  Product.setDb(db);
  Category.setDb(db);

  // Load Controllers & Routes
  const productRoutes     = require('./routes/api/productRoutes');
  const categoryRoutes    = require('./routes/api/categoryRoutes');
  const pageRoutes        = require('./routes/pageRoutes');
  const ProductController = require('./controllers/productController');

  // API Routes
  app.use('/api/products',   productRoutes);
  app.use('/api/categories', categoryRoutes);
  app.get('/api/stats',      ProductController.getStats);

  // Page Routes (Views)
  app.use('/', pageRoutes);

  // ── Xử lý lỗi toàn cục ──
  app.use((req, res) => {
    res.status(404).json({ success: false, message: `Không tìm thấy route: ${req.method} ${req.url}` });
  });

  app.use((err, req, res, next) => {
    console.error('❌ Server Error:', err.message);
    res.status(500).json({ success: false, message: err.message || 'Lỗi server nội bộ' });
  });
}

module.exports = { app, initRoutes };
