import { chromium } from 'playwright-core';
import fs from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.argv[2] || 'https://tonylin231011.github.io/frozen-adventure/';
const OUT = process.argv[3] || 'test-artifacts/web';
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
const errors = [];
const failed = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
page.on('requestfailed', (r) => { failed.push(r.url() + ' :: ' + (r.failure()?.errorText || '')); });
page.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url()); });

const t0 = Date.now();
await page.goto(URL, { waitUntil: 'load', timeout: 60000 });

let ready = false;
for (let i = 0; i < 60; i++) {
  ready = await page.evaluate(() => {
    const g = window.__FROZEN__;
    if (!g) return false;
    return g.scene.isActive('Menu');
  }).catch(() => false);
  if (ready) break;
  await page.waitForTimeout(1000);
}
const loadMs = Date.now() - t0;
console.log('MENU_READY:', ready, 'in', loadMs, 'ms');
await page.waitForTimeout(1200);
await page.screenshot({ path: `${OUT}/online-menu.png` });

await page.evaluate(() => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Game', { levelId: 1 });
});
await page.waitForTimeout(2500);
await page.screenshot({ path: `${OUT}/online-start.png` });

await page.keyboard.down('ArrowRight');
await page.waitForTimeout(2000);
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(300);
await page.screenshot({ path: `${OUT}/online-run.png` });

console.log('ERRORS:', errors.length);
errors.slice(0, 10).forEach((e) => console.log('  E', e));
console.log('FAILED_REQ:', failed.length);
failed.slice(0, 10).forEach((e) => console.log('  F', e));
await browser.close();
