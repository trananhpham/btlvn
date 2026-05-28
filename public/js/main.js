// ============================================================
// PUBLIC/JS/MAIN.JS  –  Trang khách hàng (Customer Showcase)
// Tầng VIEW: Giao tiếp với API, render sản phẩm, bộ lọc, modal
// ============================================================

const API = '/api';

// ── State ──────────────────────────────────────────────────
let allProducts    = [];
let categories     = [];
let activeCategory = 'all';
let searchQuery    = '';
let availableOnly  = false;

// ── Khởi động ──────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initNavToggle();
  fetchCategories();
  fetchProducts();
  fetchStats();
  initFilters();
  initModal();
  initSmoothScroll();
});

// ── NAV MOBILE TOGGLE ──────────────────────────────────────
function initNavToggle() {
  const toggle = document.getElementById('navToggle');
  const links  = document.getElementById('navLinks');
  if (!toggle || !links) return;

  toggle.addEventListener('click', () => {
    const isOpen = links.classList.toggle('open');
    toggle.textContent = isOpen ? '✕' : '☰';
    document.body.style.overflow = isOpen ? 'hidden' : '';
  });

  // Đóng menu khi click vào link
  links.querySelectorAll('a').forEach(a => {
    a.addEventListener('click', () => {
      links.classList.remove('open');
      toggle.textContent = '☰';
      document.body.style.overflow = '';
    });
  });
}

// ── SMOOTH SCROLL ──────────────────────────────────────────
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', e => {
      const target = document.querySelector(a.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

// ── FETCH CATEGORIES ───────────────────────────────────────
async function fetchCategories() {
  try {
    const res  = await fetch(`${API}/categories`);
    const json = await res.json();
    if (!json.success) return;
    categories = json.data;
    renderCategoryFilters();
  } catch (err) {
    console.error('Lỗi tải danh mục:', err);
  }
}

function renderCategoryFilters() {
  const container = document.getElementById('categoryFilters');
  const allBtn    = document.getElementById('catAll');

  // Xóa nút cũ (trừ "Tất cả")
  container.innerHTML = '';
  container.appendChild(allBtn);

  categories.forEach(cat => {
    const btn = document.createElement('button');
    btn.className   = 'filter-btn';
    btn.dataset.cat = cat.Id;
    btn.textContent = cat.Name;
    btn.addEventListener('click', () => setCategory(cat.Id));
    container.appendChild(btn);
  });
}

function setCategory(catId) {
  activeCategory = catId;
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('filter-btn--active', String(btn.dataset.cat) === String(catId));
  });
  applyFilters();
}

// ── FETCH PRODUCTS ─────────────────────────────────────────
async function fetchProducts() {
  showLoading(true);
  try {
    const res  = await fetch(`${API}/products`);
    const json = await res.json();
    if (!json.success) return;
    allProducts = json.data;
    applyFilters();
  } catch (err) {
    console.error('Lỗi tải sản phẩm:', err);
  } finally {
    showLoading(false);
  }
}

// ── FILTERS ────────────────────────────────────────────────
function initFilters() {
  const searchInput  = document.getElementById('searchInput');
  const availableEl  = document.getElementById('availableOnly');
  const allBtn       = document.getElementById('catAll');
  const resetBtn     = document.getElementById('resetFilter');

  let debounceTimer;
  searchInput.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      searchQuery = searchInput.value.trim().toLowerCase();
      applyFilters();
    }, 250);
  });

  availableEl.addEventListener('change', () => {
    availableOnly = availableEl.checked;
    applyFilters();
  });

  allBtn.addEventListener('click', () => setCategory('all'));

  resetBtn?.addEventListener('click', () => {
    searchInput.value = '';
    searchQuery = '';
    availableOnly = false;
    availableEl.checked = false;
    setCategory('all');
  });
}

function applyFilters() {
  let filtered = [...allProducts];

  if (activeCategory !== 'all') {
    filtered = filtered.filter(p => p.Category_Id === parseInt(activeCategory));
  }
  if (searchQuery) {
    filtered = filtered.filter(p =>
      p.Name.toLowerCase().includes(searchQuery) ||
      (p.Description && p.Description.toLowerCase().includes(searchQuery))
    );
  }
  if (availableOnly) {
    filtered = filtered.filter(p => p.Status === 'available');
  }

  renderProducts(filtered);
}

// ── RENDER PRODUCTS ────────────────────────────────────────
function renderProducts(products) {
  const grid    = document.getElementById('productGrid');
  const empty   = document.getElementById('emptyState');
  const countEl = document.getElementById('resultCount');

  grid.innerHTML = '';

  if (products.length === 0) {
    empty.classList.remove('hidden');
    countEl.textContent = '';
    return;
  }

  empty.classList.add('hidden');
  countEl.textContent = `Hiển thị ${products.length} sản phẩm`;

  // Animate cards in
  products.forEach((product, i) => {
    const card = createProductCard(product);
    card.style.animationDelay = `${i * 40}ms`;
    card.style.animation = 'cardIn .4s ease both';
    grid.appendChild(card);
  });
}

function createProductCard(product) {
  const isAvailable = product.Status === 'available';
  const card = document.createElement('article');
  card.className = `product-card${!isAvailable ? ' product-card--unavailable' : ''}`;
  card.dataset.id = product.Id;

  const imageHtml = product.Image_URL
    ? `<img src="${product.Image_URL}" alt="${escHtml(product.Name)}" loading="lazy"
            onerror="this.parentElement.innerHTML='<div class=\\'product-card__placeholder\\'>☕</div>'">`
    : `<div class="product-card__placeholder">☕</div>`;

  card.innerHTML = `
    <div class="product-card__image">
      ${imageHtml}
      <span class="product-card__status ${isAvailable ? 'status--available' : 'status--unavailable'}">
        ${isAvailable ? '✅ Còn hàng' : '❌ Hết hàng'}
      </span>
    </div>
    <div class="product-card__body">
      <p class="product-card__category">${escHtml(product.Category_Name || 'Chưa phân loại')}</p>
      <h3 class="product-card__name">${escHtml(product.Name)}</h3>
      <p class="product-card__desc">${escHtml(product.Description || 'Đang cập nhật mô tả...')}</p>
      <div class="product-card__footer">
        <span class="product-card__price">${formatPrice(product.Price)}</span>
        <button class="product-card__btn" id="detail-btn-${product.Id}"
                onclick="openProductDetail(${product.Id});event.stopPropagation()">
          Chi tiết
        </button>
      </div>
    </div>
  `;

  card.addEventListener('click', () => openProductDetail(product.Id));
  return card;
}

// ── STATS ──────────────────────────────────────────────────
async function fetchStats() {
  try {
    const res  = await fetch(`${API}/stats`);
    const json = await res.json();
    if (!json.success) return;
    const { totalProducts, totalCategories } = json.data;
    animateCounter('statTotal',      totalProducts);
    animateCounter('statCategories', totalCategories);
  } catch (_) {}
}

function animateCounter(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const duration = 1000;
  const step = Math.max(1, Math.ceil(target / (duration / 30)));
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = current;
    if (current >= target) clearInterval(timer);
  }, 30);
}

// ── MODAL CHI TIẾT ─────────────────────────────────────────
function initModal() {
  document.getElementById('closeModal')?.addEventListener('click', closeModal);
  document.getElementById('productModal')?.addEventListener('click', e => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
}

async function openProductDetail(id) {
  try {
    const res  = await fetch(`${API}/products/${id}`);
    const json = await res.json();
    if (!json.success) return;

    const p      = json.data;
    const modal  = document.getElementById('productModal');
    const body   = document.getElementById('modalBody');
    const isAvail = p.Status === 'available';

    const imageHtml = p.Image_URL
      ? `<img class="modal-product__image" src="${p.Image_URL}" alt="${escHtml(p.Name)}"
              onerror="this.outerHTML='<div class=\\'modal-product__placeholder\\'>☕</div>'">`
      : `<div class="modal-product__placeholder">☕</div>`;

    body.innerHTML = `
      ${imageHtml}
      <p class="modal-product__category">${escHtml(p.Category_Name || 'Chưa phân loại')}</p>
      <h2 class="modal-product__name">${escHtml(p.Name)}</h2>
      <p class="modal-product__desc">${escHtml(p.Description || 'Sản phẩm đang được cập nhật mô tả.')}</p>
      <div class="modal-product__footer">
        <span class="modal-product__price">${formatPrice(p.Price)}</span>
        <span class="product-card__status ${isAvail ? 'status--available' : 'status--unavailable'}">
          ${isAvail ? '✅ Còn hàng' : '❌ Hết hàng'}
        </span>
      </div>
    `;

    modal.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
  } catch (err) {
    console.error('Lỗi mở modal:', err);
  }
}

function closeModal() {
  document.getElementById('productModal')?.classList.add('hidden');
  document.body.style.overflow = '';
}

// ── HELPERS ────────────────────────────────────────────────
function showLoading(show) {
  document.getElementById('loading')?.classList.toggle('hidden', !show);
  document.getElementById('productGrid')?.classList.toggle('hidden', show);
}

function formatPrice(price) {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(price);
}

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
}

// Card entrance animation
const style = document.createElement('style');
style.textContent = `@keyframes cardIn { from { opacity:0; transform:translateY(20px) } to { opacity:1; transform:translateY(0) } }`;
document.head.appendChild(style);
