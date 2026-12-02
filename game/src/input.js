// input.js — mouse + keyboard KEBUN EMBUN.
// Mouse: klik petak / sumur / panel / tombol. Keyboard: 1-6, Q, E, B, J, T, Spasi, H, M, R, Esc.
import { bedAt } from './render.js';
import { CROP_KEYS } from './crops.js';
import { clickBed, refillCan, cycleSeed } from './tools.js';

export function installInput(canvas, state, actions) {
  function toGame(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  }

  canvas.addEventListener('mousemove', (e) => {
    const p = toGame(e);
    state.mouse = p;
    const bi = bedAt(p.x, p.y);
    state.hoverBed = bi;
    const dx = p.x - 905;
    const dy = p.y - 128;
    state.hoverWell = dx * dx + dy * dy < 45 * 45;
  });

  canvas.addEventListener('click', (e) => {
    const p = toGame(e);
    actions.onClick(p.x, p.y);
  });

  // Keyboard ditangani main.js (handleKey) lewat satu listener sendiri,
  // supaya tidak ada dua handler keydown yang bentrok.

  return {
    clickBedAt(x, y) {
      const i = bedAt(x, y);
      if (i < 0) return null;
      return clickBed(state.beds[i], state);
    },
  };
}

// Penanganan tombol keyboard, dipanggil dari main.js.
export function handleKey(state, actions, code, key) {
  const k = key.toLowerCase();
  if (state.screen === 'menu') {
    if (code === 'Enter' || code === 'Space') actions.startGame();
    return;
  }
  if (state.screen === 'festival') {
    if (k === 'r') actions.restart();
    return;
  }
  if (state.summary) {
    if (k === 't' || code === 'Enter' || code === 'Space') actions.nextDay();
    if (code === 'Escape') actions.nextDay();
    return;
  }
  if (code === 'Escape') {
    actions.closeModals();
    return;
  }
  if (state.shopOpen || state.marketOpen || state.helpOpen) {
    if (k === 'b') actions.toggleShop();
    else if (k === 'j') actions.toggleMarket();
    else if (k === 'h') actions.toggleHelp();
    return;
  }
  if (k >= '1' && k <= '6') {
    const cropKey = CROP_KEYS[Number(k) - 1];
    if (cropKey) {
      state.selectedSeed = cropKey;
      state.tool = 'seed:' + cropKey;
      state.audio?.ensure();
    }
    return;
  }
  switch (k) {
    case 'q':
      state.tool = 'can';
      break;
    case 'e':
      state.tool = state.tool === 'compost' ? 'hoe' : 'compost';
      break;
    case 'b':
      actions.toggleShop();
      break;
    case 'j':
      actions.toggleMarket();
      break;
    case 't':
      actions.sleep();
      break;
    case 'h':
      actions.toggleHelp();
      break;
    case 'm':
      actions.toggleMute();
      break;
    case ' ':
      actions.toggleSpeed();
      break;
    case 'r':
      if (state.screen === 'festival') actions.restart();
      break;
    default:
      break;
  }
  // Roda / tombol [ ] untuk ganti benih cepat.
  if (code === 'BracketRight') cycleSeed(state, 1);
  if (code === 'BracketLeft') cycleSeed(state, -1);
}
