// seasons.js — kalender 4 musim x 7 hari, jam harian, dan cuaca KEBUN EMBUN.
export const SEASONS = [
  { name: 'Musim Semi', short: 'Semi', color: '#8fce6e', sky: '#bfe8a8', ground: '#7fae5a' },
  { name: 'Musim Panas', short: 'Panas', color: '#f2c14e', sky: '#ffe9a8', ground: '#a8b45c' },
  { name: 'Musim Gugur', short: 'Gugur', color: '#e08a3c', sky: '#f5cf9a', ground: '#9a7a4a' },
  { name: 'Musim Dingin', short: 'Dingin', color: '#9fc4e8', sky: '#dfeefc', ground: '#8a9a8a' },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28; // 4 musim x 7 hari, Festival Panen di hari ke-28
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 18;

export const WEATHERS = {
  cerah: { name: 'Cerah', rain: 0, wind: 0, pest: 0.10 },
  hujan: { name: 'Hujan', rain: 1, wind: 0, pest: 0.02 },
  berangin: { name: 'Berangin', rain: 0, wind: 1, pest: 0.30 },
  mendung: { name: 'Mendung', rain: 0, wind: 0, pest: 0.15 },
};

export function seasonIndexOf(day) {
  return Math.min(3, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function seasonOf(day) {
  return SEASONS[seasonIndexOf(day)];
}

// Cuaca hari ini: hujan lebih sering di Semi, angin di Gugur, cerah di Panas.
export function rollWeather(seasonIndex, rnd = Math.random) {
  const r = rnd();
  if (seasonIndex === 0) return r < 0.30 ? 'hujan' : r < 0.45 ? 'mendung' : r < 0.60 ? 'berangin' : 'cerah';
  if (seasonIndex === 1) return r < 0.12 ? 'hujan' : r < 0.30 ? 'mendung' : r < 0.42 ? 'berangin' : 'cerah';
  if (seasonIndex === 2) return r < 0.18 ? 'hujan' : r < 0.35 ? 'berangin' : r < 0.50 ? 'mendung' : 'cerah';
  return r < 0.22 ? 'hujan' : r < 0.40 ? 'mendung' : r < 0.55 ? 'berangin' : 'cerah';
}

// Jam dalam format "09:00" dari jam float.
export function formatHour(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
}
