import Phaser from 'phaser';

/**
 * UI 纹理与控件工厂
 * 所有按钮、图标都用 Graphics 程序化生成 → 分辨率无损、风格统一、零外部依赖。
 */
export const FONT = 'system-ui, -apple-system, "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
const ROUND = 0.5;

function g(scene) {
  return scene.make.graphics({ x: 0, y: 0, add: false });
}

/** 生成按钮底图（圆形玻璃质感） */
function buttonBase(scene, key, size, tint, alpha) {
  const gg = g(scene);
  gg.fillStyle(0x0b2740, 0.22);
  gg.fillCircle(size / 2, size / 2 + 4, size / 2 - 6);
  gg.fillStyle(0x123a5e, 0.35);
  gg.fillCircle(size / 2, size / 2, size / 2 - 8);
  gg.fillStyle(tint, alpha * 0.55);
  gg.fillCircle(size / 2, size / 2, size / 2 - 10);
  gg.lineStyle(5, 0xffffff, 0.42);
  gg.strokeCircle(size / 2, size / 2, size / 2 - 8);
  gg.fillStyle(0xffffff, 0.16);
  gg.fillEllipse(size / 2, size / 2 - size * 0.18, size * 0.5, size * 0.22);
  gg.generateTexture(key, size, size);
  gg.destroy();
}

/** 圆角面板（用作 NineSlice 底） */
function panelTexture(scene, key, tint) {
  const s = 96;
  const gg = g(scene);
  gg.fillStyle(tint, 0.92);
  gg.fillRoundedRect(0, 0, s, s, 24);
  gg.lineStyle(4, 0xffffff, 0.55);
  gg.strokeRoundedRect(2, 2, s - 4, s - 4, 22);
  gg.generateTexture(key, s, s);
  gg.destroy();
}

function iconLeft(scene) {
  const s = 128;
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillTriangle(78, 24, 78, 104, 30, 64);
  gg.fillRoundedRect(78, 44, 24, 40, 8);
  gg.generateTexture('icon-left', s, s);
  gg.destroy();
}

function iconRight(scene) {
  const s = 128;
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillTriangle(50, 24, 50, 104, 98, 64);
  gg.fillRoundedRect(26, 44, 24, 40, 8);
  gg.generateTexture('icon-right', s, s);
  gg.destroy();
}

function iconJump(scene) {
  const s = 128;
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillTriangle(64, 12, 104, 56, 24, 56);
  gg.fillRoundedRect(46, 54, 36, 62, 10);
  gg.generateTexture('icon-jump', s, s);
  gg.destroy();
}

function iconMagic(scene) {
  const s = 128;
  const c = 64;
  const gg = g(scene);
  gg.lineStyle(9, 0xffffff, 1);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    const x2 = c + Math.cos(a) * 46;
    const y2 = c + Math.sin(a) * 46;
    gg.beginPath();
    gg.moveTo(c, c);
    gg.lineTo(x2, y2);
    gg.strokePath();
    // 侧枝
    const bx = c + Math.cos(a) * 26;
    const by = c + Math.sin(a) * 26;
    for (const sign of [-1, 1]) {
      const sa = a + sign * 0.9;
      gg.beginPath();
      gg.moveTo(bx, by);
      gg.lineTo(bx + Math.cos(sa) * 16, by + Math.sin(sa) * 16);
      gg.strokePath();
    }
  }
  gg.fillStyle(0xffffff, 1);
  gg.fillCircle(c, c, 10);
  gg.generateTexture('icon-magic', s, s);
  gg.destroy();
}

function iconPause(scene) {
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillRoundedRect(38, 28, 18, 72, 6);
  gg.fillRoundedRect(72, 28, 18, 72, 6);
  gg.generateTexture('icon-pause', 128, 128);
  gg.destroy();
}

function iconPlay(scene) {
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillTriangle(40, 24, 40, 104, 100, 64);
  gg.generateTexture('icon-play', 128, 128);
  gg.destroy();
}

function iconHome(scene) {
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillTriangle(64, 20, 108, 60, 20, 60);
  gg.fillRoundedRect(32, 56, 64, 52, 8);
  gg.fillStyle(0x9ec9e8, 1);
  gg.fillRoundedRect(54, 76, 20, 32, 4);
  gg.generateTexture('icon-home', 128, 128);
  gg.destroy();
}

function iconMusic(scene) {
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillRoundedRect(66, 22, 12, 62, 6);
  gg.fillTriangle(66, 22, 106, 34, 66, 46);
  gg.fillCircle(52, 88, 20);
  gg.generateTexture('icon-music', 128, 128);
  gg.destroy();
}

function iconSound(scene) {
  const gg = g(scene);
  gg.fillStyle(0xffffff, 1);
  gg.fillRoundedRect(24, 48, 22, 32, 6);
  gg.fillTriangle(46, 48, 46, 80, 76, 96);
  gg.fillTriangle(46, 48, 76, 32, 76, 96);
  gg.lineStyle(6, 0xffffff, 0.9);
  gg.beginPath();
  gg.arc(80, 64, 22, -0.9, 0.9);
  gg.strokePath();
  gg.beginPath();
  gg.arc(80, 64, 34, -0.9, 0.9);
  gg.strokePath();
  gg.generateTexture('icon-sound', 128, 128);
  gg.destroy();
}

function iconStar(scene, key, filled) {
  const gg = g(scene);
  const c = 64;
  const r1 = 46;
  const r2 = 20;
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? r1 : r2;
    const a = -Math.PI / 2 + (Math.PI / 5) * i;
    pts.push(new Phaser.Geom.Point(c + Math.cos(a) * r, c + Math.sin(a) * r));
  }
  if (filled) {
    gg.fillStyle(0xffd166, 1);
    gg.fillPoints(pts, true);
    gg.lineStyle(5, 0xffffff, 0.8);
    gg.strokePoints([...pts, pts[0]], true);
  } else {
    gg.lineStyle(7, 0xffffff, 0.45);
    gg.strokePoints([...pts, pts[0]], true);
  }
  gg.generateTexture(key, 128, 128);
  gg.destroy();
}

function iconLock(scene) {
  const gg = g(scene);
  gg.lineStyle(11, 0xffffff, 1);
  gg.beginPath();
  gg.arc(64, 52, 26, Math.PI, 0, false);
  gg.strokePath();
  gg.fillStyle(0xffffff, 1);
  gg.fillRoundedRect(32, 50, 64, 58, 12);
  gg.fillStyle(0x2a6b93, 1);
  gg.fillCircle(64, 74, 7);
  gg.fillRoundedRect(60, 74, 8, 16, 3);
  gg.generateTexture('icon-lock', 128, 128);
  gg.destroy();
}

function iconSnowflake(scene) {  const gg = g(scene);
  const c = 32;
  gg.lineStyle(4, 0xffffff, 1);
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i;
    gg.beginPath();
    gg.moveTo(c, c);
    gg.lineTo(c + Math.cos(a) * 26, c + Math.sin(a) * 26);
    gg.strokePath();
  }
  gg.fillStyle(0xffffff, 1);
  gg.fillCircle(c, c, 4);
  gg.generateTexture('icon-snowflake', 64, 64);
  gg.destroy();
}

/** 圆角胶囊按钮底（奶白 + 暖金描边，九宫格可拉伸） */
function pillPanelTexture(scene, key, top, bottom, border) {
  const w = 240;
  const h = 100;
  const r = 50;
  const gg = g(scene);
  gg.fillStyle(0x1b3b57, 0.3);
  gg.fillRoundedRect(3, 6, w - 6, h - 8, r);
  gg.fillStyle(top, 1);
  gg.fillRoundedRect(0, 0, w, h, r);
  gg.fillStyle(bottom, 1);
  gg.fillRoundedRect(0, h * 0.52, w, h * 0.48, r);
  gg.fillStyle(0xffffff, 0.42);
  gg.fillRoundedRect(16, 9, w - 32, 20, 10);
  gg.lineStyle(4, border, 1);
  gg.strokeRoundedRect(2, 2, w - 4, h - 4, r - 2);
  gg.generateTexture(key, w, h);
  gg.destroy();
}

function dot(scene, key, size, color) {
  const gg = g(scene);
  for (let i = size; i > 0; i -= 1) {
    const a = 1 - i / size;
    gg.fillStyle(color, a * 0.9);
    gg.fillCircle(size / 2, size / 2, i / 2);
  }
  gg.generateTexture(key, size, size);
  gg.destroy();
}

/** 顶部收藏计数胶囊（九宫格，可任意拉伸） */
function pillTexture(scene, key, tint) {
  const w = 240;
  const h = 88;
  const r = 44;
  const gg = g(scene);
  gg.fillStyle(0x07182b, 0.4);
  gg.fillRoundedRect(2, 5, w - 4, h - 6, r);
  gg.fillStyle(tint, 0.7);
  gg.fillRoundedRect(0, 0, w, h, r);
  gg.fillStyle(0xffffff, 0.16);
  gg.fillRoundedRect(8, 7, w - 16, h * 0.4, r * 0.75);
  gg.lineStyle(3, 0xc9e8ff, 0.4);
  gg.strokeRoundedRect(1.5, 1.5, w - 3, h - 3, r - 1);
  gg.generateTexture(key, w, h);
  gg.destroy();
}

/** 圆形暂停按钮（粉紫渐变环，参考截图顶部右侧样式） */
function pauseButton(scene) {
  const s = 176;
  const c = 88;
  const gg = g(scene);
  gg.fillStyle(0x14082a, 0.35);
  gg.fillCircle(c, c + 5, 80);
  const colors = [0xf473bb, 0xe361c4, 0xc84fd4, 0xa948df];
  for (let i = 0; i < 4; i++) {
    gg.lineStyle(8, colors[i], 0.95);
    gg.strokeCircle(c, c, 76 - i * 8);
  }
  gg.fillStyle(0x16375e, 0.9);
  gg.fillCircle(c, c, 42);
  gg.fillStyle(0xffffff, 0.2);
  gg.fillEllipse(c, c - 20, 52, 14);
  gg.fillStyle(0xffffff, 0.95);
  gg.fillRoundedRect(70, 58, 14, 58, 6);
  gg.fillRoundedRect(92, 58, 14, 58, 6);
  gg.generateTexture('btn-pause', s, s);
  gg.destroy();
}

/** 羊皮纸卷轴（卷轴体可横向拉伸 + 两端卷筒） */
function scrollTextures(scene) {
  let gg = g(scene);
  gg.fillStyle(0xf7eedd, 1);
  gg.fillRect(0, 0, 64, 88);
  gg.fillStyle(0xffffff, 0.4);
  gg.fillRect(0, 8, 64, 18);
  gg.fillStyle(0xd8c3a0, 0.35);
  gg.fillRect(0, 72, 64, 16);
  gg.lineStyle(2, 0xc2a982, 1);
  gg.beginPath();
  gg.moveTo(0, 5);
  gg.lineTo(64, 5);
  gg.strokePath();
  gg.beginPath();
  gg.moveTo(0, 83);
  gg.lineTo(64, 83);
  gg.strokePath();
  gg.generateTexture('scroll-body', 64, 88);
  gg.destroy();

  gg = g(scene);
  const w = 46;
  const h = 108;
  gg.fillStyle(0x6b5537, 0.28);
  gg.fillRoundedRect(5, 7, w - 7, h - 7, 12);
  gg.fillStyle(0xe9d8b9, 1);
  gg.fillRoundedRect(2, 2, w - 7, h - 11, 12);
  gg.fillStyle(0xfdf5e6, 1);
  gg.fillRoundedRect(9, 8, 9, h - 22, 6);
  gg.fillStyle(0xbba179, 0.5);
  gg.fillRect(w - 16, 8, 6, h - 22);
  gg.lineStyle(2, 0xbfa480, 0.9);
  gg.strokeRoundedRect(2, 2, w - 7, h - 11, 12);
  gg.generateTexture('scroll-roll', w, h);
  gg.destroy();
}


export function createUiTextures(scene) {
  buttonBase(scene, 'ui-btn', 176, 0x8fd0f5, 0.34);
  buttonBase(scene, 'ui-btn-hot', 176, 0xcfefff, 0.55);
  buttonBase(scene, 'ui-btn-yellow', 176, 0xffd98a, 0.42);
  panelTexture(scene, 'ui-panel', 0x123c5c);
  panelTexture(scene, 'ui-panel-light', 0x2a6b93);
  iconLeft(scene);
  iconRight(scene);
  iconJump(scene);
  iconMagic(scene);
  iconPause(scene);
  iconPlay(scene);
  iconHome(scene);
  iconMusic(scene);
  iconSound(scene);
  iconStar(scene, 'icon-star', true);
  iconStar(scene, 'icon-star-empty', false);
  iconSnowflake(scene);
  iconLock(scene);
  pillTexture(scene, 'hud-pill', 0x123a5e);
  pillPanelTexture(scene, 'ui-pill', 0xfff7e4, 0xf3dfb8, 0xe0a94f);
  pillPanelTexture(scene, 'ui-pill-ice', 0xf2fbff, 0xd6ecf9, 0x7db9d9);
  pauseButton(scene);
  scrollTextures(scene);
  dot(scene, 'spark', 48, 0xffffff);
  dot(scene, 'glow', 96, 0xbfe8ff);
  dot(scene, 'spark-gold', 48, 0xffd98a);
  dot(scene, 'spark-ice', 48, 0xa8e0ff);
}

/** 圆形触控按钮 */
export function makeRoundButton(scene, x, y, radius, iconKey, opts = {}) {
  const texKey = opts.texKey || 'ui-btn';
  const img = scene.add.image(x, y, texKey).setDisplaySize(radius * 2, radius * 2);
  const icon = scene.add.image(x, y, iconKey);
  const iconSize = radius * (opts.iconScale || 1.0);
  icon.setDisplaySize(iconSize, iconSize);
  const zone = scene.add
    .zone(x, y, radius * 2.4, radius * 2.4)
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });
  return { img, icon, zone, radius };
}

/** 把胶囊外形画到一个 Graphics 上（可重复调用，用于切换开关配色） */
export function paintPill(gg, w, h, fill = 0xfff6e2, border = 0xe0a94f) {
  const r = h / 2;
  gg.clear();
  gg.fillStyle(0x17395a, 0.3);
  gg.fillRoundedRect(-w / 2 + 2, -h / 2 + 5, w - 4, h - 4, r);
  gg.fillStyle(fill, 1);
  gg.fillRoundedRect(-w / 2, -h / 2, w, h, r);
  gg.fillStyle(0xffffff, 0.42);
  gg.fillRoundedRect(-w / 2 + 16, -h / 2 + 8, w - 32, Math.max(10, h / 2 - 14), 10);
  gg.lineStyle(4, border, 1);
  gg.strokeRoundedRect(-w / 2 + 1, -h / 2 + 1, w - 2, h - 2, r - 1);
}

/** 圆角胶囊按钮 + 文本（直接绘制，任意尺寸都不变形） */
export function makePillButton(scene, x, y, w, h, label, opts = {}) {
  const container = scene.add.container(x, y);
  const fill = opts.fill !== undefined ? opts.fill : 0xfff6e2;
  const border = opts.border !== undefined ? opts.border : 0xe0a94f;
  const gg = scene.add.graphics();
  paintPill(gg, w, h, fill, border);

  const txt = scene.add
    .text(0, 0, label, {
      fontFamily: FONT,
      fontSize: opts.fontSize || 38,
      color: opts.color || '#12314a',
      fontStyle: 'bold',
      align: 'center',
    })
    .setOrigin(0.5);
  container.add([gg, txt]);
  container.setSize(w, h).setDepth(2000);
  const zone = scene.add
    .zone(x, y, w, Math.max(h, 96))
    .setOrigin(0.5)
    .setDepth(2001)
    .setInteractive({ useHandCursor: true });
  return { container, zone, txt, gg, w, h };
}
