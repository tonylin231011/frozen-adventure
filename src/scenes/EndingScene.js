import Phaser from 'phaser';
import { backdrop, button, label, rule, serif, gold, ice } from '../ui/Aurora.js';
import save from '../systems/SaveManager.js';
export default class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }
  create() {
    backdrop(this, 0.27);
    label(this, 316, 173, 'E P I L O G U E', 20, gold, serif);
    label(this, 316, 251, '长夜尽处', 66, ice, serif);
    rule(this, 316, 316, 360);
    label(this, 316, 384, '风暴散去，山谷里的灯一盏盏亮了。', 23);
    label(this, 316, 432, '雪地上，鹿的足迹一直延伸到黎明。', 23);
    label(this, 316, 506, '已完成   ' + save.data.completed.length + ' / 5   章', 20, gold);
    button(this, 316, 594, 266, '返回主界面', () => this.scene.start('Menu'), true);
  }
}
