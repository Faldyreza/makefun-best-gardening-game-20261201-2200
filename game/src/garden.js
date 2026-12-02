// garden.js — petak kebun (12 bed 4x3), kelembapan + kesuburan antar hari,
// dan pergantian hari (tidur): tumbuh, layu, hujan, hama, harga baru.
//
// Satu bed: { crop, age, wet (0-100), fert (0-100), weed, bug, dry, wilted, left }
//   crop: id tanaman atau null (kosong); age: hari tumbuh efektif;
//   wet: kelembapan tanah; fert: kesuburan; weed/bug: gulma/ulat menempel;
//   dry: hari berturut-turut tanpa siram; wilted: tanaman layu;
//   left: sisa panen ulang (stroberi 2x).

import { cropById, stageOf } from './crops.js';
import { FESTIVAL_DAY, TOTAL_DAYS, rollWeather, seasonOf } from './seasons.js';

export const BED_COUNT = 12;
export const START_COINS = 40;
export const CAN_CAP = 10;
export const DAY_START_MIN = 360; // 06:00
export const DAY_END_MIN = 1080; // 18:00

export function emptyBed() {
  return { crop: null, age: 0, wet: 45, fert: 80, weed: false, bug: false, dry: 0, wilted: false, left: 0 };
}

export function newGame(seed) {
  const beds = [];
  for (let i = 0; i < BED_COUNT; i++) beds.push(emptyBed());
  return {
    day: 1,
    minutes: DAY_START_MIN,
    speed: 1,
    coins: START_COINS,
    compost: 2,
    seeds: { selada: 3, wortel: 2, stroberi: 1, tomat: 1, bunga: 1, labu: 0 },
    harvest: { selada: 0, wortel: 0, stroberi: 0, tomat: 0, bunga: 0, labu: 0 },
    canWater: CAN_CAP,
    canCap: CAN_CAP,
    beds,
    weather: 'cerah',
    prices: {},
    tool: 'can', // can | hoe | hand
    picked: 'selada',
    muted: false,
    frozen: false, // mode screenshot: jam berhenti
    log: [],
    totalHarvested: 0,
    today: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    festival: null, // { score, coins, harvestValue, healthy, bonus } saat hari 21 berakhir
    yearEnd: null, // ringkasan akhir hari 28
    seed,
  };
}

export function healthyBeds(state) {
  return state.beds.filter((b) => b.crop && !b.wilted).length;
}

export function plantedCount(state) {
  return state.beds.filter((b) => b.crop).length;
}

// Menanam benih di bed kosong. Mengembalikan pesan atau null bila gagal.
export function plantSeed(state, bedIndex, cropId) {
  const bed = state.beds[bedIndex];
  if (!bed || bed.crop || bed.weed) return null;
  if ((state.seeds[cropId] || 0) <= 0) return null;
  const crop = cropById(cropId);
  if (!crop) return null;
  state.seeds[cropId]--;
  bed.crop = cropId;
  bed.age = 0;
  bed.left = crop.regrow ? 1 : 0;
  bed.wilted = false;
  bed.dry = 0;
  state.today.planted++;
  return crop.name + ' ditanam di petak ' + (bedIndex + 1);
}

// Menyiram satu bed dengan gembor (1 air per siram).
export function waterBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || state.canWater <= 0) return null;
  state.canWater--;
  bed.wet = Math.min(100, bed.wet + 45);
  bed.dry = 0;
  state.today.watered++;
  return 'Petak ' + (bedIndex + 1) + ' disiram';
}

export function refillCan(state) {
  state.canWater = state.canCap;
  return 'Gembor diisi penuh di sumur';
}

// Panen bed yang sudah siap. Stroberi berbuah lagi sekali.
export function harvestBed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.crop) return null;
  const crop = cropById(bed.crop);
  if (stageOf(crop, bed.age) < 4 || bed.wilted) return null;
  state.harvest[bed.crop]++;
  state.totalHarvested++;
  state.today.harvested++;
  if (crop.regrow && bed.left > 0) {
    bed.left--;
    bed.age = crop.days - 2; // tumbuh lagi menuju panen kedua
    return crop.name + ' dipanen — akan berbuah lagi';
  }
  const name = crop.name;
  bed.crop = null;
  bed.age = 0;
  bed.fert = Math.max(0, bed.fert - 18); // panen menguras kesuburan
  return name + ' dipanen';
}

export function pullWeed(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.weed) return null;
  bed.weed = false;
  state.compost++;
  return 'Gulma dicabut → +1 kompos';
}

export function chaseBug(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.bug) return null;
  bed.bug = false;
  return 'Ulat diusir dari petak ' + (bedIndex + 1);
}

export function spreadCompost(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || state.compost <= 0) return null;
  state.compost--;
  bed.fert = Math.min(100, bed.fert + 40);
  if (bed.wilted) {
    bed.wilted = false;
    bed.dry = 0;
    bed.age = Math.max(0, bed.age - 1);
    return 'Kompos menyelamatkan tanaman layu';
  }
  return 'Kompos disebar — tanah subur lagi';
}

export function clearDead(state, bedIndex) {
  const bed = state.beds[bedIndex];
  if (!bed || !bed.wilted) return null;
  bed.crop = null;
  bed.age = 0;
  bed.wilted = false;
  bed.fert = 60;
  return 'Tanaman layu dibersihkan';
}

// Tidur: akhiri hari, terapkan pertumbuhan + cuaca + hama besok.
// Mengembalikan ringkasan hari untuk panel. Dipanggil juga oleh festival.
export function sleepDay(state, rng) {
  const summary = {
    day: state.day,
    harvested: state.today.harvested,
    earned: state.today.earned,
    wilted: 0,
    eaten: 0,
    weather: state.weather,
  };
  const season = seasonOf(state.day);

  for (const bed of state.beds) {
    if (bed.crop && !bed.wilted) {
      const crop = cropById(bed.crop);
      // Hujan menyiram gratis; tanaman tumbuh bila tanah cukup lembap.
      if (state.weather === 'hujan') bed.wet = 100;
      const watered = bed.wet >= 25;
      if (watered) {
        let gain = 1;
        if (crop.season === season) gain = 1.25; // musim favorit: tumbuh lebih cepat
        if (Math.abs(crop.season - season) === 2) gain = 0.5; // musim lawan: nyaris berhenti
        // Kesuburan memengaruhi pertumbuhan (DESIGN: kesuburan turun tiap
        // panen, pulih dengan kompos): tanah kurus = tumbuh lambat.
        gain *= 0.4 + 0.6 * (bed.fert / 100);
        bed.age += gain;
        bed.dry = 0;
      } else {
        bed.dry++;
        if (bed.dry >= 2) {
          bed.wilted = true;
          summary.wilted++;
        }
      }
      // Ulat memakan tanaman yang tidak diusir.
      if (bed.bug) {
        bed.age = Math.max(0, bed.age - 1);
        summary.eaten++;
        bed.bug = false;
      }
      bed.wet = Math.max(0, bed.wet - 35);
      bed.fert = Math.max(0, bed.fert - 2);
    } else if (!bed.crop && rng() < 0.15) {
      bed.weed = true; // gulma tumbuh di bed kosong
    }
    // Ulat baru di bed bertanaman.
    if (bed.crop && !bed.wilted && rng() < 0.12) bed.bug = true;
  }

  // Gagak musim gugur mencuri stroberi matang.
  if (season === 2) {
    for (const bed of state.beds) {
      if (bed.crop === 'stroberi' && stageOf(cropById('stroberi'), bed.age) >= 4 && rng() < 0.25) {
        bed.crop = null;
        bed.age = 0;
        summary.eaten++;
      }
    }
  }

  state.today = { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 };

  if (state.day === FESTIVAL_DAY) {
    const harvestValue = Object.entries(state.harvest).reduce(
      (sum, [id, n]) => sum + n * cropById(id).sell, 0);
    const healthy = healthyBeds(state);
    state.festival = {
      score: state.coins + harvestValue + healthy * 5 + 25,
      coins: state.coins,
      harvestValue,
      healthy,
      bonus: 25,
    };
  }
  if (state.day === TOTAL_DAYS) {
    state.yearEnd = {
      coins: state.coins,
      harvested: state.totalHarvested,
      healthy: healthyBeds(state),
    };
  }

  state.day++;
  state.minutes = DAY_START_MIN;
  state.weather = rollWeather(rng);
  return summary;
}
