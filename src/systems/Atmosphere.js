import { snow, label, gold } from '../ui/Aurora.js';
import save from './SaveManager.js';
import { getSfx } from './Audio.js';

function surface(s, key, w, h, paint) {
  if (s.textures.exists(key)) return;
  const tex = s.textures.createCanvas(key, w, h);
  paint(tex.context);
  tex.refresh();
}
export function stage(s) {
  surface(s, 'warm', 128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    glow.addColorStop(0, 'rgba(255,181,69,0.658824)');
    glow.addColorStop(0.4, 'rgba(255,144,0,0.411765)');
    glow.addColorStop(1, 'rgba(255,114,0,0)');
    c.fillStyle = glow;
    c.fillRect(0, 0, 128, 128);
  });
  const id = s.levelId,
    far = s.level.bg.far,
    mid = 'bg' + id + '-midband';
  s.cameras.main.setBackgroundColor('#344a81');
  s.landscape = s.add.image(0, 0, far).setOrigin(0).setDisplaySize(1494, 790).setDepth(10).setScrollFactor(0);
  s.midground = s.add
    .tileSprite(0, 720, 1280, Math.round(s.textures.get(mid).getSourceImage().height * 0.51), mid)
    .setOrigin(0, 1)
    .setDepth(18)
    .setScrollFactor(0)
    .setTileScale(0.51);
  const hues = [0x101d56, 0x101355, 0x072c46, 0x2b1859, 0x1d104f];
  s.add
    .rectangle(640, 360, 1280, 720, hues[id - 1], id === 5 ? 0.54 : 0.41)
    .setScrollFactor(0)
    .setDepth(21);
  surface(s, 'haze', 640, 360, (c) => {
    const g = c.createRadialGradient(320, 176, 105, 320, 176, 363);
    g.addColorStop(0, 'rgba(3,19,46,0)');
    g.addColorStop(0.7, 'rgba(4,22,56,0.219608)');
    g.addColorStop(1, 'rgba(0,9,37,0.733333)');
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 360);
    const v = c.createLinearGradient(0, 0, 0, 360);
    v.addColorStop(0, 'rgba(2,17,46,0.666667)');
    v.addColorStop(0.36, 'rgba(8,21,64,0)');
    v.addColorStop(0.83, 'rgba(14,21,58,0)');
    v.addColorStop(1, 'rgba(1,20,48,0.6)');
    c.fillStyle = v;
    c.fillRect(0, 0, 640, 360);
  });
  surface(s, 'northern', 1536, 432, (c) => {
    for (let x = 0; x < 1536; x++) {
      const h = 204 + Math.sin(x * 0.007) * 65 + Math.sin(x * 0.014) * 24 + Math.sin(x * 0.035) * 6;
      const g = c.createLinearGradient(x, h - 235, x, h + 35);
      const hue = 178 + Math.sin(x * 0.009) * 28;
      g.addColorStop(0, 'rgba(111,95,255,0)');
      g.addColorStop(0.48, 'rgba(121,124,255,.36)');
      g.addColorStop(0.84, 'hsla(' + hue + ',98%,65%,.9)');
      g.addColorStop(1, 'rgba(69,250,255,0)');
      c.globalAlpha = 0.47 + Math.random() * 0.18 + 0.18 * Math.sin(x * 0.38) + 0.1 * Math.sin(x * 0.09);
      c.fillStyle = g;
      c.fillRect(x, 0, 1, 432);
    }
  });
  s.curtain = s.add.image(0, 0, 'northern').setOrigin(0).setDepth(23).setBlendMode('ADD').setScrollFactor(0);
  s.tweens.add({
    targets: s.curtain,
    x: -255,
    y: -38,
    yoyo: true,
    repeat: -1,
    duration: 11300,
    ease: 'Sine.easeInOut',
  });
  s.add.image(640, 360, 'haze').setScale(2).setDepth(113).setScrollFactor(0);
  snow(s, id === 5 ? -175 : -38, id === 5 ? 42 : 80).setDepth(108);
  s.add
    .particles(0, 0, 'spark-gold', {
      x: { min: 0, max: 1300 },
      y: 718,
      speedY: { min: -120, max: -45 },
      speedX: { min: -52, max: 26 },
      lifespan: 6100,
      alpha: { start: 0.88, end: 0 },
      scale: { min: 0.05, max: 0.22 },
      frequency: 172,
      blendMode: 'ADD',
    })
    .setScrollFactor(0)
    .setDepth(109)
    .fastForward(5200);
  s.shadow = s.add.ellipse(0, 0, 81, 13, 0x102859, 0.36).setDepth(86);
  s.aura = s.add.image(0, 0, 'glow').setDepth(88).setDisplaySize(275, 275).setBlendMode('ADD');
  s.streak = s.add
    .particles(0, 0, 'spark-ice', {
      speed: { min: 45, max: 176 },
      angle: { min: 160, max: 200 },
      lifespan: 420,
      scale: { start: 0.36, end: 0 },
      blendMode: 'ADD',
      emitting: false,
    })
    .setDepth(89);
  s.ring = s.add.graphics().setDepth(89);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    s.ring
      .lineStyle(2, 0xffefbc, 0.97)
      .beginPath()
      .arc(0, 0, 91, a, a + 0.41)
      .strokePath();
    const polar = (r, b) => ({ x: r * Math.cos(b), y: r * Math.sin(b) });
    s.ring
      .fillStyle(0xafffff, 0.96)
      .fillPoints([polar(94, a), polar(101, a + 0.045), polar(111, a), polar(101, a - 0.045)], true);
  }
  s.ring.lineStyle(1.4, 0xeaffff).strokeCircle(0, 0, 84);
  s.tweens.add({ targets: s.ring, angle: 360, duration: 4700, repeat: -1 });
}
export function track(s, dt) {
  const p = s.player,
    c = s.cameras.main,
    ratio = c.scrollX / (s.level.width - 1280);
  s.landscape.x = -213 * ratio;
  s.midground.tilePositionX = c.scrollX * 0.55;
  const active = s.surge > 0;
  s.curtain.alpha = active ? 0.97 : [0.22, 0.43, 0.18, 0.21, 0.34][s.levelId - 1];
  s.shadow.setPosition(p.x, p.feetY).setVisible(p.onGround);
  s.aura.setPosition(p.x, p.feetY - 67).setAlpha(active ? 0.48 : 0.11);
  s.ring.setPosition(p.x, p.feetY - 71).setVisible(active);
  if (s.dashing > 0 || active || (Math.abs(p.vx) > 240 && p.onGround))
    s.streak.emitParticleAt(p.x, p.feetY - (s.dashing > 0 ? 60 : 6), s.dashing > 0 ? 6 : 1);
  if (s.dashing > 0) {
    s.ghost = (s.ghost || 0) - dt;
    if (s.ghost <= 0) {
      s.ghost = 28;
      const v = p.visual;
      const trail = s.add
        .image(v.x, v.y, v.texture.key)
        .setOrigin(0.5, 1)
        .setScale(v.scaleX)
        .setFlipX(v.flipX)
        .setTint(0x93faff)
        .setDepth(87)
        .setAlpha(0.64);
      s.tweens.add({ targets: trail, alpha: 0, duration: 235, onComplete: () => trail.destroy() });
    }
  }
}
export function ripple(s, x, y, rad = 156, col = 0x99fbff) {
  const ring = s.add.circle(x, y, rad).setStrokeStyle(4, col).setDepth(102).setScale(0.12);
  s.tweens.add({
    targets: ring,
    scale: 1,
    alpha: 0,
    duration: 490,
    ease: 'Cubic.easeOut',
    onComplete: () => ring.destroy(),
  });
}
export function frost(s, x, y, dir) {
  for (let i = 0; i < 10; i++) {
    const h = 42 + Math.sin(i * 0.37) * 68 + Math.random() * 42,
      w = 7 + Math.random() * 11;
    const shard = s.add.graphics({ x: x + dir * (i * 32 + 8), y: y + Math.cos(i) * 15 }).setDepth(84);
    const tip = { x: 0, y: -h },
      root = { x: 0, y: 14 },
      mid = { x: -w * 0.17, y: -h * 0.6 };
    const left = { x: -w, y: -h * 0.65 },
      right = { x: w, y: -h * 0.71 };
    const face = (col, a, b, c) => shard.fillStyle(col, 0.89).fillPoints([a, b, c], true);
    face(0xb9faff, root, left, mid);
    face(0x449ce6, root, mid, right);
    face(0xffffff, tip, mid, left);
    face(0x7ceaff, tip, right, mid);
    shard.lineStyle(1, 0xedffff, 0.9).strokePoints([tip, right, root, left], true);
    shard.lineStyle(1.4, 0xffffff).lineBetween(0, -h - 17, 0, -h + 11);
    shard.lineBetween(-7, -h, 7, -h);
    shard.angle = dir * (23 + i * 3);
    shard.setScale(0.01);
    s.tweens.add({
      targets: shard,
      scale: 1,
      duration: 144,
      delay: i * 17,
      ease: 'Back.easeOut',
      onComplete: () => {
        s.tweens.add({
          targets: shard,
          alpha: 0,
          y: y - 66,
          duration: 310,
          onComplete: () => shard.destroy(),
        });
      },
    });
  }
}
export function reward(s, n, pts) {
  if (s.completed || s.player.dead) return;
  s.chain += n;
  s.chainTime = save.settings.assist ? 3100 : 2020;
  s.maxChain = Math.max(s.chain, s.maxChain);
  const add = pts * Math.min(5, 1 + Math.floor(s.chain / 4));
  s.score += add;
  const p = s.player;
  if (!s.surge && s.chain >= 8 && s.chain % 8 === 0) {
    s.surge = 5000;
    s.dashCd = 0;
    ripple(s, p.x, p.y, 480, 0xffde83);
    for (let i = 0; i < 28; i++) {
      const a = (Math.PI * i) / 14;
      const star = s.add.image(p.x, p.y, 'spark-gold').setDepth(103).setScale(0.7).setBlendMode('ADD');
      const distance = 140 + Math.random() * 235;
      s.tweens.add({
        targets: star,
        x: p.x + Math.cos(a) * distance,
        y: p.y + Math.sin(a) * distance,
        angle: 120,
        alpha: 0,
        duration: 830,
        ease: 'Cubic.easeOut',
        onComplete: () => star.destroy(),
      });
    }
    s.hud.showHint('极光爆发   ·   护盾与吸附生效，冲刺加速', 1900);
    getSfx(s.game).play('surge');
    s.impact(160, 0.005);
  }
  const t = label(s, p.x + 24, Math.max(130, p.feetY - 162), '+' + add, 19, gold)
    .setDepth(112)
    .setStroke('#103660', 3);
  s.tweens.add({
    targets: t,
    y: t.y - 56,
    x: t.x + 40,
    alpha: 0,
    duration: 650,
    onComplete: () => t.destroy(),
  });
}
export function slab(s, x, y, w, h, style, alpha) {
  const key = 'glacier-' + style + '-' + w + '-' + h;
  const ground = h > 60;
  surface(s, key, w, h + 20, (c) => {
    const band = s.textures.get(style + '-band').getSourceImage();
    const lip = s.textures.get('snow-lip').getSourceImage();
    const g = c.createLinearGradient(0, 7, 0, h + 16);
    g.addColorStop(0, '#a3f7ff');
    g.addColorStop(0.45, style === 'wood' ? '#89514b' : '#2974a5');
    g.addColorStop(1, '#0b1c47');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 13);
    c.lineTo(w, 13);
    c.lineTo(w, h * 0.67 + 13);
    for (let i = w; i > 0; i -= 19) c.lineTo(i, h * 0.77 + 11 + Math.random() * (ground ? 18 : 12));
    c.lineTo(0, h * 0.65 + 13);
    c.closePath();
    c.fill();
    c.clip();
    const step = band.width * 0.48;
    for (let i = 0; i < w; i += step) c.drawImage(band, i, ground ? -28 : -16, step, ground ? 131 : 69);
    c.globalAlpha = 0.65;
    c.fillRect(0, 14, w, h + 6);
    for (let i = 0; i < w; i += 18) {
      c.fillStyle = 'rgba(186,252,255,' + Math.random() * 0.42 + ')';
      c.beginPath();
      c.moveTo(i, 16);
      c.lineTo(i + Math.random() * 50, h + 18);
      c.lineTo(i + 30, 16);
      c.fill();
    }
    c.globalAlpha = 1;
    for (let i = 0; i < w; i += 236) c.drawImage(lip, i, 5, 236, ground ? 35 : 27);
    c.fillStyle = '#e5fcff';
    c.fillRect(0, 13, w, 4);
  });
  return s.add
    .image(x, y - 14, key)
    .setOrigin(0)
    .setAlpha(alpha)
    .setDepth(40);
}
