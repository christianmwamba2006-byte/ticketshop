const API = window.AppAPI;
const historyList = document.getElementById('historyList');
const historyMessage = document.getElementById('historyMessage');

function showHistoryError(message) {
  historyMessage.textContent = message;
  historyMessage.className = 'alert alert-danger';
}

function formatCreatedAt(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

async function loadHistory() {
  try {
    const response = await API.apiRequest('/api/tickets/history');
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Impossible de charger l’historique.');

    historyList.replaceChildren();
    if (!Array.isArray(data.batches) || data.batches.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'history-empty';
      empty.textContent = 'Aucun lot généré pour le moment.';
      historyList.appendChild(empty);
      return;
    }

    for (const batch of data.batches) {
      const row = document.createElement('article');
      row.className = 'history-row';
      const range = document.createElement('strong');
      range.className = 'history-range';
      range.textContent = `#${batch.start_number} → #${batch.end_number}`;
      const quantity = document.createElement('span');
      quantity.className = 'history-quantity';
      quantity.textContent = `${batch.quantity} jeton${Number(batch.quantity) === 1 ? '' : 's'}`;
      const details = document.createElement('span');
      details.className = 'history-meta';
      details.textContent = `${batch.token_width_mm} × ${batch.token_height_mm} mm · ${formatCreatedAt(batch.created_at)}`;
      row.append(range, quantity, details);
      historyList.appendChild(row);
    }
  } catch (error) {
    showHistoryError(`Historique indisponible : ${error.message}`);
    historyList.replaceChildren();
  }
}

loadHistory();
