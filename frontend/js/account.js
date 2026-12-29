const API = window.AppAPI;
const accountMessage = document.getElementById('accountMessage');
const usernameForm = document.getElementById('usernameForm');
const passwordForm = document.getElementById('passwordForm');
const usernameInput = document.getElementById('accountUsername');

function showAccountMessage(message, type = 'success') {
  accountMessage.textContent = message;
  accountMessage.className = `alert alert-${type}`;
}

async function readResponse(response, fallbackMessage) {
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || fallbackMessage);
  return data;
}

async function loadAccount() {
  try {
    const data = await readResponse(await API.apiRequest('/api/auth/me'), 'Impossible de charger les informations du compte.');
    usernameInput.value = data.user.username || '';
  } catch (error) {
    showAccountMessage(error.message, 'danger');
  }
}

usernameForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submitButton = usernameForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const data = await readResponse(await API.apiRequest('/api/auth/account/username', {
      method: 'PUT',
      body: JSON.stringify({ username: usernameInput.value.trim() })
    }), 'Impossible de modifier le nom d’utilisateur.');
    API.setToken(data.token);
    usernameInput.value = data.user.username;
    showAccountMessage(data.message || 'Nom d’utilisateur enregistré.');
  } catch (error) {
    showAccountMessage(error.message, 'danger');
  } finally {
    submitButton.disabled = false;
  }
});

passwordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const currentPassword = document.getElementById('currentPassword').value;
  const newPassword = document.getElementById('newPassword').value;
  const confirmPassword = document.getElementById('confirmPassword').value;
  if (newPassword.length < 8) {
    showAccountMessage('Le nouveau mot de passe doit contenir au moins 8 caractères.', 'danger');
    return;
  }
  if (new TextEncoder().encode(newPassword).length > 72) {
    showAccountMessage('Le nouveau mot de passe ne peut pas dépasser 72 octets.', 'danger');
    return;
  }
  if (newPassword !== confirmPassword) {
    showAccountMessage('La confirmation ne correspond pas au nouveau mot de passe.', 'danger');
    return;
  }

  const submitButton = passwordForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  try {
    const data = await readResponse(await API.apiRequest('/api/auth/account/password', {
      method: 'PUT',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword })
    }), 'Impossible de modifier le mot de passe.');
    if (data.token) API.setToken(data.token);
    passwordForm.reset();
    showAccountMessage(data.message || 'Mot de passe mis à jour.');
  } catch (error) {
    showAccountMessage(error.message, 'danger');
  } finally {
    submitButton.disabled = false;
  }
});

loadAccount();
