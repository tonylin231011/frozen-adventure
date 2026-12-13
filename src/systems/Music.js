/**
 * 程序化原创音乐合成器
 * 版权风险为零（全部由项目内的音符数据实时合成），离线可用、体积极小。
 * 每个关卡一套主题：调式、速度、配器、动机都不同。
 */

import SaveManager from './SaveManager.js';

const THEMES = {
  menu: {
    tempo: 82,
    root: 62, // D
    timbre: 'soft',
    chords: [
      { root: 0, minor: true },
      { root: 7, minor: true },
      { root: 3, minor: false },
      { root: 5, minor: false },
    ],
    motif: [0, 4, 7, 4, 2, 0, null, 7],
    padLevel: 0.055,
    melodyLevel: 0.11,
    bellLevel: 0.05,
  },
  town: {
    tempo: 108,
    root: 64, // E
    timbre: 'bright',
    chords: [
      { root: 0, minor: false },
      { root: 5, minor: false },
      { root: 7, minor: false },
      { root: 2, minor: true },
    ],
    motif: [0, 2, 4, 7, 4, 2, 5, 0],
    padLevel: 0.045,
    melodyLevel: 0.115,
    bellLevel: 0.055,
  },
  ice: {
    tempo: 86,
    root: 60, // C
    timbre: 'glass',
    chords: [
      { root: 0, minor: true },
      { root: -3, minor: true },
      { root: 5, minor: true },
      { root: 0, minor: true },
    ],
    motif: [0, 7, 4, 9, 7, 2, null, 0],
    padLevel: 0.06,
    melodyLevel: 0.10,
    bellLevel: 0.075,
  },
  forest: {
    tempo: 94,
    root: 62,
    timbre: 'wood',
    chords: [
      { root: 0, minor: true },
      { root: 5, minor: true },
      { root: 3, minor: false },
      { root: 7, minor: true },
    ],
    motif: [0, 3, 5, 7, 5, 3, 8, null],
    padLevel: 0.05,
    melodyLevel: 0.105,
    bellLevel: 0.06,
  },
  castle: {
    tempo: 76,
    root: 65, // F
    timbre: 'choir',
    chords: [
      { root: 0, minor: false },
      { root: 4, minor: false },
      { root: 7, minor: false },
      { root: 2, minor: true },
    ],
    motif: [0, 4, 7, 11, 7, 4, 2, 0],
    padLevel: 0.07,
    melodyLevel: 0.095,
    bellLevel: 0.05,
  },
  final: {
    tempo: 118,
    root: 59, // B
    timbre: 'epic',
    chords: [
      { root: 0, minor: true },
      { root: 7, minor: true },
      { root: 3, minor: false },
      { root: 0, minor: true },
    ],
    motif: [0, 7, 3, 10, 7, 3, 5, 0],
    padLevel: 0.06,
    melodyLevel: 0.115,
    bellLevel: 0.07,
  },
};

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

export class MusicManager {
  constructor(game) {
    this.game = game;
    this.ctx = null;
    this.master = null;
    this.theme = null;
    this.key = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.paused = false;
  }

  get volume() {
    const s = SaveManager.settings;
    return s.music ? s.musicVolume * 0.9 : 0;
  }

  _ensure() {
    if (!this.ctx) {
      const c = this.game.sound && this.game.sound.context;
      if (!c) return false;
      this.ctx = c;
      this.master = c.createGain();
      this.master.gain.value = 0;
      this.master.connect(c.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return true;
  }

  play(key) {
    if (!THEMES[key]) key = 'town';
    if (!this._ensure()) return;
    if (this.key === key && this.timer) {
      this._gainTo(this.volume, 0.3);
      return;
    }
    this.stop(true);
    this.key = key;
    this.theme = THEMES[key];
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.08;
    this.paused = false;
    this._gainTo(this.volume, 0.7);
    this.timer = setInterval(() => this._tick(), 120);
    this._tick();
  }

  _gainTo(v, sec) {
    if (!this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), t);
    this.master.gain.linearRampToValueAtTime(Math.max(0.0001, v), t + sec);
  }

  refresh() {
    if (this.master && this.timer) this._gainTo(this.volume, 0.3);
  }

  pause() {
    this.paused = true;
    if (this.master && this.ctx) this._gainTo(0.0001, 0.4);
  }

  resume() {
    if (!this.timer) return;
    this.paused = false;
    if (this.ctx) this.nextTime = Math.max(this.nextTime, this.ctx.currentTime + 0.05);
    this._gainTo(this.volume, 0.5);
  }

  stop(silent = false) {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.key = null;
    if (!silent && this.master && this.ctx) this._gainTo(0.0001, 0.4);
  }

  _tick() {
    if (!this.ctx || !this.theme || this.paused) return;
    const stepDur = 60 / this.theme.tempo / 4;
    const horizon = this.ctx.currentTime + 0.7;
    let guard = 0;
    while (this.nextTime < horizon && guard < 64) {
      this._scheduleStep(this.step, this.nextTime, stepDur);
      this.step += 1;
      this.nextTime += stepDur;
      guard += 1;
    }
  }

  _scheduleStep(step, t, stepDur) {
    const th = this.theme;
    const bar = Math.floor(step / 16) % 4;
    const inBar = step % 16;
    const chord = th.chords[bar];
    const chordRoot = th.root + chord.root + (this.step > 64 ? 0 : 0);
    const third = chord.minor ? 4 : 3;
    const base = th.root + chord.root;

    // ---- 和弦垫 ----
    if (inBar === 0) {
      const dur = stepDur * 16 * 0.95;
      this._note(base, t, dur, th.padLevel, 'triangle', 0.42);
      this._note(base + third + 7, t, dur, th.padLevel * 0.8, 'triangle', 0.45);
      this._note(base + 12, t, dur, th.padLevel * 0.55, 'sine', 0.4);
    }

    // ---- 低音 ----
    if (inBar === 0 || inBar === 8) {
      this._note(base - 12, t, stepDur * 6, th.padLevel * 1.5, 'sine', 0.35);
    }

    // ---- 主旋律（动机 × 2/小节）----
    const beatIndex = inBar % 8;
    if (beatIndex % 2 === 0) {
      const idx = beatIndex / 2;
      const n = th.motif[idx];
      if (n !== null && n !== undefined) {
        const oct = th.timbre === 'glass' ? 12 : 0;
        this._note(base + n + oct, t + 0.01, stepDur * 2.6, th.melodyLevel, 'sine', 0.6, 0.9);
      }
    }

    // ---- 铃铛 / 打击 ----
    if (inBar === 0) this._bell(base + 12 + 7, t, th.bellLevel);
    if (inBar === 8) this._bell(base + 12 + 5, t, th.bellLevel * 0.8);
    if (th.timbre === 'epic' && (inBar === 4 || inBar === 12)) this._tick_soft(t, 0.05);
  }

  _note(midi, t, dur, level, type = 'sine', attack = 0.5, vibrato = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.value = midiToFreq(midi);
    if (vibrato > 0) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 4.6;
      lg.gain.value = midiToFreq(midi) * 0.012 * vibrato;
      lfo.connect(lg).connect(osc.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.1);
    }
    const atk = Math.max(0.02, dur * (1 - attack) * 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + atk);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  _bell(midi, t, level) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = midiToFreq(midi + i * 7);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level / (i + 1), t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 0.4);
    }
  }

  _tick_soft(t, level) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * 0.1);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = level;
    src.connect(g).connect(this.master);
    src.start(t);
  }
}

let musicSingleton = null;
export function getMusic(game) {
  if (!musicSingleton && game) musicSingleton = new MusicManager(game);
  return musicSingleton;
}
