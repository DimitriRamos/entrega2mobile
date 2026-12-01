// src/services/api.js
// Chamadas à REST Countries API (v3.1) com filtro de campos (?fields=) para reduzir o payload.
//
// Se a API oficial estiver fora do ar (ou bloqueada pela rede/extensões do navegador),
// usamos um espelho público com o MESMO formato de dados (v3.1), mantido pela
// Universidade de Helsinque, e aplicamos os filtros de região/nome no próprio app.

const BASE_URL = 'https://restcountries.com/v3.1';
const FALLBACK_URL = 'https://studies.cs.helsinki.fi/restcountries/api/all';

export const FIELDS =
  'name,flags,capital,region,subregion,population,languages,currencies,timezones,cca3';

const sortByName = (list) =>
  [...list].sort((a, b) => a.name.common.localeCompare(b.name.common, 'pt-BR'));

/** Minúsculas e sem acentos: "Japão" -> "japao" */
export const normalize = (text = '') =>
  text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// ---------- Espelho (fallback) ----------
let fallbackCache = null;

async function getFallbackCountries(options) {
  if (!fallbackCache) {
    const response = await fetch(FALLBACK_URL, options);
    if (!response.ok) throw new Error(`Erro ${response.status} ao consultar a API de países.`);
    fallbackCache = sortByName(await response.json());
  }
  return fallbackCache;
}

async function fallbackRequest({ region, name, code }, options) {
  let data = await getFallbackCountries(options);

  if (region) data = data.filter((c) => c.region?.toLowerCase() === region.toLowerCase());
  if (code) data = data.filter((c) => c.cca3 === code.toUpperCase());
  if (name) data = data.filter((c) => matchesSearch(c, normalize(name)));
  return data;
}

// ---------- API oficial ----------
async function request(path, fallbackQuery, options = {}, fields = FIELDS) {
  try {
    const separator = path.includes('?') ? '&' : '?';
    const response = await fetch(`${BASE_URL}${path}${separator}fields=${fields}`, options);

    // A API retorna 404 quando nenhum país corresponde à busca: tratamos como lista vazia
    if (response.status === 404) return [];
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const data = await response.json();
    return Array.isArray(data) ? sortByName(data) : [data];
  } catch (error) {
    if (error.name === 'AbortError') throw error; // requisição cancelada pelo hook

    console.warn('REST Countries indisponível, usando espelho:', error.message);
    try {
      return await fallbackRequest(fallbackQuery, options);
    } catch (fallbackError) {
      if (fallbackError.name === 'AbortError') throw fallbackError;
      throw new Error(
        'Não foi possível carregar os países. Verifique sua internet ou desative bloqueadores de anúncio para este site.',
      );
    }
  }
}

/** Todos os países */
export function getAllCountries(options) {
  return request('/all', {}, options);
}

/** Países de uma região (Africa, Americas, Asia, Europe, Oceania) */
export function getCountriesByRegion(region, options) {
  return request(`/region/${encodeURIComponent(region.toLowerCase())}`, { region }, options);
}

/** Busca por nome (parcial) - apenas em inglês, direto na API */
export function searchCountriesByName(name, options) {
  return request(`/name/${encodeURIComponent(name.trim())}`, { name }, options);
}

/** País específico pelo código ISO alfa-3 (cca3) */
export async function getCountryByCode(code, options) {
  const result = await request(`/alpha/${encodeURIComponent(code)}`, { code }, options);
  return result[0] ?? null;
}

// ---------- Busca bilíngue (português + inglês, sem acentos) ----------
// A API só busca nomes em inglês. Para aceitar "Japão" ou "alemanha", carregamos a lista
// completa uma única vez, junto com as traduções (campo `translations`), e filtramos no app.

let searchIndexPromise = null;

/** Nomes em inglês e português de um país, já normalizados */
function searchableNames(country) {
  const por = country.translations?.por;
  return [country.name?.common, country.name?.official, por?.common, por?.official]
    .filter(Boolean)
    .map(normalize);
}

function matchesSearch(country, normalizedTerm) {
  return searchableNames(country).some((n) => n.includes(normalizedTerm));
}

async function buildSearchIndex() {
  // A API limita a quantidade de campos por requisição, então as traduções vêm numa
  // segunda chamada e são juntadas pelo código cca3. (O espelho já traz tudo junto.)
  const [countries, translations] = await Promise.all([
    getAllCountries(),
    request('/all', {}, {}, 'cca3,translations'),
  ]);
  const byCode = Object.fromEntries(translations.map((t) => [t.cca3, t.translations]));
  return countries.map((c) => ({ ...c, translations: c.translations ?? byCode[c.cca3] }));
}

function getSearchIndex() {
  if (!searchIndexPromise) {
    searchIndexPromise = buildSearchIndex().catch((error) => {
      searchIndexPromise = null; // permite tentar de novo depois de um erro
      throw error;
    });
  }
  return searchIndexPromise;
}

/**
 * Busca países pelo nome em português ou inglês, ignorando acentos e maiúsculas.
 * Retorna resultados de TODOS os continentes (o filtro de região é aplicado no hook).
 * Os que começam com o termo aparecem primeiro: "ja" -> Jamaica, Japão... antes de "Azerbaijão".
 */
export async function searchCountries(term) {
  const normalizedTerm = normalize(term);
  if (!normalizedTerm) return [];

  const index = await getSearchIndex();
  const results = index.filter((c) => matchesSearch(c, normalizedTerm));

  const startsWith = (c) => searchableNames(c).some((n) => n.startsWith(normalizedTerm));
  return results.sort((a, b) => Number(startsWith(b)) - Number(startsWith(a)));
}
