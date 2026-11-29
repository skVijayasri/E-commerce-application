/* Shared helpers used on every page */
/*const API = location.hostname === "localhost" || location.hostname === "127.0.0.1"
  ? "/api"
  : "https://shopeasy-b4ri.onrender.com/"; // <- put your Render backend URL here*/
  const API =
  location.hostname === 'localhost' ||
  location.hostname === '127.0.0.1' ||
  location.hostname.endsWith('onrender.com')
    ? '/api'
    : 'https://shopeasy-b4ri.onrender.com/api';

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '₹' + Number(n).toLocaleString('en-IN');

/* ---------- Auth storage ---------- */
const Auth = {
  get token() { return localStorage.getItem('token'); },
  get user() {
    try { return JSON.parse(localStorage.getItem('user')); } catch { return null; }
  },
  set(token, user) {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
  },
  logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    location.href = 'index.html';
  },
};

/* ---------- API wrapper ---------- */
async function api(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (Auth.token) headers.Authorization = 'Bearer ' + Auth.token;
  const res = await fetch(API + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && Auth.token) {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

/* ---------- Cart (localStorage) ---------- */
const Cart = {
  get() {
    try { return JSON.parse(localStorage.getItem('cart')) || []; } catch { return []; }
  },
  save(items) {
    localStorage.setItem('cart', JSON.stringify(items));
    updateCartBadge();
  },
  add(p, qty = 1) {
    const items = this.get();
    const found = items.find((i) => i.id === p.id);
    if (found) found.qty = Math.min(found.qty + qty, p.stock || 99);
    else items.push({ id: p.id, name: p.name, price: p.price, image: p.image, stock: p.stock, qty });
    this.save(items);
  },
  setQty(id, qty) {
    const items = this.get();
    const it = items.find((i) => i.id === id);
    if (!it) return;
    it.qty = Math.max(1, Math.min(qty, it.stock || 99));
    this.save(items);
  },
  remove(id) { this.save(this.get().filter((i) => i.id !== id)); },
  clear() { this.save([]); },
  count() { return this.get().reduce((n, i) => n + i.qty, 0); },
  total() { return this.get().reduce((n, i) => n + i.price * i.qty, 0); },
};

/* ---------- Star rating (e.g. 4 -> ★★★★☆) ---------- */
function stars(avg) {
  const n = Math.round(avg);
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

/* ---------- Toast ---------- */
function toast(msg, type = 'info') {
  let box = document.getElementById('toasts');
  if (!box) {
    box = document.createElement('div');
    box.id = 'toasts';
    document.body.appendChild(box);
  }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = msg;
  box.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

/* ---------- Navbar / footer ---------- */
function updateCartBadge() {
  const b = document.getElementById('cart-count');
  if (b) b.textContent = Cart.count();
}

function renderLayout() {
  const user = Auth.user;
  const page = location.pathname.split('/').pop() || 'index.html';
  const link = (href, label) => `<a href="${href}" class="${page === href ? 'active' : ''}">${label}</a>`;

  const header = document.getElementById('site-header');
  if (header) {
    header.className = 'navbar';
    header.innerHTML = `
      <a class="brand" href="index.html">🛒 ShopEasy</a>
      <button class="menu-btn" id="menu-btn" aria-label="Menu">☰</button>
      <nav id="nav-links">
        ${link('index.html', 'Home')}
        ${link('shop.html', 'Shop')}
        ${link('contact.html', 'Contact')}
        ${user ? link('orders.html', 'My Orders') : ''}
        ${user ? link('profile.html', 'Profile') : ''}
        ${user && user.role === 'admin' ? link('admin.html', 'Admin') : ''}
        ${link('cart.html', 'Cart (<span id="cart-count">0</span>)')}
        ${user
          ? `<span class="hello">Hi, ${esc(user.name.split(' ')[0])}</span><a href="#" id="logout-btn">Logout</a>`
          : `${link('login.html', 'Login')}<a class="btn-sm" href="register.html">Sign up</a>`}
      </nav>`;
    document.getElementById('menu-btn').onclick = () =>
      document.getElementById('nav-links').classList.toggle('open');
    const lo = document.getElementById('logout-btn');
    if (lo) lo.onclick = (e) => { e.preventDefault(); Auth.logout(); };
  }

  const footer = document.getElementById('site-footer');
  if (footer) {
    footer.className = 'footer';
    footer.innerHTML = `<p>© ${new Date().getFullYear()} ShopEasy · Built with Node.js &amp; Express</p>`;
  }
  updateCartBadge();
}

/* Redirect helpers */
function requireLogin() {
  if (!Auth.token) {
    location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop());
    return false;
  }
  return true;
}

document.addEventListener('DOMContentLoaded', renderLayout);
