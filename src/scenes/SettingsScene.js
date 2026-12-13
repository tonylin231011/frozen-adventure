import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { FONT, makePillButton, makeRoundButton, paintPill } from '../ui/UiFactory.js';
import SaveManager from '../systems/SaveManager.js';
import { getSfx, getMusic } from '../systems/Audio.js';

// 开关按钮配色：开 = 暖黄，关 = 奶白
const OPEN_FILL = 0xffe6a3;
const OPEN_BORDER = 0xe8a23a;
const CLOSED_FILL = 0xfff6e2;
const CLOSED_BORDER = 0xe0a94f;

export default class SettingsScene extends Phaser.Scene {
  constructor() {
    super('Settings');
  }

  init(data) {
    this.from = data.from || 'Menu';
  }

  create() {
    const cx = GAME_WIDTH / 2;
    this.add.image(cx, GAME_HEIGHT / 2, 'menu-bg').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x08243c, 0.6).setOrigin(0);

    this.add
      .nineslice(cx, GAME_HEIGHT / 2 + 10, 'ui-panel', undefined, 900, 560, 24, 24, 24, 24)
      .setAlpha(0.96)
      .setDepth(DEPTH.hud);

    this.add
      .text(cx, 168, '音乐与设置', {
        fontFamily: FONT,
        fontSize: 52,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#12314a',
        strokeThickness: 8,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 1);

    this.rows = [];
    this.makeToggle(cx, 268, '背景音乐', 'music');
    this.makeToggle(cx, 348, '音效', 'sfx');
    this.makeVolume(cx, 428, '音乐音量', 'musicVolume');
    this.makeToggle(cx, 508, '儿童辅助（跳跃更宽容）', 'assist');

    this.resetBtn = this.makeBtn(cx, 592, 320, 66, '清除游戏进度', { fontSize: 28 }, () => this.confirmReset());

    this.makeBtn(96, 636, 150, 64, '返回', { fontSize: 26 }, () => {
      getSfx(this.game).play('ui');
      this.scene.start(this.from === 'Pause' ? 'Menu' : this.from);
    });

    this.input.keyboard.on('keydown-ESC', () => {
      this.scene.start(this.from === 'Pause' ? 'Menu' : this.from);
    });
  }

  makeToggle(x, y, label, key) {
    this.add
      .text(x - 380, y, label, {
        fontFamily: FONT,
        fontSize: 34,
        color: '#eaf7ff',
      })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud + 1);

    const on = !!SaveManager.settings[key];
    const btn = makePillButton(this, x + 300, y, 170, 68, on ? '开' : '关', {
      fontSize: 30,
      fill: on ? OPEN_FILL : CLOSED_FILL,
      border: on ? OPEN_BORDER : CLOSED_BORDER,
    });
    btn.zone.setDepth(DEPTH.hud + 2);
    btn.zone.on('pointerdown', () => {
      const v = !SaveManager.settings[key];
      SaveManager.setSetting(key, v);
      btn.txt.setText(v ? '开' : '关');
      paintPill(btn.gg, btn.w, btn.h, v ? OPEN_FILL : CLOSED_FILL, v ? OPEN_BORDER : CLOSED_BORDER);
      getSfx(this.game).play('ui');
      getMusic(this.game).refresh(this);
    });
    return btn;
  }

  makeVolume(x, y, label, key) {
    this.add
      .text(x - 380, y, label, { fontFamily: FONT, fontSize: 34, color: '#eaf7ff' })
      .setOrigin(0, 0.5)
      .setDepth(DEPTH.hud + 1);

    const valueText = this.add
      .text(x + 300, y, `${Math.round(SaveManager.settings[key] * 100)}%`, {
        fontFamily: FONT,
        fontSize: 30,
        color: '#ffe9b8',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 1);

    const minus = makeRoundButton(this, x + 170, y, 34, 'icon-left');
    const plus = makeRoundButton(this, x + 430, y, 34, 'icon-right');
    [minus, plus].forEach((b) => {
      b.img.setDepth(DEPTH.hud + 2);
      b.icon.setDepth(DEPTH.hud + 3).setDisplaySize(32, 32);
      b.zone.setDepth(DEPTH.hud + 4);
    });

    const step = (d) => {
      let v = SaveManager.settings[key] + d * 0.1;
      v = Math.max(0, Math.min(1, Math.round(v * 10) / 10));
      SaveManager.setSetting(key, v);
      valueText.setText(`${Math.round(v * 100)}%`);
      getMusic(this.game).refresh(this);
      getSfx(this.game).play('ui');
    };
    minus.zone.on('pointerdown', () => step(-1));
    plus.zone.on('pointerdown', () => step(1));
  }

  confirmReset() {
    getSfx(this.game).play('ui');
    const blocked = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x061c2e, 0.7)
      .setOrigin(0)
      .setDepth(DEPTH.hud + 8)
      .setInteractive();
    const panel = this.add
      .nineslice(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'ui-panel', undefined, 620, 320, 24, 24, 24, 24)
      .setDepth(DEPTH.hud + 9);
    const tip = this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 74, '确定要清除所有关卡进度吗？\n（收集的雪花和冰晶会一起消失）', {
        fontFamily: FONT,
        fontSize: 28,
        color: '#ffffff',
        align: 'center',
        lineSpacing: 10,
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 10);

    const ok = makePillButton(this, GAME_WIDTH / 2 - 130, GAME_HEIGHT / 2 + 56, 200, 72, '确定清除', {
      fontSize: 28,
    });
    const cancel = makePillButton(this, GAME_WIDTH / 2 + 130, GAME_HEIGHT / 2 + 56, 200, 72, '取消', {
      fontSize: 28,
      texKey: 'ui-btn',
    });
    [ok, cancel].forEach((b) => b.zone.setDepth(DEPTH.hud + 11));

    const cleanup = () => {
      [blocked, panel, tip, ok.container, ok.zone, cancel.container, cancel.zone].forEach((o) => o.destroy());
    };

    cancel.zone.on('pointerdown', () => {
      getSfx(this.game).play('ui');
      cleanup();
    });
    ok.zone.on('pointerdown', () => {
      SaveManager.reset();
      getSfx(this.game).play('reward');
      cleanup();
      this.scene.start('Menu');
    });
  }

  makeBtn(x, y, w, h, label, arg5, arg6) {
    const opts = typeof arg5 === 'object' ? arg5 : {};
    const onClick = typeof arg5 === 'function' ? arg5 : arg6;
    const btn = makePillButton(this, x, y, w, h, label, { fontSize: 30, ...opts });
    btn.zone.setDepth(DEPTH.hud + 3);
    btn.zone.on('pointerdown', () => {
      getSfx(this.game).play('select');
      this.time.delayedCall(100, onClick);
    });
    return btn;
  }
}
