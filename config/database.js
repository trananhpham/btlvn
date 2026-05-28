// ============================================================
// CONFIG/DATABASE.JS - Kết nối và khởi tạo SQLite Database
// Sử dụng: sql.js (pure JavaScript SQLite - không cần native build)
// Đặc điểm: load DB từ file .db vào bộ nhớ, ghi lại sau mỗi thao tác
// ============================================================
const initSqlJs = require('sql.js');
const path      = require('path');
const fs        = require('fs');

// Đảm bảo thư mục database tồn tại
const DB_DIR  = path.join(__dirname, '..', 'database');
const DB_PATH = path.join(DB_DIR, 'coffee_shop.db');
if (!fs.existsSync(DB_DIR)) fs.mkdirSync(DB_DIR, { recursive: true });

// ─── Wrapper đồng bộ hóa (sync) cho sql.js ────────────────────
// sql.js là async khi init nhưng các query sau là sync
let _db = null;  // instance sql.js Database

/**
 * Khởi tạo database (gọi 1 lần khi khởi động server)
 * Trả về db wrapper object có các method: prepare, exec, pragma, getAll, get, run
 */
async function initDatabase() {
  const SQL = await initSqlJs();

  // Load file .db nếu tồn tại, nếu không tạo mới
  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    _db = new SQL.Database(fileBuffer);
  } else {
    _db = new SQL.Database();
  }

  // Hàm ghi file db xuống ổ đĩa sau mỗi thao tác ghi
  function persist() {
    const data = _db.export();
    fs.writeFileSync(DB_PATH, Buffer.from(data));
  }

  // Flag: đang trong transaction thì không persist từng lệnh
  let _inTransaction = false;

  // ── Wrapper để dùng như better-sqlite3 (synchronous API) ──
  const db = {
    _raw: _db,

    // Chạy nhiều câu SQL (tạo bảng...)
    exec(sql) {
      _db.run(sql);
      persist();
    },

    // Truy vấn SELECT trả về nhiều hàng
    all(sql, params = []) {
      const stmt = _db.prepare(sql);
      const rows = [];
      stmt.bind(params);
      while (stmt.step()) rows.push(stmt.getAsObject());
      stmt.free();
      return rows;
    },

    // Truy vấn SELECT trả về một hàng
    get(sql, params = []) {
      const stmt   = _db.prepare(sql);
      stmt.bind(params);
      const result = stmt.step() ? stmt.getAsObject() : undefined;
      stmt.free();
      return result;
    },

    // Truy vấn INSERT / UPDATE / DELETE
    run(sql, params = []) {
      _db.run(sql, params);
      if (!_inTransaction) persist();
      const row = this.get('SELECT last_insert_rowid() as id');
      return { lastInsertRowid: row ? row.id : null };
    },

    pragma() {},

    // Transaction: gộp nhiều run() lại, persist 1 lần sau COMMIT
    transaction(fn) {
      return function(...args) {
        _inTransaction = true;
        _db.run('BEGIN');
        try {
          fn(...args);
          _db.run('COMMIT');
          persist();
        } catch (err) {
          try { _db.run('ROLLBACK'); } catch (_) {}
          throw err;
        } finally {
          _inTransaction = false;
        }
      };
    }
  };

  // ============================================================
  // TẠO BẢNG (nếu chưa tồn tại)
  // ============================================================
  db.exec(`
    CREATE TABLE IF NOT EXISTS Categories (
      Id          INTEGER PRIMARY KEY AUTOINCREMENT,
      Name        TEXT    NOT NULL UNIQUE,
      Description TEXT,
      Created_At  TEXT    DEFAULT (strftime('%d/%m/%Y %H:%M', 'now', 'localtime'))
    );

    CREATE TABLE IF NOT EXISTS Products (
      Id          INTEGER PRIMARY KEY AUTOINCREMENT,
      Name        TEXT    NOT NULL,
      Price       REAL    NOT NULL,
      Description TEXT,
      Image_URL   TEXT,
      Category_Id INTEGER,
      Status      TEXT    NOT NULL DEFAULT 'available',
      Created_At  TEXT    DEFAULT (strftime('%d/%m/%Y %H:%M', 'now', 'localtime'))
    );
  `);

  // ============================================================
  // DỮ LIỆU MẪU (Seed) - Chỉ chạy khi bảng rỗng
  // ============================================================
  const catCount = db.get('SELECT COUNT(*) as count FROM Categories');

  if (!catCount || catCount.count === 0) {
    const seedFn = db.transaction(() => {
      // --- Danh mục ---
      db.run("INSERT INTO Categories (Name, Description) VALUES (?, ?)",
        ['Cà phê pha máy', 'Các loại cà phê được pha bằng máy espresso hiện đại']);
      db.run("INSERT INTO Categories (Name, Description) VALUES (?, ?)",
        ['Cà phê truyền thống', 'Cà phê phin đậm đà mang hương vị Việt Nam']);
      db.run("INSERT INTO Categories (Name, Description) VALUES (?, ?)",
        ['Trà trái cây', 'Các loại trà và nước ép trái cây tươi mát']);
      db.run("INSERT INTO Categories (Name, Description) VALUES (?, ?)",
        ['Sinh tố & Đá xay', 'Sinh tố và đồ uống đá xay thơm ngon']);

      const ins = (n,p,d,img,cat,st) => db.run(
        `INSERT INTO Products (Name,Price,Description,Image_URL,Category_Id,Status) VALUES (?,?,?,?,?,?)`,
        [n, p, d, img, cat, st]
      );

      // Cà phê pha máy
      ins('Espresso',   35000, 'Cà phê espresso nguyên chất, đậm đà và mạnh mẽ, được chiết xuất từ hạt arabica thượng hạng.', '/uploads/espresso_1779971028671.png', 1, 'available');
      ins('Cappuccino', 55000, 'Espresso kết hợp với sữa hấp mịn và bọt sữa dày, tạo nên hương vị béo ngậy hoàn hảo.', '/uploads/cappuccino_1779971047688.png', 1, 'available');
      ins('Latte',      55000, 'Cà phê latte mịn màng với tỷ lệ sữa cao, thích hợp cho những ai yêu thích vị nhẹ nhàng.', '/uploads/latte_1779971065565.png', 1, 'available');
      ins('Americano',  45000, 'Espresso pha loãng với nước nóng, giữ nguyên hương vị cà phê đặc trưng.', '/uploads/americano_1779971085235.png', 1, 'available');
      ins('Mocha',      65000, 'Sự kết hợp hoàn hảo giữa espresso, sô-cô-la và sữa hấp, phủ lên kem tươi thơm ngon.', '/uploads/mocha_1779971104924.png', 1, 'available');

      // Cà phê truyền thống
      ins('Cà phê đen đá', 25000, 'Cà phê phin truyền thống pha với nước sôi, thưởng thức cùng đá viên mát lạnh.', '/uploads/den_da_1779971164114.png', 2, 'available');
      ins('Cà phê sữa đá', 30000, 'Cà phê phin đậm đà pha cùng sữa đặc có đường, đá viên – hương vị Việt Nam không thể quên.', '/uploads/sua_da_1779971180606.png', 2, 'available');
      ins('Bạc xỉu',       30000, 'Cà phê pha loãng với nhiều sữa tươi, ngọt ngào và dịu nhẹ, thích hợp cho người mới thử cà phê.', '/uploads/bac_xiu_1779971197620.png', 2, 'available');
      ins('Cà phê trứng',  45000, 'Đặc sản Hà Nội – cà phê đen pha cùng hỗn hợp trứng gà đánh bông mịn, béo ngậy.', '/uploads/ca_phe_trung_1779971214287.png', 2, 'unavailable');

      // Trà trái cây
      ins('Trà đào cam sả', 45000, 'Trà xanh kết hợp với đào tươi, cam và sả chanh, thanh mát và thơm lành.', '/uploads/tra_dao_1779971241579.png', 3, 'available');
      ins('Trà vải',        45000, 'Trà thanh nhiệt với vải tươi thơm ngọt, được pha chế theo công thức đặc biệt.', '/uploads/tra_vai_1779971255390.png', 3, 'available');
      ins('Trà chanh leo',  40000, 'Trà chanh leo chua ngọt tự nhiên, cực kỳ giải nhiệt trong những ngày hè nóng bức.', '/uploads/tra_chanh_leo_1779971270764.png', 3, 'available');

      // Sinh tố & Đá xay
      ins('Sinh tố bơ',          55000, 'Sinh tố bơ sáp béo ngậy, được làm từ bơ tươi chọn lọc, giàu dinh dưỡng.', '/uploads/sinh_to_bo_1779971285854.png', 4, 'available');
      ins('Đá xay matcha',       60000, 'Matcha Nhật Bản đá xay kem tươi, vị đắng nhẹ đặc trưng của trà xanh thượng hạng.', '/uploads/matcha_da_xay_1779971300138.png', 4, 'available');
      ins('Frappuccino caramel', 65000, 'Đá xay cà phê caramel phủ whipping cream và sốt caramel, ngọt ngào không thể cưỡng.', '/uploads/frappuccino_caramel_1779971317291.png', 4, 'unavailable');
    });
    seedFn();
    console.log('✅ [DB] Seed dữ liệu mẫu thành công');
  }

  console.log('✅ [DB] Kết nối SQLite thành công →', DB_PATH);
  return db;
}

module.exports = { initDatabase };
