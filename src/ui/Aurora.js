import { getMusic, getSfx } from '../systems/Audio.js';
import save from '../systems/SaveManager.js';

export const gold = '#ffe2a2',
  ice = '#a5faff',
  white = '#f1fcff';
export const serif = 'Georgia, "STSong", "Songti SC", "SimSun", serif';
export const sans = '"Microsoft YaHei", "PingFang SC", sans-serif';
export const names = ['冬日小镇', '北山冰川', '秘语森林', '水晶宫殿', '风暴之眼'];
export const missions = [
  '沿雪花的轨迹，穿过冬日小镇',
  '借冰面滑行，跃过移动的浮冰',
  '唤醒三座祭坛，升起林间木桥',
  '点亮两座祭坛，攀上冰封王座',
  '穿越逆风，击破风暴之心',
];
export const par = [22, 25, 34, 35, 42];
export const fmt = (ms) => (ms / 1000).toFixed(1) + ' 秒';
export function label(s, x, y, str, size = 22, color = white, font = sans, origin = 0.5) {
  return s.add
    .text(x, y, str, {
      fontFamily: font,
      fontSize: size + 'px',
      color,
      padding: { x: 4, y: 5 },
      shadow: { offsetY: 2, color: '#041631', blur: 6, fill: true },
    })
    .setOrigin(origin, 0.5);
}
export function gem(g, x, y, r, col = 0xffdea3, fill = false) {
  const pts = [
    { x, y: y - r },
    { x: x + r * 0.74, y },
    { x, y: y + r },
    { x: x - r * 0.74, y },
  ];
  if (fill) g.fillStyle(col).fillPoints(pts, true);
  else g.lineStyle(1.4, col).strokePoints(pts, true);
}
export function rule(s, x, y, w) {
  const g = s.add.graphics().lineStyle(1, 0xffe2a5, 0.68);
  for (const d of [-1, 1]) g.lineBetween(x + 14 * d, y, x + (w / 2) * d, y);
  gem(g, x, y, 10);
  gem(g, x, y, 4, 0xffffff, true);
  return g;
}
export function frame(s, x, y, w, h, alpha = 0.91, bright = false) {
  const g = s.add.graphics({ x, y }),
    a = w / 2,
    b = h / 2,
    c = Math.min(15, b * 0.38);
  function ring(n) {
    const X = a - n,
      Y = b - n;
    return [
      [-X + c, -Y],
      [X - c, -Y],
      [X, -Y + c],
      [X, Y - c],
      [X - c, Y],
      [-X + c, Y],
      [-X, Y - c],
      [-X, -Y + c],
    ].map(([x, y]) => ({ x, y }));
  }
  g.fillStyle(bright ? 0xc0f6ff : 0x051a32, alpha).fillPoints(ring(0), true);
  g.lineStyle(1.4, bright ? 0xffedc1 : 0x97d5ec, bright ? 1 : 0.65).strokePoints(ring(0), true);
  if (bright || h > 100) g.lineStyle(1, bright ? 0x266485 : 0x8ecaef, 0.54).strokePoints(ring(5), true);
  return g;
}
export function click(s, x, y, w, h, fn) {
  return s.add
    .zone(x, y, w, h)
    .setInteractive({ useHandCursor: true })
    .on('pointerdown', () => {
      getSfx(s.game).play('select');
      fn();
    });
}
export function button(s, x, y, w, str, fn, bright = false, h = 58, sz = 23) {
  const g = frame(s, 0, 0, w, h, 0.94, bright);
  if (bright) for (const d of [-1, 1]) gem(g, d * (w / 2 - 29), 0, 6, 0x236887, true);
  const t = label(s, 0, 0, str, sz, bright ? '#062441' : white);
  if (bright) t.setShadow().setFontStyle('bold');
  const group = s.add.container(x, y, [g, t]);
  const zone = click(s, x, y, w, h, fn);
  zone.on('pointerover', () => group.setScale(1.045)).on('pointerout', () => group.setScale(1));
  return { zone, group, t };
}
export function snow(s, wind = -26, n = 115) {
  const p = s.add
    .particles(0, 0, 'spark', {
      x: { min: -80, max: 1620 },
      y: -24,
      speedX: { min: wind - 22, max: wind + 20 },
      speedY: { min: 58, max: 154 },
      lifespan: 12500,
      scale: { min: 0.04, max: 0.22 },
      alpha: { start: 0.92, end: 0.16 },
      frequency: n,
      blendMode: 'ADD',
    })
    .setScrollFactor(0);
  p.fastForward(8500);
  return p;
}
export function backdrop(s, dark = 0.55, key = 'aurora') {
  const pic = s.add.image(640, 360, key);
  const scale = Math.max(1280 / pic.width, 720 / pic.height);
  pic.setScale(scale);
  s.tweens.add({
    targets: pic,
    scale: scale * 1.045,
    duration: 21000,
    yoyo: true,
    repeat: -1,
    ease: 'Sine.easeInOut',
  });
  s.add.rectangle(640, 360, 1280, 720, 0x00132e, dark);
  snow(s);
  s.cameras.main.fadeIn(380, 1, 10, 26);
  getMusic(s.game).play('menu');
}
export function page(s, title, sub) {
  backdrop(s, 0.68);
  label(s, 640, 64, sub, 17, gold, serif);
  label(s, 640, 122, title, 46, white, serif);
  rule(s, 640, 173, 430);
  const back = () => s.scene.start('Menu');
  button(s, 640, 644, 216, '返回主界面', back);
  s.input.keyboard.once('keydown-ESC', back);
}
export function start(s, id) {
  if (s.leaving) return;
  s.leaving = true;
  s.events.once('shutdown', () => (s.leaving = false));
  s.cameras.main.fadeOut(240, 3, 13, 33);
  s.time.delayedCall(250, () => s.scene.start('Game', { levelId: id }));
}
export function record(id) {
  return save.data.runs?.[(save.settings.assist ? 'journey' : 'trial') + id];
}
