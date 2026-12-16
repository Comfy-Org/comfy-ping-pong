// The picture setting, the wait before you're let in, and the TV left off: on a phone and on a desktop.
//   node tests/quality-test.mjs [--url=…]
import { chromium, sleep, UA, URL, OUT, enter } from './env.mjs';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
let pass = 0, fail = 0;
const check = (name, ok, detail = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const picture = (page) => page.evaluate(() => {
  const g = game, r = g.renderer;
  const vis = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  let lights = 0, casting = 0, glass = 0, clearGlass = 0; const sizes = new Set(); const seen = new Set();
  g.scene.traverse((o) => { if (o.isLight && vis(o)) { lights++; if (o.castShadow) casting++; } for (const m of [].concat(o.material ?? [])) { if (!m || seen.has(m)) continue; seen.add(m); if (m.isMeshPhysicalMaterial && m.transparent && vis(o)) { glass++; if (m.transmission > 0) clearGlass++; } for (const k in m) { const t = m[k]; if (t?.isTexture && !t.isCanvasTexture && t.image && vis(o) && !(t.image instanceof HTMLCanvasElement && !t.source.__small) ) { const i = t.image; sizes.add(Math.max(i.naturalWidth || i.width || 0, i.naturalHeight || i.height || 0)); } } } });
  return { ratio: r.getPixelRatio(), top: g.resolution.ratios[0], floor: g.resolution.ratios.at(-1), aa: r.getContextAttributes().antialias, lights, casting, clearGlass, biggest: Math.max(...sizes), fitted: g._fitted, tvAsleep: g.tv.asleep, tvItems: g.tv.items.length, budget: g.arena.lightBudget?.budget, world: g.explore.world };
});

// ---------------------------------------------------------------- phone
for (const [name, w, h] of [['phone-portrait', 390, 844], ['phone-landscape', 844, 390], ['duo-open-portrait', 626, 890]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: UA });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  page.on('console', (m) => m.type() === 'error' && !/compute-pressure|favicon|ERR_|Failed to load resource/.test(m.text()) && errors.push(m.text().slice(0, 200)));
  const cdp = await ctx.newCDPSession(page);
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const shot = (step) => page.screenshot({ path: `${OUT}/${name}-${w}x${h}_${step}.png` });
  // A thin connection, and Enter tapped as soon as the menu is up.
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: (6000 * 1024) / 8, uploadThroughput: (1000 * 1024) / 8 });
  await page.goto(URL, { waitUntil: 'commit', timeout: 0 });
  await page.waitForSelector('.lobby .card.menu', { timeout: 0 });
  await tap('.start[data-id=office]');
  await tap('[data-a=ai]');
  await sleep(700);
  // (The game's own code may still be on its way: until it's here there's no game to ask, and no thumbs.)
  const card = await page.evaluate(() => ({ loading: !!document.querySelector('.lobby .card.loading'), text: document.querySelector('.lobby .wait')?.textContent.trim(), active: window.game?.explore.active ?? false, done: window.game?.loading.done ?? false, bar: document.querySelector('.lobby .bar i')?.style.width }));
  check(`[${name}] Enter waits for the office, with a count`, card.loading && !card.active && /\d+%/.test(card.text ?? ''), JSON.stringify(card));
  check(`[${name}] the thumbs are put away while it waits`, await page.evaluate(() => !window.touch || window.touch.mode === 'menu' || getComputedStyle(document.querySelector('.tc-more')).display === 'none'));
  await shot('7-loading');
  // Back to the start screen (a fresh one, with nothing behind it) and in again; then it lets you in by itself once everything's here.
  await tap('.lobby [data-a=back]');
  await page.waitForFunction(() => !!document.querySelector('.lobby .card.menu') && window.game === undefined, null, { timeout: 0 });
  check(`[${name}] Back returns to the start screen, with no game behind it`, await page.evaluate(() => !!document.querySelector('.lobby .card.menu') && window.game === undefined && !document.querySelector('canvas')));
  const t0 = Date.now();
  await enter(page, { start: 'office', tap });
  const st = await page.evaluate(() => ({ seats: !!game.explore.seats, done: game.loading.done, hidden: document.querySelector('.lobby').hidden, props: game.arena.props?.length, pending: game.warmup.pending }));
  check(`[${name}] you're let in once it's all here and ready to draw`, st.seats && st.done && st.hidden && st.props > 30, `${JSON.stringify(st)} after ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await sleep(3000);

  let p = await picture(page);
  check(`[${name}] Auto on a phone: at most 1.5 pixels a point, down to 0.75`, p.top === 1.5 && Math.abs(p.floor - 0.75) < 1e-6 && p.ratio <= 1.5, `ratio ${p.ratio}, steps ${p.top}…${p.floor}`);
  check(`[${name}] Auto: 8 budgeted lights, 2 casting shadows`, p.budget.shadow === 2 && p.budget.spot === 5 && p.casting === 2, `lights ${p.lights}, casting ${p.casting}, budget ${JSON.stringify(p.budget)}`);
  check(`[${name}] Auto: pictures at half size`, p.biggest <= 1024, `biggest ${p.biggest}`);
  check(`[${name}] Auto: the TV is off, and nothing was fetched for it`, p.tvAsleep && p.tvItems === 0);

  // The sheet's Picture row.
  await tap('.tc-more');
  await sleep(300);
  const sheet = await page.evaluate(() => { const c = document.querySelector('.tc-card').getBoundingClientRect(); const row = document.querySelector('[data-is=quality]'); const r = row.getBoundingClientRect(); const close = document.querySelector('.tc-card .close').getBoundingClientRect(); return { fits: c.top >= 0 && c.bottom <= innerHeight + 0.5 || document.querySelector('.tc-card').scrollHeight > document.querySelector('.tc-card').clientHeight, on: row.querySelector('.on')?.textContent, rowIn: r.left >= c.left && r.right <= c.right + 0.5, closeIn: close.bottom <= innerHeight + 0.5, tv: document.querySelector('[data-is=tv]').textContent.trim(), tvHidden: document.querySelector('[data-is=tv]').hidden, clipHidden: document.querySelector('[data-is=clip]').hidden, buttons: [...row.querySelectorAll('button')].map((b) => Math.round(b.getBoundingClientRect().width)) }; });
  check(`[${name}] ⋯ has Picture: Low / Auto / High, Auto lit`, sheet.on === 'Auto' && sheet.rowIn && sheet.closeIn && sheet.buttons.every((b) => b >= 44), JSON.stringify(sheet));
  check(`[${name}] the TV's row says it's off (one press turns it on)`, !sheet.tvHidden && /^TV\s+Off$/.test(sheet.tv.replace(/\s+/g, ' ')) && sheet.clipHidden, sheet.tv);
  await shot('8-picture-setting');
  await tap('[data-quality=low]');
  await sleep(1500);
  p = await picture(page);
  check(`[${name}] Low: 1 pixel a point, no shadows`, p.top === 1 && p.ratio <= 1 && p.casting === 0 && p.budget.shadow === 0, `ratio ${p.ratio}, casting ${p.casting}`);
  check(`[${name}] Low is lit in the sheet and remembered`, await page.evaluate(() => document.querySelector('[data-is=quality] .on')?.textContent === 'Low' && localStorage.getItem('quality') === 'low'));
  await tap('[data-quality=high]');
  await sleep(2500);
  p = await picture(page);
  check(`[${name}] High: what a desktop draws`, p.top === 2 && p.budget.shadow === 5 && p.budget.spot === 10 && p.casting >= 5 && p.biggest >= 2048 && !p.tvAsleep, `ratio top ${p.top}, casting ${p.casting}, biggest picture ${p.biggest}, tv asleep ${p.tvAsleep}`);
  await tap('[data-quality=auto]');
  await sleep(1500);
  p = await picture(page);
  check(`[${name}] back to Auto`, p.top === 1.5 && p.casting === 2 && p.biggest <= 1024, `casting ${p.casting}, biggest ${p.biggest}`);
  await tap('.tc-card .close');
  // Walk a little after all that switching: still drawing, nothing thrown.
  const R = await page.evaluate(() => window.touch.reach);
  const a = await page.evaluate(() => ({ ...game.players[game.localSide].walk.pos }));
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: w * 0.22, y: h * 0.72, id: 1 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: w * 0.22, y: h * 0.72 + R, id: 1 }] });
  await sleep(1500);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const b = await page.evaluate(() => ({ ...game.players[game.localSide].walk.pos }));
  check(`[${name}] still walks after switching`, Math.hypot(b.x - a.x, b.z - a.z) > 0.8, `${Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)} m`);
  await shot('9-after-switching');
  check(`[${name}] no page errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}

// ---------------------------------------------------------------- phone: the TV wakes when asked
{
  const ctx = await browser.newContext({ viewport: { width: 626, height: 890 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true, userAgent: UA });
  const page = await ctx.newPage();
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  let purz = 0;
  page.on('request', (r) => /\/purz\//.test(r.url()) && purz++);
  await page.goto(URL);
  await enter(page, { start: 'office', tap });
  await page.waitForFunction(() => !!game.explore.seats, null, { timeout: 0 });
  await sleep(2500);
  check('[tv] nothing asked of purz.tv until it is switched on', purz === 0, `${purz} requests`);
  await tap('.tc-more');
  await tap('[data-is=tv]');
  await page.waitForFunction(() => game.tv.items.length > 0 || game.tv.failures > 0, null, { timeout: 30000 }).catch(() => {});
  await sleep(1500);
  const tv = await page.evaluate(() => ({ asleep: game.tv.asleep, items: game.tv.items.length, src: !!game.tv.video.src, label: document.querySelector('[data-is=tv]').textContent.replace(/\s+/g, ' ').trim(), clipHidden: document.querySelector('[data-is=clip]').hidden }));
  check('[tv] one press switches it on (muted), and the rows become sound and next clip', !tv.asleep && tv.items > 0 && tv.src && /^TV sound Off$/.test(tv.label) && !tv.clipHidden && purz > 0, JSON.stringify({ ...tv, purz }));
  await ctx.close();
}

// ---------------------------------------------------------------- desktop: as it was
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 200)));
  let purz = 0;
  page.on('request', (r) => /\/purz\//.test(r.url()) && purz++);
  await page.goto(URL);
  await enter(page, { start: 'office' });
  await page.waitForFunction(() => !!game.explore.seats, null, { timeout: 0 });
  await sleep(5000);
  const p = await picture(page);
  check('[desktop] full quality, never fitted: 2 pixels a point down to 1, 5 + 10 + 2 lights, 5 casting, full-size pictures, edge smoothing', p.top === 2 && p.floor === 1 && p.aa && p.fitted === undefined && p.budget.shadow === 5 && p.budget.spot === 10 && p.budget.point === 2 && p.casting >= 5 && p.biggest >= 2048, JSON.stringify(p));
  check('[desktop] the TV plays by itself', !p.tvAsleep && p.tvItems > 0 && purz > 0, `${p.tvItems} clips, ${purz} requests`);
  check('[desktop] no touch UI', await page.evaluate(() => !document.body.classList.contains('touch')));
  // The street's glass is still seen through.
  await page.evaluate(() => game.explore.elevator.startOn('lobby'));
  await page.waitForFunction(() => game.explore.world === 'lobby', null, { timeout: 60000 });
  await sleep(3000);
  const s = await picture(page);
  check('[desktop] the street keeps its see-through glass', s.clearGlass >= 1 && s.fitted === undefined, `see-through ${s.clearGlass}`);
  check('[desktop] no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await ctx.close();
}
console.log(`\n${pass} passed, ${fail} failed`);
await browser.close();
