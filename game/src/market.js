// market.js — toko benih, pasar desa, harga harian, dan koin KEBUN EMBUN.
// Harga pasar berfluktuasi tiap hari: panen saat harga naik = untung.
import { CROPS, CROP_KEYS } from './crops.js';

// Harga pasar hari ini: harga dasar x faktor 0.7..1.4 (acak per hari per crop).
export function rollPrices(rnd = Math.random) {
  const prices = {};
  for (const key of CROP_KEYS) {
    const f = 0.7 + rnd() * 0.7;
    prices[key] = Math.max(1, Math.round(CROPS[key].sellPrice * f));
  }
  return prices;
}

export function buySeed(state, cropKey) {
  const crop = CROPS[cropKey];
  if (state.coins < crop.seedPrice) return 'Koin kurang — jual panen di Pasar (J).';
  state.coins -= crop.seedPrice;
  state.seeds[cropKey] = (state.seeds[cropKey] || 0) + 1;
  return 'Beli benih ' + crop.name + ' (' + crop.seedPrice + ' koin).';
}

export function sellOne(state, cropKey) {
  if ((state.harvest[cropKey] || 0) <= 0) return 'Tidak ada ' + CROPS[cropKey].name + ' untuk dijual.';
  const price = state.prices[cropKey];
  state.harvest[cropKey]--;
  state.coins += price;
  state.stats.earned += price;
  state.stats.sold++;
  return 'Jual ' + CROPS[cropKey].name + ' +' + price + ' koin.';
}

export function sellAll(state, cropKey) {
  const n = state.harvest[cropKey] || 0;
  if (n <= 0) return 'Tidak ada ' + CROPS[cropKey].name + ' untuk dijual.';
  const price = state.prices[cropKey];
  state.harvest[cropKey] = 0;
  state.coins += price * n;
  state.stats.earned += price * n;
  state.stats.sold += n;
  return 'Jual ' + n + 'x ' + CROPS[cropKey].name + ' +' + price * n + ' koin.';
}

// Nilai total simpanan panen pada harga hari ini (untuk skor Festival).
export function harvestValue(state) {
  let v = 0;
  for (const key of CROP_KEYS) v += (state.harvest[key] || 0) * (state.prices[key] || CROPS[key].sellPrice);
  return v;
}

// Skor akhir Festival Panen: koin + nilai panen + 5 per petak sehat.
export function festivalScore(state, healthyCount) {
  return state.coins + harvestValue(state) + healthyCount * 5;
}
