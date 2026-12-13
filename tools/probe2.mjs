import { chromium } from 'playwright-core';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({ executablePath: EDGE, headless: true, args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--mute-audio'] });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://localhost:5180/', { waitUntil: 'load' });
await page.waitForTimeout(3200);
await page.evaluate(() => { const g = window.__FROZEN__; g.scene.stop('Menu'); g.scene.start('Game', { levelId: 1 }); });
await page.waitForTimeout(1800);
const bodies = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  const out = [];
  const collect = (b) => {
    if (!b || !b.center) return;
    if (b.center.x > 4550 && b.center.x < 4950) {
      out.push({ x: Math.round(b.center.x), y: Math.round(b.center.y), w: Math.round(b.width ? b.width : 0), h: Math.round(b.height ? b.height : 0), enabled: b.enable, go: b.gameObject ? (b.gameObject.texture ? b.gameObject.texture.key : b.gameObject.type) : 'none', visible: b.gameObject ? b.gameObject.visible : null });
    }
  };
  gs.physics.world.staticBodies.iterate(collect);
  gs.physics.world.bodies.iterate((b) => { if (b.center.x > 4550 && b.center.x < 4950) out.push({ dynamic: true, x: Math.round(b.center.x), y: Math.round(b.center.y), go: b.gameObject && b.gameObject.texture ? b.gameObject.texture.key : b.gameObject.type }); });
  return out;
});
console.log(JSON.stringify(bodies, null, 1));
await browser.close();
