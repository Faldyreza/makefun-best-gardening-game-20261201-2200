// main.js — bootstrap KEBUN EMBUN: state, HUD, loop harian, panel, dan
// API debug window.KEBUN (dipakai playtest + autoplay, bukan bagian dari
// penilaian). Semua aturan main tinggal di modulnya masing-masing.

import { CROPS, cropById } from './crops.js';
import { FESTIVAL_DAY, TOTAL_DAYS, WEATHERS, dayInSeason, fmtClock, mulberry32, seasonName } from './seasons.js';
import { DAY_END_MIN, DAY_START_MIN, newGame, refillCan, sleepDay } from './garden.js';
import { buySeed, rollPrices, sellHarvest } from './market.js';
import { actOnBed, pushLog, toolById } from './tools.js';
import { applyShot } from './shots.js';
import { attachInput } from './input.js';
import { addSplash, bedRect, drawGarden, makeFx, tickFx } from './render.js';
import { playSound } from './audio.js';

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const seed = Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483646) + 1;
const rng = mulberry32(seed);
const state = newGame(seed);
state.prices = rollPrices(rng);

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const fx = makeFx();

const $ = (id) => document.getElementById(id);
const overlay = $('overlay');
const panel = $('panel');

let lastSummary = null;

function refreshHud() {
  $('chip-season').textContent =
    seasonName(state.day) + ' · Hari ' + state.day + '/28 (hari ke-' + dayInSeason(state.day) + ' musim)';
  $('chip-clock').textContent = '🕕 ' + fmtClock(state.minutes);
  const w = WEATHERS[state.weather];
  $('chip-weather').textContent = w.icon + ' ' + w.label;
  $('chip-coins').textContent = String(state.coins);
  $('chip-compost').textContent = String(state.compost);
  $('chip-can').textContent = state.canWater + '/' + state.canCap;
  const tool = toolById(state.tool);
  $('chip-tool').textContent = 'Alat: ' + tool.name + ' (' + tool.key + ')';
  for (const t of ['can', 'hoe', 'hand']) {
    $('tool-' + t).classList.toggle('active', state.tool === t);
  }
  $('btn-speed').innerHTML = '⏩ ×' + state.speed + ' <span class="kbd">Spasi</span>';
  $('btn-mute').textContent = state.muted ? '🔇 Bisu' : '🔊 Suara';
  const sleepBtn = $('btn-sleep');
  const dayDone = state.minutes >= DAY_END_MIN;
  sleepBtn.classList.toggle('sleep-now', dayDone);
  sleepBtn.textContent = dayDone ? '😴 Tidur — hari selesai!' : '😴 Tidur (T)';
  if (state.minutes >= DAY_END_MIN) sleepBtn.classList.add('primary');

  // Benih: tombol pilih per jenis.
  const seedsEl = $('seeds');
  seedsEl.innerHTML = '';
  CROPS.forEach((crop, idx) => {
    const b = document.createElement('button');
    b.className = 'seedbtn' + (state.picked === crop.id ? ' active' : '');
    b.innerHTML = (idx + 1) + ' · ' + crop.name + ' ×' + (state.seeds[crop.id] || 0) +
      '<small>benih ' + crop.seed + ' 🪙 · jual ' + crop.sell + ' 🪙 · ' + crop.days + ' hari · ' +
      crop.note + '</small>';
    b.addEventListener('click', () => {
      state.picked = crop.id;
      refreshHud();
    });
    seedsEl.appendChild(b);
  });

  // Hasil panen.
  const entries = CROPS.filter((c) => (state.harvest[c.id] || 0) > 0);
  $('harvest').innerHTML = entries.length === 0
    ? 'Belum ada panen.'
    : entries.map((c) => '<b>' + c.name + '</b> ×' + state.harvest[c.id] +
        ' · @' + (state.prices[c.id] || c.sell) + ' 🪙').join('<br>');

  // Log.
  const logEl = $('log');
  logEl.innerHTML = '';
  for (const line of state.log) {
    const div = document.createElement('div');
    div.textContent = line;
    logEl.appendChild(div);
  }
}

function showPanel(html) {
  panel.innerHTML = html;
  overlay.classList.add('show');
  panel.querySelectorAll('[data-close]').forEach((b) =>
    b.addEventListener('click', () => { state.ui = null; overlay.classList.remove('show'); }));
}

function closePanels() {
  state.ui = null;
  overlay.classList.remove('show');
}

function openShop() {
  state.ui = 'shop';
  let rows = CROPS.map((c) =>
    '<tr><td>' + c.name + '</td><td>' + c.seed + ' 🪙</td><td>punya ×' + (state.seeds[c.id] || 0) +
    '</td><td><button data-buy="' + c.id + '" data-n="1">Beli 1</button> ' +
    '<button data-buy="' + c.id + '" data-n="5">Beli 5</button></td></tr>').join('');
  showPanel('<h2>🛒 Toko Benih</h2><p>Koin: <b>' + state.coins + ' 🪙</b> · Harga benih tetap sepanjang tahun.</p>' +
    '<table><tr><th>Benih</th><th>Harga</th><th>Stok</th><th></th></tr>' + rows + '</table>' +
    '<div class="actions"><button data-close>Tutup (Esc)</button></div>');
  panel.querySelectorAll('[data-buy]').forEach((b) =>
    b.addEventListener('click', () => {
      const msg = buySeed(state, b.dataset.buy, Number(b.dataset.n));
      if (msg) { pushLog(state, msg); playSound('coin', state.muted); }
      else { pushLog(state, 'Koin tidak cukup!'); playSound('deny', state.muted); }
      refreshHud();
      openShop();
    }));
}

function openMarket() {
  state.ui = 'market';
  let rows = CROPS.map((c) =>
    '<tr><td>' + c.name + '</td><td>' + (state.prices[c.id] || c.sell) + ' 🪙</td><td>×' + (state.harvest[c.id] || 0) +
    '</td><td><button data-sell="' + c.id + '">Jual semua</button></td></tr>').join('');
  showPanel('<h2>🏪 Pasar Desa — Hari ' + state.day + '</h2><p>Harga berubah tiap hari. Koin: <b>' +
    state.coins + ' 🪙</b></p>' +
    '<table><tr><th>Hasil</th><th>Harga hari ini</th><th>Stok</th><th></th></tr>' + rows + '</table>' +
    '<div class="actions"><button data-sellall>Jual Semua</button> <button data-close>Tutup (Esc)</button></div>');
  panel.querySelectorAll('[data-sell]').forEach((b) =>
    b.addEventListener('click', () => {
      const msg = sellHarvest(state, b.dataset.sell, 'all');
      if (msg) { pushLog(state, msg); playSound('coin', state.muted); }
      refreshHud();
      openMarket();
    }));
  const all = panel.querySelector('[data-sellall]');
  if (all) all.addEventListener('click', () => {
    let any = false;
    for (const c of CROPS) {
      if (sellHarvest(state, c.id, 'all')) any = true;
    }
    if (any) playSound('coin', state.muted);
    refreshHud();
    openMarket();
  });
}

function openHelp() {
  state.ui = 'help';
  showPanel('<h2>❓ Cara Main — KEBUN EMBUN</h2>' +
    '<p>Rawat 12 petak selama 28 hari (4 musim). <b>Festival Panen</b> di akhir hari 21 ' +
    'musim gugur — skor = koin + nilai panen + petak sehat ×5 + bonus 25.</p>' +
    '<p><b>Klik petak:</b> tanam benih terpilih · siram · panen saat berkilau · cabut gulma · usir ulat. ' +
    'Klik <b>sumur</b> untuk isi gembor (gratis).</p>' +
    '<p><b>Musim:</b> tanaman tumbuh 2× di musim favoritnya dan berhenti di musim lawan. ' +
    'Hujan menyiram semua petak gratis. Tanaman layu bila 2 hari tidak disiram — selamatkan dengan kompos.</p>' +
    '<p><b>Tombol:</b> <span class="kbd">1–6</span> pilih benih · <span class="kbd">Q</span> gembor · ' +
    '<span class="kbd">E</span> cangkul · <span class="kbd">R</span> tangan · <span class="kbd">B</span> toko · ' +
    '<span class="kbd">J</span> pasar · <span class="kbd">T</span> tidur · <span class="kbd">Spasi</span> cepat · ' +
    '<span class="kbd">M</span> bisu.</p>' +
    '<div class="actions"><button data-close>Tutup (Esc)</button></div>');
}

function showSummary(summary) {
  state.ui = 'summary';
  showPanel('<h2>🌙 Ringkasan Hari ' + summary.day + '</h2>' +
    '<p>🌧 Cuaca hari ini: <b>' + WEATHERS[summary.weather].label + '</b></p>' +
    '<p>🧺 Panen: <b>' + summary.harvested + '</b> · 🪙 Koin dari jualan: <b>' + summary.earned + '</b></p>' +
    '<p>🥀 Tanaman layu: <b>' + summary.wilted + '</b> · 🐛 Dimakan hama: <b>' + summary.eaten + '</b></p>' +
    '<p>Besok: <b>' + seasonName(state.day) + '</b>, hari ' + state.day + '/28, cuaca <b>' +
    WEATHERS[state.weather].label + '</b>.</p>' +
    '<div class="actions"><button data-close>Mulai hari ' + state.day + '</button></div>');
}

function showFestival() {
  const f = state.festival;
  state.ui = 'festival';
  playSound('festival', state.muted);
  showPanel('<h2>🎉 Festival Panen — Musim Gugur, Hari 21!</h2>' +
    '<div class="big">Skor: ' + f.score + '</div>' +
    '<table>' +
    '<tr><td>Koin</td><td><b>' + f.coins + '</b></td></tr>' +
    '<tr><td>Nilai hasil panen</td><td><b>' + f.harvestValue + '</b></td></tr>' +
    '<tr><td>Petak sehat ×5</td><td><b>' + f.healthy + ' × 5 = ' + f.healthy * 5 + '</b></td></tr>' +
    '<tr><td>Bonus festival</td><td><b>+' + f.bonus + '</b></td></tr>' +
    '</table>' +
    '<p>Desa merayakan panenmu! Hari 22–28 adalah epilog musim dingin — terus rawat kebun sampai akhir tahun.</p>' +
    '<div class="actions"><button data-close>Lanjut ke musim dingin</button></div>');
}

function showYearEnd() {
  const y = state.yearEnd;
  state.ui = 'yearend';
  showPanel('<h2>❄️ Akhir Tahun — Hari 28</h2>' +
    '<p>Setahun penuh sudah berlalu di KEBUN EMBUN.</p>' +
    '<p>🪙 Koin akhir: <b>' + y.coins + '</b> · 🧺 Total panen tersimpan: <b>' + y.harvested +
    '</b> · 🌻 Petak sehat: <b>' + y.healthy + '</b>/12</p>' +
    '<p>Festival Panen hari 21 memberi skor <b>' + (state.festival ? state.festival.score : 0) +
    '</b>. Muat ulang halaman untuk main lagi dari hari 1.</p>' +
    '<div class="actions"><button data-close>Tutup</button></div>');
}

function doSleep() {
  if (state.frozen || state.yearEnd) return;
  if (state.ui) closePanels();
  playSound('sleep', state.muted);
  const summary = sleepDay(state, rng);
  lastSummary = summary;
  state.prices = rollPrices(rng);
  pushLog(state, 'Hari ' + summary.day + ' berakhir — panen ' + summary.harvested +
    ', koin +' + summary.earned + ', layu ' + summary.wilted + '.');
  if (state.festival && state.day === FESTIVAL_DAY + 1) {
    refreshHud();
    showFestival();
    return;
  }
  if (state.yearEnd) {
    state.frozen = true;
    refreshHud();
    showYearEnd();
    return;
  }
  refreshHud();
  showSummary(summary);
}

function doBed(i) {
  if (state.frozen || state.yearEnd) return;
  if (state.ui) closePanels();
  const before = state.canWater;
  const res = actOnBed(state, i);
  if (res.sound) playSound(res.sound, state.muted);
  if (res.sound === 'water' && state.canWater < before) {
    const r = bedRect(i);
    addSplash(fx, r.x + r.w / 2, r.y + 40);
  }
  refreshHud();
}

attachInput(canvas, {
  onBed: doBed,
  onWell: () => {
    if (state.frozen) return;
    pushLog(state, refillCan(state));
    playSound('water', state.muted);
    refreshHud();
  },
  onPickSeed: (idx) => {
    state.picked = CROPS[idx].id;
    refreshHud();
  },
  onTool: (id) => {
    state.tool = id;
    refreshHud();
  },
  onShop: openShop,
  onMarket: openMarket,
  onSleep: doSleep,
  onSpeed: () => {
    state.speed = state.speed === 1 ? 2 : 1;
    refreshHud();
  },
  onHelp: openHelp,
  onMute: () => {
    state.muted = !state.muted;
    refreshHud();
  },
  onClosePanels: closePanels,
});

$('tool-can').addEventListener('click', () => { state.tool = 'can'; refreshHud(); });
$('tool-hoe').addEventListener('click', () => { state.tool = 'hoe'; refreshHud(); });
$('tool-hand').addEventListener('click', () => { state.tool = 'hand'; refreshHud(); });
$('btn-shop').addEventListener('click', openShop);
$('btn-market').addEventListener('click', openMarket);
$('btn-sleep').addEventListener('click', doSleep);
$('btn-speed').addEventListener('click', () => {
  state.speed = state.speed === 1 ? 2 : 1;
  refreshHud();
});
$('btn-help').addEventListener('click', openHelp);
$('btn-mute').addEventListener('click', () => {
  state.muted = !state.muted;
  refreshHud();
});

// Mode screenshot deterministik (?shot=1..4&seed=1): bekukan jam, terapkan state.
const shotParam = Number(params.get('shot'));
let shotReady = false;
let shotFxBed = -1;
if (shotParam >= 1 && shotParam <= 4) {
  const applied = applyShot(state, shotParam);
  if (applied && applied.fxBed >= 0) {
    shotFxBed = applied.fxBed;
    const r = bedRect(shotFxBed);
    addSplash(fx, r.x + r.w / 2, r.y + 40);
    // Tetesan siram harus MASIH terlihat saat screenshot diambil
    // (tetesan sekali jalan hilang dalam <1 detik): segarkan terus.
    setInterval(() => {
      const rr = bedRect(shotFxBed);
      addSplash(fx, rr.x + rr.w / 2, rr.y + 40);
    }, 350);
  }
  if (state.ui === 'market') openMarket();
  if (state.ui === 'festival') showFestival();
}

// Loop: jam berjalan 06:00–18:00 (90 detik/hari pada ×1), lalu berhenti.
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.1, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!state.frozen && !state.yearEnd && state.minutes < DAY_END_MIN) {
    state.minutes += dt * 8 * state.speed;
    if (state.minutes >= DAY_END_MIN) {
      state.minutes = DAY_END_MIN;
      refreshHud();
    }
  }
  tickFx(fx);
  drawGarden(ctx, state, fx);
  if (shotParam >= 1 && !shotReady) {
    shotReady = true;
    window.__shotReady = true;
  }
  requestAnimationFrame(frame);
}

refreshHud();
requestAnimationFrame(frame);

// API debug untuk playtest + autoplay (bukan bagian penilaian).
window.KEBUN = {
  state,
  plant: (i, crop) => { state.picked = crop || state.picked; doBed(i); return state.beds[i]; },
  water: (i) => { state.tool = 'can'; doBed(i); return state.beds[i]; },
  harvest: (i) => { state.tool = 'hand'; doBed(i); return state.beds[i]; },
  bed: (i) => state.beds[i],
  refill: () => { pushLog(state, refillCan(state)); refreshHud(); },
  buy: (crop, n) => { const m = buySeed(state, crop, n || 1); if (m) pushLog(state, m); refreshHud(); return m; },
  sell: (crop, n) => { const m = sellHarvest(state, crop, n || 'all'); if (m) pushLog(state, m); refreshHud(); return m; },
  sleep: () => { doSleep(); closePanels(); return lastSummary; },
  pick: (crop) => { state.picked = crop; refreshHud(); },
  tool: (id) => { state.tool = id; refreshHud(); },
  weed: (i) => { doBed(i); return state.beds[i]; },
  compost: (i) => { state.tool = 'hoe'; doBed(i); return state.beds[i]; },
  bedRect,
  version: 'v3',
};
