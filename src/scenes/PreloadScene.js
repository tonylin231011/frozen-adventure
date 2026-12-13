import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import { IMAGES, AUDIO } from '../data/assets.js';
import { createAnims } from '../utils/animations.js';
import { FONT } from '../ui/UiFactory.js';

export default class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
    this.errors = [];
  }

  preload() {
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;

    const bg = this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x04142c).setOrigin(0);
    bg.setAlpha(0.98);
    this.add
      .text(cx, cy - 120, '极 光 之 誓', {
        fontFamily: FONT,
        fontSize: 52,
        color: '#eaf6ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5);
    this.add
      .text(cx, cy - 56, 'F R O Z E N    A D V E N T U R E', {
        fontFamily: FONT,
        fontSize: 26,
        color: '#9ecfea',
      })
      .setOrigin(0.5);

    const barW = 620;
    this.barBg = this.add.rectangle(cx, cy + 20, barW, 8, 0x1c4a6e).setOrigin(0.5);
    this.barBg.setStrokeStyle(3, 0x7fc4ea, 0.7);
    this.barFill = this.add.rectangle(cx - barW / 2 + 3, cy + 20, 1, 4, 0x9fe0ff).setOrigin(0, 0.5);

    this.pctText = this.add
      .text(cx, cy + 66, '0%', { fontFamily: FONT, fontSize: 24, color: '#cfe9ff' })
      .setOrigin(0.5);

    IMAGES.forEach((a) => this.load.image(a.key, window.__OFFLINE__?.[a.path] || a.path));
    AUDIO.forEach((a) => this.load.audio(a.key, window.__OFFLINE__?.[a.path] || a.path));

    this.load.on('progress', (v) => {
      this.barFill.width = Math.max(1, (barW - 6) * v);
      this.pctText.setText(`${Math.round(v * 100)}%`);
    });

    this.load.on('loaderror', (file) => {
      this.errors.push(file.src || file.key);
      console.warn('[preload] 资源加载失败：', file.src || file.key);
    });
  }

  create() {
    createAnims(this);
    const missing = [];
    IMAGES.forEach((a) => {
      if (!this.textures.exists(a.key)) missing.push(a.key);
    });
    const missingAudio = AUDIO.filter((a) => !this.cache.audio.exists(a.key)).map((a) => a.key);
    if (missing.length) console.warn('[preload] 缺少贴图：', missing);
    if (missingAudio.length) console.warn('[preload] 缺少音频：', missingAudio);

    this.scene.start('Menu');
  }
}
