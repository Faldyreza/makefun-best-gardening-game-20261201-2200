// garden.js — petak kebun 4x3: tanaman, tahap tumbuh, kelembapan tanah,
// kesuburan, dan pergantian hari. Kelembapan + kesuburan terbawa antar hari.
import { CROPS, stageOf, growthRate } from './crops.js';
import { seasonIndexOf, WEATHERS } from './seasons.js';

export const BED_COLS = 4;
export const BED_ROWS = 3;
export const BED_COUNT = BED_COLS * BED_ROWS;

export function emptyBed() {
  return {
    crop: null, progress: 0, stage: 0, moisture: 55, fertility: 80,
    pest: null, harvestsLeft: 0, dryDays: 0, wateredToday: false, sparkle: 0,
  };
}

export function newGarden() {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(emptyBed());
  return beds;
}

// Tanam benih di petak kosong. Mengembalikan pesan atau null bila gagal.
export function plantSeed(bed, cropKey, state) {
  if (bed.crop) return 'Petak sudah ditanami.';
  if ((state.seeds[cropKey] || 0) <= 0) return 'Benih ' + CROPS[cropKey].name + ' habis — beli di Toko (B).';
  state.seeds[cropKey]--;
  bed.crop = cropKey;
  bed.progress = 0;
  bed.stage = 0;
  bed.harvestsLeft = CROPS[cropKey].repeat || 1;
  bed.dryDays = 0;
  bed.fertility = Math.max(20, bed.fertility - 5);
  state.stats.planted++;
  return null;
}

// Siram satu petak: tanah menggelap, kelembapan naik.
export function waterBed(bed, state) {
  if (state.can.water <= 0) return 'Gembor kosong — isi ulang di sumur.';
  state.can.water--;
  bed.moisture = Math.min(100, bed.moisture + 45);
  bed.wateredToday = true;
  state.stats.watered++;
  return null;
}

// Panen petak yang siap. Stroberi bisa dipanen ulang selama harvestsLeft > 0.
export function harvestBed(bed, state) {
  if (!bed.crop || bed.stage !== 4) return 'Belum siap panen.';
  const key = bed.crop;
  state.harvest[key] = (state.harvest[key] || 0) + 1;
  state.stats.harvested++;
  bed.harvestsLeft--;
  bed.sparkle = 0;
  if (bed.harvestsLeft > 0) {
    // Tanaman berbuah lagi: mundur satu tahap, butuh 1 hari lagi.
    bed.progress = 0.7;
    bed.stage = 3;
    return 'Dipanen! ' + CROPS[key].name + ' akan berbuah lagi besok.';
  }
  bed.crop = null;
  bed.progress = 0;
  bed.stage = 0;
  bed.fertility = Math.max(10, bed.fertility - 15);
  return 'Dipanen: ' + CROPS[key].name + '.';
}

// Kompos: pulihkan kesuburan + selamatkan tanaman layu.
export function applyCompost(bed, state) {
  if (state.compost <= 0) return 'Kompos habis — cabut gulma untuk membuat kompos.';
  if (!bed.crop && bed.fertility >= 95) return 'Tanah sudah subur.';
  state.compost--;
  bed.fertility = Math.min(100, bed.fertility + 40);
  if (bed.stage === 5) {
    bed.stage = 2;
    bed.progress = 0.45;
    bed.dryDays = 0;
    return 'Tanaman layu diselamatkan dengan kompos!';
  }
  return 'Kompos ditabur, tanah kembali subur.';
}

// Satu hari berlalu: tumbuh, kering, layu, hujan menyiram gratis.
export function advanceDay(state) {
  const season = seasonIndexOf(state.day);
  const weather = WEATHERS[state.weather];
  // Catat dulu sebelum flag direset di bawah: adakah yang disiram hari ini?
  const wateredAnyToday = state.beds.some((b) => b.wateredToday);
  let wilted = 0;
  let grew = 0;
  for (const bed of state.beds) {
    if (weather.rain) bed.moisture = Math.min(100, bed.moisture + 40);
    if (!bed.crop) {
      bed.moisture = Math.max(5, bed.moisture - 12);
      continue;
    }
    const crop = CROPS[bed.crop];
    if (bed.moisture >= 30) {
      const rate = growthRate(crop, season) * (bed.fertility >= 50 ? 1 : 0.7);
      bed.progress = Math.min(1, bed.progress + rate / crop.days);
      bed.dryDays = 0;
      grew++;
    } else {
      bed.progress = Math.min(1, bed.progress + 0.12 / crop.days);
      bed.dryDays++;
      if (bed.dryDays >= 2 && bed.stage !== 5) {
        bed.stage = 5;
        wilted++;
      }
    }
    if (bed.stage !== 5) bed.stage = stageOf(bed.progress);
    bed.moisture = Math.max(5, bed.moisture - 30);
    bed.wateredToday = false;
    if (bed.stage === 4) bed.sparkle = 1;
  }
  // Tiga hari berturut-turut tidak menyiram sama sekali = kebun mengering.
  if (!wateredAnyToday && state.beds.some((b) => b.crop)) state.dryStreak++;
  else state.dryStreak = 0;
  return { grew, wilted };
}

// Jumlah petak sehat (ada tanaman, tidak layu) — dipakai skor Festival.
export function healthyBeds(beds) {
  return beds.filter((b) => b.crop && b.stage !== 5).length;
}
