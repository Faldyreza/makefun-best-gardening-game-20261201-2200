// plants.js — katalog tanaman KEBUN EMBUN: harga, jadwal panen, musim favorit.
// Satu-satunya tempat angka ekonomi didefinisikan; trade.js + plots.js hanya membacanya.

export const CROPS = [
  {
    id: 'selada',
    name: 'Selada',
    seedPrice: 3,
    sellPrice: 7,
    need: 4, // poin tumbuh yang dibutuhkan sampai siap panen
    season: 0, // 0 semi, 1 panas, 2 gugur, 3 dingin
    seasonName: 'Semi',
    color: '#7ec850',
    dark: '#4a9e2e',
    blurb: 'Cepat panen, murah.',
  },
  {
    id: 'wortel',
    name: 'Wortel',
    seedPrice: 4,
    sellPrice: 10,
    need: 6,
    season: 2,
    seasonName: 'Gugur',
    color: '#ff8c42',
    dark: '#d95f16',
    blurb: 'Akar manis musim gugur.',
  },
  {
    id: 'stroberi',
    name: 'Stroberi',
    seedPrice: 5,
    sellPrice: 8,
    need: 6,
    season: 0,
    seasonName: 'Semi',
    color: '#ff4d6d',
    dark: '#c9184a',
    blurb: 'Panen 2 kali dari satu tanaman.',
    regrow: true,
  },
  {
    id: 'tomat',
    name: 'Tomat',
    seedPrice: 6,
    sellPrice: 14,
    need: 8,
    season: 1,
    seasonName: 'Panas',
    color: '#ff5964',
    dark: '#c1121f',
    blurb: 'Butuh panas, bayar mahal.',
  },
  {
    id: 'bunga',
    name: 'Bunga Matahari',
    seedPrice: 7,
    sellPrice: 16,
    need: 8,
    season: 1,
    seasonName: 'Panas',
    color: '#ffd60a',
    dark: '#b08900',
    blurb: 'Hama tidak mau menyentuhnya.',
    pestProof: true,
  },
  {
    id: 'labu',
    name: 'Labu',
    seedPrice: 8,
    sellPrice: 22,
    need: 10,
    season: 2,
    seasonName: 'Gugur',
    color: '#ff9e00',
    dark: '#c96f00',
    blurb: 'Panen besar Festival Gugur.',
  },
];

export const CROP_MAP = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const STAGE_NAMES = ['Benih', 'Kecambah', 'Muda', 'Berbunga', 'Siap panen'];

/** Tahap tumbuh 0..4 dari poin yang terkumpul. */
export function stageOf(crop, pts) {
  if (pts >= crop.need) return 4;
  return Math.min(4, Math.floor((pts / crop.need) * 4));
}

/** Apakah tanaman sedang di musim favoritnya (tumbuh 2x). */
export function isFavorite(crop, season) {
  return crop.season === season;
}

/** Apakah tanaman di luar musimnya (tumbuh setengah kecepatan). */
export function isOffSeason(crop, season) {
  return crop.season !== season;
}

/** Harga jual satu hasil panen pada pengali pasar hari itu. */
export function saleValue(crop, marketMult) {
  return Math.max(1, Math.round(crop.sellPrice * marketMult));
}
