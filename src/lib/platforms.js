// Plataformas que el usuario puede "conectar" (solo como preferencia: no se pide ninguna contraseña).
export const PLATFORMS = [
  { key: 'netflix', name: 'Netflix', color: '#e50914', match: /netflix/i, search: (q) => `https://www.netflix.com/search?q=${encodeURIComponent(q)}` },
  { key: 'prime', name: 'Prime Video', color: '#00a8e1', match: /amazon prime|prime video/i, search: (q) => `https://www.primevideo.com/search/ref=atv_nb_sug?phrase=${encodeURIComponent(q)}` },
  { key: 'disney', name: 'Disney+', color: '#113ccf', match: /disney/i, search: (q) => `https://www.disneyplus.com/search?q=${encodeURIComponent(q)}` },
  { key: 'max', name: 'Max', color: '#002be7', match: /^max$|hbo/i, search: (q) => `https://play.max.com/search?q=${encodeURIComponent(q)}` },
  { key: 'apple', name: 'Apple TV+', color: '#111111', match: /apple tv/i, search: (q) => `https://tv.apple.com/search?term=${encodeURIComponent(q)}` },
  { key: 'paramount', name: 'Paramount+', color: '#0064ff', match: /paramount/i, search: (q) => `https://www.paramountplus.com/search/?q=${encodeURIComponent(q)}` },
  { key: 'mubi', name: 'MUBI', color: '#001489', match: /mubi/i, search: (q) => `https://mubi.com/search/films?query=${encodeURIComponent(q)}` },
  { key: 'crunchyroll', name: 'Crunchyroll', color: '#f47521', match: /crunchyroll/i, search: (q) => `https://www.crunchyroll.com/search?q=${encodeURIComponent(q)}` },
  { key: 'filmin', name: 'Filmin', color: '#0a0a0a', match: /filmin/i, search: (q) => `https://www.filmin.es/buscar?q=${encodeURIComponent(q)}` },
  { key: 'movistar', name: 'Movistar Plus+', color: '#019df4', match: /movistar/i, search: (q) => `https://ver.movistarplus.es/busqueda/?q=${encodeURIComponent(q)}` },
  { key: 'vix', name: 'ViX', color: '#ff5f00', match: /vix/i, search: (q) => `https://vix.com/es-es/search?q=${encodeURIComponent(q)}` },
  { key: 'criterion', name: 'Criterion Channel', color: '#222', match: /criterion/i, search: (q) => `https://www.criterionchannel.com/search?q=${encodeURIComponent(q)}` },
  { key: 'pluto', name: 'Pluto TV', color: '#2d2d2d', match: /pluto/i, search: (q) => `https://pluto.tv/search/details?query=${encodeURIComponent(q)}` },
  { key: 'tubi', name: 'Tubi', color: '#7408ff', match: /tubi/i, search: (q) => `https://tubitv.com/search/${encodeURIComponent(q)}` },
  { key: 'youtube', name: 'YouTube', color: '#ff0000', match: /youtube/i, search: (q) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q + ' película completa')}` },
  { key: 'plex', name: 'Plex', color: '#e5a00d', match: /plex/i, search: (q) => `https://watch.plex.tv/search?q=${encodeURIComponent(q)}` },
  { key: 'skyshowtime', name: 'SkyShowtime', color: '#3d1c8b', match: /skyshowtime/i, search: (q) => `https://www.skyshowtime.com/` },
  { key: 'hulu', name: 'Hulu', color: '#1ce783', match: /hulu/i, search: (q) => `https://www.hulu.com/search?q=${encodeURIComponent(q)}` },
  { key: 'peacock', name: 'Peacock', color: '#000', match: /peacock/i, search: (q) => `https://www.peacocktv.com/` },
];
export const platformFor = (providerName) => PLATFORMS.find((p) => p.match.test(providerName));

export const REGIONS = [
  ['UY', 'Uruguay'], ['AR', 'Argentina'], ['MX', 'México'], ['ES', 'España'], ['CL', 'Chile'], ['CO', 'Colombia'], ['PE', 'Perú'],
  ['EC', 'Ecuador'], ['VE', 'Venezuela'], ['PY', 'Paraguay'], ['BO', 'Bolivia'], ['CR', 'Costa Rica'], ['GT', 'Guatemala'], ['DO', 'Rep. Dominicana'],
  ['US', 'Estados Unidos'], ['BR', 'Brasil'], ['GB', 'Reino Unido'], ['FR', 'Francia'], ['IT', 'Italia'], ['DE', 'Alemania'], ['CA', 'Canadá'],
];
