import { chromium } from 'playwright-core';
const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [];
page.on('pageerror', (e) => errs.push('pageerror: ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
await page.goto('http://localhost:5180/', { waitUntil: 'load' });
await page.waitForTimeout(3600);

const clickText = async (scene, text) => {
  const pos = await page.evaluate(({ scene, text }) => {
    const g = window.__FROZEN__;
    const sc = g.scene.getScene(scene);
    if (!sc) return null;
    let hit = null;
    sc.children.list.forEach((c) => {
      if (c.type !== 'Container' || !c.list) return;
      c.list.forEach((ch) => { if (ch.text === text) hit = { x: c.x, y: c.y }; });
    });
    return hit;
  }, { scene, text });
  if (!pos) return false;
  await page.mouse.move(pos.x, pos.y);
  await page.waitForTimeout(120);
  await page.mouse.down();
  await page.waitForTimeout(140);
  await page.mouse.up();
  await page.waitForTimeout(900);
  return true;
};

// 主菜单 → 关卡地图
let ok = await clickText('Menu', '关卡地图');
const mapActive = await page.evaluate(() => window.__FROZEN__.scene.isActive('WorldMap'));
console.log('menu → worldmap:', ok, mapActive);

// 关卡地图 → 返回
await clickText('WorldMap', '返回');
console.log('worldmap → menu:', await page.evaluate(() => window.__FROZEN__.scene.isActive('Menu')));

// 主菜单 → 开始冒险
await clickText('Menu', '开始冒险');
console.log('menu → game:', await page.evaluate(() => window.__FROZEN__.scene.isActive('Game')));

// 暂停 → 继续
await page.evaluate(() => window.__FROZEN__.scene.getScene('Game').togglePause());
await page.waitForTimeout(500);
console.log('pause active:', await page.evaluate(() => window.__FROZEN__.scene.isActive('Pause')));
await clickText('Pause', '继续游戏');
await page.waitForTimeout(600);
console.log('resume (Pause closed):', await page.evaluate(() => !window.__FROZEN__.scene.isActive('Pause')));

// 过关 → 下一关
await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  gs.player.x = gs.builder.goal.x - 10;
  gs.player.actor.setPosition(gs.builder.goal.x - 10, 600);
});
await page.waitForTimeout(2200);
console.log('level complete scene:', await page.evaluate(() => window.__FROZEN__.scene.isActive('LevelComplete')));
await page.screenshot({ path: 'test-artifacts/nav-complete.png' });
const next = await clickText('LevelComplete', '下一关');
await page.waitForTimeout(1600);
const g = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  return { active: window.__FROZEN__.scene.isActive('Game'), level: gs ? gs.levelId : null };
});
console.log('next level:', next, JSON.stringify(g));
await page.screenshot({ path: 'test-artifacts/nav-level2.png' });
console.log('errors:', errs.length ? errs.slice(0, 5) : 'none');
await browser.close();
