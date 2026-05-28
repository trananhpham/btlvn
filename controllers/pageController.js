// ============================================================
// CONTROLLERS/PAGECONTROLLER.JS
// Tầng: Controller - Phục vụ các trang HTML (Views)
// ============================================================
const path = require('path');

const PageController = {
  /**
   * GET /
   * Trang khách hàng - Product Showcase
   */
  index(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
  },

  /**
   * GET /admin
   * Trang quản trị - Admin Dashboard
   */
  admin(req, res) {
    res.sendFile(path.join(__dirname, '..', 'public', 'admin.html'));
  }
};

module.exports = PageController;
