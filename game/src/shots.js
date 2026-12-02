// shots.js — state deterministik untuk 4 screenshot (dipanggil via ?shot=N).
// Semua nilai ditulis eksplisit (tanpa RNG) supaya screenshot bisa
// direproduksi byte-per-byte kapan pun. Mode shot membekukan jam.

import { cropById } from './crops.js';

function setBed(state, i, cropId, age, wet, fert) {
  const bed = state.beds[i];
  bed.crop = cropId;
  bed.age = age;
  bed.wet = wet;
  bed.fert = fert;
  bed.weed = false;
  bed.bug = false;
  bed.wilted = false;
  bed.dry = 0;
  bed.left = cropId === 'stroberi' ? 1 : 0;
}

export function applyShot(state, n) {
  state.frozen = true;
  state.ui = null;
  for (const bed of state.beds) {
    bed.crop = null; bed.age = 0; bed.wet = 50; bed.fert = 80;
    bed.weed = false; bed.bug = false; bed.wilted = false; bed.dry = 0; bed.left = 0;
  }

  if (n === 1) {
    // Kebun pagi musim semi: 4 tahap tumbuh terlihat sekaligus.
    state.day = 3;
    state.minutes = 540; // 09:00
    state.weather = 'cerah';
    state.coins = 57;
    state.canWater = 8;
    state.seeds = { selada: 2, wortel: 3, stroberi: 2, tomat: 1, bunga: 1, labu: 1 };
    state.harvest = { selada: 1, wortel: 0, stroberi: 0, tomat: 0, bunga: 0, labu: 0 };
    setBed(state, 0, 'selada', 0, 70, 85);
    setBed(state, 1, 'wortel', 1, 65, 80);
    setBed(state, 2, 'stroberi', 2, 75, 82);
    setBed(state, 3, 'tomat', 3, 60, 78);
    setBed(state, 4, 'bunga', 4, 70, 80);
    setBed(state, 5, 'labu', 2, 68, 76);
    setBed(state, 6, 'selada', 2, 72, 88);
    setBed(state, 7, 'tomat', 1, 64, 80);
    setBed(state, 8, 'wortel', 3, 66, 74);
    setBed(state, 9, 'stroberi', 0, 70, 84);
    setBed(state, 10, 'bunga', 2, 62, 79);
    state.prices = { selada: 8, wortel: 12, stroberi: 9, tomat: 16, bunga: 18, labu: 25 };
    return { fxBed: -1 };
  }

  if (n === 2) {
    // Siram + panen musim panas: tomat berbunga disiram, stroberi siap panen.
    state.day = 6;
    state.minutes = 600; // 10:00
    state.weather = 'cerah';
    state.coins = 64;
    state.canWater = 9;
    state.seeds = { selada: 1, wortel: 2, stroberi: 1, tomat: 2, bunga: 1, labu: 0 };
    state.harvest = { selada: 4, wortel: 2, stroberi: 1, tomat: 0, bunga: 0, labu: 0 };
    setBed(state, 0, 'selada', 2, 70, 80);
    setBed(state, 1, 'wortel', 2, 65, 78);
    setBed(state, 2, 'stroberi', 3, 80, 82);
    setBed(state, 3, 'tomat', 3, 55, 76);
    setBed(state, 4, 'bunga', 3, 68, 80);
    setBed(state, 5, 'labu', 3, 62, 74);
    setBed(state, 6, 'selada', 0, 70, 85);
    setBed(state, 7, 'tomat', 4, 75, 77);
    setBed(state, 8, 'wortel', 1, 66, 79);
    setBed(state, 9, 'stroberi', 2, 72, 81);
    setBed(state, 10, 'bunga', 1, 64, 78);
    setBed(state, 11, 'selada', 2, 69, 83);
    state.prices = { selada: 9, wortel: 13, stroberi: 10, tomat: 17, bunga: 19, labu: 26 };
    return { fxBed: 3 }; // tetesan siram di petak tomat berbunga
  }

  if (n === 3) {
    // Pasar musim gugur: labu besar siap panen, panel pasar terbuka.
    state.day = 17;
    state.minutes = 660; // 11:00
    state.weather = 'berangin';
    state.coins = 96;
    state.canWater = 7;
    state.seeds = { selada: 0, wortel: 2, stroberi: 1, tomat: 0, bunga: 2, labu: 1 };
    state.harvest = { selada: 3, wortel: 4, stroberi: 2, tomat: 1, bunga: 1, labu: 0 };
    setBed(state, 0, 'wortel', 3, 60, 70);
    setBed(state, 1, 'stroberi', 2, 65, 72);
    setBed(state, 2, 'tomat', 2, 58, 68);
    setBed(state, 3, 'bunga', 4, 66, 70);
    setBed(state, 4, 'selada', 1, 62, 74);
    setBed(state, 5, 'labu', 5, 70, 72);
    setBed(state, 6, 'wortel', 2, 64, 71);
    setBed(state, 7, 'labu', 4, 68, 69);
    setBed(state, 8, 'stroberi', 3, 66, 73);
    setBed(state, 9, 'bunga', 2, 60, 70);
    setBed(state, 10, 'selada', 2, 63, 75);
    setBed(state, 11, 'wortel', 3, 61, 70);
    state.prices = { selada: 8, wortel: 14, stroberi: 9, tomat: 18, bunga: 20, labu: 29 };
    state.ui = 'market';
    return { fxBed: -1 };
  }

  // Shot 4: Festival Panen musim gugur hari 21 (skor dari ekonomi terukur).
  state.day = 21;
  state.minutes = 720; // 12:00
  state.weather = 'cerah';
  state.coins = 184;
  state.canWater = 10;
  state.seeds = { selada: 1, wortel: 1, stroberi: 1, tomat: 1, bunga: 2, labu: 1 };
  state.harvest = { selada: 2, wortel: 1, stroberi: 1, tomat: 0, bunga: 1, labu: 0 };
  setBed(state, 0, 'bunga', 4, 70, 80);
  setBed(state, 1, 'bunga', 4, 68, 78);
  setBed(state, 2, 'labu', 5, 72, 76);
  setBed(state, 3, 'tomat', 4, 66, 74);
  setBed(state, 4, 'stroberi', 3, 70, 80);
  setBed(state, 5, 'wortel', 3, 64, 72);
  setBed(state, 6, 'selada', 2, 68, 79);
  setBed(state, 7, 'bunga', 3, 66, 77);
  setBed(state, 8, 'labu', 4, 70, 73);
  setBed(state, 9, 'wortel', 2, 62, 71);
  setBed(state, 10, 'selada', 2, 67, 78);
  setBed(state, 11, 'bunga', 4, 69, 79);
  state.prices = { selada: 8, wortel: 12, stroberi: 9, tomat: 16, bunga: 18, labu: 25 };
  // Skor festival jujur dari angka state ini: koin 184 + nilai panen
  // (2x8 + 1x12 + 1x9 + 1x18 = 55) + 12 petak sehat x5 + bonus 25 = 324.
  const harvestValue = Object.entries(state.harvest).reduce(
    (sum, [id, count]) => sum + count * cropById(id).sell, 0);
  state.festival = {
    score: state.coins + harvestValue + 12 * 5 + 25,
    coins: state.coins,
    harvestValue,
    healthy: 12,
    bonus: 25,
  };
  state.ui = 'festival';
  return { fxBed: -1 };
}
