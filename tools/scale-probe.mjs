import { chromium } from 'playwright-core';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.argv[2] || 'http://localhost:5180/';

const browser = await chromium.launch({ executablePath: EDGE, headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(3000);

const snap = async (tag) => {
  const d = await page.evaluate(() => {
    const g = window.__FROZEN__;
    const s = g.scale;
    const c = g.canvas.getBoundingClientRect();
    const parent = document.getElementById('game').getBoundingClientRect();
    return {
      parent: [Math.round(parent.width), Math.round(parent.height)],
      parentCss: document.getElementById('game').getAttribute('style') || '(none)',
      canvasCss: [Math.round(c.width), Math.round(c.height)],
      canvasAttr: [g.canvas.width, g.canvas.height],
      displaySize: [s.displaySize.width, s.displaySize.height],
      baseSize: [s.baseSize.width, s.baseSize.height],
      parentSize: [s.parentSize.width, s.parentSize.height],
      win: [window.innerWidth, window.innerHeight],
    };
  });
  console.log(tag, JSON.stringify(d));
};

await snap('before');
await page.setViewportSize({ width: 1024, height: 768 });
await page.waitForTimeout(800);
await snap('after800ms');
await page.waitForTimeout(800);
await snap('after1600ms');
await page.evaluate(() => {
  const s = window.__FROZEN__.scale;
  s.updateBounds();
  s.refresh();
});
await page.waitForTimeout(500);
await snap('afterManualRefresh');
await browser.close();
