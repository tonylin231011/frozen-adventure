p = 'src/systems/Music.js'
s = open(p, encoding='utf-8').read()

s = s.replace("melodyLevel: 0.058,", "motifLevel: 0.026,")
s = s.replace("melodyLevel: 0.060,", "motifLevel: 0.028,")
s = s.replace("melodyLevel: 0.056,", "motifLevel: 0.026,")
s = s.replace("melodyLevel: 0.052,", "motifLevel: 0.024,")
s = s.replace("padLevel: 0.030,", "padLevel: 0.015,")
s = s.replace("padLevel: 0.026,", "padLevel: 0.014,")
s = s.replace("padLevel: 0.032,", "padLevel: 0.015,")
s = s.replace("padLevel: 0.028,", "padLevel: 0.014,")
s = s.replace("padLevel: 0.034,", "padLevel: 0.014,")
s = s.replace("bellLevel: 0.020,", "bellLevel: 0.011,")
s = s.replace("bellLevel: 0.022,", "bellLevel: 0.012,")
s = s.replace("bellLevel: 0.026,", "bellLevel: 0.013,")
s = s.replace("bellLevel: 0.024,", "bellLevel: 0.012,")

box = """  /** 音乐盒/八音盒质地的短音：快速起音 + 长尾衰减，非常轻 */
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

  _bell(midi, t, level) {"""
s = s.replace("  _bell(midi, t, level) {", box, 1)

open(p, 'w', encoding='utf-8').write(s)
print('ok', s.count('motifLevel'), s.count('melodyLevel'))
