// ============================================================
// SERVER.JS - Entry Point (Điểm khởi động ứng dụng)
// Khởi tạo Database async rồi mới bind routes và listen
// ============================================================
const { app, initRoutes } = require('./app');
const { initDatabase }    = require('./config/database');
const fs   = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;

// Đảm bảo thư mục uploads tồn tại
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Khởi động: DB trước → Routes → Listen
(async () => {
  try {
    const db = await initDatabase();   // Khởi tạo SQLite (sql.js async)
    initRoutes(db);                    // Inject db vào models, đăng ký routes

    app.listen(PORT, () => {
      console.log('\n╔════════════════════════════════════════════════╗');
      console.log('║   ☕  COFFEE SHOP MANAGEMENT SYSTEM            ║');
      console.log('║      Kiến trúc MVC | Node.js + SQLite          ║');
      console.log('╠════════════════════════════════════════════════╣');
      console.log(`║  🌐 Trang khách hàng : http://localhost:${PORT}     ║`);
      console.log(`║  📊 Admin Dashboard  : http://localhost:${PORT}/admin║`);
      console.log('╚════════════════════════════════════════════════╝\n');
    });
  } catch (err) {
    console.error('❌ Không thể khởi động server:', err);
    process.exit(1);
  }
})();
