import { stage, slab } from './Atmosphere.js';
import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import {
  Snowman,
  IceSprite,
  Snowball,
  Icicle,
  StormCloud,
  ensureBurstEmitter,
  burst,
} from '../objects/Enemy.js';
import { getSfx } from '../systems/Audio.js';

/**
 * 关卡构建器：把 levels.js 的数据变成场景对象。
 * 地形用「不可见静态碰撞体 + 无缝 TileSprite 贴图」组合，
 * 这样任意宽高的平台都不会出现贴图变形。
 */
export default class LevelBuilder {
  constructor(scene, level) {
    this.scene = scene;
    this.level = level;
    this.solids = [];
    this.enemies = [];
    this.hazards = [];
    this.items = [];
    this.checkpoints = [];
    this.switches = [];
    this.gates = [];
    this.breakables = [];
    this.npcs = [];
    this.animals = [];
    this.boss = null;
    ensureBurstEmitter(scene);
  }

  build() {
    this.buildBackdrop();
    this.buildPlatforms();
    this.buildMovers();
    this.buildDecor();
    this.buildItems();
    this.buildEnemies();
    this.buildHazards();
    this.buildCheckpoints();
    this.buildSwitches();
    this.buildGates();
    this.buildBreakables();
    this.buildNpcs();
    this.buildAnimals();
    this.buildGoal();
    this.buildBoss();

    return {
      solids: this.solids,
      enemies: this.enemies,
      hazards: this.hazards,
      items: this.items,
      checkpoints: this.checkpoints,
      switches: this.switches,
      gates: this.gates,
      breakables: this.breakables,
      npcs: this.npcs,
      animals: this.animals,
      boss: this.boss,
    };
  }

  // ---------------------------------------------------------------- 背景
  buildBackdrop() {
    stage(this.scene);
  }

  makePlatformView(x, y, w, h, style, alpha = 1) {
    return slab(this.scene, x, y, w, h, style, alpha);
  }

  buildMovers() {
    const s = this.scene;
    this.movers = (this.level.movers || []).map((p) => {
      const view = this.makePlatformView(p.x, p.y, p.w, p.h, p.style);
      const platform = s.add.rectangle(p.x + p.w / 2, p.y + p.h / 2, p.w, p.h, 0, 0);
      s.physics.add.existing(platform);
      const b = platform.body;
      b.setAllowGravity(false).setImmovable(true);
      b.checkCollision.left = b.checkCollision.right = b.checkCollision.down = false;
      const dx = p.to.x - p.x,
        dy = p.to.y - p.y;
      return { platform, view, p, dx, dy, dir: 1, length: Math.hypot(dx, dy) };
    });
  }
  move() {
    for (const m of this.movers) {
      const { platform: o, p, view, dx, dy, length } = m;
      const x = o.x - p.w / 2,
        y = o.y - p.h / 2;
      const a = ((x - p.x) * dx + (y - p.y) * dy) / (length * length);
      if (a >= 1) m.dir = -1;
      if (a <= 0) m.dir = 1;
      o.body.setVelocity((dx * m.dir * p.speed) / length, (dy * m.dir * p.speed) / length);
      view.setPosition(x, y - 14);
    }
  }

  buildPlatforms() {
    const s = this.scene;
    this.solidGroup = s.physics.add.staticGroup();

    for (const p of this.level.platforms) {
      const body = this.solidGroup
        .create(p.x + p.w / 2, p.y + p.h / 2, 'px')
        .setVisible(false)
        .setDisplaySize(p.w, p.h);
      body.refreshBody();
      body.platformStyle = p.style || 'snow';
      body.platformRect = p;

      // 悬浮薄平台设为「单向平台」：只能从上方落下踩住，不会卡住孩子的头或侧面
      if (p.h <= 60) {
        body.body.checkCollision.left = false;
        body.body.checkCollision.right = false;
        body.body.checkCollision.down = false;
      }

      const view = this.makePlatformView(p.x, p.y, p.w, p.h, p.style || 'snow');
      this.solids.push({ rect: body, view, style: p.style || 'snow' });
    }
  }

  buildDecor() {
    const s = this.scene;
    const list = this.level.decor || [];
    list.forEach((d, i) => {
      const img = s.add
        .image(d.x, d.y + 4, d.type)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.decorBack + (i % 3));
      img.setScale(d.scale || 1).setAlpha(0.92);
      if (['forest-lamp', 'town-house'].includes(d.type)) {
        const light = s.add
          .image(d.x, d.y - img.displayHeight * 0.32, 'warm')
          .setDisplaySize(165, 120)
          .setTint(0xffb259)
          .setBlendMode('ADD')
          .setDepth(34);
        s.tweens.add({ targets: light, alpha: 0.32, duration: 1300 + i * 91, yoyo: true, repeat: -1 });
      }
    });
  }

  // ---------------------------------------------------------------- 收集物
  buildItems() {
    const s = this.scene;
    (this.level.items || []).forEach((it) => {
      let img;
      if (it.type === 'chest') img = s.add.image(it.x, it.y, 'chest-closed').setOrigin(0.5, 1);
      else if (it.type === 'heart') img = s.add.image(it.x, it.y, 'heart').setOrigin(0.5, 0.5);
      else img = s.add.image(it.x, it.y, it.type === 'crystal' ? 'crystal' : 'snowflake').setOrigin(0.5, 0.5);
      img.setDepth(DEPTH.items);

      const item = { type: it.type, image: img, x: it.x, y: it.y, collected: false, chestOpen: false };

      if (it.type === 'snowflake' || it.type === 'crystal') {
        s.tweens.add({
          targets: img,
          y: it.y - 9,
          duration: 700 + (it.x % 300),
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
        if (it.type === 'snowflake') {
          s.tweens.add({ targets: img, angle: 360, duration: 6000, repeat: -1 });
        } else {
          s.tweens.add({
            targets: img,
            angle: 12,
            duration: 1400,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      } else if (it.type === 'chest') {
        const glow = s.add
          .image(it.x, it.y - 30, 'glow')
          .setDepth(DEPTH.items - 1)
          .setAlpha(0.35);
        s.tweens.add({ targets: glow, alpha: 0.6, scale: 1.15, duration: 1200, yoyo: true, repeat: -1 });
        item.glow = glow;
      } else if (it.type === 'heart') {
        s.tweens.add({ targets: img, scale: 1.1, duration: 800, yoyo: true, repeat: -1 });
      }

      if (it.type === 'crystal') {
        const beam = s.add
          .image(it.x, it.y, 'glow')
          .setDisplaySize(112, 118)
          .setBlendMode('ADD')
          .setAlpha(0.52);
        const body = s.add.graphics().lineStyle(1.4, 0xe6ffff, 0.8);
        body.strokePoints(
          [
            { x: 0, y: -37 },
            { x: 27, y: 0 },
            { x: 0, y: 37 },
            { x: -27, y: 0 },
          ],
          true,
        );
        body.lineBetween(0, -59, 0, -42).lineBetween(0, 43, 0, 59);
        body.setPosition(it.x, it.y);
        item.beacon = s.add.container(0, -5, [beam, body]).setDepth(DEPTH.items - 1);
        s.tweens.add({ targets: item.beacon, alpha: 0.43, duration: 940, repeat: -1, yoyo: true });
      }
      this.items.push(item);
    });
  }

  // ---------------------------------------------------------------- 敌人
  supportY(x, refY = 660) {
    let best = null;
    for (const p of this.level.platforms) {
      if (x >= p.x - 10 && x <= p.x + p.w + 10 && p.y <= refY) {
        if (best === null || p.y > best) best = p.y;
      }
    }
    return best === null ? 630 : best;
  }

  buildEnemies() {
    const L = this.level;
    (L.enemies || []).forEach((e) => {
      if (e.type === 'snowman') {
        const feet = this.supportY(e.x);
        const floor = L.platforms.find((p) => p.h > 60 && e.x >= p.x && e.x <= p.x + p.w);
        if (!floor) return;
        const en = new Snowman(
          this.scene,
          {
            ...e,
            patrol: Math.max(10, Math.min(e.patrol, e.x - floor.x - 20, floor.x + floor.w - e.x - 20)),
          },
          feet,
        );
        this.scene.physics.add.collider(en.actor, this.solidGroup);
        this.enemies.push(en);
      } else {
        const en = new IceSprite(
          this.scene,
          { ...e, baseY: e.y !== undefined ? e.y : this.supportY(e.x) - 110 },
          630,
        );
        this.enemies.push(en);
      }
    });
  }

  buildHazards() {
    const L = this.level;
    (L.hazards || []).forEach((h) => {
      if (h.type === 'snowball') {
        const feet = this.supportY(h.x);
        const ball = new Snowball(this.scene, h, feet);
        this.scene.physics.add.collider(ball.actor, this.solidGroup);
        this.hazards.push(ball);
      } else if (h.type === 'icicle') {
        const ice = new Icicle(this.scene, h);
        this.scene.physics.add.collider(ice.actor, this.solidGroup, () => {
          ice.shatter();
        });
        this.hazards.push(ice);
      }
    });
  }

  buildCheckpoints() {
    const L = this.level;
    (L.checkpoints || []).forEach((x, i) => {
      const feetY = this.supportY(x);
      const img = this.scene.add
        .image(x, feetY + 4, 'checkpoint-off')
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.props);
      const glow = this.scene.add
        .image(x, feetY - 90, 'glow')
        .setDepth(DEPTH.props - 1)
        .setAlpha(0);
      this.checkpoints.push({ x, y: feetY, image: img, glow, active: false, index: i });
    });
  }

  buildSwitches() {
    const s = this.scene;
    (this.level.switches || []).forEach((sw) => {
      const img = s.add.image(sw.x, sw.y, 'frozen-switch-off').setOrigin(0.5, 1).setDepth(DEPTH.props);
      const item = { ...sw, image: img, on: false };
      s.tweens.add({
        targets: img,
        y: sw.y - 3,
        duration: 900,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.switches.push(item);
    });
  }

  buildGates() {
    const s = this.scene;
    (this.level.gates || []).forEach((g) => {
      const view = this.makePlatformView(g.x, g.y, g.w, g.h, g.style || 'ice', 1);
      const body = this.solidGroup
        .create(g.x + g.w / 2, g.y + g.h / 2, 'px')
        .setVisible(false)
        .setDisplaySize(g.w, g.h);
      body.refreshBody();
      body.body.enable = false;
      view.setVisible(false);
      view.setAlpha(0);
      this.gates.push({ ...g, view, body, open: false });
    });
  }

  buildBreakables() {
    const s = this.scene;
    (this.level.breakables || []).forEach((b) => {
      const body = this.solidGroup
        .create(b.x + 42, b.y + 42, 'px')
        .setVisible(false)
        .setDisplaySize(84, 84);
      body.refreshBody();
      const img = s.add
        .image(b.x, b.y, 'ice-block')
        .setOrigin(0, 0)
        .setDepth(DEPTH.platform + 1);
      img.setDisplaySize(84, 84);
      this.breakables.push({ ...b, image: img, body, broken: false });
    });
  }

  buildNpcs() {
    const s = this.scene;
    (this.level.npcs || []).forEach((n) => {
      const feetY = this.supportY(n.x);
      const img = s.add
        .image(n.x, feetY + 2, `${n.type}-idle-0`)
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.props);
      if (n.type === 'anna') {
        img.setDisplaySize(113 * 1.0, 150 * 1.0);
      } else {
        img.setDisplaySize(71 * 1.0, 112 * 1.0);
      }
      const shadow = s.add
        .image(n.x, feetY + 2, 'glow')
        .setDepth(DEPTH.props - 1)
        .setAlpha(0.18);
      shadow.setDisplaySize(80, 24);
      this.npcs.push({ ...n, image: img, feetY, talked: false, bobT: Math.random() * 1000 });
    });
  }

  buildAnimals() {
    const s = this.scene;
    (this.level.animals || []).forEach((a) => {
      const feetY = this.supportY(a.x);
      const img = s.add
        .image(a.x, feetY + 2, 'bunny')
        .setOrigin(0.5, 1)
        .setDepth(DEPTH.props);
      const item = { x: a.x, feetY, image: img, vx: 0, hopT: 0, homeX: a.x };
      this.animals.push(item);
    });
  }

  buildGoal() {
    const s = this.scene;
    const x = this.level.goal;
    const feetY = this.supportY(x);
    const gate = s.add
      .image(x, feetY + 10, 'goal-gate')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.props + 2);
    gate.setDisplaySize(336, 300);
    const glow = s.add
      .image(x, feetY - 140, 'glow')
      .setDepth(DEPTH.props)
      .setAlpha(0.5);
    glow.setDisplaySize(360, 360);
    s.tweens.add({ targets: glow, alpha: 0.85, scale: 1.06, duration: 1600, yoyo: true, repeat: -1 });
    this.goal = { x, y: feetY - 150, gate, glow, open: false };
  }

  buildBoss() {
    if (!this.level.boss) return;
    this.boss = new StormCloud(this.scene, this.level.boss, 630);
  }

  // ---------------------------------------------------------------- 交互动作
  openGatesFor(id) {
    const opened = [];
    this.gates.forEach((g) => {
      if (g.open) return;
      if (g.requires && g.requires.every((r) => this.switches.find((s) => s.id === r && s.on))) {
        g.open = true;
        g.body.body.enable = true;
        g.view.setVisible(true);
        this.scene.tweens.add({ targets: g.view, alpha: 1, duration: 600 });
        opened.push(g);
      }
    });
    if (opened.length) {
      getSfx(this.scene.game).play('gate');
      opened.forEach((g) => burst(this.scene, g.x + g.w / 2, g.y, 'spark-gold', 14));
    }
    return opened;
  }

  activateSwitch(sw) {
    if (sw.on) return false;
    sw.on = true;
    sw.image.setTexture('frozen-switch-on');
    getSfx(this.scene.game).play('checkpoint');
    burst(this.scene, sw.x, sw.y - 40, 'spark-ice', 12);
    return true;
  }

  breakBlock(item) {
    if (item.broken) return;
    item.broken = true;
    item.body.body.enable = false;
    item.image.setVisible(false);
    burst(this.scene, item.x + 42, item.y, 'spark-ice', 18);
    getSfx(this.scene.game).play('shatter');
  }
}
