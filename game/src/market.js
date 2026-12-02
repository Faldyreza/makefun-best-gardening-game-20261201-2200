// market.js — toko benih & pasar desa.
//
// Harga benih tetap (lihat crops.js). Harga jual pasar berfluktuasi tiap
// hari di sekitar harga dasar: panen saat harga naik = untung. Harga baru
// digulir sekali setiap tidur, dari RNG ber-seed yang sama dengan cuaca.

import { CROPS, cropById } from './crops.js';

export function rollPrices(rng) {
  const prices = {};
  for (const crop of CROPS) {
    const jitter = 0.9 + rng() * 0.3; // 90%-120% dari harga dasar
    prices[crop.id] = Math.max(1, Math.round(crop.sell * jitter));
  }
  return prices;
}

export function buySeed(state, cropId, count) {
  const crop = cropById(cropId);
  if (!crop) return null;
  const n = Math.min(count, Math.floor(state.coins / crop.seed));
  if (n <= 0) return null;
  state.coins -= n * crop.seed;
  state.seeds[cropId] = (state.seeds[cropId] || 0) + n;
  return 'Beli ' + n + ' benih ' + crop.name + ' (−' + n * crop.seed + ' koin)';
}

export function sellHarvest(state, cropId, count) {
  const crop = cropById(cropId);
  if (!crop) return null;
  const have = state.harvest[cropId] || 0;
  const n = count === 'all' ? have : Math.min(count, have);
  if (n <= 0) return null;
  const price = state.prices[cropId] || crop.sell;
  const gain = n * price;
  state.harvest[cropId] -= n;
  state.coins += gain;
  state.today.earned += gain;
  state.today.sold += n;
  return 'Jual ' + n + ' ' + crop.name + ' (+' + gain + ' koin @' + price + ')';
}

export function harvestValue(state) {
  return Object.entries(state.harvest).reduce(
    (sum, [id, n]) => sum + n * (state.prices[id] || cropById(id).sell), 0);
}
