import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args: ['--disable-webgl'],
});
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (e) => {
  errors.push(e.message);
  if (errors.length < 4) console.log(e.stack);
});
const wait = (ms) => page.waitForTimeout(ms);
const scene = (key) =>
  page.waitForFunction((k) => window.__FROZEN__?.scene.isActive(k), key, { timeout: 6000 });
async function shot(n) {
  if (process.env.SHOTS) await page.screenshot({ path: '../' + n + '.jpg', quality: 93 });
}
try {
  await page.goto(pathToFileURL('Aurora.html').href);
  await scene('Menu');
  await wait(650);
  await page.mouse.click(220, 535);
  await scene('WorldMap');
  await wait(490);
  await shot('map');
  await page.mouse.click(182, 350);
  await scene('Hud');
  const run = async (fn, arg) =>
    page.evaluate(
      ([code, x]) =>
        Function('s', 'a', 'return (' + code + ')(s,a)')(window.__FROZEN__.scene.getScene('Game'), x),
      [fn.toString(), arg],
    );
  for (let id = 1; id <= 5; id++) {
    await scene('Hud');
    await wait(450);
    assert.equal(await run((s) => s.levelId), id);
    const result = await run((s) => {
      const p = s.player;
      const m = s.builder.movers[0];
      const cp = s.world.checkpoints[0];
      p.setFeetPosition(cp.x, cp.y - 2);
      return [m?.platform.x, m?.platform.y, cp.x];
    });
    await wait(360);
    assert.equal(await run((s) => s.checkpointPos?.x), result[2]);
    await run((s) => s.onPlayerFall());
    await wait(300);
    assert(Math.abs((await run((s) => s.player.x)) - result[2]) < 45);
    if (id >= 2 && id <= 4)
      assert(
        await run((s, old) => {
          const m = s.builder.movers[0];
          return Math.hypot(m.platform.x - old[0], m.platform.y - old[1]) > 10;
        }, result),
      );
    if (id === 3 || id === 4) {
      await run((s) => s.player.setFeetPosition(s.level.goal, 630));
      await wait(100);
      assert(!(await run((s) => s.completed)));
      for (let n = 0; n < (id === 3 ? 3 : 2); n++) {
        await run((s, i) => {
          const sw = s.world.switches[i];
          s.player.setFeetPosition(sw.x, sw.y - 1);
        }, n);
        await wait(140);
      }
      assert(await run((s) => s.world.gates[0].open && s.world.gates[0].body.body.enable));
    }
    if (id < 5) await run((s) => s.player.setFeetPosition(s.level.goal, 630));
    else {
      await run((s) => s.player.setFeetPosition(4110, 630));
      await wait(2050);
      await shot('boss');
      for (let n = 0; n < 6; n++) {
        await run((s) => {
          const b = s.world.boss;
          s.player.setFeetPosition(b.x - 105, 418);
          s.castMagic();
        });
        await wait(1020);
      }
      assert(await run((s) => s.bossDead));
      await run((s) => {
        const c = s.bossCores[0];
        s.player.setFeetPosition(c.x, c.image.y + 65);
      });
    }
    await scene('LevelComplete');
    await wait(630);
    console.log('chapter', id, 'clear');
    if (id === 1) await shot('score');
    await page.keyboard.press('Enter');
    await wait(400);
  }
  await scene('Ending');
  await shot('end');
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.frozen_adventure_save_v1).completed.length),
    5,
  );
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
