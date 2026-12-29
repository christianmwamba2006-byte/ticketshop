const formLogin = document.getElementById('formLogin');
const formRegister = document.getElementById('formRegister');
const btnToRegister = document.getElementById('btnToRegister');
const btnToLogin = document.getElementById('btnToLogin');
const loginCard = document.getElementById('loginCard');
const registerCard = document.getElementById('registerCard');
const alertLogin = document.getElementById('alertLogin');
const alertRegister = document.getElementById('alertRegister');

function showAlert(el, msg, type = 'danger') {
  el.textContent = msg;
  el.className = `alert alert-${type}`;
  el.classList.remove('d-none');
  setTimeout(() => el.classList.add('d-none'), 4000);
}

// Basculer entre login et register
if (btnToRegister) btnToRegister.addEventListener('click', () => {
  loginCard.classList.add('d-none');
  registerCard.classList.remove('d-none');
});
if (btnToLogin) btnToLogin.addEventListener('click', () => {
  registerCard.classList.add('d-none');
  loginCard.classList.remove('d-none');
});

// Connexion
if (formLogin) {
  formLogin.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;
    if (!username || !password) {
      showAlert(alertLogin, 'Identifiants requis');
      return;
    }
    try {
      const res = await fetch(`${window.AppAPI.API_BASE}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (res.ok && data.token) {
        window.AppAPI.setToken(data.token);
        window.location.href = 'dashboard.html';
      } else {
        showAlert(alertLogin, data.message || 'Échec de la connexion');
      }
    } catch (err) {
      showAlert(alertLogin, err.message);
    }
  });
}

// Inscription
if (formRegister) {
  formRegister.addEventListener('submit', async (e) => {
    e.preventDefault();
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;
    const establishment_name = document.getElementById('regEstablishment').value.trim();
    const charge_price = document.getElementById('regChargePrice').value.trim();
    const lost_token_price = document.getElementById('regLostTokenPrice').value.trim();
    const theme_color = document.getElementById('regThemeColor').value;
    if (!username || !password) {
      showAlert(alertRegister, 'Identifiants requis');
      return;
    }
    try {
      const res = await fetch(`${window.AppAPI.API_BASE}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password, establishment_name, charge_price, lost_token_price, theme_color })
      });
      const data = await res.json();
      if (res.ok && data.token) {
        window.AppAPI.setToken(data.token);
        window.location.href = 'dashboard.html';
      } else {
        showAlert(alertRegister, data.message || 'Échec de l inscription');
      }
    } catch (err) {
      showAlert(alertRegister, err.message);
    }
  });
}