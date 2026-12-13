import SaveManager from './SaveManager.js';

/**
 * 程序化音效引擎（WebAudio 合成）
 * 优点：零素材依赖、体积小、延迟低；卡通音色统一。
 */
export class SfxEngine {
  constructor(game) {
    this.game = game;
    this.ctx = null;
    this.master = null;
    this._noiseBuf = null;
    this.enabled = true;
    this._lastAt = {};
    try {
      this.ctx = game.sound && game.sound.context ? game.sound.context : null;
      if (this.ctx) {
        this.master = this.ctx.createGain();
        this.master.gain.value = 1;
        this.master.connect(this.ctx.destination);
      }
    } catch (e) {
      console.warn('[sfx] 初始化失败', e);
    }
  }

  get volume() {
    const s = SaveManager.settings;
    return s.sfx ? s.sfxVolume : 0;
  }

  _noise(dur = 0.2, filterFreq = 900, gain = 0.25, type = 'lowpass', delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    if (!this._noiseBuf) {
      const len = Math.floor(ctx.sampleRate * 1.2);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this._noiseBuf = buf;
    }
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this._noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = filterFreq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  _tone(freq = 440, freq2 = null, dur = 0.16, type = 'sine', gain = 0.22, delay = 0) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freq2) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq2), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  play(name, throttleMs = 60) {
    if (!this.ctx || !this.enabled) return;
    const vol = this.volume;
    if (vol <= 0) return;
    const now = performance.now();
    if (this._lastAt[name] && now - this._lastAt[name] < throttleMs) return;
    this._lastAt[name] = now;
    this.master.gain.value = Math.max(0.05, vol);

    switch (name) {
      case 'dash':
        this._noise(0.34, 1650, 0.18, 'bandpass');
        this._tone(410, 75, 0.31, 'sine', 0.23);
        break;
      case 'surge':
        this._noise(1, 1100, 0.2, 'lowpass');
        this._tone(145, 44, 1.6, 'sine', 0.36);
        [294, 440, 587, 740, 880, 1175].forEach((f, i) =>
          this._tone(f, f * 1.002, 1.28, 'sine', 0.13, i * 0.066),
        );
        break;
      case 'jump':
        this._tone(330, 620, 0.14, 'sine', 0.18);
        this._noise(0.06, 1400, 0.06, 'highpass');
        break;
      case 'land':
        this._noise(0.14, 480, 0.16, 'lowpass');
        this._tone(150, 90, 0.12, 'sine', 0.12);
        break;
      case 'step':
        this._noise(0.05, 520, 0.07, 'lowpass');
        break;
      case 'collect':
        this._tone(880, 1180, 0.1, 'triangle', 0.2);
        this._tone(1320, 1560, 0.12, 'triangle', 0.14, 0.06);
        break;
      case 'crystal':
        this._tone(1046, 1400, 0.12, 'triangle', 0.2);
        this._tone(1400, 1760, 0.14, 'sine', 0.16, 0.07);
        this._tone(1970, 2200, 0.16, 'sine', 0.12, 0.15);
        break;
      case 'magic':
        this._noise(0.34, 2400, 0.12, 'highpass');
        this._tone(720, 1500, 0.3, 'sine', 0.14);
        this._tone(1500, 2400, 0.24, 'triangle', 0.09, 0.1);
        break;
      case 'freeze':
        this._noise(0.3, 3000, 0.16, 'highpass');
        this._tone(2000, 800, 0.22, 'triangle', 0.1);
        this._tone(1400, 500, 0.3, 'sine', 0.08, 0.08);
        break;
      case 'ice-platform':
        this._tone(520, 880, 0.2, 'triangle', 0.13);
        this._noise(0.16, 1800, 0.08, 'highpass');
        break;
      case 'shatter':
        this._noise(0.4, 3600, 0.2, 'highpass');
        this._tone(1600, 400, 0.3, 'triangle', 0.1);
        break;
      case 'stomp':
        this._tone(220, 120, 0.12, 'square', 0.1);
        this._noise(0.12, 700, 0.12);
        break;
      case 'hurt':
        this._tone(420, 160, 0.26, 'sawtooth', 0.14);
        this._noise(0.2, 600, 0.08);
        break;
      case 'checkpoint':
        this._tone(660, 880, 0.16, 'triangle', 0.2);
        this._tone(880, 1180, 0.2, 'triangle', 0.18, 0.14);
        break;
      case 'gate':
        this._tone(300, 500, 0.3, 'sine', 0.12);
        this._tone(500, 900, 0.4, 'triangle', 0.1, 0.2);
        break;
      case 'ui':
        this._tone(620, 760, 0.08, 'sine', 0.13);
        break;
      case 'select':
        this._tone(760, 980, 0.1, 'triangle', 0.16);
        break;
      case 'reward':
        this._tone(880, 880, 0.14, 'triangle', 0.16);
        this._tone(1100, 1100, 0.14, 'triangle', 0.14, 0.1);
        this._tone(1320, 1320, 0.16, 'triangle', 0.14, 0.2);
        this._tone(1760, 1760, 0.24, 'sine', 0.12, 0.3);
        break;
      case 'levelclear':
        [0, 0.12, 0.24, 0.4].forEach((d, i) => {
          const f = [784, 988, 1175, 1568][i];
          this._tone(f, f * 1.02, 0.3, 'triangle', 0.16, d);
        });
        break;
      case 'boss-hit':
        this._noise(0.3, 900, 0.22, 'lowpass');
        this._tone(180, 90, 0.3, 'sawtooth', 0.12);
        break;
      case 'boss-die':
        this._noise(0.8, 700, 0.24, 'lowpass');
        [0, 0.2, 0.4].forEach((d, i) => this._tone([300, 220, 140][i], 60, 0.5, 'sawtooth', 0.12, d));
        break;
      case 'wind':
        this._noise(0.5, 400, 0.05, 'bandpass');
        break;
      default:
        break;
    }
  }
}

let sfxSingleton = null;

export function getSfx(game) {
  if (!sfxSingleton && game) sfxSingleton = new SfxEngine(game);
  return sfxSingleton;
}

export { getMusic } from './Music.js';
