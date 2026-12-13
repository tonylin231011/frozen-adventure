import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { FONT, makePillButton } from '../ui/UiFactory.js';
import { getSfx } from '../systems/Audio.js';

const ROWS = [
  { icon: 'icon-left', title: '移动', text: '左下角两个方向按钮，或者键盘 A / D、← / →' },
  { icon: 'icon-jump', title: '跳跃', text: '右下角大按钮，或者空格键。按住跳得更高，松手就矮一点' },
  { icon: 'icon-magic', title: '冰雪魔法', text: '右下角雪花按钮，或者 J 键。可以冻住敌人、打碎冰砖、造出冰台阶' },
  { icon: 'snowflake', title: '收集', text: '路上遇到雪花和冰晶都要收集，收集越多，过关星星越多' },
];

export default class HowToPlayScene extends Phaser.Scene {
  constructor() {
    super('HowToPlay');
  }

  init(data) {
    this.from = data.from || 'Menu';
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, GAME_HEIGHT / 2, 'menu-bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x08243c, 0.62).setOrigin(0);

    this.add
      .nineslice(cx, GAME_HEIGHT / 2 + 10, 'ui-panel', undefined, 1040, 580, 24, 24, 24, 24)
      .setAlpha(0.96)
      .setDepth(DEPTH.hud);

    this.add
      .text(cx, 158, '怎么玩？', {
        fontFamily: FONT,
        fontSize: 52,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#12314a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 1);

    ROWS.forEach((r, i) => {
      const y = 250 + i * 96;
      this.add.image(250, y, r.icon).setDisplaySize(56, 56).setDepth(DEPTH.hud + 1);
      this.add
        .text(300, y - 22, r.title, {
          fontFamily: FONT,
          fontSize: 30,
          color: '#ffe9b8',
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.hud + 1);
      this.add
        .text(300, y + 22, r.text, {
          fontFamily: FONT,
          fontSize: 24,
          color: '#eaf7ff',
          wordWrap: { width: 640 },
        })
        .setOrigin(0, 0.5)
        .setDepth(DEPTH.hud + 1);
    });

    const back = makePillButton(this, cx, 636, 300, 72, '知道啦', { fontSize: 30 });
    back.zone.setDepth(DEPTH.hud + 3).setScrollFactor(0);
    back.zone.on('pointerdown', () => {
      getSfx(this.game).play('select');
      this.scene.start(this.from);
    });
  }
}
