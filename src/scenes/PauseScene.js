import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { FONT, makePillButton } from '../ui/UiFactory.js';
import { getSfx, getMusic } from '../systems/Audio.js';

export default class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  init(data) {
    this.levelId = data.levelId;
  }

  create() {
    const gs = this.scene.get('Game');
    this.gs = gs;

    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x061c2e, 0.62).setOrigin(0).setInteractive();

    this.add
      .nineslice(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'ui-panel', undefined, 620, 480, 24, 24, 24, 24)
      .setAlpha(0.96)
      .setDepth(DEPTH.hud + 2);

    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 168, '暂停中', {
        fontFamily: FONT,
        fontSize: 56,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#12314a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 3);

    this.makeBtn(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 66, 380, 82, '继续游戏', () => {
      this.scene.stop();
      gs.resumeFromPause();
    });

    this.makeBtn(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 34, 380, 82, '重新开始', () => {
      this.scene.stop();
      gs.restartLevel();
    });

    this.makeBtn(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 134, 380, 82, '关卡地图', () => {
      this.scene.stop();
      gs.gotoMap();
    });

    this.input.keyboard.on('keydown-ESC', () => {
      this.scene.stop();
      gs.resumeFromPause();
    });
  }

  makeBtn(x, y, w, h, label, onClick) {
    const btn = makePillButton(this, x, y, w, h, label, { fontSize: 34 });
    btn.zone.setDepth(DEPTH.hud + 4);
    btn.zone.on('pointerover', () => this.tweens.add({ targets: btn.container, scale: 1.04, duration: 100 }));
    btn.zone.on('pointerout', () => this.tweens.add({ targets: btn.container, scale: 1, duration: 100 }));
    btn.zone.on('pointerdown', () => {
      getSfx(this.game).play('select');
      this.time.delayedCall(100, onClick);
    });
  }
}
