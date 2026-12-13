import { track, ripple, frost, reward } from '../systems/Atmosphere.js';
import { par } from '../ui/Aurora.js';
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
    this.trial = !assist;
    this.checkpointPos = null;
    this._bossHintShown = false;
    this.bossIcicles = [];
    this.elapsed = this.hits = this.maxChain = this.score = this.chain = this.chainTime = 0;
    this.surge = this.dashCd = this.dashing = 0;
    this.tapHold = 0;
    this.dashQueued = this.moving = false;
    this.skyCrystals = 0;
    this.stormClock = 3600;
    this.gateReminder = 0;
    this.hud = null;
    TUNING.coyoteTime = assist ? 190 : 130;
    TUNING.jumpBuffer = assist ? 210 : 150;
    TUNING.magicCooldown = assist ? 770 : 980;
    this.lives = this.trial ? 2 : TUNING.startLives;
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

    this.player = new Player(this, 166, 630);
    this.player.onGround = true;
    this.builder.movers.forEach((m) => this.physics.add.collider(this.player.actor, m.platform));
    if (this.trial) {
      this.world.enemies.forEach((e) => (e.speed *= 1.65));
      if (this.world.boss) this.world.boss.hp = this.world.boss.maxHp = 9;
    }

    // 碰撞
    this.physics.add.collider(this.player.actor, this.builder.solidGroup);
    this.world.enemies.forEach((e) => {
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
    this.cameras.main.setFollowOffset(-173, 0);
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
    getMusic(this.game).play(this.level.theme, this);

    this.events.once('shutdown', () => this.scene.stop('Hud'));
    this.time.delayedCall(1950, () => {
      if (!this.moving)
        this.hud.showHint(
          this.hud.touchMode ? '左侧移动，右侧跳跃、施法或冲刺' : '按 D 向右移动，空格跳跃，J 施法，K 冲刺',
          3400,
        );
    });
  }

  impact(ms, strength) {
    if (SaveManager.settings.shake) this.cameras.main.shake(ms, strength);
  }

  dash() {
    const p = this.player;
    if (this.dashCd || p.dead || p.lockTimer > 0) return;
    this.dashing = 183;
    this.dashDir = p.input.right ? 1 : p.input.left ? -1 : p.facing;
    this.dashCd = this.surge ? 380 : this.trial ? 1180 : 890;
    p.facing = this.dashDir;
    ripple(this, p.x, p.y, 109);
    getSfx(this.game).play('dash');
  }

  warnAt(x) {
    const warn = this.add.graphics({ x }).setDepth(81);
    warn.fillStyle(0xfe4a91, 0.21).fillRect(-26, 64, 52, 565);
    warn.lineStyle(2, 0xff98b7).lineBetween(0, 70, 0, 630);
    warn.fillStyle(0xff4478).fillTriangle(-18, 166, 18, 166, 0, 193);
    this.tweens.add({ targets: warn, alpha: 0.18, duration: 115, repeat: 2, yoyo: true });
    this.time.delayedCall(690, () => {
      warn.destroy();
      if (!this.bossDead && !this.completed) this.spawnBossIcicle(x, 65);
    });
  }

  setupInput() {
    this.cursors = this.input.keyboard.createCursorKeys();
    this.keys = this.input.keyboard.addKeys({
      A: 'A',
      D: 'D',
      W: 'W',
      SPACE: 'SPACE',
      J: 'J',
      K: 'K',
      SHIFT: 'SHIFT',
      ESC: 'ESC',
      P: 'P',
      ENTER: 'ENTER',
    });

    this.input.keyboard.on('keydown-ESC', () => this.togglePause());
    this.input.keyboard.on('keydown-P', () => this.togglePause());
  }

  /** HUD 调用 */
  onJumpDown() {
    this.tapHold = 118;
    this.jumpQueued = true;
  }

  onMagicDown() {
    this.castMagic();
  }

  togglePause() {
    if (this.completed || this.player.dead) return;
    if (this.scene.isPaused('Game')) return;
    this.touch = { left: false, right: false, jumpHeld: false };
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
    this.scene.stop('Hud');
    this.scene.restart({ levelId: this.levelId });
    getMusic(this.game).stop();
  }

  update(time, delta) {
    this.builder.move();
    if (this.completed || this.player.dead) {
      return;
    }

    const dt = Math.min(delta, 50);

    // ------- 输入合并 -------
    const p = this.player;
    p.input.left = this.touch.left || this.cursors.left.isDown || this.keys.A.isDown;
    p.input.right = this.touch.right || this.cursors.right.isDown || this.keys.D.isDown;

    const jumpKeyDown = this.cursors.up.isDown || this.keys.W.isDown || this.keys.SPACE.isDown;
    p.input.jumpHeld = this.touch.jumpHeld || jumpKeyDown || this.tapHold > 0;
    this.tapHold = Math.max(0, this.tapHold - dt);
    const jumpJust =
      this.jumpQueued ||
      Phaser.Input.Keyboard.JustDown(this.cursors.up) ||
      Phaser.Input.Keyboard.JustDown(this.keys.W) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SPACE);
    if (
      p.input.left ||
      p.input.right ||
      jumpJust ||
      this.keys.J.isDown ||
      this.keys.K.isDown ||
      this.dashQueued
    )
      this.moving = true;
    if (this.moving) this.elapsed += dt;
    this.gateReminder = Math.max(0, this.gateReminder - dt);
    if (this.moving && this.trial && p.x > 650 && this.levelId < 5) {
      this.stormClock -= dt;
      if (this.stormClock <= 0) {
        this.warnAt(p.x + Phaser.Math.Clamp(p.vx * 0.48, -206, 206));
        this.stormClock = 3800 - this.levelId * 340;
      }
    }
    for (const key of ['dashing', 'dashCd', 'surge', 'chainTime']) this[key] = Math.max(0, this[key] - dt);
    if (!this.chainTime) this.chain = 0;
    if (
      this.dashQueued ||
      Phaser.Input.Keyboard.JustDown(this.keys.K) ||
      Phaser.Input.Keyboard.JustDown(this.keys.SHIFT)
    )
      this.dash();
    this.dashQueued = false;
    p.input.jumpPressed = jumpJust;
    if (jumpJust) this.jumpQueued = false;
    if (Phaser.Input.Keyboard.JustDown(this.keys.J)) this.castMagic();

    // ------- 风区 -------
    let wind = 0;
    (this.level.wind || []).forEach((wz) => {
      if (p.x > wz.x0 && p.x < wz.x1) wind = wz.force;
    });
    p.windOffset = this.bossDead ? 0 : wind * (0.65 + 0.35 * Math.sin(time * 0.003));
    if (p.windOffset) getSfx(this.game).play('wind', 450);

    p.update(dt);
    if (this.dashing) {
      p.body.setMaxVelocity(1210, 800).setVelocity(1170 * this.dashDir, 0);
      p.visual.angle = this.dashDir * 12;
    } else {
      p.body.setMaxVelocity(TUNING.runSpeed * 1.3, TUNING.maxFallSpeed);
      p.visual.angle = 0;
    }
    track(this, dt);

    // 站在什么地面上（冰面判断）
    if (p.body.blocked.down) {
      const hit = this.builder.solidGroup.getChildren().find((c) => {
        const b = c.body;
        return b && b.enable && Math.abs(b.top - p.feetY) < 8 && p.x > b.left - 6 && p.x < b.right + 6;
      });
      if (hit) p.standingStyle = hit.platformStyle || 'snow';
    }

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

    if (enemy.frozen || this.dashing || this.surge) {
      ripple(this, enemy.x, enemy.actor.y, 110);
      reward(this, 1, 125);
      enemy.shatter();
      this.addScore(1, 0);
      this.hud && this.hud.pulse('crystal');
      return;
    }

    const stomping = p.body.velocity.y > 40 && p.feetY < enemy.actor.y + 10;
    if (stomping) {
      enemy.shatter();
      p.body.setVelocityY(-470);
      p.cut = true;
      reward(this, 1, 150);
      this.snowflakeCount += 1;
      getSfx(this.game).play('stomp');
      this.hud && this.hud.setStats(this.lives, this.snowflakeCount, this.crystalCount);
      this.impact(100, 0.004);
      return;
    }

    if (enemy.type === 'snowman' || enemy.type === 'icesprite') {
      this.damage(enemy.x);
    }
  }

  onHazardTouch(hazard) {
    if (!hazard || hazard.dead || hazard.frozenTimer || hazard.state === 'gone') return;
    if (this.dashing || this.surge) {
      if (hazard.shatter) hazard.shatter();
      else hazard.freeze();
      return;
    }
    this.damage(hazard.x);
  }

  damage(fromX) {
    if (this.dashing || this.surge || this.completed || this.player.invulnTimer > 0 || this.player.dead)
      return;
    const ok = this.player.hurt(fromX);
    if (!ok) return;
    this.lives -= 1;
    this.hits++;
    this.chain = 0;
    this.hud && this.hud.setStats(Math.max(0, this.lives), this.snowflakeCount, this.crystalCount);
    this.hud && this.hud.flashHurt();

    if (this.lives <= 0) this.knockout();
  }

  knockout() {
    this.player.dead = true;
    if (this.trial) {
      this.hud.showHint('试炼失败   ·   从本章起点重试');
      this.cameras.main.fadeOut(850, 3, 15, 29);
      this.time.delayedCall(930, () => this.restartLevel());
    } else {
      this.lives = TUNING.startLives;
      this.time.delayedCall(520, () => this.respawnToCheckpoint());
    }
  }

  onPlayerFall() {
    if (this.player.dead) return;
    this.lives -= 1;
    this.hits++;
    this.chain = 0;
    getSfx(this.game).play('hurt');
    this.hud && this.hud.setStats(Math.max(0, this.lives), this.snowflakeCount, this.crystalCount);
    if (this.lives <= 0) return this.knockout();
    this.respawnToCheckpoint();
  }

  respawnToCheckpoint() {
    const p = this.player;
    p.dead = false;
    p.body.setVelocity(0, 0);
    p.invulnTimer = 1600;
    p.lockTimer = 0;
    p.castTimer = 0;
    this.dashing = this.surge = 0;
    const cp = this.checkpointPos || { x: 166, y: 630 };
    p.setFeetPosition(cp.x, cp.y - 2);
    this.cameras.main.centerOn(cp.x + 176, 360);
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
      const magnet = this.surge && ['snowflake', 'crystal'].includes(item.type);
      if (dx > (magnet ? 164 : 56) || dy > (magnet ? 178 : 76)) return;
      reward(this, 1, item.type === 'snowflake' ? 25 : 100);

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
        this.skyCrystals++;
        item.beacon?.destroy();
        if (this.trial) {
          ripple(this, item.x, item.y, 172, 0xffe9ae);
          if (this.skyCrystals === 3) this.hud.showHint('三枚高空冰晶已集齐   ·   封印解除');
        }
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
      if (cp.active || (this.checkpointPos && cp.x < this.checkpointPos.x)) return;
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

  sealClosed() {
    if (!this.trial || this.skyCrystals >= 3) return false;
    if (!this.gateReminder) {
      const p = this.player;
      const left = this.world.items.filter((i) => !i.collected && i.type === 'crystal');
      left.sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x));
      const next = left[0];
      if (next)
        this.hud.showHint(
          (next.x < p.x ? '←  ' : '→  ') +
            '还需要 ' +
            (3 - this.skyCrystals) +
            ' 枚高空冰晶，最近一枚在' +
            (next.x < p.x ? '左' : '右') +
            '侧高台',
          2000,
        );
      this.gateReminder = 1600;
    }
    return true;
  }

  checkGoal() {
    const g = this.builder.goal;
    if (!g) return;
    if (Math.abs(this.player.x - g.x) < 80) {
      if (this.sealClosed()) return;
      const missing = this.world.switches.find((sw) => !sw.on);
      if (missing) {
        this.hud.showHint(
          '←  回头点亮祭坛  ·  距离 ' + Math.round((this.player.x - missing.x) / 10) + ' 米',
          1300,
        );
        return;
      }
      if (this.level.boss) {
        if (!this._bossHintShown) {
          this._bossHintShown = true;
          this.hud &&
            this.hud.showHint(
              this.bossDead ? '←  触碰风暴核心，带回极光' : '←  跳起施法，击破风暴之心',
              3000,
            );
        }
        return;
      }
      this.completeLevel();
    }
  }

  checkHints() {
    const tips = [
      [
        [590, '沿着雪花起跳，空中也可以冲刺'],
        [1250, '施法冻结敌人，再用冲刺击碎它'],
        [3050, '冲刺能穿过雪球，注意上方的冰柱'],
      ],
      [
        [670, '冰面会打滑，提前起跳'],
        [2920, '借移动浮冰翻过断崖'],
      ],
      [
        [1040, '跳起施法，唤醒高处的祭坛'],
        [2450, '魔法可以击碎挡路的冰砖'],
      ],
      [
        [500, '在跳跃顶点施法，落到新生的冰阶上'],
        [1650, '点亮两座祭坛才可通过出口'],
      ],
      [
        [2200, '风停时起跳，用冲刺横渡峡谷'],
        [3590, '跳起释放魔法，避开红色落点'],
      ],
    ][this.levelId - 1];
    if (this.hintIndex < tips.length && this.player.x > tips[this.hintIndex][0]) {
      const txt = tips[this.hintIndex++][1];
      if (!this.trial || this.levelId >= 3) this.hud.showHint(txt, 2050);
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
          this.tweens.add({
            targets: n.image,
            scaleY: n.image.scaleY * 1.06,
            duration: 500,
            yoyo: true,
            repeat: -1,
          });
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
        a.x = Phaser.Math.Clamp(a.x + (a.vx * dt) / 1000, a.homeX - 220, a.homeX + 220);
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
    if (!this.scene.isActive('Game') || this.magicCd > 0 || this.completed || this.player.dead) return;
    this.moving = true;
    this.magicCd = this.surge ? 490 : TUNING.magicCooldown;
    if (this.player.input.left) this.player.facing = -1;
    if (this.player.input.right) this.player.facing = 1;
    this.player.startCast();
    getSfx(this.game).play('magic');

    const p = this.player;
    const dir = p.facing;
    const ox = p.x + dir * 46;
    const oy = p.feetY - 66;

    frost(this, ox, oy + 56, dir);
    ripple(this, ox, oy, 172);
    for (const h of this.world.hazards) {
      if (Math.abs(h.x - ox) < 304 && Math.abs(h.actor.y - oy) < 175) {
        if (h.freeze) h.freeze();
        else h.shatter();
      }
    }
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
      if (Math.abs(b.x - p.x) < 410 && Math.abs(b.actor.y - oy) < 186) {
        b.hit();
        ripple(this, b.x, b.actor.y, 240, 0xffde7a);
      }
    }

    // 造一块临时冰平台（叠台阶上高处的核心手段）
    if (p.feetY > 166) this.spawnIcePlatform(p.x + dir * 125, p.onGround ? p.feetY - 82 : p.feetY + 16);
  }

  spawnIcePlatform(cx, topY) {
    if (this.icePlatforms.length >= 3) {
      const old = this.icePlatforms.shift();
      old.destroy();
    }

    const w = TUNING.icePlatformWidth;
    const h = TUNING.icePlatformHeight;
    const body = this.physics.add.staticImage(cx, topY + h / 2, 'px').setVisible(false);
    body.setDisplaySize(w, h);
    body.refreshBody();
    body.body.checkCollision.left = body.body.checkCollision.right = body.body.checkCollision.down = false;

    const gfx = this.add.graphics();
    gfx.fillStyle(0x0c2c44, 0.28);
    gfx.fillRoundedRect(-w / 2 + 2, 4, w, h, 10);
    gfx.fillStyle(0x7fd8ff, 0.92);
    gfx.fillRoundedRect(-w / 2, -3, w, h + 3, 10);
    for (let i = 0; i < 9; i++) {
      const u = -w / 2 + (i * w) / 9;
      const v = h + 6 + Math.random() * 23;
      gfx.fillStyle(0x8adfff, 0.86).fillTriangle(u, 12, u + w / 9, 12, u + 4, v);
      gfx.fillStyle(0xeaffff, 0.71).fillTriangle(u, 12, u + 8, 12, u + 4, v);
    }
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
    body.body.setSize(body.width * 0.72, body.height * 0.94);
    body.body.setVelocityY(338);
    body.setAlpha(0);
    this.tweens.add({ targets: body, alpha: 1, duration: 200 });
    const floor = this.physics.add.collider(body, this.builder.solidGroup, () => {
      burst(this, body.x, body.y + 100, 'spark-ice', 10);
      getSfx(this.game).play('shatter', 120);
      body.destroy();
    });
    const touch = this.physics.add.overlap(this.player.actor, body, () => {
      this.damage(body.x);
      body.destroy();
    });
    body.once('destroy', () => {
      if (this.physics?.world?.colliders) {
        this.physics.world.removeCollider(floor);
        this.physics.world.removeCollider(touch);
      }
    });
    this.bossIcicles.push(body);
  }

  updateBossIcicles() {
    if (!this.bossIcicles) return;
    this.bossIcicles = this.bossIcicles.filter((b) => {
      if (b.active && (this.bossDead || b.y > 790)) b.destroy();
      return b.active;
    });
  }

  onBossDefeated(x, y) {
    this.bossDead = true;
    this._bossHintShown = false;
    ripple(this, x, y, 640, 0xffdd88);
    getSfx(this.game).play('surge');
    this.hud && this.hud.showHint('魔法水晶出现了！去把它拿回来', 3200);
    const core = this.add.image(x, y + 60, 'magic-core').setDepth(DEPTH.items + 2);
    core.setDisplaySize(90, 90);
    this.tweens.add({ targets: core, y: y + 150, duration: 900, ease: 'Bounce.easeOut' });
    this.tweens.add({ targets: core, angle: 8, duration: 1200, yoyo: true, repeat: -1 });
    const glow = this.add
      .image(x, y + 150, 'glow')
      .setDepth(DEPTH.items + 1)
      .setAlpha(0.6);
    glow.setDisplaySize(200, 200);
    this.bossCores.push({ x, y: y + 150, image: core, glow, taken: false });
    this.time.addEvent({
      delay: 200,
      loop: true,
      callback: () => {
        const c = this.bossCores[0];
        if (!c || c.taken || this.player.dead) return;
        if (Math.abs(this.player.x - c.image.x) < 70 && Math.abs(this.player.feetY - 70 - c.image.y) < 90) {
          if (this.sealClosed()) return;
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
    const marks = [this.elapsed <= par[this.levelId - 1] * 1000, !this.hits, this.maxChain >= 8].filter(
      Boolean,
    ).length;
    const rank = ['C', 'B', 'A', 'S'][marks];
    const results = { rank, chain: this.maxChain, score: this.score, time: this.elapsed, hits: this.hits };
    const records = (SaveManager.data.runs ||= {});
    const key = (this.trial ? 'trial' : 'journey') + this.levelId;
    const last = records[key];
    const best =
      !last ||
      'CBAS'.indexOf(rank) > 'CBAS'.indexOf(last.rank) ||
      (rank === last.rank && this.elapsed < last.time);
    if (best) records[key] = results;
    this.player.setVictory();
    this.player.visual.setAlpha(1).setAngle(0);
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
        ...results,
        best,
        isFinal,
      });
    });
  }
}
