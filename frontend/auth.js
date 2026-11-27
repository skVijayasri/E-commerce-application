/* Handles both login.html and register.html */
(function () {
  const form = document.getElementById('auth-form');
  const msg = document.getElementById('msg');
  const mode = form.dataset.mode;

  // already logged in -> go home
  if (Auth.token) location.href = 'index.html';

  // only allow redirects to local pages
  function nextPage() {
    const n = new URLSearchParams(location.search).get('next');
    return n && /^[a-zA-Z0-9_\-]+\.html$/.test(n) ? n : 'index.html';
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.className = 'form-msg';
    msg.textContent = '';

    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const body = { email, password };

    if (mode === 'register') {
      body.name = document.getElementById('name').value.trim();
      if (password !== document.getElementById('confirm').value) {
        msg.className = 'form-msg error';
        msg.textContent = 'Passwords do not match';
        return;
      }
    }

    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const data = await api('/auth/' + mode, { method: 'POST', body });
      Auth.set(data.token, data.user);
      location.href = nextPage();
    } catch (err) {
      msg.className = 'form-msg error';
      msg.textContent = err.message;
      btn.disabled = false;
    }
  });
})();
