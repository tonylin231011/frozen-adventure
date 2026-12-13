import Phaser from 'phaser';
import { backdrop, button, click, label, rule, serif, gold, ice, start, names } from '../ui/Aurora.js';
import save from '../systems/SaveManager.js';
export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }
  create() {
    backdrop(this, 0.06);
    const x = 306;
    const g = this.add.graphics();
    for (let i = 0; i < 144; i++)
      g.fillStyle(0x02112a, 0.7 * Math.pow(1 - i / 144, 1.15)).fillRect(i * 5, 0, 5, 720);
    // Sixfold frost crest
    const crest = this.add.graphics({ x, y: 110 }).lineStyle(1.7, 0xffe1a0, 1);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const ray = (r, t) => [Math.cos(a) * t + Math.sin(a) * r, Math.sin(a) * t - Math.cos(a) * r];
      crest.lineBetween(0, 0, ...ray(33, 0));
      for (let d of [-1, 1]) for (let k of [10, 18]) crest.lineBetween(...ray(k, 0), ...ray(k + 7, 8 * d));
    }
    this.tweens.add({ targets: crest, angle: 360, duration: 68000, repeat: -1 });
    label(this, x, 173, 'F R O Z E N    A D V E N T U R E', 18, gold, serif);
    const title = label(this, x, 245, '极光之誓', 103, ice, serif).setFontStyle('bold');
    const grad = title.context.createLinearGradient(0, 0, 0, 115);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#f4fcff');
    grad.addColorStop(1, '#61d6ff');
    title.setFill(grad).setShadow(0, 4, '#076fb0', 21, true, true);
    rule(this, x, 316, 355);
    label(this, x, 355, '冰 雪 奇 缘   ·   魔 法 王 国', 22, '#d5e8fb', serif);
    const id = save.progressLevel(),
      go = () => start(this, id);
    button(this, x, 450, 332, save.hasProgress() ? '继 续 旅 程' : '开 始 冒 险', go, true, 68, 26);
    button(this, x - 86, 535, 158, '章节选择', () => this.scene.start('WorldMap'), false, 54, 20);
    button(this, x + 86, 535, 158, '玩法指南', () => this.scene.start('HowToPlay'), false, 54, 20);
    const mode = label(this, x, 611, '', 20, gold);
    const detail = label(this, x, 652, '', 16, '#b4d6e7');
    const refresh = () => {
      mode.setText(save.settings.assist ? '‹    旅途模式    ›' : '‹    试炼模式    ›');
      detail.setText(
        save.settings.assist ? '轻松探索   ·   点击切换试炼' : '双心开局   ·   收集三枚高空冰晶',
      );
    };
    const change = () => {
      save.setSetting('assist', !save.settings.assist);
      refresh();
    };
    refresh();
    click(this, x, 611, 260, 60, change);
    button(this, 1187, 58, 116, '设 置', () => this.scene.start('Settings'), false, 48, 19);
    this.input.keyboard.on('keydown-ENTER', go);
    this.input.keyboard.on('keydown-T', change);
    this.input.keyboard.on('keydown-SPACE', go);
  }
}
