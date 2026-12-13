import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH, TUNING } from '../config.js';
import { FONT, makeRoundButton } from '../ui/UiFactory.js';
import { getSfx } from '../systems/Audio.js';

/**
 * HUD：生命、收集数、暂停、虚拟摇杆与动作按钮、提示条。
 * 所有方法都做了「未就绪保护」，因为 GameScene 可能在 HUD create 之前就触发事件。
 */
export default class HudScene extends Phaser.Scene {
  constructor() {
    super('Hud');
    this.ready = false;
    this._pending = {};
  }

  init(data) {
    this.levelId = data.levelId || 1;
  }

  create() {
    const gs = this.scene.get('Game');
    this.gs = gs;
    this.touch = { left: false, right: false, jump: false };
    this.input.addPointer(3);

    // ---------- 顶部左侧：收集计数胶囊 ----------
    const makePill = (y, iconKey, tint) => {
      const pill = this.add
        .nineslice(118, y, 'hud-pill', undefined, 198, 64, 30, 30, 30, 30)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud)
        .setTint(tint);
      const icon = this.add
        .image(44, y, iconKey)
        .setScrollFactor(0)
        .setDepth(DEPTH.hud + 2)
        .setDisplaySize(50, 50);
      return { pill, icon };
    };
    this.pillFlake = makePill(46, 'snowflake', 0xffffff);
    this.pillCrystal = makePill(116, 'crystal', 0xffffff);

    this.flakeText = this.add
      .text(134, 46, '0', {
        fontFamily: FONT,
        fontSize: 32,
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setScrollFactor(0)
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 2);
    this.crystalText = this.add
      .text(134, 116, '0', {
        fontFamily: FONT,
        fontSize: 32,
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setScrollFactor(0)
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 2);

    // ---------- 生命 ----------
    this.heartIcons = [];
    for (let i = 0; i < TUNING.maxLives; i++) {
      const h = this.add
        .image(56 + i * 46, 178, 'heart')
        .setScrollFactor(0)
        .setDepth(DEPTH.hud + 1);
      h.setDisplaySize(38, 34);
      this.heartIcons.push(h);
    }

    // ---------- 暂停 ----------
    this.pauseImg = this.add
      .image(GAME_WIDTH - 74, 70, 'btn-pause')
      .setScrollFactor(0)
      .setDepth(DEPTH.hud)
      .setDisplaySize(96, 96);
    this.pauseZone = this.add
      .zone(GAME_WIDTH - 74, 70, 136, 136)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 3)
      .setInteractive({ useHandCursor: true });
    this.pauseZone.on('pointerdown', () => {
      getSfx(this.game).play('ui');
      this.pauseImg.setScale(this.pauseImg.scale * 0.94);
      this.tweens.add({ targets: this.pauseImg, scale: 104 / 96 * 0.94, duration: 150, yoyo: true });
      gs.togglePause();
    });

    // ---------- 底部关卡进度条 ----------
    this.barGraphics = this.add.graphics().setScrollFactor(0).setDepth(DEPTH.hud + 1);
    this.barStar = this.add
      .image(0, 0, 'star')
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 3)
      .setDisplaySize(22, 22)
      .setVisible(false);
    this._ratio = -1;

    // ---------- 移动按钮 ----------
    this.btnLeft = this.makeHoldButton(104, 600, 72, 'icon-left');
    this.btnRight = this.makeHoldButton(276, 600, 72, 'icon-right');
    this.btnJump = this.makeHoldButton(GAME_WIDTH - 110, 586, 84, 'icon-jump', 'ui-btn-hot');
    this.btnMagic = this.makeHoldButton(GAME_WIDTH - 300, 600, 70, 'icon-magic', 'ui-btn-yellow');

    this.btnLeft.onDown = () => {
      this.touch.left = true;
      this.gs.touch.left = true;
    };
    this.btnLeft.onUp = () => {
      this.touch.left = false;
      this.gs.touch.left = false;
    };
    this.btnRight.onDown = () => {
      this.touch.right = true;
      this.gs.touch.right = true;
    };
    this.btnRight.onUp = () => {
      this.touch.right = false;
      this.gs.touch.right = false;
    };
    this.btnJump.onDown = () => {
      this.touch.jump = true;
      this.gs.touch.jumpHeld = true;
      this.gs.onJumpDown();
    };
    this.btnJump.onUp = () => {
      this.touch.jump = false;
      this.gs.touch.jumpHeld = false;
    };
    this.btnMagic.onDown = () => {
      this.gs.onMagicDown();
    };
    this.btnMagic.onUp = () => {};

    // ---------- 提示条（羊皮纸卷轴）---------
    this.scrollBody = this.add.image(0, 0, 'scroll-body').setOrigin(0.5);
    this.scrollLeft = this.add.image(0, 0, 'scroll-roll').setOrigin(0.5).setFlipX(true);
    this.scrollRight = this.add.image(0, 0, 'scroll-roll').setOrigin(0.5);
    this.hintText = this.add
      .text(0, -1, '', {
        fontFamily: '"Georgia", "Songti SC", "STSong", serif',
        fontSize: 30,
        color: '#4a3520',
        fontStyle: 'bold',
        align: 'center',
        wordWrap: { width: 560 },
        lineSpacing: 4,
      })
      .setOrigin(0.5);
    this.scrollGroup = this.add
      .container(GAME_WIDTH / 2, 76, [this.scrollBody, this.scrollLeft, this.scrollRight, this.hintText])
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 4)
      .setAlpha(0);
    this._layoutScroll(620);

    // ---------- 对话气泡 ----------
    this.speechBg = this.add
      .nineslice(GAME_WIDTH / 2, 268, 'ui-panel-light', undefined, 720, 110, 24, 24, 24, 24)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 3)
      .setAlpha(0);
    this.speechText = this.add
      .text(GAME_WIDTH / 2, 268, '', {
        fontFamily: FONT,
        fontSize: 32,
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: 660 },
        lineSpacing: 6,
      })
      .setScrollFactor(0)
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 4)
      .setAlpha(0);

    // ---------- 关卡标题 ----------
    this.bannerText = this.add
      .text(GAME_WIDTH / 2, 300, '', {
        fontFamily: FONT,
        fontSize: 64,
        color: '#ffffff',
        fontStyle: 'bold',
        stroke: '#1b4a6b',
        strokeThickness: 10,
        align: 'center',
      })
      .setScrollFactor(0)
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 5)
      .setAlpha(0);

    this.ready = true;
    this.setStats(this.gs.lives, this.gs.snowflakeCount, this.gs.crystalCount);

    this.events.on('shutdown', () => {
      this.ready = false;
    });
  }

  makeHoldButton(x, y, r, iconKey, texKey = 'ui-btn') {
    const btn = makeRoundButton(this, x, y, r, iconKey, { texKey });
    btn.img.setScrollFactor(0).setDepth(DEPTH.hud);
    btn.icon.setScrollFactor(0).setDepth(DEPTH.hud + 1).setDisplaySize(r * 1.05, r * 1.05);
    btn.zone.setScrollFactor(0).setDepth(DEPTH.hud + 2);
    btn.onDown = () => {};
    btn.onUp = () => {};
    let activeId = null;

    btn.zone.on('pointerdown', (pointer) => {
      activeId = pointer.id;
      btn.img.setTexture(texKey === 'ui-btn' ? 'ui-btn-hot' : texKey);
      btn.onDown();
    });

    const release = (pointer) => {
      if (!pointer || pointer.id === activeId || activeId === null) {
        activeId = null;
        btn.img.setDisplaySize(r * 2, r * 2);
        btn.img.setTexture(texKey);
        btn.onUp();
      }
    };
    btn.zone.on('pointerup', release);
    btn.zone.on('pointerout', release);
    this.input.on('pointerup', release);
    return btn;
  }

  // ---------------------------------------------------------------- 对外接口
  _layoutScroll(w) {
    const bodyW = w - 74;
    this.scrollBody.setDisplaySize(bodyW, 88);
    this.scrollLeft.setPosition(-w / 2 + 24, 0).setDisplaySize(46, 104);
    this.scrollRight.setPosition(w / 2 - 24, 0).setDisplaySize(46, 104);
  }

  drawProgress(ratio) {
    const x0 = 30;
    const x1 = GAME_WIDTH - 30;
    const w = x1 - x0;
    const y = GAME_HEIGHT - 20;
    const h = 14;
    const gph = this.barGraphics;
    gph.clear();
    gph.fillStyle(0x2a0d3d, 0.5);
    gph.fillRoundedRect(x0, y - h / 2 + 2, w, h, h / 2);
    gph.fillStyle(0x6a2c7a, 0.42);
    gph.fillRoundedRect(x0, y - h / 2, w, h, h / 2);
    gph.lineStyle(2, 0xd8b9ff, 0.35);
    gph.strokeRoundedRect(x0, y - h / 2, w, h, h / 2);

    const fillW = Math.max(8, w * ratio);
    const steps = 20;
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const c1 = 0x8b3fd0;
      const c2 = 0xf05da8;
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(c1),
        Phaser.Display.Color.IntegerToColor(c2),
        steps,
        i
      );
      gph.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 0.95);
      gph.fillRoundedRect(x0 + (fillW * t), y - h / 2 + 1, Math.max(2, fillW / steps + 1), h - 2, 4);
    }
    gph.fillStyle(0xffffff, 0.45);
    gph.fillRoundedRect(x0 + 4, y - h / 2 + 3, Math.max(4, fillW - 8), 4, 2);

    // 进度标记
    const mx = x0 + fillW;
    gph.fillStyle(0xffe9a8, 0.9);
    gph.fillCircle(mx, y, 17);
    gph.fillStyle(0x8b3fd0, 1);
    gph.fillCircle(mx, y, 13);
    this.barStar.setVisible(true).setPosition(mx, y);
  }

  update() {
    if (!this.ready || !this.gs || !this.gs.level || !this.gs.player) return;
    const start = 380;
    const end = this.gs.level.width - 260;
    const ratio = Phaser.Math.Clamp((this.gs.player.x - start) / Math.max(1, end - start), 0, 1);
    if (Math.abs(ratio - this._ratio) < 0.002) return;
    this._ratio = ratio;
    this.drawProgress(ratio);
  }

  setStats(lives, flakes, crystals) {
    this._stats = { lives, flakes, crystals };
    if (!this.ready) return;
    this.heartIcons.forEach((h, i) => {
      h.setAlpha(i < lives ? 1 : 0.16);
      h.setDisplaySize(i < lives ? 38 : 32, i < lives ? 34 : 28);
    });
    this.flakeText.setText(String(flakes));
    this.crystalText.setText(String(crystals));
  }

  pulse(kind) {
    if (!this.ready) return;
    const target = kind === 'crystal' ? this.pillCrystal.icon : this.pillFlake.icon;
    this.tweens.add({ targets: target, scale: target.scale * 1.3, duration: 160, yoyo: true });
  }

  flashHurt() {
    if (!this.ready) return;
    const r = this.add
      .rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0xff5577, 0.35)
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(DEPTH.hud + 6);
    this.tweens.add({ targets: r, alpha: 0, duration: 500, onComplete: () => r.destroy() });
    this.heartIcons.forEach((h) => this.tweens.add({ targets: h, scale: 0.85, duration: 140, yoyo: true }));
  }

  showHint(text, duration = 2600) {
    this._hint = { text, duration };
    if (!this.ready) return;
    this.hintText.setText(text);
    const w = Math.min(880, Math.max(470, this.hintText.width + 200));
    this.hintText.setWordWrapWidth(w - 150);
    this._layoutScroll(w);
    this.scrollGroup.setAlpha(1).setScale(1);
    this.scrollGroup.setScale(0.94);
    this.tweens.add({ targets: this.scrollGroup, scale: 1, duration: 240, ease: 'Back.easeOut' });
    if (this._hintTimer) this._hintTimer.remove();
    this._hintTimer = this.time.delayedCall(duration, () => {
      this.tweens.add({ targets: this.scrollGroup, alpha: 0, duration: 300 });
    });
  }

  showSpeech(text, duration = 3600) {
    this._speech = { text, duration };
    if (!this.ready) return;
    this.speechText.setText(text);
    const w = Math.min(1000, Math.max(420, this.speechText.width + 80));
    const h = this.speechText.height + 56;
    this.speechBg.setSize(w, h);
    this.speechBg.setAlpha(0.95);
    this.speechText.setAlpha(1);
    if (this._speechTimer) this._speechTimer.remove();
    this._speechTimer = this.time.delayedCall(duration, () => {
      this.tweens.add({ targets: [this.speechBg, this.speechText], alpha: 0, duration: 300 });
    });
  }

  showBanner(title, sub) {
    this._banner = { title, sub };
    if (!this.ready) return;
    this.bannerText.setText(`${title}\n${sub ? '· ' + sub + ' ·' : ''}`);
    this.bannerText.setFontSize(58);
    this.bannerText.setAlpha(0);
    this.bannerText.setScale(0.8);
    this.tweens.add({ targets: this.bannerText, alpha: 1, scale: 1, duration: 420, ease: 'Back.easeOut' });
    this.time.delayedCall(1700, () => {
      this.tweens.add({ targets: this.bannerText, alpha: 0, duration: 400 });
    });
  }
}
