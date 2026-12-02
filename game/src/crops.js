// crops.js — definisi 6 tanaman KEBUN EMBUN: harga, jadwal panen, musim favorit.
//
// Harga (terukur dari autoplay 28 hari v2, dipertahankan di v3):
//   benih  selada 3, wortel 4, stroberi 5, tomat 6, bunga 7, labu 8
//   jual   selada 8, wortel 12, stroberi 9, tomat 16, bunga 18, labu 25
// Musim favorit: tanaman tumbuh lebih cepat di musimnya (bonus +25%),
// dan nyaris berhenti di musim lawannya — jadi ada pilihan nyata tanam
// sekarang atau menunggu musim yang tepat. Bonus disetel dari hasil ukur
// autoplay 28 hari v3: bonus 2x membuat koin menggelembung 2,5x dari
// ekonomi terukur v2 (festival 640 vs 254), jadi bonus diturunkan ke 1,25x
// supaya ekonomi tetap adil seperti v2.

export const CROPS = [
  { id: 'selada',   name: 'Selada',         seed: 3, sell: 8,  days: 2, season: 0, color: '#7dc383', fruit: '#a8e6a1', regrow: false, note: 'cepat, murah' },
  { id: 'wortel',   name: 'Wortel',         seed: 4, sell: 12, days: 3, season: 2, color: '#e07840', fruit: '#ff8c42', regrow: false, note: 'umbi musim gugur' },
  { id: 'stroberi', name: 'Stroberi',       seed: 5, sell: 9,  days: 3, season: 1, color: '#e05252', fruit: '#ff5b6e', regrow: true,  note: 'panen 2x' },
  { id: 'tomat',    name: 'Tomat',          seed: 6, sell: 16, days: 4, season: 1, color: '#d9382b', fruit: '#ff4438', regrow: false, note: 'butuh penyangga' },
  { id: 'bunga',    name: 'Bunga Matahari', seed: 7, sell: 18, days: 4, season: 1, color: '#f2c230', fruit: '#ffd94a', regrow: false, note: 'tak dimakan hama' },
  { id: 'labu',     name: 'Labu',           seed: 8, sell: 25, days: 5, season: 2, color: '#e8862e', fruit: '#ff9f2e', regrow: false, note: 'panen besar' },
];

export function cropById(id) {
  return CROPS.find((c) => c.id === id) || null;
}

// Tahap tumbuh 0..4 dari umur (hari tumbuh efektif) dan total hari tanaman.
export function stageOf(crop, age) {
  if (age <= 0) return 0; // benih
  if (age < 1) return 1; // kecambah
  if (age < Math.ceil(crop.days / 2)) return 2; // muda
  if (age < crop.days) return 3; // berbunga / berbuah
  return 4; // siap panen
}

export const STAGE_NAMES = ['Benih', 'Kecambah', 'Muda', 'Berbunga', 'Siap panen'];
