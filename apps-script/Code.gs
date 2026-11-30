// Google Apps Script Web App for A Ordem no Cárcere - Pré-Lançamento
// Deploy as Web App: Execute as Me, Who has access: Anyone

const PROPERTIES = PropertiesService.getScriptProperties();
const MASTER_SHEET_ID = PROPERTIES.getProperty('MASTER_SHEET_ID');
const ADMIN_SECRET = PROPERTIES.getProperty('ADMIN_SECRET');
const ALLOWED_ORIGINS = [
  'https://lancamento-livro.vercel.app',
  'http://localhost:3000',
];

const SHEET_HEADERS = [
  'ID da Reserva',
  'Data / Hora',
  'Nome Completo',
  'E-mail',
  'WhatsApp',
  'Modalidade',
  'Região (Brasília-DF)',
  'Lançamento Presencial',
  'Quantidade',
  'Dedicatória / Observações',
  'Sincronizado em',
];

const FORMAT_LABELS = {
  brasilia_fisico: 'Livro físico em Brasília-DF (entrega / retirada local)',
  editora_desconto: 'Link com desconto da editora (online / envio nacional)',
  ambos: 'Ambos: físico em Brasília-DF + link com desconto da editora',
};

const LAUNCH_LABELS = {
  sim: 'Sim, desejo participar do lançamento presencial em Brasília-DF',
  talvez: 'Talvez — avise data e local quando confirmados',
  nao: 'Não poderei comparecer presencialmente',
};

function doPost(e) {
  // Handle CORS preflight
  if (e.httpMethod === 'OPTIONS') {
    return corsResponse();
  }

  try {
    // Rate limiting (simple: 20 requests per minute per IP)
    const ip = getClientIP(e);
    if (!checkRateLimit(ip)) {
      return errorResponse(429, 'Rate limit exceeded. Try again later.');
    }

    // Validate origin
    const origin = e.headers?.Origin || e.headers?.origin;
    if (origin && !ALLOWED_ORIGINS.includes(origin)) {
      return errorResponse(403, 'Origin not allowed');
    }

    // Parse request body
    let data;
    try {
      data = JSON.parse(e.postData?.contents || '{}');
    } catch {
      return errorResponse(400, 'Invalid JSON body');
    }

    // Admin actions (delete / mark as synced) are protected by the shared secret.
    const action = String(data.action || '').toLowerCase();
    if (action === 'delete' || action === 'mark-synced') {
      const secret = data.secret || e.parameter?.secret;
      if (secret !== ADMIN_SECRET) {
        return errorResponse(401, 'Unauthorized');
      }

      if (action === 'delete') {
        return handleDeleteReservation(data.id);
      }
      return handleMarkSynced(data.ids, data.syncedAt);
    }

    // Validate required fields
    const validation = validateReservation(data);
    if (!validation.valid) {
      return errorResponse(400, validation.error);
    }

    // Sanitize and prepare data
    const sanitized = sanitizeInput(data);
    const reservationId = appendToMasterSheet(sanitized);

    return jsonResponse({
      id: reservationId,
      createdAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error in doPost:', error);
    return errorResponse(500, 'Internal server error');
  }
}

function doGet(e) {
  // Handle CORS preflight
  if (e.httpMethod === 'OPTIONS') {
    return corsResponse();
  }

  try {
    // Health check or summary (protected by secret)
    const secret = e.parameter?.secret;
    if (secret !== ADMIN_SECRET) {
      return errorResponse(401, 'Unauthorized');
    }

    const action = String(e.parameter?.action || '').toLowerCase();
    if (action === 'reservations' || action === 'list') {
      return jsonResponse({ reservations: getReservations() });
    }

    const totalCount = getTotalReservations();
    return jsonResponse({ totalCount });
  } catch (error) {
    console.error('Error in doGet:', error);
    return errorResponse(500, 'Internal server error');
  }
}

function getClientIP(e) {
  // Apps Script doesn't expose client IP directly
  // Use a combination of headers if available
  return e.headers?.['x-forwarded-for']?.split(',')[0]?.trim() ||
         e.headers?.['x-real-ip'] ||
         'unknown';
}

function checkRateLimit(ip) {
  const key = `ratelimit:${ip}`;
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute
  const limit = 20;

  const scriptProps = PropertiesService.getScriptProperties();
  const data = scriptProps.getProperty(key);

  if (!data) {
    scriptProps.setProperty(key, JSON.stringify({ count: 1, resetAt: now + windowMs }));
    return true;
  }

  const parsed = JSON.parse(data);
  if (now > parsed.resetAt) {
    scriptProps.setProperty(key, JSON.stringify({ count: 1, resetAt: now + windowMs }));
    return true;
  }

  if (parsed.count >= limit) {
    return false;
  }

  parsed.count++;
  scriptProps.setProperty(key, JSON.stringify(parsed));
  return true;
}

function validateReservation(data) {
  const fullName = sanitizeText(data.fullName, 140);
  const email = sanitizeText(data.email, 160).toLowerCase();
  const whatsapp = sanitizeText(data.whatsapp, 40);

  if (fullName.length < 3) {
    return { valid: false, error: 'Informe seu nome completo.' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Informe um e-mail válido.' };
  }

  const digits = whatsapp.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) {
    return { valid: false, error: 'Informe um WhatsApp válido com DDD.' };
  }

  if (
    data.formatPreference !== 'brasilia_fisico' &&
    data.formatPreference !== 'editora_desconto' &&
    data.formatPreference !== 'ambos'
  ) {
    return { valid: false, error: 'Selecione como deseja adquirir o livro.' };
  }

  if (
    data.inPersonLaunch !== 'sim' &&
    data.inPersonLaunch !== 'talvez' &&
    data.inPersonLaunch !== 'nao'
  ) {
    return { valid: false, error: 'Informe se deseja participar do lançamento presencial.' };
  }

  return { valid: true };
}

function sanitizeText(input, maxLen) {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function sanitizeInput(data) {
  return {
    fullName: sanitizeText(data.fullName, 140),
    email: sanitizeText(data.email, 160).toLowerCase(),
    whatsapp: sanitizeText(data.whatsapp, 40),
    formatPreference: data.formatPreference,
    dfRegion: sanitizeText(data.dfRegion, 120),
    inPersonLaunch: data.inPersonLaunch,
    quantity: sanitizeText(data.quantity, 40) || '1 exemplar',
    notes: sanitizeText(data.notes, 600),
  };
}

function appendToMasterSheet(data) {
  if (!MASTER_SHEET_ID) {
    throw new Error('Master Sheet ID not configured. Set MASTER_SHEET_ID in script properties.');
  }

  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  const sheet = ss.getSheets()[0]; // First sheet

  ensureSheetHeaders(sheet);

  const reservationId = Utilities.getUuid();
  const now = new Date();
  const formattedDate = now.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

  const formatLabel = FORMAT_LABELS[data.formatPreference] || data.formatPreference;
  const launchLabel = LAUNCH_LABELS[data.inPersonLaunch] || data.inPersonLaunch;
  const dfRegion = data.formatPreference === 'editora_desconto' ? '—' : (data.dfRegion || 'Não informada');

  const row = [
    reservationId,
    formattedDate,
    data.fullName,
    data.email,
    data.whatsapp,
    formatLabel,
    dfRegion,
    launchLabel,
    data.quantity,
    data.notes || '',
  ];

  sheet.appendRow(row);
  return reservationId;
}

function getMasterSheet() {
  if (!MASTER_SHEET_ID) {
    throw new Error('Master Sheet ID not configured. Set MASTER_SHEET_ID in script properties.');
  }
  return SpreadsheetApp.openById(MASTER_SHEET_ID).getSheets()[0];
}

function ensureSheetHeaders(sheet) {
  const firstRow = sheet.getRange(1, 1, 1, SHEET_HEADERS.length).getValues()[0];
  if (firstRow.join('|') !== SHEET_HEADERS.join('|')) {
    sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setValues([SHEET_HEADERS]);
    sheet.setFrozenRows(1);
  }
}

function handleDeleteReservation(rawId) {
  const id = sanitizeText(rawId, 64);
  if (!id) {
    return errorResponse(400, 'ID da reserva inválido.');
  }

  const sheet = getMasterSheet();
  ensureSheetHeaders(sheet);

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return errorResponse(404, 'Reserva não encontrada.');
  }

  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const rowsToDelete = [];
  for (let i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === id) {
      rowsToDelete.push(i + 2);
    }
  }

  if (rowsToDelete.length === 0) {
    return errorResponse(404, 'Reserva não encontrada.');
  }

  rowsToDelete.reverse().forEach((row) => sheet.deleteRow(row));
  return jsonResponse({ deleted: true, deletedCount: rowsToDelete.length });
}

function handleMarkSynced(rawIds, rawSyncedAt) {
  const ids = Array.isArray(rawIds)
    ? Array.from(new Set(rawIds.map((id) => sanitizeText(id, 64)).filter(Boolean)))
    : [];

  const syncedAt = sanitizeText(rawSyncedAt, 40) || new Date().toISOString();
  if (ids.length === 0) {
    return jsonResponse({ updatedCount: 0, syncedAt });
  }

  const sheet = getMasterSheet();
  ensureSheetHeaders(sheet);

  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return jsonResponse({ updatedCount: 0, syncedAt });
  }

  const idsInSheet = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const syncColumn = SHEET_HEADERS.length;
  const syncValues = sheet.getRange(2, syncColumn, lastRow - 1, 1).getValues();
  const targetIds = new Set(ids);
  let updatedCount = 0;

  for (let i = 0; i < idsInSheet.length; i++) {
    if (targetIds.has(String(idsInSheet[i][0] || '').trim())) {
      syncValues[i][0] = syncedAt;
      updatedCount++;
    }
  }

  if (updatedCount > 0) {
    sheet.getRange(2, syncColumn, lastRow - 1, 1).setValues(syncValues);
  }

  return jsonResponse({ updatedCount, syncedAt });
}

function getTotalReservations() {
  if (!MASTER_SHEET_ID) {
    return 0;
  }

  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  // Subtract 1 for header row
  return Math.max(0, lastRow - 1);
}

/**
 * Returns the master sheet rows as normalized reservation records.
 * Labels are converted back to the keys used by the admin UI.
 */
function getReservations() {
  if (!MASTER_SHEET_ID) {
    return [];
  }

  const ss = SpreadsheetApp.openById(MASTER_SHEET_ID);
  const sheet = ss.getSheets()[0];
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) {
    return [];
  }

  const rows = sheet
    .getRange(2, 1, lastRow - 1, SHEET_HEADERS.length)
    .getValues();

  return rows
    .filter((row) => String(row[0] || '').trim())
    .map((row) => ({
      id: String(row[0]).trim(),
      createdAt: parseSheetDate(row[1]),
      fullName: String(row[2] || ''),
      email: String(row[3] || '').toLowerCase(),
      whatsapp: String(row[4] || ''),
      formatPreference: keyFromLabel(row[5], FORMAT_LABELS, 'brasilia_fisico'),
      dfRegion: String(row[6] || '').trim() === '—' ? '' : String(row[6] || '').trim(),
      inPersonLaunch: keyFromLabel(row[7], LAUNCH_LABELS, 'talvez'),
      quantity: String(row[8] || '').trim() || '1 exemplar',
      notes: String(row[9] || ''),
      syncedToSheetAt: String(row[10] || '').trim()
        ? parseSheetDate(row[10])
        : undefined,
    }))
    .reverse();
}

function keyFromLabel(value, labels, fallback) {
  const text = String(value || '').trim();
  for (const key of Object.keys(labels)) {
    if (labels[key] === text) return key;
  }
  return Object.prototype.hasOwnProperty.call(labels, text) ? text : fallback;
}

function parseSheetDate(value) {
  if (value instanceof Date) {
    return value.toISOString();
  }

  const text = String(value || '').trim();
  if (!text) {
    return new Date().toISOString();
  }

  const direct = new Date(text);
  if (!isNaN(direct.getTime())) {
    return direct.toISOString();
  }

  // Format written by appendToMasterSheet: dd/MM/yyyy, HH:mm:ss (America/Sao_Paulo)
  const match = text.match(/^(\d{2})\/(\d{2})\/(\d{4})[,\s]+(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (match) {
    return new Date(
      Date.UTC(
        Number(match[3]),
        Number(match[2]) - 1,
        Number(match[1]),
        Number(match[4]) - 3,
        Number(match[5]),
        Number(match[6] || 0)
      )
    ).toISOString();
  }

  return new Date().toISOString();
}

function corsResponse() {
  return ContentService.createTextOutput('').setMimeType(
    ContentService.MimeType.TEXT
  );
}

function jsonResponse(data, status = 200) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(
    ContentService.MimeType.JSON
  );
}

function errorResponse(status, message) {
  return ContentService.createTextOutput(
    JSON.stringify({ error: message })
  ).setMimeType(ContentService.MimeType.JSON);
}

/**
 * Setup function - run once to create the master spreadsheet
 * After running, copy the spreadsheet ID and set it in script properties as MASTER_SHEET_ID
 */
function setupMasterSpreadsheet() {
  const ss = SpreadsheetApp.create('A Ordem no Cárcere — Pré-Lançamento (Reservas)');
  const sheet = ss.getSheets()[0];
  sheet.setName('Reservas');
  sheet.getRange(1, 1, 1, SHEET_HEADERS.length).setValues([SHEET_HEADERS]);
  sheet.setFrozenRows(1);
  
  // Set column widths
  sheet.setColumnWidth(1, 200); // ID
  sheet.setColumnWidth(2, 180); // Date
  sheet.setColumnWidth(3, 200); // Name
  sheet.setColumnWidth(4, 250); // Email
  sheet.setColumnWidth(5, 150); // WhatsApp
  sheet.setColumnWidth(6, 300); // Format
  sheet.setColumnWidth(7, 150); // Region
  sheet.setColumnWidth(8, 300); // Launch
  sheet.setColumnWidth(9, 150); // Quantity
  sheet.setColumnWidth(10, 300); // Notes
  sheet.setColumnWidth(11, 180); // Synced at
  
  console.log('Master Spreadsheet ID:', ss.getId());
  console.log('Spreadsheet URL:', ss.getUrl());
  
  return ss.getId();
}

/**
 * Generate a random admin secret
 */
function generateAdminSecret() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let secret = '';
  for (let i = 0; i < 32; i++) {
    secret += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  console.log('Admin Secret:', secret);
  return secret;
}