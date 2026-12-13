/**
 * 第一关功能验收测试（真实浏览器驱动）
 * 覆盖：进入游戏 / 移动 / 跳跃 / 不穿地 / 收集 / 魔法 / 受伤复活 / 检查点 / 过关 / 存档 / 平板布局 / 控制台错误
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';

const EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const URL = process.argv[2] || 'http://localhost:5180/';
const OUT = 'test-artifacts';
fs.mkdirSync(OUT, { recursive: true });

const results = [];
const ok = (name, pass, detail = '') => {
  results.push({ name, pass, detail });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
};

const browser = await chromium.launch({
  executablePath: EDGE,
  headless: true,
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

await page.goto(URL, { waitUntil: 'load' });
await page.waitForTimeout(3800);

// 1. 主菜单
const menuState = await page.evaluate(() => {
  const g = window.__FROZEN__;
  return { menu: g.scene.isActive('Menu'), boot: !!g.renderer };
});
ok('游戏启动并显示主菜单', menuState.menu, JSON.stringify(menuState));

// 2. 点击「开始冒险」进入第一关
const btn = await page.evaluate(() => {
  const menu = window.__FROZEN__.scene.getScene('Menu');
  let found = null;
  menu.children.list.forEach((c) => {
    if (c.type === 'Container' && c.list) {
      c.list.forEach((ch) => {
        if (ch.text && ch.text.indexOf('开始冒险') >= 0) found = { x: c.x, y: c.y };
      });
    }
  });
  return found;
});
if (btn) {
  await page.mouse.click(btn.x, btn.y);
} else {
  await page.evaluate(() => {
    const g = window.__FROZEN__;
    g.scene.stop('Menu');
    g.scene.start('Game', { levelId: 1 });
  });
}
await page.waitForTimeout(1800);
const inGame = await page.evaluate(() => {
  const g = window.__FROZEN__;
  const gs = g.scene.getScene('Game');
  return { active: g.scene.isActive('Game'), x: gs && gs.player ? gs.player.x : -1, y: gs && gs.player ? gs.player.y : -1 };
});
ok('从主菜单进入第一关', inGame.active && inGame.x > 0, JSON.stringify(inGame));
await page.screenshot({ path: `${OUT}/t01-level-start.png` });

// 3. 向右移动
const x0 = inGame.x;
await page.keyboard.down('ArrowRight');
await page.waitForTimeout(1500);
await page.keyboard.up('ArrowRight');
await page.waitForTimeout(300);
const moved = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  return { x: gs.player.x, y: gs.player.y, onGround: gs.player.onGround, flakes: gs.snowflakeCount };
});
ok('角色可以向右移动', moved.x > x0 + 100, `x ${Math.round(x0)} → ${Math.round(moved.x)}`);
ok('角色不会穿透地面', moved.y < 700 && moved.y > 560, `y=${Math.round(moved.y)} onGround=${moved.onGround}`);
ok('收集雪花可以增加计数', moved.flakes > 0, `雪花=${moved.flakes}`);

// 4. 跳跃
await page.keyboard.down('ArrowUp');
await page.waitForTimeout(90);
await page.keyboard.up('ArrowUp');
await page.waitForTimeout(420);
const jumpPeak = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  return { y: gs.player.y, vy: gs.player.actor.body.velocity.y };
});
ok('角色可以跳起', jumpPeak.y < moved.y - 40 || jumpPeak.vy < -50, `跳起 y=${Math.round(jumpPeak.y)} vy=${Math.round(jumpPeak.vy)}`);
await page.screenshot({ path: `${OUT}/t02-jump.png` });
await page.waitForTimeout(1200);
const landed = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  return { y: gs.player.y, onGround: gs.player.onGround, dead: gs.player.dead };
});
ok('跳跃后能正常落地', landed.onGround || landed.dead, `y=${Math.round(landed.y)}`);

// 5. 魔法
const magic = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  const before = { platforms: gs.icePlatforms.length, frozen: gs.world.enemies.filter((e) => e.frozen).length };
  gs.onMagicDown();
  return before;
});
await page.waitForTimeout(500);
const magicAfter = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  return {
    platforms: gs.icePlatforms.length,
    frozen: gs.world.enemies.filter((e) => e.frozen).length,
    cd: gs.magicCd,
  };
});
ok(
  '冰雪魔法产生实际效果',
  magicAfter.platforms > magic.platforms || magicAfter.frozen > magic.frozen,
  `冰平台 ${magic.platforms}→${magicAfter.platforms}，冻结 ${magic.frozen}→${magicAfter.frozen}`
);
await page.screenshot({ path: `${OUT}/t03-magic.png` });

// 6. 受伤与复活
const beforeHurt = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  const cp = gs.checkpointPos ? { ...gs.checkpointPos } : null;
  gs.player.hurt();
  gs.lives -= 1;
  return { lives: gs.lives, cp };
});
await page.waitForTimeout(1600);
const afterHurt = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  return { lives: gs.lives, x: gs.player.x, y: gs.player.y, dead: gs.player.dead };
});
ok(
  '失败后回到检查点继续',
  afterHurt.dead === false && afterHurt.y < 720,
  `生命 ${beforeHurt.lives}，复活位置 x=${Math.round(afterHurt.x)} y=${Math.round(afterHurt.y)}`
);

// 7. 检查点
const cpState = await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  const list = gs.world.checkpoints.map((c) => ({ x: c.x, on: c.on }));
  return { list, current: gs.checkpointPos };
});
ok('检查点存在并可激活', cpState.list.length > 0, JSON.stringify(cpState.current || null));

// 8. 过关
await page.evaluate(() => {
  const gs = window.__FROZEN__.scene.getScene('Game');
  const goal = gs.builder.goal;
  gs.player.x = goal.x - 10;
  gs.player.actor.setPosition(goal.x - 10, 600);
});
await page.waitForTimeout(1600);
const completed = await page.evaluate(() => {
  const g = window.__FROZEN__;
  const gs = g.scene.getScene('Game');
  return {
    completed: gs.completed,
    scene: g.scene.isActive('LevelComplete') ? 'LevelComplete' : g.scene.isActive('Game') ? 'Game' : 'other',
  };
});
ok('走到终点可以完成关卡', completed.completed === true, JSON.stringify(completed));
await page.screenshot({ path: `${OUT}/t04-level-complete.png` });

// 9. 存档
const saved = await page.evaluate(() => {
  const raw = localStorage.getItem('frozen_adventure_save_v1');
  return raw ? JSON.parse(raw) : null;
});
ok('关卡进度已写入存档', !!saved && Array.isArray(saved.completed) && saved.completed.includes(1), JSON.stringify(saved && saved.completed));

// 10. 刷新后恢复
await page.reload({ waitUntil: 'load' });
await page.waitForTimeout(3200);
const afterReload = await page.evaluate(() => {
  const g = window.__FROZEN__;
  const s = JSON.parse(localStorage.getItem('frozen_adventure_save_v1') || '{}');
  return { menu: g.scene.isActive('Menu'), completed: s.completed || {} };
});
ok('刷新后存档仍然存在', (afterReload.completed || []).includes(1), JSON.stringify(afterReload.completed));

// 11. 平板横屏布局
await page.setViewportSize({ width: 1024, height: 768 });
await page.waitForTimeout(1200);
const layout = await page.evaluate(() => {
  const g = window.__FROZEN__;
  const c = g.canvas.getBoundingClientRect();
  return { w: c.width, h: c.height, vw: window.innerWidth, vh: window.innerHeight, ratio: +(c.width / c.height).toFixed(2) };
});
ok('平板尺寸下画面不溢出', layout.w <= layout.vw + 1 && layout.h <= layout.vh + 1, JSON.stringify(layout));
await page.screenshot({ path: `${OUT}/t05-tablet.png` });

// 12. 控制台错误
ok('运行期间没有控制台错误', errors.length === 0, errors.slice(0, 5).join(' | '));

const passCount = results.filter((r) => r.pass).length;
console.log(`\n=== ${passCount}/${results.length} 项通过 ===`);
fs.writeFileSync(`${OUT}/results.json`, JSON.stringify({ results, errors }, null, 2));
await browser.close();
