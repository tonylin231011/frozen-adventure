import { chromium } from 'playwright-core';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://localhost:5180/', { waitUntil: 'load' });
await page.waitForTimeout(3500);
await page.evaluate(() => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Game', { levelId: 1 });
});
await page.waitForTimeout(2200);
await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  // 隐藏所有视差背景，只看平台
  gs.children.list.forEach((o) => {
    if (o.depth === 10 || o.depth === 20) o.setVisible(false);
  });
});
await page.waitForTimeout(400);
await page.screenshot({ path: 'test-artifacts/x-no-bg.png' });
await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  gs.cameras.main.setScroll(0, 0);
  window.__FROZEN__.scene.getScene('Hud').scene.setVisible(false);
});
await page.waitForTimeout(400);
await page.screenshot({ path: 'test-artifacts/x-plain.png' });
await browser.close();
console.log('done');
