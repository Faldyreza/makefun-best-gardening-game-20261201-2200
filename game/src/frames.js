// frames.js — keadaan deterministik untuk 4 screenshot (mode ?shot=1..4).
// Setiap shot mengatur hari, musim, koin, petak, dan cuaca secara eksplisit,
// lalu menghentikan jam supaya tangkapan selalu sama.

import { newPlots } from './plots.js';
import { CROP_MAP } from './plants.js';

/** Isi satu petak dengan tanaman pada tahap tertentu (untuk shot). */
function setCrop(G, i, cropId, stage, water = 2) {
  const crop = CROP_MAP[cropId];
  const p = G.plots[i];
  p.crop = cropId;
  // Poin tumbuh di tengah rentang tahap yang diminta.
  p.pts = stage >= 4 ? crop.need : Math.floor(((stage + 0.5) / 4) * crop.need);
  p.water = water;
  p.dry = 0;
  p.wilted = false;
  p.picksLeft = crop.regrow ? 2 : 1;
  p.fertility = 1;
  p.weed = false;
  p.pest = null;
}

/** Terapkan keadaan shot n (1..4). Mengembalikan judul shot. */
export function applyShot(G, n) {
  G.plots = newPlots();
  G.paused = true;
  G.minutes = 390; // 06:30 pagi
  G.fx = { drops: [] };
  if (n === 1) {
    // Kebun pagi musim semi: 4 tahap tumbuh, pekebun pegang gembor.
    G.day = 3;
    G.weather = 'cerah';
    G.coins = 42;
    G.seeds = { selada: 2, wortel: 2, stroberi: 1, tomat: 1, labu: 0, bunga: 1 };
    G.harvest = { selada: 1 };
    G.canWater = 8;
    G.tool = 'can';
    G.focusPlot = 5;
    setCrop(G, 0, 'selada', 0);
    setCrop(G, 1, 'selada', 1);
    setCrop(G, 2, 'wortel', 2);
    setCrop(G, 3, 'stroberi', 3);
    setCrop(G, 4, 'tomat', 2);
    setCrop(G, 5, 'selada', 4);
    setCrop(G, 6, 'wortel', 1);
    setCrop(G, 9, 'bunga', 3);
    return '1-kebun-pagi';
  }
  if (n === 2) {
    // Aksi menyiram: tetesan di tomat berbunga, stroberi siap panen berkilau.
    G.day = 6;
    G.weather = 'cerah';
    G.coins = 58;
    G.seeds = { selada: 1, wortel: 2, stroberi: 2, tomat: 1, labu: 1, bunga: 0 };
    G.harvest = { selada: 3, wortel: 2 };
    G.canWater = 6;
    G.tool = 'can';
    G.focusPlot = 7;
    setCrop(G, 0, 'selada', 4);
    setCrop(G, 1, 'wortel', 2);
    setCrop(G, 2, 'stroberi', 4);
    setCrop(G, 3, 'tomat', 3);
    setCrop(G, 4, 'tomat', 3);
    setCrop(G, 5, 'selada', 2);
    setCrop(G, 7, 'tomat', 3);
    G.plots[7].pest = 'ulat';
    // Tetesan di atas petak tomat berbunga (petak 7).
    const col = 7 % 4;
    const row = Math.floor(7 / 4);
    const bx = 70 + col * 192 + 90;
    const by = 110 + row * 144 + 30;
    G.fx.drops = Array.from({ length: 8 }, (_, k) => ({
      x: bx - 24 + k * 7,
      y: by - 10,
      born: 0,
    }));
    return '2-siram-panen';
  }
  if (n === 3) {
    // Pasar musim gugur: labu besar siap panen, panel pasar terbuka.
    G.day = 17;
    G.weather = 'mendung';
    G.coins = 96;
    G.seeds = { selada: 1, wortel: 3, stroberi: 0, tomat: 2, labu: 2, bunga: 1 };
    G.harvest = { wortel: 4, tomat: 3, selada: 2 };
    G.canWater = 10;
    G.tool = 'can';
    G.focusPlot = 10;
    setCrop(G, 0, 'labu', 4);
    setCrop(G, 1, 'labu', 3);
    setCrop(G, 2, 'wortel', 4);
    setCrop(G, 3, 'tomat', 4);
    setCrop(G, 4, 'bunga', 4);
    setCrop(G, 5, 'wortel', 2);
    setCrop(G, 8, 'labu', 2);
    setCrop(G, 10, 'labu', 4);
    G.showMarket = true;
    return '3-pasar-musim-gugur';
  }
  // Shot 4 — FESTIVAL PANEN DI MUSIM GUGUR (hari 21, bukan musim dingin):
  // kebun penuh bunga matahari + labu, layar festival dengan skor akhir.
  G.day = 21;
  G.weather = 'cerah';
  G.coins = 187;
  G.seeds = { selada: 2, wortel: 2, stroberi: 1, tomat: 1, labu: 2, bunga: 2 };
  G.harvest = { labu: 3, tomat: 4, wortel: 5, selada: 2 };
  G.canWater = 10;
  G.tool = 'can';
  G.focusPlot = 4;
  setCrop(G, 0, 'bunga', 4);
  setCrop(G, 1, 'labu', 4);
  setCrop(G, 2, 'bunga', 4);
  setCrop(G, 3, 'labu', 4);
  setCrop(G, 4, 'bunga', 3);
  setCrop(G, 5, 'tomat', 4);
  setCrop(G, 6, 'labu', 3);
  setCrop(G, 7, 'bunga', 4);
  setCrop(G, 8, 'wortel', 4);
  setCrop(G, 9, 'labu', 4);
  setCrop(G, 10, 'bunga', 4);
  setCrop(G, 11, 'labu', 2);
  G.stats.harvested = 26;
  G.stats.cropTypes = new Set(['selada', 'wortel', 'stroberi', 'tomat', 'bunga', 'labu']);
  G.festival = {
    coins: 187,
    harvestVal: 96,
    healthy: 11,
    bonus: 25,
    score: 187 + 96 + 11 * 5 + 25,
  };
  G.showFestival = true;
  return '4-festival-panen';
}
