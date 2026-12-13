import Phaser from 'phaser';
import { page, label, click, frame, serif, gold, ice, names, start, record, fmt, par } from '../ui/Aurora.js';
import save from '../systems/SaveManager.js';
export default class WorldMapScene extends Phaser.Scene {
  constructor() {
    super('WorldMap');
  }
  create() {
    page(this, '章节选择', save.settings.assist ? '旅 途  ·  J O U R N E Y' : '试 炼  ·  T R I A L');
    names.forEach((name, i) => {
      const id = i + 1,
        x = 182 + 229 * i,
        ok = save.isUnlocked(id),
        best = record(id);
      frame(this, x, 380, 211, 341, 0.8);
      const img = this.add.image(x, 323, 'bg' + id + '-far');
      img
        .setDisplaySize(292, 165)
        .setCrop(255, 0, 1026, 864)
        .setAlpha(ok ? 1 : 0.31);
      label(this, x, 225, '0' + id, 19, gold, serif);
      label(this, x, 445, name, 28, ok ? ice : '#a9bbcb', serif);
      label(
        this,
        x,
        501,
        !ok ? '尚未解锁' : best ? best.rank + '  ·  ' + fmt(best.time) : '目标  ' + par[i] + ' 秒',
        19,
        ok ? gold : '#abc1cf',
      );
      if (ok)
        click(this, x, 380, 210, 340, () => start(this, id))
          .on('pointerover', () => img.setAlpha(0.72))
          .on('pointerout', () => img.setAlpha(1));
    });
  }
}
