// pests.js — hama KEBUN EMBUN: ulat, gulma, dan gagak musim gugur.
// Semua hama diusir dengan klik sebelum sempat merusak.
import { CROPS } from './crops.js';

// Munculkan hama acak di awal hari. Peluang naik saat berangin.
export function spawnPests(state, rnd = Math.random) {
  const spawned = [];
  const chance = { cerah: 0.10, hujan: 0.02, berangin: 0.30, mendung: 0.15 }[state.weather] ?? 0.1;
  for (const bed of state.beds) {
    if (bed.pest) continue;
    if (rnd() > chance) continue;
    if (bed.crop) {
      const crop = CROPS[bed.crop];
      if (crop.pestProof) continue;
      // Gagak hanya di musim gugur dan hanya mengincar stroberi matang.
      if (state.seasonIndex === 2 && bed.crop === 'stroberi' && bed.stage === 4) {
        bed.pest = 'gagak';
      } else {
        bed.pest = 'ulat';
      }
    } else if (rnd() < 0.5) {
      bed.pest = 'gulma';
    }
    if (bed.pest) spawned.push(bed.pest);
  }
  return spawned;
}

// Usir hama dengan klik. Gulma yang dicabut jadi kompos.
export function clearPest(bed, state) {
  if (!bed.pest) return null;
  const pest = bed.pest;
  bed.pest = null;
  if (pest === 'gulma') {
    state.compost = Math.min(9, state.compost + 1);
    return 'Gulma dicabut — jadi kompos (+1).';
  }
  if (pest === 'ulat') return 'Ulat diusir sebelum memakan daun!';
  return 'Gagak diusir — stroberi selamat!';
}

// Ulat yang dibiarkan semalaman memakan daun: tanaman mundur satu tahap.
export function pestsEatOvernight(state) {
  let eaten = 0;
  for (const bed of state.beds) {
    if (bed.pest === 'ulat' && bed.crop && bed.stage !== 5) {
      bed.progress = Math.max(0, bed.progress - 0.3);
      bed.stage = bed.progress >= 1 ? 4 : bed.progress >= 0.75 ? 3 : bed.progress >= 0.45 ? 2 : bed.progress >= 0.15 ? 1 : 0;
      eaten++;
    }
    if (bed.pest === 'gagak' && bed.crop === 'stroberi' && bed.stage === 4) {
      // Gagak mencuri satu stroberi matang.
      bed.crop = null;
      bed.progress = 0;
      bed.stage = 0;
      bed.pest = null;
      eaten++;
    }
  }
  return eaten;
}

export const PEST_NAMES = { ulat: 'Ulat', gulma: 'Gulma', gagak: 'Gagak' };
