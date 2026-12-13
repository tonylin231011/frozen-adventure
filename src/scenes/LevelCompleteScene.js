import Phaser from 'phaser';
import { frame, label, button, rule, serif, gold, ice, names, par, fmt } from '../ui/Aurora.js';
import { getMusic } from '../systems/Audio.js';
export default class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('LevelComplete');
  }
  create(d) {
    const id = d.levelId;
    this.add.rectangle(640, 360, 1280, 720, 0x020e21, 0.63).setInteractive();
    frame(this, 640, 360, 780, 550, 0.9);
    label(this, 640, 143, names[id - 1] + '   ·   章节完成', 35, ice, serif);
    rule(this, 640, 192, 520);
    const rank = label(this, 453, 300, d.rank, 132, gold, serif);
    this.tweens.add({
      targets: rank,
      scale: { from: 2, to: 1 },
      alpha: { from: 0, to: 1 },
      duration: 540,
      ease: 'Cubic.easeOut',
    });
    label(this, 453, 396, d.best ? '刷新纪录' : '章节评价', 22, gold);
    const lines = [
      ['用时  ' + fmt(d.time) + '  /  ' + par[id - 1] + ' 秒', d.time <= par[id - 1] * 1000],
      ['受伤  ' + d.hits + ' 次', !d.hits],
      ['最高连击  ' + d.chain + '  /  8', d.chain >= 8],
    ];
    lines.forEach(([t, ok], i) =>
      label(this, 590, 252 + i * 64, (ok ? '◆   ' : '◇   ') + t, 23, ok ? gold : ice, undefined, 0),
    );
    label(
      this,
      640,
      466,
      '雪花   ' + d.snowflakes + '      ·      冰晶   ' + d.crystals + '      ·      得分   ' + d.score,
      23,
    );
    const go = (to, levelId) => {
      getMusic(this.game).stop();
      this.scene.stop('Game');
      this.scene.start(to, { levelId });
    };
    const next = () => (id === 5 ? go('Ending') : go('Game', id + 1));
    button(this, 417, 556, 186, '章节选择', () => go('WorldMap'));
    button(this, 627, 556, 186, '再来一次', () => go('Game', id));
    button(this, 852, 556, 218, id === 5 ? '查看终章' : '下一章', next, true);
    this.input.keyboard.once('keydown-ENTER', next);
  }
}
