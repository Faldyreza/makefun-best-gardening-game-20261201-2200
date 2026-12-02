// audio.js — suara + musik prosedural KEBUN EMBUN (WebAudio, tanpa aset).
// Bunyi: tetes air, tanam, petik, koin, burung. Musik: pad ambien ringan.
export class GardenAudio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicOn = false;
    this.musicTimer = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.35;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  setMuted(m) {
    this.muted = m;
    if (this.master) this.master.gain.value = m ? 0 : 0.35;
  }

  tone(freq, dur, type = 'sine', vol = 0.5, when = 0, slideTo = null) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(this.master);
    o.start(t0);
    o.stop(t0 + dur + 0.05);
  }

  noise(dur, vol = 0.3, when = 0, lowpass = 1200) {
    if (!this.ensure()) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = lowpass;
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(f).connect(g).connect(this.master);
    src.start(t0);
  }

  play(name) {
    if (this.muted) return;
    switch (name) {
      case 'water': // tetesan berurutan turun
        this.tone(880, 0.09, 'sine', 0.35, 0, 520);
        this.tone(990, 0.08, 'sine', 0.25, 0.07, 620);
        this.noise(0.12, 0.12, 0, 2400);
        break;
      case 'plant':
        this.tone(300, 0.08, 'triangle', 0.4, 0, 180);
        this.noise(0.08, 0.2, 0, 900);
        break;
      case 'dig':
        this.noise(0.12, 0.35, 0, 700);
        this.tone(140, 0.1, 'triangle', 0.3);
        break;
      case 'pluck':
        this.tone(660, 0.07, 'triangle', 0.4);
        this.tone(880, 0.1, 'triangle', 0.4, 0.06);
        break;
      case 'coin':
        this.tone(1320, 0.09, 'sine', 0.35);
        this.tone(1760, 0.16, 'sine', 0.3, 0.08);
        break;
      case 'refill':
        this.tone(500, 0.12, 'sine', 0.3, 0, 900);
        this.tone(700, 0.12, 'sine', 0.3, 0.1, 1100);
        break;
      case 'compost':
        this.noise(0.15, 0.25, 0, 600);
        break;
      case 'bird':
        this.tone(2400, 0.08, 'sine', 0.12, 0, 3200);
        this.tone(2800, 0.07, 'sine', 0.1, 0.12, 3400);
        break;
      case 'sleep':
        this.tone(523, 0.25, 'sine', 0.25);
        this.tone(392, 0.3, 'sine', 0.25, 0.2);
        this.tone(330, 0.4, 'sine', 0.25, 0.4);
        break;
      case 'festival':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.3, 'triangle', 0.3, i * 0.12));
        break;
      case 'click':
        this.tone(700, 0.05, 'square', 0.15);
        break;
      default:
        break;
    }
  }

  // Musik ambien: pad dua nada bergantian pelan, tanpa loop file.
  startMusic() {
    if (this.musicOn || !this.ensure()) return;
    this.musicOn = true;
    const chords = [[261.6, 329.6, 392], [293.7, 370, 440], [246.9, 311.1, 370], [220, 277.2, 329.6]];
    let i = 0;
    const step = () => {
      if (!this.musicOn) return;
      const chord = chords[i % chords.length];
      i++;
      for (const f of chord) {
        const t0 = this.ctx.currentTime;
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.045, t0 + 1.2);
        g.gain.linearRampToValueAtTime(0.0001, t0 + 4.4);
        o.connect(g).connect(this.master);
        o.start(t0);
        o.stop(t0 + 4.5);
      }
      this.musicTimer = setTimeout(step, 3600);
    };
    step();
  }

  stopMusic() {
    this.musicOn = false;
    if (this.musicTimer) clearTimeout(this.musicTimer);
  }
}
