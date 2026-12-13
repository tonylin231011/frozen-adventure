/**
 * 自动试玩机器人：模拟一个「会一直往右跑、看到缺口或敌人就跳」的玩家，
 * 用来验证第一关是否真的可以从头走到尾（而不是靠传送）。
 */
import { chromium } from 'playwright-core';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.argv[2] || 'http://localhost:5180/';
const LEVEL = Number(process.argv[3] || 1);
const MAX_SECONDS = 120;

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(3500);
await page.evaluate((lv) => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Game', { levelId: lv });
}, LEVEL);
await page.waitForTimeout(1500);

await page.keyboard.down('ArrowRight');
let jumping = false;
let deaths = 0;
let lastLives = 3;
let maxX = 0;
const t0 = Date.now();
let done = false;

while (Date.now() - t0 < MAX_SECONDS * 1000) {
  const st = await page.evaluate(() => {
    const g = window.__FROZEN__;
    const gs = g.scene.getScene('Game');
    if (!gs || !gs.player) return null;
    const p = gs.player;
    const feet = p.feetY;
    const plats = gs.level.platforms.filter((pl) => Math.abs(pl.y - feet) < 26 && p.x >= pl.x - 6 && p.x <= pl.x + pl.w + 6);
    const onPlat = plats[0];
    const gapAhead = onPlat ? onPlat.x + onPlat.w - p.x < 120 : false;
    const enemyAhead = (gs.world.enemies || []).some((e) => e.actor && e.actor.active && e.actor.x - p.x > 0 && e.actor.x - p.x < 150);
    const hazardAhead = (gs.world.hazards || []).some((h) => h.actor && h.actor.active && Math.abs(h.actor.x - p.x) < 170);
    return {
      x: p.x,
      y: p.y,
      onGround: p.onGround,
      dead: p.dead,
      lives: gs.lives,
      completed: gs.completed,
      gapAhead,
      enemyAhead,
      hazardAhead,
      sceneComplete: g.scene.isActive('LevelComplete'),
    };
  });
  if (!st) break;
  maxX = Math.max(maxX, st.x);
  if (st.lives < lastLives) {
    deaths += 1;
    lastLives = st.lives;
  }
  if (st.completed || st.sceneComplete) {
    done = true;
    break;
  }
  const shouldJump = st.onGround && (st.gapAhead || st.enemyAhead || st.hazardAhead || st.x % 420 < 30);
  if (shouldJump && !jumping) {
    await page.keyboard.down('ArrowUp');
    jumping = true;
  } else if (!shouldJump && jumping) {
    await page.keyboard.up('ArrowUp');
    jumping = false;
  }
  await page.waitForTimeout(110);
}
await page.keyboard.up('ArrowRight');
if (jumping) await page.keyboard.up('ArrowUp');

const final = await page.evaluate(() => {
  const g = window.__FROZEN__;
  const gs = g.scene.getScene('Game');
  return {
    x: gs.player.x,
    completed: gs.completed,
    lives: gs.lives,
    flakes: gs.snowflakeCount,
    crystals: gs.crystalCount,
    goalX: gs.builder.goal ? gs.builder.goal.x : -1,
  };
});
console.log(JSON.stringify({ done, maxX: Math.round(maxX), deaths, final, errors, seconds: Math.round((Date.now() - t0) / 100) }, null, 2));
await page.screenshot({ path: `test-artifacts/autorun-L${LEVEL}.png` });
await browser.close();
