// keys.js — mouse + keyboard. Semua aksi juga tersedia lewat tombol (mouse-only).

import { clickPlot, refillCan } from './gear.js';
import { plotAt } from './paint.js';
import { CROPS } from './plants.js';
import { sfx, setMuted, isMuted } from './sound.js';

/** Pasang semua listener pada elemen-elemen yang disediakan boot.js. */
export function bindInput(G, els) {
  const canvas = els.canvas;
  const say = (msg) => {
    G.notice = msg;
    if (els.notice) els.notice.textContent = msg;
  };

  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    const i = plotAt(x, y);
    G.focusPlot = i;
    canvas.style.cursor = i >= 0 ? 'pointer' : 'default';
  });

  canvas.addEventListener('click', (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    // Sumur: isi gembor (strip bawah kebun).
    if (x >= 44 && x <= 124 && y >= 482 && y <= 552) {
      say(refillCan(G));
      sfx.water();
      return;
    }
    const i = plotAt(x, y);
    if (i < 0) return;
    G.focusPlot = i;
    const msg = clickPlot(G, i);
    say(msg);
    if (msg.includes('Memanen') || msg.includes('dipanen')) sfx.harvest();
    else if (msg.includes('Menyiram') || msg.includes('terselamatkan')) {
      sfx.water();
      // Tetesan air di atas petak yang baru disiram.
      const col = i % 4;
      const row = Math.floor(i / 4);
      const bx = 70 + col * 192 + 90;
      const by = 100 + row * 130 + 30;
      G.fx.drops = Array.from({ length: 8 }, (_, k) => ({
        x: bx - 24 + k * 7,
        y: by - 10,
        born: performance.now(),
      }));
      setTimeout(() => {
        G.fx.drops = [];
      }, 900);
    } else if (msg.includes('Menanam')) sfx.plant();
    else if (msg.includes('diusir')) sfx.scare();
    G.refreshHud();
  });

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if (k >= '1' && k <= '6') {
      const crop = CROPS[Number(k) - 1];
      if (crop) {
        G.tool = `seed:${crop.id}`;
        G.selectedSeed = crop.id;
        say(`Memegang benih ${crop.name} — klik petak kosong.`);
      }
    } else if (k === 'q') {
      G.tool = 'can';
      say('Memegang gembor — klik petak untuk menyiram.');
    } else if (k === 'e') {
      G.tool = 'hoe';
      say('Memegang cangkul — klik gulma untuk mencabut.');
    } else if (k === 'c') {
      G.tool = 'compost';
      say('Memegang kompos — klik petak yang tanahnya lelah.');
    } else if (k === 'b') {
      G.showShop = true;
      G.showMarket = false;
    } else if (k === 'j') {
      G.showMarket = true;
      G.showShop = false;
    } else if (k === 't') {
      G.sleep();
    } else if (k === ' ') {
      e.preventDefault();
      G.speed = G.speed === 1 ? 2 : 1;
      say(G.speed === 2 ? 'Waktu dipercepat ×2.' : 'Waktu normal.');
    } else if (k === 'h') {
      G.showHelp = !G.showHelp;
    } else if (k === 'm') {
      setMuted(!isMuted());
      say(isMuted() ? 'Suara dimatikan.' : 'Suara dinyalakan.');
    } else if (k === 'escape') {
      G.showShop = false;
      G.showMarket = false;
      G.showHelp = false;
    }
    G.refreshHud();
  });
}
