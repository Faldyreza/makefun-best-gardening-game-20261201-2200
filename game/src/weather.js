// weather.js — kalender 28 hari, cuaca harian, harga pasar harian.
// Semua acak memakai PRNG ber-seed dari nomor hari, jadi satu hari yang sama
// selalu punya cuaca dan harga yang sama di setiap run.

export const SEASONS = [
  { id: 0, name: 'Musim Semi', short: 'Semi', leaf: '#8fce6e', sky: '#bfe8ff', ground: '#7fae56' },
  { id: 1, name: 'Musim Panas', short: 'Panas', leaf: '#5da83c', sky: '#ffe9a8', ground: '#8fae4e' },
  { id: 2, name: 'Musim Gugur', short: 'Gugur', leaf: '#e07b39', sky: '#ffd9a0', ground: '#a8793f' },
  { id: 3, name: 'Musim Dingin', short: 'Dingin', leaf: '#7fb3d5', sky: '#dfe9f2', ground: '#8a9a7a' },
];

export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;
export const FESTIVAL_DAY = 21; // hari terakhir musim gugur: Festival Panen

/** Musim (0..3) dari nomor hari 1..28. */
export function seasonOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

/** Hari ke-N di dalam musimnya (1..7). */
export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

/** PRNG kecil deterministik (mulberry32). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const WEATHERS = {
  cerah: { label: 'Cerah', icon: '☀', rain: false, pest: false },
  hujan: { label: 'Hujan', icon: '🌧', rain: true, pest: false },
  berangin: { label: 'Berangin', icon: '🍃', rain: false, pest: true },
  mendung: { label: 'Mendung', icon: '☁', rain: false, pest: false },
};

/** Cuaca hari itu, deterministik dari nomor hari. */
export function weatherFor(day) {
  const rnd = mulberry32(20261202 + day * 977);
  const roll = rnd();
  if (roll < 0.22) return 'hujan';
  if (roll < 0.42) return 'berangin';
  if (roll < 0.62) return 'mendung';
  return 'cerah';
}

/** Pengali harga pasar hari itu (0.80–1.30), deterministik dari nomor hari. */
export function marketFor(day) {
  const rnd = mulberry32(777001 + day * 131);
  return 0.8 + rnd() * 0.5;
}

/** Jam dalam format HH:MM dari menit sejak 00:00. */
export function clockLabel(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Label kalender singkat: "Gugur · hari 3/7". */
export function seasonLabel(day) {
  const s = SEASONS[seasonOf(day)];
  return `${s.name} · hari ${dayInSeason(day)}/7`;
}
