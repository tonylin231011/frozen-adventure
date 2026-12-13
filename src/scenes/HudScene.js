import Phaser from 'phaser';
import { label, button, frame, rule, gold, ice, white, serif, names, missions, par } from '../ui/Aurora.js';
import { TUNING } from '../config.js';
import save from '../systems/SaveManager.js';
export default class HudScene extends Phaser.Scene {
  constructor() {
    super('Hud');
  }
  create({ levelId }) {
    const s = (this.gameplay = this.scene.get('Game'));
    this.touchMode = this.sys.game.device.input.touch || window.matchMedia('(pointer:coarse)').matches;
    frame(this, 157, 52, 262, 70, 0.81);
    this.hearts = Array.from({ length: 5 }, (_, i) =>
      this.add.image(59 + 36 * i, 42, 'heart').setDisplaySize(32, 29),
    );
    this.combo = label(this, 267, 43, '', 19, gold, undefined, 1);
    this.add.rectangle(157, 70, 218, 5, 0x4d6980);
    this.meter = this.add.rectangle(48, 70, 218, 5, 0x76faff).setOrigin(0, 0.5);
    frame(this, 640, 48, 384, 62, 0.76);
    label(this, 473, 42, '0' + levelId + '   ' + names[levelId - 1], 20, white, undefined, 0);
    this.timer = label(this, 808, 42, '', 19, gold, undefined, 1);
    this.add.rectangle(640, 65, 334, 3, 0x507394);
    this.progress = this.add.rectangle(473, 65, 334, 3, 0xffdea5).setOrigin(0, 0.5);
    frame(this, 1079, 48, 201, 60, 0.79);
    this.add.image(1010, 48, 'snowflake').setDisplaySize(32, 35);
    this.flakes = label(this, 1030, 47, '0', 23, white, undefined, 0);
    this.gem = this.add.image(1108, 48, 'crystal').setDisplaySize(29, 37);
    this.crystals = label(this, 1130, 47, '0', 23, gold, undefined, 0);
    button(this, 1225, 48, 60, 'Ⅱ', () => s.togglePause(), false, 60, 24);
    this.setStats(s.lives, 0, 0);
    this.toast = this.add.container(640, 126).setVisible(false);
    this.message = label(this, 0, 0, '', 21, white);
    this.toast.add([frame(this, 0, 0, 640, 48, 0.81), this.message]);
    this.tipTimer = null;
    this.objective = label(this, 36, 116, '', 21, white, undefined, 0).setStroke('#092343', 4);
    this.boss = this.add.container(640, 122).setVisible(false);
    this.hp = this.add.rectangle(-172, 15, 344, 6, 0xff83ac).setOrigin(0, 0.5);
    this.boss.add([frame(this, 0, 0, 390, 64), label(this, 0, -7, '风 暴 之 心', 20, gold), this.hp]);
    this.flash = this.add.rectangle(640, 360, 1280, 720, 0xff264b, 0);
    this.skills = [];
    if (this.touchMode) this.controls();
    else {
      frame(this, 640, 681, 582, 49, 0.82);
      label(this, 485, 680, 'A D   移动      空格   跳跃', 18);
      this.skills.push(
        label(this, 730, 680, 'J    冰魔法', 18, ice),
        label(this, 855, 680, 'K    冲刺', 18, ice),
      );
    }
    this.banner = this.add.container(640, 235);
    this.banner.add([
      label(this, 0, -49, 'C H A P T E R     0 ' + levelId, 18, gold, serif),
      label(this, 0, 2, names[levelId - 1], 51, white, serif),
      rule(this, 0, 47, 308),
      label(this, 0, 82, s.trial ? '收集三枚高空冰晶，避开红色落点' : missions[levelId - 1], 22),
    ]);
    this.banner.iterate((o) => {
      if (o.setStroke) o.setStroke('#11294a', 3);
    });
    this.tweens.add({
      targets: this.banner,
      y: 196,
      delay: 1240,
      duration: 610,
      alpha: 0,
      ease: 'Sine.easeIn',
    });
  }
  controls() {
    const s = this.gameplay,
      held = new Map();
    const key = (x, y, r, str, action) => {
      const circle = this.add.circle(x, y, r, 0x031a34, 0.65).setStrokeStyle(2, 0xb5f5ff, 0.9);
      const l = label(this, x, y, str, action === 'jumpHeld' ? 30 : 25);
      this.add
        .zone(x, y, 2 * r + 12, 2 * r + 12)
        .setInteractive()
        .on('pointerdown', (p) => {
          if (!s.scene.isActive('Game')) return;
          held.set(p.id, { action, circle });
          circle.setFillStyle(0x20aace, 0.84);
          if (action === 'magic') s.onMagicDown();
          else if (action === 'dash') s.dashQueued = true;
          else {
            s.touch[action] = true;
            if (action === 'jumpHeld') s.onJumpDown();
          }
        });
      return l;
    };
    key(93, 607, 58, '◀', 'left');
    key(233, 607, 58, '▶', 'right');
    this.skills.push(key(986, 611, 53, '魔法', 'magic'), key(1088, 482, 50, '冲刺', 'dash'));
    key(1164, 609, 79, '跳跃', 'jumpHeld');
    const release = (p) => {
      const info = held.get(p.id);
      if (!info) return;
      held.delete(p.id);
      info.circle.setFillStyle(0x031a34, 0.65);
      if (info.action in s.touch) s.touch[info.action] = false;
    };
    this.input.on('pointerup', release).on('pointerupoutside', release);
    this.input.on('gameout', () => [...held.keys()].forEach((id) => release({ id })));
  }
  setStats(l, f, c) {
    this.hearts?.forEach((o, i) => o.setAlpha(i < l ? 1 : 0.18));
    this.flakes?.setText(f);
    this.crystals?.setText(c);
  }
  flashHurt() {
    this.flash.setAlpha(0.31);
    this.tweens.add({ targets: this.flash, alpha: 0, duration: 350 });
  }
  pulse() {
    this.tweens.add({ targets: this.gem, angle: 22, duration: 95, yoyo: true });
  }
  showSpeech(txt, d) {
    this.showHint(txt, d);
  }
  showHint(txt, d = 1800) {
    if (!this.toast?.active) return;
    this.tipTimer?.remove();
    this.message.setText(txt).setScale(1);
    this.message.setScale(Math.min(1, 602 / this.message.width));
    this.toast.setVisible(true);
    this.tipTimer = this.time.delayedCall(d, () => this.toast.setVisible(false));
  }
  update() {
    const s = this.gameplay;
    if (!s.scene.isActive('Game')) return;
    if (s.elapsed > 600 && this.banner.alpha > 0) this.banner.setVisible(false);
    const surge = s.surge > 0;
    this.combo.setText(surge ? (s.surge / 1000).toFixed(1) + 's' : '×' + s.chain);
    this.meter
      .setFillStyle(surge ? 0xffdb7d : 0x87fcff)
      .setScale(surge ? s.surge / 5000 : (s.chain % 8) / 8, 1);
    this.progress.setScale(Phaser.Math.Clamp(s.player.x / s.level.goal, 0, 1), 1);
    this.timer
      .setText((s.elapsed / 1000).toFixed(1) + ' / ' + par[s.levelId - 1] + ' s')
      .setColor(s.elapsed > par[s.levelId - 1] * 1000 ? '#ffc2bd' : gold);
    const sw = s.world.switches,
      active = sw.filter((a) => a.on).length;
    this.objective.setText(
      [
        s.trial ? '高空冰晶  ' + s.skyCrystals + ' / 3' : '',
        sw.length ? '祭坛  ' + active + ' / ' + sw.length : surge ? '极光爆发' : '',
      ]
        .filter(Boolean)
        .join('   '),
    );
    const b = s.world.boss;
    this.boss.setVisible(!!b && !b.dead && s.player.x > 3550);
    this.toast.y = this.boss.visible ? 192 : 126;
    if (b) this.hp.setScale(b.hp / b.maxHp, 1);
    this.skills.forEach((l, i) => {
      const cd = i ? s.dashCd : s.magicCd;
      l.setText(
        cd > 0
          ? (cd / 1000).toFixed(1) + 's'
          : this.touchMode
            ? ['魔法', '冲刺'][i]
            : ['J    冰魔法', 'K    冲刺'][i],
      ).setColor(cd > 0 ? '#a7b2ca' : ice);
    });
  }
}
