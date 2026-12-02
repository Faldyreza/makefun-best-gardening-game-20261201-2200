// pests.js — hama & gulma: ulat, gulma, dan gagak musim gugur.
//
// Aturan main: ulat muncul di bed bertanaman dan memakan pertumbuhan bila
// tidak diusir sebelum tidur; gulma tumbuh di bed kosong dan menghambat
// tanam sampai dicabut (cabut gulma = +1 kompos); gagak musim gugur
// mencuri stroberi matang. Bunga matahari tidak pernah dimakan ulat.

import { cropById, stageOf } from './crops.js';

export const PESTS = {
  weed: { name: 'Gulma',  icon: '🌿', fix: 'klik untuk mencabut (+1 kompos)' },
  bug:  { name: 'Ulat',   icon: '🐛', fix: 'klik untuk mengusir' },
  crow: { name: 'Gagak',  icon: '🐦‍⬛', fix: 'stroberi matang dicuri di musim gugur' },
};

// Ancaman yang terlihat di satu bed (untuk label & warna peringatan).
export function bedThreat(bed) {
  if (!bed) return null;
  if (bed.weed) return PESTS.weed;
  if (bed.bug) return PESTS.bug;
  if (bed.wilted) return { name: 'Layu', icon: '🥀', fix: 'kompos menyelamatkan / cangkul membersihkan' };
  return null;
}

// Apakah bed ini siap dipanen sekarang (dipakai render + input).
export function ripeBed(bed) {
  if (!bed || !bed.crop || bed.wilted) return false;
  const crop = cropById(bed.crop);
  return stageOf(crop, bed.age) >= 4;
}
