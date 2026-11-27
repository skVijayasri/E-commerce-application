const root = document.getElementById('cart-root');

function renderCart() {
  const items = Cart.get();
  if (!items.length) {
    root.innerHTML = `<div class="empty"><p>Your cart is empty.</p><br><a class="btn" href="shop.html">Continue shopping</a></div>`;
    return;
  }

  const user = Auth.user;
  root.innerHTML = `
    <div class="cart-layout">
      <div>
        ${items.map((i) => `
          <div class="cart-item">
            <img src="${esc(i.image)}" alt="${esc(i.name)}" />
            <div>
              <b>${esc(i.name)}</b>
              <div class="muted">${money(i.price)} each</div>
              <div class="qty">
                <button data-dec="${i.id}">−</button>
                <span>${i.qty}</span>
                <button data-inc="${i.id}">+</button>
              </div>
            </div>
            <div style="text-align:right">
              <b>${money(i.price * i.qty)}</b><br />
              <button class="link-btn" data-rm="${i.id}">Remove</button>
            </div>
          </div>`).join('')}
        <button class="btn outline small" id="clear">Clear cart</button>
      </div>

      <div class="summary">
        <h3>Order summary</h3>
        <div class="total"><span>Total</span><span>${money(Cart.total())}</span></div>
        ${user ? checkoutForm(user) : `
          <p class="muted">Please log in to place your order.</p><br />
          <a class="btn block" style="text-align:center"
             href="login.html?next=cart.html">Login to checkout</a>`}
      </div>
    </div>`;
}

function checkoutForm(user) {
  return `
    <form id="checkout" novalidate>
      <label for="name">Full name</label>
      <input id="name" value="${esc(user.name)}" required />
      <label for="phone">Phone</label>
      <input id="phone" type="tel" placeholder="10-digit mobile number" required />
      <label for="address">Delivery address</label>
      <textarea id="address" style="min-height:80px" required></textarea>
      <label for="payment">Payment</label>
      <select id="payment">
        <option>Cash on Delivery</option>
        <option>UPI (pay on delivery)</option>
      </select>
      <button class="btn block" id="place" type="submit">Place order</button>
      <div id="msg" class="form-msg"></div>
    </form>`;
}

root.addEventListener('click', (e) => {
  const t = e.target;
  const num = (v) => String(v); // MongoDB ids are strings
  if (t.dataset.inc) {
    const it = Cart.get().find((i) => i.id === num(t.dataset.inc));
    if (it.qty >= it.stock) toast('No more stock available', 'error');
    else Cart.setQty(it.id, it.qty + 1);
    renderCart();
  } else if (t.dataset.dec) {
    const it = Cart.get().find((i) => i.id === num(t.dataset.dec));
    Cart.setQty(it.id, it.qty - 1);
    renderCart();
  } else if (t.dataset.rm) {
    Cart.remove(num(t.dataset.rm));
    renderCart();
  } else if (t.id === 'clear') {
    Cart.clear();
    renderCart();
  }
});

root.addEventListener('submit', async (e) => {
  if (e.target.id !== 'checkout') return;
  e.preventDefault();
  const msg = document.getElementById('msg');
  const btn = document.getElementById('place');
  msg.textContent = '';
  btn.disabled = true;
  try {
    const order = await api('/orders', {
      method: 'POST',
      body: {
        items: Cart.get().map((i) => ({ productId: i.id, qty: i.qty })),
        shipping: {
          name: document.getElementById('name').value,
          phone: document.getElementById('phone').value,
          address: document.getElementById('address').value,
          payment: document.getElementById('payment').value,
        },
      },
    });
    Cart.clear();
    root.innerHTML = `
      <div class="empty">
        <h2 style="color:var(--success)">✅ Order placed!</h2>
        <p>Your order #${order.id} for <b>${money(order.total)}</b> has been placed.</p><br />
        <a class="btn" href="orders.html">View my orders</a>
        <a class="btn outline" href="shop.html">Continue shopping</a>
      </div>`;
  } catch (err) {
    msg.className = 'form-msg error';
    msg.textContent = err.message;
    btn.disabled = false;
    if (!Auth.token) setTimeout(() => (location.href = 'login.html?next=cart.html'), 1200);
  }
});

renderCart();
