// trade.js — toko benih, pasar desa, kompos, dan upgrade kebun.
// Semua harga baca dari plants.js; pengali pasar harian dari weather.js.

import { CROP_MAP, CROPS, saleValue } from './plants.js';
import { marketFor } from './weather.js';

export const COMPOST_PRICE = 5;
export const BIG_CAN_PRICE = 30;
export const BIG_CAN_CAP = 20;
export const FENCE_PRICE = 40;

/** Beli satu benih. */
export function buySeed(G, cropId) {
  const crop = CROP_MAP[cropId];
  if (!crop) return 'Benih tidak dikenal.';
  if (G.coins < crop.seedPrice) return `Koin kurang — ${crop.name} ${crop.seedPrice} koin.`;
  G.coins -= crop.seedPrice;
  G.seeds[cropId] = (G.seeds[cropId] || 0) + 1;
  G.stats.spent += crop.seedPrice;
  return `Membeli benih ${crop.name}.`;
}

/** Jual hasil panen: satu atau semua. Mengembalikan koin yang didapat. */
export function sellHarvest(G, cropId, all = false) {
  const crop = CROP_MAP[cropId];
  const have = G.harvest[cropId] || 0;
  if (!crop || have <= 0) return { coins: 0, msg: `Tidak ada ${crop ? crop.name : ''} untuk dijual.` };
  const n = all ? have : 1;
  const each = saleValue(crop, marketFor(G.day));
  const total = each * n;
  G.harvest[cropId] = have - n;
  G.coins += total;
  G.stats.earned += total;
  G.stats.sold += n;
  return { coins: total, msg: `Menjual ${n} ${crop.name} @ ${each} = ${total} koin.` };
}

/** Nilai seluruh isi keranjang panen pada harga pasar hari ini. */
export function harvestValue(G) {
  return CROPS.reduce((sum, c) => sum + (G.harvest[c.id] || 0) * saleValue(c, marketFor(G.day)), 0);
}

/** Beli kompos (pulihkan kesuburan petak). */
export function buyCompost(G) {
  if (G.coins < COMPOST_PRICE) return 'Koin kurang untuk kompos.';
  G.coins -= COMPOST_PRICE;
  G.compost = (G.compost || 0) + 1;
  G.stats.spent += COMPOST_PRICE;
  return 'Membeli 1 kompos.';
}

/** Beli gembor besar (kapasitas 10 → 20). Sekali saja. */
export function buyBigCan(G) {
  if (G.canCap >= BIG_CAN_CAP) return 'Gembor sudah besar.';
  if (G.coins < BIG_CAN_PRICE) return 'Koin kurang untuk gembor besar.';
  G.coins -= BIG_CAN_PRICE;
  G.canCap = BIG_CAN_CAP;
  G.canWater = BIG_CAN_CAP;
  G.stats.spent += BIG_CAN_PRICE;
  return 'Gembor besar! Kapasitas air 20.';
}

/** Beli pagar anti-gagak. Sekali saja. */
export function buyFence(G) {
  if (G.fence) return 'Pagar sudah terpasang.';
  if (G.coins < FENCE_PRICE) return 'Koin kurang untuk pagar.';
  G.coins -= FENCE_PRICE;
  G.fence = true;
  G.stats.spent += FENCE_PRICE;
  return 'Pagar terpasang — gagak tidak berani datang.';
}
