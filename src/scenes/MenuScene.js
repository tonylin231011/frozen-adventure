import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { FONT, makePillButton } from '../ui/UiFactory.js';
import SaveManager from '../systems/SaveManager.js';
import { getMusic, getSfx } from '../systems/Audio.js';

export default class MenuScene extends Phaser.Scene {
  constructor() {
    super('Menu');
  }

  create() {
    this.cameras.main.fadeIn(400, 255, 255, 255);

    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu-bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);

    // 上方柔光，保证文字可读
    const shade = this.add.graphics();
    shade.fillGradientStyle(0x0a2740, 0x0a2740, 0x0a2740, 0x0a2740, 0.55, 0.55, 0, 0);
    shade.fillRect(0, 0, GAME_WIDTH, 380);

    // 雪花粒子
    const snow = this.add.particles(0, 0, 'spark', {
      x: { min: 0, max: GAME_WIDTH },
      y: -20,
      speedY: { min: 30, max: 80 },
      speedX: { min: -30, max: 30 },
      scale: { min: 0.15, max: 0.45 },
      alpha: { start: 0.9, end: 0.2 },
      lifespan: 12000,
      frequency: 180,
      blendMode: 'NORMAL',
    });
    snow.setDepth(DEPTH.particles);

    // 角色
    this.elsa = this.add.sprite(232, GAME_HEIGHT + 6, 'elsa-idle-0').setOrigin(0.5, 1).setScale(0.66);
    this.elsa.play('elsa-idle');
    this.tweens.add({ targets: this.elsa, y: GAME_HEIGHT - 6, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.olaf = this.add.sprite(GAME_WIDTH - 210, GAME_HEIGHT + 10, 'olaf-idle-0').setOrigin(0.5, 1).setScale(1.15);
    this.olaf.play('olaf-idle');
    this.tweens.add({ targets: this.olaf, scaleY: 1.1, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // 标题
    const title = this.add
      .text(GAME_WIDTH / 2, 116, '冰雪奇缘', {
        fontFamily: FONT,
        fontSize: 104,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#1f5b85',
        strokeThickness: 12,
      })
      .setOrigin(0.5)
      .setShadow(0, 8, 'rgba(6,32,52,0.55)', 12, true, true);

    const sub = this.add
      .text(GAME_WIDTH / 2, 210, '魔法王国大冒险  ·  FROZEN ADVENTURE', {
        fontFamily: FONT,
        fontSize: 34,
        color: '#eaf7ff',
        fontStyle: 'bold',
        stroke: '#1f5b85',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    this.tweens.add({ targets: [title, sub], y: '-=6', duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    // 按钮
    const hasProgress = SaveManager.hasProgress();
    const nextLevel = SaveManager.progressLevel();

    this.makeBtn(GAME_WIDTH / 2, 372, 430, 100, hasProgress ? '开始冒险' : '开始冒险', () => this.startGame(1), 44);
    this.makeBtn(
      GAME_WIDTH / 2,
      470,
      340,
      78,
      hasProgress ? `继续游戏（第 ${nextLevel} 关）` : '继续游戏',
      () => this.startGame(nextLevel),
      32,
      hasProgress
    );
    this.makeBtn(GAME_WIDTH / 2, 558, 340, 78, '关卡地图', () => this.toWorldMap(), 32);
    this.makeBtn(GAME_WIDTH / 2 - 176, 636, 300, 66, '音乐设置', () => this.toSettings(), 28);
    this.makeBtn(GAME_WIDTH / 2 + 176, 636, 300, 66, '操作说明', () => this.toHowTo(), 28);

    this.add
      .text(GAME_WIDTH - 18, GAME_HEIGHT - 14, 'v1.0  ·  家庭私人娱乐', {
        fontFamily: FONT,
        fontSize: 20,
        color: '#dbeeff',
      })
      .setOrigin(1, 1)
      .setAlpha(0.75);

    getMusic(this.game).play('bgm-menu', this);
    this.cameras.main.once('camerafadeincomplete', () => {});
  }

  makeBtn(x, y, w, h, label, onClick, fontSize = 34, enabled = true) {
    const btn = makePillButton(this, x, y, w, h, label, {
      fontSize,
      color: enabled ? '#0f3450' : '#5a7183',
      texKey: enabled ? 'ui-btn-yellow' : 'ui-btn',
    });
    btn.zone.setDepth(DEPTH.hud);
    if (!enabled) {
      btn.container.setAlpha(0.75);
      return btn;
    }
    btn.zone.on('pointerover', () => {
      this.tweens.add({ targets: btn.container, scale: 1.04, duration: 120 });
    });
    btn.zone.on('pointerout', () => {
      this.tweens.add({ targets: btn.container, scale: 1, duration: 120 });
    });
    btn.zone.on('pointerdown', () => {
      getSfx(this.game).play('select');
      this.tweens.add({ targets: btn.container, scale: 0.96, duration: 90, yoyo: true });
      this.time.delayedCall(120, onClick);
    });
    return btn;
  }

  startGame(levelId) {
    this.cameras.main.fadeOut(300, 8, 24, 40);
    this.time.delayedCall(320, () => this.scene.start('Game', { levelId }));
  }

  toWorldMap() {
    this.cameras.main.fadeOut(260, 8, 24, 40);
    this.time.delayedCall(280, () => this.scene.start('WorldMap'));
  }

  toSettings() {
    this.scene.start('Settings', { from: 'Menu' });
  }

  toHowTo() {
    this.scene.start('HowToPlay', { from: 'Menu' });
  }
}
