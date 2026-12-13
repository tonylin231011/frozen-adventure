import { chromium } from 'playwright-core';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
await page.goto('http://localhost:5180/', { waitUntil: 'load' });
await page.waitForTimeout(3200);
await page.evaluate(() => {
  const g = window.__FROZEN__;
  g.scene.stop('Menu');
  g.scene.start('Game', { levelId: 1 });
});
await page.waitForTimeout(1500);
await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  gs.player.setFeetPosition(4620, 628);
  gs.player.invulnTimer = 99999;
});
await page.keyboard.down('ArrowRight');
for (let i = 0; i < 12; i++) {
  await page.waitForTimeout(250);
  const s = await page.evaluate(() => {
    const gs = window.__FROZEN__.scene.getScene('Game');
    const b = gs.player.actor.body;
    return {
      x: Math.round(gs.player.x),
      y: Math.round(gs.player.y),
      vx: Math.round(b.velocity.x),
      blocked: b.blocked.right,
      touches: b.touching.right,
      onGround: gs.player.onGround,
      lock: gs.player.lockTimer,
      dead: gs.player.dead,
      completed: gs.completed,
      goalX: gs.builder.goal.x,
    };
  });
  console.log(JSON.stringify(s));
}
await page.keyboard.up('ArrowRight');
await page.screenshot({ path: 'test-artifacts/x-stuck.png' });
await browser.close();
