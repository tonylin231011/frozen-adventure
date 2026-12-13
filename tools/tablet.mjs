import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.BROWSER || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  args: ['--disable-webgl'],
});
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    localStorage.setItem('frozen_adventure_save_v1', JSON.stringify({completed:[1],unlocked:[1,2,3,4,5]}));
    const add = CanvasGradient.prototype.addColorStop;
    CanvasGradient.prototype.addColorStop = function(pos,color) {
      if (/^#([a-f0-9]{8}|[a-f0-9]{4})$/i.test(color)) throw Error(color);
      return add.call(this,pos,color);
    };
  });
  const active = key => page.waitForFunction(k=>window.__FROZEN__?.scene.isActive(k),key,{timeout:30000});
  for (let i=0;i<=5;i++) {
    await page.goto(process.argv[2] || pathToFileURL('Aurora.html').href);
    await active('Menu');
    if (i===0) await page.touchscreen.tap(306,450);
    else {
      await page.touchscreen.tap(220,535);
      await active('WorldMap');
      await page.touchscreen.tap(182+229*(i-1),350);
    }
    await active('Hud');
    await page.waitForTimeout(350);
    const id = await page.evaluate(()=>window.__FROZEN__.scene.getScene('Game').levelId);
    assert.equal(id,i||2);
    assert.deepEqual(errors,[]);
    console.log(i||'continue',id);
  }
} finally { await browser.close(); }

