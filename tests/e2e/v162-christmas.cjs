'use strict';
// Production Web on localhost only. No database, account, external network or deployment.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const { chromium, expect } = require(process.env.PLAYWRIGHT_MODULE || '/usr/lib/chatgpt/resources/cua_node/lib/node_modules/playwright/test');
const base = 'http://127.0.0.1:3162', output = 'test-results/v162';
fs.mkdirSync(output, { recursive: true });
const checks = [];
function check(name, details = {}) { checks.push({ name, ...details }); console.log('PASS', name, JSON.stringify(details)); }
async function setup(browser, options = {}) {
  const context = await browser.newContext(options);
  await context.route('**/*', route => ['127.0.0.1', 'localhost'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
  await context.addInitScript(() => {
    localStorage.setItem('ks-analytics-consent', 'denied');
    const NativeAudio = window.Audio;
    window.__audioEvents = [];
    window.Audio = function (...args) {
      const audio = new NativeAudio(...args); window.__music = audio;
      for (const name of ['playing', 'pause', 'ended', 'error', 'timeupdate']) audio.addEventListener(name, () => window.__audioEvents.push({ name, time: audio.currentTime, wall: performance.now() }));
      return audio;
    };
    window.Audio.prototype = NativeAudio.prototype;
  });
  const page = await context.newPage();
  const audioRequests = [], errors = [];
  page.on('request', request => { if (request.url().includes('jingle-bells-01-39')) audioRequests.push(request.url()); });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base); await expect(page.locator('.christmas-scene')).toBeVisible();
  return { context, page, audioRequests, errors };
}
async function activate(page, selector) {
  await page.locator(selector).focus();
  await page.waitForTimeout(80); // Let focus-triggered WAAPI pause settle before locating the moving target.
  const box = await page.locator(selector).boundingBox();
  if (page.viewportSize().width < 600) await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  else await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}
async function overflow(page) { assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false); }

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
  try {
    for (const width of [1440, 390, 320]) {
      const { context, page, audioRequests, errors } = await setup(browser, { viewport: { width, height: width > 600 ? 1000 : 844 }, isMobile: width < 600, hasTouch: width < 600 });
      await page.waitForTimeout(400); await overflow(page);
      assert.equal(audioRequests.length, 0); assert.equal(await page.evaluate(() => !!window.__music), false);
      await expect(page.locator('.version-badge')).toHaveText('v1.6.2');
      assert.ok(await page.locator('use').first().evaluate(node => node.getBBox().width > 0));
      const before = await page.locator('.christmas-traveler').boundingBox();
      await page.waitForTimeout(300);
      const after = await page.locator('.christmas-traveler').boundingBox();
      assert.ok(after.x > before.x);
      for (const direction of ['left', 'right']) {
        await page.locator('.christmas-traveler').evaluate(node => { const a = node.getAnimations()[0]; a.currentTime = a.effect.getTiming().duration - 50; });
        await expect(page.locator('.christmas-scene')).toHaveAttribute('data-direction', direction);
        const flip = await page.locator('.christmas-facing').evaluate(node => getComputedStyle(node).transform);
        assert.equal(flip.startsWith('matrix(-1'), direction === 'left');
      }
      check(`${width}: walks right, turns both ways with cart; SVG, version, no overflow or audio preload`);
      if (width === 1440) {
        const santaBox = await page.locator('.christmas-santa').boundingBox();
        await page.mouse.move(santaBox.x + santaBox.width / 2, santaBox.y + santaBox.height / 2);
        await expect(page.locator('.christmas-scene')).toHaveAttribute('data-greeting', 'true');
        assert.equal(await page.locator('.christmas-head-front').evaluate(node => getComputedStyle(node).opacity), '1');
        const x = (await page.locator('.christmas-traveler').boundingBox()).x;
        await page.waitForTimeout(250); assert.ok(Math.abs((await page.locator('.christmas-traveler').boundingBox()).x - x) < 1);
        await page.mouse.move(900, 300); await expect(page.locator('.christmas-scene')).toHaveAttribute('data-greeting', 'false');
        const arm = await page.locator('.christmas-arm').evaluate(node => { const a = node.getAnimations()[0]; a.currentTime = 0; const first = getComputedStyle(node).transform; a.currentTime = 8600; return { first, waving: getComputedStyle(node).transform }; });
        assert.notEqual(arm.first, arm.waving);
        check('desktop: hover pauses and turns face; leaving resumes; periodic wave changes arm');
      }
      await page.locator('.cookie-preference-link').click(); await expect(page.locator('.cookie-notice')).toBeVisible();
      await page.getByRole('button', { name: 'Yalnızca Gerekli Olanlar', exact: true }).click();
      await expect(page.locator('.cookie-notice')).toHaveCount(0);
      await page.locator('.header-actions a[href="/login"]').click({ trial: true });
      await page.evaluate(() => window.scrollTo(0, 500)); await expect(page.locator('.home-help-button')).toBeVisible();
      await page.locator('.home-help-button').click(); await expect(page.locator('#home-help-bubble')).toBeVisible();
      await page.locator('.home-help-button').click(); await page.evaluate(() => window.scrollTo(0, 0));
      check(`${width}: consent, help and home link remain clickable`);
      await page.mouse.move(width / 2, 200); await page.locator('.header-actions a[href="/login"]').focus();
      await page.waitForFunction(() => document.querySelectorAll('.christmas-gift').length >= 6, null, { timeout: 13000 });
      const giftData = await page.locator('.christmas-gift').evaluateAll(nodes => ({ count: nodes.length, trails: nodes.filter(n => n.querySelector('.christmas-wind')).length, paths: new Set(nodes.map(n => JSON.stringify(n.getAnimations()[0].effect.getKeyframes()))).size }));
      assert.ok([6, 7].includes(giftData.count)); assert.equal(giftData.trails, giftData.count); assert.equal(giftData.paths, giftData.count);
      await page.waitForTimeout(550);
      await page.screenshot({ path: `${output}/gifts-${width}.png` });
      await expect(page.locator('.christmas-gift')).toHaveCount(0, { timeout: 4000 });
      check(`${width}: 6–7 distinct trajectories with wind trails, cleaned after flight`, giftData);
      assert.equal(await page.locator('.christmas-spark').count(), 0);
      await activate(page, '.christmas-music');
      await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'true');
      assert.ok(audioRequests.length > 0); assert.equal(await page.locator('.christmas-spark').count(), 0);
      const clip = await page.evaluate(() => ({ time: window.__music.currentTime, duration: window.__music.duration, loop: window.__music.loop, notes: getComputedStyle(document.querySelector('.christmas-notes')).opacity }));
      assert.ok(clip.time < 2); assert.equal(clip.duration, 38); assert.equal(clip.loop, false); assert.equal(clip.notes, '1');
      await activate(page, '.christmas-music'); await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'false');
      assert.equal(await page.evaluate(() => window.__music.paused && window.__music.currentTime === 0), true);
      await activate(page, '.christmas-santa'); await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'true');
      const sparks = await page.locator('.christmas-spark').count(); assert.equal(sparks, width > 600 ? 48 : 18);
      // Rapid native click events while a show is active must never create another show.
      await page.locator('.christmas-santa').evaluate(node => { for (let i = 0; i < 12; i++) node.click(); });
      assert.ok(await page.locator('.christmas-spark').count() <= sparks);
      await page.waitForTimeout(800);
      await page.screenshot({ path: `${output}/fireworks-${width}.png` });
      await expect(page.locator('.christmas-spark')).toHaveCount(0, { timeout: 4000 });
      check(`${width}: real audio starts at clip beginning, second click stops; only Santa starts bounded fireworks`, { sparks, clip });
      if (width === 1440) {
        // Stop the rapid-click sequence, then let the whole real recording play to natural end.
        await page.evaluate(() => window.__music.pause());
        await activate(page, '.christmas-music'); // requested state is still on: stop/reset.
        await activate(page, '.christmas-music');
        await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'true');
        await page.waitForFunction(() => window.__audioEvents.some(e => e.name === 'ended'), null, { timeout: 42000 });
        await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'false');
        const events = await page.evaluate(() => window.__audioEvents);
        const ended = events.find(e => e.name === 'ended'); assert.ok(ended.time <= 38.01);
        const started = events.slice(0, events.indexOf(ended)).findLast(e => e.name === 'playing');
        assert.ok(ended.wall - started.wall >= 37000 && ended.wall - started.wall < 41000);
        assert.equal(await page.locator('.christmas-notes').evaluate(node => getComputedStyle(node).opacity), '0');
        await page.waitForTimeout(800); assert.equal(await page.evaluate(() => window.__music.paused), true);
        fs.writeFileSync(`${output}/audio-events.json`, JSON.stringify(events, null, 2));
        check('real 38-second clip reaches natural end, notes stop and playback does not repeat', { ended });
      }
      await activate(page, '.christmas-music');
      // Error cleanup is a synthetic media event; playback above uses the real local AAC file.
      await page.evaluate(() => window.__music.dispatchEvent(new Event('error')));
      await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'false');
      assert.equal(await page.evaluate(() => window.__music.paused), true);
      await activate(page, '.christmas-music'); await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'true');
      await page.locator('.christmas-close').focus(); await page.keyboard.press('Enter');
      await expect(page.locator('.christmas-scene')).toHaveCount(0); assert.equal(page.url(), base + '/');
      assert.equal(await page.evaluate(() => window.__music.paused), true);
      await page.reload(); await page.waitForTimeout(300); await expect(page.locator('.christmas-scene')).toHaveCount(0);
      const secondTab = await context.newPage(); await secondTab.goto(base); await secondTab.waitForTimeout(300);
      await expect(secondTab.locator('.christmas-scene')).toHaveCount(0); await secondTab.close();
      assert.deepEqual(errors, []); await overflow(page);
      check(`${width}: media error clears notes; keyboard close stops music, keeps home, survives reload and a new tab`);
      await context.close();
    }
    const { context, page, errors } = await setup(browser, { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const initial = await page.locator('.christmas-traveler').boundingBox(); await page.waitForTimeout(800);
    assert.equal((await page.locator('.christmas-traveler').boundingBox()).x, initial.x);
    await page.locator('.christmas-music').focus(); await page.keyboard.press('Space');
    await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'true');
    await activate(page, '.christmas-santa'); await page.waitForTimeout(11000);
    assert.equal(await page.locator('.christmas-effects > *').count(), 0);
    assert.equal(await page.locator('.christmas-notes').evaluate(node => getComputedStyle(node).display), 'none');
    await page.screenshot({ path: `${output}/reduced-motion-390.png` });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    await activate(page, '.christmas-music'); await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'true');
    // Visibility event emulation verifies pause and cleanup without depending on headless focus policy.
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: true }); document.dispatchEvent(new Event('visibilitychange')); });
    await expect(page.locator('.christmas-scene')).toHaveAttribute('data-paused', 'true');
    await expect(page.locator('.christmas-scene')).toHaveAttribute('data-playing', 'false');
    await page.waitForTimeout(80); // WAAPI pause settles on the next compositor frame.
    const hiddenX = (await page.locator('.christmas-traveler').boundingBox()).x; await page.waitForTimeout(300);
    assert.equal((await page.locator('.christmas-traveler').boundingBox()).x, hiddenX);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, value: false }); document.dispatchEvent(new Event('visibilitychange')); });
    await expect(page.locator('.christmas-scene')).toHaveAttribute('data-paused', 'false');
    assert.equal(await page.evaluate(() => window.__music.paused), true);
    await page.goto(base + '/login'); await expect(page.locator('.christmas-scene')).toHaveCount(0);
    assert.deepEqual(errors, []); check('reduced motion is static, no flights/fireworks, keyboard music works; hidden tab pauses, returning does not restart audio; login has no Santa');
    await context.close();
    const fresh = await setup(browser, { viewport: { width: 1440, height: 1000 } });
    await expect(fresh.page.locator('.christmas-scene')).toBeVisible(); await fresh.context.close();
    check('new browser session shows Santa again');
  } finally {
    fs.writeFileSync(`${output}/browser-checks.json`, JSON.stringify(checks, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
