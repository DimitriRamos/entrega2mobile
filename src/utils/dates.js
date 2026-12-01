// src/utils/dates.js
// Datas do roteiro: o app exibe DD/MM/AAAA e salva no Firestore como ISO (AAAA-MM-DD).
// Os cálculos usam UTC para não sofrer com fuso horário / horário de verão.

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** Máscara enquanto o usuário digita: "12012027" -> "12/01/2027" */
export function maskDateInput(text) {
  const digits = text.replace(/\D/g, '').slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/** Máscara de horário: "930" -> "9:30", "0930" -> "09:30" */
export function maskTimeInput(text) {
  const digits = text.replace(/\D/g, '').slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, digits.length - 2)}:${digits.slice(-2)}`;
}

/** "HH:MM" válido? (vazio também vale: horário é opcional) */
export function isValidTime(time) {
  if (!time) return true;
  const match = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!match) return false;
  return Number(match[1]) < 24 && Number(match[2]) < 60;
}

const toUTC = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
};

const toISO = (date) => date.toISOString().slice(0, 10);

/** "12/01/2027" -> "2027-01-12" (ou null se a data não existir) */
export function brToISO(text) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(text || '');
  if (!match) return null;
  const [, d, m, y] = match.map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const valid =
    date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  return valid ? toISO(date) : null;
}

/** "2027-01-12" -> "12/01/2027" */
export function isoToBR(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

/** Dias entre duas datas ISO (fim - início) */
export function diffDays(startIso, endIso) {
  return Math.round((toUTC(endIso) - toUTC(startIso)) / 86400000);
}

export function addDays(iso, days) {
  const date = toUTC(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return toISO(date);
}

/** "2027-01-12" -> "ter, 12/01" */
export function formatDayLabel(iso) {
  const date = toUTC(iso);
  const dd = String(date.getUTCDate()).padStart(2, '0');
  const mm = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${WEEKDAYS[date.getUTCDay()]}, ${dd}/${mm}`;
}

/** Identificador simples para itens de listas */
export const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
