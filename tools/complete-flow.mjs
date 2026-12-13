import { chromium } from 'playwright-core';
import fs from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.argv[2] || 'http://localhost:5180/';
const OUT = 'test-artifacts';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ executablePath: EDGE, headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push('[console] ' + m.text()); });
page.on('pageerror', (e) => errors.push('[pageerror] ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));

await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(3500);

async function tap(x, y) {
  await page.mouse.move(x, y);
  await page.waitForTimeout(120);
  await page.mouse.down();
  await page.waitForTimeout(90);
  await page.mouse.up();
  await page.waitForTimeout(500);
}

async function toGoal() {
  await page.evaluate(() => {
    const gs = window.__FROZEN__.scene.getScene('Game');
    const goal = gs.builder.goal;
    gs.player.x = goal.x - 20;
    gs.player.actor.setPosition(goal.x - 20, 600);
  });
  await page.waitForTimeout(2200);
}

// 第一次过关
await page.evaluate(() => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Game', { levelId: 1 });
});
await page.waitForTimeout(1800);
await toGoal();
await page.screenshot({ path: `${OUT}/f1-complete.png` });
console.log('after first complete, errors:', errors.length);

// 再玩一次
await tap(770, 510);
await page.waitForTimeout(2500);
console.log('after replay, errors:', errors.length);
await toGoal();
await page.screenshot({ path: `${OUT}/f2-complete-again.png` });
console.log('after second complete, errors:', errors.length);

// 下一关
await tap(430, 510);
await page.waitForTimeout(3000);
const where = await page.evaluate(() => {
  const g = window.__FROZEN__;
  return ['Game', 'LevelComplete', 'WorldMap'].filter((k) => g.scene.isActive(k)).join(',');
});
console.log('scene after 下一关:', where);
await page.screenshot({ path: `${OUT}/f3-level2.png` });
console.log('after next level, errors:', errors.length);

errors.slice(0, 8).forEach((e) => console.log('---\n' + e));
await browser.close();
