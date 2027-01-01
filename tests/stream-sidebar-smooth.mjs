// Run against a separate production preview with GAME_URL and PLAYWRIGHT_DIR.
// Pause only this test's 3D loop to attribute the trace to the real overlay.
// The wall-clock video comparison runs separately with the full game moving.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { launch, URL as base } from './env.mjs';

const url = new URL('?city=norfolk&stream=1', base);
assert.equal(url.hostname, '127.0.0.1');
assert.ok(!['5181', '5182', '8899'].includes(url.port), 'use a separate local preview');
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  await page.goto(url.href);
  await page.waitForFunction(() => window.stream?.overlay?.state.build && !game.curtain && stream.state === 'walking', null, { timeout: 120000 });
  await page.evaluate(async () => {
    game.renderer.setAnimationLoop(null);
    const o = stream.overlay;
    while (o._swapping) await new Promise(r => setTimeout(r, 50));
    // Unique URLs make the first round cold even if the regular feed is cached.
    const entries = o.entries.slice(0, 3);
    if (!entries.length) throw Error('Expected a local comparison feed');
    o.entries = Array.from({ length: 3 }, (_, i) => {
      const e = entries[i % entries.length];
      return { ...e, image: e.image + '?probe=' + i, before: i === 1 ? null : e.before,
        text: i ? e.text : 'Plaza steps' };
    });
    o.bar.config.notice = 'See the latest changes on the walk.';
    o._sideDraw();
    o._pinned = 'changed';
    o._turn(performance.now() / 1000);
  });
  await page.waitForTimeout(1300);
  const cdp = await page.context().newCDPSession(page);
  const events = [];
  cdp.on('Tracing.dataCollected', ({ value }) => events.push(...value));
  await cdp.send('Tracing.start', { categories: 'devtools.timeline,blink.user_timing,disabled-by-default-devtools.timeline.stack' });
  const result = await page.evaluate(async () => {
    const o = stream.overlay;
    const reads = [], decoded = [], draws = [], swaps = [];
    const method = (obj, name) => {
      const fn = obj[name];
      obj[name] = function (...args) {
        reads.push(name);
        return fn.apply(this, args);
      };
    };
    method(window, 'getComputedStyle');
    for (const name of ['getBoundingClientRect', 'getClientRects']) method(Element.prototype, name);
    for (const name of ['offsetWidth', 'offsetHeight', 'offsetTop', 'offsetLeft', 'scrollHeight', 'scrollWidth', 'clientHeight', 'clientWidth']) {
      const proto = name.startsWith('offset') ? HTMLElement.prototype : Element.prototype;
      const desc = Object.getOwnPropertyDescriptor(proto, name);
      Object.defineProperty(proto, name, { ...desc, get() { reads.push(name); return desc.get.call(this); } });
    }
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      await decode.call(this);
      decoded.push(this.src);
    };
    const draw = o._draw;
    o._draw = function (into, e, img) {
      draws.push(decoded.includes(img.src) && img.decoding === 'async');
      return draw.call(this, into, e, img);
    };
    for (let k = 0; k < 6; k++) {
      const i = k % 3;
      performance.mark('swap-start-' + k);
      await o._showBuild(i, performance.now() / 1000);
      await new Promise(r => setTimeout(r, 650)); // include fade-in and observer callbacks
      performance.mark('swap-end-' + k);
      swaps.push({ reads: reads.splice(0), index: o.state.build.index, decodes: decoded.length,
        async: [...o.sideBuild.querySelectorAll('img')].every(img => img.decoding === 'async') });
    }
    return { swaps, draws, decoded };
  });
  const finished = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  await finished;
  if (process.env.SIDEBAR_TRACE) await writeFile(process.env.SIDEBAR_TRACE, JSON.stringify({ traceEvents: events }));
  for (const [i, swap] of result.swaps.entries()) {
    const start = events.find(e => e.name === 'swap-start-' + i);
    const end = events.find(e => e.name === 'swap-end-' + i);
    assert.ok(start && end && start.ts < end.ts);
    const main = events.filter(e => e.pid === start.pid && e.tid === start.tid && e.ts >= start.ts && e.ts < end.ts);
    const js = main.filter(e => ['FunctionCall', 'EvaluateScript', 'RunMicrotasks', 'FireAnimationFrame', 'TimerFire'].includes(e.name));
    const layouts = main.filter(e => e.name === 'Layout');
    const forced = layouts.filter(e => e.args.beginData?.stackTrace?.length ||
      js.some(call => call.ts <= e.ts && e.ts < call.ts + call.dur));
    console.log(i < 3 ? 'initial' : 'repeat', i % 3, swap, { layouts: layouts.length, forced: forced.length });
    assert.ok(layouts.length, 'trace captured normal frame layout');
    assert.equal(forced.length, 0);
    assert.deepEqual(swap.reads, []);
    assert.ok(swap.async && swap.index === i % 3);
  }
  assert.deepEqual(result.draws, Array(6).fill(true));
  assert.equal(new Set(result.decoded).size, 3);
  assert.equal(result.decoded.length, 3);
  assert.equal(result.swaps[0].decodes, 2, 'next build decoded while idle');
  const counts = await page.evaluate(() => {
    const o = stream.overlay;
    o.stats.sceneAt = -Infinity;
    const scene = { userData: {}, children: [], isInstancedMesh: true, count: 1 };
    o.game = { scene };
    return [0, 5, 59.99, 60].map(t => {
      scene.count++;
      o._statsDraw(t);
      return o.worldFigs.objects.textContent;
    });
  });
  assert.deepEqual(counts, ['2', '2', '2', '5']);
  console.log('Three async decodes, six swaps, scene counted initially and at 60s');
} finally {
  await browser.close();
}
