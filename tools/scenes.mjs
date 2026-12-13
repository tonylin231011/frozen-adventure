import { chromium } from 'playwright-core';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push(e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://localhost:5180/', { waitUntil: 'load' });
await page.waitForTimeout(3500);

const go = async (scene, key) => {
  await page.evaluate((s) => {
    const g = window.__FROZEN__;
    ['Menu', 'WorldMap', 'Settings', 'HowToPlay', 'Game', 'Hud', 'Pause'].forEach((k) => {
      if (g.scene.isActive(k) || g.scene.isPaused(k)) g.scene.stop(k);
    });
    g.scene.start(s);
  }, scene);
  await page.waitForTimeout(1400);
  await page.screenshot({ path: `test-artifacts/scene-${key}.png` });
};

await go('WorldMap', 'worldmap');
await go('Settings', 'settings');
await go('HowToPlay', 'howto');
await go('Menu', 'menu');

// 暂停界面
await page.evaluate(() => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Game', { levelId: 1 });
});
await page.waitForTimeout(2000);
await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  gs.togglePause();
});
await page.waitForTimeout(900);
await page.screenshot({ path: 'test-artifacts/scene-pause.png' });
console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
await browser.close();
