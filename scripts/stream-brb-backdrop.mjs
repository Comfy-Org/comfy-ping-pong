// The picture behind the stream's update screen (src/stream/Brb.js): the end of Pier 7 with the Bay Bridge across the
// water, drawn by the game itself and turned to a late sun. It's made once and kept (src/stream/brb-backdrop.jpg); this
// makes it again, for when the pier or the bridge has been built further.
//
//   node scripts/stream-brb-backdrop.mjs --url=http://127.0.0.1:5173/        (the game: `npm run dev`)
//   node scripts/stream-brb-backdrop.mjs --url=… --out=/tmp/try.jpg          somewhere else, to look at it first
//
// It opens the stream's own walk at the end of the pier in a browser nobody sees (Playwright: tests/env.mjs says where
// that's looked for), stops it there, puts a camera behind the walker's shoulder and has the game's renderer draw one
// frame at 2560 by 1440: larger than the screen, so the slow move across it never shows a soft edge. Nothing of the
// page is in it, only the scene. The colour is done in the same page, on a canvas: the sky brought down to dusk with the
// last of the sun along the horizon, the water and the deck left in teal.
//
// It's a public place and nothing else: the pier, the bay, the bridge. Look at the picture before keeping it all the
// same: no sign, no door's number, nothing of indoors.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { launch, sleep, arg, ROOT } from '../tests/env.mjs';

const URL = arg('url', process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
const OUT = path.resolve(arg('out', path.join(ROOT, 'src/stream/brb-backdrop.jpg')));
/** Where the walk is stopped (an id in src/stream/Tour.js), and how the picture's taken from there. */
const STOP = 'pier-7-end';
const VIEW = {
  size: [2560, 1440],
  // Which way is "ahead", on the ground (x, z): out over the water, to where the bridge meets Yerba Buena Island.
  ahead: [0.62, -0.79],
  // The camera: this far behind the walker, to its left, and above the deck (m); its lens (degrees, top to bottom).
  back: 3.1,
  left: 1.5,
  up: 1.68,
  lens: 38.5,
  // What it looks at: this far ahead of the walker, to its right, and above the deck (m).
  aim: [40, 9, 1.9],
  // Where along the horizon the sun is put, across the picture (0 to 1): between the bridge's middle anchorage and the
  // walker's shoulder, clear of the corner the screen's title is in.
  sun: 0.605,
};

const browser = await launch();
const page = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 })).newPage();
page.on('pageerror', (e) => console.error('pageerror', String(e).slice(0, 200)));
// (None of the stream's own files: there's no panel to draw, and the update screen itself is off.)
for (const f of ['ideas', 'vote', 'control', 'sidebar', 'maintenance', 'approved']) await page.route(`**/stream/${f}.json`, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
await page.route('**/stream/feed.json', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"entries":[]}' }));
await page.goto(`${URL}?stream=1&brb=0&from=${STOP}`);
await page.waitForFunction((stop) => window.stream && window.game && !game.curtain && stream.stop?.id === stop && stream.state === 'lingering', STOP, { timeout: 180000 });
// (A moment for the walker to have come to a stand, and for everything in sight to have been drawn once.)
await sleep(2500);

const made = await page.evaluate(async (V) => {
  const g = window.game;
  const [W, H] = V.size;
  g.renderer.setAnimationLoop(null);
  const c = g.camera;
  const w = g.players[g.localSide].walk;
  const n = Math.hypot(...V.ahead);
  const ahead = c.position.clone().set(V.ahead[0] / n, 0, V.ahead[1] / n);
  const right = ahead.clone().set(-ahead.z, 0, ahead.x);
  const at = c.position.clone().set(w.pos.x, Number.isFinite(w.pos.y) ? w.pos.y : 0, w.pos.z);
  const eye = at.clone().addScaledVector(ahead, -V.back).addScaledVector(right, -V.left);
  eye.y = at.y + V.up;
  const aim = at.clone().addScaledVector(ahead, V.aim[0]).addScaledVector(right, V.aim[1]);
  aim.y = at.y + V.aim[2];
  g.renderer.setPixelRatio(1);
  g.renderer.setSize(W, H, false);
  c.position.copy(eye);
  c.lookAt(aim);
  c.fov = V.lens;
  c.aspect = W / H;
  c.updateProjectionMatrix();
  c.updateMatrixWorld(true);
  g.renderer.render(g.scene, c);

  // ---- The colour. (The frame is copied at once: it's gone from the game's canvas by the next task.)
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const x = canvas.getContext('2d');
  // The picture, with more in it: deeper darks, fuller colour.
  x.filter = 'contrast(1.16) saturate(1.22) brightness(0.96)';
  x.drawImage(g.renderer.domElement, 0, 0, W, H);
  x.filter = 'none';
  // Where the water meets the sky, down the picture: found, not supposed. (The camera's level but for its aim.)
  const far = at.clone().addScaledVector(ahead, 1e5);
  far.y = 0;
  far.project(c);
  const horizon = Math.min(0.7, Math.max(0.3, (1 - far.y) / 2));
  const fill = (mode, alpha, paint) => {
    x.globalCompositeOperation = mode;
    x.globalAlpha = alpha;
    x.fillStyle = paint;
    x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over';
    x.globalAlpha = 1;
  };
  const down = (stops) => {
    const grad = x.createLinearGradient(0, 0, 0, H);
    for (const [k, colour] of stops) grad.addColorStop(Math.min(1, Math.max(0, k)), colour);
    return grad;
  };
  // The sky: night coming down from the top, the last of the sun along the horizon. The water and the deck take the teal.
  fill('multiply', 0.92, down([[0, '#274a78'], [horizon * 0.4, '#56689a'], [horizon * 0.72, '#d98a78'], [horizon - 0.03, '#ffc089'], [horizon, '#ffd9a6'], [horizon + 0.02, '#6fa3a6'], [0.75, '#7fb0ae'], [1, '#8a9d96']]));
  fill('overlay', 0.42, down([[0, '#12305e'], [horizon * 0.6, '#c4543c'], [horizon, '#ff9d3c'], [horizon + 0.04, '#0c5a66'], [1, '#143f4a']]));
  // The sun, low behind the bridge, and its light along the water towards the pier.
  const sun = [W * V.sun, horizon * H - H * 0.012];
  const glow = x.createRadialGradient(sun[0], sun[1], 0, sun[0], sun[1], W * 0.5);
  glow.addColorStop(0, 'rgba(255, 236, 190, 0.95)');
  glow.addColorStop(0.05, 'rgba(255, 196, 120, 0.75)');
  glow.addColorStop(0.22, 'rgba(255, 140, 70, 0.34)');
  glow.addColorStop(0.55, 'rgba(255, 110, 60, 0.1)');
  glow.addColorStop(1, 'rgba(255, 110, 60, 0)');
  fill('screen', 1, glow);
  const path = x.createLinearGradient(0, horizon * H, 0, H);
  path.addColorStop(0, 'rgba(255, 190, 120, 0.5)');
  path.addColorStop(0.25, 'rgba(255, 160, 90, 0.2)');
  path.addColorStop(1, 'rgba(255, 160, 90, 0)');
  x.save();
  x.globalCompositeOperation = 'screen';
  x.filter = `blur(${Math.round(W * 0.012)}px)`;
  x.beginPath();
  x.moveTo(sun[0] - W * 0.035, horizon * H);
  x.lineTo(sun[0] + W * 0.035, horizon * H);
  x.lineTo(sun[0] + W * 0.2, H);
  x.lineTo(sun[0] - W * 0.2, H);
  x.closePath();
  x.fillStyle = path;
  x.fill();
  x.restore();
  // Warm on what the sun reaches, and the whole of it a little richer.
  fill('soft-light', 0.38, '#ff8a3d');
  fill('multiply', 0.2, '#f2c9a0');
  return { jpg: canvas.toDataURL('image/jpeg', 0.86), at: at.toArray().map((v) => +v.toFixed(1)), horizon: +horizon.toFixed(3) };
}, VIEW);

await browser.close();
const body = Buffer.from(made.jpg.split(',')[1], 'base64');
writeFileSync(OUT, body);
console.log(`${path.relative(ROOT, OUT)}: ${VIEW.size.join(' by ')}, ${Math.round(body.length / 1024)} KB (the walker at ${made.at.join(', ')}; the horizon ${made.horizon} of the way down)`);
console.log('Look at it before it is kept: a public place and nothing else.');
