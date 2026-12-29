const API = window.AppAPI;
const cfgForm = document.getElementById('configForm');
const genForm = document.getElementById('generateForm');
const tokensGrid = document.getElementById('tokensGrid');
const lastNb = document.getElementById('lastNumberDisplay');
const nextNb = document.getElementById('nextNumberDisplay');
const gridInfo = document.getElementById('gridInfo');
const capacityWarning = document.getElementById('capacityWarning');
const appMessage = document.getElementById('appMessage');
const exportButtons = [
  document.getElementById('btnExportPng'),
  document.getElementById('btnExportPdf')
];

let currentCfg = {};
let configReady = false;
let isExporting = false;

function showMessage(message, type = 'danger') {
  appMessage.textContent = message;
  appMessage.className = `alert alert-${type}`;
}

function hideMessage() {
  appMessage.textContent = '';
  appMessage.className = 'alert d-none';
}

function formConfig() {
  return {
    establishment_name: document.getElementById('establishment_name').value.trim(),
    charge_price: document.getElementById('charge_price').value.trim(),
    lost_token_price: document.getElementById('lost_token_price').value.trim(),
    theme_color: document.getElementById('theme_color').value || '#0d6efd'
  };
}

function setTheme(color) {
  document.documentElement.style.setProperty('--token-color', color || '#0d6efd');
}

async function loadConfig() {
  try {
    const res = await API.apiRequest('/api/tickets/config');
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Impossible de charger la configuration.');

    currentCfg = data;
    configReady = true;
    document.getElementById('establishment_name').value = data.establishment_name || '';
    document.getElementById('charge_price').value = data.charge_price || '';
    document.getElementById('lost_token_price').value = data.lost_token_price || '';
    document.getElementById('theme_color').value = data.theme_color || '#0d6efd';
    document.getElementById('navUser').textContent = data.establishment_name || 'Utilisateur';
    lastNb.textContent = data.last_ticket_number ?? 0;
    nextNb.textContent = Number(data.last_ticket_number ?? 0) + 1;
    setTheme(data.theme_color);
    updatePreview();
  } catch (error) {
    showMessage(`Configuration indisponible : ${error.message}`);
    updatePreview();
  }
}

function computeGrid(widthMm, heightMm) {
  const sheetWidthMm = 210;
  const sheetHeightMm = 297;
  const marginMm = 5;
  const gapMm = 2;
  if (!Number.isFinite(widthMm) || !Number.isFinite(heightMm) || widthMm <= 0 || heightMm <= 0) {
    return { cols: 0, rows: 0, capacity: 0 };
  }

  const usableWidthMm = sheetWidthMm - 2 * marginMm;
  const usableHeightMm = sheetHeightMm - 2 * marginMm;
  const cols = Math.max(0, Math.floor((usableWidthMm + gapMm) / (widthMm + gapMm)));
  const rows = Math.max(0, Math.floor((usableHeightMm + gapMm) / (heightMm + gapMm)));
  return { cols, rows, capacity: cols * rows };
}

function applyPreset(widthMm, heightMm) {
  document.getElementById('token_width_mm').value = widthMm;
  document.getElementById('token_height_mm').value = heightMm;
  updatePreview();
}

document.querySelectorAll('[data-preset-width]').forEach((button) => {
  button.addEventListener('click', () => {
    applyPreset(Number(button.dataset.presetWidth), Number(button.dataset.presetHeight));
  });
});

function createToken(number, widthMm, heightMm, config) {
  const token = document.createElement('div');
  token.className = 'token';
  token.style.borderColor = config.theme_color || '#0d6efd';
  token.style.width = `${widthMm}mm`;
  token.style.height = `${heightMm}mm`;

  const header = document.createElement('div');
  header.className = 'token-header';
  header.style.backgroundColor = config.theme_color || '#0d6efd';
  header.textContent = config.establishment_name || 'Établissement';

  const body = document.createElement('div');
  body.className = 'token-body';
  body.appendChild(createTokenRow('CHARGE', config.charge_price || '—'));
  body.appendChild(createTokenRow('PERTE JETON', config.lost_token_price || '—'));

  const serial = document.createElement('div');
  serial.className = 'token-number';
  serial.textContent = `#${number}`;
  body.appendChild(serial);

  token.append(header, body);
  return token;
}

function createTokenRow(label, value) {
  const row = document.createElement('div');
  const labelElement = document.createElement('strong');
  labelElement.textContent = `${label} : `;
  row.append(labelElement, document.createTextNode(value));
  return row;
}

function renderGrid(startNumber, quantity, widthMm, heightMm, config) {
  tokensGrid.replaceChildren();
  for (let index = 0; index < quantity; index += 1) {
    tokensGrid.appendChild(createToken(startNumber + index, widthMm, heightMm, config));
  }
}

function updatePreview() {
  const widthMm = Number(document.getElementById('token_width_mm').value);
  const heightMm = Number(document.getElementById('token_height_mm').value);
  const quantity = Number(document.getElementById('quantity').value);
  const grid = computeGrid(widthMm, heightMm);
  const valid = Number.isInteger(quantity) && quantity > 0 && grid.capacity > 0;
  const exceedsCapacity = valid && quantity > grid.capacity;
  const config = formConfig();

  document.querySelectorAll('[data-preset-width]').forEach((button) => {
    const selected = Number(button.dataset.presetWidth) === widthMm
      && Number(button.dataset.presetHeight) === heightMm;
    button.classList.toggle('is-active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });

  gridInfo.textContent = `Grille A4 estimée : ${grid.cols} × ${grid.rows} = ${grid.capacity} jetons maximum`;
  if (!valid) {
    capacityWarning.textContent = 'Saisissez une quantité et des dimensions valides.';
    capacityWarning.classList.remove('d-none');
  } else if (exceedsCapacity) {
    capacityWarning.textContent = `La quantité (${quantity}) dépasse la capacité de cette feuille (${grid.capacity}).`;
    capacityWarning.classList.remove('d-none');
  } else {
    capacityWarning.classList.add('d-none');
  }

  setTheme(config.theme_color);
  if (valid && !exceedsCapacity) {
    const startNumber = Number(currentCfg.last_ticket_number ?? 0) + 1;
    renderGrid(startNumber, quantity, widthMm, heightMm, config);
    document.getElementById('sheetInfo').textContent = `Aperçu #${startNumber} → #${startNumber + quantity - 1}`;
  } else {
    tokensGrid.replaceChildren();
    document.getElementById('sheetInfo').textContent = 'Ajustez la quantité ou la taille';
  }

  exportButtons.forEach((button) => {
    button.disabled = isExporting || !configReady || !valid || exceedsCapacity;
  });
}

async function saveFormConfig() {
  const res = await API.apiRequest('/api/tickets/config', {
    method: 'PUT',
    body: JSON.stringify(formConfig())
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.message || 'Impossible d’enregistrer la configuration.');
  currentCfg = data.config;
  document.getElementById('navUser').textContent = currentCfg.establishment_name || 'Utilisateur';
  return currentCfg;
}

cfgForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  hideMessage();
  try {
    await saveFormConfig();
    setTheme(currentCfg.theme_color);
    updatePreview();
    showMessage('Configuration enregistrée.', 'success');
  } catch (error) {
    showMessage(error.message);
  }
});

genForm.addEventListener('submit', (event) => {
  event.preventDefault();
  updatePreview();
});

function updateCounter(lastNumber) {
  currentCfg.last_ticket_number = lastNumber;
  lastNb.textContent = lastNumber;
  nextNb.textContent = Number(lastNumber) + 1;
}

async function createExport(format) {
  if (typeof window.html2canvas !== 'function') {
    throw new Error('La bibliothèque d’export PNG/PDF ne s’est pas chargée. Vérifiez la connexion Internet.');
  }

  const canvas = await window.html2canvas(document.getElementById('a4Sheet'), {
    scale: 3,
    backgroundColor: '#ffffff',
    useCORS: true
  });
  const filenameBase = `tickets-${Date.now()}`;

  if (format === 'png') {
    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('Impossible de créer le fichier PNG.');
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenameBase}.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    return;
  }

  if (!window.jspdf?.jsPDF) {
    throw new Error('La bibliothèque PDF ne s’est pas chargée. Vérifiez la connexion Internet.');
  }
  const pdf = new window.jspdf.jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pdf.addImage(canvas.toDataURL('image/png'), 'PNG', 0, 0, 210, 297);
  pdf.save(`${filenameBase}.pdf`);
}

async function generateAndDownload(format) {
  if (isExporting) return;
  hideMessage();

  const quantity = Number(document.getElementById('quantity').value);
  const widthMm = Number(document.getElementById('token_width_mm').value);
  const heightMm = Number(document.getElementById('token_height_mm').value);
  const grid = computeGrid(widthMm, heightMm);
  if (!Number.isInteger(quantity) || quantity <= 0 || grid.capacity <= 0 || quantity > grid.capacity) {
    updatePreview();
    return;
  }

  isExporting = true;
  updatePreview();
  try {
    if (typeof window.html2canvas !== 'function') {
      throw new Error('La bibliothèque d’export ne s’est pas chargée. Aucun numéro n’a été réservé.');
    }
    if (format === 'pdf' && !window.jspdf?.jsPDF) {
      throw new Error('La bibliothèque PDF ne s’est pas chargée. Aucun numéro n’a été réservé.');
    }

    // Enregistre d'abord les valeurs visibles afin que l'aperçu et le snapshot du lot concordent.
    await saveFormConfig();
    const response = await API.apiRequest('/api/tickets/generate', {
      method: 'POST',
      body: JSON.stringify({ quantity, token_width_mm: widthMm, token_height_mm: heightMm })
    });
    const batch = await response.json();
    if (!response.ok) throw new Error(batch.message || 'La génération du lot a échoué.');

    updateCounter(batch.end_number);
    renderGrid(batch.start_number, batch.quantity, batch.dimensions.width_mm, batch.dimensions.height_mm, batch.config);
    document.getElementById('sheetInfo').textContent = `Lot #${batch.start_number} → #${batch.end_number}`;
    try {
      await createExport(format);
      showMessage(`Lot #${batch.start_number} à #${batch.end_number} téléchargé.`, 'success');
    } catch (error) {
      showMessage(`Lot enregistré (#${batch.start_number} à #${batch.end_number}), mais l’export a échoué : ${error.message}`);
    }
  } catch (error) {
    showMessage(error.message);
  } finally {
    isExporting = false;
    updatePreview();
  }
}

document.getElementById('btnExportPng').addEventListener('click', () => generateAndDownload('png'));
document.getElementById('btnExportPdf').addEventListener('click', () => generateAndDownload('pdf'));
[
  'token_width_mm',
  'token_height_mm',
  'quantity',
  'theme_color',
  'establishment_name',
  'charge_price',
  'lost_token_price'
].forEach((id) => document.getElementById(id).addEventListener('input', updatePreview));

updatePreview();
loadConfig();
