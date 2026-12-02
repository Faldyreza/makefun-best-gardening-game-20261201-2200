// input.js — mouse + keyboard.
//
// Mouse: klik petak kebun (tanam/siram/panen/cabut/usir kontekstual) atau
// klik sumur (isi gembor). Keyboard: 1-6 pilih benih, Q gembor, E cangkul,
// R tangan, B toko, J pasar, T tidur, Spasi percepat waktu, H bantuan,
// M bisu. Semua aksi juga tersedia lewat tombol — game bisa mouse-only.

import { bedAtPoint, WELL_RECT } from './render.js';

export function attachInput(canvas, handlers) {
  canvas.addEventListener('click', (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((ev.clientY - rect.top) / rect.height) * canvas.height;
    const bed = bedAtPoint(x, y);
    if (bed >= 0) {
      handlers.onBed(bed);
      return;
    }
    if (x >= WELL_RECT.x && x <= WELL_RECT.x + WELL_RECT.w &&
        y >= WELL_RECT.y && y <= WELL_RECT.y + WELL_RECT.h) {
      handlers.onWell();
    }
  });

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const k = ev.key.toLowerCase();
    const seedKeys = ['1', '2', '3', '4', '5', '6'];
    if (seedKeys.includes(k)) {
      handlers.onPickSeed(Number(k) - 1);
      return;
    }
    switch (k) {
      case 'q': handlers.onTool('can'); break;
      case 'e': handlers.onTool('hoe'); break;
      case 'r': handlers.onTool('hand'); break;
      case 'b': handlers.onShop(); break;
      case 'j': handlers.onMarket(); break;
      case 't': handlers.onSleep(); break;
      case ' ': ev.preventDefault(); handlers.onSpeed(); break;
      case 'h': handlers.onHelp(); break;
      case 'm': handlers.onMute(); break;
      case 'escape': handlers.onClosePanels(); break;
      default: break;
    }
  });
}
