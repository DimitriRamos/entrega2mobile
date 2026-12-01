// src/hooks/useTripPlan.js
// Carrega um roteiro do Firestore e salva automaticamente as mudanças do planejamento.
// As alterações são agrupadas (debounce) para não gravar a cada tecla digitada.
import { useCallback, useEffect, useRef, useState } from 'react';
import { getTripById, updateTripPlan } from '../services/firestoreService';
import { defaultChecklist } from '../utils/planner';

const SAVE_DELAY_MS = 800;

export default function useTripPlan(tripId) {
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState('idle'); // idle | saving | saved | error

  const pending = useRef({});
  const timer = useRef(null);

  // Carregamento inicial
  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await getTripById(tripId);
        if (!active) return;
        if (!data) {
          setError('Roteiro não encontrado.');
        } else {
          // Checklist sugerido na primeira vez (só é gravado quando o usuário mexer)
          setTrip({ ...data, checklist: data.checklist ?? defaultChecklist() });
        }
      } catch (err) {
        if (active) setError('Não foi possível carregar o roteiro.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [tripId]);

  const flush = useCallback(async () => {
    clearTimeout(timer.current);
    const changes = pending.current;
    pending.current = {};
    if (Object.keys(changes).length === 0) return;

    try {
      await updateTripPlan(tripId, changes);
      setSaveStatus('saved');
    } catch (err) {
      console.error('Firestore (planejamento):', err?.code, err?.message);
      // Devolve as mudanças para a fila, para tentar de novo na próxima alteração
      pending.current = { ...changes, ...pending.current };
      setSaveStatus('error');
    }
  }, [tripId]);

  /** Atualiza o estado local na hora e agenda o salvamento no Firestore */
  const updatePlan = useCallback(
    (changes) => {
      setTrip((prev) => ({ ...prev, ...changes }));
      pending.current = { ...pending.current, ...changes };
      setSaveStatus('saving');
      clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [flush],
  );

  // Ao sair da tela, grava o que ainda estiver pendente
  useEffect(() => () => flush(), [flush]);

  return { trip, loading, error, saveStatus, updatePlan, retrySave: flush };
}
