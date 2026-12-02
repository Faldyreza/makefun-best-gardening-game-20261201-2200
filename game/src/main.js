// main.js — bootstrap + loop + state KEBUN EMBUN.
// Satu hari = 90 detik real-time (x1). Tidur (T) mengakhiri hari:
// tanaman tumbuh, hama makan, cuaca + harga baru, lalu hari berikutnya.
import { CROPS, CROP_KEYS } from './crops.js';
import { SEASONS, seasonIndexOf, rollWeather, DAY_START_HOUR, DAY_END_HOUR, TOTAL_DAYS } from './seasons.js';
import { newGarden, advanceDay, healthyBeds } from './garden.js';
import { spawnPests, pestsEatOvernight } from './pests.js';
import { rollPrices, buySeed, sellAll, harvestValue, festivalScore } from './market.js';
import { clickBed, refillCan } from './tools.js';
import { GardenAudio } from './audio.js';
import { render, bedAt, W, H } from './render.js';
import { installInput, handleKey } from './input.js';
import { applyShot } from './shots.js';

export function createState() {
  const seeds = {};
  const harvest = {};
  for (const k of CROP_KEYS) {
    seeds[k] = 0;
    harvest[k] = 0;
  }
  seeds.selada = 3;
  seeds.wortel = 2;
  seeds.tomat = 1;
  seeds.stroberi = 2;
  seeds.bunga = 1;
  return {
    screen: 'menu',
    day: 1,
    hour: DAY_START_HOUR,
    seasonIndex: 0,
    speed: 1,
    coins: 30,
    compost: 2,
    seeds,
    harvest,
    beds: newGarden(),
    can: { water: 10, max: 10 },
    tool: 'can',
    selectedSeed: 'selada',
    weather: 'cerah',
    prices: rollPrices(() => 0.5),
    shopOpen: false,
    marketOpen: false,
    helpOpen: false,
    summary: null,
    festival: null,
    dryStreak: 0,
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, sold: 0 },
    particles: [],
    drops: null,
    message: '',
    messageT: 0,
    hoverBed: -1,
    hoverWell: false,
    mouse: { x: 0, y: 0 },
    wateringAnim: 0,
    frozen: false,
    muted: false,
    audio: null,
    modalRows: [],
    modalClose: null,
  };
}

const state = createState();
state.audio = new GardenAudio();

function say(msg) {
  state.message = msg || '';
  state.messageT = msg ? 6 : 0;
}

function startGame() {
  state.audio.ensure();
  state.audio.startMusic();
  state.screen = 'playing';
  state.day = 1;
  state.hour = DAY_START_HOUR;
  state.weather = rollWeather(0);
  say('Hari 1, Musim Semi. Pilih benih (1–6), klik petak kosong untuk menanam!');
}

function restart() {
  const fresh = createState();
  fresh.audio = state.audio;
  Object.keys(state).forEach((k) => delete state[k]);
  Object.assign(state, fresh);
  state.screen = 'playing';
  state.day = 1;
  state.hour = DAY_START_HOUR;
  state.weather = rollWeather(0);
  say('Kebun baru dimulai — selamat berkebun!');
}

function sleep() {
  if (state.screen !== 'playing' || state.summary) return;
  state.audio.play('sleep');
  const harvestedToday = state.stats.harvested;
  const eaten = pestsEatOvernight(state);
  const { grew, wilted } = advanceDay(state);
  state.summary = {
    day: state.day, grew, wilted, eaten,
    harvestedToday,
    nextWeather: rollWeather(seasonIndexOf(Math.min(TOTAL_DAYS, state.day + 1))),
  };
}

function nextDay() {
  if (!state.summary) return;
  const s = state.summary;
  state.summary = null;
  if (state.day >= TOTAL_DAYS) {
    const healthy = healthyBeds(state.beds);
    state.festival = {
      coins: state.coins,
      harvestValue: harvestValue(state),
      healthy,
      totalHarvested: state.stats.harvested,
      totalEarned: state.stats.earned,
      score: festivalScore(state, healthy),
    };
    state.screen = 'festival';
    state.audio.play('festival');
    return;
  }
  state.day++;
  state.seasonIndex = seasonIndexOf(state.day);
  state.hour = DAY_START_HOUR;
  state.weather = s.nextWeather;
  state.prices = rollPrices();
  spawnPests(state);
  say('Hari ke-' + state.day + ' — ' + SEASONS[state.seasonIndex].name + ', cuaca ' +
    ({ cerah: 'cerah', hujan: 'hujan', berangin: 'berangin', mendung: 'mendung' })[state.weather] + '.');
  if (state.weather === 'hujan') say('Hujan! Semua petak tersiram gratis hari ini.');
}

function closeModals() {
  state.shopOpen = false;
  state.marketOpen = false;
  state.helpOpen = false;
  state.modalRows = [];
}

function toggleShop() {
  state.audio?.play('click');
  state.marketOpen = false;
  state.helpOpen = false;
  state.shopOpen = !state.shopOpen;
}

function toggleMarket() {
  state.audio?.play('click');
  state.shopOpen = false;
  state.helpOpen = false;
  state.marketOpen = !state.marketOpen;
}

function toggleHelp() {
  state.audio?.play('click');
  state.shopOpen = false;
  state.marketOpen = false;
  state.helpOpen = !state.helpOpen;
}

function toggleMute() {
  state.muted = !state.muted;
  state.audio.setMuted(state.muted);
  say(state.muted ? 'Suara dimatikan (M untuk menyalakan).' : 'Suara dinyalakan.');
}

function toggleSpeed() {
  state.speed = state.speed === 1 ? 2 : 1;
  say(state.speed === 2 ? 'Waktu dipercepat ×2.' : 'Waktu normal ×1.');
}

function onClick(x, y) {
  state.audio.ensure();
  if (state.screen === 'menu') {
    if (x >= W / 2 - 130 && x <= W / 2 + 130 && y >= 330 && y <= 386) startGame();
    return;
  }
  if (state.screen === 'festival') {
    if (state.modalClose && x >= state.modalClose.x && x <= state.modalClose.x + state.modalClose.w &&
      y >= state.modalClose.y && y <= state.modalClose.y + state.modalClose.h) restart();
    return;
  }
  // Modal terbuka: baris toko/pasar atau tombol tutup / lanjut.
  if (state.summary) {
    nextDay();
    return;
  }
  const modalOpen = state.shopOpen || state.marketOpen || state.helpOpen;
  if (modalOpen && state.modalClose && x >= state.modalClose.x && x <= state.modalClose.x + state.modalClose.w &&
    y >= state.modalClose.y && y <= state.modalClose.y + state.modalClose.h) {
    closeModals();
    return;
  }
  if (state.shopOpen || state.marketOpen) {
    for (const row of state.modalRows) {
      if (x >= row.x && x <= row.x + row.w && y >= row.y && y <= row.y + row.h) {
        if (row.kind === 'shop') {
          const msg = buySeed(state, row.key);
          say(msg);
          if (!msg.startsWith('Koin kurang')) state.audio.play('coin');
        } else {
          const msg = sellAll(state, row.key);
          say(msg);
          if (msg.startsWith('Jual')) state.audio.play('coin');
        }
        return;
      }
    }
    return;
  }
  if (state.helpOpen) return;
  // Tombol bawah.
  if (y >= 652 && y <= 686) {
    if (x >= 850 && x < 954) { toggleShop(); return; }
    if (x >= 964 && x < 1056) { toggleMarket(); return; }
    if (x >= 1066 && x < 1154) { sleep(); return; }
    if (x >= 1164 && x < 1268) { toggleSpeed(); return; }
  }
  // Sumur: isi gembor.
  const dx = x - 915;
  const dy = y - 560;
  if (dx * dx + dy * dy < 45 * 45) {
    say(refillCan(state));
    return;
  }
  // Petak kebun.
  const i = bedAt(x, y);
  if (i >= 0) {
    const msg = clickBed(state.beds[i], state);
    if (msg) say(msg);
    if (state.tool === 'can' && state.beds[i].crop && state.beds[i].stage !== 4 && state.beds[i].stage !== 5) {
      state.wateringAnim = 0.6;
    }
    return;
  }
  // Panel benih kanan: klik memilih benih.
  if (x >= 994 && x <= 1226 && y >= 124 && y <= 268) {
    const idx = Math.floor((y - 124) / 24);
    if (idx >= 0 && idx < CROP_KEYS.length) {
      state.selectedSeed = CROP_KEYS[idx];
      state.tool = 'seed:' + CROP_KEYS[idx];
      say('Benih ' + CROPS[CROP_KEYS[idx]].name + ' dipilih.');
    }
  }
}

const actions = {
  startGame, restart, sleep, nextDay, closeModals,
  toggleShop, toggleMarket, toggleHelp, toggleMute, toggleSpeed, onClick,
};

export function boot() {
  const canvas = document.getElementById('game');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  installInput(canvas, state, actions);
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') e.preventDefault();
    handleKey(state, actions, e.code, e.key);
  });

  // Mode screenshot deterministik: ?shot=cover|water|market|festival
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot) {
    applyShot(state, shot);
  }

  let last = performance.now();
  let t = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    t += dt;
    if (state.wateringAnim > 0) state.wateringAnim -= dt;
    if (state.messageT > 0) {
      state.messageT -= dt;
      if (state.messageT <= 0) state.message = '';
    }
    // Jam berjalan saat bermain (bukan saat modal/ringkasan/festival).
    if (state.screen === 'playing' && !state.frozen && !state.summary &&
      !state.shopOpen && !state.marketOpen && !state.helpOpen) {
      state.hour += dt * (12 / 90) * state.speed;
      if (state.hour >= DAY_END_HOUR) {
        state.hour = DAY_END_HOUR;
        if (!state.message) say('Hari sudah sore — tekan T untuk tidur.');
      }
    }
    render(ctx, state, dt, t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

// Diekspos untuk playtest + debug: window.__kebunEmbun
window.__kebunEmbun = {
  state,
  CROPS,
  startGame,
  sleep,
  nextDay,
  restart,
  applyShot: (name) => applyShot(state, name),
};

document.addEventListener('DOMContentLoaded', boot);
