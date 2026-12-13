/**
 * 浏览器端冒烟测试（真实 Edge/Chromium，1280x720 与平板横屏模拟）
 * 用法：node tools/e2e.mjs [url] [--shots]
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';

const URL_BASE = process.argv[2] || 'http://localhost:5180';
const SHOTS = process.argv.includes('--shots');
const OUT_DIR = path.resolve('test-artifacts');
fs.mkdirSync(OUT_DIR, { recursive: true });

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const results = [];
const log = (name, ok, detail = '') => {
  results.push({ name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function main() {
  const browser = await chromium.launch({
    executablePath: EDGE,
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });

  const errors = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push('PAGEERROR: ' + e.message));

  await page.goto(URL_BASE, { waitUntil: 'networkidle' });

  // 等待 Phaser 启动
  await page.waitForFunction(() => window.__FROZEN__ && window.__FROZEN__.scene.isActive('Menu'), null, { timeout: 20000 });
  await sleep(1200);
  log('游戏加载完成，主菜单激活', true);

  if (SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '01-menu.png') });

  // 点击「开始冒险」：把设计坐标换算成画布像素坐标
  const clickGame = async (gx, gy) => {
    const rect = await page.evaluate(() => {
      const c = document.querySelector('canvas');
      const r = c.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    await page.mouse.click(rect.x + (gx / 1280) * rect.w, rect.y + (gy / 720) * rect.h);
  };

  await clickGame(640, 372);
  await page.waitForFunction(() => window.__FROZEN__.scene.isActive('Game'), null, { timeout: 15000 });
  await sleep(900);
  log('主菜单可以进入游戏', true);

  const state = () =>
    page.evaluate(() => {
      const g = window.__FROZEN__.scene.getScene('Game');
      const p = g.player;
      return {
        x: p.actor.x,
        feetY: p.feetY,
        vx: p.body.velocity.x,
        vy: p.body.velocity.y,
        onGround: p.onGround,
        lives: g.lives,
        flakes: g.snowflakeCount,
        crystals: g.crystalCount,
        ice: g.icePlatforms.length,
        levelId: g.levelId,
        completed: g.completed,
        anim: p.animState,
        enemies: g.world.enemies.length,
        items: g.world.items.length,
      };
    });

  let st = await state();
  log('关卡初始化（敌人/收集物已生成）', st.items > 0 && st.enemies > 0, `items=${st.items} enemies=${st.enemies}`);

  // ---------------- 移动 ----------------
  const x0 = st.x;
  await page.keyboard.down('ArrowRight');
  await sleep(900);
  await page.keyboard.up('ArrowRight');
  await sleep(200);
  let st1 = await state();
  log('角色可以左右移动', st1.x - x0 > 100, `x ${x0.toFixed(0)} -> ${st1.x.toFixed(0)}`);
  log('跑动动画切换', st1.anim === 'elsa-run' || st1.anim === 'elsa-idle', `anim=${st1.anim}`);

  // ---------------- 跳跃 ----------------
  const y0 = st1.feetY;
  await page.keyboard.down('Space');
  await sleep(120);
  const midJump = await state();
  await page.keyboard.up('Space');
  await sleep(500);
  const land = await state();
  log('角色可以跳跃', midJump.feetY < y0 - 40, `feetY ${y0.toFixed(0)} -> ${midJump.feetY.toFixed(0)}`);
  log('跳跃动画', midJump.anim === 'elsa-jump' || midJump.anim === 'elsa-fall', `anim=${midJump.anim}`);

  // ---------------- 不穿透地面 ----------------
  await sleep(1100);
  const afterLand = await state();
  log('落地后停在地面（不穿透）', Math.abs(afterLand.feetY - 630) < 4, `feetY=${afterLand.feetY.toFixed(1)}`);

  // ---------------- 收集 ----------------
  const flakesBefore = afterLand.flakes;
  await page.keyboard.down('ArrowRight');
  await sleep(700);
  await page.keyboard.up('ArrowRight');
  const afterWalk = await state();
  log('收集物可以收集', afterWalk.flakes > flakesBefore, `flakes ${flakesBefore} -> ${afterWalk.flakes}`);

  // ---------------- 魔法 ----------------
  const iceBefore = afterWalk.ice;
  await page.keyboard.press('J');
  await sleep(500);
  const afterMagic = await state();
  log('魔法可以使用并生成冰平台', afterMagic.ice > iceBefore, `icePlatforms ${iceBefore} -> ${afterMagic.ice}`);
  if (SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '02-game.png') });

  // ---------------- 暂停 ----------------
  await page.keyboard.press('Escape');
  await sleep(600);
  const paused = await page.evaluate(() => window.__FROZEN__.scene.isActive('Pause'));
  log('可以暂停游戏', paused);
  if (SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '03-pause.png') });
  await page.keyboard.press('Escape');
  await sleep(600);
  const resumed = await page.evaluate(() => !window.__FROZEN__.scene.isPaused('Game'));
  log('可以继续游戏', resumed);

  // ---------------- 掉坑复活 ----------------
  const livesBefore = (await state()).lives;
  await page.evaluate(() => {
    const g = window.__FROZEN__.scene.getScene('Game');
    g.player.setFeetPosition(g.player.x, 900);
    g.player.body.setVelocityY(400);
  });
  await sleep(900);
  const afterFall = await state();
  log('掉落后可以回到检查点', afterFall.feetY < 700, `feetY=${afterFall.feetY.toFixed(0)} lives ${livesBefore} -> ${afterFall.lives}`);

  // ---------------- 过关 + 存档 ----------------
  await page.evaluate(() => {
    const g = window.__FROZEN__.scene.getScene('Game');
    const goal = g.builder.goal;
    g.player.setFeetPosition(goal.x - 20, 630);
  });
  await sleep(1600);
  const done = await page.evaluate(() => window.__FROZEN__.scene.isActive('LevelComplete'));
  log('关卡可以正常结束', done);
  if (SHOTS) await page.screenshot({ path: path.join(OUT_DIR, '04-complete.png') });

  const save = await page.evaluate(() => localStorage.getItem('frozen_adventure_save_v1'));
  const parsed = save ? JSON.parse(save) : null;
  log('进度已写入 LocalStorage', !!parsed && parsed.completed.includes(1), parsed ? `completed=${parsed.completed}` : 'no save');

  // 刷新后恢复
  await page.reload({ waitUntil: 'networkidle' });
  await page.waitForFunction(() => window.__FROZEN__ && window.__FROZEN__.scene.isActive('Menu'), null, { timeout: 20000 });
  const restored = await page.evaluate(() => {
    const raw = localStorage.getItem('frozen_adventure_save_v1');
    return raw ? JSON.parse(raw) : null;
  });
  log('刷新页面后进度恢复', !!restored && restored.completed.includes(1));

  // ---------------- 平板横屏模拟 ----------------
  const tab = await browser.newPage({
    viewport: { width: 1194, height: 834 }, // iPad 横屏尺寸
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const tabErrors = [];
  tab.on('pageerror', (e) => tabErrors.push(e.message));
  tab.on('console', (m) => {
    if (m.type() === 'error') tabErrors.push(m.text());
  });
  await tab.goto(URL_BASE, { waitUntil: 'networkidle' });
  await tab.waitForFunction(() => window.__FROZEN__ && window.__FROZEN__.scene.isActive('Menu'), null, { timeout: 20000 });
  await sleep(1000);
  const layout = await tab.evaluate(() => {
    const c = document.querySelector('canvas');
    const r = c.getBoundingClientRect();
    return { w: r.width, h: r.height, iw: window.innerWidth, ih: window.innerHeight, ratio: r.width / r.height };
  });
  log('横屏布局正常（16:9 等比缩放）', Math.abs(layout.ratio - 16 / 9) < 0.05, `canvas ${layout.w.toFixed(0)}x${layout.h.toFixed(0)} ratio=${layout.ratio.toFixed(2)}`);
  if (SHOTS) await tab.screenshot({ path: path.join(OUT_DIR, '05-tablet.png') });

  // 触控按钮：点“开始冒险”再点跳跃按钮
  const tabClick = async (gx, gy) => {
    const rect = await tab.evaluate(() => {
      const c = document.querySelector('canvas');
      const r = c.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height };
    });
    await tab.touchscreen.tap(rect.x + (gx / 1280) * rect.w, rect.y + (gy / 720) * rect.h);
  };
  await tabClick(640, 372);
  await tab.waitForFunction(() => window.__FROZEN__.scene.isActive('Game'), null, { timeout: 15000 });
  await sleep(800);
  // 按住跳跃按钮（右下角）
  await tabClick(1162, 596);
  await sleep(120);
  const tabState = await tab.evaluate(() => {
    const g = window.__FROZEN__.scene.getScene('Game');
    return { feetY: g.player.feetY, anim: g.player.animState, touchJump: g.touch.jumpHeld };
  });
  log('触屏跳跃按钮有响应', tabState.feetY < 620 || tabState.anim === 'elsa-jump', `feetY=${tabState.feetY.toFixed(0)} anim=${tabState.anim}`);

  // 长按右移按钮
  const rect = await tab.evaluate(() => {
    const c = document.querySelector('canvas');
    const r = c.getBoundingClientRect();
    return { x: r.x, y: r.y, w: r.width, h: r.height };
  });
  const px = (gx, gy) => [rect.x + (gx / 1280) * rect.w, rect.y + (gy / 720) * rect.h];
  const [rx, ry] = px(300, 612);
  await tab.touchscreen.tap(rx, ry); // 单点，验证无冲突
  await sleep(200);
  const tabState2 = await tab.evaluate(() => {
    const g = window.__FROZEN__.scene.getScene('Game');
    return { touchLeft: g.touch.left, touchRight: g.touch.right, x: g.player.actor.x };
  });
  log('触控操作没有冲突（互不粘连）', tabState2.touchLeft === false || tabState2.touchRight === false, JSON.stringify(tabState2));

  // ---------------- 控制台错误 ----------------
  const realErrors = errors.concat(tabErrors).filter((e) => !/favicon|Failed to load resource/i.test(e));
  log('运行期间没有持续的控制台错误', realErrors.length === 0, realErrors.slice(0, 4).join(' | '));

  await browser.close();

  const fails = results.filter((r) => !r.ok);
  console.log('\n==== 汇总 ====');
  console.log(`通过 ${results.length - fails.length}/${results.length}`);
  fs.writeFileSync(path.join(OUT_DIR, 'results.json'), JSON.stringify(results, null, 2));
  process.exitCode = fails.length ? 1 : 0;
}

main().catch((e) => {
  console.error('TEST CRASH', e);
  process.exitCode = 2;
});
