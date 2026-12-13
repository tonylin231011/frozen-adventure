import Phaser from 'phaser';
import { createUiTextures } from '../ui/UiFactory.js';

export default class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  create() {
    // 1x1 白点：静态碰撞体、渐变底色都用它，省去额外图片
    const g = this.make.graphics({ x: 0, y: 0, add: false });
    g.fillStyle(0xffffff, 1);
    g.fillRect(0, 0, 1, 1);
    g.generateTexture('px', 1, 1);
    g.destroy();

    createUiTextures(this);

    this.scene.start('Preload');
  }
}
