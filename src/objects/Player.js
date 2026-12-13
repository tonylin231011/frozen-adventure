import Phaser from 'phaser';
import { TUNING, DEPTH } from '../config.js';
import { getSfx } from '../systems/Audio.js';

const BODY_H = TUNING.playerBodyH;
const HALF_H = BODY_H / 2;
const CHAR_H = 150; // 游戏内艾莎身高（头顶到脚底）
const SRC_CHAR_H = 300; // 素材归一化身高
const SRC_CANVAS_H = 336;

/**
 * 玩家控制器：物理用隐形矩形，视觉用独立精灵。
 * 碰撞体比画面略窄，儿童手感更宽容，也不会出现「看起来没碰到却受伤」。
 */
export default class Player {
  constructor(scene, x, feetY) {
    this.scene = scene;
    this.scale = CHAR_H / SRC_CHAR_H;
    this.canvasH = SRC_CANVAS_H * this.scale;
    this.footPad = (SRC_CANVAS_H - SRC_CHAR_H) * this.scale * 0.5;

    this.actor = scene.add.rectangle(x, feetY - HALF_H, TUNING.playerBodyW, BODY_H, 0xffffff, 0);
    this.actor.setDepth(DEPTH.player);
    scene.physics.add.existing(this.actor);
    this.body = this.actor.body;
    this.body.setSize(TUNING.playerBodyW, BODY_H);
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocity(TUNING.runSpeed * 1.3, TUNING.maxFallSpeed);

    this.visual = scene.add
      .sprite(x, feetY, 'elsa-idle-0')
      .setOrigin(0.5, 1)
      .setScale(this.scale)
      .setDepth(DEPTH.player + 1);

    this.facing = 1;
    this.onGround = false;
    this.prevOnGround = false;
    this.coyote = 0;
    this.jumpBuffer = 0;
    this.standingStyle = 'snow';
    this.animState = '';
    this.lockTimer = 0;
    this.landTimer = 0;
    this.invulnTimer = 0;
    this.holdTimer = 0;
    this.castTimer = 0;
    this.blink = 0;
    this.dead = false;
    this.windOffset = 0;
    this.input = { left: false, right: false, jumpHeld: false, jumpPressed: false };
    this.sfx = getSfx(scene.game);

    this.landEmitter = scene.add.particles(0, 0, 'spark', {
      speed: { min: 40, max: 130 },
      angle: { min: 200, max: 340 },
      lifespan: 420,
      scale: { start: 0.45, end: 0 },
      alpha: { start: 0.75, end: 0 },
      emitting: false,
    });
    this.landEmitter.setDepth(DEPTH.player - 1);

    this.jumpEmitter = scene.add.particles(0, 0, 'spark-ice', {
      speed: { min: 30, max: 90 },
      angle: { min: 220, max: 320 },
      lifespan: 380,
      scale: { start: 0.4, end: 0 },
      alpha: { start: 0.7, end: 0 },
      emitting: false,
    });
    this.jumpEmitter.setDepth(DEPTH.player - 1);

    this.play('elsa-idle', true);
  }

  get x() {
    return this.actor.x;
  }
  get y() {
    return this.actor.y;
  }
  get feetY() {
    return this.actor.y + HALF_H;
  }
  get vx() {
    return this.body.velocity.x;
  }
  get vy() {
    return this.body.velocity.y;
  }

  play(key, force = false) {
    if (this.animState === key && !force) return;
    this.animState = key;
    this.visual.play(key, true);
  }

  setFeetPosition(x, feetY) {
    this.body.reset(x, feetY - HALF_H);
    this.actor.setPosition(x, feetY - HALF_H);
    this.visual.x = x;
    this.visual.y = feetY;
  }

  hurt(fromX) {
    if (this.invulnTimer > 0 || this.dead) return false;
    this.invulnTimer = TUNING.hurtInvulnerable;
    this.lockTimer = 460;
    this.castTimer = 0;
    const dir = fromX < this.x ? 1 : -1;
    this.body.setVelocity(dir * TUNING.hurtKnockback, -300);
    this.play('elsa-hurt', true);
    this.sfx.play('hurt');
    this.scene.impact(180, 0.006);
    return true;
  }

  startCast() {
    this.castTimer = 315;

    this.play('elsa-magic', true);
  }

  dust(count = 6) {
    this.landEmitter.emitParticleAt(this.x, this.feetY - 4, count);
  }

  jumpPuff() {
    this.jumpEmitter.emitParticleAt(this.x, this.feetY - 2, 5);
  }

  update(dtMs) {
    if (this.dead) return;
    const dt = Math.min(dtMs / 1000, 0.05);

    this.prevOnGround = this.onGround;
    this.onGround = this.body.blocked.down || this.body.touching.down;

    if (this.onGround) this.coyote = TUNING.coyoteTime;
    else this.coyote = Math.max(0, this.coyote - dtMs);

    if (this.input.jumpPressed) this.jumpBuffer = TUNING.jumpBuffer;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dtMs);

    // ---------------- 水平移动 ----------------
    const dir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const ice = this.onGround && this.standingStyle === 'ice';
    const accel = this.onGround
      ? ice
        ? TUNING.runAccel * TUNING.iceAccelFactor
        : TUNING.runAccel
      : TUNING.airAccel;
    const decel = this.onGround
      ? ice
        ? TUNING.runDecel * TUNING.iceDecelFactor
        : TUNING.runDecel
      : TUNING.airDrag;

    let vx = this.body.velocity.x;
    if (dir !== 0) {
      vx += dir * accel * dt;
      vx = Phaser.Math.Clamp(vx, -TUNING.runSpeed, TUNING.runSpeed);
      this.facing = dir;
    } else {
      const drop = decel * dt;
      if (Math.abs(vx) <= drop) vx = 0;
      else vx -= Math.sign(vx) * drop;
    }
    if (this.windOffset) {
      vx = Phaser.Math.Clamp(vx + this.windOffset * dt * 4, -TUNING.runSpeed * 1.3, TUNING.runSpeed * 1.3);
    }
    this.body.setVelocityX(vx);

    // ---------------- 跳跃 ----------------
    if (this.jumpBuffer > 0 && this.coyote > 0 && this.lockTimer <= 0) {
      this.body.setVelocityY(TUNING.jumpVelocity);
      this.body.setGravityY(0);
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.holdTimer = 0;
      this.onGround = false;
      this.cut = false;
      this.jumpPuff();
      this.sfx.play('jump');
      this.play('elsa-jump', true);
    }

    // 按住跳更高，提前松开则矮跳（同一套控制同时满足「小跳」和「大跳」）
    if (!this.onGround && this.body.velocity.y < 0) {
      if (this.input.jumpHeld && this.holdTimer < 180) {
        this.holdTimer += dtMs;
        this.body.setGravityY(-TUNING.gravity * (1 - TUNING.holdGlideGravityFactor));
      } else {
        this.body.setGravityY(0);
      }
      if (!this.input.jumpHeld && !this.cut && this.body.velocity.y < -180) {
        this.cut = true;
        this.body.setVelocityY(this.body.velocity.y * TUNING.jumpCutFactor);
      }
    } else {
      this.body.setGravityY(0);
    }

    // ---------------- 落地 ----------------
    if (this.onGround && !this.prevOnGround) {
      if (this.beforeLanding > 300) {
        this.landTimer = 150;
        this.dust(7);
        this.sfx.play('land');
      }
      this.body.setVelocityY(0);
    }

    this.beforeLanding = this.vy;
    this.lockTimer = Math.max(0, this.lockTimer - dtMs);
    this.castTimer = Math.max(0, this.castTimer - dtMs);
    this.landTimer = Math.max(0, this.landTimer - dtMs);
    this.invulnTimer = Math.max(0, this.invulnTimer - dtMs);

    // ---------------- 动画状态 ----------------
    if (this.lockTimer > 0 || this.castTimer > 0) {
      if (this.castTimer > 0) this.play('elsa-magic');
      else if (this.animState !== 'elsa-hurt') this.play('elsa-hurt');
    } else if (this.landTimer > 0 && this.onGround) {
      this.play('elsa-land');
    } else if (!this.onGround) {
      if (this.vy < -20) this.play('elsa-jump');
      else this.play('elsa-fall');
    } else if (Math.abs(vx) > 24) {
      this.play('elsa-run');
      this.visual.anims.timeScale = Phaser.Math.Clamp(0.6 + (Math.abs(vx) / TUNING.runSpeed) * 0.7, 0.6, 1.4);
    } else {
      this.play('elsa-idle');
      if (this.visual.anims.currentAnim) this.visual.anims.timeScale = 1;
    }

    // ---------------- 视觉同步 ----------------
    this.visual.setFlipX(this.facing < 0);
    this.visual.x = this.actor.x;
    this.visual.y = this.actor.y + HALF_H + this.footPad;

    if (this.invulnTimer > 0) {
      this.blink += dtMs;
      this.visual.setAlpha(Math.floor(this.blink / 90) % 2 === 0 ? 0.5 : 1);
    } else if (this.visual.alpha !== 1) {
      this.visual.setAlpha(1);
      this.blink = 0;
    }
  }

  setVictory() {
    this.dead = true;
    this.body.setVelocity(0, 0);
    this.play('elsa-victory', true);
    this.visual.setFlipX(false);
    this.facing = 1;
  }
}
