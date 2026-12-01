// src/hooks/useCountries.js
// Busca países na REST Countries API de acordo com a região e o texto de busca.
//
// - Sem busca: usa os endpoints /all ou /region/{region}.
// - Com busca: procura em português e inglês, sem acentos (searchCountries) e então
//   aplica o filtro de região. Se nada aparecer na região escolhida, informa em quais
//   outros continentes a busca encontrou resultados (`otherRegions`).
import { useEffect, useState } from 'react';
import { getAllCountries, getCountriesByRegion, searchCountries } from '../services/api';

const SEARCH_DEBOUNCE_MS = 400;

/** [{ region: 'Asia', count: 2 }, ...] ordenado pela quantidade */
function countByRegion(list) {
  const counts = {};
  list.forEach((c) => {
    counts[c.region] = (counts[c.region] ?? 0) + 1;
  });
  return Object.entries(counts)
    .map(([region, count]) => ({ region, count }))
    .sort((a, b) => b.count - a.count);
}

export default function useCountries(region = 'All', searchQuery = '', reloadKey = 0) {
  const [countries, setCountries] = useState([]);
  const [otherRegions, setOtherRegions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const term = searchQuery.trim();
    const hasRegion = region && region !== 'All';

    async function fetchCountries() {
      setLoading(true);
      setError(null);
      setOtherRegions([]);

      try {
        if (term) {
          const allMatches = await searchCountries(term);
          if (!active) return;

          const inRegion = hasRegion ? allMatches.filter((c) => c.region === region) : allMatches;
          setCountries(inRegion);

          // Nada na região escolhida, mas existe em outro continente
          if (hasRegion && inRegion.length === 0 && allMatches.length > 0) {
            setOtherRegions(countByRegion(allMatches));
          }
        } else {
          const data = hasRegion
            ? await getCountriesByRegion(region, { signal: controller.signal })
            : await getAllCountries({ signal: controller.signal });
          if (!active) return;
          setCountries(data);
        }
      } catch (err) {
        if (!active || err.name === 'AbortError') return; // requisição substituída por outra
        setCountries([]);
        setError(err.message || 'Não foi possível carregar os países.');
      } finally {
        if (active) setLoading(false);
      }
    }

    // Debounce apenas quando o usuário está digitando
    const timer = setTimeout(fetchCountries, term ? SEARCH_DEBOUNCE_MS : 0);

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [region, searchQuery, reloadKey]);

  return { countries, loading, error, otherRegions };
}
