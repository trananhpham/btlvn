// ============================================================
// MODELS/CATEGORY.JS - Model tầng CSDL cho danh mục
// Tầng: Model (chỉ chứa các truy vấn SQL thuần túy)
// ============================================================
let db; // db instance được inject từ app.js sau khi initDatabase()

const Category = {
  /** Inject db instance (gọi 1 lần khi khởi động) */
  setDb(instance) { db = instance; },

  /**
   * Lấy tất cả danh mục, kèm số lượng sản phẩm trong mỗi danh mục
   */
  getAll() {
    return db.all(`
      SELECT c.*,
             COUNT(p.Id) as Product_Count
      FROM   Categories c
      LEFT JOIN Products p ON p.Category_Id = c.Id
      GROUP BY c.Id
      ORDER BY c.Id ASC
    `);
  },

  /** Lấy một danh mục theo Id */
  getById(id) {
    return db.get('SELECT * FROM Categories WHERE Id = ?', [id]);
  },

  /** Tạo danh mục mới */
  create({ name, description }) {
    const result = db.run(
      'INSERT INTO Categories (Name, Description) VALUES (?, ?)',
      [name.trim(), description || null]
    );
    return db.get('SELECT * FROM Categories WHERE Id = ?', [result.lastInsertRowid]);
  },

  /** Cập nhật danh mục */
  update(id, { name, description }) {
    db.run(
      'UPDATE Categories SET Name = ?, Description = ? WHERE Id = ?',
      [name.trim(), description || null, id]
    );
    return db.get('SELECT * FROM Categories WHERE Id = ?', [id]);
  },

  /** Xóa danh mục */
  delete(id) {
    return db.run('DELETE FROM Categories WHERE Id = ?', [id]);
  }
};

module.exports = Category;
