// ============================================================
// ROUTES/PAGEROUTES.JS
// Định tuyến các trang HTML (Views)
// ============================================================
const express        = require('express');
const router         = express.Router();
const PageController = require('../controllers/pageController');

// GET /        → Trang khách hàng
router.get('/', PageController.index);

// GET /admin   → Trang quản trị
router.get('/admin', PageController.admin);

module.exports = router;
