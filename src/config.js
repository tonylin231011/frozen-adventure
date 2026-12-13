/**
 * 全局配置与手感调参（儿童向）
 * 所有数值集中在此，方便 QA 调参而不用翻逻辑代码。
 */
export const GAME_WIDTH = 1280;
export const GAME_HEIGHT = 720;

export const STORAGE_KEY = 'frozen_adventure_save_v1';

export const TUNING = {
  gravity: 1190,

  // ---- 艾莎移动 ----
  runSpeed: 372,
  runAccel: 2520,
  runDecel: 2950,
  airAccel: 1830,
  airDrag: 1230,

  // 冰面（第二关等）：加速度低、阻力极低 → 惯性滑行
  iceAccelFactor: 0.45,
  iceDecelFactor: 0.12,

  jumpVelocity: -782,
  jumpCutFactor: 0.42, // 提前松手 → 矮跳
  holdGlideGravityFactor: 0.62, // 按住跳跃键上升时重力减免
  coyoteTime: 130, // ms，离开平台后仍可起跳
  jumpBuffer: 150, // ms，落地前按下也算

  maxFallSpeed: 760,
  hurtInvulnerable: 1400,
  hurtKnockback: 300,

  // ---- 魔法 ----
  magicCooldown: 1500, // ms
  magicRangeX: 350,
  magicRangeY: 216,
  icePlatformLife: 4200,
  icePlatformWidth: 166,
  icePlatformHeight: 26,

  // ---- 生命 ----
  startLives: 3,
  maxLives: 5,

  playerBodyW: 58,
  playerBodyH: 108,
};

export const DEPTH = {
  sky: 0,
  parallaxFar: 10,
  parallaxMid: 20,
  decorBack: 30,
  platform: 40,
  props: 50,
  items: 60,
  enemies: 70,
  icePlatform: 80,
  player: 90,
  particles: 100,
  decorFront: 110,
  hud: 1000,
};

export const COLORS = {
  iceBlue: 0x8fd8ff,
  deepIce: 0x2c6d97,
  snowWhite: 0xf7fcff,
  lilac: 0xc9b6f5,
  warmGold: 0xffd98a,
  snowShadow: 0x9fc2d8,
  textDark: '#12314a',
};
