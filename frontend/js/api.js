// Le backend sert aussi le frontend : les appels API restent sur la même origine.
// Une URL différente peut être fournie avant ce script avec
// window.TICKETSHOP_API_BASE si l'API est déployée séparément.
const API_BASE = window.TICKETSHOP_API_BASE || '';

function getToken() {
  return localStorage.getItem('token') || '';
}

function setToken(token) {
  localStorage.setItem('token', token);
}

function removeToken() {
  localStorage.removeItem('token');
}

async function apiRequest(endpoint, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': getToken() ? `Bearer ${getToken()}` : '',
    ...options.headers
  };
  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers
  });
  if (res.status === 401) {
    removeToken();
    window.location.href = 'index.html';
    throw new Error('Session expirée');
  }
  return res;
}

window.AppAPI = { API_BASE, getToken, setToken, removeToken, apiRequest };

if ('serviceWorker' in navigator && window.location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/service-worker.js').catch((error) => {
      console.error('Enregistrement du service worker impossible:', error);
    });
  });
}
