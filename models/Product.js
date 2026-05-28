// ============================================================
// MODELS/PRODUCT.JS - Model tầng CSDL cho sản phẩm
// Tầng: Model (chỉ chứa các truy vấn SQL thuần túy)
// ============================================================
let db; // db instance được inject từ app.js

const SELECT_WITH_CATEGORY = `
  SELECT p.*,
         c.Name AS Category_Name
  FROM   Products p
  LEFT JOIN Categories c ON p.Category_Id = c.Id
`;

const Product = {
  /** Inject db instance (gọi 1 lần khi khởi động) */
  setDb(instance) { db = instance; },

  /**
   * Lấy tất cả sản phẩm (có thể lọc)
   * @param {object} filters - { category_id, search, status }
   */
  getAll({ category_id, search, status } = {}) {
    let query  = SELECT_WITH_CATEGORY + ' WHERE 1=1';
    const params = [];

    if (category_id) {
      query += ' AND p.Category_Id = ?';
      params.push(parseInt(category_id));
    }
    if (search) {
      query += ' AND (p.Name LIKE ? OR p.Description LIKE ?)';
      params.push(`%${search}%`, `%${search}%`);
    }
    if (status) {
      query += ' AND p.Status = ?';
      params.push(status);
    }

    query += ' ORDER BY p.Created_At DESC';
    return db.all(query, params);
  },

  /** Lấy một sản phẩm theo Id */
  getById(id) {
    return db.get(SELECT_WITH_CATEGORY + ' WHERE p.Id = ?', [id]);
  },

  /** Tạo sản phẩm mới */
  create({ name, price, description, image_url, category_id, status }) {
    const result = db.run(
      `INSERT INTO Products (Name, Price, Description, Image_URL, Category_Id, Status)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        parseFloat(price),
        description  || null,
        image_url    || null,
        category_id ? parseInt(category_id) : null,
        status       || 'available'
      ]
    );
    return this.getById(result.lastInsertRowid);
  },

  /** Cập nhật sản phẩm */
  update(id, { name, price, description, image_url, category_id, status }) {
    db.run(
      `UPDATE Products
       SET Name = ?, Price = ?, Description = ?, Image_URL = ?,
           Category_Id = ?, Status = ?
       WHERE Id = ?`,
      [
        name.trim(),
        parseFloat(price),
        description  || null,
        image_url    || null,
        category_id ? parseInt(category_id) : null,
        status       || 'available',
        id
      ]
    );
    return this.getById(id);
  },

  /** Xóa sản phẩm theo Id */
  delete(id) {
    return db.run('DELETE FROM Products WHERE Id = ?', [id]);
  },

  /** Đổi trạng thái available ↔ unavailable */
  toggleStatus(id) {
    const product   = db.get('SELECT Status FROM Products WHERE Id = ?', [id]);
    const newStatus = product.Status === 'available' ? 'unavailable' : 'available';
    db.run('UPDATE Products SET Status = ? WHERE Id = ?', [newStatus, id]);
    return newStatus;
  },

  /** Thống kê cho Dashboard */
  getStats() {
    const total      = db.get('SELECT COUNT(*) as count FROM Products');
    const available  = db.get("SELECT COUNT(*) as count FROM Products WHERE Status = 'available'");
    const categories = db.get('SELECT COUNT(*) as count FROM Categories');
    return {
      totalProducts:       total?.count || 0,
      availableProducts:   available?.count || 0,
      unavailableProducts: (total?.count || 0) - (available?.count || 0),
      totalCategories:     categories?.count || 0
    };
  }
};

module.exports = Product;
