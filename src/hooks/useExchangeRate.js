// src/hooks/useExchangeRate.js
// Cotação entre a moeda do usuário (base) e a moeda local do país (target).
import { useEffect, useState } from 'react';
import { getExchangeRate } from '../services/currencyService';

export default function useExchangeRate(base, target) {
  const [rate, setRate] = useState(null);
  const [date, setDate] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!base || !target) return undefined;
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const result = await getExchangeRate(base, target);
        if (!active) return;
        setRate(result.rate);
        setDate(result.date);
      } catch (err) {
        if (!active) return;
        setRate(null);
        setError('Não foi possível obter a cotação agora.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
    };
  }, [base, target]);

  return { rate, date, loading, error };
}
