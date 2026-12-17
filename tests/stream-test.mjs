// Stream mode (?stream=1): the game plays itself, for a screen nobody's holding. It goes straight in with no
// start screen, the character starts in the building's lobby and walks out along the water (no elevator, no office),
// the computer plays bocce against itself, what's recently been built is shown beside the walk as a before and an
// after with their dates, and every so often "Recently changed" has the whole screen. Along the top of the walk is a
// line that says what this is, and in its corner a round map with the walker in the middle; both go while "Recently
// changed" has the screen. Nothing on the screen says which building it is (no address, in the overlays, the feed
// or the street's own signs), and nothing's shown of upstairs. Nothing reaches it from the
// keyboard or the mouse, nothing's asked of any other site, and when the walker's stopped it finds another way or
// cuts to the next stop. A page that's loaded again (because a new build is being served, say) carries on from the
// stop it had got to, and a new feed is shown with no reload at all. While the chat service is running (its two
// files are served and keep changing) the panel goes round its cards: the vote with its tally as it stands, the
// board, what chat picked, how to suggest; with counts and titles and nobody's name. H gives the walker to the host
// (keys or a gamepad, walking and looking only) and H again hands it back to the tour at the nearest stop. Then: the
// files it reads being missing or broken, and the game without ?stream=1 being just as it was. The map has the city
// under the game's ground (the bay, the buildings' footprints, from the game's OpenStreetMap files, with their
// credit), and in the walk's other bottom corner is where the walker is in words: the street or the place, and the
// part of town, never a building's number. And there's music under it: the tracks in public/stream/music in a shuffled
// order with none twice running, each fading into the next, quiet, quieter in host mode or with the microphone live,
// off with ?music=0, M, or the control file (no reload), and nothing about a track on the screen.
//
//   node tests/stream-test.mjs [--url=…] [--skip=files,tour,bocce,loop,update,map,music,chat,ideas,host,broken,normal] [--shots] [--w=1920] [--h=1080]
//
// --shots saves a few pictures of it into --out (screenshots/).
// Everything runs at ?pace=brisk (the walker sprints, stops are short, bocce is one frame, the screen changes sooner).
import { launch, tally, enter, arg, has, sleep, URL, OUT, ROOT } from './env.mjs';
import { TOUR } from '../src/stream/Tour.js';
import { STREAM_BANNER_TEXT } from '../src/stream/Overlay.js';
import { discreet, plainSign, addressed, upstairs, numbered, showable } from '../src/stream/Discreet.js';
import { chart as cityChart, inside as within } from '../src/stream/MapData.js';
import { placeAt, fit, STREETS, SPOTS, DISTRICTS } from '../src/stream/Places.js';
import { Shuffle, files as musicFiles, control as musicControl, VOLUME, DUCK, FADE, CREDIT } from '../src/stream/Music.js';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const skip = arg('skip', '').split(',');
const SHOTS = has('shots');
const W = Number(arg('w', '1920'));
const H = Number(arg('h', '1080'));
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();
const ORIGIN = new globalThis.URL(URL).origin;
const read = (file) => JSON.parse(readFileSync(path.join(ROOT, 'public/stream', file), 'utf8'));
/** "Wed 16 Dec, 2:55 am" */
const DATE = /^\w{3} \d{1,2} \w{3}, \d{1,2}:\d\d [ap]m$/;

// ------------------------------------------------------------------ the files it reads

const feed = read('feed.json');
const approved = read('approved.json');
if (!skip.includes('files')) {
  const bad = feed.entries.filter((e) => !e.id || !e.text?.trim() || Number.isNaN(Date.parse(e.time)) || !/^img\/[\w.-]+-(change|before)\.jpe?g$/.test(e.image) || !existsSync(path.join(ROOT, 'public/stream', e.image)));
  check(`[files] the feed has a few recent builds, each with what was done, when, and a picture that's there`, feed.entries.length >= 3 && feed.entries.length <= 10 && bad.length === 0, `${feed.entries.length} builds; bad: ${JSON.stringify(bad.map((e) => e.id))}`);
  const undated = feed.entries.filter((e) => !e.previous?.id || Number.isNaN(Date.parse(e.previous?.time)) || Date.parse(e.previous.time) > Date.parse(e.time));
  check(`[files] each has the date of what was there before, and it's no later than the change`, undated.length === 0, `undated: ${JSON.stringify(undated.map((e) => e.id))}`);
  const inside = (e, r) => Array.isArray(r) && r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= e.size[0] && r[1] + r[3] <= e.size[1] && r[2] > 100 && r[3] > 100;
  check(`[files] every picture's two views are marked, inside it, side by side (so none is shown whole, with its page's own words)`, feed.entries.every((e) => inside(e, e.before) && inside(e, e.after) && e.before[0] + e.before[2] <= e.after[0]), JSON.stringify(feed.entries.filter((e) => e.before).length) + ' marked');

  // No address, anywhere in the feed: not the building's, and not any other building's number.
  const raw = readFileSync(path.join(ROOT, 'public/stream/feed.json'), 'utf8');
  const said = feed.entries.map((e) => `${e.text} ${e.image} ${e.place ?? ''}`);
  const found = [/201\s*Spear/i.exec(raw)?.[0], /\b\d+\s+Spear\b/i.exec(raw)?.[0], /\b\d+\s+(Howard|Steuart|Main|Market|Mission)\s+(St|Street)\b/i.exec(raw)?.[0], /\bone\s+market\b/i.exec(raw)?.[0], ...said.map((t) => addressed(t))].filter(Boolean);
  check(`[files] no "201 Spear" in feed.json, and no building's number in front of a street ("<number> Spear")`, found.length === 0 && feed.entries.every((e) => discreet(e.text) === e.text), JSON.stringify(found));
  // Nothing from upstairs: the 17th floor, the office, the ping pong room, the inside of the elevator.
  const UP = /\b17th\b|seventeenth|\boffices?\b|ping[\s-]?pong|table[\s-]tennis|game[\s-]?room|\belevators?\b|\blift\s+(cab|car|interior)\b|upstairs|rooftop|conference|workspace/i;
  const up = feed.entries.filter((e) => UP.test(`${e.text} ${e.image}`) || upstairs(e.text) || !['street', 'lobby'].includes(e.place) || !showable(e));
  check(`[files] no build of the office in feed.json (17th floor, office, ping pong room, elevator interior): each is the street's or the lobby's`, up.length === 0 && feed.entries.length > 0, JSON.stringify(up.map((e) => `${e.id} ${e.place}: ${e.text}`)));
  const carries = feed.entries.filter((e) => numbered(e.text));
  check(`[files] and none of something that has the building's number on it (the mat, the canopy's address, a plate)`, carries.length === 0, JSON.stringify(carries.map((e) => e.text)));

  // The rules themselves (src/stream/Discreet.js).
  const rules = [
    [discreet('Match the honed limestone and fine joints in the 201 Spear lobby'), 'Match the honed limestone and fine joints in the lobby'],
    [discreet('Straighten the 201 Spear paving, drain and granite border along the curb'), 'Straighten the paving, drain and granite border along the curb'],
    [discreet('Place the two parked scooters beside the sedan at 201 Spear'), 'Place the two parked scooters beside the sedan at the lobby'],
    [discreet('201 Spear St: polish the brass'), 'The lobby: polish the brass'],
    [discreet('Match the smoked glass of 211 Main through the window'), 'Match the smoked glass of Main St through the window'],
    [discreet('Fit the white hydrant along the One Market curb'), 'Fit the white hydrant along the Market St curb'],
    [discreet('Extend the Pier 39 boardwalk to Pier Market'), 'Extend the Pier 39 boardwalk to Pier Market'],
    [discreet('Model the Pier 39 Market awning'), 'Model the Pier 39 Market awning'],
    [plainSign('201 SPEAR'), 'SPEAR'],
    [plainSign('201'), ''],
    [plainSign('201 TENANT LOUNGE'), 'TENANT LOUNGE'],
    [plainSign('88    THE TOWERS AT RINCON    88'), 'THE TOWERS AT RINCON'],
    [plainSign('155'), ''],
    [plainSign('188 The Embarcadero'), 'The Embarcadero'],
    [plainSign('PIER 39'), 'PIER 39'],
    [plainSign('39'), '39'],
    [plainSign('1008'), '1008'],
    [plainSign('1   Main Prison / Cellhouse'), '1   Main Prison / Cellhouse'],
    [plainSign('S P E A R'), 'S P E A R'],
    [addressed('Outside 201 Spear'), '201'],
    [addressed('the door of 88 Howard'), '88 Howard'],
    [addressed('Rincon Hill to Pier 39'), ''],
    [addressed(STREAM_BANNER_TEXT), ''],
    [!!upstairs('Match 17th-floor reception and corridor seating'), true],
    [!!upstairs('Fit the ping pong room lights'), true],
    [!!upstairs('Match the brushed steel inside the elevator'), true],
    [!!upstairs('Fit the poster wall at the office corridor turn'), true],
    [!!upstairs('Fit the low bound charcoal runner along the lift bank'), false],
    [!!upstairs('Model the recessed Spear tree wells and broken lower bark'), false],
    [showable({ text: 'Hang the lanterns along Pier 7', place: 'street' }), true],
    [showable({ text: 'Hang the lanterns along Pier 7', place: 'office' }), false],
    [showable({ text: 'Match the raised canopy address' }), false],
  ];
  const wrong = rules.filter(([got, want]) => got !== want);
  check(`[files] the rules: an address is taken out of a line and off a sign (pier and streetcar numbers stay), and upstairs is known by its words`, wrong.length === 0, JSON.stringify(wrong));
  // (Only Matt approves: the stream's copy of the list has nothing the queue's "Approved" section hasn't.)
  const queue = path.join(homedir(), 'codex-watch/idea-queue.md');
  const listed = existsSync(queue) ? [.../^## Approved[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync(queue, 'utf8'))?.[1].matchAll(/^- (SF-\d+): /gm) ?? []].map((m) => m[1]) : null;
  check(`[files] approved.json has only what's under Approved in the idea queue`, Array.isArray(approved) && (listed ? approved.every((a) => listed.includes(a.id)) && approved.length === listed.length : approved.length === 0), `approved.json ${JSON.stringify(approved.map((a) => a.id))}, queue ${JSON.stringify(listed)}`);
  const stops = TOUR.map((s) => s.id);
  check(
    `[files] the walk is lobby to lobby by the street: no elevator, no office, bocce on the way`,
    stops[0] === 'lobby' && stops.at(-1) === 'spear-door' && new Set(stops).size === stops.length && TOUR.every((s) => (Array.isArray(s.at) && s.at.length === 2) || s.at === 'bocce') && TOUR.every((s) => !s.act || s.act === 'bocce') && TOUR.some((s) => s.act === 'bocce') && !stops.some((id) => /lift|elevator|office|table|reception|lounge|kitchen|roof|floor|upstairs/.test(id)),
    `${stops.length} stops, ${stops[0]} … ${stops.at(-1)}`,
  );
  const names = TOUR.map((t) => t.name).filter(Boolean);
  const odd = names.filter((n) => addressed(n) || upstairs(n) || (/\d/.test(n) && !/^Pier \d+$/.test(n)));
  check(`[files] the map's names for the stops are plain ones (Lobby, Spear St, Bocce courts, Ferry Building, Pier 39): never a building's number`, names.length >= 30 && odd.length === 0 && ['Lobby', 'Spear St', 'Howard St', 'Bocce courts', 'Ferry Building', 'Pier 39'].every((n) => names.includes(n)), JSON.stringify(odd));
  check(`[files] the banner's words are in one constant, with no address in them`, STREAM_BANNER_TEXT === 'San Francisco, rebuilt live by AI, one detail at a time · Rincon Hill to Pier 39' && !addressed(STREAM_BANNER_TEXT), STREAM_BANNER_TEXT);
  // The map's city, from the game's own two files (src/stream/MapData.js).
  const view = (f) => JSON.parse(readFileSync(path.join(ROOT, 'public/assets/view', f), 'utf8'));
  const city = cityChart(view('street.json'), view('bayview.json'));
  const onLand = (x, z) => city.land.some((l) => within(l, x, z));
  const inBlock = (x, z) => city.blocks.some((b) => within(b, x, z));
  const at = (id) => TOUR.find((t) => t.id === id).at;
  check(`[files] the map's land is the city's own shore: the streets are on it, the bay off the piers isn't`, city.land.length >= 1 && onLand(...at('spear-howard')) && onLand(...at('harry-bridges')) && onLand(...at('pier-39-walk')) && onLand(-1000, 200) && !onLand(-800, -600) && !onLand(-380, -420) && !onLand(-630, -400) && !onLand(-1500, -900), JSON.stringify({ land: city.land.length, points: city.land[0]?.pts.length / 2 }));
  check(`[files] the buildings are on it by their footprints: the lobby's and the Ferry Building's among several hundred, and no street is inside one`, city.blocks.length > 300 && inBlock(...at('lobby')) && inBlock(...at('ferry-hall')) && !inBlock(...at('spear-howard')) && !inBlock(...at('harry-bridges')) && city.streets.length > 20 && city.parks.length > 5, JSON.stringify({ blocks: city.blocks.length, streets: city.streets.length, parks: city.parks.length }));
  const kept = new Set([...city.land, ...city.blocks, ...city.parks, ...city.streets].flatMap((x) => Object.keys(x)));
  check(`[privacy] only shapes are taken from the map's files: no building's name or address comes with them`, [...kept].every((k) => ['pts', 'box', 'width'].includes(k)) && !/spear|\b201\b|name/i.test(JSON.stringify([...kept])) && city.credit === '© OpenStreetMap', JSON.stringify([...kept]));
  const none = cityChart(null, null);
  check(`[files] without the files there's no city and no credit (the map is the game's ground alone)`, none.land.length === 0 && none.blocks.length === 0 && none.credit === '' && cityChart({ buildings: 'x', streets: [{ kind: 'primary', p: [[1, 'a']] }] }, { coast: [[1, 2], 'x', [[0, 0]]], buildings: [{ p: null }] }).blocks.length === 0, '');

  // Where the walker is, in words (src/stream/Places.js).
  const shownNames = [...Object.values(STREETS), ...SPOTS.map((x) => x.name), ...DISTRICTS.map((x) => x.name)];
  const numbers = shownNames.filter((n) => /\d/.test(n) && !/^Pier \d{1,2}$/.test(n));
  check(`[privacy] every name the readout can show is written in the stream's own code, and none is a building's number`, shownNames.length >= 20 && shownNames.every((n) => fit(n) && !addressed(n) && !upstairs(n)) && numbers.length === 0 && !/spro|lobby|caf|floor|office/i.test(shownNames.join()), JSON.stringify(numbers));
  check(`[privacy] and a name with a number in it that isn't a pier's is never fit to show`, !fit('201 Spear') && !fit('201 Spear St') && !fit('Suite 1700') && !fit('17th floor') && !fit('Pier 139') && fit('Pier 39') && fit('Pier 7') && fit('Spear St') && !fit(''), '');
  const spot = (id) => (id === 'bocce' ? [-360, -130] : (TOUR.find((t) => t.id === id)?.at ?? null));
  const where = (x, z, zone, last) => {
    const q = placeAt(x, z, zone, spot, last);
    return `${q.name} / ${q.district}`;
  };
  check(
    `[place] the street by the game's own ground, the place round the tour's stops, the part of town by how far along the shore`,
    where(6, 7.4, 'lobby') === 'Spear St / Rincon Hill' && where(-5, 20, 'street') === 'Spear St / Rincon Hill' && where(-25, -40, 'howard') === 'Howard St / Rincon Hill' && where(-100, -95, 'steuart') === 'Steuart St / Rincon Hill' && where(-416, -180, 'harry-bridges-plaza') === 'Harry Bridges Plaza / Financial District' && where(-408, -262, 'ferry-hall') === 'Ferry Building / Financial District' && where(-600, -300, 'waterfront') === 'The Embarcadero / Financial District' && where(-830, -500, 'pier-seven') === 'Pier 7 / Northeast Waterfront' && where(-1300, -390, 'embarcadero') === 'The Embarcadero / Northeast Waterfront' && where(-1601, -475, 'x') === 'Cruise Terminal / Northeast Waterfront' && where(-2600, -372, 'pier-39-entrance') === "Pier 39 / Fisherman's Wharf",
    [where(6, 7.4, 'lobby'), where(-416, -180, 'harry-bridges-plaza'), where(-830, -500, 'pier-seven'), where(-2600, -372, 'pier-39-entrance')].join('; '),
  );
  check(`[privacy] the game's own name for the ground is never read: ground it has no street for is the Embarcadero by the water, and the street it was on before anywhere else`, where(-1300, -390, '201-spear-lobby') === 'The Embarcadero / Northeast Waterfront' && where(-60, -40, 'one-market-plaza', 'Howard St') === 'Howard St / Rincon Hill' && where(-60, -40, '', undefined) === 'Spear St / Rincon Hill', where(-60, -40, 'one-market-plaza', 'Howard St'));
  // The music (src/stream/Music.js).
  const music = JSON.parse(readFileSync(path.join(ROOT, 'public/stream/music/tracks.json'), 'utf8'));
  const tunes = musicFiles(music);
  check(`[files] the music: eight tracks listed, each a file that's there`, tunes.length === 8 && music.tracks.length === 8 && tunes.every((f) => existsSync(path.join(ROOT, 'public/stream/music', f)) && statSync(path.join(ROOT, 'public/stream/music', f)).size > 500e3), JSON.stringify(tunes));
  check(`[files] only plain .mp3 names are taken from the list: nothing from another folder or another site`, musicFiles({ tracks: [{ file: '../secret.mp3' }, { file: 'https://example.com/a.mp3' }, { file: 'a b.mp3' }, { file: 'fine-1.mp3' }, { file: 'fine-1.mp3' }, { file: 7 }, null] }).join() === 'fine-1.mp3' && musicFiles(null).length === 0 && musicFiles({ tracks: 'x' }).length === 0, '');
  let twice = 0;
  let whole = true;
  for (let n = 2; n <= 8; n++) {
    const order = new Shuffle(n);
    const seq = Array.from({ length: n * 60 }, () => order.next());
    twice += seq.filter((v, i) => i > 0 && v === seq[i - 1]).length;
    for (let k = 0; k < seq.length; k += n) whole &&= new Set(seq.slice(k, k + n)).size === n;
  }
  const orders = new Set(Array.from({ length: 12 }, () => Array.from({ length: 8 }, ((o) => () => o.next())(new Shuffle(8))).join()));
  check(`[music] the order is shuffled: every track once a round, a different order each time, and never the same track twice running (2 to 8 tracks, 60 rounds each)`, twice === 0 && whole && orders.size >= 10 && new Shuffle(1).next() === 0 && new Shuffle(0).next() === -1, JSON.stringify({ twice, whole, orders: orders.size }));
  check(`[music] it's quiet (${VOLUME} of full), ducked to ${DUCK * 100}% of that, with a few seconds' fade from one track to the next`, VOLUME >= 0.25 && VOLUME <= 0.35 && DUCK >= 0.25 && DUCK <= 0.35 && FADE >= 2 && FADE <= 6, JSON.stringify({ VOLUME, DUCK, FADE }));
  check(`[music] the control file is taken at its word only where it's what it should be`, JSON.stringify(musicControl({ music: false, mic: true, volume: 0.2 })) === '{"music":false,"mic":true,"volume":0.2}' && JSON.stringify(musicControl({ music: 'no', mic: 1, volume: 7 })) === '{}' && JSON.stringify(musicControl(null)) === '{}' && JSON.stringify(musicControl([false])) === '{}', '');
  const player = readFileSync(path.join(ROOT, 'src/stream/Music.js'), 'utf8');
  check(`[privacy] a track's title is never read, and the one thing said on the screen is "${CREDIT}"`, !/\.title\b|\btitle:/.test(player) && CREDIT === '♪ AI-generated music' && music.tracks.every((t) => t.title && !player.includes(t.title)), '');
  check(`[files] the haiku are gone`, !existsSync(path.join(ROOT, 'public/stream/haiku.json')) && !existsSync(path.join(ROOT, 'scripts/haiku-check.mjs')), '');
}

// ------------------------------------------------------------------ a page

const browser = await launch();

/**
 * The game at `query`, watched from its first moment: whether the start screen's menu was ever shown, what was
 * asked for, and anything that went wrong. `routes`: files to answer with something else ({ pattern: reply, or a
 * function that makes one }). `keep`: what's in localStorage before the page first loads.
 */
async function open(query, { routes = {}, w = W, h = H, keep = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  const asked = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 200)}`));
  page.on('request', (r) => asked.push(r.url()));
  // (The chat service's files aren't there unless a check serves them: whatever a run of the service has left in public/stream is no part of this.)
  for (const f of ['ideas', 'vote', 'control']) await page.route(`**/stream/${f}.json`, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
  for (const [pattern, reply] of Object.entries(routes)) await page.route(pattern, (route) => route.fulfill(typeof reply === 'function' ? reply() : reply));
  await page.addInitScript((keep) => {
    if (keep && !sessionStorage.getItem('kept')) {
      for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
      sessionStorage.setItem('kept', '1');
    }
    window.__seen = { menu: 0, back: 0, said: '', worlds: {}, rides: 0 };
    // (Every piece of text painted on a canvas, as it's painted: the street's signs are, and the map's names.)
    window.__drawn = new Set();
    for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!C) continue;
      for (const name of ['fillText', 'strokeText']) {
        const draw = C.prototype[name];
        C.prototype[name] = function (text, ...rest) {
          if (window.__drawn.size < 20000) window.__drawn.add(String(text));
          return draw.call(this, text, ...rest);
        };
      }
    }
    const look = () => {
      // (Where the walk is, each frame it's on the screen. Before that the loading card is up, and the game's 'office'
      // is only the name it starts with: nothing of it is fetched. A ride is the elevator having the walker.)
      const ex = window.game?.explore;
      const on = window.stream && window.stream.state && window.stream.state !== 'starting';
      if (ex && on) {
        window.__seen.worlds[ex.world] = (window.__seen.worlds[ex.world] ?? 0) + 1;
        if (ex.cinematic) window.__seen.rides++;
      }
      if (document.querySelector('.lobby .card.menu')) window.__seen.menu++;
      const back = document.querySelector('.lobby [data-a=back]');
      if (back && back.offsetParent) window.__seen.back++;
      const said = document.querySelector('.lobby .card')?.textContent.trim();
      if (said) window.__seen.said = said.slice(0, 80);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, keep);
  await page.goto(URL + (query ? `?${query}` : ''));
  return { ctx, page, errors, asked };
}

/** Waits for the stream to be going. */
const going = (page) => page.waitForFunction(() => window.stream && window.game && !game.curtain && !!stream.stop && stream.state !== 'starting' && stream.state !== 'cut', null, { timeout: 180000 });

/** What the stream's doing, and what's on the screen. */
const look = (page) =>
  page.evaluate(() => {
    const s = window.stream;
    const g = window.game;
    const ex = g.explore;
    const w = g.players[g.localSide].walk;
    const shown = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    const box = (e) => {
      if (!shown(e)) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    const px = (e) => (e ? parseFloat(getComputedStyle(e).fontSize) : 0);
    /** A build as it's drawn in `root` (the panel, or the whole screen). */
    const build = (root) => {
      const q = (sel) => root?.querySelector(sel);
      const all = (sel) => [...(root?.querySelectorAll(sel) ?? [])];
      return {
        box: box(root),
        ink: root ? +getComputedStyle(root).opacity : 0,
        in: !!q('.so-build')?.classList.contains('in'),
        title: q('.so-title')?.textContent ?? '',
        what: q('.so-what')?.textContent ?? '',
        prints: all('.so-print').map((p) => ({ kind: p.className.replace('so-print', '').trim(), mat: box(p.querySelector('.so-mat')) })),
        dates: all('.so-date').map((d) => ({ tag: d.querySelector('b')?.textContent ?? '', when: d.querySelector('time')?.textContent ?? '', box: box(d) })),
        type: { title: px(q('.so-title')), date: px(q('.so-date')), what: px(q('.so-what')) },
      };
    };
    const next = document.querySelector('.so-next');
    /** There to be seen: laid out, and not put away. */
    const seen = (e) => shown(e) && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05;
    const strip = document.querySelector('.so-banner');
    const corner = document.querySelector('.so-map');
    return {
      banner: { box: box(strip), seen: seen(strip), text: strip?.textContent ?? '', type: px(strip?.querySelector('p')), line: strip?.querySelector('p')?.getBoundingClientRect().right ?? 0 },
      map: { ...JSON.parse(JSON.stringify(s.map.state)), box: box(corner), seen: seen(corner), round: corner ? getComputedStyle(corner).borderTopLeftRadius : '', tab: corner?.querySelector('.so-north')?.textContent ?? '' },
      credit: { box: box(document.querySelector('.so-credit')), seen: seen(document.querySelector('.so-credit')), text: document.querySelector('.so-credit')?.textContent ?? '', type: px(document.querySelector('.so-credit')) },
      place: { ...s.place.state, box: box(document.querySelector('.so-here')), seen: seen(document.querySelector('.so-here')), text: document.querySelector('.so-street')?.textContent ?? '', under: document.querySelector('.so-district')?.textContent ?? '', type: px(document.querySelector('.so-street')), small: px(document.querySelector('.so-district')), line: box(document.querySelector('.so-street')), u: Math.min(innerWidth / 100, innerHeight / 56.25) },
      yaw: w?.yaw ?? 0,
      worlds: Object.keys(window.__seen?.worlds ?? {}),
      rides: window.__seen?.rides ?? 0,
      state: s.state,
      stop: s.stop?.id,
      index: s.index,
      lap: s.lap,
      resumed: s.resumed,
      waiting: s.build.waiting,
      build: { ...s.build },
      shows: window.__shows ?? [],
      lens: g.camera.fov,
      stats: { ...s.stats, errors: [...s.stats.errors], log: s.stats.log.slice(-6) },
      where: s.where,
      world: ex.world,
      active: ex.active,
      at: w ? [w.pos.x, w.pos.z] : null,
      speed: w?.speed ?? 0,
      looked: performance.now() - ex._lastLook,
      o: JSON.parse(JSON.stringify(s.overlay.state)),
      side: build(document.querySelector('.so-side')),
      show: build(document.querySelector('.so-show')),
      next: { shown: shown(next), text: next?.textContent ?? '' },
      canvas: box(g.renderer.domElement),
      board: box(document.querySelector('.bocce')),
      old: document.querySelectorAll('.so-verse, .so-line, .so-place').length,
      hud: Object.fromEntries(['.hud .help', '.hud .explore-help', '.hud .prompt', '.hud .status', '.hud .hints-tip', '.narration', '.touch-ui', '.lobby'].map((sel) => [sel, shown(document.querySelector(sel))])),
      body: document.body.className,
      frames: document.querySelectorAll('iframe, video').length,
      keys: ex.keys.size,
      host: { ...s.host },
      hostKeys: s._keys.size,
      tag: { seen: seen(document.querySelector('.so-host')), text: document.querySelector('.so-host')?.textContent ?? '', box: box(document.querySelector('.so-host')) },
      cam: ex.yaw,
      stick: { x: ex.stick.x, y: ex.stick.y, run: ex.stick.run },
      playing: !!g.bocce.play,
      lock: !!document.pointerLockElement,
      kept: localStorage.getItem('stream-walk'),
      mark: window.__mark ?? null,
    };
  });

/** What the map's canvas has on it: how much of it is drawn on, how many colours, and whether its middle is the arrow's pale fog. */
const mapInk = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('.so-map canvas');
    if (!c?.width) return null;
    const n = c.width;
    const d = c.getContext('2d').getImageData(0, 0, n, n).data;
    let drawn = 0;
    let water = 0;
    let pale = 0;
    let bright = 0;
    const colours = new Set();
    for (let i = 0; i < d.length; i += 4 * 7) {
      if (d[i + 3] > 200) drawn++;
      // (The bay's blue; the pale of what can be walked on; and how light the whole of it is.)
      if (d[i + 2] > 170 && d[i + 2] - d[i] > 70) water++;
      if (d[i] > 215 && d[i + 1] > 215 && d[i + 2] > 205) pale++;
      bright += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      colours.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4},${d[i + 3] >> 6}`);
    }
    const all = d.length / 28;
    const mid = (Math.floor(n / 2) * n + Math.floor(n / 2)) * 4;
    return { size: n, drawn: drawn / all, water: water / all, pale: pale / all, bright: bright / all / 255, colours: colours.size, middle: [d[mid], d[mid + 1], d[mid + 2], d[mid + 3]] };
  });
/** Every word on the screen: the page's own text, what's been painted on any canvas, and what the loading card said. */
const words = (page) => page.evaluate(() => ({ page: document.body.innerText, drawn: [...window.__drawn], said: window.__seen.said, title: document.title, hush: window.__hush?.changed ?? null }));
/**
 * A door number on a sign (written out here, apart from the stream's own rule): the building's, three figures and
 * nothing else, a number in front of a street, or the same number either side of a name. A pier's number, a
 * streetcar's four figures and the "1   Main Prison" of a map's key are none of them.
 */
const DOORS = [/\b201\b/, /^\s*\d{3}\s*$/, /\b\d{2,5} (?:the )?(?:spear|howard|steuart|main|market|mission|folsom|beale|fremont|embarcadero)\b/i, /^\s*(\d{1,5})\s.*\s\1\s*$/, /\bone\s+market\b/i];
const door = (t) => DOORS.map((d) => d.exec(t)?.[0]).find(Boolean) ?? '';
/** The addresses in them (there should be none). */
const addresses = (w) => [...[...w.page.split('\n'), w.said].map((t) => [addressed(t), t]), ...w.drawn.map((t) => [door(t), t])].filter(([found]) => found).map(([found, t]) => `${found.trim()} (in "${t.trim().slice(0, 60)}")`);
/** The arrow's heading on the map, from the walker's own (Explore's yaw is 0 along +z, and the street's frame is turned 44° from north). */
const compass = (yaw) => ((180 - (yaw * 180) / Math.PI + 44) % 360 + 360) % 360;
const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

const until = async (page, test, seconds, every = 250) => {
  const end = Date.now() + seconds * 1000;
  let s;
  for (;;) {
    s = await look(page);
    if (test(s) || Date.now() > end) return s;
    await sleep(every);
  }
};
const shot = (page, n, label) => SHOTS && page.screenshot({ path: path.join(OUT, `stream-brisk-${W}x${H}_${n}-${label}.jpg`), type: 'jpeg', quality: 88 });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const near = (a, b, by) => Math.abs(a - b) <= by;
const outside = (asked) => asked.filter((u) => !u.startsWith(ORIGIN) && !/^(data|blob):/.test(u));
const fine = (errors) => errors.filter((e) => !/Failed to load resource/.test(e));
const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const gone = { status: 404, contentType: 'text/plain', body: 'Not found' };
const order = (id) => TOUR.findIndex((s) => s.id === id);

// ------------------------------------------------------------------ the walk, from the lobby

if (!skip.includes('tour')) {
  const t = await open('stream=1&pace=brisk', { keep: { start: 'office', character: 'deep' } });
  const { page } = t;
  await going(page);
  // (What has the whole screen, and when, is written down as it happens: nothing's missed between two looks.)
  await page.evaluate(() => {
    window.__shows = [];
    let was = '';
    let round = -1;
    const tick = () => {
      const show = stream.overlay.state.show;
      const now = show ? `${show.id} ${show.n}` : '';
      if (now && now !== was) {
        if (show.n === 1) round++;
        window.__shows.push({ id: show.id, n: show.n, of: show.of, round, state: stream.state, stop: stream.stop?.id });
      }
      was = now;
      requestAnimationFrame(tick);
    };
    tick();
  });
  let s = await look(page);
  const seen = await page.evaluate(() => ({ ...window.__seen, start: localStorage.getItem('start'), character: localStorage.getItem('character'), url: location.search, name: game.players[game.localSide].def.name }));
  check(`[tour] straight in: no start screen, no Back on the loading card`, seen.menu === 0 && seen.back === 0 && !s.hud['.lobby'] && /Setting out from the lobby/.test(seen.said) && !addressed(seen.said), JSON.stringify(seen));
  check(`[tour] it begins in the building's lobby`, s.stop === 'lobby' && s.resumed === '' && s.world === 'lobby' && s.where?.zone === 'lobby' && s.at && dist(s.at, [6.0, 7.4]) < 2.5 && s.stats.cuts === 1 && s.stats.stops === 0, JSON.stringify({ stop: s.stop, where: s.where, at: s.at?.map((v) => +v.toFixed(1)), cuts: s.stats.cuts }));
  check(`[tour] your own choices aren't touched, and the address still says stream`, seen.start === 'office' && seen.character === 'deep' && /stream=1/.test(seen.url) && seen.name === 'Matt', JSON.stringify(seen));
  check(`[tour] prompts, help and touch controls are put away`, /\bstream\b/.test(s.body) && !/\btouch\b/.test(s.body) && Object.values(s.hud).every((v) => !v), JSON.stringify(s.hud));
  await sleep(1200);
  await shot(page, 1, 'lobby');

  // What's recently been built, beside the walk.
  s = await until(page, (x) => x.o.build && x.side.in && x.side.prints.length === 2 && x.side.prints.every((p) => p.mat), 30);
  const entry = feed.entries[s.o.build?.index ?? -1];
  const side = s.side;
  check(`[tour] the panel is the right-hand third of the screen, top to bottom, and the game draws itself in the rest`, !!side.box && near(side.box.x, (W * 2) / 3, 2) && near(side.box.w, W / 3, 2) && near(side.box.h, H, 1) && near(s.canvas.w, (W * 2) / 3, 2) && near(s.canvas.x, 0, 1) && near(s.canvas.h, H, 1) && /\bstream-side\b/.test(s.body) && s.lens > 50, JSON.stringify({ side: side.box, canvas: s.canvas, lens: s.lens }));
  const [before, after] = side.prints;
  check(
    `[tour] in it: "Recently changed", the before above the after, both large`,
    side.title === 'Recently changed' && before?.kind === 'before' && after?.kind === 'after' && before.mat.y + before.mat.h <= after.mat.y && [before, after].every((p) => p.mat.h >= H * 0.13 && p.mat.w >= (W / 3) * 0.3 && (p.mat.h >= H * 0.27 || p.mat.w >= (W / 3) * 0.85) && p.mat.x >= side.box.x && p.mat.x + p.mat.w <= W),
    JSON.stringify({ title: side.title, prints: side.prints }),
  );
  check(
    `[tour] the date under each, and what was done`,
    !!entry && side.what === entry.text && s.o.build.id === entry.id && side.dates.length === 2 && side.dates[0].tag === 'before' && side.dates[1].tag === 'after' && side.dates.every((d) => DATE.test(d.when)) && side.dates[0].when === s.o.build.before && side.dates[1].when === s.o.build.after && side.dates[0].box.y >= before.mat.y + before.mat.h - 1 && side.dates[0].box.y < after.mat.y && side.dates[1].box.y >= after.mat.y + after.mat.h - 1,
    JSON.stringify({ what: side.what, dates: side.dates.map((d) => `${d.tag} ${d.when}`) }),
  );
  // (Watched on a phone held upright, a 1920-wide picture is about 400 wide: 0.02 of the width is 38px here and 8px there.)
  const foot = side.dates.length && side.what ? await page.evaluate(() => document.querySelector('.so-side .so-what').getBoundingClientRect().bottom) : Infinity;
  check(`[tour] the words are big enough to read on a phone, and it all fits`, side.type.date >= W * 0.02 && side.type.what >= W * 0.022 && side.type.title >= W * 0.026 && foot <= H - 8 && side.box.y + side.box.h <= H && side.dates.every((d) => d.box.x + d.box.w <= W - 8), JSON.stringify(side.type));
  check(`[tour] no haiku, and no place name, anywhere`, s.old === 0 && !t.asked.some((u) => /haiku/.test(u)), `${s.old} of the old overlay's elements`);
  check(`[tour] no "Up next" while nothing's approved`, approved.length ? s.next.shown : !s.next.shown && s.next.text === '', JSON.stringify(s.next));

  // Along the top of the walk: what this is.
  const strip = s.banner;
  check(
    `[tour] a slim strip along the top of the walk says what this is, in one line that fits, clear of the panel`,
    strip.seen && strip.text === STREAM_BANNER_TEXT && near(strip.box.x, 0, 1) && near(strip.box.y, 0, 1) && near(strip.box.w, (W * 2) / 3, 2) && strip.box.h >= H * 0.04 && strip.box.h <= H * 0.075 && strip.type >= W * 0.014 && strip.type < side.type.title && strip.line <= strip.box.x + strip.box.w - 8 && strip.box.x + strip.box.w <= side.box.x + 1,
    JSON.stringify(strip),
  );
  // In its bottom left corner: the map.
  let chart = s.map;
  let ink = await mapInk(page);
  check(
    `[tour] a round map sits in the bottom left corner of the walk, about 300px across at 1080p, clear of the panel and the strip`,
    chart.seen && !!chart.box && near(chart.box.w, chart.box.h, 1) && chart.box.w >= W * 0.146 && chart.box.w <= W * 0.167 && chart.box.x >= 8 && chart.box.x <= W * 0.04 && chart.box.y + chart.box.h <= H - 8 && chart.box.y + chart.box.h >= H * 0.95 && chart.box.x + chart.box.w <= side.box.x - W * 0.3 && chart.box.y >= strip.box.y + strip.box.h + H * 0.3 && chart.round === '50%' && chart.tab === 'N' && chart.north === 'up' && chart.span >= 100 && chart.span <= 260,
    JSON.stringify({ box: chart.box, round: chart.round, tab: chart.tab, north: chart.north, span: chart.span, seen: chart.seen }),
  );
  check(
    `[tour] it's drawn from the game's own ground, with the walker an arrow in the middle of it, where the walker is`,
    !!ink && ink.drawn > 0.03 && ink.pale > 0.02 && ink.colours >= 4 && ink.middle[0] > 180 && ink.middle[1] > 180 && ink.middle[3] > 200 && dist([chart.x, chart.z], s.at) < 1 && chart.kept >= 1 && chart.drawn > 5,
    JSON.stringify({ ink, at: [chart.x, chart.z], walker: s.at }),
  );

  // It walks: out of the doors and down the street.
  const first = s;
  s = await until(page, (x) => x.stats.stops >= 1 && x.state === 'walking' && x.speed > 1 && x.where?.zone !== 'lobby' && dist(x.at, first.at) > 4, 60, 100);
  check(`[tour] the walker walks out of the lobby into the street, and the camera's being turned for it`, s.stats.stops >= 1 && s.speed > 1 && s.looked < 200 && dist(s.at, first.at) > 4 && s.where?.zone !== 'lobby' && s.stats.cuts === 1, JSON.stringify({ stops: s.stats.stops, moved: +dist(s.at, first.at).toFixed(1), speed: +s.speed.toFixed(1), looked: Math.round(s.looked), stop: s.stop, zone: s.where?.zone }));
  await shot(page, 2, 'street');
  // The map goes with it: the arrow is where the walker is, pointing the way the walker faces; the way round is a line on it, and the stops have their names.
  chart = s.map;
  const named = TOUR.map((t) => t.name).filter(Boolean);
  check(`[tour] on the map the arrow moves with the walker, and points the way it's facing (north is up)`, chart.seen && dist([chart.x, chart.z], s.at) < 1.5 && dist([chart.x, chart.z], [first.map.x, first.map.z]) > 3 && turn(chart.heading, compass(s.yaw)) < 3 && chart.north === 'up', JSON.stringify({ at: [chart.x, chart.z], walker: s.at, heading: Math.round(chart.heading), facing: Math.round(compass(s.yaw)) }));
  s = await until(page, (x) => x.map.legs >= 3 && x.map.labels.length >= 1 && x.state === 'walking', 30, 100);
  chart = s.map;
  check(`[tour] the way round is on it (found ahead of the walker), and the stops by their plain names, the one being walked to among them`, chart.legs >= 3 && chart.labels.length >= 1 && chart.labels.every((n) => named.includes(n) && !addressed(n)) && chart.target === (TOUR[s.index].name ?? '') && s.stats.planned >= 3, JSON.stringify({ legs: chart.legs, labels: chart.labels, target: chart.target, stop: s.stop }));
  const facing = s;
  let shownWords = await words(page);
  check(`[tour] nothing on the screen has an address in it: not the page, not the loading card, not a sign painted in the street`, addresses(shownWords).length === 0 && shownWords.page.includes(STREAM_BANNER_TEXT) && !/201/.test(shownWords.title), JSON.stringify(addresses(shownWords).slice(0, 5)));
  check(`[tour] the street's own signs are painted without the door number (the game tried to paint it; the stream didn't let it)`, Array.isArray(shownWords.hush) && shownWords.hush.some(([was]) => /201/.test(was)) && shownWords.hush.every(([, now]) => !addressed(now)) && !shownWords.drawn.some((t) => /\b201\b/.test(t)) && shownWords.drawn.some((t) => /PIER/.test(t)), JSON.stringify({ changed: shownWords.hush?.slice(0, 8), left: shownWords.drawn.filter((t) => /\b201\b/.test(t)) }));

  // "Recently changed" takes the whole screen, goes through a few builds, and gives the walk back.
  s = await until(page, (x) => !!x.o.show && x.show.in && x.show.ink > 0.95 && x.show.prints.length === 2, 60, 100);
  const [left, right] = s.show.prints;
  check(`[tour] "Recently changed" takes the whole screen when the walker reaches a stop`, s.state === 'showing' && !!s.show.box && near(s.show.box.x, 0, 1) && near(s.show.box.y, 0, 1) && near(s.show.box.w, W, 1) && near(s.show.box.h, H, 1) && s.show.title === 'Recently changed' && s.speed < 0.2 && s.shows[0]?.state === 'showing', JSON.stringify({ state: s.state, box: s.show.box, title: s.show.title, speed: +s.speed.toFixed(2), shows: s.shows }));
  check(
    `[tour] before on the left half and after on the right, both large`,
    left?.kind === 'before' && right?.kind === 'after' && left.mat.x + left.mat.w <= W / 2 && right.mat.x >= W / 2 && [left, right].every((p) => p.mat.w >= W * 0.2 && (p.mat.h >= H * 0.5 || p.mat.w >= W * 0.4)) && near(left.mat.w, right.mat.w, W * 0.03) && near(left.mat.x + left.mat.w / 2, W - (right.mat.x + right.mat.w / 2), W * 0.03),
    JSON.stringify(s.show.prints),
  );
  const shownEntry = feed.entries.find((e) => e.id === s.o.show.id);
  check(
    `[tour] a date under each, and the one line of what was done`,
    !!shownEntry && s.show.what === shownEntry.text && s.show.dates.length === 2 && s.show.dates[0].tag === 'before' && s.show.dates[1].tag === 'after' && s.show.dates.every((d) => DATE.test(d.when)) && s.show.dates[0].when === s.o.show.before && s.show.dates[1].when === s.o.show.after && s.show.dates[0].box.y >= left.mat.y + left.mat.h - 1 && s.show.dates[1].box.y >= right.mat.y + right.mat.h - 1 && s.show.dates[0].box.x < W / 2 && s.show.dates[1].box.x >= W / 2 && s.show.type.date >= W * 0.024 && s.show.type.what >= W * 0.027,
    JSON.stringify({ what: s.show.what, dates: s.show.dates.map((d) => `${d.tag} ${d.when}`), type: s.show.type }),
  );
  check(`[tour] while it has the screen, the strip along the top and the map are put away`, !s.banner.seen && !s.map.seen, JSON.stringify({ banner: s.banner.seen, map: s.map.seen }));
  shownWords = await words(page);
  check(`[tour] and nothing in it has an address either`, addresses(shownWords).length === 0 && shownWords.page.includes('Recently changed'), JSON.stringify(addresses(shownWords).slice(0, 5)));
  await shot(page, 3, 'recently-changed');
  s = await until(page, (x) => x.o.shows >= 1 && !x.o.show, 40, 100);
  const per = Math.min(3, feed.entries.length);
  const round = s.shows.filter((x) => x.round === 0);
  check(`[tour] it goes through the newest few builds, one after another`, round.map((x) => x.id).join() === feed.entries.slice(0, per).map((e) => e.id).join() && round.every((x, i) => x.n === i + 1 && x.of === per), JSON.stringify(round));
  s = await until(page, (x) => !x.show.box && x.state !== 'showing' && x.speed > 1, 30, 100);
  check(`[tour] then it's back to the walk, the strip and the map with it`, !s.show.box && s.o.show === null && s.stats.shows === 1 && s.o.shows === 1 && s.state !== 'showing' && s.speed > 1 && !!s.side.box && s.banner.seen && s.map.seen, JSON.stringify({ state: s.state, shows: s.stats.shows, speed: +s.speed.toFixed(1), banner: s.banner.seen, map: s.map.seen }));
  // (Round a corner or two since: the arrow has turned with the walker.)
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1 && turn(compass(x.yaw), compass(facing.yaw)) > 25, 60, 100);
  check(`[tour] and the arrow turns as the walker does`, turn(compass(s.yaw), compass(facing.yaw)) > 25 && turn(s.map.heading, compass(s.yaw)) < 3 && turn(s.map.heading, facing.map.heading) > 20, JSON.stringify({ was: Math.round(facing.map.heading), now: Math.round(s.map.heading), facing: Math.round(compass(s.yaw)) }));
  // (The panel goes round the builds by itself meanwhile.)
  s = await until(page, (x) => x.o.build && x.o.build.id !== first.o.build.id && x.side.in, 15, 100);
  check(`[tour] and the panel beside it goes round the builds too`, s.o.build && s.o.build.id !== first.o.build.id && s.o.builds === feed.entries.length && s.side.what === s.o.build.text, JSON.stringify({ was: first.o.build.id, now: s.o.build?.id }));

  // Nobody's playing: keys, clicks and the wheel go nowhere.
  // (H is the one key that does anything, and what it does is host mode: [host], below.)
  await page.keyboard.down('KeyA');
  await page.keyboard.press('KeyW');
  await page.keyboard.press('KeyF');
  await page.keyboard.press('KeyP');
  await page.keyboard.press('Escape');
  await page.mouse.click(W / 3, H / 2);
  await page.mouse.wheel(0, 400);
  await sleep(300);
  s = await look(page);
  await page.keyboard.up('KeyA');
  check(`[tour] keys, clicks and the wheel don't reach the game, and the tour keeps the walker`, s.keys === 0 && s.hostKeys === 0 && !s.host.on && !s.host.wanted && !s.tag.seen && !s.lock && !/hints-off/.test(s.body), JSON.stringify({ keys: s.keys, host: s.host, lock: s.lock, body: s.body }));

  // Stopped by something: it finds the way again from where it is.
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  let was = s;
  await page.evaluate(() => stream.poke('stuck'));
  s = await until(page, (x) => x.stats.reroutes > was.stats.reroutes && x.stats.stops > was.stats.stops, 60);
  check(`[tour] stuck: it finds the way again and gets there on foot`, s.stats.reroutes === was.stats.reroutes + 1 && s.stats.stops > was.stats.stops && s.stats.cuts === was.stats.cuts, JSON.stringify({ reroutes: s.stats.reroutes, stops: s.stats.stops, cuts: s.stats.cuts, log: s.stats.log }));

  // No way there at all: a cut to the stop, and on it goes.
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  was = s;
  const spot = await page.evaluate(() => {
    // (The route finder as it is, but finding nothing.)
    stream.__nav = stream._nav;
    stream._nav = (fine) => Object.assign(Object.create(stream.__nav(fine)), { route: () => ({ path: null, short: 0, length: 0, run: () => true }) });
    stream.poke('stuck');
    return stream._spot(stream.stop);
  });
  s = await until(page, (x) => x.stats.cuts > was.stats.cuts && x.state !== 'cut', 30, 50);
  const landed = s.at && dist(s.at, spot);
  await page.evaluate(() => (stream._nav = stream.__nav));
  check(`[tour] no way there: a cut, and the walker's stood at the stop it was going to`, s.stats.cuts === was.stats.cuts + 1 && landed < 2.5 && s.stop === was.stop, JSON.stringify({ cuts: s.stats.cuts, landed: landed && +landed.toFixed(2), stop: s.stop, was: was.stop, log: s.stats.log }));
  // (If that stop was the courts, there's a frame of bocce first.)
  s = await until(page, (x) => x.stats.stops > was.stats.stops && x.stop !== was.stop && x.state === 'walking' && x.speed > 1, 240);
  check(`[tour] and the walk goes on from there`, s.stats.stops > was.stats.stops && s.stop !== was.stop && s.speed > 1 && s.stats.walked > 50, JSON.stringify({ stops: s.stats.stops, was: was.stats.stops, walked: Math.round(s.stats.walked), stop: s.stop, state: s.state }));

  // "Recently changed" has come round again meanwhile, or soon does.
  if (feed.entries.length > 3) {
    s = await until(page, (x) => x.shows.some((y) => y.round === 1), 90, 100);
    check(`[tour] the next time "Recently changed" comes, it carries on with the builds after those`, s.shows.find((y) => y.round === 1)?.id === feed.entries[3].id, JSON.stringify({ shows: s.shows.map((y) => `${y.round}:${y.id}`), want: feed.entries[3].id }));
    s = await until(page, (x) => !x.o.show && x.state !== 'showing', 40);
  }

  check(`[tour] it never left the street: no elevator, no office (not for a frame, and not fetched), no video, nothing from another site`, s.world === 'lobby' && s.worlds.join() === 'lobby' && s.rides === 0 && !t.asked.some((u) => /\/assets\/office\/office\.glb|purz|youtube/i.test(u)) && s.frames === 0 && outside(t.asked).length === 0 && !('rides' in s.stats) && !('pingpong' in s.stats), JSON.stringify({ world: s.world, worlds: s.worlds, rides: s.rides, frames: s.frames, outside: outside(t.asked).slice(0, 3), office: t.asked.filter((u) => /office/.test(u)).slice(0, 2) }));
  s = await until(page, (x) => x.map.legs === TOUR.length, 60);
  check(`[tour] by now the map has the whole way round, lobby to lobby`, s.map.legs === TOUR.length && s.stats.planned >= TOUR.length, `${s.map.legs} of ${TOUR.length} legs`);
  check(`[tour] nothing went wrong on the way`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ bocce

if (!skip.includes('bocce')) {
  const t = await open('stream=1&pace=brisk&from=bocce');
  const { page } = t;
  await going(page);
  let s = await until(page, (x) => x.state === 'bocce', 60);
  // Both sides throw, and nobody's asked to.
  const game = await page.evaluate(
    () =>
      new Promise((done) => {
        const seen = { turns: new Set(), phases: new Set(), thrown: 0, mine: 0, name: '', hint: false, t0: performance.now() };
        const tick = () => {
          const b = window.game.bocce;
          const p = b.play;
          if (p) {
            seen.turns.add(p.turn);
            seen.phases.add(p.phase);
            seen.thrown = Math.max(seen.thrown, p.balls.length);
            seen.mine = Math.max(seen.mine, p.balls.filter((x) => x.side === 0).length);
            seen.name = b.panel.querySelector('.you .nm')?.textContent ?? '';
            const r = b.panel.getBoundingClientRect();
            if (r.width) seen.board = [r.left, r.width];
            for (const sel of ['.bocce .bc-turn', '.bocce .bc-hint']) {
              const e = document.querySelector(sel);
              if (e && getComputedStyle(e).display !== 'none' && e.textContent.trim()) seen.hint = true;
            }
          }
          if (stream.stats.bocce >= 1 || performance.now() - seen.t0 > 280000) return done({ ...seen, turns: [...seen.turns], phases: [...seen.phases], played: stream.stats.bocce, score: p?.score, left: !b.play, auto: b.auto });
          requestAnimationFrame(tick);
        };
        tick();
      }),
  );
  check(`[bocce] ?from=bocce begins at the courts, and there's a frame of bocce, the computer throwing for both sides`, s.state === 'bocce' && s.resumed === '' && game.played === 1 && game.turns.includes(0) && game.turns.includes(1) && game.mine >= 1 && game.thrown >= 4 && game.phases.includes('frameEnd'), JSON.stringify(game));
  check(`[bocce] the board says who's throwing, and nobody's told to press anything`, game.name === 'Matt' && !game.hint, JSON.stringify({ name: game.name, hint: game.hint }));
  check(`[bocce] the score is over the middle of the walk, not under the panel, and below the strip along the top`, !!game.board && near(game.board[0] + game.board[1] / 2, W / 3, W * 0.02) && game.board[0] + game.board[1] < (W * 2) / 3 && !!s.board && !!s.banner.box && s.board.y >= s.banner.box.y + s.banner.box.h, JSON.stringify({ board: game.board, y: s.board?.y, strip: s.banner.box?.h }));
  check(`[bocce] the map stays, with the courts on it`, s.map.seen && dist([s.map.x, s.map.z], s.at ?? [s.map.x, s.map.z]) < 12 && s.map.target === 'Bocce courts', JSON.stringify({ seen: s.map.seen, at: [s.map.x, s.map.z], target: s.map.target }));
  await shot(page, 4, 'bocce');
  s = await until(page, (x) => x.active && x.state === 'walking' && x.stop !== 'bocce', 60);
  const after = await page.evaluate(() => ({ play: !!game.bocce.play, auto: game.bocce.auto }));
  check(`[bocce] then it leaves the court and walks on toward the Ferry Building`, s.active && s.stop === 'harry-bridges' && !after.play && !after.auto, JSON.stringify({ stop: s.stop, state: s.state, ...after }));
  check(`[bocce] nothing went wrong`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ round again

if (!skip.includes('loop')) {
  const t = await open('stream=1&pace=brisk&from=back-howard', { w: 1280, h: 720 });
  const { page } = t;
  await going(page);
  let s = await until(page, (x) => x.lap === 1 && x.stop === 'lobby' && (x.state === 'lingering' || x.state === 'showing'), 120);
  check(`[loop] the walk ends back in the lobby`, s.lap === 1 && s.stop === 'lobby' && s.where?.zone === 'lobby' && dist(s.at, [6.0, 7.4]) < 2.5 && s.stats.cuts === 1 && s.world === 'lobby', JSON.stringify({ lap: s.lap, stop: s.stop, where: s.where, cuts: s.stats.cuts, log: s.stats.log }));
  s = await until(page, (x) => x.lap === 1 && order(x.stop) >= 2 && x.where?.zone !== 'lobby' && x.state === 'walking', 90);
  check(`[loop] and sets out again from there, never having gone upstairs`, s.lap === 1 && order(s.stop) >= 2 && s.where?.zone !== 'lobby' && s.stats.cuts === 1 && s.worlds.join() === 'lobby' && s.rides === 0 && !t.asked.some((u) => /\/assets\/office\/office\.glb/.test(u)), JSON.stringify({ lap: s.lap, stop: s.stop, zone: s.where?.zone, cuts: s.stats.cuts, worlds: s.worlds }));
  check(`[loop] at 720p the strip and the map are the same picture, smaller`, s.banner.seen && near(s.banner.box.w, (1280 * 2) / 3, 2) && s.banner.line <= s.banner.box.w - 5 && s.map.seen && s.map.box.w >= 1280 * 0.146 && s.map.box.w <= 1280 * 0.167 && s.map.box.x + s.map.box.w < (1280 * 2) / 3, JSON.stringify({ banner: s.banner.box, map: s.map.box }));
  check(`[loop] nothing went wrong, nothing from another site`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ carrying on: a new build, a page loaded again, a new feed

if (!skip.includes('update')) {
  // A new build of the game is being served: it's loaded at the next stop, and the walk carries on from that stop.
  let t = await open('stream=1&pace=brisk', { w: 1280, h: 720 });
  let { page } = t;
  await going(page);
  let s = await until(page, (x) => x.stats.stops >= 3 && x.state === 'walking', 90);
  const was = s;
  check(`[update] the stop the walk has got to is kept as it goes`, !!s.kept && order(JSON.parse(s.kept).stop) >= 2 && Date.now() - JSON.parse(s.kept).time < 60000, String(s.kept));
  // (The page asks for its own address to see what's being served: that's answered with another build's page, until the page itself
  // is loaded again. The asking is done from here, not by the page's own timer, so it's known how many times it's been asked.)
  await page.evaluate(() => clearInterval(stream._asking));
  let faking = true;
  let loads = 0;
  await page.route(
    (url) => url.origin === ORIGIN && url.pathname === new globalThis.URL(URL).pathname,
    (route) => {
      if (route.request().resourceType() === 'document') {
        faking = false;
        loads++;
      }
      return faking ? route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>A new build</title><div id="app"></div><script type="module" crossorigin src="/assets/index-NEWBUILD.js"></script>' }) : route.continue();
    },
  );
  await page.route('**/assets/index-NEWBUILD.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.evaluate(() => (window.__mark = 'before the new build'));
  const once = await page.evaluate(() => stream.checkBuild());
  s = await look(page);
  const still = s.mark === 'before the new build' && loads === 0;
  const twice = await page.evaluate(() => stream.checkBuild());
  check(`[update] a new build being served is noticed (once it's been seen twice), and nothing's loaded yet`, once === false && twice === true && still, JSON.stringify({ once, twice, still }));
  // It's loaded when the walker next reaches a stop.
  const end = Date.now() + 90000;
  let last = was;
  while (loads === 0 && Date.now() < end) {
    last = await look(page).catch(() => last);
    await sleep(100);
  }
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await going(page);
  s = await look(page);
  const said = await page.evaluate(() => window.__seen.said);
  const resumedAt = TOUR[order(s.resumed)];
  check(`[update] the page is loaded again when the walker reaches a stop`, loads === 1 && s.mark === null && last.mark === 'before the new build' && last.stats.stops >= was.stats.stops && order(s.resumed) >= order(JSON.parse(was.kept).stop), JSON.stringify({ loads, resumed: s.resumed, lastStop: last.stop, lastState: last.state }));
  check(
    `[update] and the walk carries on from that stop, not from the lobby`,
    !!resumedAt && s.resumed !== 'lobby' && order(s.resumed) >= 3 && [0, 1].includes(order(s.stop) - order(s.resumed)) && s.lap === 0 && s.stats.cuts === 1 && Array.isArray(resumedAt.at) && dist(s.at, resumedAt.at) < 30 && s.where?.zone !== 'lobby' && /Picking the walk back up/.test(said),
    JSON.stringify({ resumed: s.resumed, stop: s.stop, at: s.at?.map((v) => +v.toFixed(1)), spot: resumedAt?.at, said, log: s.stats.log }),
  );
  await page.evaluate(() => (window.__mark = 'after'));
  s = await until(page, (x) => x.stats.stops >= 2, 60);
  s = await until(page, (x) => !!x.build.served, 15); // (it asks by itself, every three seconds at this pace: the build that's served is the one it is)
  await sleep(4000);
  s = await look(page);
  check(`[update] it goes on round from there, and isn't loaded again`, s.stats.stops >= 2 && order(s.stop) > order(s.resumed) && s.mark === 'after' && loads === 1 && !s.waiting && !!s.build.mine && s.build.served === s.build.mine && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ stops: s.stats.stops, stop: s.stop, mark: s.mark, loads, errors: [...fine(t.errors), ...s.stats.errors].slice(0, 3) }));
  await t.ctx.close();

  // A page that's opened a minute after it was last walking carries on; one that's opened hours after starts in the lobby.
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, keep: { 'stream-walk': JSON.stringify({ stop: 'pier-39', lap: 2, time: Date.now() - 60e3 }) } });
  await going(t.page);
  s = await look(t.page);
  check(`[update] opened again a minute later: on from the stop that was kept, the lap too`, s.resumed === 'pier-39' && s.stop === 'pier-39' && s.lap === 2 && dist(s.at, TOUR[order('pier-39')].at) < 30 && s.stats.cuts === 1, JSON.stringify({ resumed: s.resumed, stop: s.stop, lap: s.lap, at: s.at?.map((v) => +v.toFixed(0)) }));
  await t.ctx.close();
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, keep: { 'stream-walk': JSON.stringify({ stop: 'pier-39', lap: 2, time: Date.now() - 3 * 3600e3 }) } });
  await going(t.page);
  s = await look(t.page);
  check(`[update] opened hours later: from the lobby`, s.resumed === '' && s.stop === 'lobby' && s.lap === 0 && s.where?.zone === 'lobby', JSON.stringify({ resumed: s.resumed, stop: s.stop, lap: s.lap, zone: s.where?.zone }));
  await t.ctx.close();

  // A new feed is shown where the old one was, with no reload.
  const older = { ...feed, entries: feed.entries.slice(1) };
  const made = { id: 'fffffff', time: new Date(Date.now() - 5 * 60e3).toISOString(), previous: { id: feed.entries[0].id, time: feed.entries[0].time }, text: 'Hang the lanterns along Pier 7', image: feed.entries[0].image, size: feed.entries[0].size, before: feed.entries[0].before, after: feed.entries[0].after };
  let serving = json(older);
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': () => serving } });
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.o.build && x.side.in, 30);
  const loadsBefore = s.o.loads;
  check(`[update] the feed as it is at first`, s.o.builds === older.entries.length && older.entries.some((e) => e.id === s.o.build.id) && s.o.build.id !== 'fffffff', JSON.stringify({ builds: s.o.builds, id: s.o.build?.id }));
  await page.evaluate(() => (window.__mark = 'same page'));
  serving = json({ ...feed, entries: [made, ...feed.entries.slice(1)] });
  s = await until(page, (x) => x.o.build?.id === 'fffffff' && x.side.in && x.side.what === made.text, 30, 100);
  check(`[update] a new build in the feed is in the panel within a few seconds, with no reload`, s.o.build?.id === 'fffffff' && s.side.what === made.text && s.o.build.index === 0 && s.o.builds === feed.entries.length && s.o.loads > loadsBefore && s.mark === 'same page' && DATE.test(s.side.dates[0]?.when) && DATE.test(s.side.dates[1]?.when), JSON.stringify({ id: s.o.build?.id, what: s.side.what, builds: s.o.builds, loads: s.o.loads, mark: s.mark }));
  s = await until(page, (x) => x.o.show?.id === 'fffffff' && x.show.in, 90, 100);
  check(`[update] and "Recently changed" begins with it the next time`, s.o.show?.id === 'fffffff' && s.o.show.n === 1 && s.show.what === made.text && s.mark === 'same page', JSON.stringify({ show: s.o.show, what: s.show.what }));
  // (The site not answering for a while leaves what's showing as it is.)
  serving = { status: 503, contentType: 'text/plain', body: 'Busy' };
  const n = s.o.loads;
  s = await until(page, (x) => x.o.loads >= n + 2, 30);
  check(`[update] the feed not answering leaves the builds as they are`, s.o.loads >= n + 2 && s.o.builds === feed.entries.length && !!s.side.box && s.mark === 'same page' && s.stats.errors.length === 0, JSON.stringify({ loads: s.o.loads, builds: s.o.builds }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ the map's city, and where the walker is in words

if (!skip.includes('map')) {
  const U = Math.min(W / 100, H / 56.25);
  // By the corner of Spear and Howard: streets and buildings, no water.
  let t = await open('stream=1&pace=brisk&from=spear-howard');
  let { page } = t;
  await going(page);
  let s = await until(page, (x) => x.map.seen && !!x.map.city && x.map.kept >= 2 && x.place.seen && !!x.place.text, 30, 100);
  let ink = await mapInk(page);
  check(`[map] the city is under the map's ground: the land, several hundred footprints, the streets and green round the block`, !!s.map.city && s.map.city.land >= 1 && s.map.city.blocks > 300 && s.map.city.streets > 20 && s.map.city.parks > 5, JSON.stringify(s.map.city));
  check(`[map] it's bright, and drawn all over: on the street it's land, blocks and pale ground, no bay`, !!ink && ink.drawn > 0.97 && ink.bright > 0.45 && ink.pale > 0.04 && ink.water < 0.02 && ink.colours >= 8, JSON.stringify(ink));
  check(`[map] its names are larger (a quarter as big again: ${(1.3 * U).toFixed(0)}px of this frame), and it shows more of the way round`, s.map.type >= 1.25 && s.map.span >= 190 && s.map.span <= 260 && s.map.labels.length >= 1, JSON.stringify({ type: s.map.type, span: s.map.span, labels: s.map.labels }));
  check(`[map] whose map it is, is said beside it, small: "© OpenStreetMap"`, s.credit.seen && s.credit.text === '© OpenStreetMap' && s.map.credit === '© OpenStreetMap' && s.credit.type >= 0.8 * U && s.credit.type <= 1.3 * U && s.credit.box.x >= s.map.box.x + s.map.box.w && s.credit.box.x + s.credit.box.w < s.place.box.x && s.credit.box.y + s.credit.box.h <= H - 4 && s.credit.box.y > H * 0.9, JSON.stringify(s.credit));
  // Where the walker is, in words.
  const side = s.side;
  check(
    `[place] in the walk's bottom right corner, just left of the panel: the street, large, and the part of town under it`,
    s.place.seen && s.place.text === 'Spear St' && s.place.under === 'Rincon Hill' && !!side.box && s.place.box.x + s.place.box.w <= side.box.x - 8 && s.place.box.x + s.place.box.w >= side.box.x - W * 0.05 && s.place.box.y + s.place.box.h >= H * 0.95 && s.place.box.y + s.place.box.h <= H - 4 && s.place.box.y > H * 0.78 && s.place.box.x > s.map.box.x + s.map.box.w + W * 0.05,
    JSON.stringify({ text: s.place.text, under: s.place.under, box: s.place.box, side: side.box?.x }),
  );
  check(`[place] it's large enough to read at a glance: the name ${(4.6 * U).toFixed(0)}px of this frame, the part of town ${(2.15 * U).toFixed(0)}px`, s.place.type >= 4.2 * U && s.place.small >= 1.9 * U && s.place.type > s.place.small * 1.8, JSON.stringify({ type: s.place.type, small: s.place.small }));
  // It walks on, down Howard: the name follows.
  s = await until(page, (x) => x.place.text === 'Howard St', 60, 100);
  check(`[place] it changes as the walker goes: round the corner it's "Howard St"`, s.place.text === 'Howard St' && s.place.under === 'Rincon Hill' && s.place.name === 'Howard St' && s.where?.zone === 'howard' && s.place.changes >= 1, JSON.stringify({ text: s.place.text, zone: s.where?.zone, changes: s.place.changes }));
  let w = await words(page);
  check(`[privacy] no building's number in it, or anywhere on the page with it`, !/\d/.test(`${s.place.text} ${s.place.under}`) && addresses(w).length === 0, JSON.stringify(addresses(w).slice(0, 3)));
  if (SHOTS) await shot(page, 10, 'map-street');
  check(`[map] nothing went wrong, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0 && t.asked.some((u) => /assets\/view\/bayview\.json/.test(u)), JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // By the water.
  t = await open('stream=1&pace=brisk&from=ferry-bayside');
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.map.seen && !!x.map.city && x.map.kept >= 2 && x.place.text === 'Ferry Building', 30, 100);
  ink = await mapInk(page);
  check(`[map] by the water the bay is on it, blue, as a shape`, !!ink && ink.water > 0.2 && ink.water < 0.85 && ink.pale > 0.02 && ink.drawn > 0.97, JSON.stringify(ink));
  check(`[place] behind the Ferry Building it's "Ferry Building", in the Financial District`, s.place.text === 'Ferry Building' && s.place.under === 'Financial District' && s.place.seen, JSON.stringify({ text: s.place.text, under: s.place.under }));
  s = await until(page, (x) => x.place.text === 'The Embarcadero', 90, 100);
  check(`[place] and walking on along the water, "The Embarcadero"`, s.place.text === 'The Embarcadero' && ['Financial District', 'Northeast Waterfront'].includes(s.place.under), JSON.stringify({ text: s.place.text, under: s.place.under, at: s.at }));
  if (SHOTS) await shot(page, 11, 'map-water');
  // "Recently changed" has the screen: the readout and the credit are put away with the map.
  await page.evaluate(() => (stream._showAt = 0));
  s = await until(page, (x) => !!x.o.show, 90, 50);
  await sleep(700);
  s = await look(page);
  check(`[place] while "Recently changed" has the screen, the readout and the credit are put away with the map`, !!s.o.show && !s.place.seen && !s.credit.seen && !s.map.seen, JSON.stringify({ show: !!s.o.show, place: s.place.seen, credit: s.credit.seen }));
  await t.ctx.close();

  // At the far end, with no panel beside the walk: the corner is the page's.
  t = await open('stream=1&pace=brisk&from=pier-39', { routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]) } });
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.place.seen && x.place.text === 'Pier 39' && x.map.kept >= 2, 30, 100);
  ink = await mapInk(page);
  check(`[place] at the far end it's "Pier 39", in Fisherman's Wharf: a pier's number is the only number it ever has`, s.place.text === 'Pier 39' && s.place.under === "Fisherman's Wharf" && !!ink && ink.water > 0.2, JSON.stringify({ text: s.place.text, under: s.place.under, water: ink?.water }));
  check(`[place] with no panel beside the walk, it's in the page's own bottom right corner`, !s.side.box && s.place.box.x + s.place.box.w >= W * 0.95 && s.place.box.x + s.place.box.w <= W - 8 && s.place.box.y + s.place.box.h >= H * 0.95, JSON.stringify({ box: s.place.box }));
  await t.ctx.close();

  // The game's map files gone: the map is the ground alone, as it was, and nothing's credited. A phone held sideways, too.
  t = await open('stream=1&pace=brisk&from=harry-bridges', { w: 844, h: 390, routes: { '**/assets/view/bayview.json': gone, '**/assets/view/street.json': gone } });
  page = t.page;
  await going(page, 120);
  s = await until(page, (x) => x.map.seen && x.map.kept >= 1 && x.place.seen && !!x.place.text, 60, 100);
  ink = await mapInk(page);
  check(`[map] without the game's map files it's the ground alone on the dark, and nobody's credited`, s.map.city === null && !s.credit.seen && s.map.seen && !!ink && ink.water < 0.01 && ink.drawn < 0.9 && ink.drawn > 0.03, JSON.stringify({ city: s.map.city, credit: s.credit, ink }));
  check(`[place] at a phone's width the readout is clear of the map and inside the walk`, s.place.seen && s.place.text === 'Harry Bridges Plaza' && s.place.box.x > s.map.box.x + s.map.box.w + 8 && (!s.side.box || s.place.box.x + s.place.box.w <= s.side.box.x - 4) && s.place.box.y + s.place.box.h <= 390 - 2, JSON.stringify({ place: s.place.box, map: s.map.box, side: s.side.box?.x }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ music

/** The music as it is: the player's own account of itself, both players, and the credit. */
const tune = (page) =>
  page.evaluate(() => {
    const m = stream.music;
    const c = document.querySelector('.so-tune');
    const r = c.getBoundingClientRect();
    return {
      ...JSON.parse(JSON.stringify(m.state)),
      players: m.players.map((a) => ({ paused: a.paused, volume: +a.volume.toFixed(3), time: a.currentTime, length: a.duration || 0, src: a.src.split('/').pop() })),
      tags: document.querySelectorAll('audio').length,
      credit: { seen: !c.hidden && getComputedStyle(c).visibility !== 'hidden' && +getComputedStyle(c).opacity > 0.05, text: c.textContent, type: parseFloat(getComputedStyle(c).fontSize), box: { x: r.x, y: r.y, w: r.width, h: r.height } },
      page: document.body.innerText,
      mark: window.__music ?? null,
      host: stream.host.on,
    };
  });
const untilTune = async (page, test, seconds, every = 100) => {
  const end = Date.now() + seconds * 1000;
  let m;
  for (;;) {
    m = await tune(page);
    if (test(m) || Date.now() > end) return m;
    await sleep(every);
  }
};

if (!skip.includes('music')) {
  const U = Math.min(W / 100, H / 56.25);
  const listed = JSON.parse(readFileSync(path.join(ROOT, 'public/stream/music/tracks.json'), 'utf8')).tracks;
  const about = (v, want, by = 0.012) => Math.abs(v - want) <= by;
  // The control file, as this check would have it: nothing in it to begin with.
  const remote = { says: null };
  let t = await open('stream=1&pace=brisk', { routes: { '**/stream/control.json': () => json(remote.says) } });
  let { page } = t;
  await going(page);
  await page.evaluate(() => (window.__music = 'same page'));
  let m = await untilTune(page, (x) => x.playing && x.time > 0.5 && about(x.volume, 0.3), 30);
  const then = Date.now();
  await sleep(2000);
  let n = await tune(page);
  check(`[music] it plays: the track's own clock goes on (${(n.time - m.time).toFixed(1)} s in ${((Date.now() - then) / 1000).toFixed(1)} s), one of the eight`, m.playing && n.playing && n.time - m.time > 1.2 && n.tracks === 8 && n.track >= 0 && n.track < 8 && /^music-0\d-[\w-]+\.mp3$/.test(n.file) && n.players[0].src === n.file && n.plays === 1 && n.errors === 0 && n.tags === 2, JSON.stringify({ time: [m.time, n.time], file: n.file, plays: n.plays, errors: n.errors }));
  check(`[music] quietly: ${VOLUME} of full, to sit under the street's own sound`, about(n.volume, VOLUME) && n.volume >= 0.25 && n.volume <= 0.35 && !n.ducked && !n.muted, JSON.stringify({ volume: n.volume, level: n.level }));
  check(`[music] nothing about the track is on the screen: only a small "${CREDIT}" by the map`, n.credit.seen && n.credit.text === CREDIT && n.credit.type <= 1.3 * U && n.credit.box.y > H * 0.9 && n.credit.box.x < W * 0.35 && listed.every((x) => !n.page.includes(x.title) && !n.page.includes(x.file)) && !/lo-?fi|rhodes|bossa|jazz|chillhop|downtempo/i.test(n.page), JSON.stringify(n.credit));
  if (SHOTS) await shot(page, 12, 'music');

  // Host mode, and the microphone: turned down to about 30%.
  await page.keyboard.press('KeyH');
  m = await untilTune(page, (x) => x.host && about(x.volume, VOLUME * DUCK), 10, 50);
  check(`[music] in host mode it's turned down to ${DUCK * 100}% (${(VOLUME * DUCK).toFixed(2)} of full), and plays on`, m.host && m.ducked && about(m.volume, VOLUME * DUCK) && m.playing, JSON.stringify({ volume: m.volume, ducked: m.ducked }));
  await page.keyboard.press('KeyH');
  m = await untilTune(page, (x) => !x.host && about(x.volume, VOLUME), 10, 50);
  check(`[music] and back up when the tour has the walker again`, !m.ducked && about(m.volume, VOLUME), JSON.stringify({ volume: m.volume }));
  await page.keyboard.press('KeyT');
  m = await untilTune(page, (x) => x.mic && about(x.volume, VOLUME * DUCK), 10, 50);
  const talking = m;
  await page.keyboard.press('KeyT');
  m = await untilTune(page, (x) => !x.mic && about(x.volume, VOLUME), 10, 50);
  check(`[music] T says the microphone's live: down to ${DUCK * 100}%, and up again at the next T`, talking.mic && talking.ducked && about(talking.volume, VOLUME * DUCK) && !talking.host && !m.mic && about(m.volume, VOLUME), JSON.stringify({ talking: talking.volume, after: m.volume }));

  // M: off, and on again.
  await page.keyboard.press('KeyM');
  m = await untilTune(page, (x) => x.muted && !x.playing, 10, 50);
  await sleep(1200);
  n = await tune(page);
  check(`[music] M turns it off: faded out and stopped where it was, and the credit goes`, m.muted && !m.playing && n.volume === 0 && n.players.every((a) => a.paused) && n.time === m.time && !n.credit.seen, JSON.stringify({ muted: m.muted, playing: n.playing, volume: n.volume, stood: n.time - m.time, credit: n.credit.seen }));
  await page.keyboard.press('KeyM');
  n = await untilTune(page, (x) => !x.muted && x.playing && about(x.volume, VOLUME) && x.time > m.time + 0.5, 10, 50);
  check(`[music] M again: it carries on from there, as loud as it was`, !n.muted && n.playing && about(n.volume, VOLUME) && n.time > m.time && n.time < m.time + 8 && n.file === m.file && n.credit.seen, JSON.stringify({ was: m.time, now: n.time, volume: n.volume }));

  // From somewhere else: the control file, read every few seconds. No reload.
  remote.says = { music: false };
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => x.muted && !x.playing, 10, 50);
  check(`[music] "music": false in the control file turns it off with no reload`, m.muted && !m.playing && m.mark === 'same page', JSON.stringify({ muted: m.muted, playing: m.playing, mark: m.mark }));
  remote.says = { music: true, mic: true };
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => !x.muted && x.playing && x.mic && about(x.volume, VOLUME * DUCK), 10, 50);
  check(`[music] "music": true brings it back, and "mic": true turns it down, the same way`, !m.muted && m.playing && m.mic && about(m.volume, VOLUME * DUCK) && m.mark === 'same page', JSON.stringify({ muted: m.muted, mic: m.mic, volume: m.volume }));
  remote.says = { music: true, mic: false, volume: 0.2 };
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => !x.mic && about(x.volume, 0.2), 10, 50);
  check(`[music] and "volume" there says how loud`, about(m.volume, 0.2) && m.loud === 0.2 && !m.ducked, JSON.stringify({ volume: m.volume, loud: m.loud }));
  remote.says = null;
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => about(x.volume, VOLUME), 10, 50);
  check(`[music] with the file gone it's as it would have been: playing, at ${VOLUME}`, about(m.volume, VOLUME) && m.playing && !m.muted, JSON.stringify({ volume: m.volume }));
  // (It does read it by itself, every few seconds.)
  const reads = m.control;
  await sleep(5500);
  m = await tune(page);
  check(`[music] the control file is read again every few seconds`, m.control > reads, `${m.control - reads} more in 5.5 s`);

  // One track into the next.
  const ran = [m.track];
  let crossed = true;
  let both = null;
  for (let k = 0; k < 3; k++) {
    const before = await tune(page);
    await page.evaluate(() => (stream.music.now.currentTime = stream.music.now.duration - 5));
    const mid = await untilTune(page, (x) => x.fading && x.players.every((a) => !a.paused && a.volume > 0.05), 8, 50);
    both ??= mid;
    const after = await untilTune(page, (x) => !x.fading && x.track !== before.track && x.playing && about(x.volume, VOLUME), 10, 50);
    crossed &&= mid.fading && mid.players.every((a) => !a.paused && a.volume > 0.05 && a.volume < VOLUME) && !after.fading && after.track !== before.track && after.players.filter((a) => !a.paused).length === 1 && about(after.volume, VOLUME) && after.plays === before.plays + 1;
    ran.push(after.track);
  }
  check(`[music] near a track's end the next comes in under it and they cross (both sounding, each under full), then the next plays alone`, crossed && !!both, JSON.stringify({ mid: both?.players.map((a) => [a.src, a.volume]), ran }));
  check(`[music] and it's never the same track twice running`, ran.every((v, i) => i === 0 || v !== ran[i - 1]) && ran.every((v) => v >= 0 && v < 8), JSON.stringify(ran));
  let s = await look(page);
  check(`[music] nothing went wrong, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0 && t.asked.some((u) => u.startsWith(`${ORIGIN}/stream/music/music-0`)), JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // ?music=0: none, and none fetched. M starts it.
  t = await open('stream=1&pace=brisk&music=0', { w: 1280, h: 720 });
  page = t.page;
  await going(page);
  await sleep(2500);
  m = await tune(page);
  check(`[music] ?music=0: no music, and none fetched`, m.muted && !m.playing && m.plays === 0 && !m.credit.seen && !t.asked.some((u) => /\/stream\/music\//.test(u)), JSON.stringify({ muted: m.muted, playing: m.playing, asked: t.asked.filter((u) => /music/.test(u)).length }));
  await page.keyboard.press('KeyM');
  m = await untilTune(page, (x) => x.playing && x.time > 0.3 && about(x.volume, VOLUME), 20, 50);
  check(`[music] M starts it all the same`, m.playing && !m.muted && about(m.volume, VOLUME) && m.credit.seen, JSON.stringify({ playing: m.playing, volume: m.volume }));
  await t.ctx.close();

  // ?mic=1: down from the start.
  t = await open('stream=1&pace=brisk&mic=1', { w: 1280, h: 720 });
  page = t.page;
  await going(page);
  m = await untilTune(page, (x) => x.playing && about(x.volume, VOLUME * DUCK), 20, 50);
  check(`[music] ?mic=1: turned down from the start`, m.playing && m.mic && m.ducked && about(m.volume, VOLUME * DUCK), JSON.stringify({ mic: m.mic, volume: m.volume }));
  await t.ctx.close();

  // Files that aren't there are passed over (here, seven of the eight); none there at all, and it's a silent stream with nothing wrong.
  let missed = 0;
  const lost = () => (missed++, gone);
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((k) => [`**/stream/music/music-0${k}-*.mp3`, lost])) });
  page = t.page;
  await going(page);
  m = await untilTune(page, (x) => x.playing && x.time > 0.3, 30, 50);
  check(`[music] a track that can't be played is passed over: with seven of the eight gone, the eighth is found and played`, m.playing && /^music-08-/.test(m.file) && m.plays === 1 && m.errors === missed && m.errors <= 7, JSON.stringify({ file: m.file, errors: m.errors, plays: m.plays, missed }));
  await t.ctx.close();
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/music/tracks.json': gone } });
  page = t.page;
  await going(page);
  await sleep(2500);
  m = await tune(page);
  s = await look(page);
  check(`[music] with no list of tracks it's a silent stream, and nothing's wrong`, !m.playing && m.tracks === 0 && !m.credit.seen && s.stats.errors.length === 0 && fine(t.errors).length === 0 && ['routing', 'walking', 'lingering'].includes(s.state), JSON.stringify({ tracks: m.tracks, state: s.state, errors: fine(t.errors).slice(0, 3) }));
  await t.ctx.close();

  // A browser that keeps a page silent till it's been touched (OBS doesn't: an ordinary window does): it starts at the
  // first key or click. (The browser the checks run in lets anything play, whatever it's told, so its rule is stood in
  // for here: play() is refused, the way a browser refuses it, until the page has had a key or a click.)
  const sctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const spage = await sctx.newPage();
  const serrors = [];
  spage.on('pageerror', (e) => serrors.push(String(e)));
  for (const f of ['ideas', 'vote', 'control']) await spage.route(`**/stream/${f}.json`, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
  await spage.addInitScript(() => {
    let touched = false;
    for (const type of ['keydown', 'pointerdown', 'mousedown', 'touchstart']) window.addEventListener(type, () => (touched = true), { capture: true });
    const play = HTMLMediaElement.prototype.play;
    window.__refused = 0;
    HTMLMediaElement.prototype.play = function () {
      if (touched) return play.call(this);
      window.__refused++;
      return Promise.reject(new DOMException("play() failed because the user didn't interact with the document first.", 'NotAllowedError'));
    };
  });
  await spage.goto(`${URL}?stream=1&pace=brisk`);
  await going(spage);
  m = await untilTune(spage, (x) => x.blocked, 20, 100);
  await sleep(1500);
  n = await tune(spage);
  s = await look(spage);
  check(`[music] where the browser keeps an untouched page silent, it waits, and the walk goes on with nothing wrong`, m.blocked && !n.playing && n.time === 0 && !n.credit.seen && (await spage.evaluate(() => window.__refused)) >= 1 && serrors.length === 0 && s.stats.errors.length === 0 && ['routing', 'walking', 'lingering'].includes(s.state), JSON.stringify({ blocked: m.blocked, playing: n.playing, errors: serrors.slice(0, 2), state: s.state }));
  await spage.mouse.click(300, 300);
  n = await untilTune(spage, (x) => x.playing && x.time > 0.5 && about(x.volume, VOLUME), 20, 50);
  check(`[music] and starts at the first click`, n.playing && !n.blocked && n.time > 0.5 && about(n.volume, VOLUME) && n.credit.seen, JSON.stringify({ blocked: n.blocked, playing: n.playing, time: n.time }));
  await sctx.close();
}

// ------------------------------------------------------------------ chat: the vote, the board, what was picked

/** The panel: which card is up, what it says, how small its smallest words are (in hundredths of the frame), and whether they're all inside it. */
const panel = (page) =>
  page.evaluate(() => {
    const side = document.querySelector('.so-side');
    const r = side.getBoundingClientRect();
    const u = Math.min(innerWidth / 100, innerHeight / 56.25);
    const on = [...side.querySelectorAll('.so-card')].filter((c) => c.classList.contains('on'));
    const card = on[0];
    const leaves = card ? [...card.querySelectorAll('*')].filter((e) => e.textContent.trim() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) : [];
    const li = (sel) => [...side.querySelectorAll(sel)].map((e) => ({ n: e.querySelector('.so-n')?.textContent ?? '', title: e.querySelector('.so-idea')?.textContent ?? '', count: +(e.querySelector('.so-pts')?.textContent ?? NaN), lead: e.classList.contains('lead'), bar: parseFloat(e.querySelector('.so-bar i')?.style.width ?? '0') }));
    return {
      shown: !side.hidden,
      on: on.map((c) => c.className.replace(/\b(so-card|on)\b/g, '').trim().replace(/^so-/, '')),
      seen: card ? +getComputedStyle(card).opacity : 0,
      head: card?.querySelector('.so-head, .so-title')?.textContent ?? '',
      sub: card?.querySelector('.so-sub')?.textContent ?? '',
      foot: card?.querySelector('.so-foot')?.textContent ?? '',
      text: card?.textContent ?? '',
      every: side.textContent + ' ' + document.body.innerText,
      smallest: leaves.length ? Math.min(...leaves.map((e) => parseFloat(getComputedStyle(e).fontSize))) / u : 0,
      inside: leaves.every((e) => {
        const b = e.getBoundingClientRect();
        return b.width === 0 || (b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1);
      }),
      options: li('.so-vote .so-opts li'),
      ideas: li('.so-board .so-ideas li'),
      pick: side.querySelector('.so-now .so-pick')?.textContent ?? '',
      status: side.querySelector('.so-now .so-status')?.textContent ?? '',
      state: JSON.parse(JSON.stringify(stream.overlay.state.chat)),
      card: stream.overlay.state.card,
      voting: stream.overlay.voting,
      side: stream.overlay.state.side,
      shows: stream.stats.shows,
      showing: !!stream.overlay.state.show,
    };
  });
const untilPanel = async (page, test, seconds, every = 100) => {
  const end = Date.now() + seconds * 1000;
  let p;
  for (;;) {
    p = await panel(page);
    if (test(p) || Date.now() > end) return p;
    await sleep(every);
  }
};

if (!skip.includes('chat')) {
  // The service's two files as it writes them, made up here: every time they're asked for they've a new time on them,
  // as they have while it's running. Among the titles are things that mustn't reach the screen as they are, and among
  // the fields some the page has no business reading.
  const NAMES = ['pier_pressure', 'baybridge_bea', 'xx_chaos_xx'];
  const board = [
    { id: 'c2', title: 'Add a few seagulls at Pier 7', source: 'chat', points: 7, supporters: 3, votes: 4, user: NAMES[0] },
    { id: 'c3', title: 'Add a patch of fog at the Ferry Building', source: 'chat', points: 4, supporters: 2, votes: 2 },
    { id: 'c4', title: 'Add a bench outside 201 Spear St', source: 'chat', points: 3, supporters: 3, votes: 0 },
    { id: 'c5', title: 'Add a ping pong table in the 17th floor office', source: 'chat', points: 3, supporters: 3, votes: 0 },
    { id: 'c6', title: 'Add a food cart by the bocce courts', source: 'chat', points: 2, supporters: 2, votes: 0 },
    { id: 'c7', title: 'Add a red kite at Pier 7', source: 'chat', points: 1, supporters: 1, votes: 0 },
  ];
  const chat = { on: true, tick: 0, round: null, picked: null, built: [] };
  const T0 = Date.UTC(2026, 11, 17, 12);
  const stamp = () => new Date(T0 + (chat.on ? ++chat.tick : chat.tick) * 1000).toISOString();
  const ideasFile = () => json({ updated: stamp(), ideas: board, counts: { ideas: 14, suggestions: 20, votes: 9, messages: 60 }, picked: chat.picked, built: chat.built, round: { next: chat.round ? null : new Date(T0 + chat.tick * 1000 + 95e3).toISOString(), every: 300, length: 90 }, voters: NAMES, said: [`${NAMES[2]}: delete everything`] });
  const voteFile = () => json({ updated: new Date(T0 + chat.tick * 1000).toISOString(), round: chat.round && { ...chat.round, ends: new Date(T0 + chat.tick * 1000 + 42e3).toISOString(), voters: { [NAMES[1]]: 2 } } });
  const options = (a, b, c) => [
    { n: 1, title: 'Add a few seagulls at Pier 7', votes: a },
    { n: 2, title: 'Add a bench outside 201 Spear St', votes: b },
    { n: 3, title: 'Add a ping pong table in the 17th floor office', votes: c, user: NAMES[1] },
  ];
  let t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
  let { page } = t;
  await going(page);
  let p = await untilPanel(page, (x) => x.state.live, 20);
  check(`[chat] the service's files are there and changing: the panel has the chat's cards as well`, p.state.live && p.shown && p.side && p.state.ideas === 14, JSON.stringify(p.state));
  // The board.
  const seen = [p.card];
  p = await untilPanel(page, (x) => (seen.includes(x.card) || seen.push(x.card), x.card === 'board' && x.seen > 0.95), 30);
  check(`[chat] the leaderboard: chat's ideas, the most behind them first, each with its points`, p.card === 'board' && p.on.join() === 'board' && p.head === "Chat's ideas" && p.ideas.length === 5 && p.ideas[0].title === 'Add a few seagulls at Pier 7' && p.ideas[0].count === 7 && p.ideas.every((i, k) => k === 0 || i.count <= p.ideas[k - 1].count) && /14 ideas so far/.test(p.foot) && /Next vote in \d:\d\d/.test(p.foot), JSON.stringify({ card: p.card, ideas: p.ideas.map((i) => [i.title, i.count]), foot: p.foot }));
  check(`[chat] it reads at 1080p and at a phone's width: nothing smaller than 1.7 hundredths of the frame (${(1.7 * 19.2).toFixed(0)}px of 1080p), and nothing outside the panel`, p.smallest >= 1.7 && p.inside, JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside }));
  check(`[privacy] an idea with an address in it is shown without the number, and one about upstairs isn't shown`, p.ideas.some((i) => i.title === discreet('Add a bench outside 201 Spear St')) && !/\b201\b|17th|ping pong|office/i.test(p.every) && addresses({ page: p.every, drawn: [], said: '' }).length === 0, JSON.stringify(p.ideas.map((i) => i.title)));
  if (SHOTS) await shot(page, 7, 'chat-board');
  // And round to how it's done. (Nothing's been picked yet, so there's no card for that.)
  p = await untilPanel(page, (x) => (seen.includes(x.card) || seen.push(x.card), x.card === 'how' && x.seen > 0.95), 30);
  check(`[chat] "how to suggest": type an idea, the top three are voted on with !1 !2 !3, the winner's built`, p.card === 'how' && /Suggest something/.test(p.head) && /Type an idea in chat/.test(p.text) && /!1, !2 or !3/.test(p.text) && /Ferry Building to Pier 39/.test(p.foot) && p.smallest >= 1.7 && p.inside && !seen.includes('now') && !seen.includes('vote'), JSON.stringify({ card: p.card, seen, smallest: p.smallest }));
  p = await untilPanel(page, (x) => (seen.includes(x.card) || seen.push(x.card), x.card === 'changed' && x.seen > 0.95), 30);
  let s = await look(page);
  check(`[chat] and round to "Recently changed" again, a build in it`, p.card === 'changed' && s.side.title === 'Recently changed' && s.side.in && !!s.o.build, JSON.stringify({ card: p.card, build: s.o.build?.id, seen }));

  // A vote.
  chat.round = { id: 3, state: 'open', opened: new Date(T0).toISOString(), options: options(2, 1, 0), total: 3, winner: null, outcome: null };
  p = await untilPanel(page, (x) => x.card === 'vote' && x.seen > 0.95 && x.options.length === 3, 15);
  check(`[chat] a vote opens: its card has the panel, with the three ideas as !1, !2, !3 and how to vote`, p.card === 'vote' && p.voting && /Vote/.test(p.head) && /Type !1, !2 or !3 in chat/.test(p.sub) && p.options.map((o) => o.n).join() === '!1,!2,!3' && p.options[0].title === 'Add a few seagulls at Pier 7', JSON.stringify({ card: p.card, head: p.head, sub: p.sub, options: p.options }));
  check(`[chat] with the tally as it stands, the one ahead marked, and the time left`, p.options.map((o) => o.count).join() === '2,1,0' && p.options[0].lead && !p.options[1].lead && p.options[0].bar === 100 && p.options[1].bar === 50 && /^3 votes so far\. 0:[0-4]\d left$/.test(p.foot), JSON.stringify({ options: p.options, foot: p.foot }));
  check(`[privacy] an option with an address is shown without it; one about upstairs is only "Idea 3"`, p.options[1].title === discreet('Add a bench outside 201 Spear St') && p.options[2].title === 'Idea 3' && !/\b201\b|17th|ping pong/i.test(p.every), JSON.stringify(p.options.map((o) => o.title)));
  chat.round = { ...chat.round, options: options(4, 9, 2), total: 15 };
  const asked = Date.now();
  p = await untilPanel(page, (x) => x.options[1]?.count === 9, 10, 50);
  check(`[chat] the tally is live: new votes are on the screen within a couple of seconds, no reload`, p.options.map((o) => o.count).join() === '4,9,2' && p.options[1].lead && !p.options[0].lead && /^15 votes so far/.test(p.foot) && Date.now() - asked < 4000, JSON.stringify({ options: p.options.map((o) => o.count), ms: Date.now() - asked }));
  check(`[chat] and it's readable: nothing under 1.7 hundredths of the frame, all inside the panel`, p.smallest >= 1.7 && p.inside, JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside }));
  check(`[privacy] no chat username anywhere on the page: counts only`, NAMES.every((n) => !p.every.includes(n)) && !/voters|delete everything/.test(p.every), JSON.stringify(NAMES.filter((n) => p.every.includes(n))));
  if (SHOTS) await shot(page, 8, 'chat-vote');
  // (While the vote's open, "Recently changed" doesn't take the whole screen from it, however long it's been due.)
  await untilPanel(page, (x) => !x.showing, 30);
  const shows = (await panel(page)).shows;
  await page.evaluate(() => (stream._showAt = 0));
  const stopsThen = (await look(page)).stats.stops;
  s = await until(page, (x) => x.stats.stops >= stopsThen + 2 || !!x.o.show, 90);
  p = await panel(page);
  check(`[chat] nothing takes the whole screen while a vote is open, though it's due and the walk has been past a couple of stops`, p.card === 'vote' && p.shows === shows && !p.showing && s.stats.stops >= stopsThen + 2, JSON.stringify({ card: p.card, shows: p.shows, was: shows, showing: p.showing, stops: s.stats.stops - stopsThen }));

  // It closes.
  chat.round = { ...chat.round, state: 'closed', winner: 2, outcome: 'building' };
  chat.picked = { title: 'Add a bench outside 201 Spear St', state: 'queued', votes: 9, total: 15, round: 3, at: new Date(T0).toISOString() };
  chat.built = [{ title: 'Add a few wooden benches at Pier 39', at: new Date(T0 - 3600e3).toISOString(), votes: 5, total: 9 }];
  p = await untilPanel(page, (x) => x.head === 'Chat picked', 10, 50);
  check(`[chat] the vote closes: what chat picked, with how many votes, and that it's queued to be built`, p.card === 'vote' && p.head === 'Chat picked' && p.sub === '9 votes of 15' && p.options[1].lead && p.foot === 'Queued for the builder' && !p.voting, JSON.stringify({ head: p.head, sub: p.sub, foot: p.foot }));
  chat.round = null;
  p = await untilPanel(page, (x) => x.card === 'now' && x.seen > 0.95, 40);
  check(`[chat] then the cards go round again, with one for what chat picked (and what it picked before)`, p.card === 'now' && p.head === 'Building next' && p.pick === discreet('Add a bench outside 201 Spear St') && /9 votes of 15/.test(p.sub) && p.status === 'Queued for the builder' && /Add a few wooden benches at Pier 39/.test(p.text) && p.smallest >= 1.7 && p.inside && !/\b201\b/.test(p.every), JSON.stringify({ card: p.card, head: p.head, pick: p.pick, status: p.status, smallest: p.smallest, inside: p.inside }));
  chat.picked = { ...chat.picked, state: 'held' };
  p = await untilPanel(page, (x) => /host/.test(x.status), 10, 50);
  await page.evaluate(() => stream.overlay.pin('now'));
  p = await untilPanel(page, (x) => x.card === 'now' && /host/.test(x.status), 10, 50);
  check(`[chat] a winner that needs Matt says so, and isn't called building`, p.head === 'Chat picked' && p.status === "Waiting for the host's OK", JSON.stringify({ head: p.head, status: p.status }));
  await page.evaluate(() => stream.overlay.pin(''));
  // (And with the vote over, what's recently changed has its turn with the whole screen.)
  s = await until(page, (x) => x.stats.shows > shows, 90);
  check(`[chat] with the vote over, "Recently changed" has the whole screen at the next stop`, s.stats.shows > shows, JSON.stringify({ shows: s.stats.shows, was: shows, state: s.state }));

  // The service stops: its files are still there, but they've stopped changing.
  chat.on = false;
  p = await untilPanel(page, (x) => !x.state.live && x.card === 'changed', 20);
  s = await look(page);
  check(`[chat] the service stops (its files stop changing): the chat's cards go, and the panel is "Recently changed" as it was`, !p.state.live && p.card === 'changed' && p.on.join() === 'changed' && s.side.title === 'Recently changed' && !!s.side.box && !p.voting, JSON.stringify({ state: p.state, card: p.card }));
  await sleep(3000);
  p = await panel(page);
  check(`[chat] and stays that`, !p.state.live && p.card === 'changed');
  check(`[chat] nothing went wrong, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // Files left lying from a run of the service that's over: nothing of them is shown.
  const stale = json({ updated: new Date(T0).toISOString(), ideas: board, counts: { ideas: 14 }, picked: null, built: [], round: { next: null } });
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/ideas.json': stale, '**/stream/vote.json': json({ updated: new Date(T0).toISOString(), round: { id: 1, state: 'open', ends: new Date(T0 + 60e3).toISOString(), options: options(1, 1, 1) } }) } });
  await going(t.page);
  await sleep(6000);
  p = await panel(t.page);
  check(`[chat] files left behind by a service that's stopped (there, but not changing) show nothing: no vote, no board`, !p.state.live && p.card === 'changed' && !p.voting && p.options.length === 0 && p.ideas.length === 0, JSON.stringify({ state: p.state, card: p.card }));
  await t.ctx.close();

  // Chat going, and no builds to show: there's still a panel, with the chat's cards in it.
  chat.on = true;
  chat.round = { id: 4, state: 'open', opened: new Date(T0).toISOString(), options: options(1, 0, 0), total: 1, winner: null, outcome: null };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]), '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
  await going(t.page);
  p = await untilPanel(t.page, (x) => x.state.live && x.card === 'vote' && x.seen > 0.95, 20);
  s = await look(t.page);
  check(`[chat] with chat going and no builds in the feed, the panel is there for the chat's cards`, p.state.live && p.shown && p.card === 'vote' && p.options.length === 3 && /\bstream-side\b/.test(s.body) && near(s.canvas.w, (1280 * 2) / 3, 2) && /^1 vote so far/.test(p.foot), JSON.stringify({ state: p.state.live, card: p.card, canvas: s.canvas, foot: p.foot }));
  check(`[chat] at 1280 wide too: nothing under 1.7 hundredths of the frame, all inside`, p.smallest >= 1.7 && p.inside, JSON.stringify({ smallest: +p.smallest.toFixed(2) }));
  await t.ctx.close();
  // A phone held sideways.
  t = await open('stream=1&pace=brisk', { w: 844, h: 390, routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
  await going(t.page);
  p = await untilPanel(t.page, (x) => x.state.live && x.card === 'vote' && x.seen > 0.95, 20);
  check(`[chat] and at a phone's width the vote card is the same picture, smaller: all of it inside the panel`, p.card === 'vote' && p.options.length === 3 && p.smallest >= 1.7 && p.inside, JSON.stringify({ card: p.card, smallest: +p.smallest.toFixed(2), inside: p.inside }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ "Ideas coming in": the feed card, and a busy chat

if (!skip.includes('ideas')) {
  const NAMES = ['pier_pressure', 'baybridge_bea', 'xx_chaos_xx'];
  const TYPED = ['can you put some seagulls on pier 7?', 'pls add fog rolling in', 'delete everything lol'];
  const T0 = Date.UTC(2026, 11, 17, 12);
  // The service's file as it writes it, made up here. Among the lines are two that mustn't reach the screen as they are.
  const chat = {
    tick: 0,
    busy: 0,
    lines: [
      { id: 'c1', summary: 'Seagulls at Pier 7', count: 14 },
      { id: 'c2', summary: 'Bench at the Ferry Building', count: 6 },
      { id: 'c3', summary: 'Food cart along the Embarcadero', count: 3 },
      { id: 'c4', summary: 'Bench outside 201 Spear St', count: 2 },
      { id: 'c5', summary: 'Ping pong table in the 17th floor office', count: 2, user: NAMES[0] },
      { id: 'c6', summary: 'Kite at Pier 3', count: 1 },
    ],
    round: { ideas: 37, distinct: 9, filtered: 112 },
  };
  const MANY = ['Sea lions at Pier 39', 'Planters on Spear St', 'String lights by the bocce courts', 'Street musician in Harry Bridges Plaza', 'Fog at Pier 7', 'Dogs in Rudy Park', 'Pelicans at Pier 1', 'Sailboats', 'Fountain in Harry Bridges Plaza', 'Bike rack outside the Exploratorium', 'Street lamps on Howard St', 'Umbrellas by the bocce courts', 'Kites along the Embarcadero', 'Trees on Steuart St'];
  const ideasFile = () => {
    chat.tick++;
    if (chat.busy) {
      // A busy chat: at every reading every count has gone up, the round's numbers have jumped, and what's latest has changed.
      chat.busy++;
      chat.round = { ideas: chat.round.ideas + 41, distinct: Math.min(40, chat.round.distinct + 1), filtered: chat.round.filtered + 97 };
      for (const l of chat.lines) l.count += 1 + (chat.busy % 3);
      const fresh = MANY[chat.busy % MANY.length];
      chat.lines = [{ id: `b${chat.busy % MANY.length}`, summary: fresh, count: (chat.lines.find((l) => l.summary === fresh)?.count ?? 0) + 2 }, ...chat.lines.filter((l) => l.summary !== fresh)].slice(0, 14);
    }
    return json({
      updated: new Date(T0 + chat.tick * 1000).toISOString(),
      ideas: [],
      feed: chat.lines,
      counts: { ideas: 9, suggestions: 240, votes: 0, messages: 900, filtered: 500, skipped: 80, waiting: 3, round: chat.round },
      picked: null,
      built: [],
      round: { next: new Date(T0 + chat.tick * 1000 + 95e3).toISOString(), every: 300, length: 90 },
      voters: NAMES,
      said: TYPED,
    });
  };
  const noVote = () => json({ updated: new Date(T0 + chat.tick * 1000).toISOString(), round: null });
  const feed = (page) =>
    page.evaluate(() => {
      const card = document.querySelector('.so-card.so-feed');
      const list = card.querySelector('.so-rows');
      const box = card.querySelector('.so-lines').getBoundingClientRect();
      const u = Math.min(innerWidth / 100, innerHeight / 56.25);
      const rows = [...list.children].map((li) => {
        const b = li.getBoundingClientRect();
        return {
          line: li.querySelector('.so-line').textContent,
          times: li.querySelector('.so-times').textContent,
          h: +(b.height / u).toFixed(2),
          top: +((b.top - box.top) / u).toFixed(2),
          whole: b.height > u && b.top >= box.top - 1 && b.bottom <= box.bottom + 1,
          out: li.classList.contains('out'),
          seen: +getComputedStyle(li).opacity,
        };
      });
      const marks = stream.overlay.rows.map((r) => r.marked ?? 0);
      return {
        rows,
        up: rows.filter((r) => !r.out),
        marks,
        figures: [...card.querySelectorAll('.so-stats div')].map((d) => [d.querySelector('dd').textContent, d.querySelector('dt').textContent]),
        nodes: list.querySelectorAll('*').length,
        state: JSON.parse(JSON.stringify(stream.overlay.state.chat.feed ?? null)),
      };
    });
  const untilFeed = async (page, test, seconds, every = 100) => {
    const end = Date.now() + seconds * 1000;
    let f = await feed(page);
    while (!test(f) && Date.now() < end) {
      await sleep(every);
      f = await feed(page);
    }
    return f;
  };

  let t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': noVote } });
  let { page } = t;
  await going(page);
  let p = await untilPanel(page, (x) => x.state.live && x.state.feed?.rows.length > 0, 20);
  check(`[ideas] with the chat service running, the panel's cards include "Ideas coming in"`, p.state.live && p.state.feed.rows.length === 5, JSON.stringify(p.state.feed));
  const seen = [];
  p = await untilPanel(page, (x) => (seen.includes(x.card) || seen.push(x.card), x.card === 'feed' && x.seen > 0.95), 30);
  check(`[ideas] it comes round with the others`, p.card === 'feed' && p.on.join() === 'feed' && p.head === 'Ideas coming in', JSON.stringify({ card: p.card, seen }));
  await page.evaluate(() => stream.overlay.pin('feed'));
  let f = await feed(page);
  check(`[ideas] at the top, the round's numbers: ideas this round, distinct, filtered out`, JSON.stringify(f.figures) === JSON.stringify([['37', 'ideas this round'], ['9', 'distinct'], ['112', 'filtered out']]), JSON.stringify(f.figures));
  check(`[ideas] then a line an idea, in the service's words, with how many are behind it once it's more than one ("Seagulls at Pier 7 ×14")`, f.rows.map((r) => `${r.line} ${r.times}`.trim()).join('|') === `Seagulls at Pier 7 ×14|Bench at the Ferry Building ×6|Food cart along the Embarcadero ×3|${discreet('Bench outside 201 Spear St')} ×2|Kite at Pier 3`, JSON.stringify(f.rows.map((r) => `${r.line} ${r.times}`.trim())));
  check(`[ideas] the foot says where they go, and when`, /^The top three go to a vote\. Next in \d:\d\d$/.test(p.foot), p.foot);
  check(`[ideas] it reads at 1080p: nothing smaller than 1.7 hundredths of the frame (${(1.7 * 19.2).toFixed(0)}px of 1080p), all of it inside the panel, every line whole`, p.smallest >= 1.7 && p.inside && f.rows.every((r) => r.whole && r.seen === 1), JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside, rows: f.rows.map((r) => r.h) }));
  check(`[privacy] a line with an address in it is shown without the number, and one about upstairs isn't shown at all`, f.rows.some((r) => r.line === discreet('Bench outside 201 Spear St')) && !/\b201\b|17th|ping pong|office/i.test(p.every) && addresses({ page: p.every, drawn: [], said: '' }).length === 0, JSON.stringify(f.rows.map((r) => r.line)));
  check(`[privacy] no chat username on the screen, and nothing anyone typed: the lines and the counts are all there is`, NAMES.every((n) => !p.every.includes(n)) && TYPED.every((x) => !p.every.includes(x)) && !/viewer|@\w/.test(p.text), p.text.slice(0, 160));
  if (SHOTS) await shot(page, 8, 'ideas-coming-in');

  // A count goes up where it is.
  chat.lines[1].count = 9;
  chat.round = { ideas: 40, distinct: 9, filtered: 118 };
  const asked = Date.now();
  f = await untilFeed(page, (x) => x.rows[1]?.times === '×9', 10, 40);
  check(`[ideas] it's live: more behind an idea and its count changes where it is, within a couple of seconds, no reload`, f.rows[1].line === 'Bench at the Ferry Building' && f.rows[1].times === '×9' && f.rows[0].line === 'Seagulls at Pier 7' && f.rows.length === 5 && Date.now() - asked < 4000, JSON.stringify({ rows: f.rows.map((r) => r.times), ms: Date.now() - asked }));
  f = await untilFeed(page, (x) => x.figures[0][0] === '40', 5, 40);
  check(`[ideas] (the count that went up is marked for a moment, and no other) and so do the numbers at the top`, f.marks.join() === '0,1,0,0,0' && f.figures.map((x) => x[0]).join() === '40,9,118', JSON.stringify({ marks: f.marks, figures: f.figures }));

  // A new idea slides in at the top.
  chat.lines = [{ id: 'c7', summary: 'Sea lions at Pier 39', count: 1 }, ...chat.lines];
  const tops = [];
  f = await untilFeed(page, (x) => (x.rows[0]?.line === 'Sea lions at Pier 39' && tops.push(x.rows[0].top), x.rows[0]?.line === 'Sea lions at Pier 39' && x.rows[0].seen === 1 && Math.abs(x.rows[0].top) < 0.02), 10, 25);
  await sleep(300);
  f = await feed(page);
  check(`[ideas] a new idea slides in at the top (from above, down into its place: ${tops.slice(0, 5).join(', ')}…) and the rest move down with it`, f.rows[0].line === 'Sea lions at Pier 39' && f.rows[0].times === '' && f.rows[1].line === 'Seagulls at Pier 7' && tops.length >= 3 && tops[0] < -0.5 && Math.abs(f.rows[0].top) < 0.02 && tops.every((y, i) => i === 0 || y >= tops[i - 1] - 0.01), JSON.stringify({ tops: tops.slice(0, 8), rows: f.rows.length }));

  // More than it holds: eight lines, the newest on top.
  for (let k = 0; k < 6; k++) chat.lines = [{ id: `d${k}`, summary: MANY[k + 1], count: 1 + k }, ...chat.lines];
  let most = 0;
  f = await untilFeed(page, (x) => ((most = Math.max(most, x.up.length)), x.up[0]?.line === MANY[6] && x.rows.every((r) => !r.out)), 20, 60);
  check(`[ideas] it never lists more than eight: as new lines come in at the top, the oldest go from the bottom`, most === 8 && f.up.length === 8 && f.rows.length === 8 && f.up[0].line === MANY[6] && !f.up.some((r) => r.line === 'Kite at Pier 3') && f.state.rows.length === 8, JSON.stringify({ most, lines: f.up.map((r) => r.line) }));
  check(`[ideas] and they come in one at a time, however many are waiting`, f.up.slice(0, 6).map((r) => r.line).join('|') === [6, 5, 4, 3, 2, 1].map((k) => MANY[k]).join('|'), JSON.stringify(f.up.map((r) => r.line)));
  p = await panel(page);
  check(`[ideas] full, it still reads: nothing under 1.7 hundredths of the frame, and at least six lines whole above the fade`, p.smallest >= 1.7 && f.up.filter((r) => r.whole).length >= 6, JSON.stringify({ smallest: +p.smallest.toFixed(2), whole: f.up.filter((r) => r.whole).length }));
  if (SHOTS) await shot(page, 9, 'ideas-full');

  // A busy chat. How the frames come with the card up and the file still, and with everything in it changing at every reading
  // (which, at this pace, is several readings a second: more than the service ever writes). Turn about, three seconds
  // each, because how long a frame takes depends far more on what the walker is walking past than on the card.
  await page.evaluate(() => {
    const o = stream.overlay;
    const draw = o._chatDraw.bind(o);
    window.__draws = [];
    o._chatDraw = () => {
      const t0 = performance.now();
      draw();
      window.__draws.push(performance.now() - t0);
    };
  });
  const gaps = (seconds) =>
    page.evaluate(
      (ms) =>
        new Promise((done) => {
          const out = [];
          let last = performance.now();
          const end = last + ms;
          const tick = (now) => {
            out.push(now - last);
            last = now;
            if (now < end) requestAnimationFrame(tick);
            else done(out);
          };
          requestAnimationFrame(tick);
        }),
      seconds * 1000,
    );
  const told = (list) => {
    const g = [...list].sort((x, y) => x - y);
    return { n: g.length, median: +g[g.length >> 1].toFixed(1), p95: +g[Math.floor(g.length * 0.95)].toFixed(1), worst: +g.at(-1).toFixed(0), long: g.filter((x) => x > 120).length };
  };
  const pooled = { still: [], busy: [] };
  let readings = 0;
  let drawn = [];
  for (let k = 0; k < 4; k++) {
    chat.busy = 0;
    await sleep(400);
    pooled.still.push(...(await gaps(3)));
    chat.busy = 1;
    await sleep(400);
    await page.evaluate(() => (window.__draws.length = 0));
    const before = chat.tick;
    pooled.busy.push(...(await gaps(3)));
    readings += chat.tick - before;
    drawn.push(...(await page.evaluate(() => window.__draws)));
  }
  const still = told(pooled.still);
  const busy = told(pooled.busy);
  drawn = drawn.sort((x, y) => x - y);
  const drawing = { n: drawn.length, median: +drawn[drawn.length >> 1].toFixed(2), worst: +drawn.at(-1).toFixed(2) };
  f = await feed(page);
  const stats = f.figures.map((x) => +x[0].replace(/,/g, ''));
  console.log(`     [ideas] frames with the card up: ${still.median} ms between them (95th ${still.p95}, worst ${still.worst}) with the file still; ${busy.median} ms (95th ${busy.p95}, worst ${busy.worst}) with all of it changing at each of ${readings} readings in twelve seconds. Drawing the cards took ${drawing.median} ms a reading (${drawing.worst} at worst)`);
  check(`[ideas] a busy chat doesn't slow the page: the frames come as they did (within a quarter, and no more long ones)`, busy.median <= still.median * 1.25 + 3 && busy.p95 <= still.p95 * 1.5 + 8 && busy.long <= still.long + 1 && readings >= 12, JSON.stringify({ still, busy, readings }));
  check(`[ideas] putting a reading on the screen takes a fraction of a frame`, drawing.n >= 12 && drawing.median < 4 && drawing.worst < 12, JSON.stringify(drawing));
  check(`[ideas] nor does the card grow: eight lines, the same few elements, the numbers keeping up`, f.up.length === 8 && f.rows.length <= 10 && f.nodes === f.rows.length * 3 && stats[0] > 400 && stats[2] > 1000 && /,/.test(f.figures[2][0]), JSON.stringify({ rows: f.rows.length, nodes: f.nodes, figures: f.figures }));
  p = await panel(page);
  check(`[privacy] and still nothing on it but the service's lines and counts`, NAMES.every((n) => !p.every.includes(n)) && TYPED.every((x) => !p.every.includes(x)) && addresses({ page: p.every, drawn: [], said: '' }).length === 0 && !/17th|ping pong/i.test(p.every));
  await t.ctx.close();

  // A phone held sideways, and a line that isn't the service's.
  chat.busy = 0;
  chat.round = { ideas: 1234, distinct: 41, filtered: 20567 };
  chat.lines = [
    { id: 'e1', summary: 'Seagulls at Pier 7', count: 1402 },
    { id: 'e2', summary: 'Bench outside 1 Market St', count: 3 },
    { id: 'e3', summary: 'Call 4155550123 for a good time', count: 9 },
    { id: 'e4', summary: '<b>Benches</b> at the Ferry Building', count: 2 },
    { id: 'e5', summary: '', count: 5 },
    { id: 'e1', summary: 'Seagulls at Pier 7', count: 99 },
    { summary: 'No id', count: 4 },
    { id: 'e6', summary: 'Planters and string lights along the Embarcadero', count: 0 },
  ];
  t = await open('stream=1&pace=brisk', { w: 844, h: 390, routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': noVote } });
  await going(t.page);
  await untilPanel(t.page, (x) => x.state.live && x.state.feed?.rows.length > 0, 20);
  await t.page.evaluate(() => stream.overlay.pin('feed'));
  p = await untilPanel(t.page, (x) => x.card === 'feed' && x.seen > 0.95, 10);
  f = await feed(t.page);
  check(`[ideas] at a phone's width it's the same picture, smaller: all inside the panel, and big numbers have their commas`, p.card === 'feed' && p.smallest >= 1.7 && p.inside && f.figures.map((x) => x[0]).join(' ') === '1,234 41 20,567' && f.rows[0].times === '×1,402', JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside, figures: f.figures }));
  check(`[privacy] whatever the file says, a line is plain words: no address, no long number, no markup read as markup, nothing empty, nothing twice`, f.rows.map((r) => r.line).join('|') === `Seagulls at Pier 7|${discreet('Bench outside 1 Market St')}|<b>Benches</b> at the Ferry Building|Planters and string lights along the Embarcadero` && !/\d{3}/.test(f.rows.map((r) => r.line).join(' ')) && (await t.page.evaluate(() => document.querySelectorAll('.so-rows b:not(.so-times)').length)) === 0 && f.rows[3].times === '', JSON.stringify(f.rows.map((r) => [r.line, r.times])));
  await t.ctx.close();
}

// ------------------------------------------------------------------ host mode

if (!skip.includes('host')) {
  let t = await open('stream=1&pace=brisk&from=harry-bridges', { w: 1280, h: 720 });
  let { page } = t;
  await going(page);
  let s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  const before = s;
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on, 10, 50);
  check(`[host] H gives the walker to the host: the tour stops where it is, and a tag says so (no name)`, s.host.on && s.state === 'host' && s.tag.seen && s.tag.text === 'Host driving' && s.o.host === true && s.world === 'lobby' && !/hints-off/.test(s.body) && s.keys === 0, JSON.stringify({ host: s.host, state: s.state, tag: s.tag, body: s.body }));
  await sleep(1200);
  let a = await look(page);
  await sleep(700);
  let b = await look(page);
  check(`[host] left alone, the walker stands still: the tour isn't walking it`, dist(a.at, b.at) < 0.2 && b.stick.x === 0 && b.stick.y === 0 && b.state === 'host', `moved ${dist(a.at, b.at).toFixed(2)} m`);
  await page.keyboard.down('KeyW');
  await sleep(1600);
  let c = await look(page);
  await page.keyboard.up('KeyW');
  check(`[host] W walks it`, dist(b.at, c.at) > 2 && c.stick.y === 1 && c.hostKeys === 1, `moved ${dist(b.at, c.at).toFixed(2)} m`);
  await sleep(500);
  a = await look(page);
  await page.keyboard.down('ArrowLeft');
  await sleep(700);
  b = await look(page);
  await page.keyboard.up('ArrowLeft');
  check(`[host] the arrows turn the camera`, Math.abs(b.cam - a.cam) > 0.5 && b.hostKeys === 1, `turned ${(b.cam - a.cam).toFixed(2)} rad`);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyS');
  await sleep(1200);
  c = await look(page);
  await page.keyboard.up('KeyS');
  await page.keyboard.up('ShiftLeft');
  check(`[host] S the other way, and Shift runs`, c.stick.y === -1 && c.stick.run === 2 && dist(b.at, c.at) > 2, JSON.stringify({ stick: c.stick, moved: +dist(b.at, c.at).toFixed(2) }));
  // A gamepad: its left stick walks, its right stick looks.
  await sleep(400);
  a = await look(page);
  await page.evaluate(() => {
    window.__pad = { connected: true, axes: [1, 0, 0.9, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [window.__pad];
  });
  await sleep(1200);
  b = await look(page);
  await page.evaluate(() => (window.__pad.axes = [0, 0, 0, 0]));
  check(`[host] a gamepad does the same: left stick to walk, right stick to look`, dist(a.at, b.at) > 1.5 && b.stick.x > 0.9 && Math.abs(b.cam - a.cam) > 0.5, JSON.stringify({ moved: +dist(a.at, b.at).toFixed(2), turned: +(b.cam - a.cam).toFixed(2), stick: b.stick }));
  // Only walking and looking: nothing can be pressed.
  await page.keyboard.press('KeyF');
  await page.keyboard.press('KeyE');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.mouse.click(400, 360);
  await sleep(500);
  s = await look(page);
  check(`[host] and nothing else: F, Enter, a click do nothing, so there's no way into a game or upstairs`, s.keys === 0 && !s.playing && s.world === 'lobby' && s.rides === 0 && !s.lock && s.host.on && !/hints-off/.test(s.body), JSON.stringify({ keys: s.keys, playing: s.playing, world: s.world, lock: s.lock }));
  if (SHOTS) await shot(page, 9, 'host');
  // Handing back: the tour carries on from the stop nearest where the walker was left.
  const far = TOUR.filter((x) => Array.isArray(x.at)).map((x) => [x.id, dist(x.at, s.at)]);
  const least = Math.min(...far.map(([, d]) => d));
  const nearby = far.filter(([, d]) => d <= least + 12).map(([id]) => id);
  const stops = s.stats.stops;
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] H again hands it back: the tour carries on from the nearest stop`, !s.host.on && !s.host.wanted && nearby.includes(s.host.resumed) && s.stop === s.host.resumed && !s.tag.seen && s.o.host === false && ['routing', 'walking', 'lingering', 'cut', 'showing'].includes(s.state), JSON.stringify({ resumed: s.host.resumed, nearby, least: +least.toFixed(1), state: s.state, was: before.stop }));
  s = await until(page, (x) => x.stats.stops > stops + 1, 90);
  check(`[host] and walks on round from there`, s.stats.stops > stops + 1 && order(s.stop) > order(s.host.resumed) && s.hostKeys === 0, JSON.stringify({ stops: s.stats.stops, stop: s.stop, resumed: s.host.resumed, log: s.stats.log }));
  // Left alone in host mode, the tour takes it back by itself.
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on, 10, 50);
  await page.evaluate(() => (stream.host.idle = 1.5));
  const at = Date.now();
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] nobody at the controls for a while (five minutes; a moment here): the tour has it back`, !s.host.on && s.host.times === 2 && Date.now() - at < 6000 && Date.now() - at > 1000, `${Date.now() - at} ms`);
  // Esc hands back too.
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on, 10, 50);
  await page.keyboard.press('Escape');
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] Esc hands back too`, !s.host.on && s.host.times === 3);
  // A gamepad's Start is H.
  await page.evaluate(() => (window.__pad.buttons[9] = { pressed: true, value: 1 }));
  s = await until(page, (x) => x.host.on, 10, 50);
  await page.evaluate(() => (window.__pad.buttons[9] = { pressed: false, value: 0 }));
  await sleep(300);
  const held = (await look(page)).host.on;
  await page.evaluate(() => (window.__pad.buttons[9] = { pressed: true, value: 1 }));
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] and Start on a gamepad is H`, held && !s.host.on && s.host.times === 4);
  s = await until(page, (x) => x.stats.stops > stops + 2, 60);
  check(`[host] through all of it the walk never left the street, and nothing went wrong`, s.worlds.join() === 'lobby' && s.rides === 0 && s.world === 'lobby' && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ worlds: s.worlds, errors: [...fine(t.errors), ...s.stats.errors].slice(0, 4) }));
  await t.ctx.close();

  // &host=1: it begins in host mode.
  t = await open('stream=1&pace=brisk&host=1', { w: 1280, h: 720 });
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.host.on, 20, 50);
  check(`[host] &host=1 begins with the host walking, in the lobby`, s.host.on && s.state === 'host' && s.stop === 'lobby' && s.where?.zone === 'lobby' && s.tag.seen && s.world === 'lobby', JSON.stringify({ host: s.host, state: s.state, stop: s.stop, zone: s.where?.zone }));
  // (During the whole-screen "Recently changed", H brings the walk straight back.)
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  s = await until(page, (x) => !!x.o.show, 90, 50);
  const showing = !!s.o.show;
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on && !x.o.show, 10, 50);
  check(`[host] H while "Recently changed" has the whole screen: the walk is back at once, and it's the host's`, showing && s.host.on && !s.o.show && !s.show.box, JSON.stringify({ showing, host: s.host.on, show: s.o.show }));
  check(`[host] nothing went wrong`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 4)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ its files missing, broken, or odd

if (!skip.includes('broken')) {
  let t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': gone, '**/stream/approved.json': { status: 200, contentType: 'text/html', body: '<!doctype html><p>hello' } } });
  await going(t.page);
  await sleep(4000);
  let s = await until(t.page, (x) => x.stats.stops >= 2, 60);
  check(`[broken] no feed: no panel, the walk has the whole screen, and it goes on`, !s.side.box && !s.show.box && s.o.builds === 0 && !s.o.side && !/\bstream-side\b/.test(s.body) && near(s.canvas.w, 1280, 1) && s.stats.stops >= 2 && s.stats.shows === 0 && !s.next.shown, JSON.stringify({ side: s.side.box, canvas: s.canvas, stops: s.stats.stops }));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // A feed whose first picture is missing, with an entry that says nothing, one without its views marked or its
  // earlier date, and rubbish; and an idea approved.
  const real = feed.entries[0];
  const odd = { entries: [{ ...real, id: 'nopic', image: 'img/not-there-change.jpg' }, { id: 'notext', time: real.time, image: real.image }, { ...real, id: 'whole', before: null, after: null, previous: undefined }, null, 7] };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json(odd), '**/stream/img/not-there-change.jpg': gone, '**/stream/approved.json': json([{ id: 'SF-99', title: 'Sea lions on the floats at Pier 39' }, { id: 'SF-98' }]) } });
  await going(t.page);
  s = await until(t.page, (x) => x.side.in && x.o.builds === 1 && x.side.prints.length === 1, 40);
  const whole = s.side.prints[0];
  check(
    `[broken] a build whose picture is missing is passed over; one without its views marked is shown whole, a date line for each half`,
    s.o.builds === 1 && s.o.build?.id === 'whole' && s.side.what === real.text && whole?.kind === 'whole' && !!whole.mat && whole.mat.w > 300 && s.side.dates.length === 2 && s.side.dates[0].tag === 'before' && s.side.dates[0].when === '' && s.side.dates[1].tag === 'after' && DATE.test(s.side.dates[1].when),
    JSON.stringify({ builds: s.o.builds, id: s.o.build?.id, prints: s.side.prints, dates: s.side.dates.map((d) => `${d.tag} ${d.when}`) }),
  );
  check(`[broken] an approved idea shows as "Up next" at the foot of the panel (text only), and it all still fits`, s.next.shown && s.next.text === 'Up next: Sea lions on the floats at Pier 39' && s.side.box.h <= 720, JSON.stringify(s.next));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // A feed written by somebody else: builds of the office in it (said to be, or just by their words), an address in
  // what was done, something with the building's number on it, and an idea with an address.
  const lines = { office: 'Match the walnut table setting to the walkthrough', words: 'Fit the 17th-floor ping pong room lights', lift: 'Match the brushed steel inside the elevator', number: 'Model the raised canopy address and glass lip', street: 'Polish the brass pulls at 201 Spear', other: 'Reflect the skyline in the glass of 211 Main' };
  const mixed = { entries: [{ ...real, id: 'aaaaaa1', text: lines.office, place: 'office' }, { ...real, id: 'aaaaaa2', text: lines.words }, { ...real, id: 'aaaaaa3', text: lines.lift, place: 'lobby' }, { ...real, id: 'aaaaaa4', text: lines.number }, { ...real, id: 'bbbbbb1', text: lines.street, place: 'lobby' }, { ...real, id: 'bbbbbb2', text: lines.other }] };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json(mixed), '**/stream/approved.json': json([{ id: 'SF-97', title: 'A sandwich board outside 201 Spear St' }]) } });
  await going(t.page);
  const texts = new Set();
  const end = Date.now() + 45000;
  let showed = 0;
  while (Date.now() < end && !(texts.size >= 2 && showed >= 2)) {
    s = await look(t.page);
    for (const what of [s.side.what, s.show.what]) if (what) texts.add(what);
    if (s.o.show) showed = Math.max(showed, s.o.show.n);
    await sleep(120);
  }
  const mixedWords = await words(t.page);
  check(
    `[broken] a feed with office builds in it: they're never shown (by where they are, or by their words), beside the walk or over it`,
    s.o.builds === 2 && texts.size === 2 && showed >= 2 && ![...texts].some((x) => upstairs(x) || numbered(x) || [lines.office, lines.words, lines.lift, lines.number].includes(x)),
    JSON.stringify({ builds: s.o.builds, showed, texts: [...texts] }),
  );
  check(
    `[broken] and what was done is shown without the address that was in it; "Up next" too`,
    texts.has('Polish the brass pulls at the lobby') && texts.has('Reflect the skyline in the glass of Main St') && s.next.text === 'Up next: A sandwich board outside the lobby' && addresses(mixedWords).length === 0 && s.stats.errors.length === 0,
    JSON.stringify({ texts: [...texts], next: s.next.text, addresses: addresses(mixedWords).slice(0, 4) }),
  );
  await t.ctx.close();

  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]) } });
  await going(t.page);
  await sleep(2500);
  s = await look(t.page);
  check(`[broken] an empty feed: no panel, nothing over the walk`, !s.side.box && !s.show.box && !s.next.shown && near(s.canvas.w, 1280, 1) && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ side: s.side.box, canvas: s.canvas }));
  check(`[broken] the strip then runs the whole width of the walk, and the map is still in its corner`, s.banner.seen && near(s.banner.box.w, 1280, 2) && s.banner.text === STREAM_BANNER_TEXT && s.map.seen && s.map.box.x < 1280 * 0.04 && s.map.box.y + s.map.box.h > 720 * 0.95, JSON.stringify({ banner: s.banner.box, map: s.map.box }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ without ?stream=1

if (!skip.includes('normal')) {
  const t = await open('', { w: 1280, h: 800 });
  const { page } = t;
  await enter(page, { start: 'street' });
  await sleep(500);
  const n = await page.evaluate(() => ({
    menu: window.__seen.menu,
    stream: typeof window.stream,
    game: typeof game.stream,
    body: document.body.className,
    tv: typeof game.tv?.update,
    narrator: !!game.narrator,
    auto: game.bocce.auto,
    over: !!document.querySelector('.stream-over, .stream-shield'),
    help: getComputedStyle(document.querySelector('.hud .explore-help') ?? document.body).display,
    start: localStorage.getItem('start'),
    kept: localStorage.getItem('stream-walk'),
    wide: game.renderer.domElement.getBoundingClientRect().width,
    lens: game.camera.fov,
    hush: typeof window.__hush,
    signs: [...window.__drawn].filter((t) => /\b201\b/.test(t)),
    map: !!document.querySelector('.so-map, .so-banner'),
  }));
  check(`[normal] without ?stream=1: the start screen, your choice remembered, and no stream`, n.menu > 0 && n.stream === 'undefined' && n.game === 'undefined' && !/\bstream\b/.test(n.body) && !n.over && n.start === 'street' && n.kept === null, JSON.stringify(n));
  check(`[normal] the game has the whole window and its own lens; the TV and the narrator are there, and bocce is yours to throw`, n.wide === 1280 && n.lens === 50 && n.tv === 'function' && n.narrator && n.auto === false, JSON.stringify(n));
  check(`[normal] none of the stream's code or files is fetched`, !t.asked.some((u) => /\/stream\/|\/Stream[-.]|stream\.css|Overlay|Tour[-.]|Nav[-.]|Minimap|Discreet/.test(u.slice(ORIGIN.length))), JSON.stringify(t.asked.filter((u) => /stream/i.test(u.slice(ORIGIN.length))).slice(0, 4)));
  check(`[normal] and the street's signs are as they were: the stream's rule about door numbers is the stream's alone`, n.hush === 'undefined' && n.signs.includes('201 SPEAR') && !n.map, JSON.stringify({ hush: n.hush, signs: n.signs }));
  // And the keys are yours.
  const at = await page.evaluate(() => [game.players[game.localSide].walk.pos.x, game.players[game.localSide].walk.pos.z]);
  await page.keyboard.down('KeyW');
  await sleep(900);
  const held = await page.evaluate(() => game.explore.keys.has('KeyW'));
  await page.keyboard.up('KeyW');
  const now = await page.evaluate(() => [game.players[game.localSide].walk.pos.x, game.players[game.localSide].walk.pos.z]);
  check(`[normal] and W walks you`, held && dist(at, now) > 0.5, `moved ${dist(at, now).toFixed(2)} m`);
  check(`[normal] nothing went wrong`, fine(t.errors).length === 0, JSON.stringify(fine(t.errors).slice(0, 5)));
  await t.ctx.close();
}

await browser.close();
done();
