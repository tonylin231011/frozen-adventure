import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { FONT, makePillButton } from '../ui/UiFactory.js';
import SaveManager from '../systems/SaveManager.js';
import LEVELS from '../data/levels.js';
import { getMusic, getSfx } from '../systems/Audio.js';

const NODES = [
  { x: 170, y: 470 },
  { x: 400, y: 336 },
  { x: 640, y: 470 },
  { x: 880, y: 336 },
  { x: 1110, y: 470 },
];

export default class WorldMapScene extends Phaser.Scene {
  constructor() {
    super('WorldMap');
  }

  create() {
    this.cameras.main.fadeIn(300, 8, 24, 40);
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'menu-bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x08243c, 0.55).setOrigin(0);

    this.add
      .text(GAME_WIDTH / 2, 92, '关卡地图', {
        fontFamily: FONT,
        fontSize: 62,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#1f5b85',
        strokeThickness: 9,
      })
      .setOrigin(0.5);

    // 连接路径
    const path = this.add.graphics().setDepth(DEPTH.decorBack);
    path.lineStyle(6, 0xbfe4ff, 0.5);
    for (let i = 0; i < NODES.length - 1; i++) {
      const a = NODES[i];
      const b = NODES[i + 1];
      const midX = (a.x + b.x) / 2;
      const midY = Math.min(a.y, b.y) - 46;
      path.beginPath();
      path.moveTo(a.x, a.y);
      for (let t = 0; t <= 1; t += 0.05) {
        const x = (1 - t) * (1 - t) * a.x + 2 * (1 - t) * t * midX + t * t * b.x;
        const y = (1 - t) * (1 - t) * a.y + 2 * (1 - t) * t * midY + t * t * b.y;
        path.lineTo(x, y);
      }
      path.strokePath();
    }

    NODES.forEach((n, i) => this.makeNode(n, LEVELS[i], i));

    makePillButton(this, 120, GAME_HEIGHT - 62, 180, 72, '返回', { fontSize: 30 }).zone.on('pointerdown', () => {
      getSfx(this.game).play('ui');
      this.scene.start('Menu');
    });

    getMusic(this.game).play('bgm-menu', this);
  }

  makeNode(pos, level, index) {
    const id = level.id;
    const unlocked = SaveManager.isUnlocked(id);
    const completed = SaveManager.isCompleted(id);
    const best = SaveManager.data.bestCrystals[id] || 0;

    const container = this.add.container(pos.x, pos.y).setDepth(DEPTH.hud);

    const halo = this.add.image(0, 0, 'glow').setDisplaySize(260, 260).setAlpha(unlocked ? 0.45 : 0.12);
    const disc = this.add.image(0, 0, unlocked ? 'ui-btn-hot' : 'ui-btn').setDisplaySize(150, 150);
    const num = this.add
      .text(0, -8, String(id), {
        fontFamily: FONT,
        fontSize: 52,
        color: unlocked ? '#ffffff' : '#a9c2d4',
        fontStyle: 'bold',
        stroke: '#13405e',
        strokeThickness: 6,
      })
      .setOrigin(0.5);

    const label = this.add
      .text(0, 104, level.name, {
        fontFamily: FONT,
        fontSize: 24,
        color: '#ffffff',
        align: 'center',
        stroke: '#12314a',
        strokeThickness: 5,
        wordWrap: { width: 210 },
      })
      .setOrigin(0.5, 0);

    container.add([halo, disc, num, label]);

    if (completed) {
      for (let s = 0; s < 3; s++) {
        const star = this.add
          .image(-40 + s * 40, 74, s < Math.min(3, Math.max(1, Math.round(best / 2)) + 0) ? 'star' : 'icon-star-empty')
          .setDisplaySize(34, 34);
        container.add(star);
      }
    }

    if (!unlocked) {
      const lock = this.add.image(48, -48, 'ui-btn').setDisplaySize(64, 64);
      const lockIcon = this.add.image(48, -48, 'icon-lock').setDisplaySize(30, 30);
      container.add([lock, lockIcon]);
    }

    const zone = this.add.zone(pos.x, pos.y, 190, 190).setOrigin(0.5).setInteractive({ useHandCursor: true });
    zone.setDepth(DEPTH.hud + 1);

    if (unlocked) {
      this.tweens.add({ targets: halo, alpha: 0.75, duration: 1600, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
      zone.on('pointerover', () => this.tweens.add({ targets: container, scale: 1.08, duration: 120 }));
      zone.on('pointerout', () => this.tweens.add({ targets: container, scale: 1, duration: 120 }));
      zone.on('pointerdown', () => {
        getSfx(this.game).play('select');
        this.cameras.main.fadeOut(260, 8, 24, 40);
        this.time.delayedCall(280, () => this.scene.start('Game', { levelId: id }));
      });
    } else {
      zone.on('pointerdown', () => {
        getSfx(this.game).play('ui');
        const tip = this.add
          .text(pos.x, pos.y - 120, '先通过上一关才能解锁', {
            fontFamily: FONT,
            fontSize: 26,
            color: '#ffffff',
            backgroundColor: '#13405e',
            padding: { x: 16, y: 8 },
          })
          .setOrigin(0.5)
          .setDepth(DEPTH.hud + 2);
        this.time.delayedCall(1600, () => tip.destroy());
      });
    }
  }
}
