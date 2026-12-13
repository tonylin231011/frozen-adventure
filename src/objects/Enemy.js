import Phaser from 'phaser';
import { DEPTH, TUNING } from '../config.js';
import { getSfx } from '../systems/Audio.js';

/** 简单粒子爆散（复用同一套资源，避免重复创建发射器） */
export function burst(scene, x, y, key = 'spark-ice', count = 12, spread = 120) {
  const em = key === 'spark-gold' ? scene.goldEmitter : scene.burstEmitter;
  // 场景重启后旧的发射器已被销毁（anims 变成 null），此时不能再往里发粒子
  if (!em || !em.anims) return;
  em.emitParticleAt(x, y, count);
}

export function ensureBurstEmitter(scene) {
  if (scene.burstEmitter && scene.burstEmitter.anims) return;
  const em = scene.add.particles(0, 0, 'spark-ice', {
    speed: { min: 60, max: 260 },
    angle: { min: 0, max: 360 },
    lifespan: { min: 320, max: 720 },
    scale: { start: 0.55, end: 0 },
    alpha: { start: 0.9, end: 0 },
    gravityY: 260,
    emitting: false,
  });
  em.setDepth(DEPTH.particles);
  scene.burstEmitter = em;
  scene.goldEmitter = scene.add
    .particles(0, 0, 'spark-gold', {
      speed: { min: 100, max: 360 },
      gravityY: 240,
      lifespan: 820,
      scale: { start: 0.55, end: 0 },
      emitting: false,
    })
    .setDepth(101);
}

/**
 * 地面敌人：小雪人
 */
export class Snowman {
  constructor(scene, cfg, feetY) {
    this.scene = scene;
    this.type = 'snowman';
    this.homeX = cfg.x;
    this.patrol = cfg.patrol || 120;
    this.dir = -1;
    this.speed = 56;
    this.frozen = false;
    this.dead = false;
    this.stompable = true;

    this.actor = scene.add.rectangle(cfg.x, feetY - 42, 72, 84, 0xffffff, 0);
    this.actor.setDepth(DEPTH.enemies);
    scene.physics.add.existing(this.actor);
    this.body = this.actor.body;
    this.body.setSize(72, 84);
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(200, 600);

    this.visual = scene.add
      .sprite(cfg.x, feetY, 'snowman-0')
      .setOrigin(0.5, 1)
      .setDepth(DEPTH.enemies + 1);
    this.visual.play('snowman-walk');
    this.visual.setFlipX(true); // 素材朝左

    this.visual.setInteractive();
  }

  get x() {
    return this.actor.x;
  }
  get feetY() {
    return this.actor.y + 42;
  }

  freeze() {
    if (this.frozen || this.dead) return;
    this.frozen = true;
    this.body.setVelocity(0, 0);
    this.visual.stop();
    this.visual.setTexture('snowman-frozen');
    this.visual.setTint(0xd8f2ff);
    this.visual.setAlpha(0.95);
    getSfx(this.scene.game).play('freeze');
    burst(this.scene, this.x, this.feetY - 40, 'spark-ice', 10);
    this.visual.y = this.feetY;
  }

  shatter() {
    if (this.dead) return;
    this.dead = true;
    this.body.enable = false;
    this.visual.setVisible(false);
    burst(this.scene, this.x, this.feetY - 42, 'spark-ice', 16);
    getSfx(this.scene.game).play('shatter');
  }

  update(dt) {
    if (this.dead) return;
    this.visual.x = this.actor.x;
    this.visual.y = this.actor.y + 42;
    if (!this.frozen) {
      if (this.actor.x > this.homeX + this.patrol) this.dir = -1;
      if (this.actor.x < this.homeX - this.patrol) this.dir = 1;
      this.body.setVelocityX(this.dir * this.speed);
      this.visual.setFlipX(this.dir > 0);
      if (this.visual.anims.isPlaying === false) this.visual.play('snowman-walk');
    } else {
      this.body.setVelocityX(0);
      this.frozenTimer = (this.frozenTimer || 0) + dt;
      if (this.frozenTimer > 7000) this.shatter();
    }
  }
}

/** 漂浮的冰灵 */
export class IceSprite {
  constructor(scene, cfg, feetY) {
    this.scene = scene;
    this.type = 'icesprite';
    this.homeX = cfg.x;
    this.patrol = cfg.patrol || 100;
    this.baseY = cfg.baseY !== undefined ? cfg.baseY : feetY - 110;
    this.dir = -1;
    this.speed = 46;
    this.frozen = false;
    this.dead = false;
    this.stompable = false;
    this.phase = Math.random() * Math.PI * 2;

    this.actor = scene.add.rectangle(cfg.x, this.baseY, 64, 64, 0xffffff, 0);
    this.actor.setDepth(DEPTH.enemies);
    scene.physics.add.existing(this.actor);
    this.body = this.actor.body;
    this.body.setSize(64, 64);
    this.body.setAllowGravity(false);
    this.body.setCollideWorldBounds(true);

    this.visual = scene.add
      .sprite(cfg.x, this.baseY, 'icesprite-0')
      .setOrigin(0.5, 0.5)
      .setDepth(DEPTH.enemies + 1);
    this.visual.play('icesprite-float');
  }

  get x() {
    return this.actor.x;
  }
  get feetY() {
    return this.actor.y + 32;
  }

  freeze() {
    if (this.frozen || this.dead) return;
    this.frozen = true;
    this.body.setVelocity(0, 0);
    this.visual.stop();
    this.visual.setTexture('icesprite-frozen');
    this.visual.setAlpha(0.95);
    getSfx(this.scene.game).play('freeze');
    burst(this.scene, this.x, this.actor.y, 'spark-ice', 10);
  }

  shatter() {
    if (this.dead) return;
    this.dead = true;
    this.body.enable = false;
    this.visual.setVisible(false);
    burst(this.scene, this.x, this.actor.y, 'spark-ice', 16);
    getSfx(this.scene.game).play('shatter');
  }

  update(dt, time) {
    if (this.dead) return;
    if (!this.frozen) {
      if (this.actor.x > this.homeX + this.patrol) this.dir = -1;
      if (this.actor.x < this.homeX - this.patrol) this.dir = 1;
      this.body.setVelocityX(this.dir * this.speed);
      const bob = Math.sin(time / 420 + this.phase) * 16;
      this.actor.y = this.baseY + bob;
      this.visual.setFlipX(this.dir > 0);
    } else {
      this.body.setVelocityX(0);
      this.frozenTimer = (this.frozenTimer || 0) + dt;
      if (this.frozenTimer > 7000) this.shatter();
    }
    this.visual.x = this.actor.x;
    this.visual.y = this.actor.y;
  }
}

/** 滚雪球障碍 */
export class Snowball {
  constructor(scene, cfg, feetY) {
    this.scene = scene;
    this.homeX = cfg.x;
    this.range = cfg.range || 360;
    this.dir = -1;
    this.speed = 105;
    this.dead = false;
    this.hurtable = true;

    this.actor = scene.add.rectangle(cfg.x, feetY - 58, 108, 108, 0xffffff, 0);
    this.actor.setDepth(DEPTH.enemies);
    scene.physics.add.existing(this.actor);
    this.body = this.actor.body;
    this.body.setSize(104, 104);
    this.body.setCircle(52, 0, 0);
    this.body.setCollideWorldBounds(true);

    this.visual = scene.add.sprite(cfg.x, feetY - 58, 'snowball-0').setDepth(DEPTH.enemies + 1);
    this.visual.setDisplaySize(116, 116);
  }

  get x() {
    return this.actor.x;
  }

  update(dt, playerX) {
    if (this.dead) return;
    if (!this.frozenTimer) {
      if (this.actor.x > this.homeX + this.range) this.dir = -1;
      if (this.actor.x < this.homeX - this.range) this.dir = 1;
      this.body.setVelocityX(this.dir * this.speed);
      this.visual.rotation += ((this.dir * this.speed * dt) / 58 / 1000) * 8;
    } else {
      this.frozenTimer -= dt;
      this.body.setVelocityX(0);
      if (this.frozenTimer <= 0) {
        this.frozenTimer = 0;
        this.visual.clearTint();
      }
    }
    this.visual.x = this.actor.x;
    this.visual.y = this.actor.y;
  }

  freeze() {
    this.frozenTimer = 2600;
    this.visual.setTint(0xbfe4ff);
  }
}

/** 会掉落的冰柱 */
export class Icicle {
  constructor(scene, cfg) {
    this.scene = scene;
    this.homeX = cfg.x;
    this.homeY = cfg.y || 80;
    this.dead = false;
    this.state = 'idle';
    this.timer = 0;
    this.halfH = 80;

    this.actor = scene.add.rectangle(cfg.x, this.homeY + this.halfH, 40, 160, 0xffffff, 0);
    this.actor.setDepth(DEPTH.enemies);
    scene.physics.add.existing(this.actor);
    this.body = this.actor.body;
    this.body.setSize(36, 160);
    this.body.setAllowGravity(false);

    this.visual = scene.add
      .sprite(cfg.x, this.homeY, 'icicle')
      .setOrigin(0.5, 0)
      .setDepth(DEPTH.enemies + 2);
    this.visual.setAlpha(0.92);
  }

  get x() {
    return this.actor.x;
  }
  get y() {
    return this.actor.y;
  }

  update(dt, player) {
    if (this.dead) return;
    if (this.state === 'idle') {
      this.visual.setPosition(this.homeX, this.homeY);
      if (Math.abs(player.x - this.homeX) < 170 && player.feetY > this.homeY + 140) {
        this.state = 'shake';
        this.timer = 340;
      }
    } else if (this.state === 'shake') {
      this.timer -= dt;
      this.visual.x = this.homeX + Math.sin(this.timer / 20) * 4;
      if (this.timer <= 0) {
        this.state = 'fall';
        this.body.setAllowGravity(true);
        this.visual.x = this.homeX;
        getSfx(this.scene.game).play('freeze', 200);
      }
    } else if (this.state === 'fall') {
      this.visual.y = this.actor.y - this.halfH;
    } else if (this.state === 'gone') {
      this.timer -= dt;
      if (this.timer <= 0) this.respawn();
    }
  }

  shatter() {
    if (this.dead || this.state === 'gone') return;
    this.state = 'gone';
    this.body.enable = false;
    this.timer = 3600;
    this.body.setAllowGravity(false);
    this.body.setVelocity(0, 0);
    this.actor.setPosition(this.homeX, this.homeY + this.halfH);
    this.visual.setVisible(false);
    burst(this.scene, this.x, this.actor.y, 'spark-ice', 12);
    getSfx(this.scene.game).play('shatter', 150);
  }

  respawn() {
    this.body.enable = true;
    this.body.reset(this.homeX, this.homeY + this.halfH);
    this.state = 'idle';
    this.actor.setPosition(this.homeX, this.homeY + this.halfH);
    this.body.setAllowGravity(false);
    this.body.setVelocity(0, 0);
    this.visual.setPosition(this.homeX, this.homeY);
    this.visual.setVisible(true);
    this.visual.setAlpha(0);
    this.scene.tweens.add({ targets: this.visual, alpha: 0.92, duration: 400 });
  }
}

/** 最终关的暴风云怪 */
export class StormCloud {
  constructor(scene, cfg, groundY) {
    this.scene = scene;
    this.hp = cfg.hp || 3;
    this.maxHp = this.hp;
    this.dead = false;
    this.homeX = cfg.x;
    this.baseY = cfg.y || 320;
    this.phase = 0;
    this.spawnTimer = 2200;
    this.hitCooldown = 0;

    this.visual = scene.add.sprite(cfg.x, this.baseY, 'boss-cloud-0').setDepth(DEPTH.enemies + 5);
    this.visual.setDisplaySize(520, 400);

    this.actor = scene.add.rectangle(cfg.x, this.baseY, 380, 300, 0xffffff, 0);
    this.actor.setDepth(DEPTH.enemies);
    scene.physics.add.existing(this.actor);
    this.body = this.actor.body;
    this.body.setAllowGravity(false);
    this.body.setImmovable(true);
    this.actor.setVisible(false);

    this.scene.tweens.add({
      targets: this.visual,
      y: this.baseY + 26,
      duration: 2200,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  get x() {
    return this.actor.x;
  }

  hit() {
    if (this.dead || this.hitCooldown > 0) return;
    this.hp -= 1;
    this.hitCooldown = 900;
    this.visual.setTint(0xffc0d8);
    this.scene.time.delayedCall(160, () => {
      if (this.visual.active) this.visual.clearTint();
    });
    this.scene.impact(220, 0.012);
    burst(this.scene, this.x, this.actor.y, 'spark-gold', 14);
    getSfx(this.scene.game).play('boss-hit');
    if (this.hp <= 0) this.die();
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.body.enable = false;
    getSfx(this.scene.game).play('boss-die');
    burst(this.scene, this.x, this.actor.y, 'spark-gold', 30);
    this.scene.tweens.add({
      targets: this.visual,
      alpha: 0,
      scaleX: 1.3,
      scaleY: 1.3,
      duration: 700,
      onComplete: () => this.visual.setVisible(false),
    });
    this.scene.onBossDefeated(this.x, this.actor.y);
  }

  update(dt, player) {
    if (this.dead) return;
    this.hitCooldown = Math.max(0, this.hitCooldown - dt);
    if (player.x < 3550 || player.dead) return;
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      const enraged = this.hp <= this.maxHp / 2;
      this.spawnTimer = (enraged ? 1300 : 2100) * (this.scene.trial ? 0.8 : 1);
      const x = player.x + Phaser.Math.Clamp(player.vx * 0.28, -110, 110);
      for (const offset of enraged ? [-190, 0, 190] : [0]) this.scene.warnAt(x + offset);
    }
    this.actor.y = this.visual.y;
    this.actor.x = this.visual.x;
    this.visual.x = this.homeX + Math.sin(this.phase) * 142;
    this.phase += dt / 1600;
  }
}
