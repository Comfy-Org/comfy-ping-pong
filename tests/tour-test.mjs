// Where the stream walks (src/stream/Tour.js): the places, which are next to which, and the explorer that
// chooses where to go. No browser, nothing of the game: this is the choosing alone, run a few thousand times.
// (That the walker really gets from place to place is tests/stream-test.mjs: [tour], [explore], [loop].)
//
//   node tests/tour-test.mjs
//
// [places] the places and the links between them: inside the border, on the street, plainly named.
// [explore] it isn't one fixed way round any more: no two walks alike, the same seed the same walk.
// [recent] somewhere it's been isn't gone to again for a while. [iconic] the places the stream is for are
// never long without a visit. [heat] it leans toward what's just been built. [route] it goes by the street,
// by more than one way. [memory] a page that's loaded again carries on as it was. [privacy] nothing in it
// is upstairs or says which building.
import { TOUR, LINKS, ICONIC, BORDER, COOL, MUST, Explorer, heat, placeOf, seeded } from '../src/stream/Tour.js';
import { addressed, upstairs } from '../src/stream/Discreet.js';

let passed = 0;
let failed = 0;
const check = (name, ok, detail = '') => {
  ok ? passed++ : failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
  return !!ok;
};
const J = (x) => JSON.stringify(x);
const byId = new Map(TOUR.map((p) => [p.id, p]));
const nameOf = (id) => byId.get(id).name ?? id;
const linked = (a, b) => LINKS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** A walk of `picks` choices: every stretch of it, and where it chose to go. */
function walk(seed, picks, { hot = null, at = 'lobby', memory = null } = {}) {
  const ex = new Explorer({ seed, at, memory });
  if (hot) ex.heat = hot;
  const hops = [];
  const dests = [];
  while (ex.picks < picks || ex.path.length) {
    const h = ex.step();
    hops.push(h);
    if (h.arrive) dests.push(h.id);
  }
  return { ex, hops, dests };
}

// ------------------------------------------------------------------ the places
{
  const ids = TOUR.map((p) => p.id);
  check(`[places] every place has an id of its own, and somewhere to aim for`, new Set(ids).size === ids.length && TOUR.every((p) => (Array.isArray(p.at) && p.at.length === 2 && p.at.every(Number.isFinite)) || p.at === 'bocce'), `${ids.length} places`);
  const out = TOUR.filter((p) => Array.isArray(p.at) && !(p.at[0] >= BORDER.minX && p.at[0] <= BORDER.maxX && p.at[1] >= BORDER.minZ && p.at[1] <= BORDER.maxZ)).map((p) => p.id);
  check(`[places] all of them inside the fixed border: the Embarcadero from the Ferry Building to Pier 39, and Spear, Howard and Steuart`, out.length === 0 && ['spear-howard', 'howard', 'steuart', 'ferry-bayside', 'pier-39-walk', 'embarcadero'].every((id) => byId.has(id)), J(out));
  check(`[places] it begins in the lobby and keeps to the street: no elevator, no office, bocce on the way`, ids[0] === 'lobby' && TOUR.every((p) => !p.act || p.act === 'bocce') && TOUR.some((p) => p.act === 'bocce') && !ids.some((id) => /lift|elevator|office|table|reception|lounge|kitchen|roof|floor|upstairs/.test(id)), ids.join(' '));
  const names = TOUR.map((p) => p.name).filter(Boolean);
  const odd = names.filter((n) => addressed(n) || upstairs(n) || (/\d/.test(n) && !/^Pier \d+$/.test(n)));
  check(`[privacy] the names are plain ones (Lobby, Spear St, Ferry Building, Pier 39): never a building's number, nothing of upstairs`, names.length >= 28 && odd.length === 0 && ['Lobby', 'Spear St', 'Howard St', 'Steuart St', 'Bocce courts', 'Ferry Building', 'Pier 7', 'Pier 39', 'Embarcadero', 'Harry Bridges Plaza'].every((n) => names.includes(n)), J(odd));
  const icons = new Set(TOUR.map((p) => p.icon).filter(Boolean));
  check(`[places] the places the stream is for are all there: ${ICONIC.join(', ')}`, ICONIC.every((n) => icons.has(n)) && icons.size === ICONIC.length && TOUR.filter((p) => p.icon).every((p) => p.icon === p.name && p.w > 0), J([...icons]));
  const dangling = LINKS.filter(([a, b]) => !byId.has(a) || !byId.has(b) || a === b);
  // (Every place can be reached from the lobby by the links.)
  const reached = new Set(['lobby']);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [a, b] of LINKS) for (const [x, y] of [[a, b], [b, a]]) if (reached.has(x) && !reached.has(y)) grew = !!reached.add(y);
  }
  const longest = Math.max(...LINKS.map(([a, b]) => Explorer.between(a, b)));
  check(`[places] the links join every place to the rest, and none is a long way: next door is next door`, dangling.length === 0 && reached.size === TOUR.length && longest < 320, J({ dangling, reached: reached.size, longest: Math.round(longest) }));
  check(`[places] a place only ever on the way (the door onto Spear) is never somewhere the walk sets out for`, TOUR.filter((p) => !(p.w > 0)).map((p) => p.id).join() === 'spear-out' && !walk(4, 200).dests.includes('spear-out'), '');
  check(`[places] a walk that was remembered at one of the old way round's stops is picked up at the place it was`, placeOf('back-howard') === 'howard' && placeOf('back-pier-7') === 'embarcadero' && placeOf('spear-door') === 'spear-out' && placeOf('pier-39') === 'pier-39' && placeOf('office') === '' && placeOf(null) === '' && new Explorer({ at: 'back-ferry' }).at === 'ferry-bayside' && new Explorer({ at: 'nowhere' }).at === 'lobby', '');
}

// ------------------------------------------------------------------ not a fixed way round
{
  const a = walk(7, 25);
  const b = walk(7, 25);
  check(`[explore] with a seed it's the same walk every time (for the checks)`, a.dests.join() === b.dests.join() && a.hops.map((h) => h.id).join() === b.hops.map((h) => h.id).join() && a.dests.length === 25, a.dests.slice(0, 8).join(' > '));
  const routes = new Set();
  for (let s = 0; s < 200; s++) routes.add(walk(s, 8).dests.join());
  check(`[explore] and no two seeds the same: 200 walks of eight choices, 200 different ones`, routes.size === 200, `${routes.size} different`);
  const c = walk(null, 12).dests.join();
  const d = walk(null, 12).dests.join();
  check(`[explore] with no seed it's different every time: it isn't a fixed loop`, c !== d && new Explorer().seed === null && new Explorer({ seed: 3 }).seed === '3', `${c.split(',').slice(0, 4).join(' > ')} … / ${d.split(',').slice(0, 4).join(' > ')} …`);
  // (The old way round was forty stops in one order. Here, how often is the place after a given one the same?)
  const after = new Map();
  for (let s = 0; s < 60; s++) {
    const { dests } = walk(s, 60);
    for (let i = 1; i < dests.length; i++) (after.get(dests[i - 1]) ?? after.set(dests[i - 1], new Map()).get(dests[i - 1])).set(dests[i], 1);
  }
  const fewest = Math.min(...[...after.values()].map((m) => m.size));
  check(`[explore] from anywhere it might go to many places next (not always the same one)`, after.size >= 30 && fewest >= 8, `${after.size} places, from each to at least ${fewest} others`);
  const every = walk(11, 600);
  const been = new Set(every.dests);
  check(`[explore] and in time it goes everywhere there is to go`, TOUR.filter((p) => p.w > 0).every((p) => been.has(p.id)), `${been.size} of ${TOUR.filter((p) => p.w > 0).length} in 600 choices`);
  check(`[explore] the first stretch is where it begins, and it stops there (the lobby, or wherever it was told)`, new Explorer({ seed: 1 }).hop.id === 'lobby' && new Explorer({ seed: 1 }).hop.arrive && new Explorer({ at: 'bocce' }).hop.id === 'bocce' && new Explorer({ at: 'bocce' }).hop.arrive, '');
}

// ------------------------------------------------------------------ not where it's just been
{
  let soonest = Infinity;
  let same = 0;
  let total = 0;
  for (let s = 0; s < 120; s++) {
    const names = walk(s, 120).dests.map(nameOf);
    total += names.length;
    for (let i = 0; i < names.length; i++) {
      for (let k = 1; k <= 40 && i - k >= 0; k++) {
        if (names[i] !== names[i - k]) continue;
        soonest = Math.min(soonest, k);
        if (k <= COOL) same++;
        break;
      }
    }
  }
  check(`[recent] somewhere it's been isn't gone to again until ${COOL} other places have been: in ${total} choices, never sooner`, same === 0 && soonest > COOL, `soonest again: ${soonest} choices later`);
  // (Going by its name: the Ferry Building's hall and its bayside are one place.)
  const ex = new Explorer({ seed: 5, at: 'ferry-hall' });
  const offered = ex.weights().map(([p]) => p.id);
  check(`[recent] a place by another door is the same place: at the Ferry Building's hall, its portico and its bayside aren't next`, !offered.some((id) => /^ferry-/.test(id)) && offered.includes('pier-1') && offered.includes('harry-bridges'), offered.join(' '));
  // Just after a place has cooled off it's worth less than it will be.
  const e2 = new Explorer({ seed: 9 });
  e2.picks = 20;
  e2.seen = { 'Pier 9': 20 - COOL, 'Pier 23': 2 };
  const w = new Map(e2.weights().map(([p, x]) => [p.id, x / p.w]));
  e2.seen = {};
  const fresh = new Map(e2.weights().map(([p, x]) => [p.id, x / p.w]));
  check(`[recent] and for a while after that it's worth less than somewhere it hasn't been lately`, w.get('pier-9') < 0.3 * fresh.get('pier-9') && w.get('pier-23') > 0.7 * fresh.get('pier-23') / 1.25 && w.get('pier-23') < fresh.get('pier-23'), J({ justCooled: +(w.get('pier-9') / fresh.get('pier-9')).toFixed(2), longAgo: +(w.get('pier-23') / fresh.get('pier-23')).toFixed(2) }));
  // Somewhere just walked past has been seen.
  const e3 = new Explorer({ seed: 9, at: 'pier-1' });
  const plain = new Map(e3.weights().map(([p, x]) => [p.id, x]));
  e3.passed = { 'pier-3': 0 };
  check(`[recent] somewhere it's just walked past is worth less too: it's been seen`, new Map(e3.weights().map(([p, x]) => [p.id, x])).get('pier-3') < 0.5 * plain.get('pier-3'), '');
}

// ------------------------------------------------------------------ the places the stream is for
{
  const worst = Object.fromEntries(ICONIC.map((n) => [n, 0]));
  const first = Object.fromEntries(ICONIC.map((n) => [n, 0]));
  const share = Object.fromEntries(ICONIC.map((n) => [n, 0]));
  let total = 0;
  for (let s = 0; s < 200; s++) {
    const { dests } = walk(s, 120);
    const last = Object.fromEntries(ICONIC.map((n) => [n, 0]));
    const seen = new Set();
    dests.forEach((id, i) => {
      const icon = byId.get(id).icon;
      total++;
      if (!icon) return;
      share[icon]++;
      worst[icon] = Math.max(worst[icon], i + 1 - last[icon]);
      if (!seen.has(icon)) first[icon] = Math.max(first[icon], i + 1);
      seen.add(icon);
      last[icon] = i + 1;
    });
    for (const n of ICONIC) worst[n] = Math.max(worst[n], dests.length - last[n]);
  }
  const limit = MUST + ICONIC.length;
  check(`[iconic] each of ${ICONIC.join(', ')} is gone to within ${limit} choices of the last time, always (200 walks of 120)`, Object.values(worst).every((g) => g <= limit) && Object.values(first).every((g) => g <= limit), J(worst));
  const pct = Object.fromEntries(Object.entries(share).map(([k, v]) => [k, +((100 * v) / total).toFixed(1)]));
  check(`[iconic] and they're where it goes most: between them, over a third of everywhere it chooses`, Object.values(share).reduce((a, b) => a + b, 0) / total > 0.34 && Object.values(pct).every((v) => v > 4), J(pct));
  // Left to chance alone they'd sometimes be missed for hours: one that's overdue is simply next.
  const ex = new Explorer({ seed: 2, at: 'pier-23' });
  ex.picks = 40;
  ex.seen = Object.fromEntries(ICONIC.map((n) => [n, 38]));
  ex.seen['Bocce courts'] = 40 - MUST;
  ex.step();
  check(`[iconic] one that's gone ${MUST} choices without is where the walk goes next, however far it is`, ex.dest === 'bocce', ex.dest);
}

// ------------------------------------------------------------------ what's just been built
{
  const now = Date.parse('2026-12-18T05:00:00Z');
  const lines = [
    { text: 'Match the Pier 9 Embarcadero entrance and curb lamp to the street elevation', time: '2026-12-18T04:05:37Z' },
    { text: 'Weather the Pier 7 deck and detail the Pier 9 freight elevation', time: '2026-12-18T03:51:01Z' },
    { text: 'Match Ferry Building west stonework and glazing to the plaza views', time: '2026-12-18T03:12:44Z' },
    { text: 'Set recessed mortar and mottled aggregate into the bocce terrace', time: '2026-12-16T15:53:04Z' },
  ];
  const hot = heat(lines, now);
  check(`[heat] a build is put to the places it names: Pier 9 and the Embarcadero, Pier 7, the Ferry Building and the plaza it's seen from`, ['pier-9', 'embarcadero', 'pier-7', 'pier-7-end', 'ferry-portico', 'ferry-hall', 'ferry-bayside', 'harry-bridges', 'bocce'].every((id) => hot.has(id)) && !hot.has('pier-39') && !hot.has('pier-1') && !hot.has('lobby') && !hot.has('pier-17'), J([...hot].map(([k, v]) => `${k} ${v.toFixed(2)}`)));
  check(`[heat] the newer the build the hotter: an hour old nearly all of it, a day and a half old a little`, hot.get('pier-9') > 0.9 && hot.get('ferry-hall') > 0.85 && hot.get('bocce') < 0.25 && hot.get('bocce') > 0.02 && hot.get('pier-9') > hot.get('pier-7'), J({ pier9: +hot.get('pier-9').toFixed(2), bocce: +hot.get('bocce').toFixed(2) }));
  check(`[heat] "Pier 7" isn't Pier 70 or Pier 17; "Piers 19 and 23" is both; a line with no time is being built now`, !heat([{ text: 'Paint Pier 70 and Pier 17', time: now }], now).has('pier-7') && heat([{ text: 'Paint Pier 70 and Pier 17', time: now }], now).has('pier-17') && heat([{ text: 'Check Piers 19 and 23' }], now).get('pier-23') === 1 && heat([{ text: 'Pier 7 & Pier 9 promenade' }], now).get('pier-9') === 1 && heat([{ text: 'Pier 7 & Pier 9 promenade' }], now).get('embarcadero') === 1, '');
  check(`[heat] nothing built, or nothing it can read: no heat, and no harm`, heat([], now).size === 0 && heat(null, now).size === 0 && heat([{ text: 5 }, null, { text: 'Pier 9', time: 'never' }, { text: 'Pier 9', time: '2026-11-01T00:00:00Z' }], now).size === 0, '');
  // Where it goes, with those builds and without.
  const count = (h) => {
    const n = {};
    let total = 0;
    for (let s = 0; s < 150; s++) for (const id of walk(s, 80, { hot: h }).dests) (n[id] = (n[id] ?? 0) + 1), total++;
    return (ids) => ids.reduce((a, id) => a + (n[id] ?? 0), 0) / total;
  };
  const cold = count(null);
  const warm = count(heat(lines.slice(0, 2), now));
  const built = ['pier-9', 'pier-7', 'pier-7-end', 'embarcadero'];
  const far = ['pier-39', 'pier-39-walk', 'alcatraz-landing', 'cruise-terminal'];
  check(`[heat] it leans toward what's just been built: Pier 7, Pier 9 and the Embarcadero by them are gone to half as often again`, warm(built) > 1.3 * cold(built) && warm(['pier-9']) > 1.6 * cold(['pier-9']), J({ without: +(100 * cold(built)).toFixed(1), with: +(100 * warm(built)).toFixed(1), pier9: [+(100 * cold(['pier-9'])).toFixed(1), +(100 * warm(['pier-9'])).toFixed(1)] }));
  check(`[heat] and still goes everywhere else: the far end of the water isn't given up for it`, warm(far) > 0.6 * cold(far) && warm(['pier-39', 'pier-39-walk']) > 0.04, J({ without: +(100 * cold(far)).toFixed(1), with: +(100 * warm(far)).toFixed(1) }));
}

// ------------------------------------------------------------------ by the street
{
  let off = 0;
  let stretches = 0;
  let longest = 0;
  const ways = new Map();
  for (let s = 0; s < 80; s++) {
    const { hops } = walk(s, 60);
    let leg = [];
    for (const h of hops) {
      if (h.from) {
        stretches++;
        if (!linked(h.from, h.id)) off++;
        longest = Math.max(longest, Explorer.between(h.from, h.id));
      }
      leg.push(h.id);
      if (h.arrive) {
        if (leg.length > 1 || h.from) {
          const key = `${hops[hops.indexOf(h) - leg.length]?.id ?? 'lobby'}>${h.id}`;
          (ways.get(key) ?? ways.set(key, new Set()).get(key)).add(leg.join());
        }
        leg = [];
      }
    }
  }
  check(`[route] every stretch is from a place to one next to it: it goes by the street, never across the bay`, off === 0 && stretches > 10000 && longest < 320, `${stretches} stretches, the longest ${Math.round(longest)} m`);
  const two = [...ways.values()].filter((w) => w.size > 1).length;
  const hall = new Set();
  for (let s = 0; s < 60; s++) {
    const ex = new Explorer({ seed: s, at: 'harry-bridges' });
    ex.head('pier-1');
    hall.add(ex.path.join('>'));
  }
  check(`[route] where there are two ways it takes one this time and the other another: from the plaza to Pier 1, through the Ferry Building's hall or round by its bayside`, hall.size >= 2 && [...hall].some((p) => p.includes('ferry-hall')) && [...hall].some((p) => !p.includes('ferry-hall')) && two >= 10, J([...hall]));
  // Passing a place isn't stopping at it: the game of bocce is for when the courts are where it's going.
  const { hops } = walk(21, 120);
  const passing = hops.filter((h) => !h.arrive);
  const paused = passing.filter((h) => h.pause).length / passing.length;
  let twice = 0;
  for (let i = 1; i < hops.length; i++) if (hops[i].pause && hops[i - 1].pause) twice++;
  check(`[route] on the way it stops for a moment at some of the places it passes, not all, and never two running`, passing.length > 200 && paused > 0.1 && paused < 0.4 && twice === 0 && passing.every((h) => !h.pause || byId.get(h.id).name), `${(100 * paused).toFixed(0)}% of ${passing.length}`);
  const jogged = hops.filter((h) => h.pace === 1);
  check(`[route] a long way is jogged but for its last stretch; a short way is walked; indoors is always walked`, jogged.length > 50 && jogged.every((h) => !h.arrive && h.left > 200 && !byId.get(h.id).fine && !byId.get(h.from)?.fine) && hops.filter((h) => h.arrive).every((h) => h.pace === 0) && hops.some((h) => h.pace === 0 && !h.arrive), `${jogged.length} of ${hops.length} stretches jogged`);
  // The checks, and the host from the console, can send it somewhere.
  const ex = new Explorer({ seed: 3, at: 'spear-howard' });
  const ok = ex.head('lobby');
  const way = [ex.step(), ex.step()];
  check(`[route] it can be sent somewhere (stream.walk.head): from Spear St to the lobby is in at the doors, and it stops there`, ok && way.map((h) => h.id).join() === 'spear-out,lobby' && !way[0].arrive && way[1].arrive && way.every((h) => h.pace === 0) && !ex.head('lobby') && !ex.head('nowhere'), J(way.map((h) => [h.id, h.arrive])));
  const e2 = new Explorer({ seed: 3, at: 'pier-5' });
  e2.head('pier-39');
  e2.step();
  const hop = e2.from('exploratorium');
  check(`[route] put down somewhere else (the host had the walker), it carries on from the place nearest to where it was going anyway`, hop.id === 'exploratorium' && !hop.arrive && e2.dest === 'pier-39' && e2.path.at(-1) === 'pier-39' && linked('exploratorium', e2.path[0]) && e2.from('pier-39').arrive, J([hop.id, e2.path.slice(0, 3)]));
}

// ------------------------------------------------------------------ a page that's loaded again
{
  const a = walk(8, 9).ex;
  a.step();
  a.step();
  const kept = JSON.parse(JSON.stringify(a.save()));
  const b = new Explorer({ seed: 99, at: kept.at, memory: kept });
  check(`[memory] it carries on to where it was going, by the way it was going`, b.at === a.at && b.dest === a.dest && b.path.join() === a.path.join() && b.picks === a.picks && b.hop.id === a.at && b.hop.arrive === !a.path.length, J({ at: b.at, dest: b.dest, path: b.path }));
  check(`[memory] and where it's been lately is still where it's been: those places aren't next`, J(b.seen) === J(a.seen) && Object.keys(b.seen).length >= 6 && b.weights().every(([p]) => !(p.name in b.seen) || b.picks - b.seen[p.name] >= COOL), J(b.seen));
  const far = new Explorer({ seed: 1, at: 'pier-39', memory: kept });
  const junk = new Explorer({ seed: 1, at: kept.at, memory: { at: kept.at, dest: 'office', path: ['x', null], picks: 'many', seen: { 'Suite 1700': 3, 'Pier 9': 999, 'Pier 7': 1 }, passed: 5, dir: 'up' } });
  check(`[memory] kept for somewhere else, or not what was kept at all: it begins afresh from where it is, and nothing breaks`, far.picks === 0 && far.hop.arrive && Object.keys(far.seen).join() === 'Pier 39' && junk.picks === 0 && junk.hop.arrive && !('Suite 1700' in junk.seen) && !('Pier 9' in junk.seen) && junk.step().id !== '', J(junk.seen));
}

// ------------------------------------------------------------------ the generator
{
  const r = seeded(42);
  const xs = Array.from({ length: 2000 }, () => r());
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  check(`[explore] the seeded numbers are from 0 up to 1, spread evenly, and the same for the same seed (words too)`, xs.every((x) => x >= 0 && x < 1) && Math.abs(mean - 0.5) < 0.03 && seeded(42)() === xs[0] && seeded('sf')() === seeded('sf')() && seeded('sf')() !== seeded('sg')(), mean.toFixed(3));
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
