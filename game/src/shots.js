// shots.js — mode screenshot deterministik KEBUN EMBUN.
// ?shot=cover|water|market|festival mengatur state tetap supaya tiap
// screenshot menampilkan kebun lengkap: petak multi-tahap, gembor di
// tangan, inventory benih+panen, dan kalender musim.
import { CROPS } from './crops.js';
import { rollPrices } from './market.js';

function setBed(state, i, cropKey, stage, progress, moisture) {
  const bed = state.beds[i];
  bed.crop = cropKey;
  bed.stage = stage;
  bed.progress = progress;
  bed.moisture = moisture;
  bed.fertility = 80;
  bed.pest = null;
  bed.harvestsLeft = CROPS[cropKey].repeat || 1;
  bed.dryDays = 0;
  if (stage === 4) bed.sparkle = 1;
}

function baseState(state, opts) {
  state.screen = 'playing';
  state.day = opts.day;
  state.hour = opts.hour;
  state.weather = opts.weather;
  state.seasonIndex = Math.floor((opts.day - 1) / 7);
  state.coins = opts.coins;
  state.can.water = opts.water;
  state.tool = opts.tool || 'can';
  state.speed = 1;
  state.seeds = { selada: 4, wortel: 3, tomat: 2, labu: 1, stroberi: 3, bunga: 2 };
  state.harvest = opts.harvest || { selada: 2, wortel: 1, tomat: 0, labu: 0, stroberi: 3, bunga: 0 };
  state.prices = opts.prices || rollPrices(() => 0.5);
  state.shopOpen = false;
  state.marketOpen = false;
  state.helpOpen = false;
  state.summary = null;
  state.festival = null;
  state.message = opts.message || '';
  state.frozen = true; // waktu tidak berjalan selama screenshot
  state.drops = null;
  for (const bed of state.beds) {
    bed.crop = null;
    bed.progress = 0;
    bed.stage = 0;
    bed.moisture = 60;
    bed.pest = null;
    bed.harvestsLeft = 0;
  }
}

export const SHOTS = {
  // 1-cover: kebun pagi musim semi, 4 tahap tumbuh + gembor di tangan.
  cover(state) {
    baseState(state, {
      day: 3, hour: 9, weather: 'cerah', coins: 42, water: 7,
      message: 'Pagi yang cerah — siram tanamanmu sebelum matahari terik!',
    });
    setBed(state, 0, 'selada', 0, 0.05, 70);
    setBed(state, 1, 'wortel', 1, 0.25, 55);
    setBed(state, 2, 'tomat', 2, 0.55, 80);
    setBed(state, 3, 'labu', 3, 0.8, 65);
    setBed(state, 4, 'stroberi', 4, 1, 70);
    setBed(state, 5, 'bunga', 2, 0.5, 75);
    setBed(state, 6, 'selada', 1, 0.3, 40);
    setBed(state, 7, 'wortel', 3, 0.78, 85);
    setBed(state, 8, 'tomat', 1, 0.2, 50);
    setBed(state, 9, 'labu', 2, 0.5, 60);
    setBed(state, 10, 'stroberi', 3, 0.8, 72);
    setBed(state, 11, 'bunga', 4, 1, 68);
    state.wateringAnim = 1;
    state.beds[4].sparkle = 1;
  },

  // 2-water: aksi menyiram tomat berbunga, stroberi siap panen berkilau.
  water(state) {
    baseState(state, {
      day: 6, hour: 10, weather: 'cerah', coins: 57, water: 6,
      harvest: { selada: 3, wortel: 2, tomat: 1, labu: 0, stroberi: 4, bunga: 1 },
      message: 'Disiram! Tomat berbunga sebentar lagi berbuah.',
    });
    setBed(state, 0, 'tomat', 3, 0.8, 90);
    setBed(state, 1, 'tomat', 3, 0.82, 88);
    setBed(state, 2, 'stroberi', 4, 1, 75);
    setBed(state, 3, 'stroberi', 4, 1, 78);
    setBed(state, 4, 'wortel', 2, 0.5, 60);
    setBed(state, 5, 'selada', 4, 1, 70);
    setBed(state, 6, 'labu', 2, 0.45, 55);
    setBed(state, 7, 'bunga', 3, 0.8, 80);
    setBed(state, 8, 'wortel', 1, 0.25, 45);
    setBed(state, 9, 'tomat', 2, 0.55, 65);
    setBed(state, 10, 'stroberi', 2, 0.5, 62);
    setBed(state, 11, 'selada', 3, 0.78, 70);
    state.beds[2].pest = 'ulat';
    state.wateringAnim = 1;
    // Tetesan air menetap di atas bed tomat berbunga (petak 0, tengah 146,156),
    // di bawah label nama supaya tidak menutupinya.
    state.drops = [
      { x: 132, y: 126 }, { x: 150, y: 118 }, { x: 166, y: 130 },
      { x: 140, y: 146 }, { x: 160, y: 150 }, { x: 150, y: 162 },
    ];
  },

  // 3-market: musim gugur, labu besar siap panen, panel pasar terbuka.
  market(state) {
    baseState(state, {
      day: 17, hour: 14, weather: 'berangin', coins: 86, water: 9,
      harvest: { selada: 1, wortel: 4, tomat: 2, labu: 2, stroberi: 1, bunga: 3 },
      prices: { selada: 6, wortel: 10, tomat: 15, labu: 22, stroberi: 8, bunga: 13 },
      message: 'Harga labu naik hari ini — saatnya jual!',
    });
    setBed(state, 0, 'labu', 4, 1, 70);
    setBed(state, 1, 'labu', 4, 1, 72);
    setBed(state, 2, 'labu', 3, 0.8, 65);
    setBed(state, 3, 'tomat', 4, 1, 60);
    setBed(state, 4, 'wortel', 4, 1, 68);
    setBed(state, 5, 'bunga', 4, 1, 70);
    setBed(state, 6, 'stroberi', 3, 0.8, 55);
    setBed(state, 7, 'selada', 2, 0.5, 50);
    setBed(state, 8, 'wortel', 3, 0.78, 62);
    setBed(state, 9, 'labu', 2, 0.5, 58);
    setBed(state, 10, 'tomat', 2, 0.55, 60);
    setBed(state, 11, 'bunga', 3, 0.8, 66);
    state.marketOpen = true;
  },

  // 4-festival: Festival Panen hari ke-28, kebun penuh bunga matahari.
  festival(state) {
    baseState(state, {
      day: 28, hour: 12, weather: 'cerah', coins: 148, water: 10,
      harvest: { selada: 4, wortel: 5, tomat: 3, labu: 2, stroberi: 6, bunga: 4 },
      message: 'Festival Panen! Setahun penuh merawat kebun.',
    });
    for (let i = 0; i < 12; i++) {
      const key = i % 3 === 0 ? 'bunga' : i % 3 === 1 ? 'labu' : 'stroberi';
      setBed(state, i, key, 4, 1, 75);
    }
    state.festival = {
      coins: 148, harvestValue: 96, healthy: 12,
      totalHarvested: 41, totalEarned: 212, score: 148 + 96 + 12 * 5,
    };
    state.screen = 'festival';
  },
};

export function applyShot(state, name) {
  const fn = SHOTS[name];
  if (!fn) return false;
  fn(state);
  return true;
}
