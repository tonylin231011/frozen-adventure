import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args: process.env.GL ? ['--enable-unsafe-swiftshader'] : ['--disable-webgl'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  if (errors.length < 4) console.log(e.stack);
});
const wait = (ms) => page.waitForTimeout(ms);
const scene = (key) =>
  page.waitForFunction((k) => window.__FROZEN__?.scene.isActive(k), key, { timeout: 22000 });
async function shot(n) {
  if (process.env.SHOTS) await page.screenshot({ path: '../' + n + '.jpg', quality: 94 });
}
try {
  await page.goto(pathToFileURL('Aurora.html').href);
  await scene('Menu');
  await wait(750);
  await shot('front');
  console.log('renderer', await page.evaluate(() => window.__FROZEN_RENDERER__));
  await page.mouse.click(394, 535);
  await scene('HowToPlay');
  await wait(470);
  await shot('help');
  await page.keyboard.press('Escape');
  await scene('Menu');
  await page.keyboard.press('Enter');
  await scene('Hud');
  await page.keyboard.down('d');
  await wait(480);
  await page.keyboard.press('Escape');
  await scene('Pause');
  await wait(340);
  await page.keyboard.press('Escape');
  await scene('Game');
  await page.keyboard.down('d');
  await page.evaluate(() => {
    const s = window.__FROZEN__.scene.getScene('Game');
    let last = 0;
    s.events.on('update', () => {
      const p = s.player,
        x = p.x;
      if (s.completed) return;
      s.touch.right = true;
      if (
        p.onGround &&
        [1000, 1900, 2860].some((edge) => edge - x < 103 && edge - x > 0) &&
        s.elapsed - last > 380
      ) {
        s.jumpQueued = true;
        last = s.elapsed;
      }
      s.touch.jumpHeld = last > 0 && s.elapsed - last < 195;
      if (s.world.enemies.some((e) => !e.dead && e.x - x < 265 && e.x > x)) s.onMagicDown();
      if (x > 2950 && !s.dashCd) s.dashQueued = true;
    });
  });
  await wait(3950);
  await shot('run');
  await scene('LevelComplete');
  await wait(800);
  await shot('finish');
  const res = await page.evaluate(() => {
    const s = window.__FROZEN__.scene.getScene('Game');
    return { x: s.player.x, maxChain: s.maxChain, hits: s.hits, time: s.elapsed, dash: s.dashCd };
  });
  console.log(res);
  assert(res.x > 5000 && res.maxChain >= 8);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
