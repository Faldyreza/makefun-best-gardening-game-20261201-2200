// crops.js — definisi 6 tanaman KEBUN EMBUN: jadwal panen, harga, musim favorit.
// Tiap tanaman punya payoff berbeda supaya pilihan "tanam apa sekarang" terasa.
export const STAGE_NAMES = ['Benih', 'Kecambah', 'Muda', 'Berbunga', 'Siap Panen', 'Layu'];
export const STAGE_COUNT = 5; // tahap 0..4 menuju panen; 5 = layu

export const CROPS = {
  selada: {
    key: 'selada', name: 'Selada', days: 2, seedPrice: 2, sellPrice: 5,
    season: 0, // Musim Semi
    leaf: '#7ec850', fruit: '#a8e07a', desc: 'Cepat panen, murah, untung kecil.',
  },
  wortel: {
    key: 'wortel', name: 'Wortel', days: 3, seedPrice: 3, sellPrice: 8,
    season: 1, // Musim Panas
    leaf: '#4da34d', fruit: '#e8823a', desc: 'Akar oranye, panen 3 hari.',
  },
  tomat: {
    key: 'tomat', name: 'Tomat', days: 4, seedPrice: 4, sellPrice: 12,
    season: 1,
    leaf: '#3f8f3f', fruit: '#e84a4a', desc: 'Butuh penyangga, harga jual tinggi.',
  },
  labu: {
    key: 'labu', name: 'Labu', days: 5, seedPrice: 6, sellPrice: 18,
    season: 2, // Musim Gugur
    leaf: '#5a9e4b', fruit: '#f09a1f', desc: 'Paling lama, panen paling besar.',
  },
  stroberi: {
    key: 'stroberi', name: 'Stroberi', days: 3, seedPrice: 5, sellPrice: 9,
    season: 0, repeat: 2, // panen berulang 2x
    leaf: '#3d8b40', fruit: '#ef5d8f', desc: 'Manis, bisa dipanen dua kali.',
  },
  bunga: {
    key: 'bunga', name: 'Bunga Matahari', days: 4, seedPrice: 4, sellPrice: 11,
    season: 1, pestProof: true,
    leaf: '#4d8a3f', fruit: '#f7c948', desc: 'Tidak dimakan hama, jual mahal.',
  },
};

export const CROP_KEYS = Object.keys(CROPS);

// Tahap tumbuh dari progres 0..1 (progres = hari tumbuh / hari panen).
// 0 benih, 1 kecambah, 2 muda, 3 berbunga, 4 siap panen.
export function stageOf(progress) {
  if (progress >= 1) return 4;
  if (progress >= 0.75) return 3;
  if (progress >= 0.45) return 2;
  if (progress >= 0.15) return 1;
  return 0;
}

// Laju tumbuh harian: 2x di musim favorit, 0.5x di musim yang salah.
export function growthRate(crop, seasonIndex) {
  if (crop.season === seasonIndex) return 2;
  // Musim Dingin keras untuk semua kecuali bunga matahari yang tahan dingin.
  if (seasonIndex === 3) return crop.key === 'bunga' ? 1 : 0.25;
  return 1;
}
