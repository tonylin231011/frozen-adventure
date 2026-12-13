import Phaser from 'phaser';
import { page, label, frame, gold, ice } from '../ui/Aurora.js';
export default class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super('HowToPlay');
  }
  create() {
    page(this, '玩法指南', 'F I E L D   G U I D E');
    frame(this, 640, 389, 1000, 378, 0.79);
    const rows = [
      ['A / D  ·  ← / →', '左右移动，按住空格或 ↑ 跳得更高。踩中敌人可以反弹。'],
      ['J  ·  冰魔法', '冻结前方敌人、激活祭坛，在空中造出冰阶。'],
      ['K / Shift  ·  冲刺', '向前突进，穿过冰柱、击碎敌人。空中也能使用。'],
      ['极光爆发', '连续收集或击破敌人 8 次，获得 5 秒护盾、吸附和快速冲刺。'],
      ['试炼模式', '收集 3 枚高空冰晶才能过关。宝箱不计入，生命耗尽重开本章。'],
      ['章节评价', '达成限时、无伤、最高连击达 8，三项全满可获得 S 级。'],
      ['Esc / P  ·  暂停', '触屏使用左右方向与跳跃、施法、冲刺按钮，右上角可暂停。'],
    ];
    rows.forEach(([a, b], i) => {
      label(this, 183, 238 + i * 50, a, 21, gold, undefined, 0);
      label(this, 418, 238 + i * 50, b, 20, ice, undefined, 0);
    });
  }
}
