/* Admin dashboard: products CRUD, orders, messages */
const STATUSES = ['Placed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

(function guard() {
  if (!requireLogin()) return;
  if (!Auth.user || Auth.user.role !== 'admin') {
    document.querySelector('main').innerHTML = '<div class="empty"><h2>Admin access only</h2></div>';
    return;
  }
  init();
})();

function init() {
  /* ---------- Tabs ---------- */
  document.getElementById('tabs').addEventListener('click', (e) => {
    const tab = e.target.dataset.tab;
    if (!tab) return;
    document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b === e.target));
    ['products', 'orders', 'messages'].forEach((t) => {
      document.getElementById('tab-' + t).style.display = t === tab ? '' : 'none';
    });
    if (tab === 'orders') loadOrders();
    if (tab === 'messages') loadMessages();
  });

  /* ---------- Stats ---------- */
  async function loadStats() {
    try {
      const s = await api('/admin/stats');
      document.getElementById('stats').innerHTML = `
        <div class="stat"><b>${s.users}</b>Users</div>
        <div class="stat"><b>${s.products}</b>Products</div>
        <div class="stat"><b>${s.orders}</b>Orders</div>
        <div class="stat"><b>${money(s.revenue)}</b>Revenue</div>`;
    } catch (err) { toast(err.message, 'error'); }
  }

  /* ---------- Products ---------- */
  let products = [];
  const table = document.getElementById('products-table');
  const form = document.getElementById('product-form');
  const pmsg = document.getElementById('p-msg');
  const val = (id) => document.getElementById(id).value;

  async function loadProducts() {
    products = await api('/products');
    table.innerHTML = `
      <tr><th>ID</th><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th></th></tr>
      ${products.map((p) => `
        <tr>
          <td>${p.id}</td>
          <td>${esc(p.name)}</td>
          <td>${esc(p.category)}</td>
          <td>${money(p.price)}</td>
          <td>${p.stock}</td>
          <td style="white-space:nowrap">
            <button class="btn small outline" data-edit="${p.id}">Edit</button>
            <button class="btn small danger" data-del="${p.id}">Delete</button>
          </td>
        </tr>`).join('')}`;
  }

  function resetForm() {
    form.reset();
    document.getElementById('p-id').value = '';
    document.getElementById('form-title').textContent = 'Add product';
    document.getElementById('p-cancel').style.display = 'none';
  }

  table.addEventListener('click', async (e) => {
    const editId = e.target.dataset.edit;
    const delId = e.target.dataset.del;
    if (editId) {
      const p = products.find((x) => x.id === editId);
      document.getElementById('p-id').value = p.id;
      document.getElementById('p-name').value = p.name;
      document.getElementById('p-price').value = p.price;
      document.getElementById('p-stock').value = p.stock;
      document.getElementById('p-category').value = p.category;
      document.getElementById('p-image').value = p.image;
      document.getElementById('p-desc').value = p.description;
      document.getElementById('form-title').textContent = 'Edit product #' + p.id;
      document.getElementById('p-cancel').style.display = '';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    if (delId && confirm('Delete this product?')) {
      try {
        await api('/products/' + delId, { method: 'DELETE' });
        toast('Product deleted', 'success');
        loadProducts(); loadStats();
      } catch (err) { toast(err.message, 'error'); }
    }
  });

  document.getElementById('p-cancel').onclick = resetForm;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    pmsg.className = 'form-msg';
    pmsg.textContent = '';
    const id = val('p-id');
    const body = {
      name: val('p-name'),
      price: val('p-price'),
      stock: val('p-stock'),
      category: val('p-category'),
      image: val('p-image'),
      description: val('p-desc'),
    };
    try {
      await api(id ? '/products/' + id : '/products', { method: id ? 'PUT' : 'POST', body });
      toast(id ? 'Product updated' : 'Product added', 'success');
      resetForm();
      loadProducts(); loadStats();
    } catch (err) {
      pmsg.className = 'form-msg error';
      pmsg.textContent = err.message;
    }
  });

  /* ---------- Orders ---------- */
  async function loadOrders() {
    const t = document.getElementById('orders-table');
    try {
      const orders = await api('/orders?all=1');
      t.innerHTML = `
        <tr><th>#</th><th>Customer</th><th>Items</th><th>Total</th><th>Ship to</th><th>Date</th><th>Status</th></tr>
        ${orders.length ? orders.map((o) => `
          <tr>
            <td>${o.id}</td>
            <td>${esc(o.userName)}</td>
            <td>${o.items.map((i) => `${esc(i.name)} × ${i.qty}`).join('<br>')}</td>
            <td>${money(o.total)}</td>
            <td>${esc(o.shipping.name)}<br>${esc(o.shipping.address)}<br>${esc(o.shipping.phone)}</td>
            <td>${new Date(o.createdAt).toLocaleDateString()}</td>
            <td>
              <select data-status="${o.id}">
                ${STATUSES.map((s) => `<option ${s === o.status ? 'selected' : ''}>${s}</option>`).join('')}
              </select>
            </td>
          </tr>`).join('') : '<tr><td colspan="7" class="empty">No orders yet</td></tr>'}`;
    } catch (err) { toast(err.message, 'error'); }
  }

  document.getElementById('orders-table').addEventListener('change', async (e) => {
    const id = e.target.dataset.status;
    if (!id) return;
    try {
      await api(`/orders/${id}/status`, { method: 'PATCH', body: { status: e.target.value } });
      toast('Status updated', 'success');
      loadStats();
    } catch (err) { toast(err.message, 'error'); }
  });

  /* ---------- Messages ---------- */
  async function loadMessages() {
    const t = document.getElementById('messages-table');
    try {
      const msgs = await api('/contact');
      t.innerHTML = `
        <tr><th>Date</th><th>Name</th><th>Email</th><th>Message</th></tr>
        ${msgs.length ? msgs.map((m) => `
          <tr>
            <td>${new Date(m.createdAt).toLocaleString()}</td>
            <td>${esc(m.name)}</td>
            <td><a href="mailto:${esc(m.email)}">${esc(m.email)}</a></td>
            <td>${esc(m.message)}</td>
          </tr>`).join('') : '<tr><td colspan="4" class="empty">No messages</td></tr>'}`;
    } catch (err) { toast(err.message, 'error'); }
  }

  loadStats();
  loadProducts().catch((err) => toast(err.message, 'error'));
}
