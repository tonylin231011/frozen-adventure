import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args: ['--disable-webgl'],
});
const page = await browser.newPage({ viewport: { width: 1024, height: 576 }, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  if (errors.length < 4) console.log(e.stack);
});
const wait = (ms) => page.waitForTimeout(ms);
const scene = (key) =>
  page.waitForFunction((k) => window.__FROZEN__?.scene.isActive(k), key, { timeout: 5000 });
const run = async (fn) =>
  page.evaluate(
    (code) => Function('s', 'return (' + code + ')(s)')(window.__FROZEN__.scene.getScene('Game')),
    fn.toString(),
  );
try {
  await page.goto(pathToFileURL('Aurora.html').href);
  await scene('Menu');
  await wait(500);
  await page.touchscreen.tap(245, 490);
  await page.touchscreen.tap(245, 360);
  await scene('Hud');
  await wait(650);
  assert(await run((s) => s.trial && s.lives === 2 && s.hud.touchMode));
  await page.touchscreen.tap(870, 385);
  await wait(290);
  assert(await run((s) => s.dashCd > 0 && s.player.x > 300));
  await page.touchscreen.tap(932, 487);
  await wait(190);
  assert(await run((s) => s.player.feetY < 589));
  await page.touchscreen.tap(790, 489);
  await wait(150);
  assert(await run((s) => s.icePlatforms.length === 1));
  if (process.env.SHOTS) await page.screenshot({ path: '../touch.jpg' });
  await run((s) => s.onPlayerFall());
  await wait(90);
  await run((s) => s.onPlayerFall());
  await wait(1450);
  await scene('Hud');
  assert(await run((s) => s.lives === 2 && !s.player.dead && s.hits === 0));
  await run((s) => s.player.setFeetPosition(s.level.goal, 630));
  await wait(140);
  assert(!(await run((s) => s.completed)));
  for (let i = 0; i < 3; i++) {
    await run((s) => {
      const c = s.world.items.find((i) => !i.collected && i.type === 'crystal');
      s.player.setFeetPosition(c.x, c.y + 64);
    });
    await wait(190);
  }
  assert(await run((s) => s.skyCrystals >= 3));
  await run((s) => s.player.setFeetPosition(s.level.goal, 630));
  await scene('LevelComplete');
  assert.deepEqual(errors, []);
  console.log('touch, trial restart, seal and victory passed');
} finally {
  await browser.close();
}
