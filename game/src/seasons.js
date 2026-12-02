// seasons.js — kalender 28 hari (7 hari per musim), cuaca harian, dan jam.
//
// Musim: 0 Semi (hari 1-7), 1 Panas (8-14), 2 Gugur (15-21), 3 Dingin (22-28).
// Festival Panen jatuh di akhir hari 21 (hari terakhir musim gugur);
// hari 22-28 adalah epilog musim dingin sebelum ringkasan akhir tahun.

export const SEASONS = [
  { name: 'Musim Semi',  short: 'Semi',   leaf: '#8fce6e', sky: '#bfe8ff', ground: '#7fae56' },
  { name: 'Musim Panas', short: 'Panas',  leaf: '#5cb85c', sky: '#a5dcff', ground: '#8aa84f' },
  { name: 'Musim Gugur', short: 'Gugur',  leaf: '#e08a3c', sky: '#ffd9a0', ground: '#a9804a' },
  { name: 'Musim Dingin', short: 'Dingin', leaf: '#9fc6e8', sky: '#dfeefc', ground: '#b9c4a8' },
];

export const WEATHERS = {
  cerah:    { label: 'Cerah',    icon: '☀', rain: false },
  hujan:    { label: 'Hujan',    icon: '🌧', rain: true },
  berangin: { label: 'Berangin', icon: '🍃', rain: false },
  mendung:  { label: 'Mendung',  icon: '☁', rain: false },
};

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;
export const FESTIVAL_DAY = 21;

export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonName(day) {
  return SEASONS[seasonOf(day)].name;
}

// Cuaca besok dari RNG ber-seed (dipanggil sekali per tidur).
export function rollWeather(rng) {
  const r = rng();
  if (r < 0.45) return 'cerah';
  if (r < 0.65) return 'hujan';
  if (r < 0.82) return 'berangin';
  return 'mendung';
}

export function fmtClock(minutes) {
  const h = Math.floor(minutes / 60);
  const m = Math.floor(minutes % 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}

// RNG deterministik mulberry32 — dipakai untuk cuaca, hama, dan harga pasar.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
