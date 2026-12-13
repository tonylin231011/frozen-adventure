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
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(3500);

async function tap(x, y) {
  await page.mouse.move(x, y);
  await page.waitForTimeout(120);
  await page.mouse.down();
  await page.waitForTimeout(90);
  await page.mouse.up();
  await page.waitForTimeout(260);
}

await page.evaluate(() => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Settings', { from: 'Menu' });
});
await page.waitForTimeout(1500);
await page.screenshot({ path: `${OUT}/s1-settings.png` });

// 两个开关 + 音量 +/-
await tap(940, 268); // 背景音乐
await tap(940, 348); // 音效
await tap(940, 508); // 儿童辅助
await tap(810, 428); // 音量 -
await tap(810, 428); // 音量 -
await tap(1070, 428); // 音量 +
await page.screenshot({ path: `${OUT}/s2-settings-after.png` });

const state = await page.evaluate(() => {
  const S = window.__FROZEN__;
  return JSON.parse(localStorage.getItem('frozen_adventure_save_v1') || '{}').settings || {};
});
console.log('settings now:', JSON.stringify(state));
console.log('ERRORS:', errors.length);
errors.slice(0, 6).forEach((e) => console.log('  ', e));
await browser.close();
