import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { FONT, makePillButton } from '../ui/UiFactory.js';
import { getMusic, getSfx } from '../systems/Audio.js';
import SaveManager from '../systems/SaveManager.js';

const STORY = [
  '暴风雪偷走了王国的魔法水晶，',
  '整个阿伦黛尔都被冰雪封住了。',
    '',
  '艾莎用冰雪魔法穿过小镇、北山、魔法森林和冰雪城堡，',
  '终于把温暖的金色魔法带回了王国。',
  '',
  '雪停了，城堡的窗户亮起了金色的光，',
  '安娜、雪宝和所有小动物都在雪地里跳舞。',
];

export default class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, GAME_HEIGHT / 2, 'menu-bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x08243c, 0.5).setOrigin(0);

    const snow = this.add.particles(0, 0, 'spark-gold', {
      x: { min: 0, max: GAME_WIDTH },
      y: -20,
      speedY: { min: 40, max: 90 },
      speedX: { min: -20, max: 20 },
      scale: { min: 0.1, max: 0.4 },
      alpha: { start: 0.9, end: 0.1 },
      lifespan: 9000,
      frequency: 120,
    });
    snow.setDepth(DEPTH.particles);

    const elsa = this.add.sprite(250, GAME_HEIGHT - 30, 'elsa-victory-0').setOrigin(0.5, 1).setScale(0.72);
    elsa.play('elsa-victory');
    this.tweens.add({ targets: elsa, y: GAME_HEIGHT - 44, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.add
      .text(cx + 120, 130, '魔法回来了', {
        fontFamily: FONT,
        fontSize: 66,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#1f5b85',
        strokeThickness: 10,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    const body = this.add
      .text(cx + 120, 340, STORY.join('\n'), {
        fontFamily: FONT,
        fontSize: 30,
        color: '#eaf7ff',
        align: 'center',
        lineSpacing: 14,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);
    body.setAlpha(0);
    this.tweens.add({ targets: body, alpha: 1, duration: 900, delay: 200 });

    const total = Object.values(SaveManager.data.bestCrystals || {}).reduce((a, b) => a + b, 0);
    this.add
      .text(cx + 120, 520, `一共收集了 ${total} 颗魔法冰晶`, {
        fontFamily: FONT,
        fontSize: 28,
        color: '#ffe9b8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud);

    const btn = makePillButton(this, cx + 120, 606, 320, 78, '回到主菜单', { fontSize: 30 });
    btn.zone.setDepth(DEPTH.hud + 2);
    btn.zone.on('pointerdown', () => {
      getSfx(this.game).play('select');
      this.scene.start('Menu');
    });

    getMusic(this.game).play('bgm-castle', this);
  }
}
