import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { FONT, makePillButton } from '../ui/UiFactory.js';
import { getSfx } from '../systems/Audio.js';
import LEVELS from '../data/levels.js';

export default class LevelCompleteScene extends Phaser.Scene {
  constructor() {
    super('LevelComplete');
  }

  init(data) {
    this.levelId = data.levelId;
    this.crystals = data.crystals || 0;
    this.snowflakes = data.snowflakes || 0;
    this.isFinal = data.isFinal || this.levelId >= 5;
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x061c2e, 0.62).setOrigin(0).setInteractive();

    const panelH = 560;
    this.add
      .nineslice(cx, GAME_HEIGHT / 2, 'ui-panel', undefined, 860, panelH, 24, 24, 24, 24)
      .setAlpha(0.97)
      .setDepth(DEPTH.hud + 2);

    this.add
      .text(cx, GAME_HEIGHT / 2 - 208, this.isFinal ? '冰雪王国得救啦！' : '过关啦！', {
        fontFamily: FONT,
        fontSize: 62,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#12314a',
        strokeThickness: 9,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3);

    this.add
      .text(cx, GAME_HEIGHT / 2 - 146, LEVELS[this.levelId - 1].name, {
        fontFamily: FONT,
        fontSize: 30,
        color: '#cfeaff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3);

    // 星星
    const stars = this.crystals >= 5 ? 3 : this.crystals >= 3 ? 2 : 1;
    for (let i = 0; i < 3; i++) {
      const s = this.add
        .image(cx - 110 + i * 110, GAME_HEIGHT / 2 - 52, i < stars ? 'star' : 'icon-star-empty')
        .setDisplaySize(92, 92)
        .setDepth(DEPTH.hud + 3)
        .setScale(0);
      this.tweens.add({
        targets: s,
        scale: i < stars ? 1 : 0.8,
        alpha: i < stars ? 1 : 0.6,
        duration: 380,
        delay: 220 + i * 180,
        ease: 'Back.easeOut',
      });
    }

    this.add
      .text(cx, GAME_HEIGHT / 2 + 46, `收集雪花 ${this.snowflakes}   魔法冰晶 ${this.crystals}`, {
        fontFamily: FONT,
        fontSize: 30,
        color: '#eaf7ff',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3);

    const gs = this.scene.get('Game');

    if (this.isFinal) {
      this.makeBtn(cx, GAME_HEIGHT / 2 + 150, 460, 86, '看看结局', () => {
        this.scene.stop('Game');
        this.scene.stop('Hud');
        this.scene.start('Ending');
      });
    } else {
      this.makeBtn(cx - 210, GAME_HEIGHT / 2 + 150, 300, 82, '下一关', () => {
        const next = this.levelId + 1;
        this.scene.stop('Hud');
        this.scene.stop('Game');
        this.scene.start('Game', { levelId: next });
      });
      this.makeBtn(cx + 130, GAME_HEIGHT / 2 + 150, 240, 82, '再玩一次', () => {
        this.scene.stop('Game');
        this.scene.start('Game', { levelId: this.levelId });
      });
      this.makeBtn(cx, GAME_HEIGHT / 2 + 238, 260, 70, '关卡地图', { fontSize: 28 }, () => {
        this.scene.stop('Hud');
        this.scene.stop('Game');
        this.scene.start('WorldMap');
      });
    }

    this.add
      .text(cx, GAME_HEIGHT / 2 + 254, this.isFinal ? '' : '', { fontFamily: FONT, fontSize: 1 })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);
  }

  makeBtn(x, y, w, h, label, arg5, arg6) {
    const opts = typeof arg5 === 'object' ? arg5 : {};
    const onClick = typeof arg5 === 'function' ? arg5 : arg6;
    const btn = makePillButton(this, x, y, w, h, label, { fontSize: 32, ...opts });
    btn.container.setDepth(DEPTH.hud + 5);
    btn.zone.setDepth(DEPTH.hud + 6);
    btn.zone.on('pointerover', () => this.tweens.add({ targets: btn.container, scale: 1.04, duration: 100 }));
    btn.zone.on('pointerout', () => this.tweens.add({ targets: btn.container, scale: 1, duration: 100 }));
    btn.zone.on('pointerdown', () => {
      getSfx(this.game).play('select');
      this.time.delayedCall(100, onClick);
    });
  }
}
