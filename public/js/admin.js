// ============================================================
// PUBLIC/JS/ADMIN.JS  –  Trang quản trị Admin Dashboard
// Tầng VIEW: CRUD đầy đủ – Create / Read / Update / Delete
// ============================================================

const API = '/api';

// ── State ──────────────────────────────────────────────────
let currentSection   = 'dashboard';
let deleteCallback   = null;
let editingProductId = null;

// ── Khởi động ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  initSectionNav();
  initProductModal();
  initCategoryModal();
  initConfirmModal();
  initAdminFilters();
  loadDashboard();
});

// ============================================================
// SIDEBAR & NAVIGATION
// ============================================================
function initSidebar() {
  const toggle  = document.getElementById('sidebarToggle');
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');

  toggle?.addEventListener('click', () => {
    const isOpen = sidebar.classList.toggle('open');
    overlay.classList.toggle('hidden', !isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  overlay?.addEventListener('click', closeSidebar);

  function closeSidebar() {
    sidebar.classList.remove('open');
    overlay.classList.add('hidden');
    document.body.style.overflow = '';
  }
}

function initSectionNav() {
  document.querySelectorAll('.sidebar__link[data-section]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      switchSection(link.dataset.section);
      // Đóng sidebar mobile
      document.getElementById('sidebar').classList.remove('open');
      document.getElementById('sidebarOverlay').classList.add('hidden');
      document.body.style.overflow = '';
    });
  });
}

function switchSection(name) {
  document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.sidebar__link[data-section]').forEach(l => l.classList.remove('sidebar__link--active'));

  document.getElementById(`section-${name}`)?.classList.add('active');
  document.getElementById(`link-${name}`)?.classList.add('sidebar__link--active');

  const titles = { dashboard: 'Dashboard', products: 'Quản lý Sản phẩm', categories: 'Quản lý Danh mục' };
  document.getElementById('pageTitle').textContent = titles[name] || name;

  currentSection = name;
  if (name === 'dashboard')  loadDashboard();
  if (name === 'products')   loadProducts();
  if (name === 'categories') loadCategories();
}

// ============================================================
// DASHBOARD
// ============================================================
async function loadDashboard() {
  await Promise.all([loadStats(), loadRecentProducts()]);
}

async function loadStats() {
  try {
    const res  = await fetch(`${API}/stats`);
    const json = await res.json();
    if (!json.success) return;
    const d = json.data;
    animateValue('statTotal',       d.totalProducts);
    animateValue('statAvailable',   d.availableProducts);
    animateValue('statUnavailable', d.unavailableProducts);
    animateValue('statCategories',  d.totalCategories);
  } catch (_) {}
}

function animateValue(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let cur = 0;
  const step = Math.max(1, Math.ceil(target / 25));
  const t = setInterval(() => {
    cur = Math.min(cur + step, target);
    el.textContent = cur;
    if (cur >= target) clearInterval(t);
  }, 30);
}

async function loadRecentProducts() {
  const tbody = document.getElementById('recentTableBody');
  try {
    const res  = await fetch(`${API}/products`);
    const json = await res.json();
    if (!json.success) { tbody.innerHTML = '<tr><td colspan="6" class="text-center muted">Lỗi tải dữ liệu</td></tr>'; return; }

    const products = json.data.slice(0, 8);
    if (!products.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center muted">Chưa có sản phẩm</td></tr>';
      return;
    }

    tbody.innerHTML = products.map(p => `
      <tr>
        <td style="color:var(--text-muted)">#${p.Id}</td>
        <td class="product-name-cell">
          ${escHtml(p.Name)}
          <small>${escHtml((p.Description || '').substring(0, 55))}${(p.Description?.length > 55) ? '…' : ''}</small>
        </td>
        <td>${escHtml(p.Category_Name || '—')}</td>
        <td style="color:var(--text);font-weight:500">${formatPrice(p.Price)}</td>
        <td>${statusBadge(p.Status)}</td>
        <td style="color:var(--text-muted)">${escHtml(p.Created_At || '—')}</td>
      </tr>
    `).join('');
  } catch (_) {
    tbody.innerHTML = '<tr><td colspan="6" class="text-center muted">Lỗi tải dữ liệu</td></tr>';
  }
}

// ============================================================
// PRODUCTS – READ
// ============================================================
async function loadProducts(params = {}) {
  const tbody = document.getElementById('productTableBody');
  tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="padding:32px">
    <span class="spinner"></span><br/><span class="muted" style="font-size:.8rem;margin-top:8px;display:block">Đang tải...</span>
  </td></tr>`;

  try {
    const query = new URLSearchParams(
      Object.fromEntries(Object.entries(params).filter(([,v]) => v !== '' && v != null))
    ).toString();
    const res   = await fetch(`${API}/products${query ? '?' + query : ''}`);
    const json  = await res.json();
    if (!json.success) throw new Error(json.message);

    const products = json.data;
    document.getElementById('productCount').textContent = `${products.length} sản phẩm`;
    populateCategorySelects();

    if (!products.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="text-center muted" style="padding:40px">Không tìm thấy sản phẩm nào</td></tr>';
      return;
    }

    tbody.innerHTML = products.map(p => `
      <tr>
        <td style="color:var(--text-muted)">#${p.Id}</td>
        <td>
          ${p.Image_URL
            ? `<img src="${p.Image_URL}" class="table-img" alt="${escHtml(p.Name)}"
                    onerror="this.outerHTML='<div class=\\'table-img-placeholder\\'>☕</div>'">`
            : `<div class="table-img-placeholder">☕</div>`}
        </td>
        <td class="product-name-cell" style="min-width:160px">
          ${escHtml(p.Name)}
          <small>${escHtml((p.Description || '').substring(0, 60))}${(p.Description?.length > 60) ? '…' : ''}</small>
        </td>
        <td>${escHtml(p.Category_Name || '—')}</td>
        <td style="color:var(--text);font-weight:600;white-space:nowrap">${formatPrice(p.Price)}</td>
        <td>${statusBadge(p.Status)}</td>
        <td style="color:var(--text-muted);white-space:nowrap">${escHtml(p.Created_At || '—')}</td>
        <td>
          <div class="action-group">
            <button class="btn btn--icon btn--toggle" title="Đổi trạng thái"
                    onclick="toggleStatus(${p.Id})">⇄</button>
            <button class="btn btn--icon btn--edit" title="Sửa"
                    onclick="openProductModal(${p.Id})">✏️</button>
            <button class="btn btn--icon btn--delete" title="Xóa"
                    onclick="confirmDelete('product', ${p.Id}, '${escAttr(p.Name)}')">🗑</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="8" class="text-center" style="color:var(--red);padding:32px">Lỗi: ${escHtml(err.message)}</td></tr>`;
  }
}

// ── Admin Filter ──────────────────────────────
function initAdminFilters() {
  const searchEl  = document.getElementById('adminSearch');
  const catEl     = document.getElementById('adminCatFilter');
  const statusEl  = document.getElementById('adminStatusFilter');
  const filterBtn = document.getElementById('adminFilterBtn');
  const resetBtn  = document.getElementById('adminResetBtn');

  const doFilter = () => loadProducts({
    search:      searchEl.value.trim(),
    category_id: catEl.value,
    status:      statusEl.value
  });

  filterBtn?.addEventListener('click', doFilter);
  searchEl?.addEventListener('keydown', e => { if (e.key === 'Enter') doFilter(); });
  resetBtn?.addEventListener('click', () => {
    searchEl.value = '';
    catEl.value    = '';
    statusEl.value = '';
    loadProducts();
  });
}

// ── Toggle Status ─────────────────────────────
async function toggleStatus(id) {
  try {
    const res  = await fetch(`${API}/products/${id}/toggle-status`, { method: 'PATCH' });
    const json = await res.json();
    if (json.success) {
      showToast(json.message, 'success');
      loadProducts(getActiveFilters());
      if (currentSection === 'dashboard') loadStats();
    } else {
      showToast(json.message, 'error');
    }
  } catch (_) { showToast('Lỗi kết nối máy chủ', 'error'); }
}

function getActiveFilters() {
  return {
    search:      document.getElementById('adminSearch')?.value.trim() || '',
    category_id: document.getElementById('adminCatFilter')?.value || '',
    status:      document.getElementById('adminStatusFilter')?.value || ''
  };
}

// ============================================================
// PRODUCTS – CREATE / UPDATE
// ============================================================
function initProductModal() {
  document.getElementById('closeProductModal')?.addEventListener('click', closeProductModal);
  document.getElementById('cancelProductModal')?.addEventListener('click', closeProductModal);
  document.getElementById('productModal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeProductModal();
  });
  document.getElementById('saveProductBtn')?.addEventListener('click', saveProduct);

  // Preview ảnh
  document.getElementById('pImage')?.addEventListener('change', e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      document.getElementById('uploadPreview').src = ev.target.result;
      document.getElementById('uploadPreview').classList.remove('hidden');
      document.getElementById('uploadPlaceholder').classList.add('hidden');
    };
    reader.readAsDataURL(file);
  });

  // ESC key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (!document.getElementById('productModal').classList.contains('hidden')) closeProductModal();
      if (!document.getElementById('categoryModal').classList.contains('hidden')) closeCategoryModal();
      if (!document.getElementById('confirmModal').classList.contains('hidden')) closeConfirmModal();
    }
  });
}

async function openProductModal(id = null) {
  editingProductId = id;
  await populateCategorySelects();

  // Reset form
  document.getElementById('productForm').reset();
  document.getElementById('productId').value = '';
  document.getElementById('uploadPreview').classList.add('hidden');
  document.getElementById('uploadPlaceholder').classList.remove('hidden');
  document.getElementById('formError').classList.add('hidden');
  document.getElementById('errName').classList.add('hidden');
  document.getElementById('errPrice').classList.add('hidden');

  if (id) {
    document.getElementById('productModalTitle').textContent = '✏️ Sửa sản phẩm';
    document.getElementById('saveBtnText').textContent = '💾 Cập nhật';
    try {
      const res  = await fetch(`${API}/products/${id}`);
      const json = await res.json();
      if (!json.success) { showToast('Không tìm thấy sản phẩm', 'error'); return; }
      const p = json.data;
      document.getElementById('productId').value   = p.Id;
      document.getElementById('pName').value       = p.Name;
      document.getElementById('pPrice').value      = p.Price;
      document.getElementById('pDesc').value       = p.Description || '';
      document.getElementById('pImageUrl').value   = p.Image_URL || '';
      document.getElementById('pCategory').value   = p.Category_Id || '';
      document.getElementById('pStatus').value     = p.Status;

      if (p.Image_URL) {
        document.getElementById('uploadPreview').src = p.Image_URL;
        document.getElementById('uploadPreview').classList.remove('hidden');
        document.getElementById('uploadPlaceholder').classList.add('hidden');
      }
    } catch (_) { showToast('Lỗi tải dữ liệu', 'error'); return; }
  } else {
    document.getElementById('productModalTitle').textContent = '➕ Thêm sản phẩm mới';
    document.getElementById('saveBtnText').textContent = '💾 Lưu sản phẩm';
  }

  document.getElementById('productModal').classList.remove('hidden');
  document.getElementById('pName').focus();
}

function closeProductModal() {
  document.getElementById('productModal').classList.add('hidden');
  editingProductId = null;
}

async function saveProduct() {
  const id       = document.getElementById('productId').value;
  const name     = document.getElementById('pName').value.trim();
  const price    = document.getElementById('pPrice').value;
  const desc     = document.getElementById('pDesc').value.trim();
  const imageUrl = document.getElementById('pImageUrl').value.trim();
  const catId    = document.getElementById('pCategory').value;
  const status   = document.getElementById('pStatus').value;
  const imgFile  = document.getElementById('pImage').files[0];

  // Validation phía client
  let hasErr = false;
  const errName  = document.getElementById('errName');
  const errPrice = document.getElementById('errPrice');

  errName.classList.toggle('hidden', !!name);
  if (!name) hasErr = true;

  const priceOk = price && !isNaN(parseFloat(price)) && parseFloat(price) > 0;
  errPrice.classList.toggle('hidden', priceOk);
  if (!priceOk) hasErr = true;

  if (hasErr) return;

  const btn = document.getElementById('saveProductBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Đang lưu...';

  const formData = new FormData();
  formData.append('name',        name);
  formData.append('price',       price);
  formData.append('description', desc);
  formData.append('category_id', catId);
  formData.append('status',      status);
  formData.append('image_url',   imageUrl);
  if (imgFile) formData.append('image', imgFile);

  try {
    const method = id ? 'PUT' : 'POST';
    const url    = id ? `${API}/products/${id}` : `${API}/products`;
    const res    = await fetch(url, { method, body: formData });
    const json   = await res.json();

    if (json.success) {
      showToast(json.message, 'success');
      closeProductModal();
      loadProducts();
      loadStats();
    } else {
      document.getElementById('formError').textContent = '❌ ' + json.message;
      document.getElementById('formError').classList.remove('hidden');
    }
  } catch (_) {
    document.getElementById('formError').textContent = '❌ Lỗi kết nối máy chủ';
    document.getElementById('formError').classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.innerHTML = `<span id="saveBtnText">${id ? '💾 Cập nhật' : '💾 Lưu sản phẩm'}</span>`;
  }
}

// ============================================================
// PRODUCTS – DELETE
// ============================================================
function confirmDelete(type, id, name) {
  const labels = { product: 'sản phẩm', category: 'danh mục' };
  document.getElementById('confirmMessage').innerHTML =
    `Bạn có chắc muốn xóa ${labels[type]} <strong>"${escHtml(name)}"</strong>?`;

  deleteCallback = async () => {
    const url  = type === 'product' ? `${API}/products/${id}` : `${API}/categories/${id}`;
    const res  = await fetch(url, { method: 'DELETE' });
    const json = await res.json();
    if (json.success) {
      showToast(json.message, 'success');
      if (type === 'product')  { loadProducts(); loadStats(); }
      if (type === 'category') { loadCategories(); loadStats(); populateCategorySelects(); }
    } else {
      showToast(json.message, 'error');
    }
  };

  document.getElementById('confirmModal').classList.remove('hidden');
}

function initConfirmModal() {
  document.getElementById('closeConfirmModal')?.addEventListener('click', closeConfirmModal);
  document.getElementById('cancelConfirm')?.addEventListener('click', closeConfirmModal);
  document.getElementById('confirmModal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeConfirmModal();
  });
  document.getElementById('confirmDeleteBtn')?.addEventListener('click', async () => {
    if (deleteCallback) {
      try { await deleteCallback(); } catch (_) { showToast('Lỗi xóa dữ liệu', 'error'); }
      deleteCallback = null;
    }
    closeConfirmModal();
  });
}

function closeConfirmModal() {
  document.getElementById('confirmModal').classList.add('hidden');
  deleteCallback = null;
}

// ============================================================
// CATEGORIES – READ
// ============================================================
async function loadCategories() {
  const tbody = document.getElementById('categoryTableBody');
  tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="padding:32px"><span class="spinner"></span></td></tr>`;

  try {
    const res  = await fetch(`${API}/categories`);
    const json = await res.json();
    if (!json.success) throw new Error(json.message);

    const cats = json.data;
    document.getElementById('categoryCount').textContent = `${cats.length} danh mục`;

    if (!cats.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="text-center muted" style="padding:40px">Chưa có danh mục</td></tr>';
      return;
    }

    tbody.innerHTML = cats.map(c => `
      <tr>
        <td style="color:var(--text-muted)">#${c.Id}</td>
        <td style="color:var(--text);font-weight:500">${escHtml(c.Name)}</td>
        <td style="color:var(--text-muted);max-width:220px">${escHtml(c.Description || '—')}</td>
        <td class="text-center"><span class="badge">${c.Product_Count}</span></td>
        <td style="color:var(--text-muted)">${escHtml(c.Created_At || '—')}</td>
        <td>
          <div class="action-group">
            <button class="btn btn--icon btn--edit" title="Sửa danh mục"
                    onclick="openCategoryModal(${c.Id})">✏️</button>
            <button class="btn btn--icon btn--delete" title="Xóa danh mục"
                    onclick="confirmDelete('category', ${c.Id}, '${escAttr(c.Name)}')">🗑</button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="6" class="text-center" style="color:var(--red);padding:32px">Lỗi: ${escHtml(err.message)}</td></tr>`;
  }
}

// ============================================================
// CATEGORIES – CREATE / UPDATE
// ============================================================
function initCategoryModal() {
  document.getElementById('closeCategoryModal')?.addEventListener('click', closeCategoryModal);
  document.getElementById('cancelCategoryModal')?.addEventListener('click', closeCategoryModal);
  document.getElementById('categoryModal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeCategoryModal();
  });
  document.getElementById('saveCategoryBtn')?.addEventListener('click', saveCategory);
}

async function openCategoryModal(id = null) {
  document.getElementById('categoryForm').reset();
  document.getElementById('categoryId').value = '';
  document.getElementById('catFormError').classList.add('hidden');
  document.getElementById('errCatName').classList.add('hidden');

  if (id) {
    document.getElementById('categoryModalTitle').textContent = '✏️ Sửa danh mục';
    try {
      const res  = await fetch(`${API}/categories/${id}`);
      const json = await res.json();
      if (!json.success) { showToast('Không tìm thấy danh mục', 'error'); return; }
      document.getElementById('categoryId').value = json.data.Id;
      document.getElementById('cName').value      = json.data.Name;
      document.getElementById('cDesc').value      = json.data.Description || '';
    } catch (_) { showToast('Lỗi tải dữ liệu', 'error'); return; }
  } else {
    document.getElementById('categoryModalTitle').textContent = '➕ Thêm danh mục mới';
  }

  document.getElementById('categoryModal').classList.remove('hidden');
  document.getElementById('cName').focus();
}

function closeCategoryModal() {
  document.getElementById('categoryModal').classList.add('hidden');
}

async function saveCategory() {
  const id   = document.getElementById('categoryId').value;
  const name = document.getElementById('cName').value.trim();
  const desc = document.getElementById('cDesc').value.trim();

  const errEl = document.getElementById('errCatName');
  errEl.classList.toggle('hidden', !!name);
  if (!name) return;

  const btn = document.getElementById('saveCategoryBtn');
  btn.disabled = true;
  btn.innerHTML = '<span class="spinner"></span> Đang lưu...';

  try {
    const method = id ? 'PUT' : 'POST';
    const url    = id ? `${API}/categories/${id}` : `${API}/categories`;
    const res    = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ name, description: desc })
    });
    const json = await res.json();

    if (json.success) {
      showToast(json.message, 'success');
      closeCategoryModal();
      loadCategories();
      loadStats();
      populateCategorySelects();
    } else {
      document.getElementById('catFormError').textContent = '❌ ' + json.message;
      document.getElementById('catFormError').classList.remove('hidden');
    }
  } catch (_) {
    document.getElementById('catFormError').textContent = '❌ Lỗi kết nối máy chủ';
    document.getElementById('catFormError').classList.remove('hidden');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '💾 Lưu danh mục';
  }
}

// ============================================================
// HELPERS
// ============================================================

// Điền danh mục vào dropdown
async function populateCategorySelects() {
  try {
    const res  = await fetch(`${API}/categories`);
    const json = await res.json();
    if (!json.success) return;

    const opts = json.data.map(c => `<option value="${c.Id}">${escHtml(c.Name)}</option>`).join('');

    // Product form select
    const pCat = document.getElementById('pCategory');
    if (pCat) {
      const cur = pCat.value;
      pCat.innerHTML = '<option value="">-- Chọn danh mục --</option>' + opts;
      pCat.value = cur;
    }

    // Admin filter select
    const adminCat = document.getElementById('adminCatFilter');
    if (adminCat) {
      const cur = adminCat.value;
      adminCat.innerHTML = '<option value="">Tất cả danh mục</option>' + opts;
      adminCat.value = cur;
    }
  } catch (_) {}
}

// Status badge HTML
function statusBadge(status) {
  const ok = status === 'available';
  return `<span class="status-badge status-badge--${status}">${ok ? '✅ Còn hàng' : '❌ Hết hàng'}</span>`;
}

// Format giá VNĐ
function formatPrice(price) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
}

// Escape HTML
function escHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// Escape for HTML attributes (single quotes)
function escAttr(str) {
  if (str == null) return '';
  return String(str).replace(/'/g, "\\'").replace(/"/g, '\\"');
}

// Toast notification
function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast${type !== 'success' ? ' toast--' + type : ''}`;
  const icons = { success: '✅', error: '❌', warning: '⚠️' };
  toast.innerHTML = `<span>${icons[type] || '✅'}</span><span>${escHtml(message)}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('removing');
    setTimeout(() => toast.remove(), 280);
  }, 3500);
}
