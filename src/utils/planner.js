// src/utils/planner.js
// Constantes e cálculos do planejamento de viagem (cronograma, checklist e orçamento).
import { diffDays, newId } from './dates';

export const MAX_TRIP_DAYS = 60;

export const ITEM_TYPES = [
  { value: 'attraction', label: 'Atração', icon: 'camera-outline' },
  { value: 'restaurant', label: 'Restaurante', icon: 'restaurant-outline' },
  { value: 'transport', label: 'Transporte', icon: 'bus-outline' },
  { value: 'other', label: 'Outro', icon: 'ellipsis-horizontal-circle-outline' },
];

export const DEFAULT_CHECKLIST_TEXTS = [
  'Comprar passagens',
  'Reservar hotel',
  'Tirar visto',
  'Seguro viagem',
  'Fazer mala',
];

export const defaultChecklist = () =>
  DEFAULT_CHECKLIST_TEXTS.map((text) => ({ id: newId(), text, done: false }));

export const BUDGET_CATEGORIES = [
  { key: 'lodging', label: 'Hospedagem', icon: 'bed-outline' },
  { key: 'food', label: 'Alimentação', icon: 'fast-food-outline' },
  { key: 'tours', label: 'Passeios', icon: 'ticket-outline' },
  { key: 'transport', label: 'Transporte', icon: 'car-outline' },
];

export const BASE_CURRENCIES = ['BRL', 'USD', 'EUR'];

/** Quantidade de dias da viagem (início e fim inclusos), ou 0 se as datas forem inválidas */
export function tripLength(trip) {
  if (!trip?.startDate || !trip?.endDate) return 0;
  const days = diffDays(trip.startDate, trip.endDate) + 1;
  return days > 0 ? days : 0;
}

export function budgetTotal(budget) {
  if (!budget) return 0;
  return BUDGET_CATEGORIES.reduce((sum, c) => sum + (Number(budget[c.key]) || 0), 0);
}

/** Primeira moeda do país: { code: 'JPY', name: 'Japanese yen', symbol: '¥' } */
export function localCurrency(currencies) {
  const [code, info] = Object.entries(currencies ?? {})[0] ?? [];
  return code ? { code, name: info?.name ?? code, symbol: info?.symbol ?? '' } : null;
}

/** Itens do dia ordenados por horário (sem horário vão para o fim) */
export function sortByTime(items = []) {
  const key = (t) => (t ? t.padStart(5, '0') : '99:99');
  return [...items].sort((a, b) => key(a.time).localeCompare(key(b.time)));
}
