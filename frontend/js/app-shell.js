(() => {
  const API = window.AppAPI;
  const navUser = document.getElementById('navUser');
  const logoutButton = document.getElementById('btnLogout');

  if (!API.getToken()) {
    window.location.replace('index.html');
    return;
  }

  if (logoutButton) {
    logoutButton.addEventListener('click', () => {
      API.removeToken();
      window.location.href = 'index.html';
    });
  }

  if (navUser) {
    API.apiRequest('/api/auth/me')
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message || 'Impossible de charger le compte.');
        navUser.textContent = data.user.establishment_name || data.user.username || 'Utilisateur';
        navUser.title = navUser.textContent;
      })
      .catch((error) => console.error('Chargement de la barre de navigation impossible :', error));
  }
})();
