// src/services/currencyService.js
// Cotação de moedas para o orçamento da viagem (APIs públicas, sem chave).
// 1ª opção: open.er-api.com  ·  2ª opção: fawazahmed0/currency-api (via jsDelivr)

const ratesCache = {}; // { BRL: { rates: { JPY: 27.5, ... }, date: '...' } }

async function fetchFromErApi(base) {
  const response = await fetch(`https://open.er-api.com/v6/latest/${base}`);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const json = await response.json();
  if (json.result !== 'success') throw new Error('Resposta inválida');
  // "Tue, 01 Dec 2026 00:00:01 +0000" -> "2026-12-01"
  const updated = new Date(json.time_last_update_utc);
  return {
    rates: json.rates,
    date: Number.isNaN(updated.getTime()) ? null : updated.toISOString().slice(0, 10),
  };
}

async function fetchFromCurrencyApi(base) {
  const code = base.toLowerCase();
  const response = await fetch(
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/${code}.json`,
  );
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const json = await response.json();
  const rates = Object.fromEntries(
    Object.entries(json[code] ?? {}).map(([k, v]) => [k.toUpperCase(), v]),
  );
  return { rates, date: json.date ?? null };
}

async function getRates(base) {
  if (!ratesCache[base]) {
    try {
      ratesCache[base] = await fetchFromErApi(base);
    } catch (error) {
      console.warn('open.er-api indisponível, usando currency-api:', error.message);
      ratesCache[base] = await fetchFromCurrencyApi(base);
    }
  }
  return ratesCache[base];
}

/**
 * Quanto vale 1 unidade de `base` em `target`.
 * Ex.: getExchangeRate('BRL', 'JPY') -> { rate: 27.5, date: '2026-12-01' }
 */
export async function getExchangeRate(base, target) {
  if (!base || !target || base === target) return { rate: 1, date: null };
  const { rates, date } = await getRates(base);
  const rate = rates[target];
  if (!rate) throw new Error(`Cotação de ${target} indisponível.`);
  return { rate, date };
}

/** Formata valor como moeda (R$ 1.234,56 / ¥ 12.345); cai para "JPY 12345.00" se o Intl não conhecer */
export function formatMoney(value, currency) {
  const number = Number.isFinite(value) ? value : 0;
  try {
    return new Intl.NumberFormat('pt-BR', { style: 'currency', currency }).format(number);
  } catch (error) {
    return `${currency} ${number.toFixed(2)}`;
  }
}

/** "1.500,50" -> 1500.5 · "3.000" -> 3000 · "1500.5" -> 1500.5 */
export function parseMoneyInput(text) {
  if (!text) return 0;
  let clean = String(text).replace(/[^\d.,]/g, '');
  if (clean.includes(',')) {
    // Formato brasileiro: "1.500,50" -> 1500.50
    clean = clean.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) {
    // Só pontos de milhar: "3.000" ou "1.500.000"
    clean = clean.replace(/\./g, '');
  }
  const value = parseFloat(clean);
  return Number.isFinite(value) ? value : 0;
}
