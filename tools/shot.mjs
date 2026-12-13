import { chromium } from 'playwright-core';
import fs from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.argv[2] || 'http://localhost:5180/';
const OUT = process.argv[3] || 'test-artifacts';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(4000);
await page.screenshot({ path: `${OUT}/a-menu.png` });

await page.evaluate(() => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Game', { levelId: 1 });
});
await page.waitForTimeout(2600);
await page.screenshot({ path: `${OUT}/b-start.png` });

await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1800);
await page.screenshot({ path: `${OUT}/c-run.png` });
await page.keyboard.up('ArrowRight');

await page.waitForTimeout(400);
await page.keyboard.down('ArrowUp');
await page.waitForTimeout(120);
await page.keyboard.up('ArrowUp');
await page.waitForTimeout(600);
await page.screenshot({ path: `${OUT}/d-jump.png` });

await page.evaluate(() => {
  const g = window.__FROZEN__;
  const gs = g.scene.getScene('Game');
  gs.player.x = gs.player.x + 2600;
});
await page.waitForTimeout(1400);
await page.screenshot({ path: `${OUT}/e-mid.png` });

console.log('ERRORS:', errors.length);
errors.slice(0, 20).forEach((e) => console.log(' -', e));
await browser.close();
