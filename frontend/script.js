/* Used by index.html (featured) and shop.html (search / filter / sort) */
let productCache = [];

function productCard(p) {
  const out = p.stock < 1;
  return `
    <div class="card">
      <a href="product.html?id=${p.id}"><img src="${esc(p.image)}" alt="${esc(p.name)}" /></a>
      <div class="body">
        <span class="cat">${esc(p.category)}</span>
        <h3><a href="product.html?id=${p.id}" style="color:inherit">${esc(p.name)}</a></h3>
        ${p.ratingCount ? `<div class="stars">${stars(p.ratingAvg)} <span class="muted">${p.ratingAvg} (${p.ratingCount})</span></div>` : ''}
        <div class="price">${money(p.price)}</div>
        ${out ? '<span class="badge">Out of stock</span>' : p.stock <= 5 ? `<span class="badge">Only ${p.stock} left</span>` : ''}
        <div class="actions">
          <button class="btn" data-add="${p.id}" ${out ? 'disabled' : ''}>Add to cart</button>
          <a class="btn outline" href="product.html?id=${p.id}">View</a>
        </div>
      </div>
    </div>`;
}

function renderProducts(target, list) {
  productCache = list;
  target.innerHTML = list.length
    ? list.map(productCard).join('')
    : '<div class="empty" style="grid-column:1/-1">No products found.</div>';
}

document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-add]');
  if (!btn) return;
  const p = productCache.find((x) => x.id === btn.dataset.add);
  if (p) {
    Cart.add(p, 1);
    toast(p.name + ' added to cart', 'success');
  }
});

async function loadShop() {
  const target = document.getElementById('products');
  const params = new URLSearchParams();
  const search = document.getElementById('search').value.trim();
  const category = document.getElementById('category').value;
  const sort = document.getElementById('sort').value;
  const maxPrice = document.getElementById('maxPrice').value;
  if (search) params.set('search', search);
  if (category !== 'all') params.set('category', category);
  if (sort) params.set('sort', sort);
  if (maxPrice) params.set('maxPrice', maxPrice);
  try {
    renderProducts(target, await api('/products?' + params.toString()));
  } catch (err) {
    target.innerHTML = `<div class="empty" style="grid-column:1/-1">${esc(err.message)}</div>`;
  }
}

(async function init() {
  const featured = document.getElementById('featured');
  if (featured) {
    try {
      renderProducts(featured, (await api('/products')).slice(0, 4));
    } catch (err) {
      featured.innerHTML = `<div class="empty">${esc(err.message)}</div>`;
    }
  }

  const shop = document.getElementById('products');
  if (shop) {
    try {
      const cats = await api('/categories');
      const sel = document.getElementById('category');
      cats.forEach((c) => sel.insertAdjacentHTML('beforeend', `<option value="${esc(c)}">${esc(c)}</option>`));
    } catch { /* ignore */ }

    let timer;
    document.getElementById('search').addEventListener('input', () => {
      clearTimeout(timer);
      timer = setTimeout(loadShop, 300);
    });
    ['category', 'sort', 'maxPrice'].forEach((id) =>
      document.getElementById(id).addEventListener('change', loadShop));
    loadShop();
  }
})();
