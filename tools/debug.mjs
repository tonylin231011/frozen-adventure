import { chromium } from 'playwright-core';

const URL_BASE = 'http://localhost:5180';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
page.on('console', (m) => console.log('[cout]', m.type(), m.text()));
page.on('pageerror', (e) => console.log('[pageerror]', e.message, '\n', e.stack));

await page.goto(URL_BASE, { waitUntil: 'networkidle' });
await page.waitForFunction(() => window.__FROZEN__ && window.__FROZEN__.scene.isActive('Menu'), null, { timeout: 20000 });
console.log('menu active');
await page.evaluate(() => window.__FROZEN__.scene.start('Game', { levelId: 1 }));
await new Promise((r) => setTimeout(r, 2500));
console.log(
  'scenes',
  await page.evaluate(() => window.__FROZEN__.scene.getScenes(true).map((s) => s.scene.key))
);
await browser.close();
