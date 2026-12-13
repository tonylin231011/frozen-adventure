import { chromium } from 'playwright-core';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({
  executablePath: EDGE, headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://localhost:5180/', { waitUntil: 'load' });
await page.waitForTimeout(3800);

const findPos = (scene, text) => page.evaluate(({ scene, text }) => {
    const g = window.__FROZEN__;
    const sc = g.scene.getScene(scene);
    if (!sc) return null;
    let hit = null;
    sc.children.list.forEach((c) => {
      if (!c.list) return;
      c.list.forEach((ch) => { if (ch.text === text) hit = { x: c.x, y: c.y }; });
    });
    return hit;
  }, { scene, text });

const tap = async (scene, text) => {
  const pos = await findPos(scene, text);
  if (!pos) return 'not-found';
  await page.mouse.move(pos.x, pos.y);
  await page.waitForTimeout(220);
  await page.mouse.down();
  await page.waitForTimeout(200);
  await page.mouse.up();
  await page.waitForTimeout(1100);
  return `${pos.x},${pos.y}`;
};

const state = () => page.evaluate(() => {
  const g = window.__FROZEN__;
  const names = ['Menu', 'WorldMap', 'Game', 'Pause', 'LevelComplete', 'Settings', 'HowToPlay'];
  const act = {};
  names.forEach((n) => (act[n] = g.scene.isActive(n)));
  const gs = g.scene.getScene('Game');
  return { act, level: gs && gs.levelId, builder: !!(gs && gs.builder) };
});

while ((await state()).act.Menu === false) await page.waitForTimeout(300);

console.log('tap 关卡地图 @', await tap('Menu', '关卡地图'), JSON.stringify((await state()).act));
console.log('tap 返回 @', await tap('WorldMap', '返回'), JSON.stringify((await state()).act));
console.log('tap 开始冒险 @', await tap('Menu', '开始冒险'), JSON.stringify(await state()));

// 暂停
await page.evaluate(() => window.__FROZEN__.scene.getScene('Game').togglePause());
await page.waitForTimeout(600);
console.log('pause:', JSON.stringify((await state()).act));
await page.screenshot({ path: 'test-artifacts/nav-pause.png' });
console.log('tap 继续游戏 @', await tap('Pause', '继续游戏'), JSON.stringify((await state()).act));

// 过关
await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  gs.player.x = gs.builder.goal.x - 10;
  gs.player.actor.setPosition(gs.builder.goal.x - 10, 600);
});
await page.waitForTimeout(2400);
console.log('complete:', JSON.stringify((await state()).act));
await page.screenshot({ path: 'test-artifacts/nav-complete.png' });
console.log('tap 下一关 @', await tap('LevelComplete', '下一关'), JSON.stringify(await state()));
await page.waitForTimeout(1500);
await page.screenshot({ path: 'test-artifacts/nav-level2.png' });
console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
await browser.close();
