import Phaser from 'phaser';
import { GAME_WIDTH, GAME_HEIGHT, DEPTH } from '../config.js';
import { Snowman, IceSprite, Snowball, Icicle, StormCloud, ensureBurstEmitter, burst } from '../objects/Enemy.js';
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
    const s = this.scene;
    const L = this.level;

    this.sky = s.add.graphics().setDepth(DEPTH.sky).setScrollFactor(0);
    this.sky.fillGradientStyle(
      Phaser.Display.Color.HexStringToColor(L.sky[0]).color,
      Phaser.Display.Color.HexStringToColor(L.sky[0]).color,
      Phaser.Display.Color.HexStringToColor(L.sky[1]).color,
      Phaser.Display.Color.HexStringToColor(L.sky[1]).color,
      1
    );
    this.sky.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);

    // 星空
    this.starLayer = s.add.graphics().setDepth(DEPTH.sky + 1).setScrollFactor(0);
    const rnd = new Phaser.Math.RandomDataGenerator([`frozen-${L.id}`]);
    for (let i = 0; i < 110; i++) {
      const x = rnd.between(0, GAME_WIDTH);
      const y = rnd.between(0, 430);
      this.starLayer.fillStyle(0xffffff, rnd.realInRange(0.2, 0.95));
      this.starLayer.fillCircle(x, y, rnd.realInRange(0.7, 2.1));
    }

    // 远景：整屏画面 + 极慢视差
    this.farScale = Math.max(GAME_WIDTH / 1536, GAME_HEIGHT / 864);
    this.far = s.add
      .tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, L.bg.far)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.parallaxFar)
      .setTileScale(this.farScale)
      .setTint(0xd8e4ff);

    // 中景：无缝条带（镜面拼接），压暗后退，形成层次
    const midKey = L.bg.mid.replace('-mid', '-midband');
    const midTex = s.textures.exists(midKey) ? midKey : L.bg.mid;
    const midSrcH = s.textures.get(midTex).getSourceImage().height;
    this.midScale = 0.42;
    const bandH = Math.round(midSrcH * this.midScale);
    this.mid = s.add
      .tileSprite(0, GAME_HEIGHT - 36 - bandH, GAME_WIDTH, bandH, midTex)
      .setOrigin(0, 0)
      .setScrollFactor(0)
      .setDepth(DEPTH.parallaxMid)
      .setTileScale(this.midScale)
      .setTint(0xc3d2e8);

    // 地面附近的柔光雾
    this.mist = s.add.graphics().setDepth(DEPTH.parallaxMid + 1).setScrollFactor(0);
    this.mist.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, 0, 0, 0.1, 0.1);
    this.mist.fillRect(0, GAME_HEIGHT - 200, GAME_WIDTH, 200);

    // 中景条带底部渐隐，避免出现硬切边
    const bandBottom = GAME_HEIGHT - 36;
    this.midFade = s.add.graphics().setDepth(DEPTH.parallaxMid + 1).setScrollFactor(0);
    this.midFade.fillGradientStyle(0xffffff, 0xffffff, 0xffffff, 0xffffff, 0, 0, 0.55, 0.55);
    this.midFade.fillRect(0, bandBottom - 64, GAME_WIDTH, 64);
  }

  updateParallax() {
    const cam = this.scene.cameras.main;
    if (this.far) this.far.tilePositionX = (cam.scrollX * 0.06) / this.farScale;
    if (this.mid) this.mid.tilePositionX = (cam.scrollX * 0.26) / this.midScale;
  }

  // ---------------------------------------------------------------- 地形外观
  makePlatformView(x, y, w, h, style, alpha = 1) {
    const s = this.scene;
    const gg = s.add.graphics();
    const P = {
      snow: { a: 0xd6efff, b: 0x94c8e8, c: 0x5489b8, cap: 0xffffff, shade: 0x8fbcd8 },
      ice: { a: 0xcbeeff, b: 0x86c6e8, c: 0x4a87b4, cap: 0xf4fcff, shade: 0x7fb4d2 },
      wood: { a: 0xd6a071, b: 0xa9703f, c: 0x6a4426, cap: 0xffffff, shade: 0xa9c0d2 },
      stone: { a: 0xd2dde8, b: 0x9fb1c4, c: 0x6b7d93, cap: 0xffffff, shade: 0xa6b8c9 },
    }[style] || { a: 0xd6efff, b: 0x94c8e8, c: 0x5489b8, cap: 0xffffff, shade: 0x8fbcd8 };

    // 主体：自上而下的冷色分层（模拟冰体受光）
    const bands = 7;
    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      const col = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.IntegerToColor(P.a),
        Phaser.Display.Color.IntegerToColor(P.c),
        bands - 1,
        i
      );
      gg.fillStyle(Phaser.Display.Color.GetColor(col.r, col.g, col.b), 1);
      const top = 10 + (h - 12) * (i / bands);
      gg.fillRect(0, top, w, (h - 12) / bands + 1.5);
    }

    // 冰体斜切高光
    gg.fillStyle(0xffffff, 0.28);
    for (let x = 0; x < w; x += 120) {
      gg.fillTriangle(x + 10, h, x + 46, 26, x + 84, h);
    }
    gg.fillStyle(P.c, 0.5);
    gg.fillRect(0, h - 6, w, 6);

    // 雪帽：一排起伏的雪团 + 下方冷影
    gg.fillStyle(P.shade, 0.45);
    for (let x = -8; x < w + 16; x += 46) {
      gg.fillEllipse(x + 24, 13, 74, 16);
    }
    gg.fillStyle(P.cap, 1);
    gg.fillRect(0, 0, w, 11);
    for (let x = -8; x < w + 16; x += 46) {
      gg.fillEllipse(x + 24, 6, 66, 32);
    }
    gg.fillStyle(0xffffff, 0.85);
    for (let x = 4; x < w + 16; x += 92) {
      gg.fillEllipse(x + 20, 3, 44, 15);
    }

    // 轮廓
    gg.lineStyle(2, 0x3f7ba3, 0.35);
    gg.strokeRect(0, 0, w, h);

    const c = s.add.container(x, y, [gg]).setDepth(DEPTH.platform).setAlpha(alpha);
    c.platformSize = { w, h, style };

    // 悬浮平台下方的柔和投影，增强与背景的分离度
    if (h <= 60) {
      const sh = s.add
        .image(0, 0, 'glow')
        .setOrigin(0.5)
        .setTint(0x2f5f86)
        .setAlpha(0.18)
        .setDisplaySize(w * 1.05, 46)
        .setDepth(DEPTH.platform - 1);
      const sc = s.add.container(x + w / 2, y + h + 12, [sh]).setDepth(DEPTH.platform - 1);
      c.shadow = sc;
    }
    return c;
  }

  // ---------------------------------------------------------------- 地形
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
      const img = s.add.image(d.x, d.y + 4, d.type).setOrigin(0.5, 1).setDepth(DEPTH.decorBack + (i % 3));
      img.setScale(d.scale || 1);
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
          s.tweens.add({ targets: img, angle: 12, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
        }
      } else if (it.type === 'chest') {
        const glow = s.add.image(it.x, it.y - 30, 'glow').setDepth(DEPTH.items - 1).setAlpha(0.35);
        s.tweens.add({ targets: glow, alpha: 0.6, scale: 1.15, duration: 1200, yoyo: true, repeat: -1 });
        item.glow = glow;
      } else if (it.type === 'heart') {
        s.tweens.add({ targets: img, scale: 1.1, duration: 800, yoyo: true, repeat: -1 });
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
        const en = new Snowman(this.scene, e, feet);
        this.scene.physics.add.collider(en.actor, this.solidGroup);
        this.enemies.push(en);
      } else {
        const en = new IceSprite(this.scene, { ...e, baseY: e.y !== undefined ? e.y : this.supportY(e.x) - 110 }, 630);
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
      const glow = this.scene.add.image(x, feetY - 90, 'glow').setDepth(DEPTH.props - 1).setAlpha(0);
      this.checkpoints.push({ x, y: feetY, image: img, glow, active: false, index: i });
    });
  }

  buildSwitches() {
    const s = this.scene;
    (this.level.switches || []).forEach((sw) => {
      const img = s.add.image(sw.x, sw.y, 'frozen-switch-off').setOrigin(0.5, 1).setDepth(DEPTH.props);
      const item = { ...sw, image: img, on: false };
      s.tweens.add({ targets: img, y: sw.y - 3, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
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
      body.enable = false;
      view.setVisible(false);
      view.setAlpha(0);
      this.gates.push({ ...g, view, body, open: false });
    });
  }

  buildBreakables() {
    const s = this.scene;
    (this.level.breakables || []).forEach((b) => {
      const body = this.solidGroup.create(b.x + 42, b.y, 'px').setVisible(false).setDisplaySize(84, 84);
      body.refreshBody();
      const img = s.add.image(b.x, b.y, 'ice-block').setOrigin(0, 0).setDepth(DEPTH.platform + 1);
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
      const shadow = s.add.image(n.x, feetY + 2, 'glow').setDepth(DEPTH.props - 1).setAlpha(0.18);
      shadow.setDisplaySize(80, 24);
      this.npcs.push({ ...n, image: img, feetY, talked: false, bobT: Math.random() * 1000 });
    });
  }

  buildAnimals() {
    const s = this.scene;
    (this.level.animals || []).forEach((a) => {
      const feetY = this.supportY(a.x);
      const img = s.add.image(a.x, feetY + 2, 'bunny').setOrigin(0.5, 1).setDepth(DEPTH.props);
      const item = { x: a.x, feetY, image: img, vx: 0, hopT: 0, homeX: a.x };
      this.animals.push(item);
    });
  }

  buildGoal() {
    const s = this.scene;
    const x = this.level.goal;
    const feetY = this.supportY(x);
    const gate = s.add.image(x, feetY + 10, 'goal-gate').setOrigin(0.5, 1).setDepth(DEPTH.props + 2);
    gate.setDisplaySize(336, 300);
    const glow = s.add.image(x, feetY - 140, 'glow').setDepth(DEPTH.props).setAlpha(0.5);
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
        g.body.enable = true;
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
    item.body.enable = false;
    item.image.setVisible(false);
    burst(this.scene, item.x + 42, item.y, 'spark-ice', 18);
    getSfx(this.scene.game).play('shatter');
  }
}
