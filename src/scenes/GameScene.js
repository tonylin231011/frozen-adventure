import Phaser from 'phaser';
import { TUNING, DEPTH, GAME_WIDTH, GAME_HEIGHT } from '../config.js';
import LEVELS from '../data/levels.js';
import Player from '../objects/Player.js';
import LevelBuilder from '../systems/LevelBuilder.js';
import SaveManager from '../systems/SaveManager.js';
import { getSfx, getMusic } from '../systems/Audio.js';
import { burst } from '../objects/Enemy.js';

const MAGIC_VISUAL_LIFE = 380;

export default class GameScene extends Phaser.Scene {
  constructor() {
    super('Game');
  }

  init(data) {
    this.levelId = data.levelId || 1;
    this.level = LEVELS[this.levelId - 1];
    const assist = SaveManager.settings.assist;
    TUNING.coyoteTime = assist ? 190 : 130;
    TUNING.jumpBuffer = assist ? 210 : 150;
    TUNING.magicCooldown = assist ? 1150 : 1500;
    this.lives = TUNING.startLives;
    this.snowflakeCount = 0;
    this.crystalCount = 0;
    this.completed = false;
    this.magicCd = 0;
    this.hintIndex = 0;
    this.isPaused = false;
    this.touch = { left: false, right: false, jumpHeld: false };
    this.jumpQueued = false;
  }

  create() {
    const w = this.level.width;
    this.physics.world.setBounds(0, 0, w, GAME_HEIGHT + 200);
    this.physics.world.gravity.y = TUNING.gravity;

    // 场景重启（再玩一次 / 下一关）时清掉上一轮遗留的引用，避免用到已销毁的发射器
    this.burstEmitter = null;
    this.events.once('shutdown', () => {
      this.burstEmitter = null;
    });

    this.builder = new LevelBuilder(this, this.level);
    this.world = this.builder.build();

    this.player = new Player(this, 400, 630);
    this.player.onGround = true;

    // 碰撞
    this.physics.add.collider(this.player.actor, this.builder.solidGroup);
    this.world.enemies.forEach((e) => {
      this.physics.add.collider(e.actor, this.player.actor);
      this.physics.add.overlap(this.player.actor, e.actor, () => this.onEnemyTouch(e));
    });
    this.world.hazards.forEach((h) => {
      if (h.actor) {
        this.physics.add.overlap(this.player.actor, h.actor, () => this.onHazardTouch(h));
      }
    });

    // 摄像机
    this.cameras.main.setBounds(0, 0, w, GAME_HEIGHT);
    this.cameras.main.setBackgroundColor(this.level.sky[1]);
    this.cameras.main.startFollow(this.player.actor, false, 0.16, 0.16);
    this.cameras.main.setDeadzone(220, 400);
    this.cameras.main.fadeIn(350, 8, 24, 40);

    this.nextPlatformX = 0; // 冰平台管理
    this.icePlatforms = [];
    this.bossCores = [];
    this.bossDead = false;
    this.completed = false;

    // HUD
    this.scene.launch('Hud', { levelId: this.levelId });
    this.hud = this.scene.get('Hud');

    // 输入
    this.setupInput();

    // 音乐
    getMusic(this.game).play(this.level.bgm, this);

    // 开场提示
    this.time.delayedCall(600, () => {
      this.hud && this.hud.showBanner(this.level.name, '开始冒险');
    });
    this.time.delayedCall(2400, () => {
      if (this.hud) this.hud.showHint('向右移动，开始冒险吧！', 3000);
    });

    this.events.on('shutdown', this.shutdown, this);
  }

  shutdown() {
    this.scene.stop('Hud');
    this.icePlatforms.forEach((p) => p.destroy && p.destroy());
  }

  setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      A: 'A', D: 'D', W: 'W', SPACE: 'SPACE', J: 'J', K: 'K', ESC: 'ESC', P: 'P', ENTER: 'ENTER',
    });

    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-P', () => this.togglePause());
    this.input.keyboard.on('keydown-ENTER', () => {
      if (this.completed) this.gotoNext();
    });
  }

  /** HUD 调用 */
  onJumpDown() {
    this.jumpQueued = true;
  }

  onMagicDown() {
    this.castMagic();
  }

  togglePause() {
    if (this.completed) return;
    if (this.scene.isPaused('Game')) return;
    this.scene.pause();
    this.scene.launch('Pause', { levelId: this.levelId });
    getMusic(this.game).pause();
  }

  resumeFromPause() {
    this.scene.resume();
    getMusic(this.game).resume();
  }

  restartLevel() {
    this.scene.stop('Pause');
    this.scene.restart({ levelId: this.levelId });
    getMusic(this.game).stop();
  }

  gotoNext() {
    const next = Math.min(5, this.levelId + 1);
    this.scene.stop('Hud');
    this.scene.start('Game', { levelId: next });
  }

  gotoMap() {
    this.scene.stop('Hud');
    this.scene.stop('Pause');
    this.scene.start('WorldMap');
  }

  // ---------------------------------------------------------------- 主循环
  update(time, delta) {
    this.builder && this.builder.updateParallax();
    if (this.completed) {
      this.player.update(delta);
      return;
    }

    const dt = Math.min(delta, 50);

    // ------- 输入合并 -------
    const p = this.player;
    p.input.left = this.touch.left || this.cursors.left.isDown || this.keys.A.isDown;
    p.input.right = this.touch.right || this.cursors.right.isDown || this.keys.D.isDown;

    const jumpKeyDown = this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown;
    p.input.jumpHeld = this.touch.jumpHeld || jumpKeyDown;
    const jumpJust =
      this.jumpQueued ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.W) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE);
    p.input.jumpPressed = jumpJust;
    if (jumpJust) this.jumpQueued = false;
    if (Phaser.Input.Keyboard.JustDown(this.keys.J)) this.castMagic();

    // ------- 风区 -------
    let wind = 0;
    (this.level.wind || []).forEach((wz) => {
      if (p.x > wz.x0 && p.x < wz.x1) wind = wz.force;
    });
    p.windOffset = wind;

    p.update(dt);

    // 站在什么地面上（冰面判断）
    if (p.body.blocked.down) {
      const hit = this.builder.solidGroup.getChildren().find((c) => {
        const b = c.body;
        return (
          b &&
          Math.abs(b.bottom - p.feetY) < 8 &&
          p.x > b.left - 6 &&
          p.x < b.right + 6
        );
      });
      if (hit) p.standingStyle = hit.platformStyle || 'snow';
    }

    // ------- 视差 -------
    const cx = this.cameras.main.scrollX;
    if (this.builder.far) this.builder.far.setTilePosition(cx * 0.14, 40);
    if (this.builder.mid) this.builder.mid.setTilePosition(cx * 0.36, 0);

    // ------- 世界对象 -------
    this.world.enemies.forEach((e) => e.update(dt, time));
    this.world.hazards.forEach((h) => h.update(dt, p));
    if (this.world.boss) this.world.boss.update(dt, p);

    this.updateIcePlatforms(dt);
    this.updateBossIcicles(dt);

    // ------- 交互 -------
    this.checkItems();
    this.checkSwitches();
    this.checkCheckpoints();
    this.checkGoal();
    this.checkHints();
    this.checkNpcs();
    this.updateAnimals(dt);

    // ------- 掉出世界 -------
    if (p.feetY > GAME_HEIGHT + 120) this.onPlayerFall();

    this.magicCd = Math.max(0, this.magicCd - dt);
  }

  // ---------------------------------------------------------------- 交互判定
  onEnemyTouch(enemy) {
    if (!enemy || enemy.dead) return;
    const p = this.player;

    if (enemy.frozen) {
      enemy.shatter();
      this.addScore(1, 0);
      this.hud && this.hud.pulse('crystal');
      return;
    }

    const stomping = p.body.velocity.y > 40 && p.feetY < enemy.actor.y + 10;
    if (stomping) {
      enemy.shatter();
      p.body.setVelocityY(-470);
      this.snowflakeCount += 1;
      getSfx(this.game).play('stomp');
      this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
      this.cameras.main.shake(100, 0.004);
      return;
    }

    if (enemy.type === 'snowman' || enemy.type === 'icesprite') {
      this.damage(enemy.x);
    }
  }

  onHazardTouch(hazard) {
    if (!hazard || hazard.dead) return;
    this.damage(hazard.x);
  }

  damage(fromX) {
    if (this.player.invulnTimer > 0 || this.player.dead) return;
    const ok = this.player.hurt(fromX);
    if (!ok) return;
    this.lives -= 1;
    this.hud && this.hud.setStats(Math.max(0, this.lives), this.snowflakeCount, this.crystalCount);
    this.hud && this.hud.flashHurt();

    if (this.lives <= 0) {
      this.lives = TUNING.startLives;
      this.hud && this.hud.showHint('不要怕，回到检查点再来一次！', 2600);
      this.time.delayedCall(700, () => this.respawnToCheckpoint());
    }
  }

  onPlayerFall() {
    if (this.player.dead) return;
    this.lives -= 1;
    getSfx(this.game).play('hurt');
    this.hud && this.hud.setStats(Math.max(0, this.lives), this.snowflakeCount, this.crystalCount);
    if (this.lives <= 0) this.lives = TUNING.startLives;
    this.respawnToCheckpoint();
  }

  respawnToCheckpoint() {
    const p = this.player;
    p.dead = false;
    p.body.setVelocity(0, 0);
    p.invulnTimer = 1600;
    p.lockTimer = 0;
    p.castTimer = 0;
    const cp = this.checkpointPos || { x: 400, y: 630 };
    p.setFeetPosition(cp.x, cp.y - 2);
    this.cameras.main.flash(300, 210, 240, 255);
    this.cameras.main.fadeIn(280, 210, 240, 255);
    this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
  }

  addScore(flakes = 0, crystals = 0) {
    this.snowflakeCount += flakes;
    this.crystalCount += crystals;
    this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
  }

  checkItems() {
    const p = this.player;
    this.world.items.forEach((item) => {
      if (item.collected) return;
      const dx = Math.abs(p.x - item.x);
      const dy = Math.abs(p.feetY - 70 - item.y);
      if (dx > 56 || dy > 76) return;

      if (item.type === 'snowflake') {
        item.collected = true;
        item.image.setVisible(false);
        this.snowflakeCount += 1;
        getSfx(this.game).play('collect');
        burst(this, item.x, item.y, 'spark', 5);
        this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
      } else if (item.type === 'crystal') {
        item.collected = true;
        item.image.setVisible(false);
        this.crystalCount += 1;
        getSfx(this.game).play('crystal');
        burst(this, item.x, item.y, 'spark-ice', 14);
        this.hud && this.hud.pulse('crystal');
        this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
      } else if (item.type === 'heart') {
        item.collected = true;
        item.image.setVisible(false);
        if (this.lives < TUNING.maxLives) this.lives += 1;
        getSfx(this.game).play('reward');
        burst(this, item.x, item.y, 'spark-gold', 16);
        this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
      } else if (item.type === 'chest') {
        item.collected = true;
        item.chestOpen = true;
        item.image.setTexture('chest-open');
        if (item.glow) item.glow.setVisible(false);
        const bonus = 3;
        this.crystalCount += bonus;
        this.snowflakeCount += 5;
        getSfx(this.game).play('reward');
        burst(this, item.x, item.y - 40, 'spark-gold', 22);
        this.hud && this.hud.showHint(`宝箱！+${bonus} 冰晶`, 2000);
        this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
      }
    });
  }

  checkSwitches() {
    const p = this.player;
    this.world.switches.forEach((sw) => {
      if (sw.on) return;
      if (Math.abs(p.x - sw.x) < 62 && Math.abs(p.feetY - sw.y) < 120) {
        const activated = this.builder.activateSwitch(sw);
        if (activated) {
          const opened = this.builder.openGatesFor(sw.id);
          if (opened.length) this.hud && this.hud.showHint('桥升起来了！', 2400);
        }
      }
    });
  }

  checkCheckpoints() {
    this.world.checkpoints.forEach((cp) => {
      if (cp.active) return;
      if (Math.abs(this.player.x - cp.x) < 70) {
        cp.active = true;
        cp.image.setTexture('checkpoint-on');
        cp.glow.setAlpha(0.8);
        this.tweens.add({ targets: cp.glow, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
        getSfx(this.game).play('checkpoint');
        this.checkpointPos = { x: cp.x, y: cp.y };
        this.hud && this.hud.showHint('检查点已点亮', 1800);
      }
    });
  }

  checkGoal() {
    const g = this.builder.goal;
    if (!g) return;
    if (Math.abs(this.player.x - g.x) < 80) {
      if (this.level.boss && !this.bossDead) {
        if (!this._bossHintShown) {
          this._bossHintShown = true;
          this.hud && this.hud.showHint('先用魔法打败风暴云怪！', 3000);
        }
        return;
      }
      this.completeLevel();
    }
  }

  checkHints() {
    const hints = this.level.hints || [];
    while (this.hintIndex < hints.length && this.player.x > hints[this.hintIndex].x) {
      this.hud && this.hud.showHint(hints[this.hintIndex].text, 3600);
      this.hintIndex++;
    }
  }

  checkNpcs() {
    this.world.npcs.forEach((n) => {
      if (n.talked) return;
      if (Math.abs(this.player.x - n.x) < 150) {
        n.talked = true;
        this.hud && this.hud.showSpeech(n.text, 4200);
        getSfx(this.game).play('select');
        if (n.type === 'anna' || n.type === 'olaf') {
          n.image.setTexture(`${n.type}-idle-0`);
          this.tweens.add({ targets: n.image, scaleY: 1.06, duration: 500, yoyo: true, repeat: -1 });
        }
      }
    });
  }

  updateAnimals(dt) {
    this.world.animals.forEach((a) => {
      const dist = this.player.x - a.x;
      if (Math.abs(dist) < 150) {
        a.vx = dist > 0 ? -140 : 140;
        a.hopT = 1;
      } else {
        a.vx = 0;
      }
      if (a.vx !== 0) {
        a.x = Phaser.Math.Clamp(a.x + a.vx * dt / 1000, a.homeX - 220, a.homeX + 220);
        a.image.x = a.x;
        a.image.setFlipX(a.vx > 0);
        a.image.y = a.feetY + 2 + Math.abs(Math.sin((this.time.now + a.homeX) / 90)) * -10;
      } else {
        a.image.y = a.feetY + 2;
      }
    });
  }

  // ---------------------------------------------------------------- 魔法
  castMagic() {
    if (this.magicCd > 0 || this.completed || this.player.dead) return;
    this.magicCd = TUNING.magicCooldown;
    this.player.startCast();
    getSfx(this.game).play('magic');

    const p = this.player;
    const dir = p.facing;
    const ox = p.x + dir * 46;
    const oy = p.feetY - 66;

    // 视觉：扩散冰波 + 粒子
    const wave = this.add.image(ox, oy, 'glow').setDepth(DEPTH.enemyFx || DEPTH.particles);
    wave.setTint(0x66ccff);
    wave.setBlendMode(Phaser.BlendModes.ADD);
    wave.setDisplaySize(90, 90);
    wave.setRotation(0);
    this.tweens.add({
      targets: wave,
      displayWidth: TUNING.magicRangeX * 1.5,
      displayHeight: TUNING.magicRangeY * 1.4,
      alpha: { from: 0.85, to: 0 },
      duration: MAGIC_VISUAL_LIFE,
      ease: 'Cubic.easeOut',
      onComplete: () => wave.destroy(),
    });
    burst(this, ox + dir * 30, oy, 'spark-ice', 16);

    const box = {
      l: Math.min(p.x, p.x + dir * TUNING.magicRangeX) - 40,
      r: Math.max(p.x, p.x + dir * TUNING.magicRangeX) + 40,
      t: p.feetY - TUNING.magicRangeY - 40,
      b: p.feetY + 30,
    };

    // 冻结敌人
    this.world.enemies.forEach((e) => {
      if (e.dead || e.frozen) return;
      if (e.x > box.l && e.x < box.r && e.actor.y > box.t && e.actor.y < box.b) e.freeze();
    });

    // 机关 / 冰砖
    this.world.switches.forEach((sw) => {
      if (!sw.on && sw.x > box.l && sw.x < box.r && sw.y > box.t - 60 && sw.y < box.b + 60) {
        if (this.builder.activateSwitch(sw)) {
          const opened = this.builder.openGatesFor(sw.id);
          if (opened.length) this.hud && this.hud.showHint('桥升起来了！', 2400);
        }
      }
    });
    this.world.breakables.forEach((b) => {
      if (!b.broken && b.x > box.l - 40 && b.x < box.r + 40 && b.y > box.t && b.y < box.b + 60) {
        this.builder.breakBlock(b);
      }
    });

    // Boss
    if (this.world.boss && !this.world.boss.dead) {
      const b = this.world.boss;
      if (Math.abs(b.x - p.x) < TUNING.magicRangeX + 120 && Math.abs(b.actor.y - p.feetY) < 260) b.hit();
    }

    // 造一块临时冰平台（叠台阶上高处的核心手段）
    this.spawnIcePlatform(p.x + dir * 108, p.feetY - 76);
  }

  spawnIcePlatform(cx, topY) {
    if (this.icePlatforms.length > 3) {
      const old = this.icePlatforms.shift();
      old.destroy();
    }

    const w = TUNING.icePlatformWidth;
    const h = TUNING.icePlatformHeight;
    const body = this.physics.add.staticImage(cx, topY + h / 2, 'px').setVisible(false);
    body.setDisplaySize(w, h);
    body.refreshBody();

    const gfx = this.add.graphics();
    gfx.fillStyle(0x0c2c44, 0.28);
    gfx.fillRoundedRect(-w / 2 + 2, 4, w, h, 10);
    gfx.fillStyle(0x7fd8ff, 0.92);
    gfx.fillRoundedRect(-w / 2, -3, w, h + 3, 10);
    gfx.fillStyle(0xd7f6ff, 0.95);
    gfx.fillRoundedRect(-w / 2 + 5, -3, w - 10, 8, 6);
    gfx.lineStyle(2, 0xcaf3ff, 0.9);
    gfx.strokeRoundedRect(-w / 2, -3, w, h + 3, 10);
    const halo = this.add
      .image(0, h / 2, 'glow')
      .setDisplaySize(w * 1.15, h * 2.6)
      .setAlpha(0.35)
      .setTint(0x9fe6ff);
    const view = this.add.container(cx, topY, [halo, gfx]).setDepth(DEPTH.icePlatform);
    view.setAlpha(0);
    view.setScale(0.6, 1);
    this.tweens.add({ targets: view, alpha: 1, scaleX: 1, duration: 220, ease: 'Back.easeOut' });
    burst(this, cx, topY + 6, 'spark-ice', 10);

    const collider = this.physics.add.collider(this.player.actor, body);
    const entry = {
      body,
      view,
      collider,
      destroy: () => {
        if (body && body.destroy) body.destroy();
        if (view && view.destroy) view.destroy();
        try {
          this.physics.world.removeCollider(collider);
        } catch (err) {
          /* ignore */
        }
      },
    };
    this.icePlatforms.push(entry);
    getSfx(this.game).play('ice-platform');

    this.time.delayedCall(TUNING.icePlatformLife, () => {
      if (!entry.view.active) return;
      this.tweens.add({
        targets: entry.view,
        alpha: 0,
        duration: 300,
        onComplete: () => {
          entry.destroy();
          this.icePlatforms = this.icePlatforms.filter((e) => e !== entry);
        },
      });
    });
  }

  updateIcePlatforms() {
    /* 生命周期由 delayedCall 处理 */
  }

  // ---------------------------------------------------------------- 首领
  spawnBossIcicle(x, y) {
    const body = this.physics.add.image(x, y, 'icicle').setDepth(DEPTH.enemies + 2);
    body.setOrigin(0.5, 0);
    body.setDisplaySize(40, 120);
    body.body.setAllowGravity(true);
    body.body.setSize(34, 110);
    body.setAlpha(0);
    this.tweens.add({ targets: body, alpha: 1, duration: 200 });
    this.physics.add.collider(body, this.builder.solidGroup, () => {
      burst(this, body.x, body.y + 100, 'spark-ice', 10);
      getSfx(this.game).play('shatter', 120);
      body.destroy();
    });
    this.physics.add.overlap(this.player.actor, body, () => {
      this.damage(body.x);
      body.destroy();
    });
    if (!this.bossIcicles) this.bossIcicles = [];
    this.bossIcicles.push(body);
  }

  updateBossIcicles() {
    if (!this.bossIcicles) return;
    this.bossIcicles = this.bossIcicles.filter((b) => b.active);
  }

  onBossDefeated(x, y) {
    this.bossDead = true;
    this.hud && this.hud.showHint('魔法水晶出现了！去把它拿回来', 3200);
    const core = this.add.image(x, y + 60, 'magic-core').setDepth(DEPTH.items + 2);
    core.setDisplaySize(90, 90);
    this.tweens.add({ targets: core, y: y + 150, duration: 900, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: core, angle: 8, duration: 1200, yoyo: true, repeat: -1 });
    const glow = this.add.image(x, y + 150, 'glow').setDepth(DEPTH.items + 1).setAlpha(0.6);
    glow.setDisplaySize(200, 200);
    this.bossCores.push({ x, y: y + 150, image: core, glow, taken: false });
    this.time.addEvent({
      delay: 200,
      loop: true,
      callback: () => {
        const c = this.bossCores[0];
        if (!c || c.taken) return;
        if (Math.abs(this.player.x - c.image.x) < 70 && Math.abs(this.player.feetY - 70 - c.image.y) < 90) {
          c.taken = true;
          c.image.setVisible(false);
          c.glow.setVisible(false);
          getSfx(this.game).play('reward');
          burst(this, c.image.x, c.image.y, 'spark-gold', 24);
          this.crystalCount += 5;
          this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
          this.completeLevel(true);
        }
      },
    });
  }

  // ---------------------------------------------------------------- 过关
  completeLevel(isFinal = false) {
    if (this.completed) return;
    this.completed = true;
    this.player.setVictory();
    getSfx(this.game).play('levelclear');
    const g = this.builder.goal;
    if (g) {
      g.gate.setTexture('goal-gate-open');
      g.gate.setDisplaySize(336, 300);
    }
    burst(this, this.player.x, this.player.feetY - 100, 'spark-gold', 30);
    this.cameras.main.flash(400, 255, 255, 255);
    this.cameras.main.zoomTo(1.15, 900, 'Sine.easeInOut');

    SaveManager.completeLevel(this.levelId, {
      crystals: this.crystalCount,
      snowflakes: this.snowflakeCount,
    });

    this.time.delayedCall(1200, () => {
      this.scene.pause();
      this.scene.stop('Hud');
      this.scene.launch('LevelComplete', {
        levelId: this.levelId,
        crystals: this.crystalCount,
        snowflakes: this.snowflakeCount,
        isFinal,
      });
    });
  }
}
