// The rest: a desk computer, the hoop, standing up by the stick, the street start, a menu taller
// than the screen, and that a desktop with a mouse and keys is as it was.
//   node tests/touch-extras.mjs [all|desk|hoop|…|street|menu|desktop] [--url=…]
import { chromium, sleep, UA, URL, OUT, enter as into } from './env.mjs';
import { mkdirSync } from 'node:fs';
mkdirSync(OUT, { recursive: true });
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`); };
const browser = await chromium.launch({ headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const which = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : 'all';
const phone = async (w, h) => {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, userAgent: UA });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  const cdp = await ctx.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
  const tap = async (sel) => { const b = await page.locator(sel).first().boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); };
  const pills = () => page.evaluate(() => [...document.querySelectorAll('.tc-actions .tc-chip')].map((p) => p.textContent.trim()));
  const teleport = (x, z) => page.evaluate(([x, z]) => { const w = game.players[game.localSide].walk; w.pos.x = x; w.pos.z = z; game.explore._vel?.set(0, 0, 0); }, [x, z]);
  return { ctx, page, errors, touch, tap, pills, teleport, shot: (n) => page.screenshot({ path: `${OUT}/${n}.png` }) };
};
const enter = async (p) => {
  await p.page.goto(URL);
  await into(p.page, { start: 'office', tap: p.tap, timeout: 120000 });
  await p.page.waitForFunction(() => !!game.explore.seats, null, { timeout: 90000 });
  await sleep(3000);
};

if (which === 'all' || which === 'office') {
  for (const [label, w, h] of [['duo-open-landscape-890x626', 890, 626], ['phone-portrait-390x844', 390, 844]]) {
    const p = await phone(w, h);
    const { page } = p;
    await enter(p);
    // A desk with a computer.
    const desk = await page.evaluate(() => { const s = game.explore.spots.find((s) => s.id === 'seat' && s.seat.monitor); return s && { x: s.x, z: s.z }; });
    await p.teleport(desk.x, desk.z);
    await page.waitForFunction(() => document.querySelector('.tc-actions .tc-chip.primary'), null, { timeout: 10000 });
    await p.tap('.tc-actions .tc-chip.primary');
    await page.waitForFunction(() => game.explore.seats.terminal.open, null, { timeout: 40000 }).catch(() => {});
    await sleep(1500);
    let got = await p.pills();
    check(`[${label}] desk computer opens; one pill to leave`, (await page.evaluate(() => window.touch.mode)) === 'terminal' && got.length === 1 && /leave desk/i.test(got[0]), JSON.stringify(got));
    const over = await page.evaluate(() => { const a = document.querySelector('.tc-actions .tc-chip').getBoundingClientRect(); return [...document.querySelectorAll('.terminal header span, .terminal .bins button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width && r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top; }).map((e) => e.className || e.textContent); });
    check(`[${label}] the pill covers nothing of the program`, over.length === 0, JSON.stringify(over));
    const bins = await page.evaluate(() => [...document.querySelectorAll('.terminal:not([hidden]) .bins button')].map((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; }));
    check(`[${label}] all four bins on screen`, bins.length === 4 && bins.every(Boolean), JSON.stringify(bins));
    await p.shot(`${label}_10-desk`);
    await p.tap('.tc-actions .tc-chip.primary');
    await page.waitForFunction(() => !game.explore.seats.terminal.open, null, { timeout: 5000 }).catch(() => {});
    check(`[${label}] Leave desk closes it (Esc)`, await page.evaluate(() => !game.explore.seats.terminal.open));
    await page.waitForFunction(() => !game.explore.seats.current, null, { timeout: 30000 }).catch(() => {});
    await sleep(800);

    // An ordinary seat: pushing the stick gets you up.
    const seat = await page.evaluate(() => { const s = game.explore.spots.find((s) => s.id === 'seat' && !s.seat.monitor && Math.abs(s.x) < 4 && s.z > -6 && s.z < 6); return { x: s.x, z: s.z }; });
    await p.teleport(seat.x, seat.z + 0.05);
    await page.waitForFunction(() => /sit/i.test(document.querySelector('.tc-actions .tc-chip.primary')?.textContent ?? ''), null, { timeout: 10000 });
    await p.tap('.tc-actions .tc-chip.primary');
    await page.waitForFunction(() => game.explore.seats._sitting?.phase === 'sit', null, { timeout: 30000 }).catch(() => {});
    await sleep(600);
    const R = await page.evaluate(() => window.touch.reach);
    await p.touch('touchStart', [[w * 0.2, h * 0.75, 1]]);
    await p.touch('touchMove', [[w * 0.2, h * 0.75 + R, 1]]);
    await sleep(400);
    check(`[${label}] seated: pushing the stick stands you up`, await page.evaluate(() => game.explore.seats._sitting?.phase !== 'sit'));
    await p.touch('touchEnd', []);
    await page.waitForFunction(() => !game.explore.seats.current, null, { timeout: 30000 }).catch(() => {});

    // The hoop: its one key as a pill, and a finger shoots.
    const hoop = await page.evaluate(() => { const s = game.explore.spots.find((s) => s.id === 'hoops'); return s && { x: s.x, z: s.z }; });
    await p.teleport(hoop.x, hoop.z);
    await page.waitForFunction(() => document.querySelector('.tc-actions .tc-chip.primary'), null, { timeout: 10000 });
    await sleep(300);
    await p.tap('.tc-actions .tc-chip.primary');
    await page.waitForFunction(() => game.explore.hoops.playing, null, { timeout: 10000 });
    await sleep(1500);
    got = await p.pills();
    check(`[${label}] hoops: Step away pill`, (await page.evaluate(() => window.touch.mode)) === 'hoops' && got.length === 1 && /step away/i.test(got[0]), JSON.stringify(got));
    await p.touch('touchStart', [[w * 0.4, h * 0.4, 1]]);
    await sleep(150);
    const held = await page.evaluate(() => ({ charging: game.explore.hoops.charging, aim: game.explore.hoops.aim.toArray() }));
    await p.touch('touchMove', [[w * 0.5, h * 0.42, 1]]);
    await sleep(300);
    await p.shot(`${label}_11-hoops`);
    await p.touch('touchEnd', []);
    await sleep(300);
    const shot = await page.evaluate(() => ({ charging: game.explore.hoops.charging, state: game.explore.hoops.state }));
    check(`[${label}] hoops: a finger down aims there and charges; lifting shoots`, held.charging && Math.abs(held.aim[0] + 0.2) < 0.02 && !shot.charging && shot.state === 'play', JSON.stringify({ held, shot }));
    await p.tap('.tc-actions .tc-chip.primary');
    await page.waitForFunction(() => !game.explore.hoops.playing, null, { timeout: 5000 }).catch(() => {});
    await sleep(300);
    const left = await page.evaluate(() => ({ playing: game.explore.hoops.playing, mode: window.touch.mode, pills: [...document.querySelectorAll('.tc-actions .tc-chip')].map((p) => p.textContent.trim()) }));
    check(`[${label}] Step away leaves the hoop (F)`, !left.playing && left.mode === 'walk', JSON.stringify(left));
    check(`[${label}] no page errors`, p.errors.length === 0, p.errors.slice(0, 2).join(' | '));
    await p.ctx.close();
  }
}

if (which === 'all' || which === 'street') {
  const [label, w, h] = ['duo-open-landscape-890x626', 890, 626];
  const p = await phone(w, h);
  const { page } = p;
  await page.goto(URL);
  await page.waitForSelector('.lobby .card.menu');
  await sleep(800);
  await p.tap('.start[data-id=street]');
  await p.tap('[data-a=ai]');
  await sleep(120);
  // (The controls come with the game's code: until that's here there are none, and then they're put away under the card.)
  const loading = await page.evaluate(() => ({ mode: window.touch ? window.touch.mode : 'menu', wait: !!document.querySelector('.lobby .wait'), hidden: document.querySelector('.lobby').hidden }));
  check(`[${label}] street start: nothing to press while it loads`, !loading.hidden && loading.wait && loading.mode === 'menu', JSON.stringify(loading));
  await page.waitForFunction(() => window.game && !game.curtain && game.explore.world === 'lobby' && document.querySelector('.lobby').hidden && !game.explore.cinematic, null, { timeout: 180000 });
  await sleep(5000);
  const a = await page.evaluate(() => ({ ...game.players[game.localSide].walk.pos, mode: window.touch.mode }));
  const R = await page.evaluate(() => window.touch.reach);
  await p.touch('touchStart', [[w * 0.2, h * 0.7, 1]]);
  await p.touch('touchMove', [[w * 0.2 + R, h * 0.7, 1]]);
  await sleep(1500);
  await p.shot(`${label}_12-street`);
  await p.touch('touchEnd', []);
  const b = await page.evaluate(() => ({ ...game.players[game.localSide].walk.pos }));
  check(`[${label}] street start: walking by the stick`, a.mode === 'walk' && Math.hypot(b.x - a.x, b.z - a.z) > 1, `moved ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)} m`);
  check(`[${label}] no page errors`, p.errors.length === 0, p.errors.slice(0, 2).join(' | '));
  await p.ctx.close();
}

if (which === 'all' || which === 'menu') {
  // A menu taller than the screen scrolls under a finger; the page behind it doesn't.
  const p = await phone(640, 300);
  const { page } = p;
  await page.goto(URL);
  await page.waitForSelector('.lobby .card.menu');
  await sleep(2000);
  const before = await page.evaluate(() => { const l = document.querySelector('.lobby'); return { top: l.scrollTop, over: l.scrollHeight - l.clientHeight, cardTop: l.querySelector('.card').getBoundingClientRect().top }; });
  await p.touch('touchStart', [[320, 240, 1]]);
  for (let i = 1; i <= 10; i++) { await p.touch('touchMove', [[320, 240 - i * 18, 1]]); await sleep(16); }
  await p.touch('touchEnd', []);
  await sleep(500);
  const after = await page.evaluate(() => ({ top: document.querySelector('.lobby').scrollTop, page: [scrollX, scrollY], scale: visualViewport.scale }));
  check('[640x300] a menu taller than the screen starts at its top and scrolls', before.over > 0 && before.cardTop >= 0 && after.top > 20, JSON.stringify({ before, after }));
  check('[640x300] the page itself stays put', after.page.every((v) => v === 0) && after.scale === 1);
  await p.shot('short-640x300_menu-scrolled');
  await p.ctx.close();
}

if (which === 'all' || which === 'desktop') {
  // A desktop: mouse and keys, nothing of the touch layer.
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(URL);
  await page.waitForSelector('.lobby .card.menu');
  await sleep(800);
  check('[desktop] the start screen has nothing of the touch layer', await page.evaluate(() => !document.body.classList.contains('touch') && !document.querySelector('.touch-ui')));
  await into(page, { start: 'office', timeout: 120000 });
  check('[desktop] no touch UI', await page.evaluate(() => !document.body.classList.contains('touch') && document.querySelector('.touch-ui').hidden && !window.touch.on));
  const said = await page.evaluate(() => document.querySelector('.msg .sub').textContent);
  await page.waitForFunction(() => !!game.explore.seats, null, { timeout: 90000 });
  await sleep(3000);
  const a = await page.evaluate((said) => ({ ...game.players[game.localSide].walk.pos, yaw: game.explore.yaw, said, help: getComputedStyle(document.querySelector('.explore-help')).display, prompt: document.querySelector('.prompt').textContent, promptShown: getComputedStyle(document.querySelector('.prompt')).display, msg: said }), said);
  check('[desktop] keyboard hints and the F prompt as before', a.help === 'flex' && a.promptShown !== 'none' && /^F/.test(a.prompt) && /WASD/.test(a.msg), JSON.stringify({ help: a.help, prompt: a.prompt, msg: a.msg }));
  await page.keyboard.down('KeyD');
  await sleep(1200);
  await page.keyboard.up('KeyD');
  const b = await page.evaluate(() => ({ ...game.players[game.localSide].walk.pos }));
  check('[desktop] D walks', Math.hypot(b.x - a.x, b.z - a.z) > 0.5, `moved ${Math.hypot(b.x - a.x, b.z - a.z).toFixed(2)} m`);
  await page.keyboard.down('KeyW'); await page.keyboard.down('ShiftLeft');
  await sleep(1200);
  const jog = await page.evaluate(() => game.players[game.localSide].walk.speed);
  await page.keyboard.up('KeyW'); await page.keyboard.up('ShiftLeft');
  check('[desktop] Shift jogs', jog > 2, `speed ${jog.toFixed(2)}`);
  await page.mouse.move(700, 300);
  await page.mouse.down();
  await page.mouse.move(820, 330, { steps: 6 });
  await page.mouse.up();
  await sleep(200);
  const c = await page.evaluate(() => ({ yaw: game.explore.yaw, locked: document.pointerLockElement === game.renderer.domElement, on: window.touch.on }));
  check('[desktop] the mouse still turns the camera', Math.abs(c.yaw - a.yaw) > 0.05 && !c.on, JSON.stringify(c));
  await page.screenshot({ path: `${OUT}/desktop-1280x800_walk.png` });
  // A laptop with a touch screen: a finger brings the controls, the mouse sends them away.
  await page.evaluate(() => game.renderer.domElement.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'touch', pointerId: 9, bubbles: true, clientX: 900, clientY: 300 })));
  const on = await page.evaluate(() => { window.dispatchEvent(new PointerEvent('pointerup', { pointerType: 'touch', pointerId: 9, bubbles: true })); return window.touch.on && document.body.classList.contains('touch'); });
  await page.mouse.click(700, 300);
  const off = await page.evaluate(() => !window.touch.on && !document.body.classList.contains('touch') && document.querySelector('.touch-ui').hidden);
  check('[desktop] touch screen laptop: last one used wins', on && off, JSON.stringify({ on, off }));
  check('[desktop] no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await ctx.close();
}
await browser.close();
console.log(`\n${results.filter(Boolean).length}/${results.length} passed`);
