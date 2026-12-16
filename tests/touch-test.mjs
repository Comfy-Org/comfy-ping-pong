// Drives the game with emulated fingers at phone sizes and saves screenshots.
//   node tests/touch-test.mjs [name-filter] [--quick] [--url=…]
import { chromium, URL, OUT, enter } from './env.mjs';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
const SIZES = [
  ['duo-open-portrait', 626, 890],
  ['duo-open-landscape', 890, 626],
  ['duo-shut-portrait', 466, 678],
  ['duo-shut-landscape', 678, 466],
  ['phone-portrait', 390, 844],
  ['phone-landscape', 844, 390],
];
const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
const quick = process.argv.includes('--quick');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
let saidGpu = '';
const check = (size, name, ok, detail = '') => {
  results.push({ size, name, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'} [${size}] ${name}${detail ? ' — ' + detail : ''}`);
};

const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });

for (const [name, w, h] of SIZES) {
  if (only && !name.includes(only)) continue;
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true,
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && !/404|Failed to load resource|purz|Permissions policy|youtube/i.test(m.text()) && errors.push(m.text()));
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const shot = (step) => page.screenshot({ path: `${OUT}/${name}-${w}x${h}_${step}.png` });
  const tap = async (sel) => {
    const box = await page.locator(sel).first().boundingBox();
    if (!box) throw new Error(`no box for ${sel}`);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  };
  const state = () => page.evaluate(() => {
    const g = window.game, ex = g.explore, me = g.players[g.localSide];
    return { mode: window.touch.mode, on: window.touch.on, active: ex.active, x: me.walk?.pos.x, z: me.walk?.pos.z, yaw: ex.yaw, pitch: ex.pitch, dist: ex.dist,
      stick: { ...ex.stick }, speed: me.walk?.speed, pills: [...document.querySelectorAll('.tc-actions .tc-chip')].map((p) => p.textContent.trim()),
      scroll: [scrollX, scrollY, document.scrollingElement.scrollTop], scale: visualViewport.scale, vw: innerWidth, vh: innerHeight };
  });
  const teleport = (x, z) => page.evaluate(([x, z]) => { const w = game.players[game.localSide].walk; w.pos.x = x; w.pos.z = z; game.explore._vel?.set(0, 0, 0); }, [x, z]);
  const waitFor = (fn, arg, timeout = 30000) => page.waitForFunction(fn, arg, { timeout });

  try {
    await page.goto(URL);
    await page.waitForSelector('.lobby .card.menu');
    await sleep(quick ? 600 : 1500);
    check(name, 'the start screen has nothing behind it: no game, no picture, no controls', await page.evaluate(() => window.game === undefined && window.touch === undefined && !document.querySelector('canvas') && !document.querySelector('.touch-ui')));
    // The whole menu card is on screen (or can be scrolled to).
    const card = await page.evaluate(() => { const c = document.querySelector('.lobby .card').getBoundingClientRect(); const l = document.querySelector('.lobby'); return { top: c.top, bottom: c.bottom, h: innerHeight, scrollable: l.scrollHeight > l.clientHeight + 1 }; });
    check(name, 'menu fits or scrolls', (card.top >= 0 && card.bottom <= card.h) || card.scrollable, JSON.stringify(card));
    await shot('1-menu');

    // Start with a tap: no keyboard, no pointer lock.
    await tap('.start[data-id=office]');
    await tap('[data-a=ai]');
    await sleep(150);
    const waiting = await page.evaluate(() => ({ card: !!document.querySelector('.lobby .card.loading'), count: document.querySelector('.lobby .wait b')?.textContent, shown: [...document.querySelectorAll('.touch-ui > *')].filter((e) => getComputedStyle(e).display !== 'none').length }));
    check(name, 'a count while the office loads, and no controls to press under it', waiting.card && /^\d+%$/.test(waiting.count ?? '') && waiting.shown === 0, JSON.stringify(waiting));
    await waitFor(() => window.game && !window.game.curtain && window.game.explore.active && !!window.game.explore.seats && document.querySelector('.lobby').hidden, null, 120000);
    const gpu = await page.evaluate(() => { const gl = game.renderer.getContext(); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : '?'; });
    if (!saidGpu) console.log('GPU:', (saidGpu = gpu));
    check(name, 'touch UI on as soon as you are in (coarse pointer)', await page.evaluate(() => document.body.classList.contains('touch') && window.touch.on));
    await sleep(quick ? 2500 : 5000);
    let s = await state();
    check(name, 'tap "Enter the office" starts the walk', s.active && s.mode === 'walk', `mode ${s.mode}`);
    check(name, 'no pointer lock asked for', await page.evaluate(() => document.pointerLockElement === null));
    await shot('2-walk');

    // Left thumb: pull the stick back (to the rim: a jog; ahead is the ping-pong table). Right thumb looks at the same time.
    const sx = w * 0.22, sy = h * 0.72, R = await page.evaluate(() => window.touch.reach);
    const a = await state();
    await touch('touchStart', [[sx, sy, 1]]);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', [[sx, sy + (R * i) / 6, 1]]); await sleep(16); }
    await sleep(900);
    const mid = await state();
    check(name, 'stick back → explore.stick', mid.stick.y < -0.9 && Math.abs(mid.stick.x) < 0.05 && mid.stick.run === 1, JSON.stringify(mid.stick));
    // second finger: drag to look
    const lx = w * 0.75, ly = h * 0.45;
    await touch('touchStart', [[sx, sy + R, 1], [lx, ly, 2]]);
    for (let i = 1; i <= 8; i++) { await touch('touchMove', [[sx, sy + R, 1], [lx - i * 10, ly + i * 4, 2]]); await sleep(16); }
    await sleep(120);
    await shot('3-walking');
    const b = await state();
    check(name, 'walked while the stick was held', Math.hypot(b.x - a.x, b.z - a.z) > 0.5, `moved ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)} m`);
    check(name, 'second finger drags the camera while walking', Math.abs(b.yaw - mid.yaw) > 0.3 && b.pitch !== mid.pitch, `yaw ${mid.yaw.toFixed(2)} → ${b.yaw.toFixed(2)}, pitch ${mid.pitch.toFixed(2)} → ${b.pitch.toFixed(2)}`);
    await touch('touchEnd', [[lx - 80, ly + 32, 2]]);
    // partial push: a walk
    await touch('touchMove', [[sx + R * 0.4, sy + R * 0.3, 1]]);
    await sleep(60);
    const part = await state();
    check(name, 'part-way push is a walk, any direction', part.stick.run === 0 && part.stick.x > 0.2, JSON.stringify(part.stick));
    await touch('touchEnd', []);
    await sleep(700);
    const c = await state();
    check(name, 'letting go stops', c.stick.x === 0 && c.stick.y === 0 && c.speed < 0.6, `speed ${c.speed?.toFixed(2)}`);

    // RUN toggles a sprint at the rim.
    await tap('.tc-run');
    await touch('touchStart', [[sx, sy, 1]]);
    await touch('touchMove', [[sx, sy - R, 1]]);
    await sleep(80);
    const run = await state();
    await touch('touchEnd', []);
    await tap('.tc-run');
    check(name, 'RUN + rim = sprint', run.stick.run === 2, JSON.stringify(run.stick));

    // Two fingers pinch: zoom.
    const d0 = (await state()).dist;
    await touch('touchStart', [[w * 0.6, h * 0.4, 5]]);
    await touch('touchStart', [[w * 0.6, h * 0.4, 5], [w * 0.8, h * 0.4, 6]]);
    for (let i = 1; i <= 6; i++) { await touch('touchMove', [[w * 0.6 + i * 6, h * 0.4, 5], [w * 0.8 - i * 6, h * 0.4, 6]]); await sleep(16); }
    await touch('touchEnd', []);
    const d1 = (await state()).dist;
    check(name, 'pinch zooms the camera', d1 > d0 + 0.1, `dist ${d0.toFixed(2)} → ${d1.toFixed(2)}`);
    s = await state();
    check(name, 'page did not scroll or zoom', s.scroll.every((v) => v === 0) && s.scale === 1 && s.vw === w && s.vh === h, JSON.stringify({ scroll: s.scroll, scale: s.scale, vw: s.vw, vh: s.vh }));

    // A seat: the pill says what F would do; tapping it presses F.
    const seat = await page.evaluate(() => { const sp = game.explore.spots.find((s) => s.id === 'seat' && !s.seat.monitor && Math.abs(s.x) < 4 && s.z > -6 && s.z < 6) ?? game.explore.spots.find((s) => s.id === 'seat' && !s.seat.monitor); return sp && { x: sp.x, z: sp.z, label: sp.label }; });
    await teleport(seat.x, seat.z + 0.05);
    await waitFor(() => document.querySelector('.tc-actions .tc-chip.primary'), null);
    await sleep(500);
    s = await state();
    check(name, 'near a seat: a pill for F', s.pills.length >= 1 && /sit/i.test(s.pills[0]), JSON.stringify(s.pills));
    await shot('4-prompt');
    await tap('.tc-actions .tc-chip.primary');
    await waitFor(() => !!game.explore.seats.current, null, 5000).catch(() => {});
    check(name, 'tapping the pill sits (F)', await page.evaluate(() => !!game.explore.seats.current));
    await waitFor(() => game.explore.seats._sitting?.phase === 'sit', null, 20000).catch(() => {});
    await sleep(1200);
    s = await state();
    check(name, 'seated: a pill to stand', s.mode === 'seat' && s.pills.some((p) => /stand/i.test(p)), JSON.stringify(s.pills));
    await shot('5-seated');
    await tap('.tc-actions .tc-chip.primary');
    await waitFor(() => !game.explore.seats.current, null, 20000).catch(() => {});
    check(name, 'tapping it stands', await page.evaluate(() => !game.explore.seats.current));

    // Ping pong: play, the table's controls, the options, and away again.
    const home = await page.evaluate(() => game.explore.tableSpot(game.localSide));
    await teleport(home.x, home.z);
    await waitFor(() => /ping pong/i.test(document.querySelector('.tc-actions .tc-chip.primary')?.textContent ?? ''), null);
    await tap('.tc-actions .tc-chip.primary');
    await waitFor(() => !game.explore.active, null, 5000);
    await sleep(1500);
    s = await state();
    check(name, 'at the table: a way back out', s.mode === 'match' && s.pills.some((p) => /walk away/i.test(p)), JSON.stringify(s.pills));
    await page.evaluate(() => { game.meters[game.localSide] = 1; });
    await sleep(300);
    check(name, 'meter full: SUPER button', await page.evaluate(() => getComputedStyle(document.querySelector('.tc-super')).display !== 'none'));
    await shot('6-table');
    await tap('.tc-super');
    await sleep(200);
    check(name, 'SUPER arms the smash (E)', await page.evaluate(() => game.armed[game.localSide] === true));
    await tap('.tc-more');
    await sleep(250);
    const before = await page.evaluate(() => ({ muted: game.sfx.muted, level: game.difficulty }));
    const fits = await page.evaluate(() => { const c = document.querySelector('.tc-card'); const r = c.getBoundingClientRect(); return { ok: c.scrollHeight <= c.clientHeight + 1 && r.top >= 0 && r.bottom <= innerHeight && r.left >= 0 && r.right <= innerWidth, h: r.height, vh: innerHeight }; });
    check(name, 'options sheet fits the screen', fits.ok, JSON.stringify(fits));
    await shot('7-options');
    await tap('.tc-sheet [data-is=sound]');
    await tap('.tc-sheet [data-level=hard]');
    const after = await page.evaluate(() => ({ muted: game.sfx.muted, level: game.difficulty, label: document.querySelector('.tc-sheet [data-is=sound] b').textContent }));
    check(name, 'options press their keys (M, 3)', after.muted !== before.muted && after.level === 'hard' && after.label === 'Off', JSON.stringify(after));
    await tap('.tc-sheet [data-is=sound]');
    await tap('.tc-sheet .close');
    await tap('.tc-actions .tc-chip.primary');
    await waitFor(() => game.explore.active, null, 5000);
    check(name, 'Walk away leaves the table (F)', true);

    if (!quick) {
      // Chess: sit at the board, its keys as pills, stand.
      const chess = await page.evaluate(() => { const sp = game.explore.spots.find((s) => s.id === 'chess'); return sp && { x: sp.x, z: sp.z }; });
      if (chess) {
        await teleport(chess.x + 0.9, chess.z);
        await waitFor(() => /chess/i.test(document.querySelector('.tc-actions .tc-chip.primary')?.textContent ?? ''), null).catch(() => {});
        await tap('.tc-actions .tc-chip.primary');
        await waitFor(() => game.explore.chess.seated, null, 20000).catch(() => {});
        await sleep(2500);
        s = await state();
        check(name, 'chess: stand / view / new game pills', s.mode === 'chess' && ['Stand up', 'View', 'New game'].every((l) => s.pills.includes(l)), JSON.stringify(s.pills));
        await shot('8-chess');
        await tap('.tc-actions .tc-chip.primary');
        await waitFor(() => !game.explore.chess.seated, null, 20000).catch(() => {});
        await sleep(1500);
      }
      // The elevator: the W / S pair and F.
      const lift = await page.evaluate(() => { const sp = game.explore.spots.find((s) => s.id === 'elevator'); return sp && { x: sp.x, z: sp.z }; });
      if (lift) {
        await teleport(lift.x, lift.z);
        await waitFor(() => /elevator/i.test(document.querySelector('.tc-actions .tc-chip.primary')?.textContent ?? ''), null).catch(() => {});
        await tap('.tc-actions .tc-chip.primary');
        await waitFor(() => !!document.querySelector('.tc-actions .tc-chip.group'), null, 40000).catch(() => {});
        await sleep(600);
        s = await state();
        const choice0 = await page.evaluate(() => game.explore.elevator._choice);
        check(name, 'elevator: choose-floor pair and a Press pill', s.mode === 'cinematic' && s.pills.some((p) => /press/i.test(p)) && s.pills.some((p) => /choose floor/i.test(p)), JSON.stringify(s.pills));
        await shot('9-elevator');
        await tap('.tc-chip.group button:nth-of-type(2)');
        await sleep(150);
        const choice1 = await page.evaluate(() => game.explore.elevator._choice);
        check(name, '▼ moves the lit floor (S)', choice1 === choice0 + 1, `${choice0} → ${choice1}`);
      }
    }
    check(name, 'no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  } catch (e) {
    check(name, 'ran to the end', false, String(e).slice(0, 300));
    await shot('error').catch(() => {});
  }
  await ctx.close();
}
await browser.close();
const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
