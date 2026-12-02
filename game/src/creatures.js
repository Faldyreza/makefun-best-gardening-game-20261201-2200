// creatures.js — hama dan gulma: ulat, gagak musim gugur, gulma di petak kosong.
// Muncul sekali sehari (seeded dari nomor hari) dan hanya mengganggu bila dibiarkan.

import { mulberry32 } from './weather.js';
import { CROP_MAP } from './plants.js';

/** Tentukan hama/gulma hari ini. Dipanggil sekali tiap pagi (setelah tidur). */
export function spawnDaily(G) {
  const rnd = mulberry32(424242 + G.day * 613);
  // Gulma: 0–2 petak kosong.
  const empty = G.plots.map((p, i) => (p.crop || p.weed ? -1 : i)).filter((i) => i >= 0);
  const weedCount = Math.floor(rnd() * 3); // 0, 1, atau 2
  for (let k = 0; k < weedCount && empty.length > 0; k++) {
    const pick = empty.splice(Math.floor(rnd() * empty.length), 1)[0];
    G.plots[pick].weed = true;
  }
  // Ulat: satu petak bertanaman (bukan bunga matahari) di hari berangin lebih sering.
  const planted = G.plots
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => p.crop && !p.pest && !CROP_MAP[p.crop].pestProof);
  const ulatChance = G.weather === 'berangin' ? 0.75 : 0.35;
  if (planted.length > 0 && rnd() < ulatChance) {
    const pick = planted[Math.floor(rnd() * planted.length)];
    pick.p.pest = 'ulat';
  }
  // Gagak: hanya musim gugur, mengincar tanaman yang sudah matang.
  const season = Math.floor((G.day - 1) / 7);
  if (season === 2 && !G.fence && rnd() < 0.5) {
    const ripe = G.plots
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => p.crop && !p.pest && p.pts >= CROP_MAP[p.crop].need);
    if (ripe.length > 0) {
      const pick = ripe[Math.floor(rnd() * ripe.length)];
      pick.p.pest = 'gagak';
    }
  }
}
