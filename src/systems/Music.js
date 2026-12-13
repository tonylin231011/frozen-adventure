/**
 * 程序化原创音乐合成器
 * 全部音符由项目内数据实时合成，无任何第三方音频素材、无版权风险、离线可用。
 *
 * 这一版重点改进“听感”：
 * - 整条链路加低通 + 卷积混响，去掉合成器那种“电味”和干涩感
 * - 和弦改为分层缓慢铺开（pad 两小节一次），旋律按时值呼吸，不每拍都响
 * - 音量默认压低（musicVolume 由 SaveManager 给一个温和的默认值）
 */

import SaveManager from './SaveManager.js';

const THEMES = {
  menu: {
    tempo: 70,
    root: 62, // D
    chords: [
      { root: 0, minor: true },
      { root: 7, minor: true },
      { root: 3, minor: true },
      { root: 5, minor: false },
    ],
    motif: [0, 4, 7, 4, 2, 0, 5, 7],
    padLevel: 0.015,
    motifLevel: 0.026,
    bellLevel: 0.011,
  },
  town: {
    tempo: 88,
    root: 64, // E
    chords: [
      { root: 0, minor: false },
      { root: 5, minor: false },
      { root: 7, minor: false },
      { root: 2, minor: true },
    ],
    motif: [0, 2, 4, 7, 4, 2, 5, 0],
    padLevel: 0.014,
    motifLevel: 0.028,
    bellLevel: 0.012,
  },
  ice: {
    tempo: 72,
    root: 60, // C
    chords: [
      { root: 0, minor: true },
      { root: -3, minor: true },
      { root: 5, minor: true },
      { root: 7, minor: true },
    ],
    motif: [0, 7, 4, 9, 7, 2, 4, 0],
    padLevel: 0.015,
    motifLevel: 0.026,
    bellLevel: 0.013,
  },
  forest: {
    tempo: 82,
    root: 62,
    chords: [
      { root: 0, minor: true },
      { root: 5, minor: true },
      { root: 3, minor: false },
      { root: 7, minor: true },
    ],
    motif: [0, 3, 5, 7, 5, 3, 4, 7],
    padLevel: 0.014,
    motifLevel: 0.026,
    bellLevel: 0.011,
  },
  castle: {
    tempo: 66,
    root: 65, // F
    chords: [
      { root: 0, minor: false },
      { root: 4, minor: false },
      { root: 7, minor: false },
      { root: 2, minor: true },
    ],
    motif: [0, 4, 7, 11, 7, 4, 9, 2],
    padLevel: 0.014,
    motifLevel: 0.024,
    bellLevel: 0.012,
  },
  final: {
    tempo: 100,
    root: 59, // B
    chords: [
      { root: 0, minor: true },
      { root: 7, minor: true },
      { root: 3, minor: true },
      { root: 5, minor: false },
    ],
    motif: [0, 7, 3, 10, 7, 3, 5, 0],
    padLevel: 0.015,
    motifLevel: 0.028,
    bellLevel: 0.012,
  },
};

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** 造一段柔和的空间混响脉冲（噪声衰减），避免引入外部音频文件 */
function makeImpulse(ctx, seconds = 0.7, decay = 2.4) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const t = i / len;
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, decay) * 0.6;
  }
  return buf;
}

export class MusicManager {
  constructor(game) {
    this.game = game;
    this.ctx = null;
    this.master = null;
    this.filter = null;
    this.wet = null;
    this.theme = null;
    this.key = null;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.paused = false;
  }

  get volume() {
    const s = SaveManager.settings;
    // 0.4：整体再压低一档，孩子在家里玩不至于吵到客厅
    return s.music ? s.musicVolume * 0.4 : 0;
  }

  _ensure() {
    if (!this.ctx) {
      const c = this.game.sound && this.game.sound.context;
      if (!c) return false;
      this.ctx = c;

      this.master = c.createGain();
      this.master.gain.value = 0;

      // 低通：削掉尖锐的高频，声音更“暖”
      this.filter = c.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.value = 1600;
      this.filter.Q.value = 0.4;

      // 混响：干声 + 湿声并联
      const conv = c.createConvolver();
      conv.buffer = makeImpulse(c);
      this.wet = c.createGain();
      this.wet.gain.value = 0.42;

      this.master.connect(this.filter);
      this.filter.connect(c.destination);
      this.filter.connect(conv);
      conv.connect(this.wet);
      this.wet.connect(c.destination);
    }
    if (this.ctx.state === 'suspended' && navigator.userActivation?.hasBeenActive)
      this.ctx.resume().catch(() => {});
    return true;
  }

  play(key) {
    if (!THEMES[key]) key = 'town';
    if (!this._ensure()) return;
    if (this.key === key && this.timer) {
      this._gainTo(this.volume, 0.4);
      return;
    }
    this.stop(true);
    this.key = key;
    this.theme = THEMES[key];
    this.step = 0;
    this.nextTime = this.ctx.currentTime + 0.1;
    this.paused = false;
    this._gainTo(this.volume, 1.2);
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
    if (this.master && this.timer) this._gainTo(this.volume, 0.35);
  }

  pause() {
    this.paused = true;
    if (this.master && this.ctx) this._gainTo(0.0001, 0.5);
  }

  resume() {
    if (!this.timer) return;
    this.paused = false;
    if (this.ctx) this.nextTime = Math.max(this.nextTime, this.ctx.currentTime + 0.05);
    this._gainTo(this.volume, 0.6);
  }

  stop(silent = false) {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.key = null;
    if (!silent && this.master && this.ctx) this._gainTo(0.0001, 0.4);
  }

  _tick() {
    if (!this.ctx || !this.theme || this.paused || this.ctx.state === 'suspended') return;
    const stepDur = 60 / this.theme.tempo / 4;
    const horizon = this.ctx.currentTime + 0.8;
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
    const phrase = Math.floor(step / 64) % 2;
    const inBar = step % 16;
    const chord = th.chords[bar];
    const third = chord.minor ? 4 : 3;
    const base = th.root + chord.root;

    // ---- 和弦垫：每 4 拍换一次，缓起缓落（只铺底色，不做主角） ----
    if (inBar === 0) {
      const dur = stepDur * 18;
      this._note(base, t, dur, th.padLevel, 0.25, 0.25);
      this._note(base + third + 7, t + 0.05, dur, th.padLevel * 0.6, 0.28, 0.3);
    }

    // ---- 低音：两小节一次，稳定的地板 ----
    if (inBar === 0) {
      this._note(base - 12, t, stepDur * 14, th.padLevel * 0.9, 0.2, 0.4);
    }

    // ---- 音乐盒小句：每两小节只在开头轻轻弹 4 个音，其余时间留白 ----
    if (inBar === 0 && bar % 2 === 0) {
      const seed = phrase ? 4 : 0;
      for (let i = 0; i < 4; i++) {
        const n = th.motif[seed + i];
        if (n === null || n === undefined) continue;
        const tt = t + i * stepDur * 2.2;
        this._box(base + n + 12, tt, th.motifLevel);
      }
    }

    // ---- 铃铛：乐句头一声 ----
    if (step % 64 === 0) this._bell(base + 19, t, th.bellLevel);
  }

  /**
   * 单个音：正弦为主 + 三角为辅，起音柔和，尾部自然衰减
   * level 是相对音量，attack 越大越“缓”
   */
  _note(midi, t, dur, level, attack = 0.1, vibrato = 0) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const f = midiToFreq(midi);

    const mix = ctx.createGain();
    mix.gain.value = 1;

    const o1 = ctx.createOscillator();
    o1.type = 'sine';
    o1.frequency.value = f;
    const g1 = ctx.createGain();
    g1.gain.value = 1;
    o1.connect(g1).connect(mix);

    const o2 = ctx.createOscillator();
    o2.type = 'triangle';
    o2.frequency.value = f;
    const g2 = ctx.createGain();
    g2.gain.value = 0.28;
    o2.connect(g2).connect(mix);

    if (vibrato > 0) {
      const lfo = ctx.createOscillator();
      const lg = ctx.createGain();
      lfo.frequency.value = 3.8;
      lg.gain.value = f * 0.008 * vibrato;
      lfo.connect(lg).connect(o1.frequency);
      lfo.connect(lg).connect(o2.frequency);
      lfo.start(t);
      lfo.stop(t + dur + 0.2);
    }

    const g = ctx.createGain();
    const atk = Math.max(0.03, dur * attack);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + atk);
    g.gain.setValueAtTime(level, t + dur * 0.55);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    mix.connect(g).connect(this.master);
    o1.start(t);
    o2.start(t);
    o1.stop(t + dur + 0.1);
    o2.stop(t + dur + 0.1);
  }

  /** 音乐盒/八音盒质地的短音：快速起音 + 长尾衰减，非常轻 */
  _box(midi, t, level) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(level, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.9);
  }

  _bell(midi, t, level) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = midiToFreq(midi + i * 5);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level / (i + 1), t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
      osc.connect(g).connect(this.master);
      osc.start(t);
      osc.stop(t + 1);
    }
  }
}

let musicSingleton = null;
export function getMusic(game) {
  if (!musicSingleton && game) musicSingleton = new MusicManager(game);
  return musicSingleton;
}
