// src/services/firestoreService.js
// CRUD da coleção `trips` no Firestore, sempre vinculado ao `uid` do usuário.
//
// Estrutura de um documento (id = `${uid}_${cca3}`, evitando duplicatas do mesmo país):
// {
//   uid, countryCode, countryName, capital, region, flagUrl, cca2,
//   currencies: { JPY: { name, symbol } },          // moeda local (orçamento)
//   status: 'want' | 'visited',
//   notes: string,
//   // Planejamento da viagem (TripPlannerScreen):
//   startDate, endDate: 'AAAA-MM-DD',
//   itinerary: { '1': [{ id, time, title, type }], '2': [...] },   // por dia
//   checklist: [{ id, text, done }],
//   budget: { baseCurrency: 'BRL', lodging, food, tours, transport },
//   createdAt, updatedAt
// }

import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from '../../firebaseConfig';

const TRIPS = 'trips';

export const TRIP_STATUS = {
  WANT: 'want',
  VISITED: 'visited',
};

const tripId = (uid, countryCode) => `${uid}_${countryCode}`;

/** CREATE / UPDATE: salva (ou atualiza) um país na lista do usuário */
export async function saveTrip(uid, country, { status, notes = '' }) {
  if (!uid) throw new Error('Usuário não autenticado.');

  const ref = doc(db, TRIPS, tripId(uid, country.cca3));
  // Consulta filtrada por uid (permitida pelas regras) em vez de getDoc num documento
  // que talvez ainda não exista: nesse caso as regras negariam a leitura.
  const existing = await getTripByCountry(uid, country.cca3);

  const data = {
    uid,
    countryCode: country.cca3,
    countryName: country.name?.common ?? '',
    capital: country.capital?.[0] ?? '',
    region: country.region ?? '',
    flagUrl: country.flags?.png ?? '',
    cca2: country.cca2 ?? '', // permite usar o flagcdn.com se o flagUrl falhar
    currencies: country.currencies ?? {}, // moeda local, usada no orçamento
    status,
    notes: notes.trim(),
    updatedAt: serverTimestamp(),
  };

  if (!existing) {
    data.createdAt = serverTimestamp();
  }

  await setDoc(ref, data, { merge: true });
  return ref.id;
}

/** READ: todos os roteiros do usuário */
export async function getUserTrips(uid) {
  const q = query(collection(db, TRIPS), where('uid', '==', uid));
  const snapshot = await getDocs(q);

  return snapshot.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.updatedAt?.toMillis?.() ?? 0) - (a.updatedAt?.toMillis?.() ?? 0));
}

/** READ: roteiro de um país específico (ou null) */
export async function getTripByCountry(uid, countryCode) {
  const q = query(
    collection(db, TRIPS),
    where('uid', '==', uid),
    where('countryCode', '==', countryCode),
  );
  const snapshot = await getDocs(q);
  if (snapshot.empty) return null;
  const found = snapshot.docs[0];
  return { id: found.id, ...found.data() };
}

/** UPDATE: altera apenas as notas */
export function updateTripNotes(id, notes) {
  return updateDoc(doc(db, TRIPS, id), {
    notes: notes.trim(),
    updatedAt: serverTimestamp(),
  });
}

/** UPDATE: altera apenas o status (Quero Visitar <-> Visitado) */
export function updateTripStatus(id, status) {
  return updateDoc(doc(db, TRIPS, id), {
    status,
    updatedAt: serverTimestamp(),
  });
}

/** DELETE */
export function deleteTrip(id) {
  return deleteDoc(doc(db, TRIPS, id));
}

/** READ: um roteiro pelo id do documento (o documento já existe e é do usuário) */
export async function getTripById(id) {
  const snapshot = await getDoc(doc(db, TRIPS, id));
  return snapshot.exists() ? { id: snapshot.id, ...snapshot.data() } : null;
}

/**
 * UPDATE: salva campos do planejamento (datas, cronograma, checklist, orçamento).
 * Ex.: updateTripPlan(id, { checklist: [...] })
 */
export function updateTripPlan(id, changes) {
  return updateDoc(doc(db, TRIPS, id), {
    ...changes,
    updatedAt: serverTimestamp(),
  });
}
