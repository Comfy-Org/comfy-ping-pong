// node --test tests/missions.test.mjs
//
// No browser. What there is to find on a city's street (src/cities/shared/missions/): what a pack
// may be and may say, when its triggers fire, what's kept between visits, that none of it happens
// on the stream, and that the packs that ship keep every rule (the stream's own two privacy checks
// among them). tests/missions-test.mjs is the same thing in the real game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { definePack, checkPack, PackError, STREET, LIMITS } from '../src/cities/shared/missions/schema.js';
import { lint, clean } from '../src/cities/shared/missions/privacy.js';
import { compile, ARC } from '../src/cities/shared/missions/triggers.js';
import { Engine, CLUE_WITHIN, MILESTONES_FROM } from '../src/cities/shared/missions/Engine.js';
import { Finishes, finish, recall, rerun, pace, taken, FINISHED, AGAIN, RERUN, PACE, STAYS, BRIEF, WAITING } from '../src/cities/shared/missions/finish.js';
import { Missions } from '../src/cities/shared/missions/Missions.js';
import { EFFECTS } from '../src/cities/shared/missions/effects.js';
import { localStore, memoryStore, keyFor } from '../src/cities/shared/missions/store.js';
import { onAir, pictured, declined } from '../src/cities/shared/missions/mode.js';
import { attach } from '../src/cities/shared/missions/index.js';
import { pack as norfolkPack } from '../src/cities/shared/missions/packs/norfolk.js';
import { pack as sfPack } from '../src/cities/shared/missions/packs/sf.js';
import { CITIES } from '../src/cities/index.js';
import { WALK } from '../src/cities/norfolk/frame.js';
import { checked } from '../scripts/building/safe.mjs';

const near = (x, z, r = 5, more = {}) => ({ type: 'near', at: [x, z], r, ...more });
const press = (x, z, label = 'Look closer') => ({ type: 'interact', at: [x, z], label });
const find = (id, trigger, more = {}) => ({ id, kind: 'discovery', title: `Place ${id.replace(/-/g, ' ')}`, trigger, ...more });
const packOf = (...entries) => definePack({ city: 'test', entries });
const at = (x, z, more = {}) => ({ x, z, speed: 0, zone: '', ...more });
/** There, with the eye turned toward (tx, tz), or so many degrees round from it. */
const eyed = (x, z, tx, tz, { off = 0, ...more } = {}) => {
  const a = Math.atan2(tx - x, tz - z) + (off * Math.PI) / 180;
  return at(x, z, { lookX: Math.sin(a), lookZ: Math.cos(a), ...more });
};
/** A page that isn't the stream, unless it's told it is. */
const page = ({ search = '', classes = [], streaming = false } = {}) => ({ location: { search }, lobby: { streaming }, document: { body: { classList: { contains: (c) => classes.includes(c) } } } });

// ------------------------------------------------------------------ what a pack may say

test('plain words for what is there are let through; brands, people, numbers, indoors and lettering are not', () => {
  for (const ok of ['The Great Dome', 'Reflecting Pool', 'A roof on slender posts, and nothing under it but shade.', 'Pier 7', 'Piers 7 and 9', 'The water’s edge'])
    assert.deepEqual(lint(ok), [], ok);
  const why = (text) => lint(text).map((p) => p.why);
  assert.ok(why('201 Spear').includes("a number that isn't a pier's"));
  assert.ok(why('Pier 39, since 1978').includes("a number that isn't a pier's"));
  assert.ok(why('The office upstairs').includes('indoors or upstairs'));
  assert.ok(why('Conference room').includes('indoors or upstairs'));
  assert.ok(why('The seventeenth floor').includes('indoors or upstairs'));
  assert.ok(why('General MacArthur').includes('a real person'));
  assert.ok(why('Chrysler Hall').includes('a real person'));
  assert.ok(why('Scope Arena').includes('a brand'));
  assert.ok(why('A Marriott by the water').includes('a brand'));
  assert.ok(why('The sign says welcome').includes('lettering'));
  assert.ok(why('A license plate').includes('a number or an address'));
  assert.ok(why('see example.com').includes('a private detail'));
  assert.ok(why('@someone').includes('a character that is never shown'));
  assert.ok(why('a "quoted" sign').includes('a character that is never shown'));
  assert.deepEqual(why('   '), ['nothing to say']);
  assert.equal(clean('The Colonnade'), true);
  assert.equal(clean('Wells Fargo'), false);
});

// ------------------------------------------------------------------ what a pack may be

test('a pack is checked, filled in and frozen', () => {
  const pack = definePack({
    city: 'test', title: 'Finds',
    entries: [
      find('dome', near(0, 0, 10)),
      { id: 'bow', kind: 'egg', title: 'A Bow', trigger: press(3, 4), effect: 'ding', after: 'dome', chunk: 'stage' },
      { id: 'round', kind: 'mission', title: 'Round', order: 'sequence', within: 60, steps: [{ title: 'One', trigger: near(1, 1) }, { title: 'Two', trigger: near(9, 9) }] },
    ],
  });
  assert.equal(pack.world, STREET);
  assert.deepEqual(pack.entries[0].trigger, { type: 'near', at: [0, 0], r: 10, dwell: 0, still: false });
  assert.deepEqual(pack.entries[1].trigger, { type: 'interact', at: [3, 4], r: 1.4, label: 'Look closer' });
  assert.deepEqual([pack.entries[1].effect, pack.entries[1].after, pack.entries[1].chunk], [['ding'], ['dome'], 'stage']);
  assert.equal(pack.entries[2].trigger.type, 'sequence');
  assert.equal(pack.entries[2].trigger.within, 60);
  assert.deepEqual(pack.entries[2].steps, [{ title: 'One' }, { title: 'Two' }]);
  assert.ok(Object.isFrozen(pack) && Object.isFrozen(pack.entries) && Object.isFrozen(pack.entries[0].trigger.at));
});

test('a pack that is not one is refused, with every reason at once', () => {
  const problems = checkPack({
    city: 'Test City',
    entries: [
      find('dome', near(0, 0, 10)),
      find('dome', near(0, 0, 10)),
      { id: 'Bad Id', kind: 'discovery', title: 'x', trigger: near(0, 0) },
      { id: 'what', kind: 'quest', title: 'x', trigger: near(0, 0) },
      { id: 'far', kind: 'discovery', title: 'Far', trigger: near(0, 0, 500) },
      { id: 'long', kind: 'discovery', title: 'A title that goes on for a good deal longer than any toast has room for', trigger: near(0, 0) },
      { id: 'brand', kind: 'discovery', title: 'Chrysler Hall', note: 'Suite 1800', trigger: near(0, 0) },
      { id: 'short', kind: 'mission', title: 'Short', steps: [{ title: 'One', trigger: near(0, 0) }] },
      { id: 'timed', kind: 'mission', title: 'Timed', within: 5, steps: [{ title: 'One', trigger: near(0, 0) }, { title: 'Two', trigger: near(1, 1) }] },
      { id: 'still', kind: 'egg', title: 'Still', trigger: near(0, 0, 5, { still: true }) },
      { id: 'lost', kind: 'egg', title: 'Lost', after: 'nowhere', trigger: { type: 'found', ids: ['nobody'] } },
      { id: 'odd', kind: 'egg', title: 'Odd', trigger: { type: 'teleport' } },
      { id: 'both', kind: 'egg', title: 'Both', trigger: { type: 'found', ids: ['dome'], kind: 'egg' } },
    ],
  });
  const has = (re) => assert.ok(problems.some((p) => re.test(p)), `${re}\n  ${problems.join('\n  ')}`);
  has(/^city:/);
  has(/^dome: there is another entry/);
  has(/entries\[2\]: id:/);
  has(/^what: kind:/);
  has(/^far\.near: r \(metres\): 1 to 80/);
  has(/^long\.title: no more than 40/);
  has(/^brand\.title: .*a real person/);
  has(/^brand\.note: .*indoors or upstairs/);
  has(/^brand\.note: .*a number/);
  has(/^short: steps:/);
  has(/^timed: within: only steps that are in order/);
  has(/^still\.near: still: goes with a dwell/);
  has(/^odd: trigger: type is one of/);
  has(/^both\.found: either ids/);
  assert.throws(() => definePack({ city: 'test', entries: [find('dome', near(0, 0, 500))] }), PackError);
  assert.deepEqual(checkPack(null), ['a pack is an object: { city, entries }']);
  assert.ok(checkPack({ city: 'test', entries: [] })[0].startsWith('entries:'));
});

test('a pack is for the street: nothing indoors, upstairs or on a roof, and nothing outside its bounds', () => {
  const one = [find('dome', near(0, 0, 10))];
  assert.equal(checkPack({ city: 'test', world: 'lobby', entries: one }).length, 0);
  for (const world of ['office', 'roof', 'interior']) {
    assert.match(checkPack({ city: 'test', world, entries: one })[0], /a pack is for the street/);
    assert.match(checkPack({ city: 'test', entries: [{ ...one[0], world }] })[0], /only the street/);
  }
  const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
  assert.equal(checkPack({ city: 'test', bounds, entries: one }).length, 0);
  assert.match(checkPack({ city: 'test', bounds, entries: [find('away', near(40, 0))] })[0], /outside the pack's bounds/);
  assert.match(checkPack({ city: 'test', bounds, entries: [find('box', { type: 'area', box: [0, 0, 5, 50] })] })[0], /outside the pack's bounds/);
});

test('looking toward a point: asked for with a place to stand, and refused where it could not mean one way', () => {
  const pack = packOf(
    find('view', near(0, 0, 5, { facing: [0, -100], dwell: 1.5, still: true })),
    find('wide', { type: 'area', box: [0, 0, 10, 10], facing: [300, 5], arc: 12 }),
    find('plain', near(50, 50)),
  );
  assert.deepEqual(pack.entries[0].trigger, { type: 'near', at: [0, 0], r: 5, dwell: 1.5, still: true, facing: [0, -100], arc: ARC });
  assert.deepEqual(pack.entries[1].trigger, { type: 'area', box: [0, 0, 10, 10], dwell: 0, still: false, facing: [300, 5], arc: 12 });
  // (A trigger that doesn't ask is as it always was.)
  assert.deepEqual(pack.entries[2].trigger, { type: 'near', at: [50, 50], r: 5, dwell: 0, still: false });
  assert.equal(ARC, 30);
  // What's looked at needn't be anywhere a walker can get to: only where it's looked at from is held to the pack's bounds.
  const bounds = { minX: -10, maxX: 10, minZ: -10, maxZ: 10 };
  assert.deepEqual(checkPack({ city: 'test', bounds, entries: [find('far', near(0, 0, 5, { facing: [-3000, 400] }))] }), []);
  assert.match(checkPack({ city: 'test', bounds, entries: [find('far', near(0, 40, 5, { facing: [-3000, 400] }))] })[0], /outside the pack's bounds/);

  const why = (trigger) => checkPack({ city: 'test', entries: [find('view', trigger)] }).join(' | ');
  // Twice r off is the least: nearer, and "toward it" is a different way from each side of the circle.
  assert.match(why(near(0, 0, 5, { facing: [0, -9.9] })), /too near/);
  assert.equal(why(near(0, 0, 5, { facing: [0, -10] })), '');
  assert.match(why({ type: 'area', box: [0, 0, 10, 10], facing: [5, 5] }), /inside the box/);
  assert.match(why(near(0, 0, 5, { arc: 20 })), /arc: goes with facing/);
  assert.match(why(near(0, 0, 5, { facing: [0, -90], arc: 120 })), /arc \(degrees either side\): 5 to 90/);
  assert.match(why(near(0, 0, 5, { facing: [0, -90], arc: 2 })), /arc \(degrees either side\): 5 to 90/);
  assert.match(why(near(0, 0, 5, { facing: 'north' })), /facing: \[x, z\]/);
  assert.match(why(near(0, 0, 5, { facing: [0, NaN] })), /facing: \[x, z\]/);
});

test('a zone may say where in it to make for: a point inside the pack’s bounds, and how near is there', () => {
  const zone = (more) => ({ type: 'zone', id: 'lawn', ...more });
  const pack = definePack({ city: 'test', bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, entries: [find('a', zone()), find('b', zone({ at: [10, 20] })), find('c', zone({ at: [10, 20], r: 15 }))] });
  assert.deepEqual(pack.entries.map((e) => e.trigger), [{ type: 'zone', id: 'lawn' }, { type: 'zone', id: 'lawn', at: [10, 20], r: 8 }, { type: 'zone', id: 'lawn', at: [10, 20], r: 15 }]);
  const problems = (t) => checkPack({ city: 'test', bounds: { minX: -100, maxX: 100, minZ: -100, maxZ: 100 }, entries: [find('a', t)] });
  assert.match(problems(zone({ at: [500, 0] }))[0], /outside the pack's bounds/);
  assert.match(problems(zone({ at: 'the middle' }))[0], /at: \[x, z\], in metres/);
  assert.match(problems(zone({ r: 8 }))[0], /at: \[x, z\], in metres/);
  assert.match(problems(zone({ at: [0, 0], r: 500 }))[0], /r \(metres\): 1 to 80/);
  // It's found anywhere in the zone all the same: the point is only where the way to it leads.
  const n = compile(pack.entries[2].trigger, 't');
  assert.equal(n.test(at(90, 90, { zone: 'lawn' }), 0.1, none), true);
  assert.equal(compile(pack.entries[1].trigger, 't').test(at(10, 20), 0.1, none), false);
  assert.deepEqual(n.where(at(0, 0), { has: () => false, of: () => null }), { x: 10, z: 20, r: 15, facing: null });
});

test('a mission or an Easter egg may have a line for when it is finished: short, and held to the same rules as every other word', () => {
  const steps = [{ title: 'Here', trigger: near(0, 0) }, { title: 'There', trigger: near(50, 0) }];
  const egg = (more) => ({ id: 'wish', kind: 'egg', title: 'A Wish', trigger: press(20, 0), ...more });
  const pack = packOf(
    find('dome', near(0, 0)),
    egg({ done: '  It won’t come true if it’s told.  ' }),
    { id: 'walk', kind: 'mission', title: 'Walk', done: 'There and back again.', steps },
    { id: 'plain', kind: 'mission', title: 'Plain', steps },
  );
  // (Trimmed; and nothing at all for one that doesn't say, which finish.js has a line for.)
  assert.deepEqual(pack.entries.map((e) => e.done), ['', 'It won’t come true if it’s told.', 'There and back again.', '']);
  const problems = (entry) => checkPack({ city: 'test', entries: [entry] });
  // A place is found, not finished.
  assert.match(problems(find('a', near(0, 0), { done: 'Found it.' }))[0], /done: only a mission or an Easter egg is finished/);
  // Short.
  assert.equal(LIMITS.done, 60);
  assert.deepEqual(problems(egg({ done: 'x'.repeat(LIMITS.done) })), []);
  assert.match(problems(egg({ done: 'x'.repeat(LIMITS.done + 1) }))[0], /wish\.done: no more than 60 characters/);
  assert.match(problems(egg({ done: '   ' }))[0], /wish\.done: some words/);
  assert.match(problems(egg({ done: 7 }))[0], /wish\.done: some words/);
  // And nothing in it that's never said: a brand, a person, a number, indoors, a sign's words.
  for (const [done, why] of [
    ['Courtesy of Starbucks.', /a brand/],
    ['Mayor Smith would be proud.', /a real person/],
    ['Done in 69 seconds.', /a number that isn't a pier's/],
    ['Straight up to the office.', /indoors or upstairs/],
    ['The sign says closed.', /lettering/],
    ['More at example.com', /a private detail/],
    ['<b>Done</b>', /a character that is never shown/],
  ]) {
    const got = problems(egg({ done }));
    assert.ok(got.length > 0 && got.some((line) => line.startsWith('wish.done:') && why.test(line)), `${done}: ${got.join(' | ')}`);
    assert.throws(() => definePack({ city: 'test', entries: [egg({ done })] }), PackError);
  }
});

test('a mission against the clock may say it can be run again; nothing else may', () => {
  const steps = [{ title: 'Off', trigger: near(0, 0) }, { title: 'Home', trigger: near(50, 0) }];
  const race = (more) => ({ id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 30, steps, ...more });
  const pack = packOf(race({ again: true }), race({ id: 'once' }), race({ id: 'said', again: false }), find('dome', near(200, 0)));
  assert.deepEqual(pack.entries.map((e) => e.again), [true, false, false, false]);
  const problems = (entry) => checkPack({ city: 'test', entries: [entry] });
  assert.match(problems(race({ again: 'yes' }))[0], /again: true or false/);
  // It's for a better time: one with no clock has none to better.
  assert.match(problems({ id: 'walk', kind: 'mission', title: 'Walk', order: 'sequence', again: true, steps })[0], /again: only a mission against the clock/);
  assert.match(problems({ id: 'walk', kind: 'mission', title: 'Walk', again: true, steps })[0], /again: only a mission against the clock/);
  assert.deepEqual(problems({ id: 'walk', kind: 'mission', title: 'Walk', again: false, steps }), []);
  // A place is found once, and so is an Easter egg, however it's timed.
  assert.match(problems(find('a', near(0, 0), { again: true }))[0], /again: only a mission against the clock is run again/);
  assert.match(problems({ id: 'egg', kind: 'egg', title: 'Egg', again: true, trigger: { type: 'sequence', within: 20, of: [near(0, 0), near(50, 0)] } })[0], /again: only a mission against the clock is run again/);
});

test('a mission may ask not to be shown the way; nothing else may say so', () => {
  const steps = [{ title: 'Here', trigger: near(0, 0) }, { title: 'There', trigger: near(50, 0) }];
  const pack = packOf({ id: 'shown', kind: 'mission', title: 'Shown', steps }, { id: 'quiet', kind: 'mission', title: 'Quiet', guide: false, steps }, { id: 'said', kind: 'mission', title: 'Said', guide: true, steps });
  assert.deepEqual(pack.entries.map((e) => e.guide), [true, false, true]);
  assert.match(checkPack({ city: 'test', entries: [find('a', near(0, 0), { guide: false })] })[0], /guide: true or false, and only on a mission/);
  assert.match(checkPack({ city: 'test', entries: [{ id: 'm', kind: 'mission', title: 'M', guide: 'no', steps }] })[0], /guide: true or false/);
});

test('what waits on what: a missing entry, itself, or a circle is refused', () => {
  const lost = checkPack({ city: 'test', entries: [find('a', near(0, 0), { after: ['b'] })] });
  assert.match(lost[0], /waits on "b", which isn't in the pack/);
  const circle = checkPack({ city: 'test', entries: [find('a', near(0, 0), { after: ['b'] }), find('b', { type: 'found', ids: ['a'] })] });
  assert.equal(circle.filter((p) => /waits on itself/.test(p)).length, 2);
  // Every discovery found can't itself be a discovery.
  const own = checkPack({ city: 'test', entries: [find('a', near(0, 0)), find('all', { type: 'found', kind: 'discovery' })] });
  assert.ok(own.some((p) => /^all: waits on itself/.test(p)));
  assert.equal(checkPack({ city: 'test', entries: [find('a', near(0, 0)), { id: 'all', kind: 'egg', title: 'All', trigger: { type: 'found', kind: 'discovery' } }] }).length, 0);
  // Groups go three deep and no deeper.
  const deep = (n) => (n ? { type: 'all', of: [deep(n - 1), near(0, 0)] } : near(1, 1));
  assert.equal(checkPack({ city: 'test', entries: [find('a', deep(LIMITS.depth))] }).length, 0);
  assert.match(checkPack({ city: 'test', entries: [find('a', deep(LIMITS.depth + 1))] })[0], /no more than 3 deep/);
});

// ------------------------------------------------------------------ triggers

const node = (spec) => compile(definePack({ city: 'test', entries: [find('t', spec)] }).entries[0].trigger, 't');
const none = () => false;

test('near a point, in a box, in a zone; and for long enough, standing still', () => {
  const by = node(near(10, 10, 5));
  assert.equal(by.test(at(10, 15.1), 0.1, none), false);
  assert.equal(by.test(at(13, 14), 0.1, none), true); // 3, 4, 5
  const box = node({ type: 'area', box: [0, 0, 4, 2] });
  assert.equal(box.test(at(4, 2), 0.1, none), true);
  assert.equal(box.test(at(4.1, 2), 0.1, none), false);
  const zone = node({ type: 'zone', id: 'plaza' });
  assert.equal(zone.test(at(0, 0, { zone: 'street' }), 0.1, none), false);
  assert.equal(zone.test(at(0, 0, { zone: 'plaza' }), 0.1, none), true);

  // (Quarters of a second: they add up to exactly what they should.)
  const wait = node(near(0, 0, 5, { dwell: 2 }));
  for (let i = 0; i < 7; i++) assert.equal(wait.test(at(1, 1), 0.25, none), false, `after ${i / 4} s`);
  assert.equal(wait.test(at(40, 0), 0.25, none), false); // (left: the clock starts again)
  for (let i = 0; i < 7; i++) assert.equal(wait.test(at(1, 1), 0.25, none), false);
  assert.equal(wait.test(at(1, 1), 0.25, none), true);

  const still = node(near(0, 0, 5, { dwell: 1, still: true }));
  for (let i = 0; i < 12; i++) assert.equal(still.test(at(1, 1, { speed: 1.5 }), 0.25, none), false);
  for (let i = 0; i < 3; i++) assert.equal(still.test(at(1, 1, { speed: 0.1 }), 0.25, none), false);
  assert.equal(still.test(at(1, 1, { speed: 0.1 }), 0.25, none), true);
});

test('looking toward a point: the eye within so many degrees of it, and for as long as is asked', () => {
  // From (0, 0), at something a hundred metres up the street.
  const view = node(near(0, 0, 5, { facing: [0, -100], arc: 25 }));
  assert.equal(view.test(eyed(0, 0, 0, -100), 0.1, none), true);
  assert.equal(view.test(eyed(0, 0, 0, -100, { off: 24 }), 0.1, none), true);
  assert.equal(view.test(eyed(0, 0, 0, -100, { off: -24 }), 0.1, none), true);
  assert.equal(view.test(eyed(0, 0, 0, -100, { off: 26 }), 0.1, none), false);
  assert.equal(view.test(eyed(0, 0, 0, -100, { off: 180 }), 0.1, none), false);
  // It's the way from where the walker stands, not from the middle of the place: a step to one side, and it's a little round.
  assert.equal(view.test(eyed(4, 0, 0, -100, { off: 24 }), 0.1, none), true);
  assert.equal(view.test(at(4, 0, { lookX: 0, lookZ: -1 }), 0.1, none), true); // (straight up the street: 2.3 degrees off it)
  // Looking the right way from somewhere else is nothing.
  assert.equal(view.test(eyed(0, 20, 0, -100), 0.1, none), false);
  // A street that can't say which way the eye is turned has nothing looked at; and no way at all isn't toward anything.
  assert.equal(view.test(at(0, 0), 0.1, none), false);
  assert.equal(view.test(at(0, 0, { lookX: 0, lookZ: 0 }), 0.1, none), false);
  // (Any length will do: it's a direction.)
  assert.equal(view.test(at(0, 0, { lookX: 0, lookZ: -0.4 }), 0.1, none), true);
  // With no arc said, it's thirty degrees either side.
  const wide = node(near(0, 0, 5, { facing: [0, -100] }));
  assert.equal(wide.test(eyed(0, 0, 0, -100, { off: 29 }), 0.1, none), true);
  assert.equal(wide.test(eyed(0, 0, 0, -100, { off: 31 }), 0.1, none), false);

  // Taken in: looked at for a second and a half, standing still. A glance, or a look away, starts it again.
  const taken = node(near(0, 0, 5, { facing: [0, -100], arc: 25, dwell: 1.5, still: true }));
  for (let i = 0; i < 5; i++) assert.equal(taken.test(eyed(0, 0, 0, -100), 0.25, none), false);
  assert.equal(taken.test(eyed(0, 0, 0, -100, { off: 90 }), 0.25, none), false);
  for (let i = 0; i < 5; i++) assert.equal(taken.test(eyed(0, 0, 0, -100), 0.25, none), false);
  assert.equal(taken.test(eyed(0, 0, 0, -100, { speed: 1.5 }), 0.25, none), false); // (walked on, still looking)
  for (let i = 0; i < 5; i++) assert.equal(taken.test(eyed(0, 0, 0, -100), 0.25, none), false);
  assert.equal(taken.test(eyed(0, 0, 0, -100), 0.25, none), true);

  // From anywhere in a box, toward something a long way off: the same way from all of it.
  const sun = node({ type: 'area', box: [0, 0, 100, 20], facing: [-3000, 400], arc: 12 });
  assert.equal(sun.test(eyed(5, 5, -3000, 400), 0.1, none), true);
  assert.equal(sun.test(eyed(95, 15, -3000, 400, { off: 11 }), 0.1, none), true);
  assert.equal(sun.test(eyed(95, 15, -3000, 400, { off: 14 }), 0.1, none), false);
  assert.equal(sun.test(eyed(105, 15, -3000, 400), 0.1, none), false);
});

test('all of them in any order, any one of them, one after another', () => {
  const all = node({ type: 'all', of: [near(0, 0), near(100, 0), near(200, 0)] });
  assert.equal(all.test(at(200, 0), 0.1, none), false);
  assert.equal(all.test(at(0, 0), 0.1, none), false);
  assert.deepEqual(all.count(), [2, 3]);
  assert.deepEqual(all.keep(), [0, 2]);
  assert.equal(all.test(at(100, 0), 0.1, none), true);
  // What's kept is taken back as it was.
  const again = node({ type: 'all', of: [near(0, 0), near(100, 0), near(200, 0)] });
  again.take([0, 2, 7, 'x']);
  assert.deepEqual(again.count(), [2, 3]);
  assert.equal(again.test(at(100, 0), 0.1, none), true);

  const any = node({ type: 'any', of: [near(0, 0), near(100, 0)] });
  assert.equal(any.test(at(50, 0), 0.1, none), false);
  assert.equal(any.test(at(100, 0), 0.1, none), true);

  const seq = node({ type: 'sequence', of: [near(0, 0), near(100, 0), near(200, 0)] });
  assert.equal(seq.test(at(100, 0), 0.1, none), false); // (the second, before the first: nothing)
  assert.deepEqual(seq.count(), [0, 3]);
  assert.equal(seq.test(at(0, 0), 0.1, none), false);
  assert.equal(seq.test(at(200, 0), 0.1, none), false); // (the third, before the second)
  assert.equal(seq.test(at(100, 0), 0.1, none), false);
  assert.equal(seq.keep(), 2);
  assert.equal(seq.test(at(200, 0), 0.1, none), true);
});

test('one after another against the clock: it starts as the first is left, and running out is starting again', () => {
  const run = () => node({ type: 'sequence', within: 5, of: [near(0, 0, 5), near(40, 0, 5)] });
  const quick = run();
  // Stood at the start for a minute: the clock hasn't started.
  for (let i = 0; i < 600; i++) assert.equal(quick.test(at(0, 0), 0.1, none), false);
  assert.deepEqual(quick.count(), [1, 2]);
  assert.equal(quick.keep(), undefined); // (a race isn't something to come back to tomorrow)
  // Then 35 m in 4 s.
  for (let i = 1; i <= 39; i++) assert.equal(quick.test(at(5 + i * 0.75, 0), 0.1, none), false, `step ${i}`);
  assert.equal(quick.test(at(35.5, 0), 0.1, none), true);

  const slow = run();
  slow.test(at(0, 0), 0.1, none);
  for (let i = 0; i < 50; i++) slow.test(at(20, 0), 0.1, none);
  assert.equal(slow.lapsed, false);
  assert.equal(slow.test(at(20, 0), 0.1, none), false);
  assert.equal(slow.lapsed, true);
  assert.deepEqual(slow.count(), [0, 2]);
  // Too late now, even at the finish; but back at the start it's on again.
  assert.equal(slow.test(at(40, 0), 0.1, none), false);
  slow.test(at(0, 0), 0.1, none);
  assert.equal(slow.test(at(40, 0), 0.1, none), true);
});

test('where a trigger is to be done: its own place, the nearest that is still to do, or the one that is due', () => {
  const ctx = { has: () => false, of: () => null };
  const here = at(0, 0);
  assert.deepEqual(node(near(10, 20, 6)).where(here, ctx), { x: 10, z: 20, r: 6, facing: null });
  assert.deepEqual(node(near(10, 20, 5, { facing: [10, -200] })).where(here, ctx), { x: 10, z: 20, r: 5, facing: [10, -200] });
  // A box is the nearest of itself to whoever asks: its side, its corner, or (inside it) where they stand.
  const box = node({ type: 'area', box: [10, 0, 50, 10] });
  assert.deepEqual(box.where(at(30, -20), ctx), { x: 30, z: 0, r: 0, facing: null });
  assert.deepEqual(box.where(at(80, 40), ctx), { x: 50, z: 10, r: 0, facing: null });
  assert.deepEqual(box.where(at(20, 4), ctx), { x: 20, z: 4, r: 0, facing: null });
  assert.deepEqual(node(press(3, 4)).where(here, ctx), { x: 3, z: 4, r: 1.4, facing: null });
  // A zone is no one place, and neither is every entry of a kind.
  assert.equal(node({ type: 'zone', id: 'plaza' }).where(here, ctx), null);
  assert.equal(compile({ type: 'found', kind: 'discovery' }, 't').where(here, ctx), null);

  // In any order: whichever is nearest (to its edge, not its middle) of those still to do.
  const all = node({ type: 'all', of: [near(0, 0, 5), near(100, 0, 5), near(0, 300, 80)] });
  assert.equal(all.where(at(60, 0), ctx).x, 100);
  assert.equal(all.where(at(40, 0), ctx).x, 0);
  assert.equal(all.where(at(60, 120), ctx).z, 300); // (120 m from that one's edge, though 190 from its middle; the others are 130 off)
  all.test(at(100, 0), 0.1, none);
  assert.deepEqual([all.where(at(90, 0), ctx).x, all.where(at(90, 0), ctx).z], [0, 0]);
  // In order: the one that's due, however near another is.
  const line = node({ type: 'sequence', of: [near(0, 0), near(100, 0), near(0, 300)] });
  assert.equal(line.where(at(0, 290), ctx).z, 0);
  line.test(at(0, 0), 0.1, none);
  assert.equal(line.where(at(0, 290), ctx).x, 100);
  line.test(at(100, 0), 0.1, none);
  assert.equal(line.where(at(100, 0), ctx).z, 300);
  // Any one of them: the nearest. And a group with no places in it has none.
  const either = node({ type: 'any', of: [near(0, 0), near(100, 0)] });
  assert.equal(either.where(at(70, 0), ctx).x, 100);
  assert.equal(node({ type: 'all', of: [{ type: 'zone', id: 'a' }, { type: 'zone', id: 'b' }] }).where(here, ctx), null);
  // What waits on other entries is done where they are: the nearest of them that isn't found.
  const waits = compile({ type: 'found', ids: ['a', 'b', 'c'] }, 't');
  const places = { a: node(near(10, 0)), b: node(near(50, 0)), c: node({ type: 'zone', id: 'park' }) };
  assert.equal(waits.where(here, { has: () => false, of: (id) => places[id] }).x, 10);
  assert.equal(waits.where(here, { has: (id) => id === 'a', of: (id) => places[id] }).x, 50);
  assert.equal(waits.where(here, { has: (id) => id !== 'c', of: (id) => places[id] }), null);
  assert.equal(waits.where(here, ctx), null);
});

test('what is finished: a mission or an Easter egg has a line, its pack’s or a plain one; a place has none', () => {
  const steps = [{ title: 'Here', trigger: near(0, 0) }, { title: 'There', trigger: near(50, 0) }, { title: 'Back', trigger: near(0, 50) }];
  const pack = packOf(
    find('dome', near(0, 0)),
    { id: 'wish', kind: 'egg', title: 'A Wish', done: 'It won’t come true if it’s told.', trigger: press(20, 0) },
    { id: 'quiet', kind: 'egg', title: 'Quiet', trigger: press(40, 0) },
    { id: 'walk', kind: 'mission', title: 'Walk', done: 'There and back again.', steps },
    { id: 'plain', kind: 'mission', title: 'Plain', steps },
  );
  const [dome, wish, quiet, walk, plain] = pack.entries;
  assert.equal(finish(dome), null);
  assert.equal(finish(null), null);
  assert.deepEqual(finish(wish), { id: 'wish', kind: 'egg', title: 'A Wish', note: 'It won’t come true if it’s told.', steps: 0 });
  assert.deepEqual(finish(quiet), { id: 'quiet', kind: 'egg', title: 'Quiet', note: 'Easter egg found', steps: 0 });
  assert.deepEqual(finish(walk), { id: 'walk', kind: 'mission', title: 'Walk', note: 'There and back again.', steps: 3 });
  assert.deepEqual(finish(plain), { id: 'plain', kind: 'mission', title: 'Plain', note: 'Mission complete', steps: 3 });
  // The plain ones are ours to keep to the rules: this module's, and the stream's own two. Short, and no place or name in them.
  assert.deepEqual(Object.keys(FINISHED), ['mission', 'egg']);
  for (const text of Object.values(FINISHED)) {
    assert.deepEqual(lint(text), [], text);
    assert.ok(checked(text).ok, text);
    assert.ok(text.length <= LIMITS.done, text);
  }
});

test('what is come back to is said over again: a mission or an Easter egg as it was, and a place by its note', () => {
  const steps = [{ title: 'Here', trigger: near(0, 0) }, { title: 'There', trigger: near(50, 0) }];
  const pack = packOf(
    find('dome', near(0, 0), { note: 'A concrete shell on a ring of buttresses.' }),
    find('bare', near(100, 0)),
    { id: 'wish', kind: 'egg', title: 'A Wish', done: 'It won’t come true if it’s told.', trigger: press(20, 0) },
    { id: 'walk', kind: 'mission', title: 'Walk', steps },
  );
  const [dome, bare, wish, walk] = pack.entries;
  assert.deepEqual(recall(dome), { id: 'dome', kind: 'discovery', title: 'Place dome', note: 'A concrete shell on a ring of buttresses.', steps: 0 });
  assert.deepEqual(recall(bare), { id: 'bare', kind: 'discovery', title: 'Place bare', note: 'Back again', steps: 0 });
  assert.deepEqual(recall(wish), finish(wish));
  assert.deepEqual(recall(walk), { id: 'walk', kind: 'mission', title: 'Walk', note: 'Mission complete', steps: 2 });
  assert.equal(recall(null), null);
  // Ours to keep to the rules, like the other plain lines.
  assert.deepEqual(lint(AGAIN), []);
  assert.ok(checked(AGAIN).ok && AGAIN.length <= LIMITS.done);
  // In its turn like any other line: a place found just now has none, and one come back to has.
  const f = new Finishes();
  assert.equal(f.add(dome), null);
  assert.equal(f.add(dome, true).note, 'A concrete shell on a ring of buttresses.');
  assert.equal(f.add(wish, true).note, 'It won’t come true if it’s told.');
  assert.deepEqual([f.now.id, f.queue.map((q) => q.id)], ['dome', ['wish']]);
});

test('a race’s line has its time; and one run again says how the time stands to its best', () => {
  assert.deepEqual([0, 0.04, 4.3, 9.96, 59.94, 59.96, 69.44, 75, 600, 3599.9].map(taken), ['0:00.0', '0:00.0', '0:04.3', '0:10.0', '0:59.9', '1:00.0', '1:09.4', '1:15.0', '10:00.0', '59:59.9']);
  const steps = [{ title: 'Off', trigger: near(0, 0) }, { title: 'Home', trigger: near(50, 0) }];
  const pack = packOf({ id: 'lap', kind: 'mission', title: 'The Lap', done: 'Round in time.', order: 'sequence', within: 90, again: true, steps }, { id: 'walk', kind: 'mission', title: 'Walk', steps });
  const [lap, walk] = pack.entries;
  // Found: its own note, with how long it took beside it. (What isn't a race has no time, and its line is as it was.)
  assert.deepEqual(finish(lap, 69.4), { id: 'lap', kind: 'mission', title: 'The Lap', note: 'Round in time.', steps: 2, time: 69.4 });
  assert.deepEqual(finish(walk), { id: 'walk', kind: 'mission', title: 'Walk', note: 'Mission complete', steps: 2 });
  assert.deepEqual(finish(walk, null), finish(walk));
  // Run again: a better time says what it beat; the first on record is one to beat; a slower one says what the best still is.
  assert.deepEqual(rerun(lap, { took: 67.2, best: 67.2, was: 69.4, better: true }), { id: 'lap', kind: 'mission', title: 'The Lap', note: 'A new best. It was 1:09.4.', steps: 2, time: 67.2 });
  assert.equal(rerun(lap, { took: 67.2, best: 67.2, was: null, better: true }).note, 'A time to beat.');
  assert.deepEqual(rerun(lap, { took: 72.8, best: 67.2, was: 67.2, better: false }), { id: 'lap', kind: 'mission', title: 'The Lap', note: 'Not this time. Best is still 1:07.2.', steps: 2, time: 72.8 });
  // What's said is ours to keep to the rules (the times apart, which are nobody's words): short, and no place or name in it.
  for (const text of Object.values(RERUN)) {
    const words = text.replace(/\{(best|was)\}/g, 'then');
    assert.deepEqual(lint(words), [], text);
    assert.ok(checked(words).ok, text);
    assert.ok(text.replace(/\{(best|was)\}/g, '59:59.9').length <= LIMITS.done, text);
  }
  // A line that's ready made is news: it takes the place of one for the same thing, showing or waiting, and its time starts over.
  const f = new Finishes();
  assert.equal(f.say(null), null);
  f.add(lap, true);
  for (let t = 0; t < 4; t += 0.5) f.update(0.5);
  assert.equal(f.now.note, 'Round in time.');
  f.say(rerun(lap, { took: 67.2, best: 67.2, was: 69.4, better: true }));
  assert.deepEqual([f.now.note, f.now.time, f.queue.length], ['A new best. It was 1:09.4.', 67.2, 0]);
  for (let t = 0; t < STAYS - 0.6; t += 0.5) f.update(0.5);
  assert.equal(f.now?.id, 'lap');
  f.add(walk);
  f.say({ ...finish(walk), note: 'Said again.' });
  assert.deepEqual(f.queue.map((q) => q.note), ['Said again.']);
  // …and with nothing of that thing about, it has its turn like any other.
  const g = new Finishes();
  g.add(walk);
  g.say(rerun(lap, { took: 72.8, best: 67.2, was: 67.2, better: false }));
  assert.deepEqual([g.now.id, g.queue.map((q) => q.id)], ['walk', ['lap']]);
  // With its time when it's found by the usual way in.
  const h = new Finishes();
  assert.equal(h.add(lap, false, 69.4).time, 69.4);
  assert.equal(new Finishes().add(walk, false, null).time, undefined);
});

test('what is finished has the tracker for a few seconds; two take turns; and a race that wants it back has it sooner', () => {
  const entry = (id, kind = 'egg') => ({ id, kind, title: id, done: `Done: ${id}.`, steps: kind === 'mission' ? [{}, {}] : null });
  const tick = (f, seconds) => {
    let changed = 0;
    for (let t = 0; t < seconds - 1e-9; t += 0.05) if (f.update(0.05)) changed++;
    return changed;
  };
  const f = new Finishes();
  assert.equal(f.now, null);
  assert.equal(f.update(1), false);
  // A place is nothing to it.
  assert.equal(f.add({ id: 'dome', kind: 'discovery', title: 'Dome' }), null);
  assert.equal(f.now, null);
  // One thing finished: its line, for as long as a line stays, and then nothing.
  assert.equal(f.add(entry('a', 'mission')).note, 'Done: a.');
  assert.deepEqual(f.now, { id: 'a', kind: 'mission', title: 'a', note: 'Done: a.', steps: 2 });
  assert.equal(tick(f, STAYS - 0.2), 0);
  assert.equal(f.now.id, 'a');
  assert.equal(tick(f, 0.3), 1);
  assert.equal(f.now, null);
  // Two at once take turns, each for the whole of its time; and nothing's said twice.
  f.add(entry('a'));
  f.add(entry('b'));
  assert.equal(f.add(entry('a')), null);
  assert.equal(f.add(entry('b')), null);
  assert.deepEqual([f.now.id, f.queue.map((q) => q.id)], ['a', ['b']]);
  assert.equal(tick(f, STAYS + 0.1), 1);
  assert.equal(f.now.id, 'b');
  assert.equal(tick(f, STAYS + 0.1), 1);
  assert.equal(f.now, null);
  // No more than a few wait: the one that's waited longest gives way.
  for (const id of ['a', 'b', 'c', 'd', 'e']) f.add(entry(id));
  assert.equal(WAITING, 3);
  assert.deepEqual([f.now.id, f.queue.map((q) => q.id)], ['a', ['c', 'd', 'e']]);
  // Something else wants the tracker: what's showing stays long enough to be read, and so does each that's waiting.
  assert.ok(BRIEF >= 2 && BRIEF < STAYS);
  tick(f, 1);
  f.hurry();
  assert.equal(tick(f, BRIEF - 1 - 0.2), 0);
  assert.equal(tick(f, 0.3), 1);
  assert.equal(f.now.id, 'c');
  assert.equal(tick(f, BRIEF * 3 + 0.2), 3);
  assert.equal(f.now, null);
  // …and the hurry is over with them: the next has its whole time. (Hurrying nothing is nothing.)
  f.hurry();
  f.add(entry('f'));
  assert.equal(tick(f, BRIEF + 1), 0);
  assert.equal(f.now.id, 'f');
  // One that's been showing longer than that already goes at once.
  f.hurry();
  assert.equal(f.update(0.05), true);
  assert.equal(f.now, null);
  // Forgotten: nothing showing, nothing waiting.
  f.add(entry('g'));
  f.add(entry('h'));
  assert.equal(f.clear(), true);
  assert.deepEqual([f.now, f.queue.length, f.clear()], [null, 0, false]);
});

test('a race says how long it took: from leaving its first step to its last, and not before it is over', () => {
  const race = node({ type: 'sequence', within: 30, of: [near(0, 0, 5, { dwell: 1, still: true }), near(50, 0), near(0, 0, 10)] });
  const tick = (x, z, seconds) => { let done = false; for (let t = 0; t < seconds - 1e-9; t += 0.1) done = race.test(at(x, z), 0.1, none); return done; };
  assert.equal(race.took(), null);
  // Standing on the mark is no part of it, however long.
  tick(0, 0, 5);
  assert.deepEqual([race.count()[0], race.took(), race.left()], [1, null, 30]);
  // Off: four seconds out, and six back.
  tick(25, 0, 4);
  assert.equal(race.took(), null);
  tick(50, 0, 0.1);
  assert.equal(tick(20, 0, 5.8), false);
  assert.equal(tick(0, 0, 0.1), true);
  assert.ok(Math.abs(race.took() - 10) < 1e-6, `${race.took()}`);
  // …and it's still said when it's asked again, until it's rested.
  assert.equal(race.test(at(0, 0), 0.1, none), true);
  assert.ok(Math.abs(race.took() - 10) < 1e-6);
  race.rest();
  assert.equal(race.took(), null);
  // One with no clock has no time; and neither has anything that isn't in order.
  const walk = node({ type: 'sequence', of: [near(0, 0), near(50, 0)] });
  walk.test(at(0, 0), 0.1, none);
  walk.test(at(50, 0), 0.1, none);
  assert.equal(walk.took(), null);
  assert.equal(node({ type: 'all', of: [near(0, 0), near(50, 0)] }).took, undefined);
});

test('where the whole of a trigger is, done or not: the nearest of all its places, or where it begins if it is done in order', () => {
  const whole = { all: true, has: () => false, of: () => null };
  const ctx = { has: () => false, of: () => null };
  // In any order: with two of three done, what's left to do is the third; the whole of it is still all three.
  const all = node({ type: 'all', of: [near(0, 0), near(100, 0), near(0, 300)] });
  all.test(at(0, 0), 0.1, none);
  all.test(at(100, 0), 0.1, none);
  assert.equal(all.where(at(90, 0), ctx).z, 300);
  assert.deepEqual([all.where(at(90, 0), whole).x, all.where(at(10, 0), whole).x, all.where(at(0, 280), whole).z], [100, 0, 300]);
  all.test(at(0, 300), 0.1, none);
  assert.equal(all.where(at(90, 0), ctx), null);
  assert.equal(all.where(at(90, 0), whole).x, 100);
  // In order: the whole of it is where it begins, however far along it is, and when it's over.
  const line = node({ type: 'sequence', of: [near(0, 0), near(100, 0), near(0, 300)] });
  assert.equal(line.where(at(0, 290), whole).z, 0);
  line.test(at(0, 0), 0.1, none);
  line.test(at(100, 0), 0.1, none);
  assert.deepEqual([line.where(at(0, 290), ctx).z, line.where(at(0, 290), whole).x, line.where(at(0, 290), whole).z], [300, 0, 0]);
  line.test(at(0, 300), 0.1, none);
  assert.deepEqual([line.where(at(0, 290), ctx), line.where(at(0, 290), whole).z], [null, 0]);
  // One inside another: a lap that can be run either way begins where the nearer way round begins.
  const either = node({ type: 'any', of: [{ type: 'sequence', of: [near(0, 0), near(50, 0)] }, { type: 'sequence', of: [near(200, 0), near(150, 0)] }] });
  assert.deepEqual([either.where(at(40, 0), whole).x, either.where(at(160, 0), whole).x], [0, 200]);
  // What waits on other entries is where they are, by whatever it's told of them; and a zone is still nowhere.
  const waits = compile({ type: 'found', ids: ['a', 'b'] }, 't');
  const places = { a: node(near(10, 0)), b: node(near(50, 0)) };
  assert.equal(waits.where(at(45, 0), { all: true, has: () => false, of: (id) => places[id] }).x, 50);
  assert.equal(waits.where(at(45, 0), { all: true, has: () => false, of: (id) => (id === 'a' ? places.a : null) }).x, 10);
  assert.equal(node({ type: 'zone', id: 'plaza' }).where(at(0, 0), whole), null);
});

test('a lap against the clock: from a standing start, back to where it began, with a clock that can be read', () => {
  const lap = () => node({ type: 'sequence', within: 20, of: [near(0, 0, 3, { dwell: 1, still: true }), near(50, 0, 5), near(50, 50, 5), near(0, 0, 8)] });
  const run = lap();
  assert.equal(run.within, 20);
  // Running through the start isn't starting: nothing's on a clock.
  for (let i = 0; i < 8; i++) run.test(at(0, 0, { speed: 5 }), 0.25, none);
  assert.deepEqual(run.count(), [0, 4]);
  assert.equal(run.left(), null);
  // A second of standing there is. The clock is held for as long as the standing goes on…
  for (let i = 0; i < 4; i++) run.test(at(0, 0), 0.25, none);
  assert.deepEqual(run.count(), [1, 4]);
  for (let i = 0; i < 40; i++) run.test(at(0, 0), 0.25, none);
  assert.equal(run.left(), 20);
  // …and runs from the moment of moving off, still inside the start.
  run.test(at(1, 0, { speed: 5 }), 0.25, none);
  assert.equal(run.left(), 19.75);
  run.test(at(50, 0, { speed: 5 }), 5, none);
  run.test(at(50, 50, { speed: 5 }), 5, none);
  assert.deepEqual(run.count(), [3, 4]);
  assert.equal(run.left(), 9.75);
  // Back where it began is the finish, at a run: not another start.
  assert.equal(run.test(at(4, 4, { speed: 5 }), 5, none), true);
  assert.equal(run.left(), null);

  // Stopping at the start again part of the way round is starting again, with all its time.
  const again = lap();
  for (let i = 0; i < 4; i++) again.test(at(0, 0), 0.25, none);
  again.test(at(50, 0, { speed: 5 }), 6, none);
  assert.deepEqual([again.count()[0], again.left()], [2, 14]);
  for (let i = 0; i < 3; i++) again.test(at(0, 0), 0.25, none);
  assert.deepEqual([again.count()[0], again.left()], [2, 13.25]); // (not yet a second of standing)
  again.test(at(0, 0), 0.25, none);
  assert.deepEqual([again.count()[0], again.left()], [1, 20]);

  // Time that went by with nobody asking is time gone; and gone altogether, it's over at the next asking.
  const away = lap();
  for (let i = 0; i < 4; i++) away.test(at(0, 0), 0.25, none);
  away.pass(60); // (not while it's still standing at the start: that clock hasn't begun… but it's counted from here)
  away.test(at(0, 0), 0.25, none);
  assert.equal(away.left(), 20);
  away.test(at(50, 0, { speed: 5 }), 4, none);
  away.pass(10);
  assert.equal(away.left(), 6);
  away.pass(-5);
  assert.equal(away.left(), 6);
  away.pass(10);
  assert.equal(away.left(), 0);
  assert.equal(away.test(at(50, 50, { speed: 5 }), 0.25, none), false);
  assert.equal(away.lapsed, true);
  assert.deepEqual(away.count(), [0, 4]);
  // One that isn't against the clock has no clock, and nothing to pass.
  const stroll = node({ type: 'sequence', of: [near(0, 0), near(50, 0)] });
  stroll.test(at(0, 0), 0.25, none);
  assert.equal(stroll.left(), null);
  assert.equal(stroll.within, 0);
  stroll.pass(100);
  assert.equal(stroll.test(at(50, 0), 0.25, none), true);
});

// ------------------------------------------------------------------ the engine

test('a place is found once, said once, and remembered by the next visit', () => {
  const pack = packOf(find('dome', near(0, 0, 10)), find('pool', near(100, 0, 10)));
  const store = memoryStore();
  const engine = new Engine(pack, { store, now: () => 1_700_000_000_000 });
  const found = [];
  engine.on('found', ({ entry, tally }) => found.push([entry.id, tally.found, tally.total]));
  engine.update(0.1, at(50, 0));
  assert.deepEqual(found, []);
  engine.update(0.1, at(3, 4));
  engine.update(0.1, at(3, 4));
  engine.update(0.1, at(0, 0));
  assert.deepEqual(found, [['dome', 1, 2]]);
  assert.deepEqual(store.load(), { v: 1, found: { dome: 1_700_000_000 }, parts: {} });
  assert.equal(engine.has('dome'), true);

  const later = new Engine(pack, { store });
  later.on('found', ({ entry }) => found.push([entry.id]));
  later.update(0.1, at(0, 0));
  assert.equal(found.length, 1);
  assert.deepEqual(later.tally(), { found: 1, total: 2, kinds: { discovery: [1, 2] } });
});

test('F at a spot: only while it is live, answered at once, and gone when it is found', () => {
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    { id: 'wish', kind: 'egg', title: 'A Wish', trigger: press(5, 5, 'Make a wish'), after: ['dome'] },
    { id: 'bow', kind: 'egg', title: 'A Bow', trigger: press(50, 50, 'Take a bow'), chunk: 'stage' },
  );
  const engine = new Engine(pack);
  const found = [];
  engine.on('found', ({ entry }) => found.push(entry.id));
  let built = false;
  const here = (x, z) => at(x, z, { built: (id) => id !== 'stage' || built });
  engine.update(0.1, here(90, 90));
  // Neither is live: one comes after the dome, the other's stage isn't built.
  assert.deepEqual(engine.spots(), []);
  assert.equal(engine.press('wish'), false);
  assert.equal(engine.press('bow'), false);
  built = true;
  const rev = engine.rev;
  engine.update(0.1, here(90, 90));
  assert.deepEqual(engine.spots(), [{ key: 'bow', label: 'Take a bow', x: 50, z: 50, r: 1.4, id: 'bow' }]);
  assert.ok(engine.rev > rev);
  engine.update(0.1, here(0, 0));
  assert.deepEqual(engine.spots().map((s) => s.key), ['wish', 'bow']);
  assert.equal(engine.press('wish'), true);
  assert.deepEqual(found, ['dome', 'wish']);
  assert.deepEqual(engine.spots().map((s) => s.key), ['bow']);
  assert.equal(engine.press('wish'), false);
});

test('a mission: its steps are said as they are done, kept between visits, and it is done when they all are', () => {
  const mission = { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [{ title: 'The dome', trigger: near(0, 0) }, { title: 'The pool', trigger: near(100, 0) }, { title: 'The hall', trigger: near(200, 0) }] };
  const pack = packOf(mission, { id: 'done', kind: 'egg', title: 'Done', trigger: { type: 'found', ids: ['rounds'] } });
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = [];
  engine.on('step', ({ entry, done, total, step }) => said.push(`${entry.id} ${done}/${total} ${step}`));
  engine.on('found', ({ entry }) => said.push(`found ${entry.id}`));
  assert.equal(engine.current(), null);
  engine.update(0.1, at(200, 0));
  assert.deepEqual(said, ['rounds 1/3 The hall']);
  assert.deepEqual(engine.current(), { id: 'rounds', title: 'Rounds', done: 1, total: 3 });
  assert.deepEqual(store.load().parts, { rounds: [2] });

  // The page is loaded again: it's still one of three, and the next step is known for what it is.
  const later = new Engine(pack, { store });
  later.on('step', ({ entry, done, total, step }) => said.push(`${entry.id} ${done}/${total} ${step}`));
  later.on('found', ({ entry }) => said.push(`found ${entry.id}`));
  assert.deepEqual(later.current(), { id: 'rounds', title: 'Rounds', done: 1, total: 3 });
  assert.deepEqual(later.journal()[0].steps, [{ title: 'The dome', done: false }, { title: 'The pool', done: false }, { title: 'The hall', done: true }]);
  later.update(0.1, at(0, 0));
  later.update(0.1, at(100, 0));
  later.update(0.1, at(100, 0));
  assert.deepEqual(said, ['rounds 1/3 The hall', 'rounds 2/3 The dome', 'found rounds', 'found done']);
  assert.equal(later.current(), null);
  assert.deepEqual(store.load().parts, {});
});

test('a mission against the clock says when time has run out, once it had got somewhere', () => {
  const race = { id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 3, steps: [{ title: 'Off', trigger: near(0, 0) }, { title: 'Half way', trigger: near(50, 0) }, { title: 'Home', trigger: near(100, 0) }] };
  const engine = new Engine(packOf(race));
  const said = [];
  engine.on('step', ({ done, step }) => said.push(`${done} ${step}`));
  engine.on('lapse', ({ entry }) => said.push(`lapse ${entry.id}`));
  engine.update(0.1, at(0, 0));
  for (let i = 0; i < 40; i++) engine.update(0.1, at(20, 0)); // (dawdled: but it had only left the start, and nothing's said)
  assert.deepEqual(said, ['1 Off']);
  engine.update(0.1, at(0, 0));
  engine.update(0.1, at(50, 0));
  for (let i = 0; i < 40; i++) engine.update(0.1, at(70, 0));
  assert.deepEqual(said, ['1 Off', '1 Off', '2 Half way', 'lapse race']);
  assert.equal(engine.current(), null);
});

test('the way: the Engine says where the mission under way goes next', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    find('pool', near(0, 60, 8)),
    find('view', near(200, 0, 5, { facing: [200, -300], dwell: 2, still: true })),
    { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [step('The dome', { type: 'found', ids: ['dome'] }), step('The pool', { type: 'found', ids: ['pool'] }), step('The view', { type: 'found', ids: ['view'] })] },
    { id: 'walk', kind: 'mission', title: 'Walk', order: 'sequence', steps: [step('One', near(500, 500)), step('Two', near(600, 500)), step('Three', near(600, 700))] },
    { id: 'quiet', kind: 'mission', title: 'Quiet', guide: false, order: 'sequence', steps: [step('One', near(-500, 0)), step('Two', near(-600, 0))] },
    { id: 'zoned', kind: 'mission', title: 'Zoned', order: 'sequence', steps: [step('One', near(-500, -500)), step('The park', { type: 'zone', id: 'park' })] },
  );
  const engine = new Engine(pack);
  // Nothing's under way, and nobody's said where the walker is.
  assert.equal(engine.way(), null);
  assert.equal(engine.way(at(0, 0)), null);
  // The dome is found: Rounds is under way, and what's nearest of the rest is the pool…
  engine.update(0.1, at(0, 0));
  assert.deepEqual(engine.way(), { id: 'rounds', x: 0, z: 60, r: 8, facing: null });
  // …unless the walker's over by the view (which says what it looks at).
  assert.deepEqual(engine.way(at(190, 10)), { id: 'rounds', x: 200, z: 0, r: 5, facing: [200, -300] });
  engine.update(0.1, at(0, 60));
  assert.deepEqual(engine.way(), { id: 'rounds', x: 200, z: 0, r: 5, facing: [200, -300] });
  // In order, it's the next one, wherever the walker is.
  engine.update(0.1, at(500, 500));
  assert.deepEqual(engine.way(), { id: 'walk', x: 600, z: 500, r: 5, facing: null });
  assert.deepEqual(engine.way(at(600, 690)), { id: 'walk', x: 600, z: 500, r: 5, facing: null });
  engine.update(0.1, at(600, 500));
  assert.deepEqual(engine.way(), { id: 'walk', x: 600, z: 700, r: 5, facing: null });
  // A mission that asks not to be shown the way isn't; and a zone is nowhere to point.
  engine.update(0.1, at(-500, 0));
  assert.equal(engine.current().id, 'quiet');
  assert.equal(engine.way(), null);
  engine.update(0.1, at(-500, -500));
  assert.equal(engine.current().id, 'zoned');
  assert.equal(engine.way(), null);
  // Done, there's nowhere left to go for it.
  engine.update(0.1, at(600, 700));
  assert.ok(engine.has('walk'));
  assert.notEqual(engine.way()?.id, 'walk');
});

test('a race is timed, and one that says so can be run again: found once, its best time kept, and each run said', () => {
  const step = (title, trigger) => ({ title, trigger });
  const race = (id, more = {}) => ({ id, kind: 'mission', title: `Race ${id}`, order: 'sequence', within: 30, steps: [step('Off', near(0, 0, 5, { dwell: 1, still: true })), step('Half way', near(50, 0)), step('Home', near(0, 0, 10))], ...more });
  const pack = packOf(race('lap', { again: true }), find('dome', near(500, 500)));
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = [];
  engine.on('found', ({ entry, took }) => said.push(`found ${entry.id} ${took}`));
  engine.on('step', ({ entry, done, total }) => said.push(`step ${entry.id} ${done}/${total}`));
  engine.on('again', ({ entry, took, best, was, better }) => said.push(`again ${entry.id} ${took} best ${best} was ${was} ${better ? 'better' : 'no better'}`));
  engine.on('lapse', ({ entry }) => said.push(`lapse ${entry.id}`));
  const tick = (x, z, seconds) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) engine.update(0.1, at(x, z)); };
  /** On the mark, out in `out` seconds, and home in as many again. */
  const run = (out) => {
    tick(0, 0, 1.2);
    tick(25, 0, out - 0.1);
    tick(50, 0, 0.1);
    tick(25, 0, out - 0.1);
    tick(0, 0, 0.1);
  };
  assert.deepEqual(engine.best, {});
  assert.deepEqual(engine.journal()[0].best, null);
  // The first time it's found, as ever; and it says how long it took, which is its best so far.
  run(6);
  assert.deepEqual(said, ['step lap 1/3', 'step lap 2/3', 'found lap 12']);
  assert.deepEqual([engine.has('lap'), engine.best, engine.tally().found], [true, { lap: 12 }, 1]);
  assert.deepEqual(store.load().best, { lap: 12 });
  assert.equal(engine.current(), null);
  const row = () => { const r = engine.journal()[0]; return [r.found, r.best, r.again, r.count, r.steps.every((st) => st.done)]; };
  assert.deepEqual(row(), [true, 12, true, [3, 3], true]);

  // Again, from the same standing start: it's under way like any other, with its clock and its way; and it's still found.
  said.length = 0;
  tick(0, 0, 1.2);
  assert.deepEqual(said, ['step lap 1/3']);
  assert.deepEqual(engine.current(), { id: 'lap', title: 'Race lap', done: 1, total: 3, again: true });
  assert.deepEqual(engine.clock(), { id: 'lap', left: 30, within: 30, again: true });
  assert.deepEqual([engine.way().x, engine.way().z], [50, 0]);
  assert.deepEqual([engine.has('lap'), engine.tally().found], [true, 1]);
  // (The list has it as done, not as two thirds to do: it's found.)
  assert.deepEqual(row(), [true, 12, true, [3, 3], true]);
  // Run faster: a new best, kept.
  tick(25, 0, 3.9);
  tick(50, 0, 0.1);
  tick(25, 0, 3.9);
  tick(0, 0, 0.1);
  assert.deepEqual(said, ['step lap 1/3', 'step lap 2/3', 'again lap 8 best 8 was 12 better']);
  assert.deepEqual([engine.best, store.load().best, engine.current(), engine.clock()], [{ lap: 8 }, { lap: 8 }, null, null]);
  assert.deepEqual(store.load().parts, {});
  // Run slower: said, and the best is as it was.
  said.length = 0;
  tick(300, 300, 0.5);
  run(10);
  assert.deepEqual(said, ['step lap 1/3', 'step lap 2/3', 'again lap 20 best 8 was 8 no better']);
  assert.deepEqual([engine.best, store.load().best], [{ lap: 8 }, { lap: 8 }]);
  // Out of time on a run: said as it is the first time, and it's to do again from the mark. Still found, still its best.
  said.length = 0;
  tick(300, 300, 0.5);
  tick(0, 0, 1.2);
  tick(25, 0, 5);
  tick(50, 0, 0.1);
  tick(200, 0, 40);
  assert.deepEqual(said, ['step lap 1/3', 'step lap 2/3', 'lapse lap']);
  assert.deepEqual([engine.current(), engine.has('lap'), engine.best], [null, true, { lap: 8 }]);
  // Time off the street counts on a run, as on the first.
  said.length = 0;
  tick(0, 0, 1.2);
  tick(25, 0, 1);
  engine.pass(60);
  tick(25, 0, 0.2);
  assert.equal(engine.current(), null);

  // The next visit: its best is there, and it can be run again at once. A run that was under way isn't kept.
  tick(0, 0, 1.2);
  tick(25, 0, 1);
  const next = new Engine(pack, { store });
  assert.deepEqual([next.has('lap'), next.best, next.current(), next.journal()[0].best], [true, { lap: 8 }, null, 8]);
  const later = [];
  next.on('again', ({ took, better }) => later.push([took, better]));
  for (const [x, seconds] of [[0, 1.2], [25, 2.9], [50, 0.1], [25, 2.9], [0, 0.1]]) for (let t = 0; t < seconds - 1e-9; t += 0.1) next.update(0.1, at(x, 0));
  assert.deepEqual(later, [[6, true]]);
  // Forgotten, its time goes with it, and it's to find again.
  next.reset(['lap']);
  assert.deepEqual([next.has('lap'), next.best, store.load().best, next.journal()[0].best], [false, {}, undefined, null]);
});

test('a race against the clock says what its clock said as each step was reached, this run; one that is not against the clock says nothing', () => {
  const none = () => false;
  const close = (a, b) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) < 1e-9);
  const race = compile({ type: 'sequence', within: 30, of: [near(0, 0, 5, { dwell: 1, still: true }), near(100, 0), near(200, 0)] }, 't');
  const tick = (x, z, seconds) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) race.test(at(x, z), 0.1, none); };
  assert.deepEqual(race.marks(), []);
  // On the mark, the clock hasn't started: nought, however long it's stood on.
  tick(0, 0, 1.2);
  assert.deepEqual(race.marks(), [0]);
  tick(0, 0, 3);
  assert.deepEqual(race.marks(), [0]);
  // Off it, and each step reached has what the clock said then; the last is how long it took.
  tick(50, 0, 3.9);
  tick(100, 0, 0.1);
  assert.ok(close(race.marks(), [0, 4]), String(race.marks()));
  tick(150, 0, 4.9);
  assert.equal(race.test(at(200, 0), 0.1, none), true);
  assert.ok(close(race.marks(), [0, 4, 9]), String(race.marks()));
  assert.ok(Math.abs(race.took() - race.marks().at(-1)) < 1e-9);
  // (What's given is a copy: nobody's to change the run by it.)
  race.marks().push(99);
  assert.equal(race.marks().length, 3);
  // Rested, there's nothing of it. Back on the mark part way round is starting again, from nought.
  race.rest();
  assert.deepEqual(race.marks(), []);
  tick(0, 0, 1.2);
  tick(50, 0, 5.9);
  tick(100, 0, 0.1);
  assert.ok(close(race.marks(), [0, 6]));
  tick(0, 0, 1.2);
  assert.deepEqual(race.marks(), [0]);
  // Out of time, and it's all to do again.
  tick(50, 0, 31);
  assert.deepEqual([race.lapsed, race.marks()], [true, []]);
  // One that isn't timed has no clock to read.
  const walk = compile({ type: 'sequence', of: [near(0, 0), near(100, 0)] }, 't');
  walk.test(at(0, 0), 0.1, none);
  assert.equal(walk.marks(), null);
});

test('a race run again says how it stands to its best run at each step: behind, ahead or level; that run’s times are kept with its time, and bettered with it', () => {
  const step = (title, trigger) => ({ title, trigger });
  const dash = { id: 'dash', kind: 'mission', title: 'The Dash', order: 'sequence', within: 60, again: true, steps: [step('Off', near(0, 0, 5, { dwell: 1, still: true })), step('First', near(100, 0)), step('Second', near(200, 0)), step('Home', near(300, 0))] };
  const walk = { id: 'walk', kind: 'mission', title: 'A Walk', order: 'sequence', steps: [step('Out', near(0, 500)), step('On', near(0, 600)), step('Back', near(0, 700))] };
  const pack = packOf(dash, walk);
  const hear = (engine) => {
    const said = [];
    engine.on('step', ({ entry, done, gap }) => said.push([entry.id, done, gap]));
    engine.on('found', ({ entry, took }) => said.push(['found', entry.id, took ?? null]));
    engine.on('again', ({ entry, took, better }) => said.push(['again', entry.id, took, better]));
    engine.on('lapse', ({ entry }) => said.push(['lapse', entry.id]));
    return said;
  };
  const tick = (e, x, z, seconds) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) e.update(0.1, at(x, z)); };
  /** From a standing start on the mark, with so long from each step to the next. */
  const run = (e, legs) => {
    tick(e, 0, 0, 1.2);
    legs.forEach((leg, i) => {
      tick(e, 50 + i * 100, 0, leg - 0.1);
      tick(e, 100 + i * 100, 0, 0.1);
    });
  };
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = hear(engine);
  assert.deepEqual(engine.splits, {});

  // The first run: nothing to go by, so nothing's said of how it stands. It's the best, and its times are kept with it.
  run(engine, [4, 5, 6]);
  assert.deepEqual(said, [['dash', 1, null], ['dash', 2, null], ['dash', 3, null], ['found', 'dash', 15]]);
  assert.deepEqual([engine.best, engine.splits], [{ dash: 15 }, { dash: [0, 4, 9, 15] }]);
  assert.deepEqual([store.load().best, store.load().splits], [{ dash: 15 }, { dash: [0, 4, 9, 15] }]);

  // Again: a second down at the first step, and still a second down at the second; then made up, and more, by the end. The
  // mark says nothing (the clock hasn't started), and the end has its own word. A better run: its times are the ones kept now.
  said.length = 0;
  run(engine, [5, 5, 4]);
  assert.deepEqual(said, [['dash', 1, null], ['dash', 2, 1], ['dash', 3, 1], ['again', 'dash', 14, true]]);
  assert.deepEqual([engine.best, engine.splits, store.load().splits], [{ dash: 14 }, { dash: [0, 5, 10, 14] }, { dash: [0, 5, 10, 14] }]);

  // Again: a second up at the first, level at the second, and well down by the end. No better: what's kept is as it was.
  said.length = 0;
  run(engine, [4, 6, 9]);
  assert.deepEqual(said, [['dash', 1, null], ['dash', 2, -1], ['dash', 3, 0], ['again', 'dash', 19, false]]);
  assert.deepEqual([engine.best, engine.splits, store.load().splits], [{ dash: 14 }, { dash: [0, 5, 10, 14] }, { dash: [0, 5, 10, 14] }]);

  // Back to the mark part way round is starting again: the clock is from nought, and so is how the run stands.
  said.length = 0;
  tick(engine, 0, 0, 1.2);
  tick(engine, 50, 0, 7.9);
  tick(engine, 100, 0, 0.1);
  assert.deepEqual(said, [['dash', 1, null], ['dash', 2, 3]]);
  tick(engine, 0, 0, 1.2);
  tick(engine, 50, 0, 3.4);
  tick(engine, 100, 0, 0.1);
  assert.deepEqual(said.slice(2), [['dash', 2, -1.5]]);
  // Out of time: that's said, and the next run is told how it stands from its own start.
  engine.pass(100);
  tick(engine, 150, 0, 0.1);
  assert.deepEqual(said.slice(3), [['lapse', 'dash']]);
  said.length = 0;
  run(engine, [5.5, 5, 5]);
  assert.deepEqual(said, [['dash', 1, null], ['dash', 2, 0.5], ['dash', 3, 0.5], ['again', 'dash', 15.5, false]]);

  // A mission that isn't against the clock has nothing of the kind, done once or not.
  said.length = 0;
  for (const z of [500, 600, 700]) tick(engine, 0, z, 0.1);
  assert.deepEqual(said, [['walk', 1, null], ['walk', 2, null], ['found', 'walk', null]]);
  assert.deepEqual(Object.keys(engine.splits), ['dash']);

  // The next visit has them: the first step of a run there is told how it stands.
  const next = new Engine(pack, { store });
  const then = hear(next);
  assert.deepEqual(next.splits, { dash: [0, 5, 10, 14] });
  run(next, [4.5, 5, 4]);
  assert.deepEqual(then, [['dash', 1, null], ['dash', 2, -0.5], ['dash', 3, -0.5], ['again', 'dash', 13.5, true]]);
  assert.deepEqual(store.load().splits, { dash: [0, 4.5, 9.5, 13.5] });
  // Forgotten, the race has no best and no run to go by.
  next.reset(['dash']);
  assert.deepEqual([next.best, next.splits, store.load().best ?? null, store.load().splits ?? null], [{}, {}, null, null]);

  // A best that was kept before its run's times were: nothing to go by until it's bettered, and then there is.
  {
    const old = memoryStore({ v: 1, found: { dash: 1 }, parts: {}, best: { dash: 15 } });
    const e = new Engine(pack, { store: old });
    const heard = hear(e);
    assert.deepEqual(e.splits, {});
    run(e, [6, 6, 6]);
    assert.deepEqual([heard, e.splits], [[['dash', 1, null], ['dash', 2, null], ['dash', 3, null], ['again', 'dash', 18, false]], {}]);
    heard.length = 0;
    run(e, [4, 4, 4]);
    assert.deepEqual([heard.at(-1), e.splits, old.load().splits], [['again', 'dash', 12, true], { dash: [0, 4, 8, 12] }, { dash: [0, 4, 8, 12] }]);
    heard.length = 0;
    run(e, [5, 4, 4]);
    assert.deepEqual(heard.slice(1, 3), [['dash', 2, 1], ['dash', 3, 1]]);
  }
  // Times that aren't that race's best run aren't gone by: too few of them, not ending in its best, or something else's.
  for (const splits of [{ dash: [0, 15] }, { dash: [0, 4, 9, 14.9] }, { dash: [0, 4, 9, 15, 15] }, { walk: [0, 4, 15] }, { 'nothing-of-the-kind': [0, 4, 9, 15] }]) {
    const e = new Engine(pack, { store: memoryStore({ v: 1, found: { dash: 1 }, parts: {}, best: { dash: 15, walk: 15, 'nothing-of-the-kind': 15 }, splits }) });
    const heard = hear(e);
    assert.deepEqual(e.splits, {}, JSON.stringify(splits));
    run(e, [6, 6, 6]);
    assert.ok(heard.filter((x) => x[0] === 'dash').every((x) => x[2] === null), JSON.stringify(splits));
  }
});

test('the race under way says how it stands to its best run, as of the step it last reached: for the tracker to keep, whatever became of the step’s toast', () => {
  const step = (title, trigger) => ({ title, trigger });
  const dash = { id: 'dash', kind: 'mission', title: 'The Dash', order: 'sequence', within: 60, again: true, steps: [step('Off', near(0, 0, 5, { dwell: 1, still: true })), step('First', near(100, 0)), step('Second', near(200, 0)), step('Home', near(300, 0))] };
  const walk = { id: 'walk', kind: 'mission', title: 'A Walk', order: 'sequence', steps: [step('Out', near(0, 500)), step('Back', near(0, 600))] };
  const engine = new Engine(packOf(dash, walk), { store: memoryStore() });
  const gaps = [];
  engine.on('step', ({ entry, gap }) => entry.id === 'dash' && gaps.push(gap));
  const tick = (x, z, seconds) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) engine.update(0.1, at(x, z)); };
  const leg = (i, seconds) => {
    tick(50 + i * 100, 0, seconds - 0.1);
    tick(100 + i * 100, 0, 0.1);
  };
  assert.equal(engine.pace(), null);
  // The first run: a clock, and nothing to stand to.
  tick(0, 0, 1.2);
  leg(0, 4);
  assert.deepEqual([engine.clock()?.id, engine.pace()], ['dash', null]);
  leg(1, 5);
  leg(2, 6);
  assert.deepEqual([engine.has('dash'), engine.splits.dash, engine.pace()], [true, [0, 4, 9, 15], null]);
  // Run again. On the mark the clock's up and hasn't started: nothing to say.
  tick(0, 0, 1.2);
  assert.deepEqual([engine.clock()?.again, engine.pace()], [true, null]);
  // Off it and not yet at a step: still nothing. At the first step, a second behind: and it stays so all the way to the next.
  tick(50, 0, 4.9);
  assert.equal(engine.pace(), null);
  tick(100, 0, 0.1);
  assert.deepEqual(engine.pace(), { id: 'dash', gap: 1 });
  tick(150, 0, 2);
  assert.deepEqual(engine.pace(), { id: 'dash', gap: 1 });
  // At the second, half a second ahead: it's that now. It's what each step said as it was reached.
  tick(150, 0, 1.4);
  tick(200, 0, 0.1);
  assert.deepEqual(engine.pace(), { id: 'dash', gap: -0.5 });
  assert.deepEqual(gaps.slice(-2), [1, -0.5]);
  // Another mission chosen has the line, and the race's clock isn't the one that's under way: nothing's said.
  engine.follow('walk');
  assert.deepEqual([engine.current().id, engine.pace()], ['dash', { id: 'dash', gap: -0.5 }], 'a race with its clock up keeps the line from what’s chosen');
  engine.follow(null);
  // Back to the mark is starting again: nothing to say until a step's reached.
  tick(0, 0, 1.2);
  assert.equal(engine.pace(), null);
  leg(0, 5);
  assert.deepEqual(engine.pace(), { id: 'dash', gap: 1 });
  // Done (and a better run, as it happens): no race under way, and nothing to say.
  leg(1, 5);
  leg(2, 3);
  assert.deepEqual([engine.clock(), engine.pace(), engine.best.dash, engine.splits.dash], [null, null, 13, [0, 5, 10, 13]]);
  // The next run is told how it stands to that one: level, at the first step. Out of time, there's nothing to say.
  tick(0, 0, 1.2);
  leg(0, 5);
  assert.deepEqual(engine.pace(), { id: 'dash', gap: 0 });
  engine.pass(100);
  tick(150, 0, 0.1);
  assert.equal(engine.pace(), null);
  // A walk that's under way has no clock, and no pace.
  tick(0, 500, 0.1);
  assert.deepEqual([engine.current().id, engine.pace()], ['walk', null]);
});

test('in the game: the screen is given a way to ask how the race under way stands, and it answers as the Engine does', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf({ id: 'dash', kind: 'mission', title: 'The Dash', order: 'sequence', within: 60, again: true, steps: [step('Off', near(0, 0, 5, { dwell: 1, still: true })), step('First', near(100, 0)), step('Home', near(200, 0))] });
  const { game, walk, Hud, env } = world();
  let asked = null;
  class Showing extends Hud {
    constructor(root, opts) {
      super(root, opts);
      asked = opts;
    }
    again() {}
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  const stay = (x, z, seconds) => {
    Object.assign(walk.pos, { x, z });
    run(m, seconds);
  };
  stay(0, 0, 1.3);
  assert.equal(typeof asked.pace, 'function');
  assert.equal(asked.pace(), null);
  stay(50, 0, 4);
  stay(100, 0, 0.2);
  stay(150, 0, 4);
  stay(200, 0, 0.2);
  assert.ok(m.engine.has('dash'));
  // Run again, slower to the first step: the screen's answered with how far behind, as the Engine has it.
  stay(0, 0, 1.3);
  stay(50, 0, 6);
  stay(100, 0, 0.2);
  const now = asked.pace();
  assert.deepEqual(now, m.engine.pace());
  assert.ok(now.id === 'dash' && now.gap > 1.5 && now.gap < 2.5, JSON.stringify(now));
});

test('what is kept: a best run’s times beside its time, as a short list of numbers from nought that never go back; and nothing else', () => {
  const base = { v: 1, found: { lap: 12 }, parts: {}, best: { lap: 69.4 } };
  const whole = { ...base, splits: { lap: [0, 20.1, 41, 69.4] } };
  assert.deepEqual(memoryStore(whole).load(), whole);
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, v) };
  localStore('norfolk', storage).save(whole);
  assert.deepEqual(localStore('norfolk', storage).load(), whole);
  // Only what's the right shape is taken back: and only for a race that has a best time to go with it.
  for (const bad of [[20.1, 41, 69.4], [0], [0, 41, 20.1, 69.4], [0, '20', 69.4], [0, null, 69.4], [0, Infinity], [0, -1, 5], 'fast', 69.4, { 0: 0, 1: 5 }, Array.from({ length: 17 }, (_, i) => i)]) {
    assert.deepEqual(memoryStore({ ...base, splits: { lap: bad } }).load(), base, JSON.stringify(bad));
  }
  assert.deepEqual(memoryStore({ ...base, splits: { lap: [0, 20.1, 69.4], other: [0, 5, 9] } }).load(), { ...base, splits: { lap: [0, 20.1, 69.4] } });
  assert.deepEqual(memoryStore({ ...base, splits: [[0, 1, 2]] }).load(), base);
  assert.deepEqual(memoryStore({ v: 1, found: {}, parts: {}, splits: { lap: [0, 5, 9] } }).load(), { v: 1, found: {}, parts: {} });
  // (What's taken back is a copy: the list that was given isn't the one that's kept.)
  const given = [0, 5, 9];
  const store = memoryStore({ ...base, splits: { lap: given } });
  given.push(1);
  assert.deepEqual(store.load().splits, { lap: [0, 5, 9] });
});

test('how a run stands to the best is said in a few words: how far ahead or behind, to the tenth, or level', () => {
  assert.deepEqual(pace(-0.8), { is: 'ahead', says: '0.8 s ahead of your best', short: '−0.8 s' });
  assert.deepEqual(pace(1.2), { is: 'behind', says: '1.2 s behind your best', short: '+1.2 s' });
  assert.deepEqual(pace(12), { is: 'behind', says: '12.0 s behind your best', short: '+12.0 s' });
  assert.deepEqual(pace(0), { is: 'level', says: 'Level with your best', short: 'level' });
  // (In short, for beside a clock: a sign and the seconds, and never so long as to crowd a step's name off its line.)
  for (const gap of [-59.9, 59.9, 0.04, -123.4]) assert.ok(pace(gap).short.length <= 8, pace(gap).short);
  // (Less than the tenth that's said is level: "0.0 s ahead" is no way to put it.)
  assert.deepEqual([pace(0.04).is, pace(-0.04).is, pace(0.06).says], ['level', 'level', '0.1 s behind your best']);
  for (const none of [null, undefined, NaN, Infinity, '1.2', {}]) assert.equal(pace(none), null, String(none));
  // What's said is ours to keep to the rules (the seconds apart, which are nobody's words): short, and no place or name in it.
  assert.deepEqual(Object.keys(PACE), ['ahead', 'behind', 'level']);
  for (const text of Object.values(PACE)) {
    const words = text.replace('{by} s', 'a little');
    assert.deepEqual(lint(words), [], text);
    assert.ok(checked(words).ok, text);
    assert.ok(text.replace('{by}', '59.9').length <= LIMITS.note, text);
  }
});

test('in the game: the screen is told how a race run again stands to its best at each step, and nothing of the kind for any other step', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    { id: 'dash', kind: 'mission', title: 'The Dash', order: 'sequence', within: 60, again: true, steps: [step('Off', near(0, 0, 5, { dwell: 1, still: true })), step('First', near(100, 0)), step('Home', near(200, 0))] },
    { id: 'walk', kind: 'mission', title: 'A Walk', order: 'sequence', steps: [step('Out', near(0, 500)), step('Back', near(0, 600))] },
  );
  const { game, walk, Hud, env } = world();
  const steps = [];
  class Showing extends Hud {
    step(entry, done, total, title, current, gap) { steps.push([entry.id, done, title, gap]); }
    again() {}
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  const stay = (x, z, seconds) => {
    Object.assign(walk.pos, { x, z });
    run(m, seconds);
  };
  const dash = (leg) => {
    stay(0, 0, 1.3);
    stay(50, 0, leg);
    stay(100, 0, 0.2);
    stay(150, 0, leg);
    stay(200, 0, 0.2);
  };
  dash(4);
  assert.deepEqual(steps, [['dash', 1, 'Off', null], ['dash', 2, 'First', null]]);
  assert.ok(m.engine.has('dash') && m.engine.splits.dash?.length === 3);
  // Run again, slower: the step that's reached is told how far behind, as the Engine has it.
  steps.length = 0;
  dash(6);
  assert.deepEqual(steps.map((x) => x.slice(0, 3)), [['dash', 1, 'Off'], ['dash', 2, 'First']]);
  assert.equal(steps[0][3], null);
  assert.ok(steps[1][3] > 1.5 && steps[1][3] < 2.5, String(steps[1][3]));
  // A walk's step has none.
  steps.length = 0;
  stay(0, 500, 0.2);
  assert.deepEqual(steps, [['walk', 1, 'Out', null]]);
  // A screen that takes no notice of it is none the worse.
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  Object.assign(plain.walk.pos, { x: 0, z: 0 });
  assert.doesNotThrow(() => run(quiet, 1.3));
});

test('a race that does not say so is run once; one found before times were kept has its first on its next run', () => {
  const step = (title, trigger) => ({ title, trigger });
  const steps = [step('Off', near(0, 0, 5, { dwell: 1, still: true })), step('Half way', near(50, 0)), step('Home', near(0, 0, 10))];
  const pack = packOf(
    { id: 'once', kind: 'mission', title: 'Once', order: 'sequence', within: 30, steps },
    { id: 'lap', kind: 'mission', title: 'Lap', order: 'sequence', within: 30, again: true, after: ['once'], steps },
    { id: 'dash', kind: 'egg', title: 'Dash', trigger: { type: 'sequence', within: 20, of: [near(300, 0, 5, { dwell: 1, still: true }), near(340, 0)] } },
  );
  const run = (engine, x0 = 0) => { for (const [x, seconds] of [[x0, 1.2], [x0 + 25, 3.9], [x0 + 50, 0.1], [x0 + 25, 3.9], [x0, 0.1]]) for (let t = 0; t < seconds - 1e-9; t += 0.1) engine.update(0.1, at(x, 0)); };
  const engine = new Engine(pack);
  const said = [];
  for (const name of ['found', 'step', 'again', 'lapse']) engine.on(name, ({ entry, took }) => said.push(`${name} ${entry.id}${took === undefined || took === null ? '' : ` ${took}`}`));
  // Once is found, with its time; and that's the end of it: run again, it's Lap that's run, for the first time.
  run(engine);
  assert.deepEqual(said, ['step once', 'step once', 'found once 8']);
  assert.deepEqual([engine.journal()[0].best, engine.journal()[0].again], [8, false]);
  said.length = 0;
  run(engine);
  assert.deepEqual(said, ['step lap', 'step lap', 'found lap 8']);
  said.length = 0;
  run(engine);
  assert.deepEqual(said, ['step lap', 'step lap', 'again lap 8']);
  assert.equal(engine.current(), null);
  // An Easter egg against the clock has a time, too, and is found once.
  said.length = 0;
  for (const [x, seconds] of [[300, 1.2], [320, 2.9], [340, 0.1]]) for (let t = 0; t < seconds - 1e-9; t += 0.1) engine.update(0.1, at(x, 0));
  assert.deepEqual(said, ['found dash 3']);
  assert.deepEqual([engine.best.dash, engine.journal()[2].best, engine.journal()[2].again], [3, 3, false]);
  // What isn't a race has no time.
  const plain = new Engine(packOf(find('dome', near(0, 0)), { id: 'walk', kind: 'mission', title: 'Walk', order: 'sequence', steps: [step('One', near(100, 0)), step('Two', near(200, 0))] }));
  const tooks = [];
  plain.on('found', ({ entry, took }) => tooks.push([entry.id, took]));
  for (const x of [0, 100, 200]) plain.update(0.1, at(x, 0));
  assert.deepEqual([tooks, plain.best], [[['dome', null], ['walk', null]], {}]);

  // Found on an earlier visit, before times were kept: it has none, and can be run again; its first time on record is a better one.
  const old = new Engine(pack, { store: memoryStore({ v: 1, found: { once: 1, lap: 1 }, parts: {} }) });
  assert.deepEqual([old.best, old.journal()[1].best, old.journal()[1].again], [{}, null, true]);
  const first = [];
  old.on('again', (e) => first.push([e.took, e.best, e.was, e.better]));
  run(old);
  assert.deepEqual(first, [[8, 8, null, true]]);
});

test('a mission can be followed before any of it is done: it has the tracker and the way, and keeps them while others get further', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    { id: 'walk', kind: 'mission', title: 'The Walk', order: 'sequence', steps: [step('Out', near(100, 0)), step('Further', near(200, 0))] },
    { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [step('One', near(0, 50)), step('Two', near(0, 100))] },
    { id: 'later', kind: 'mission', title: 'Later', after: ['walk'], steps: [step('A', near(-100, 0)), step('B', near(-200, 0))] },
    { id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 30, steps: [step('Off', near(300, 0, 5, { dwell: 1, still: true })), step('Home', near(350, 0))] },
    find('dome', near(500, 500)),
    { id: 'egg', kind: 'egg', title: 'Egg', trigger: near(-500, -500) },
  );
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = [];
  engine.on('step', ({ entry, done, total }) => said.push(`step ${entry.id} ${done}/${total}`));
  engine.on('found', ({ entry }) => said.push(`found ${entry.id}`));
  const tick = (x, z, seconds = 0.2) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) engine.update(0.1, at(x, z)); };
  const rows = () => Object.fromEntries(engine.journal().map((r) => [r.id, [r.follow, r.followed]]));
  const WALK0 = { id: 'walk', title: 'The Walk', done: 0, total: 2 };
  const ROUNDS1 = { id: 'rounds', title: 'Rounds', done: 1, total: 2 };
  tick(600, 600);
  assert.deepEqual([engine.chosen, engine.current(), engine.way()], [null, null, null]);
  // A mission that isn't done and whose turn has come can be followed; nothing else.
  assert.deepEqual(rows(), { walk: [true, false], rounds: [true, false], later: [false, false], race: [true, false], dome: [false, false], egg: [false, false] });

  // Followed, it's under way with nothing of it done, and its first step is pointed at. (Whoever keeps a copy is told.)
  const before = engine.rev;
  assert.equal(engine.follow('walk'), true);
  assert.ok(engine.rev > before);
  assert.deepEqual([engine.chosen, engine.current()], ['walk', WALK0]);
  assert.deepEqual([engine.way().id, engine.way().x, engine.way().z, engine.clock()], ['walk', 100, 0, null]);
  assert.deepEqual([rows().walk, rows().rounds], [[true, true], [true, false]]);
  const same = engine.rev;
  assert.equal(engine.follow('walk'), true);
  assert.equal(engine.rev, same);
  // Another mission gets further: it's said, and it's still the walk that's under way.
  tick(0, 50);
  assert.deepEqual(said, ['step rounds 1/2']);
  assert.deepEqual(engine.current(), WALK0);
  assert.equal(engine.way().x, 100);
  // Let go of, it's the one that got somewhere that's under way; taken up again, it's the walk.
  assert.equal(engine.follow(null), false);
  assert.deepEqual([engine.chosen, engine.current()], [null, ROUNDS1]);
  assert.equal(engine.follow('walk'), true);
  // A race on its marks has its clock up, and comes first for as long as it has: then it's the walk again.
  tick(300, 0, 1.2);
  assert.deepEqual([engine.current(), engine.clock()?.id, engine.chosen], [{ id: 'race', title: 'The Race', done: 1, total: 2 }, 'race', 'walk']);
  tick(600, 600, 31);
  assert.deepEqual([engine.current(), engine.clock()], [WALK0, null]);
  // Its own steps are counted as ever, and the way moves on.
  tick(100, 0);
  assert.deepEqual([engine.current(), engine.way().x], [{ ...WALK0, done: 1 }, 200]);
  // Done, it's nobody's choice any more. What waited on it follows on: it has the tracker unasked, and its row says so.
  said.length = 0;
  tick(200, 0);
  assert.deepEqual(said, ['found walk']);
  assert.deepEqual([engine.chosen, engine.sequel, engine.current()], [null, 'later', { id: 'later', title: 'Later', done: 0, total: 2 }]);
  assert.deepEqual([rows().walk, rows().later], [[false, false], [true, true]]);

  // Asking for what can't be followed (it's done, it isn't a mission, there's no such thing) is asking for none.
  for (const id of ['walk', 'dome', 'egg', 'nothing-of-the-kind']) {
    assert.equal(engine.follow('later'), true);
    assert.equal(engine.follow(id), false, id);
    assert.equal(engine.chosen, null, id);
  }
  // (None is none: what followed on is let go of with it, and the tracker's the furthest along again.)
  assert.deepEqual([engine.sequel, engine.current()], [null, ROUNDS1]);
  // …and so is asking for one whose turn hasn't come.
  const fresh = new Engine(pack);
  assert.deepEqual([fresh.follow('later'), fresh.chosen, fresh.current()], [false, null, null]);
  // Forgetting: it stays chosen if it still can be, and not if its turn has gone again.
  engine.follow('later');
  engine.reset(['dome']);
  assert.deepEqual([engine.chosen, engine.current()], ['later', { id: 'later', title: 'Later', done: 0, total: 2 }]);
  engine.reset(['walk']);
  assert.deepEqual([engine.chosen, engine.current()?.id], [null, 'rounds']);
  engine.follow('rounds');
  engine.reset();
  assert.deepEqual([engine.chosen, engine.current()], ['rounds', { id: 'rounds', title: 'Rounds', done: 0, total: 2 }]);
  // It's kept, as its id and nothing more: the next visit follows the same.
  tick(0, 50);
  const kept = store.load();
  assert.deepEqual(Object.keys(kept).sort(), ['follow', 'found', 'going', 'parts', 'v']);
  assert.deepEqual([kept.follow, kept.going], ['rounds', 'rounds']);
  const next = new Engine(pack, { store });
  assert.deepEqual([next.chosen, next.current()], ['rounds', ROUNDS1]);
});

test('what is kept: whose the line is, an id each, there only if there is one; and nothing that is not an id', () => {
  const whole = { v: 1, found: { dome: 12 }, parts: {}, follow: 'rounds', going: 'the-walk', sequel: 'later-2' };
  assert.deepEqual(memoryStore(whole).load(), whole);
  // Anything that a pack couldn't have called something is as good as nothing: not words, not a list, not markup.
  for (const bad of [7, null, true, '', 'Not An Id', 'two words', '<b>rounds</b>', 'rounds;', '-rounds', 'x'.repeat(81), ['rounds'], { id: 'rounds' }]) {
    const kept = memoryStore({ v: 1, found: {}, parts: {}, follow: bad, going: bad, sequel: bad }).load();
    assert.deepEqual(Object.keys(kept).sort(), ['found', 'parts', 'v'], JSON.stringify(bad));
  }
  // …each by itself: one that's sound is kept beside one that isn't.
  assert.deepEqual(memoryStore({ v: 1, found: {}, parts: {}, follow: 'rounds', going: 9, sequel: 'x y' }).load(), { v: 1, found: {}, parts: {}, follow: 'rounds' });
  // In the browser's own keeping it's the same: the ids, and nothing else beside what was there before.
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, v) };
  localStore('norfolk', storage).save(whole);
  assert.deepEqual(JSON.parse(box.get('missions:norfolk')), whole);
  assert.deepEqual(localStore('norfolk', storage).load(), whole);
  box.set('missions:norfolk', '{"v":1,"found":{},"parts":{},"follow":"A Name","going":["x"],"sequel":"later"}');
  assert.deepEqual(localStore('norfolk', storage).load(), { v: 1, found: {}, parts: {}, sequel: 'later' });
});

test('the next visit begins where the last one left off: the mission that was chosen, or the one that last got somewhere, or the one that follows on', () => {
  const three = (id, x, more = {}) => ({ id, kind: 'mission', title: `Mission ${id}`, steps: ['One', 'Two', 'Three'].map((title, i) => ({ title, trigger: near(x, i * 50) })), ...more });
  const pack = packOf(
    find('dome', near(500, 500)),
    three('far', 0),
    three('last', 100),
    three('asked', 200),
    three('gated', 300, { after: ['dome'] }),
    { id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 30, steps: ['Off', 'Round', 'Home'].map((title, i) => ({ title, trigger: near(400, i * 50) })) },
  );
  const now = (id, done) => ({ id, title: `Mission ${id}`, done, total: 3 });
  const kept = (store) => (({ follow = null, going = null, sequel = null }) => [follow, going, sequel])(store.load() ?? {});
  const tick = (engine, x, z) => engine.update(0.1, at(x, z));

  // One mission is furthest along; another is the one that last got somewhere, and has the line.
  const store = memoryStore();
  const first = new Engine(pack, { store });
  tick(first, 900, 900);
  assert.equal(store.load(), null, 'a visit that does nothing keeps nothing');
  tick(first, 0, 0);
  tick(first, 0, 50);
  tick(first, 100, 0);
  assert.deepEqual([first.current(), kept(store)], [now('last', 1), [null, 'last', null]]);
  // The next visit: the line is that one's still, and not the one that's furthest along.
  const second = new Engine(pack, { store });
  assert.deepEqual([second.current(), second.chosen, second.sequel], [now('last', 1), null, null]);
  // One that's asked for is kept as it's asked: nothing has to happen first.
  assert.equal(second.follow('asked'), true);
  assert.deepEqual(kept(store), ['asked', 'last', null]);
  const third = new Engine(pack, { store });
  assert.deepEqual([third.chosen, third.current()], ['asked', now('asked', 0)]);
  assert.equal(third.journal().find((r) => r.id === 'asked').followed, true);
  // (The way is to the nearest of its steps, as ever.)
  assert.deepEqual(third.way(at(200, -60)), { id: 'asked', x: 200, z: 0, r: 5, facing: null });
  // Let go of, that's kept too: the visit after has the one that last got somewhere again.
  third.follow(null);
  assert.deepEqual(kept(store), [null, 'last', null]);
  const fourth = new Engine(pack, { store });
  assert.deepEqual([fourth.chosen, fourth.current()], [null, now('last', 1)]);
  // Asked for again and then done: it's let go of, and nothing of it is kept but that it's found.
  fourth.follow('asked');
  for (const z of [0, 50, 100]) tick(fourth, 200, z);
  assert.ok(fourth.has('asked'));
  assert.deepEqual([kept(store), new Engine(pack, { store }).current()], [[null, null, null], now('far', 2)]);

  // What follows on from the last thing found is kept: the next visit has it under way, unasked, with none of it done.
  {
    const store = memoryStore();
    const one = new Engine(pack, { store });
    tick(one, 500, 500);
    assert.deepEqual([one.current(), kept(store)], [now('gated', 0), [null, null, 'gated']]);
    const two = new Engine(pack, { store });
    assert.deepEqual([two.sequel, two.chosen, two.current(), two.journal().find((r) => r.id === 'gated').followed], ['gated', null, now('gated', 0), true]);
    // Let go of on that visit, it's gone from the one after.
    two.follow(null);
    assert.deepEqual([kept(store), new Engine(pack, { store }).current()], [[null, null, null], null]);
  }

  // A race's run isn't kept, so neither is the line it had: it starts again, and the line is whatever it would have been.
  {
    const store = memoryStore();
    const one = new Engine(pack, { store });
    tick(one, 0, 0);
    tick(one, 400, 0);
    tick(one, 400, 50);
    assert.deepEqual([one.current().id, one.current().done, kept(store)], ['race', 2, [null, 'race', null]]);
    // Run out of time, it gives the line up there and then, and that's kept.
    one.pass(40);
    tick(one, 900, 900);
    assert.deepEqual([one.current(), kept(store)], [now('far', 1), [null, null, null]]);
    // Off again, and the visit ends with it part run: the next begins with it not begun, and the line whatever it would have been.
    tick(one, 400, 0);
    tick(one, 400, 50);
    assert.deepEqual([one.current().id, kept(store)], ['race', [null, 'race', null]]);
    const two = new Engine(pack, { store });
    assert.deepEqual([two._going, two.current()], [null, now('far', 1)]);
    // (…and what's kept is put right at the first asking.)
    tick(two, 900, 900);
    assert.deepEqual(kept(store), [null, null, null]);
  }

  // What can't be taken back isn't: something that isn't in the pack, or isn't a mission, or is done, or whose turn hasn't come; and a
  // mission said to have got somewhere that has nothing done.
  for (const [line, found] of [
    [{ follow: 'nothing-of-the-kind', going: 'nothing-of-the-kind', sequel: 'nothing-of-the-kind' }, {}],
    [{ follow: 'dome', going: 'dome', sequel: 'dome' }, {}],
    [{ follow: 'gated', going: 'gated', sequel: 'gated' }, {}],
    [{ follow: 'far', going: 'far', sequel: 'far' }, { far: 5 }],
    [{ going: 'far' }, {}],
  ]) {
    const store = memoryStore({ v: 1, found, parts: {}, ...line });
    const engine = new Engine(pack, { store });
    assert.deepEqual([engine.chosen, engine._going, engine.sequel, engine.current()], [null, null, null, null], JSON.stringify(line));
    tick(engine, 900, 900);
    assert.deepEqual(kept(store), [null, null, null], JSON.stringify(line));
  }
  // Forgetting everything forgets whose the line was, but for one that's been asked for and still can be.
  {
    const store = memoryStore();
    const engine = new Engine(pack, { store });
    tick(engine, 500, 500);
    tick(engine, 0, 0);
    engine.follow('last');
    assert.deepEqual(kept(store), ['last', 'far', 'gated']);
    engine.reset();
    assert.deepEqual([kept(store), new Engine(pack, { store }).current()], [['last', null, null], now('last', 0)]);
  }
});

test('in the game: a visit begins with the mission the last one was following, on the tracker and in the list, with nothing asked again', () => {
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [{ title: 'One', trigger: near(50, 0) }, { title: 'Two', trigger: near(90, 0) }] },
    { id: 'walk', kind: 'mission', title: 'The Walk', steps: [{ title: 'Out', trigger: near(0, 200) }, { title: 'Back', trigger: near(0, 260) }] },
  );
  const store = memoryStore();
  const visit = () => {
    const { game, walk, Hud, env } = world();
    const shown = [];
    class Showing extends Hud {
      tally(tally, current) { shown.push(current?.id ?? null); }
    }
    const m = new Missions(game, pack, { Hud: Showing, store, env, grace: 0 });
    run(m, 0.2);
    return { m, walk, shown };
  };
  // One visit: a step of one mission, and then the other is followed.
  const one = visit();
  Object.assign(one.walk.pos, { x: 50, z: 0 });
  run(one.m, 0.2);
  assert.equal(one.m.state.current.id, 'rounds');
  assert.equal(one.m.follow('walk'), true);
  assert.deepEqual([one.m.state.following, one.m.state.current], ['walk', { id: 'walk', title: 'The Walk', done: 0, total: 2 }]);
  one.m.destroy();
  // The next: it's followed from the first the screen is told, and the list has it lit.
  const two = visit();
  assert.deepEqual([two.m.state.following, two.m.state.current], ['walk', { id: 'walk', title: 'The Walk', done: 0, total: 2 }]);
  assert.ok(two.shown.length >= 1 && two.shown.every((id) => id === 'walk'), two.shown.join());
  assert.equal(two.m.engine.journal().find((r) => r.id === 'walk').followed, true);
  // Let go of there, the line is the one that last got somewhere; and so it is on the visit after.
  two.m.follow(null);
  assert.deepEqual([two.m.state.following, two.m.state.current.id], [null, 'rounds']);
  two.m.destroy();
  const three = visit();
  assert.deepEqual([three.m.state.following, three.m.state.current], [null, { id: 'rounds', title: 'Rounds', done: 1, total: 2 }]);
  three.m.destroy();
});

test('a trigger that has to be held says how long it has to go, while its clock is running, and nothing otherwise', () => {
  const none = () => false;
  const close = (a, b) => Math.abs(a - b) < 1e-9;
  // In the place and standing still: the clock runs, and what's left of it is said. Moving, or out of it, it's no wait at all.
  const still = compile({ type: 'near', at: [0, 0], r: 5, dwell: 2, still: true }, 't');
  assert.equal(still.wait(), null);
  assert.equal(still.test(at(0, 0), 0.5, none), false);
  assert.ok(close(still.wait(), 1.5));
  still.test(at(0, 0), 0.75, none);
  assert.ok(close(still.wait(), 0.75));
  still.test(at(0, 0, { speed: 3 }), 0.1, none);
  assert.equal(still.wait(), null);
  still.test(at(0, 0), 0.5, none);
  still.test(at(9, 0), 0.1, none);
  assert.equal(still.wait(), null);
  // Held to the end it's happened, with nothing left; and rested, it's as it began.
  still.test(at(0, 0), 1, none);
  assert.equal(still.test(at(0, 0), 1, none), true);
  assert.equal(still.wait(), 0);
  still.rest();
  assert.equal(still.wait(), null);
  // A view counts only while the eye is turned the right way.
  const seen = compile({ type: 'near', at: [0, 0], r: 5, facing: [100, 0], arc: 25, dwell: 2, still: true }, 't');
  seen.test(eyed(0, 0, 100, 0, { off: 90 }), 0.5, none);
  assert.equal(seen.wait(), null);
  seen.test(eyed(0, 0, 100, 0), 0.5, none);
  assert.ok(close(seen.wait(), 1.5));
  // One that takes no time is never waited for; nor is a spot, a zone, or anything found.
  for (const spec of [{ type: 'near', at: [0, 0], r: 5 }, { type: 'near', at: [0, 0], r: 5, still: true }, { type: 'interact', at: [0, 0], r: 1.4, label: 'Look' }, { type: 'zone', id: 'here' }, { type: 'found', kind: 'discovery' }]) {
    const n = compile(spec, 't');
    n.test(at(0, 0, { zone: 'here' }), 0.5, none);
    assert.equal(n.wait(), null, spec.type);
  }
  // In order, it's the one that's due. In any order, or any one of several, whichever is nearest to done.
  const held = (x, dwell) => ({ type: 'near', at: [x, 0], r: 5, dwell, still: true });
  const order = compile({ type: 'sequence', of: [held(0, 1), held(100, 3)] }, 't');
  order.test(at(100, 0), 0.5, none);
  assert.equal(order.wait(), null);
  order.test(at(0, 0), 0.25, none);
  assert.ok(close(order.wait(), 0.75));
  order.test(at(0, 0), 1, none);
  order.test(at(100, 0), 1, none);
  assert.ok(close(order.wait(), 2));
  const every = compile({ type: 'all', of: [held(0, 2), { type: 'area', box: [-10, -10, 10, 10], dwell: 5 }] }, 't');
  every.test(at(0, 0), 0.5, none);
  assert.ok(close(every.wait(), 1.5));
  every.test(at(0, 0), 2, none);
  assert.ok(close(every.wait(), 2.5), 'the one that is done is no longer waited for');
  const either = compile({ type: 'any', of: [held(0, 4), held(0, 3)] }, 't');
  either.test(at(0, 0), 1, none);
  assert.ok(close(either.wait(), 2));
  // What waits on other entries is held for by them: those it names that aren't found yet, by way of whoever knows them.
  const waits = compile({ type: 'found', ids: ['one', 'two'] }, 't');
  const ctx = (found) => ({ has: (id) => found.includes(id), of: (id) => ({ one: still, two: order })[id] ?? null });
  still.test(at(0, 0), 0.5, none);
  assert.ok(close(waits.wait(ctx([])), 1.5));
  assert.ok(close(waits.wait(ctx(['one'])), 2));
  assert.equal(waits.wait(ctx(['one', 'two'])), null);
  assert.equal(waits.wait(), null);
});

test('the mission under way says how long its next step has still to be held: a view looked at, a race stood ready for; and a place being made for says the same', () => {
  const step = (title, trigger) => ({ title, trigger });
  const VIEW = near(0, -200, 10, { facing: [300, -200], dwell: 2, still: true });
  const pack = packOf(
    find('view', VIEW, { hint: 'Look east from the steps' }),
    find('dome', near(0, 0, 10)),
    { id: 'cards', kind: 'mission', title: 'Cards', steps: [step('The view', { type: 'found', ids: ['view'] }), step('The dome', { type: 'found', ids: ['dome'] })] },
    { id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 30, again: true, steps: [step('Off', near(300, 0, 5, { dwell: 1, still: true })), step('Home', near(350, 0, 5))] },
    { id: 'blind', kind: 'mission', title: 'Blind', guide: false, steps: [step('Wait', near(0, 300, 5, { dwell: 3, still: true })), step('Go', near(0, 400, 5))] },
    { id: 'tiles', kind: 'egg', title: 'Tiles', trigger: near(-300, 0, 5, { dwell: 3, still: true }) },
  );
  const engine = new Engine(pack, { store: memoryStore() });
  const close = (a, b) => a !== null && Math.abs(a - b) < 1e-9;
  const east = (more = {}) => eyed(0, -200, 300, -200, more);
  engine.update(0.1, at(900, 900));
  assert.deepEqual([engine.wait(), engine.wait('view')], [null, null]);
  // The mission whose step is a view, followed. In the view's place, looking the wrong way: nothing to wait for yet.
  engine.follow('cards');
  engine.update(0.5, east({ off: 120 }));
  assert.deepEqual([engine.wait(), engine.way(east()).facing], [null, [300, -200]]);
  // Looking the right way and standing still: the clock runs, and the mission says how long it has to go. So does the place itself, for whoever's making for it.
  engine.update(0.5, east());
  assert.ok(close(engine.wait(), 1.5) && close(engine.wait('view'), 1.5));
  engine.update(0.75, east());
  assert.ok(close(engine.wait(), 0.75));
  // A step aside, and it's to do again.
  engine.update(0.1, east({ speed: 3 }));
  assert.deepEqual([engine.wait(), engine.wait('view')], [null, null]);
  // Held to the end: the place is found, and the step with it. Nothing's held for that's found.
  engine.update(1, east());
  engine.update(1, east());
  assert.ok(engine.has('view'));
  assert.deepEqual([engine.current(), engine.wait(), engine.wait('view')], [{ id: 'cards', title: 'Cards', done: 1, total: 2 }, null, null]);
  // An Easter egg is never held for, though its clock is running; nor is anything that isn't a place asked for by name.
  engine.update(1, at(-300, 0));
  assert.deepEqual([engine.wait('tiles'), engine.wait('cards'), engine.wait('nothing-of-the-kind'), engine.has('tiles')], [null, null, null, false]);
  // A race, on its mark: standing ready is held for too. Then it's off, and there's nothing to hold.
  engine.follow('race');
  engine.update(0.25, at(300, 0));
  assert.ok(close(engine.wait(), 0.75));
  engine.update(1, at(300, 0));
  assert.deepEqual([engine.current().done, engine.wait()], [1, null]);
  engine.update(0.5, at(350, 0));
  assert.ok(engine.has('race'));
  // (Run again, it isn't under way until it's off its mark, as ever: the line is another's, and there's nothing of its to hold.)
  engine.update(0.1, at(900, 900));
  engine.update(0.5, at(300, 0));
  assert.deepEqual([engine.current()?.id, engine.wait()], ['cards', null]);
  // A mission that asks not to be shown the way isn't shown this either.
  engine.update(0.1, at(900, 900));
  engine.follow('blind');
  engine.update(1, at(0, 300));
  assert.deepEqual([engine.current()?.id, engine.wait()], ['blind', null]);
});

test('in the game: the way is told how long a step has still to be held, in its place and nowhere else; and so is the way to a place being made for', () => {
  const pack = packOf(
    find('view', near(0, -200, 10, { facing: [300, -200], dwell: 2, still: true }), { hint: 'Look east from the steps' }),
    find('dome', near(0, 0, 10)),
    { id: 'cards', kind: 'mission', title: 'Cards', steps: [{ title: 'The view', trigger: { type: 'found', ids: ['view'] } }, { title: 'The dome', trigger: { type: 'found', ids: ['dome'] } }] },
  );
  const camera = (x, z) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, -x, 0, -z, 0, 0, 0, 0, 1] } });
  const play = (ask) => {
    const { game, walk, Hud, env } = world();
    const ways = [];
    class Showing extends Hud {
      way(way, back) { ways.push([way, back]); }
      next() {}
      pin() {}
    }
    const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
    Object.assign(walk.pos, { x: 0, z: -150 });
    game.camera = camera(0, -1);
    run(m, 0.2);
    ask(m);
    const go = (x, z, look, seconds) => {
      Object.assign(walk.pos, { x, z });
      game.camera = camera(...look);
      ways.length = 0;
      run(m, seconds);
      return ways.at(-1);
    };
    return { m, go };
  };
  // Following the mission: on the way there's nothing to hold; in the place and looking away, nothing yet.
  {
    const { m, go } = play((m) => m.follow('cards'));
    let [way] = go(0, -170, [1, 0], 0.3);
    assert.deepEqual([way.here, way.wait], [false, undefined]);
    [way] = go(0, -200, [-1, 0], 0.5);
    assert.deepEqual([way.here, way.look, way.wait], [true, true, null]);
    // Looking east, the clock runs: the way has how long is left, and less as it goes.
    [way] = go(0, -200, [1, 0], 0.5);
    assert.ok(way.here && way.look && way.wait > 1.2 && way.wait < 1.8, String(way.wait));
    const was = way.wait;
    [way] = go(0, -200, [1, 0], 0.6);
    assert.ok(way.wait < was - 0.4 && way.wait > 0, String(way.wait));
    // Held to the end: found, and the way is on to the next step, with nothing to hold.
    [way] = go(0, -200, [1, 0], 1.5);
    assert.ok(m.engine.has('view'));
    assert.deepEqual([way.id, way.here, way.wait], ['cards', false, undefined]);
  }
  // Making for the place (somewhere new): the same, on the way that's shown to it.
  {
    const { m, go } = play((m) => m.seek());
    assert.equal(m.state.seeking, 'view');
    let [, back] = go(0, -200, [-1, 0], 0.5);
    assert.deepEqual([back.here, back.look, back.wait], [true, true, null]);
    [, back] = go(0, -200, [1, 0], 0.5);
    assert.ok(back.wait > 1.2 && back.wait < 1.8, String(back.wait));
  }
});

test('a mission whose turn comes follows on from what opened it: it is under way with none of it done, until something else gets somewhere or is chosen, or it is let go of', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    { id: 'walk', kind: 'mission', title: 'The Walk', order: 'sequence', steps: [step('Out', near(100, 0)), step('Further', near(200, 0))] },
    { id: 'later', kind: 'mission', title: 'Later', after: ['walk'], order: 'sequence', steps: [step('A', near(-100, 0)), step('B', near(-200, 0))] },
    { id: 'also', kind: 'mission', title: 'Also', after: ['walk'], steps: [step('C', near(0, -100)), step('D', near(0, -200))] },
    { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [step('One', near(0, 50)), step('Two', near(0, 100))] },
    { id: 'last', kind: 'mission', title: 'Last', after: ['later'], steps: [step('E', near(-300, 0)), step('F', near(-400, 0))] },
    find('dome', near(500, 500)),
    { id: 'gated', kind: 'mission', title: 'Gated', after: ['dome'], steps: [step('G', near(500, 600)), step('H', near(500, 700))] },
  );
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = [];
  engine.on('open', ({ entries }) => said.push(`open ${entries.map((e) => e.id)}`));
  const tick = (x, z, e = engine) => { for (let t = 0; t < 2; t++) e.update(0.1, at(x, z)); };
  const rows = () => Object.fromEntries(engine.journal().map((r) => [r.id, [r.follow, r.followed]]));
  const now = (id, title, done) => ({ id, title, done, total: 2 });
  tick(900, 900);
  assert.deepEqual([engine.sequel, engine.current()], [null, null]);
  // The walk, to its end: two missions have their turn, and the first of them follows on. It's under way with none of it
  // done: the tracker's, the way to where it begins, the step that's next; and its row is as good as followed.
  tick(100, 0);
  const rev = engine.rev;
  tick(200, 0);
  assert.deepEqual(said, ['open later,also']);
  assert.deepEqual([engine.sequel, engine.chosen, engine.current()], ['later', null, now('later', 'Later', 0)]);
  assert.ok(engine.rev > rev);
  assert.deepEqual([engine.way(at(200, 0)).x, engine.next(at(200, 0)).title], [-100, 'A']);
  assert.deepEqual([rows().later, rows().also, rows().rounds], [[true, true], [true, false], [true, false]]);
  // One that's chosen comes before it, for as long as it's chosen; done, the line is what followed on again.
  assert.equal(engine.follow('rounds'), true);
  assert.deepEqual([engine.sequel, engine.current(), rows().later, rows().rounds], ['later', now('rounds', 'Rounds', 0), [true, false], [true, true]]);
  tick(0, 50);
  tick(0, 100);
  assert.deepEqual([engine.has('rounds'), engine.chosen, engine.current()], [true, null, now('later', 'Later', 0)]);
  // So does one that gets somewhere; and when that's done, it's what followed on again.
  tick(0, -100);
  assert.deepEqual([engine.current(), rows().later], [now('also', 'Also', 1), [true, false]]);
  tick(0, -200);
  assert.deepEqual([engine.has('also'), engine.current(), rows().later], [true, now('later', 'Later', 0), [true, true]]);
  // Begun, it's a mission like any other: under way because it got somewhere, and its row no longer lit for it.
  tick(-100, 0);
  assert.deepEqual([engine.current(), rows().later], [now('later', 'Later', 1), [true, false]]);
  // Done, what it opens follows on in its turn: a chain carries on by itself.
  tick(-200, 0);
  assert.deepEqual([said.at(-1), engine.sequel, engine.current(), rows().last], ['open last', 'last', now('last', 'Last', 0), [true, true]]);
  // Let go of, like anything followed: none is none.
  const before = engine.rev;
  assert.equal(engine.follow(null), false);
  assert.deepEqual([engine.sequel, engine.current(), rows().last], [null, null, [true, false]]);
  assert.ok(engine.rev > before);
  // A place that opens a mission is followed on from too.
  tick(500, 500);
  assert.deepEqual([said.at(-1), engine.sequel, engine.current()], ['open gated', 'gated', now('gated', 'Gated', 0)]);
  // It's kept, as its id: the next visit begins with it under way, as this one left it.
  assert.deepEqual(Object.keys(store.load()).sort(), ['found', 'parts', 'sequel', 'v']);
  assert.equal(store.load().sequel, 'gated');
  const next = new Engine(pack, { store });
  assert.deepEqual([next.sequel, next.current()], ['gated', now('gated', 'Gated', 0)]);
  // Forgotten, what opened it: its turn has gone again, and it follows on from nothing.
  engine.reset(['dome']);
  assert.deepEqual([engine.sequel, engine.current()], [null, null]);

  // While another mission is getting somewhere, a find that opens one doesn't take the line from it: it waits.
  const busy = new Engine(pack, { store: memoryStore() });
  tick(0, 50, busy);
  tick(500, 500, busy);
  assert.deepEqual([busy.sequel, busy.current()], ['gated', now('rounds', 'Rounds', 1)]);
  tick(0, 100, busy);
  assert.deepEqual([busy.has('rounds'), busy.current()], [true, now('gated', 'Gated', 0)]);
});

test('in the game: the tracker takes up the mission that follows on, and lets go of it when asked', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    { id: 'walk', kind: 'mission', title: 'The Walk', order: 'sequence', steps: [step('Out', near(100, 0)), step('Further', near(200, 0))] },
    { id: 'later', kind: 'mission', title: 'Later', after: ['walk'], order: 'sequence', steps: [step('A', near(-100, 0)), step('B', near(-200, 0))] },
  );
  const { game, walk, Hud, env } = world();
  const told = [];
  class Showing extends Hud {
    tally(tally, current) { told.push(current ? `${current.id} ${current.done}/${current.total}` : null); }
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  const go = (x, z) => {
    Object.assign(walk.pos, { x, z });
    run(m, 0.2);
  };
  go(100, 0);
  go(200, 0);
  // The screen's told, after the find, that the line is the next mission's.
  assert.deepEqual([m.state.sequel, m.state.following, m.state.current], ['later', null, { id: 'later', title: 'Later', done: 0, total: 2 }]);
  assert.equal(told.at(-1), 'later 0/2');
  // Asked to follow nothing, it lets go of that too.
  assert.equal(m.follow(null), false);
  assert.deepEqual([m.state.sequel, m.state.current, told.at(-1)], [null, null, null]);
});

test('the step that is next is named: the one that is due, or the nearest of those left; and the first still to do where no way is shown', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    { id: 'walk', kind: 'mission', title: 'The Walk', order: 'sequence', steps: [step('Out', near(100, 0)), step('Further', near(200, 0)), step('Home', near(0, 0))] },
    { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [step('North', near(0, -300)), step('East', near(300, 0)), step('South', near(0, 300))] },
    { id: 'quiet', kind: 'mission', title: 'Quiet', guide: false, steps: [step('Far', near(-900, 0)), step('Near', near(-320, 0)), step('Mid', near(-600, 0))] },
    { id: 'wide', kind: 'mission', title: 'Wide', steps: [step('The park', { type: 'zone', id: 'park' }), step('The egg', { type: 'found', ids: ['egg'] })] },
    { id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 30, again: true, steps: [step('Off', near(500, 500, 5, { dwell: 1, still: true })), step('Half way', near(550, 500)), step('Home', near(500, 500, 10))] },
    { id: 'egg', kind: 'egg', title: 'Egg', trigger: near(-500, -500) },
  );
  const engine = new Engine(pack);
  const tick = (x, z, seconds = 0.2, more = {}) => { for (let t = 0; t < seconds - 1e-9; t += 0.1) engine.update(0.1, at(x, z, more)); };
  const named = (x, z) => ((n) => n && [n.id, n.index, n.title])(engine.next(at(x, z)));
  // Nothing under way: nothing's next.
  tick(700, 700);
  assert.deepEqual([engine.next(), named(0, 0)], [null, null]);

  // In order: the step that's due, wherever the walker is. A mission that's followed has its first from the start.
  engine.follow('walk');
  assert.deepEqual([named(700, 700), named(190, 0)], [['walk', 0, 'Out'], ['walk', 0, 'Out']]);
  tick(100, 0);
  assert.deepEqual(named(100, 0), ['walk', 1, 'Further']);
  tick(200, 0);
  assert.deepEqual(named(200, 0), ['walk', 2, 'Home']);
  // (As it was last told where the walker is, if it isn't said.)
  assert.deepEqual(engine.next(), { id: 'walk', index: 2, title: 'Home' });

  // In any order: the nearest of those still to do, which is where the way leads.
  engine.follow('rounds');
  for (const [x, z, index, title] of [[10, -100, 0, 'North'], [200, -10, 1, 'East'], [10, 100, 2, 'South']]) {
    assert.deepEqual(named(x, z), ['rounds', index, title]);
    const to = engine.way(at(x, z));
    assert.deepEqual([to.x, to.z], pack.entries[1].trigger.of[index].at);
  }
  tick(300, 0);
  // (One that's done isn't next again, however near it is.)
  assert.deepEqual([named(300, 10), named(290, -50)], [['rounds', 2, 'South'], ['rounds', 0, 'North']]);

  // A mission that isn't to be shown the way has no nearest: it's the first still to do, in the order they're written.
  engine.follow('quiet');
  assert.deepEqual([engine.way(at(-330, 0)), named(-330, 0)], [null, ['quiet', 0, 'Far']]);
  tick(-320, 0);
  assert.deepEqual(named(-330, 0), ['quiet', 0, 'Far']);
  tick(-900, 0);
  assert.deepEqual(named(-330, 0), ['quiet', 2, 'Mid']);

  // Steps with no one place (anywhere in a zone; an Easter egg, which is never pointed at) are named all the same: first the first.
  engine.follow('wide');
  assert.deepEqual([engine.way(at(0, 0)), named(0, 0)], [null, ['wide', 0, 'The park']]);
  tick(700, 700, 0.2, { zone: 'park' });
  assert.deepEqual(named(0, 0), ['wide', 1, 'The egg']);
  tick(-500, -500);
  assert.ok(engine.has('egg') && engine.has('wide'));

  // A race: its mark, then each step as it's due; and the same when it's run again.
  engine.follow('race');
  assert.deepEqual(named(0, 0), ['race', 0, 'Off']);
  tick(500, 500, 1.2);
  assert.deepEqual(named(500, 500), ['race', 1, 'Half way']);
  tick(550, 500);
  assert.deepEqual(named(550, 500), ['race', 2, 'Home']);
  tick(500, 500);
  assert.ok(engine.has('race'));
  tick(700, 700);
  tick(500, 500, 1.2);
  assert.deepEqual([engine.current()?.again, named(500, 500)], [true, ['race', 1, 'Half way']]);
});

test('going back: the Engine says where something found is, and nothing of what is not', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    find('pool', { type: 'area', box: [-10, 50, 10, 70] }),
    find('view', near(200, 0, 5, { facing: [200, -300], dwell: 2, still: true })),
    find('park', { type: 'zone', id: 'park' }),
    find('lawn', { type: 'zone', id: 'lawn', at: [-300, 40], r: 12 }),
    { id: 'wish', kind: 'egg', title: 'A Wish', trigger: near(40, 0, 3) },
    { id: 'the-lot', kind: 'egg', title: 'The Lot', trigger: { type: 'found', ids: ['dome', 'pool'] } },
    { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [step('The dome', { type: 'found', ids: ['dome'] }), step('The pool', { type: 'found', ids: ['pool'] })] },
    { id: 'walk', kind: 'mission', title: 'Walk', order: 'sequence', steps: [step('One', near(500, 500)), step('Two', near(600, 500)), step('Three', near(600, 700))] },
  );
  const engine = new Engine(pack);
  const backs = () => Object.fromEntries(engine.journal().map((r) => [r.id, r.back]));
  // Nothing's found: nothing can be gone back to, an Easter egg least of all.
  for (const e of pack.entries) assert.equal(engine.back(e.id, at(0, 0)), null, e.id);
  assert.equal(engine.back('nothing-of-the-kind', at(0, 0)), null);
  assert.ok(Object.values(backs()).every((b) => b === false));
  // A place is where it was found: its point, and its radius to be inside of.
  engine.update(0.1, at(0, 0));
  assert.deepEqual(engine.back('dome', at(300, 300)), { id: 'dome', x: 0, z: 0, r: 10, facing: null });
  assert.deepEqual(engine.back('dome'), { id: 'dome', x: 0, z: 0, r: 10, facing: null });
  // (Rounds is under way with the pool still to find: that's where it goes next, and it's nowhere to go back to.)
  assert.equal(engine.back('rounds', at(0, 0)), null);
  assert.equal(engine.back('pool', at(0, 0)), null);
  // A box is the nearest of itself; a view says what it looks at; a zone is nowhere.
  engine.update(0.1, at(0, 60));
  assert.deepEqual(engine.back('pool', at(0, 0)), { id: 'pool', x: 0, z: 50, r: 0, facing: null });
  for (let t = 0; t < 2.5; t += 0.25) engine.update(0.25, eyed(200, 0, 200, -300));
  assert.deepEqual(engine.back('view', at(0, 0)), { id: 'view', x: 200, z: 0, r: 5, facing: [200, -300] });
  engine.update(0.1, at(900, 900, { zone: 'park' }));
  assert.ok(engine.has('park'));
  assert.equal(engine.back('park', at(0, 0)), null);
  // …unless it says where in it to make for: it's found anywhere in the zone, and gone back to there.
  engine.update(0.1, at(-250, 90, { zone: 'lawn' }));
  assert.ok(engine.has('lawn'));
  assert.deepEqual(engine.back('lawn', at(0, 0)), { id: 'lawn', x: -300, z: 40, r: 12, facing: null });
  // What's made of places is whichever of them is nearest: a mission, and an Easter egg that waited for them.
  assert.ok(engine.has('rounds') && engine.has('the-lot'));
  assert.deepEqual([engine.back('rounds', at(0, 5)).z, engine.back('rounds', at(0, 45)).z], [0, 50]);
  assert.deepEqual([engine.back('the-lot', at(0, 5)).z, engine.back('the-lot', at(0, 45)).z], [0, 50]);
  // An Easter egg that's found is somewhere to go back to, like anything else.
  assert.equal(engine.back('wish', at(0, 0)), null);
  engine.update(0.1, at(40, 0));
  assert.deepEqual(engine.back('wish', at(0, 0)), { id: 'wish', x: 40, z: 0, r: 3, facing: null });
  // A mission done in order is where it began; and not before it's done.
  engine.update(0.1, at(500, 500));
  engine.update(0.1, at(600, 500));
  assert.equal(engine.back('walk', at(600, 690)), null);
  engine.update(0.1, at(600, 700));
  assert.deepEqual(engine.back('walk', at(600, 690)), { id: 'walk', x: 500, z: 500, r: 5, facing: null });
  // The list is told which of its rows can be gone back to.
  assert.deepEqual(backs(), { dome: true, pool: true, view: true, park: false, lawn: true, wish: true, 'the-lot': true, rounds: true, walk: true });
  // Forgotten, it's nowhere again.
  engine.reset(['wish']);
  assert.equal(engine.back('wish', at(0, 0)), null);
  assert.equal(backs().wish, false);
});

test('the way: an Easter egg is never pointed at, though a mission waits for it', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    find('gate', near(0, 0)),
    find('well', near(300, 0)),
    { id: 'secret', kind: 'egg', title: 'Secret', trigger: near(40, 0, 3) },
    { id: 'hunt', kind: 'mission', title: 'Hunt', steps: [step('The gate', { type: 'found', ids: ['gate'] }), step('Something odd', { type: 'found', ids: ['secret'] }), step('The well', { type: 'found', ids: ['well'] })] },
  );
  const engine = new Engine(pack);
  engine.update(0.1, at(0, 0));
  assert.equal(engine.current().id, 'hunt');
  // The egg is forty metres off and the well three hundred: it's the well that's pointed at.
  assert.deepEqual(engine.way(), { id: 'hunt', x: 300, z: 0, r: 5, facing: null });
  // With only the egg left, there's nothing to point at.
  engine.update(0.1, at(300, 0));
  assert.deepEqual([engine.current().done, engine.way()], [2, null]);
});

test('a mission against the clock: how long is left can be asked, the list says how long it is given, and time off the street counts', () => {
  const race = { id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 30, steps: [{ title: 'Off', trigger: near(0, 0) }, { title: 'Half way', trigger: near(50, 0) }, { title: 'Home', trigger: near(100, 0) }] };
  const stroll = { id: 'stroll', kind: 'mission', title: 'The Stroll', order: 'sequence', steps: [{ title: 'Here', trigger: near(0, 200) }, { title: 'There', trigger: near(0, 260) }] };
  const engine = new Engine(packOf(race, stroll, find('far', near(500, 500))));
  const said = [];
  engine.on('lapse', ({ entry }) => said.push(`lapse ${entry.id}`));
  assert.deepEqual(engine.journal().map((r) => r.within), [30, 0, 0]);
  assert.equal(engine.clock(), null);
  // At the start: all of its time, and not running.
  engine.update(0.5, at(0, 0));
  engine.update(0.5, at(0, 0));
  assert.deepEqual(engine.clock(), { id: 'race', left: 30, within: 30 });
  // Off: it runs.
  for (let i = 0; i < 8; i++) engine.update(0.5, at(20, 0));
  assert.deepEqual(engine.clock(), { id: 'race', left: 26, within: 30 });
  engine.update(0.5, at(50, 0));
  assert.deepEqual(engine.current(), { id: 'race', title: 'The Race', done: 2, total: 3 });
  // Indoors for ten seconds: nobody asked anything, but the clock didn't stop.
  engine.pass(10);
  assert.equal(engine.clock().left, 15.5);
  // A mission that isn't against one has none, when it's the one under way.
  engine.update(0.5, at(0, 200));
  assert.deepEqual(engine.current(), { id: 'stroll', title: 'The Stroll', done: 1, total: 2 });
  assert.equal(engine.clock(), null);
  // (The race's own clock ran on meanwhile.)
  engine.update(0.5, at(70, 0));
  engine.pass(20);
  const rev = engine.rev;
  assert.deepEqual(said, []);
  engine.update(0.5, at(70, 0));
  assert.deepEqual(said, ['lapse race']);
  assert.ok(engine.rev > rev, 'whoever shows the mission under way is told it has changed');
  assert.deepEqual(engine.current(), { id: 'stroll', title: 'The Stroll', done: 1, total: 2 });
  // Found, it has no clock; and passing time does nothing to what's found or isn't timed.
  engine.update(0.5, at(0, 0));
  engine.update(0.5, at(50, 0));
  engine.update(0.5, at(100, 0));
  assert.ok(engine.has('race'));
  engine.pass(1000);
  engine.update(0.5, at(0, 260));
  assert.ok(engine.has('stroll'));
  assert.equal(engine.clock(), null);
});

test('the list: a mission says what it is; a place or an egg has no name until it is found', () => {
  const pack = packOf(
    find('dome', near(0, 0), { note: 'A shell on buttresses.', hint: 'North of the plaza' }),
    { id: 'wish', kind: 'egg', title: 'A Wish', note: 'Made at the water.', trigger: press(5, 5) },
    { id: 'rounds', kind: 'mission', title: 'Rounds', note: 'Both of them.', steps: [{ title: 'One', trigger: near(50, 0) }, { title: 'Two', trigger: near(90, 0) }] },
  );
  const engine = new Engine(pack);
  const row = (id) => engine.journal().find((r) => r.id === id);
  assert.deepEqual([row('dome').title, row('dome').note, row('dome').hint, row('dome').found], [null, '', 'North of the plaza', false]);
  assert.deepEqual([row('wish').title, row('wish').note, row('wish').hint], [null, '', '']);
  assert.deepEqual([row('rounds').title, row('rounds').note, row('rounds').count], ['Rounds', 'Both of them.', [0, 2]]);
  engine.update(0.1, at(0, 0));
  assert.deepEqual([row('dome').title, row('dome').note, row('dome').hint, row('dome').found], ['Place dome', 'A shell on buttresses.', '', true]);
  assert.deepEqual(engine.tally(), { found: 1, total: 3, kinds: { discovery: [1, 1], egg: [0, 1], mission: [0, 1] } });
  engine.reset();
  assert.equal(row('dome').found, false);
  assert.equal(engine.tally().found, 0);
});

test('the list: what comes after something else says so: a mission by its name, anything else by nothing', () => {
  const two = (id, x) => ({ id, kind: 'mission', title: `Mission ${id}`, steps: [{ title: 'One', trigger: near(x, 0) }, { title: 'Two', trigger: near(x, 50) }] });
  const engine = new Engine(packOf(find('dome', near(0, 0)), two('first', 100), { ...two('second', 200), after: ['first', 'dome'] }));
  const row = (id) => engine.journal().find((r) => r.id === id);
  assert.deepEqual(row('first').waits, []);
  assert.deepEqual(row('second').waits, ['Mission first', null]);
  // Not its turn: standing on its first step does nothing.
  engine.update(0.1, at(200, 0));
  assert.deepEqual(row('second').count, [0, 2]);
  engine.update(0.1, at(0, 0));
  assert.deepEqual(row('second').waits, ['Mission first']);
  engine.update(0.1, at(100, 0));
  engine.update(0.1, at(100, 50));
  assert.deepEqual(row('second').waits, []);
  engine.update(0.1, at(200, 0));
  assert.deepEqual(row('second').count, [1, 2]);
});

// ------------------------------------------------------------------ what's kept

test('what is kept: ids and times in this browser, and anything else in there is as good as nothing', () => {
  const box = new Map();
  const storage = { getItem: (k) => box.get(k) ?? null, setItem: (k, v) => void box.set(k, v) };
  const store = localStore('norfolk', storage);
  assert.equal(keyFor('norfolk'), 'missions:norfolk');
  assert.equal(store.load(), null);
  store.save({ v: 1, found: { dome: 12 }, parts: { rounds: [0] } });
  assert.deepEqual(JSON.parse(box.get('missions:norfolk')), { v: 1, found: { dome: 12 }, parts: { rounds: [0] } });
  assert.deepEqual(localStore('norfolk', storage).load(), { v: 1, found: { dome: 12 }, parts: { rounds: [0] } });
  assert.equal(localStore('sf', storage).load(), null); // (a city to a key)
  for (const junk of ['{', '[]', '"x"', '{"v":2,"found":{"dome":1}}']) {
    box.set('missions:norfolk', junk);
    assert.equal(localStore('norfolk', storage).load(), null, junk);
  }
  box.set('missions:norfolk', '{"v":1,"found":{"dome":"yesterday","pool":5},"parts":[1]}');
  assert.deepEqual(localStore('norfolk', storage).load(), { v: 1, found: { pool: 5 }, parts: {} });
  // A browser that won't keep anything: it lasts as long as the page.
  const refusing = localStore('norfolk', { getItem() { throw new Error('no'); }, setItem() { throw new Error('no'); } });
  refusing.save({ v: 1, found: { dome: 3 }, parts: {} });
  assert.deepEqual(refusing.load(), { v: 1, found: { dome: 3 }, parts: {} });
});

// ------------------------------------------------------------------ never on the stream

test('the stream is known by any one of the four ways the game says so', () => {
  assert.equal(onAir(null, page()), false);
  assert.equal(onAir({}, page({ search: '?city=norfolk' })), false);
  assert.equal(onAir(null, page({ search: '?stream=1' })), true);
  assert.equal(onAir(null, page({ search: '?city=norfolk&stream=1&pace=brisk' })), true);
  assert.equal(onAir(null, page({ search: '?stream' })), true);
  assert.equal(onAir(null, page({ search: '?stream=0' })), false); // (main.js: that's not the stream)
  assert.equal(onAir(null, page({ streaming: true })), true);
  assert.equal(onAir(null, page({ classes: ['stream'] })), true);
  assert.equal(onAir(null, page({ classes: ['touch', 'stream-side'] })), false);
  assert.equal(onAir({ stream: {} }, page()), true);
  assert.equal(onAir({ stream: null }, {}), false);
  assert.equal(pictured(page({ classes: ['photo'] })), true);
  assert.equal(pictured(page()), false);
  assert.equal(declined(page({ search: '?missions=0' })), true);
  assert.equal(declined(page({ search: '?city=norfolk' })), false);
});

/** As much of the game as Missions.js asks of it, and a HUD that only takes notes. */
function world({ world = 'lobby', env = page() } = {}) {
  const said = [];
  const walk = { pos: { x: 500, z: 500 }, speed: 0 };
  const listeners = {};
  const game = {
    curtain: false,
    localSide: 0,
    city: { id: 'test' },
    players: [{ walk, root: { position: { clone: () => ({ y: 0 }) } } }],
    explore: { active: true, world, cinematic: null, spots: [{ id: 'bench' }], zone: '', lobby: {} },
    hud: { el: {} },
    sfx: { ready: () => said.push('sfx ready'), ding: () => said.push('sfx ding'), fanfare: () => said.push('sfx fanfare') },
    confetti: { burst: () => said.push('confetti') },
    on: (name, fn) => void (listeners[name] ??= []).push(fn),
    emit: (name, data) => void said.push(`emit ${name} ${data.id}`),
    tick: (dt) => listeners.tick?.forEach((fn) => fn(dt)),
  };
  class Hud {
    constructor() {
      said.push('hud made');
      this.shown = false;
    }
    show(on) {
      if (on !== this.shown) said.push(`hud ${on ? 'shown' : 'hidden'}`);
      this.shown = on;
    }
    update() {}
    tally() {}
    found(entry) { said.push(`toast ${entry.id}`); }
    step(entry, done, total) { said.push(`toast ${entry.id} ${done}/${total}`); }
    lapse() {}
    destroy() { said.push('hud gone'); }
  }
  return { game, walk, said, Hud, env };
}
const PACK = packOf(
  find('dome', near(0, 0, 10)),
  { id: 'wish', kind: 'egg', title: 'A Wish', trigger: press(20, 0, 'Make a wish'), effect: ['ding', 'confetti'] },
);
const run = (m, seconds) => { for (let t = 0; t < seconds; t += 0.05) m.update(0.05); };

test('in the game: nothing until the welcome has had its say, then the walker is followed and a find is toasted', () => {
  const { game, walk, said, Hud, env } = world();
  const m = new Missions(game, PACK, { Hud, store: memoryStore(), env, grace: 2 });
  Object.assign(walk.pos, { x: 0, z: 0 });
  run(m, 1.9);
  assert.deepEqual(said, []);
  assert.equal(m.live, false);
  run(m, 0.3);
  assert.deepEqual(said, ['hud made', 'hud shown', 'sfx ready', 'toast dome', 'emit missionFound dome']);
  assert.equal(m.state.live, true);
  assert.deepEqual(m.state.tally.found, 1);
});

test('in the game: which way the eye is turned is which way the game’s camera is', () => {
  const VIEW = packOf(find('view', near(0, 0, 5, { facing: [0, -100], arc: 20 })));
  // A camera looks down its own -z: the third column of its matrix is the way it has its back to.
  const camera = (x, y, z) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, -x, -y, -z, 0, 0, 0, 0, 1] } });
  const found = (cam) => {
    const { game, walk, Hud, env } = world();
    if (cam) game.camera = cam;
    const m = new Missions(game, VIEW, { Hud, store: memoryStore(), env, grace: 0 });
    Object.assign(walk.pos, { x: 0, z: 0 });
    run(m, 0.5);
    return m.state.tally.found;
  };
  assert.equal(found(camera(0, 0, -1)), 1);
  assert.equal(found(camera(0, 0, 1)), 0);
  assert.equal(found(camera(1, 0, 0)), 0);
  // Looking down at the paving in front, or up at a roof, is still looking that way on the ground…
  assert.equal(found(camera(0, -0.8, -0.6)), 1);
  assert.equal(found(camera(0, 0.8, -0.6)), 1);
  // …but straight down at one's own feet is no way at all; and neither is a game with no camera to ask.
  assert.equal(found(camera(0, -1, 0)), 0);
  assert.equal(found(null), 0);
});

test('in the game: the tracker is told which way the mission under way goes next, round from where the camera is turned', () => {
  const step = (title, trigger) => ({ title, trigger });
  // To a place a hundred metres up the street; then to a view, which is stood at and looked from.
  const WAY = packOf({ id: 'walk', kind: 'mission', title: 'Walk', order: 'sequence', steps: [step('One', near(0, 0, 5)), step('Two', near(0, -100, 10)), step('The view', near(0, -200, 10, { facing: [300, -200], dwell: 5, still: true })), step('Home', near(0, 0, 5))] });
  const camera = (x, z) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, -x, 0, -z, 0, 0, 0, 0, 1] } });
  const { game, walk, Hud, env } = world();
  class Pointing extends Hud {
    way(way) { this.pointed = way; }
  }
  const m = new Missions(game, WAY, { Hud: Pointing, store: memoryStore(), env, grace: 0 });
  const pointed = (cam) => {
    game.camera = cam;
    run(m, 0.2);
    return m.hud.pointed;
  };
  const deg = (way) => Math.round((way.turn * 180) / Math.PI);
  // Nothing's under way: nothing to point at.
  Object.assign(walk.pos, { x: 40, z: 0 });
  assert.equal(pointed(camera(0, -1)), null);
  // The first step done: ninety metres to the edge of the next, which is dead ahead of a camera looking up the street…
  Object.assign(walk.pos, { x: 0, z: 0 });
  const ahead = pointed(camera(0, -1));
  assert.deepEqual([ahead.id, ahead.metres, ahead.here, ahead.look, deg(ahead)], ['walk', 90, false, false, 0]);
  // …to the left of one looking east, to the right of one looking west, and behind one looking down the street.
  assert.equal(deg(pointed(camera(1, 0))), -90);
  assert.equal(deg(pointed(camera(-1, 0))), 90);
  assert.equal(Math.abs(deg(pointed(camera(0, 1)))), 180);
  // A step to one side, and it's a little round: the way is from where the walker is.
  Object.assign(walk.pos, { x: 30, z: 0 });
  assert.equal(deg(pointed(camera(0, -1))), -17);
  // With no saying which way the eye is turned there's still how far; and no arrow.
  Object.assign(walk.pos, { x: 0, z: 0 });
  assert.deepEqual([pointed(null).metres, pointed(null).turn], [90, null]);
  // On to the view's place: in it, with the looking still to do, the way is to what's looked at from there.
  Object.assign(walk.pos, { x: 0, z: -100 });
  const next = pointed(camera(0, -1));
  assert.deepEqual([next.metres, next.here, deg(next)], [90, false, 0]);
  Object.assign(walk.pos, { x: 0, z: -195 });
  const view = pointed(camera(0, -1));
  assert.deepEqual([view.metres, view.here, view.look, deg(view)], [0, true, true, 89]);
  assert.equal(deg(pointed(camera(1, 0))), -1);
});

test('in the game: what is finished is handed to the screen with its line, and what is forgotten is taken off it', () => {
  const pack = packOf(find('dome', near(0, 0, 10)), { id: 'wish', kind: 'egg', title: 'A Wish', done: 'It won’t come true if it’s told.', trigger: near(60, 0, 5) });
  const { game, walk, Hud, env } = world();
  const seen = [];
  class Keeping extends Hud {
    found(entry) { seen.push(['found', entry.id, finish(entry)?.note ?? null]); }
    forget() { seen.push(['forget']); }
    tally() { seen.push(['tally']); }
  }
  const m = new Missions(game, pack, { Hud: Keeping, store: memoryStore(), env, grace: 0 });
  Object.assign(walk.pos, { x: 0, z: 0 });
  run(m, 0.2);
  Object.assign(walk.pos, { x: 60, z: 0 });
  run(m, 0.2);
  assert.deepEqual(seen.filter((s) => s[0] === 'found'), [['found', 'dome', null], ['found', 'wish', 'It won’t come true if it’s told.']]);
  // Forgotten (game.missions.reset()): the screen is told so before it's told the new count.
  seen.length = 0;
  m.reset();
  assert.deepEqual(seen.slice(0, 2), [['forget'], ['tally']]);
  // (A screen that knows nothing of it isn't asked: the checks' own, and whatever a city brings.)
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  run(quiet, 0.2);
  assert.doesNotThrow(() => quiet.reset());
});

test('a place found that makes it half of them, or all but one, is a milestone: said as it happens, after the find and before what it opens; only places count', () => {
  const place = (id, x, more = {}) => find(id, near(x, 0, 5), { hint: `Somewhere to the ${id}`, ...more });
  const pack = packOf(
    place('north', 0),
    place('south', 100),
    place('east', 200),
    place('west', 300),
    place('middle', 400),
    { id: 'wish', kind: 'egg', title: 'A Wish', trigger: near(0, 200, 5) },
    { id: 'walk', kind: 'mission', title: 'A Walk', after: ['east'], order: 'sequence', steps: [{ title: 'Out', trigger: near(0, 400, 5) }, { title: 'Back', trigger: near(0, 500, 5) }] },
  );
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = [];
  engine.on('found', ({ entry }) => said.push(`found ${entry.id}`));
  engine.on('open', ({ entries }) => said.push(`open ${entries.map((e) => e.id)}`));
  engine.on('milestone', (m) => said.push(`${m.at} ${m.found}/${m.total}${m.left ? ` left ${m.left.id}` : ''}`));
  const go = (x, z) => engine.update(0.25, at(x, z));
  // One of five, an Easter egg, two of five: none of them a milestone.
  go(0, 0);
  go(0, 200);
  go(100, 0);
  assert.deepEqual(said, ['found north', 'found wish', 'found south']);
  // Three of five is half of them (the first find to make it half or more): said after the find, and before the mission it opens.
  go(200, 0);
  assert.deepEqual(said.slice(3), ['found east', 'half 3/5', 'open walk']);
  // Four of five: one left, and which. Then the last of them, which is nothing more: saying so is for an Easter egg, if the pack has one.
  go(300, 0);
  assert.deepEqual(said.slice(6), ['found west', 'last 4/5 left middle']);
  go(400, 0);
  assert.deepEqual(said.slice(8), ['found middle']);
  // A mission done is no milestone, whatever the count.
  go(0, 400);
  go(0, 500);
  assert.deepEqual(said.slice(9), ['found walk']);
  // The next visit: nothing's said of it for being there, nor for standing where a place was found.
  const next = new Engine(pack, { store });
  const again = [];
  next.on('milestone', (m) => again.push(m.at));
  next.update(0.25, at(300, 0));
  assert.deepEqual(again, []);
  // Forgotten and found again, it's a milestone again: it's the finding that's said.
  next.reset(['west', 'middle']);
  next.update(0.25, at(300, 0));
  assert.deepEqual(again, ['last']);
  next.update(0.25, at(400, 0));
  assert.deepEqual(again, ['last']);

  // Too few places for it to be worth saying: every find would be one.
  const small = (n) => {
    const e = new Engine(packOf(...['north', 'south', 'east', 'west'].slice(0, n).map((id, i) => place(id, i * 100, i === n - 1 && n > 1 ? { after: ['north'] } : {}))), { store: memoryStore() });
    const out = [];
    e.on('milestone', (m) => out.push(`${m.at} ${m.found}/${m.total}${m.left ? ` left ${m.left.id}` : ''}`));
    for (let i = 0; i < n; i++) e.update(0.25, at(i * 100, 0));
    return out;
  };
  assert.equal(MILESTONES_FROM, 4);
  assert.deepEqual([small(1), small(2), small(3)], [[], [], []]);
  // Four is enough: half at two, and one left at three. (The fourth waits on the first, and is counted all the same: the list counts it.)
  assert.deepEqual(small(4), ['half 2/4', 'last 3/4 left west']);
});

test('a pack may have a last line, for when every one of its entries is found: words like any others, and not needed', () => {
  const one = [find('dome', near(0, 0, 10))];
  assert.equal(definePack({ city: 'test', entries: one }).done, '');
  assert.equal(definePack({ city: 'test', done: '  All of it, on foot. ', entries: one }).done, 'All of it, on foot.');
  // Held to the length of an entry's own last line, and read for the same things.
  assert.equal(LIMITS.done, 60);
  assert.equal(checkPack({ city: 'test', done: 'x'.repeat(60), entries: one }).length, 0);
  const has = (done, re) => {
    const problems = checkPack({ city: 'test', done, entries: one });
    assert.ok(problems.some((p) => re.test(p)), `${re}\n  ${problems.join('\n  ')}`);
  };
  has('x'.repeat(61), /^done: no more than 60/);
  has('', /^done: some words/);
  has(7, /^done: some words/);
  has('Everything, up to Suite 1800', /^done: .*indoors or upstairs/);
  has('Everything, up to Suite 1800', /^done: .*a number/);
  has('All of it, Chrysler Hall and all', /^done: .*a real person/);
  // It's the pack's, and frozen with the rest of it.
  const pack = definePack({ city: 'test', done: 'All of it.', entries: one });
  assert.throws(() => void (pack.done = 'Something else'));
});

test('the last thing found is everything found: said once, as it happens, after all that find has to say; and never for being so already', () => {
  const place = (id, x, more = {}) => find(id, near(x, 0, 5), more);
  const pack = packOf(
    place('north', 0),
    place('south', 100),
    place('east', 200),
    place('west', 300),
    { id: 'all-four', kind: 'egg', title: 'All Four', trigger: { type: 'found', kind: 'discovery' } },
    { id: 'walk', kind: 'mission', title: 'A Walk', after: ['north'], order: 'sequence', within: 60, again: true, steps: [{ title: 'Out', trigger: near(0, 400, 5) }, { title: 'Back', trigger: near(0, 500, 5) }] },
  );
  const hear = (engine) => {
    const said = [];
    engine.on('found', ({ entry }) => said.push(`found ${entry.id}`));
    engine.on('again', ({ entry }) => said.push(`again ${entry.id}`));
    engine.on('open', ({ entries }) => said.push(`open ${entries.map((e) => e.id)}`));
    engine.on('milestone', (m) => said.push(`${m.at} ${m.found}/${m.total}`));
    engine.on('complete', ({ tally, by }) => said.push(`complete ${tally.found}/${tally.total} by ${by.id}`));
    return said;
  };
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = hear(engine);
  const go = (x, z, e = engine) => e.update(0.25, at(x, z));
  assert.equal(engine.complete, false);
  // Everything but the last place: nothing of the kind is said, however near to all of it.
  go(0, 0);
  go(0, 400);
  go(0, 500);
  go(100, 0);
  go(200, 0);
  assert.deepEqual(said, ['found north', 'open walk', 'found walk', 'found south', 'half 2/4', 'found east', 'last 3/4']);
  assert.equal(engine.complete, false);
  // The last place is found, and with it the Easter egg that waits on them all: that's the last thing, and it's said after it. Once.
  go(300, 0);
  assert.deepEqual(said.slice(7), ['found west', 'found all-four', 'complete 6/6 by all-four']);
  assert.equal(engine.complete, true);
  go(300, 0);
  go(0, 0);
  assert.equal(said.length, 10);
  // A race run again afterwards is a run, and nothing more.
  go(0, 400);
  go(0, 500);
  assert.deepEqual(said.slice(10), ['again walk']);
  // The next visit begins with everything found, and is told nothing: it's the finding that's said.
  const next = new Engine(pack, { store });
  const again = hear(next);
  assert.equal(next.complete, true);
  go(300, 0, next);
  go(0, 0, next);
  assert.deepEqual(again, []);
  // Something forgotten, and it isn't so any more; found again, it's said again.
  next.reset(['south']);
  assert.equal(next.complete, false);
  go(100, 0, next);
  assert.deepEqual(again, ['found south', 'complete 6/6 by south']);
  // Found by a press, the last is the last all the same.
  const pressed = new Engine(packOf(place('north', 0), { id: 'wish', kind: 'egg', title: 'A Wish', trigger: press(50, 0, 'Make a wish') }), { store: memoryStore() });
  const heard = hear(pressed);
  pressed.update(0.25, at(0, 0));
  pressed.update(0.25, at(50, 0));
  pressed.press(pressed.spots()[0].key);
  assert.deepEqual(heard, ['found north', 'found wish', 'complete 2/2 by wish']);
  // A pack of one thing: finding it is finding everything.
  const lone = new Engine(packOf(place('north', 0)), { store: memoryStore() });
  const only = hear(lone);
  lone.update(0.25, at(0, 0));
  assert.deepEqual(only, ['found north', 'complete 1/1 by north']);
});

test('in the game: everything found is told to the screen after the last find, with the count; the screen has the pack’s last line from the start; and it’s said on the game’s bus', () => {
  const pack = definePack({ city: 'test', title: 'Test finds', done: 'All of it, on foot.', entries: [find('north', near(0, 0, 5)), find('south', near(100, 0, 5))] });
  const { game, walk, Hud, env } = world();
  const seen = [];
  const heard = [];
  game.emit = (name, data) => void heard.push([name, data]);
  let made = null;
  class Showing extends Hud {
    constructor(root, opts) {
      super(root, opts);
      made = { title: opts.title, done: opts.done };
    }
    found(entry) { seen.push(`found ${entry.id}`); }
    complete(tally) { seen.push(`complete ${tally.found}/${tally.total}`); }
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  const go = (x, z) => {
    Object.assign(walk.pos, { x, z });
    run(m, 0.2);
  };
  go(0, 0);
  assert.deepEqual([made, m.state.complete, seen], [{ title: 'Test finds', done: 'All of it, on foot.' }, false, ['found north']]);
  go(100, 0);
  assert.deepEqual([m.state.complete, seen], [true, ['found north', 'found south', 'complete 2/2']]);
  // On the bus: after the find's own word, which entry was last, and the count.
  assert.deepEqual(heard.map(([name, d]) => `${name} ${d.id}`), ['missionFound north', 'missionFound south', 'missionsComplete south']);
  assert.deepEqual(heard.at(-1)[1], { id: 'south', city: 'test', tally: { found: 2, total: 2, kinds: { discovery: [2, 2] } } });
  // Forgotten, it isn't so any more.
  m.reset(['south']);
  assert.equal(m.state.complete, false);
  // A screen that knows nothing of it isn't asked; a pack with no last line gives the screen none.
  const plain = world();
  const quiet = new Missions(plain.game, packOf(find('north', near(0, 0, 5))), { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  Object.assign(plain.walk.pos, { x: 0, z: 0 });
  assert.doesNotThrow(() => run(quiet, 0.2));
  assert.equal(quiet.state.complete, true);
  assert.ok(plain.said.includes('emit missionsComplete north'));
});

test('in the game: a milestone is told to the screen after the find that made it', () => {
  const pack = packOf(...['north', 'south', 'east', 'west'].map((id, i) => find(id, near(i * 100, 0, 5), { hint: `Somewhere to the ${id}` })));
  const { game, walk, Hud, env } = world();
  const seen = [];
  class Showing extends Hud {
    found(entry) { seen.push(`found ${entry.id}`); }
    milestone(m) { seen.push(`${m.at} ${m.found}/${m.total}${m.left ? ` left ${m.left.id}: ${m.left.hint}` : ''}`); }
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  const go = (x, z) => {
    Object.assign(walk.pos, { x, z });
    run(m, 0.2);
  };
  go(0, 0);
  go(100, 0);
  go(200, 0);
  assert.deepEqual(seen, ['found north', 'found south', 'half 2/4', 'found east', 'last 3/4 left west: Somewhere to the west']);
  // A screen that knows nothing of it isn't asked.
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  for (const x of [0, 100, 200]) {
    Object.assign(plain.walk.pos, { x, z: 0 });
    assert.doesNotThrow(() => run(quiet, 0.2));
  }
  assert.equal(quiet.state.tally.found, 3);
});

test('an Easter egg may have a clue, and nothing else may; it is words like any other, and is kept by its id alone', () => {
  const egg = (more = {}) => ({ id: 'wish', kind: 'egg', title: 'A Wish', trigger: press(20, 0, 'Make a wish'), ...more });
  // Given, it's there; not given, it's nothing.
  assert.equal(packOf(egg({ clue: 'Still water wants a wish.' })).entries[0].clue, 'Still water wants a wish.');
  assert.deepEqual(packOf(egg(), find('dome', near(0, 0))).entries.map((e) => e.clue), ['', '']);
  // A place has its hint, and a mission is in the list from the start: neither has anything to give a clue to.
  assert.match(checkPack({ city: 'test', entries: [find('dome', near(0, 0), { clue: 'Round' })] })[0], /clue: only on an Easter egg/);
  assert.match(checkPack({ city: 'test', entries: [{ id: 'walk', kind: 'mission', title: 'A Walk', clue: 'Go', steps: [{ title: 'Out', trigger: near(8, 8) }, { title: 'Back', trigger: near(0, 0) }] }] })[0], /clue: only on an Easter egg/);
  // It's held to what any words are held to: no figures, no longer than a hint, and words at all.
  assert.ok(checkPack({ city: 'test', entries: [egg({ clue: 'Try door 12' })] }).length > 0);
  assert.ok(checkPack({ city: 'test', entries: [egg({ clue: 'x'.repeat(LIMITS.hint + 1) })] }).length > 0);
  assert.ok(checkPack({ city: 'test', entries: [egg({ clue: 7 })] }).length > 0);
  assert.deepEqual(checkPack({ city: 'test', entries: [egg({ clue: 'x'.repeat(LIMITS.hint) })] }), []);
  // What's kept of it: which eggs have given theirs, and only if one has. Anything else in there is as good as nothing.
  const store = memoryStore({ v: 1, found: {}, parts: {}, clues: { wish: 1, other: true, not: 0, nor: null } });
  assert.deepEqual(store.load(), { v: 1, found: {}, parts: {}, clues: { wish: 1, other: 1 } });
  assert.deepEqual(memoryStore({ v: 1, found: {}, parts: {}, clues: [] }).load(), { v: 1, found: {}, parts: {} });
  assert.deepEqual(memoryStore({ v: 1, found: {}, parts: {}, clues: 'wish' }).load(), { v: 1, found: {}, parts: {} });
});

test('an Easter egg gives its clue when the walker first comes near it without finding it: once, and it is the egg’s line in the list from then on', () => {
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    { id: 'wish', kind: 'egg', title: 'A Wish', clue: 'Still water wants a wish.', trigger: press(200, 0, 'Make a wish') },
    { id: 'tiles', kind: 'egg', title: 'Tiles', clue: 'Look down.', hint: 'Somewhere north', trigger: near(0, -300, 5, { dwell: 3, still: true }) },
    { id: 'plain', kind: 'egg', title: 'Plain', trigger: near(0, 300, 5, { dwell: 3, still: true }) },
    { id: 'quick', kind: 'egg', title: 'Quick', clue: 'Never said.', trigger: near(400, 0, 5) },
    { id: 'lap', kind: 'egg', title: 'The Lap', clue: 'There and back.', trigger: { type: 'sequence', within: 30, of: [near(600, 0, 5), near(660, 0, 5)] } },
    { id: 'later', kind: 'egg', title: 'Later', clue: 'After the dome.', after: ['dome'], trigger: near(0, 600, 5, { dwell: 3, still: true }) },
    { id: 'unbuilt', kind: 'egg', title: 'Unbuilt', clue: 'When it’s up.', chunk: 'west', trigger: near(-600, 0, 5, { dwell: 3, still: true }) },
    { id: 'all', kind: 'egg', title: 'All', clue: 'No place.', trigger: { type: 'found', ids: ['dome'] } },
  );
  const store = memoryStore();
  const engine = new Engine(pack, { store });
  const said = [];
  engine.on('clue', ({ entry }) => said.push(`clue ${entry.id}`));
  engine.on('found', ({ entry }) => said.push(`found ${entry.id}`));
  const row = (id, e = engine) => e.journal().find((r) => r.id === id);
  const go = (x, z, more = {}) => engine.update(0.25, at(x, z, more));
  // Far off: nothing, and the egg is nameless in the list, with no line to list it by.
  go(200, 60);
  assert.deepEqual(said, []);
  assert.deepEqual([row('wish').title, row('wish').hint, row('wish').clue], [null, '', false]);
  // Within reach of its edge (the spot's own r is 1.4): the clue, there and then. It has the clue for its hint, and still no name.
  const edge = 200 + 1.4 + CLUE_WITHIN;
  go(edge + 0.5, 0);
  assert.deepEqual(said, []);
  const rev = engine.rev;
  go(edge - 0.5, 0);
  assert.deepEqual(said, ['clue wish']);
  assert.deepEqual([row('wish').title, row('wish').note, row('wish').hint, row('wish').clue], [null, '', 'Still water wants a wish.', true]);
  assert.ok(engine.rev > rev);
  // Once: standing on the very spot, and coming back to it, say nothing more.
  go(200, 0);
  go(900, 900);
  go(200, 0);
  assert.deepEqual(said, ['clue wish']);
  // It's kept, by the egg's id and nothing else.
  assert.deepEqual([engine.clues, store.load().clues], [{ wish: 1 }, { wish: 1 }]);
  // An egg with a hint has that in the list until its clue's given, and the clue after.
  assert.deepEqual([row('tiles').hint, row('tiles').clue], ['Somewhere north', false]);
  go(0, -290);
  assert.deepEqual([said.at(-1), row('tiles').hint, row('tiles').clue], ['clue tiles', 'Look down.', true]);
  // One with no clue gives none, however near; and one that's found the moment it's come to never gives its own.
  go(0, 300);
  go(400, 0);
  assert.deepEqual(said.slice(2), ['found quick']);
  assert.ok(!('quick' in engine.clues));
  // One that's done in order gives it near where it begins; not near where it ends.
  go(660, 30);
  assert.equal(said.length, 3);
  go(600, 12);
  assert.equal(said.at(-1), 'clue lap');
  // One whose turn hasn't come, or whose piece of the city isn't up, gives nothing; nor does one with no place at all.
  const built = (chunk) => chunk !== 'west';
  go(0, 610, { built });
  go(-600, 10, { built });
  // (The last waits on the dome, and the dome's place isn't its own: a few strides off the dome, not yet found, it says nothing.)
  go(0, 18, { built });
  assert.equal(said.length, 4);
  go(0, 0, { built });
  assert.deepEqual(said.slice(4), ['found dome', 'found all']);
  go(0, 610, { built });
  assert.equal(said.at(-1), 'clue later');
  go(-600, 10);
  assert.equal(said.at(-1), 'clue unbuilt');
  // Found, its clue has done its work: it's named in the list, and no longer kept.
  engine.press(engine.spots().find((sp) => sp.id === 'wish')?.key ?? (go(200, 0), engine.spots().find((sp) => sp.id === 'wish').key));
  assert.ok(engine.has('wish'));
  assert.deepEqual([row('wish').title, row('wish').hint, row('wish').clue, 'wish' in engine.clues, 'wish' in store.load().clues], ['A Wish', '', false, false, false]);
  // The next visit: what was given is still the egg's line, and isn't said again.
  const next = new Engine(pack, { store });
  const again = [];
  next.on('clue', ({ entry }) => again.push(entry.id));
  assert.deepEqual([row('tiles', next).hint, row('tiles', next).clue, row('lap', next).hint], ['Look down.', true, 'There and back.']);
  next.update(0.25, at(0, -290));
  next.update(0.25, at(600, 12));
  assert.deepEqual(again, []);
  // Forgotten, it's to be given again: one alone, or all of them.
  next.reset(['tiles']);
  assert.deepEqual([row('tiles', next).hint, 'tiles' in next.clues, 'lap' in next.clues], ['Somewhere north', false, true]);
  next.update(0.25, at(0, -290));
  assert.deepEqual(again, ['tiles']);
  next.reset();
  assert.deepEqual([next.clues, store.load().clues], [{}, undefined]);
});

test('in the game: a clue is told to the screen with a small sound, and the list is drawn again with it', () => {
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    { id: 'wish', kind: 'egg', title: 'A Wish', clue: 'Still water wants a wish.', trigger: press(200, 0, 'Make a wish') },
  );
  const { game, walk, said, Hud, env } = world();
  const seen = [];
  class Showing extends Hud {
    tally() { seen.push('tally'); }
    clue(entry) { seen.push(['clue', entry.id, entry.clue]); }
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  const go = (x, z) => {
    Object.assign(walk.pos, { x, z });
    run(m, 0.2);
  };
  go(300, 300);
  assert.deepEqual(m.state.clues, []);
  seen.length = 0;
  said.length = 0;
  go(210, 0);
  // The screen's told the clue, and then to draw what's changed (the list, if it's open, has the egg's line now).
  assert.deepEqual(seen, [['clue', 'wish', 'Still water wants a wish.'], 'tally']);
  assert.deepEqual(said, ['sfx ready']);
  assert.deepEqual(m.state.clues, ['wish']);
  // Nothing of it goes on the game's bus: an egg that isn't found is nobody else's business.
  assert.ok(!said.some((x) => x.startsWith('emit')));
  // A screen that knows nothing of it isn't asked.
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  Object.assign(plain.walk.pos, { x: 210, z: 0 });
  assert.doesNotThrow(() => run(quiet, 0.2));
  assert.deepEqual(quiet.state.clues, ['wish']);
});

test('a mission whose turn has come is said, once, when the last of what it waited on is found; a place or an Easter egg that waits is not', () => {
  const steps = (x) => [{ title: 'Out', trigger: near(x, 0, 5) }, { title: 'Back', trigger: near(x, 50, 5) }];
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    find('arch', near(200, 0, 10)),
    find('gate', near(0, 400, 5), { after: ['dome'] }),
    { id: 'wish', kind: 'egg', title: 'A Wish', trigger: near(0, 420, 5), after: ['dome'] },
    { id: 'first', kind: 'mission', title: 'The First', steps: steps(600) },
    { id: 'second', kind: 'mission', title: 'The Second', after: ['first'], steps: steps(700) },
    { id: 'third', kind: 'mission', title: 'The Third', after: ['second'], steps: steps(800) },
    { id: 'round', kind: 'mission', title: 'The Round', after: ['dome'], steps: steps(900) },
    { id: 'both', kind: 'mission', title: 'Both', after: ['dome', 'arch'], steps: steps(1000) },
    { id: 'lap', kind: 'mission', title: 'The Lap', after: ['dome'], steps: steps(1100) },
  );
  const walker = (found = {}) => {
    const engine = new Engine(pack, { store: memoryStore({ v: 1, found, parts: {} }) });
    const said = [];
    engine.on('found', ({ entry }) => said.push(`found ${entry.id}`));
    engine.on('open', ({ entries, by }) => said.push(`open ${entries.map((e) => e.id).join('+')} by ${by.id}`));
    return { engine, said, go: (x, z) => engine.update(0.25, at(x, z)) };
  };
  const a = walker();
  // The dome: two missions waited on it and on nothing else, and are said together, in the pack's order, after the find
  // itself. The one that waits on the arch as well isn't. The place and the Easter egg that waited are nobody's business.
  a.go(0, 0);
  assert.deepEqual(a.said, ['found dome', 'open round+lap by dome']);
  // The arch: the last of what that one waited on.
  a.go(200, 0);
  assert.deepEqual(a.said.slice(2), ['found arch', 'open both by arch']);
  // The gate and the egg, whose turns came with the dome: found, and nothing was ever said of their turns.
  a.go(0, 400);
  a.go(0, 420);
  assert.deepEqual(a.said.slice(4), ['found gate', 'found wish']);
  // A chain: each mission done says the next, and the last says nothing.
  for (const x of [600, 700, 800]) {
    a.go(x, 0);
    a.go(x, 50);
  }
  assert.deepEqual(a.said.slice(6), ['found first', 'open second by first', 'found second', 'open third by second', 'found third']);
  // What it says is the mission as the pack has it: its name and its note are there for whoever shows it.
  const b = walker();
  let heard = null;
  b.engine.on('open', (e) => (heard = e));
  b.go(0, 0);
  assert.deepEqual([heard.by.id, heard.entries.map((e) => [e.id, e.title, e.kind])], ['dome', [['round', 'The Round', 'mission'], ['lap', 'The Lap', 'mission']]]);
  // On the next visit nothing's said of it again: it was said when it happened.
  const c = walker({ dome: 1, first: 1 });
  c.go(500, 500);
  assert.deepEqual(c.said, []);
  assert.deepEqual(c.engine.journal().filter((r) => r.follow).map((r) => r.id), ['second', 'round', 'lap']);
  // One that's already done isn't said when what it once waited on is found over again (after a reset of that alone).
  const d = walker({ dome: 1, round: 1 });
  d.engine.reset(['dome']);
  d.go(0, 0);
  assert.deepEqual(d.said, ['found dome', 'open lap by dome']);
});

test('in the game: a mission whose turn has come is told to the screen, after the find, and said on the game’s bus', () => {
  const steps = (x) => [{ title: 'Out', trigger: near(x, 0, 5) }, { title: 'Back', trigger: near(x, 50, 5) }];
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    { id: 'round', kind: 'mission', title: 'The Round', note: 'All the way round.', after: ['dome'], steps: steps(900) },
    { id: 'lap', kind: 'mission', title: 'The Lap', after: ['round'], steps: steps(1100) },
  );
  const { game, walk, said, Hud, env } = world();
  const seen = [];
  class Showing extends Hud {
    found(entry) { seen.push(['found', entry.id]); }
    step() {}
    opened(entries) { seen.push(['opened', entries.map((e) => [e.id, e.title, e.note])]); }
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  const go = (x, z) => {
    Object.assign(walk.pos, { x, z });
    run(m, 0.2);
  };
  go(0, 0);
  assert.deepEqual(seen, [['found', 'dome'], ['opened', [['round', 'The Round', 'All the way round.']]]]);
  assert.deepEqual(said.filter((x) => x.startsWith('emit mission')), ['emit missionFound dome', 'emit missionOpen round']);
  // The bus has what it waited on, too.
  const heard = [];
  game.emit = (name, data) => void heard.push([name, data]);
  go(900, 0);
  go(900, 50);
  assert.deepEqual(heard.filter(([name]) => name === 'missionOpen'), [['missionOpen', { id: 'lap', city: 'test', after: 'round' }]]);
  assert.deepEqual(seen.slice(2), [['found', 'round'], ['opened', [['lap', 'The Lap', '']]]]);
  // A screen that knows nothing of it isn't asked.
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  Object.assign(plain.walk.pos, { x: 0, z: 0 });
  assert.doesNotThrow(() => run(quiet, 0.2));
  assert.ok(plain.said.includes('emit missionOpen round'));
});

test('the nearest place that is not found can be pointed at: a place only, never an Easter egg or a mission; and one whose turn has not come is not', () => {
  const pack = packOf(
    find('dome', near(0, 0, 10), { hint: 'A round roof' }),
    find('pool', { type: 'area', box: [40, -10, 60, 10] }),
    find('green', { type: 'zone', id: 'green' }),
    find('lawn', { type: 'zone', id: 'lawn', at: [0, 300], r: 20 }),
    find('gate', near(0, 400, 5), { after: ['dome'] }),
    find('late', near(-100, 0, 5), { chunk: 'west' }),
    find('view', near(0, -200, 10, { facing: [300, -200] })),
    { id: 'wish', kind: 'egg', title: 'A Wish', trigger: near(5, 5, 5) },
    { id: 'walk', kind: 'mission', title: 'A Walk', order: 'sequence', steps: [{ title: 'Out', trigger: near(8, 8, 5) }, { title: 'Back', trigger: near(0, 0, 5) }] },
  );
  const engine = new Engine(pack);
  const ids = (rows) => rows.filter((r) => r.seek).map((r) => r.id);
  // Where each is: a point, the nearest of a box, a zone's own word on where in it, a view with what's looked at. A zone
  // that doesn't say where is no place to make for; nor is one whose turn hasn't come.
  assert.deepEqual(engine.place('dome', at(100, 0)), { id: 'dome', x: 0, z: 0, r: 10, facing: null });
  assert.deepEqual(engine.place('pool', at(100, 50)), { id: 'pool', x: 60, z: 10, r: 0, facing: null });
  assert.deepEqual(engine.place('lawn'), { id: 'lawn', x: 0, z: 300, r: 20, facing: null });
  assert.deepEqual(engine.place('view'), { id: 'view', x: 0, z: -200, r: 10, facing: [300, -200] });
  assert.deepEqual([engine.place('green'), engine.place('gate')], [null, null]);
  // An Easter egg, a mission, and nothing at all: asking says nothing of where they are.
  assert.deepEqual([engine.place('wish'), engine.place('walk'), engine.place('nothing-of-the-kind')], [null, null, null]);
  // The list knows which rows those are.
  assert.deepEqual(ids(engine.journal()), ['dome', 'pool', 'lawn', 'late', 'view']);
  // The nearest: to its edge, so a wide place is near sooner than a small one; and the egg right beside the walker is nobody's.
  assert.equal(engine.nearest(at(4, 4)).id, 'dome');
  assert.equal(engine.nearest(at(26, 0)).id, 'pool');
  assert.equal(engine.nearest(at(24, 0)).id, 'dome');
  assert.equal(engine.nearest(at(0, 290)).id, 'lawn');
  // (Before it's been told where the walker is, it's from the middle of the map.)
  assert.equal(engine.nearest().id, 'dome');
  // A piece of the city that isn't built yet is no bar: it's built by the time the walker's near. (It can't be found till then.)
  const built = (chunk) => chunk !== 'west';
  engine.update(0.1, at(-100, 0, { built }));
  assert.ok(!engine.has('late'));
  assert.deepEqual(engine.nearest(at(-100, 0, { built })), { id: 'late', x: -100, z: 0, r: 5, facing: null });
  // Found, it's no longer one of them; and what came after it now is.
  engine.update(0.1, at(0, 0));
  assert.ok(engine.has('dome'));
  assert.deepEqual([engine.place('dome'), engine.place('gate')?.id], [null, 'gate']);
  assert.deepEqual(ids(engine.journal()), ['pool', 'lawn', 'gate', 'late', 'view']);
  assert.equal(engine.nearest(at(0, 0)).id, 'pool');
  // With every place found (or no place to make for) there's none: the egg and the mission are still to do, and aren't offered.
  const all = new Engine(pack, { store: memoryStore({ v: 1, found: { dome: 1, pool: 1, lawn: 1, gate: 1, late: 1, view: 1 }, parts: {} }) });
  assert.deepEqual([all.nearest(at(5, 5)), ids(all.journal()), all.has('wish'), all.has('walk'), all.has('green')], [null, [], false, false, false]);
});

test('in the game: the list can ask for somewhere new: the way to the nearest place not found, with its hint and no name, until it is found', () => {
  const pack = packOf(
    find('dome', near(0, 0, 10), { hint: 'A round roof' }),
    find('arch', near(200, 0, 10)),
    find('view', near(0, -200, 10, { facing: [300, -200], dwell: 1, still: true }), { hint: 'Look east from the steps' }),
    find('gate', near(0, 400, 5), { after: ['arch'] }),
    { id: 'wish', kind: 'egg', title: 'A Wish', hint: 'Not for telling', trigger: near(60, 0, 5) },
    { id: 'walk', kind: 'mission', title: 'A Walk', order: 'sequence', steps: [{ title: 'Out', trigger: near(500, 0, 5) }, { title: 'Back', trigger: near(520, 0, 5) }] },
  );
  const camera = (x, z) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, -x, 0, -z, 0, 0, 0, 0, 1] } });
  const { game, walk, Hud, env } = world();
  const seen = [];
  class Showing extends Hud {
    constructor(root, options) {
      super(root, options);
      this.options = options;
    }
    pin(find) { seen.push(find ? { ...find } : null); }
    way(way, back) { this.ways = [way, back]; }
    recall(entry) { seen.push(['recall', entry.id]); }
    found(entry) { seen.push(['found', entry.id]); }
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  game.camera = camera(0, -1);
  const go = (x, z, seconds = 0.2) => {
    Object.assign(walk.pos, { x, z });
    run(m, seconds);
  };
  const deg = (back) => Math.round((back.turn * 180) / Math.PI);
  // Beside the egg, and nearer the dome than the arch: it's the dome that's made for. The list's control is the screen's
  // way of asking, and what the screen is told has the place's hint and not its name.
  go(70, 0);
  assert.deepEqual([m.seeking, m.state.seeking], [null, null]);
  assert.equal(m.hud.options.seek(true), true);
  assert.deepEqual([m.seeking, m.state.seeking, m.revisiting], ['dome', 'dome', null]);
  assert.deepEqual(seen, [{ id: 'dome', kind: 'discovery', note: 'A round roof', seek: true }]);
  assert.ok(!JSON.stringify(seen).includes('Place dome'));
  // The way there is worked out beside the mission's own (there's none under way): sixty metres to its edge, off to the left looking up the street.
  go(70, 0);
  assert.equal(m.hud.ways[0], null);
  assert.deepEqual([m.hud.ways[1].id, m.hud.ways[1].metres, m.hud.ways[1].here, deg(m.hud.ways[1])], ['dome', 60, false, -90]);
  // It stays the place it was when it was asked for, though the walker's now nearer another.
  go(195, 60);
  assert.deepEqual([m.seeking, m.hud.ways[1].id], ['dome', 'dome']);
  // Found: said as any place is, and that's the end of it. The screen's told so before it's told of the find.
  seen.length = 0;
  go(0, 0);
  assert.deepEqual(seen, [null, ['found', 'dome']]);
  assert.deepEqual([m.seeking, m.state.seeking, m.engine.has('dome')], [null, null, true]);
  go(0, 0);
  assert.equal(m.hud.ways[1], null);
  assert.ok(!seen.some((x) => Array.isArray(x) && x[0] === 'recall'));
  // Asked again a little north of there: the view, which has a hint; in its place the way is to what's looked at from it.
  // (From the dome itself the view and the arch are as far as each other, and it's the one the pack has first.)
  assert.equal(m.engine.nearest({ x: 0, z: 0 }).id, 'arch');
  go(0, -20);
  seen.length = 0;
  assert.equal(m.seek(), true);
  assert.deepEqual(seen, [{ id: 'view', kind: 'discovery', note: 'Look east from the steps', seek: true }]);
  go(0, -200);
  assert.deepEqual([m.hud.ways[1].here, m.hud.ways[1].look, deg(m.hud.ways[1])], [true, true, 90]);
  // Stopped: the screen's told, and nothing was found by it.
  assert.equal(m.hud.options.seek(false), false);
  assert.deepEqual([m.seeking, seen.at(-1), m.engine.has('view')], [null, null, false]);
  // Somewhere to go back to takes its place, and somewhere new takes that one's: one or the other.
  go(100, 0);
  assert.equal(m.seek(), true);
  assert.equal(m.seeking, 'arch');
  assert.equal(m.revisit('dome'), true);
  assert.deepEqual([m.seeking, m.revisiting, seen.at(-1).id, seen.at(-1).seek], [null, 'dome', 'dome', undefined]);
  assert.equal(m.seek(), true);
  assert.deepEqual([m.seeking, m.revisiting, seen.at(-1).id, seen.at(-1).seek], ['arch', null, 'arch', true]);
  // Asking to stop going back, or to go back to what can't be, leaves somewhere new alone; and the other way about.
  const told = seen.length;
  assert.deepEqual([m.revisit(null), m.revisit('wish'), m.seeking, seen.length], [false, false, 'arch', told]);
  m.revisit('dome');
  const told2 = seen.length;
  assert.deepEqual([m.seek(false), m.revisiting, seen.length], [false, 'dome', told2]);
  // Following a mission lets go of it, as it does of the way back.
  m.seek();
  assert.equal(m.follow('walk'), true);
  assert.deepEqual([m.seeking, m.revisiting, m.state.following, seen.at(-1)], [null, null, 'walk', null]);
  // …and asking afterwards is a turn aside: the mission's still followed.
  assert.equal(m.seek(), true);
  assert.deepEqual([m.seeking, m.state.following], ['arch', 'walk']);
  // What's forgotten is still somewhere to make for; what its turn goes with, isn't.
  go(200, 0);
  assert.ok(m.engine.has('arch') && m.seeking === null);
  assert.equal(m.seek(), true);
  assert.equal(m.seeking, 'view');
  go(0, 380);
  m.seek(false);
  m.seek();
  assert.equal(m.seeking, 'gate');
  m.reset(['dome']);
  assert.equal(m.seeking, 'gate');
  m.reset(['arch']);
  assert.deepEqual([m.seeking, seen.at(-1)], [null, null]);
  // The egg is never the one, though it's nearest and has a hint; and with no place left there's nothing to ask for.
  go(60, 0);
  assert.ok(m.engine.has('wish'));
  m.reset(['wish']);
  for (const [x, z] of [[0, 0], [200, 0], [0, 400]]) go(x, z);
  game.camera = camera(1, 0);
  go(0, -200, 1.5);
  assert.deepEqual(['dome', 'arch', 'gate', 'view'].map((id) => m.engine.has(id)), [true, true, true, true]);
  go(58, 0, 0);
  seen.length = 0;
  assert.deepEqual([m.seek(), m.seeking, seen.length, m.engine.has('wish')], [false, null, 0, false]);
  // A screen that knows nothing of it isn't asked.
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  run(quiet, 0.2);
  assert.doesNotThrow(() => (quiet.seek(), run(quiet, 0.2), quiet.seek(false)));
  assert.equal(quiet.seeking, null);
});

test('in the game: something found can be gone back to: the way is shown until the walker is there, and then it is said over again', () => {
  const pack = packOf(
    find('dome', near(0, 0, 10), { note: 'A concrete shell.' }),
    find('view', near(0, -200, 10, { facing: [300, -200], dwell: 1, still: true })),
    find('far', near(900, 900)),
    { id: 'wish', kind: 'egg', title: 'A Wish', done: 'It won’t come true if it’s told.', trigger: near(60, 0, 5) },
  );
  const camera = (x, z) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, -x, 0, -z, 0, 0, 0, 0, 1] } });
  const { game, walk, said, Hud, env } = world();
  const seen = [];
  class Showing extends Hud {
    constructor(root, options) {
      super(root, options);
      this.options = options;
    }
    pin(find) { seen.push(['pin', find?.id ?? null, find?.kind ?? null, find?.title ?? null]); }
    way(way, back) { this.ways = [way, back]; }
    recall(entry) { seen.push(['recall', entry.id]); }
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  game.camera = camera(0, -1);
  const go = (x, z, seconds = 0.2) => {
    Object.assign(walk.pos, { x, z });
    run(m, seconds);
  };
  const deg = (back) => Math.round((back.turn * 180) / Math.PI);
  go(300, 300);
  // Nothing's found: nothing can be gone back to, whatever's asked. (The egg isn't given away by asking.)
  assert.deepEqual([m.revisit('dome'), m.revisit('wish'), m.revisit('nothing-of-the-kind'), m.revisiting, m.state.revisiting], [false, false, false, null, null]);
  go(0, 0);
  go(60, 0);
  game.camera = camera(1, 0);
  go(0, -200, 1.5);
  game.camera = camera(0, -1);
  assert.ok(m.engine.has('dome') && m.engine.has('wish') && m.engine.has('view'));
  // The list's control is the screen's way of asking: it's handed revisit.
  seen.length = 0;
  go(0, 100);
  assert.equal(m.hud.options.revisit('dome'), true);
  assert.deepEqual([m.revisiting, m.state.revisiting], ['dome', 'dome']);
  assert.deepEqual(seen, [['pin', 'dome', 'discovery', 'Place dome']]);
  // The way back is worked out beside the mission's own (there's none under way): ninety metres to its edge, dead ahead looking up the street…
  go(0, 100);
  assert.equal(m.hud.ways[0], null);
  assert.deepEqual([m.hud.ways[1].id, m.hud.ways[1].metres, m.hud.ways[1].here, deg(m.hud.ways[1])], ['dome', 90, false, 0]);
  // …and off to the left from further east.
  go(100, 100);
  assert.equal(deg(m.hud.ways[1]), -45);
  // Another is chosen: that one instead.
  assert.equal(m.revisit('wish'), true);
  assert.deepEqual(seen.at(-1), ['pin', 'wish', 'egg', 'A Wish']);
  go(100, 100);
  assert.equal(m.hud.ways[1].id, 'wish');
  // One that can't be: nothing's being gone back to any more, and the screen is told so.
  assert.equal(m.revisit('far'), false);
  assert.deepEqual([m.revisiting, seen.at(-1)], [null, ['pin', null, null, null]]);
  go(100, 100);
  assert.equal(m.hud.ways[1], null);
  // There: it's let go of, said over again, and the game makes its small sound. Once.
  m.revisit('wish');
  seen.length = 0;
  said.length = 0;
  go(58, 0);
  assert.deepEqual(seen, [['pin', null, null, null], ['recall', 'wish']]);
  assert.deepEqual([m.revisiting, m.hud.ways[1], said.filter((s) => s === 'sfx ready').length], [null, null, 1]);
  go(58, 0, 1);
  assert.equal(seen.length, 2);
  // Asked for from inside the place: it's said over again at once.
  seen.length = 0;
  assert.equal(m.revisit('wish'), true);
  go(58, 0);
  assert.deepEqual(seen.map((s) => s[0]), ['pin', 'pin', 'recall']);
  // A view's place is somewhere to be, not somewhere to look from: being there is enough, whichever way the eye is turned.
  seen.length = 0;
  m.revisit('view');
  go(0, -150);
  assert.deepEqual([m.hud.ways[1].here, m.hud.ways[1].look, m.hud.ways[1].metres], [false, false, 40]);
  go(0, -195);
  assert.deepEqual(seen.at(-1), ['recall', 'view']);
  // Stopped by asking for nothing.
  m.revisit('dome');
  assert.equal(m.revisit(null), false);
  assert.equal(m.revisiting, null);
  // Forgotten while it's being gone back to: it's let go of. (Something else forgotten: it isn't.)
  m.revisit('dome');
  m.reset(['wish']);
  assert.equal(m.revisiting, 'dome');
  m.reset(['dome']);
  assert.deepEqual([m.revisiting, seen.at(-1)], [null, ['pin', null, null, null]]);
  // (A screen that knows nothing of it isn't asked: the checks' own, and whatever a city brings.)
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  Object.assign(plain.walk.pos, { x: 0, z: 0 });
  run(quiet, 0.2);
  assert.doesNotThrow(() => (quiet.revisit('dome'), run(quiet, 0.2)));
});

test('in the game: a mission is followed from the list: the line is its own from the first, another’s step is said without taking it, and what was being gone back to is let go of', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf(
    find('dome', near(0, 0, 10)),
    { id: 'walk', kind: 'mission', title: 'The Walk', order: 'sequence', steps: [step('Out', near(100, 0)), step('Further', near(200, 0))] },
    { id: 'rounds', kind: 'mission', title: 'Rounds', steps: [step('One', near(0, 50)), step('Two', near(0, 100))] },
  );
  const camera = (x, z) => ({ matrixWorld: { elements: [1, 0, 0, 0, 0, 1, 0, 0, -x, 0, -z, 0, 0, 0, 0, 1] } });
  const { game, walk, Hud, env } = world();
  const seen = [];
  class Showing extends Hud {
    constructor(root, options) {
      super(root, options);
      this.options = options;
    }
    tally(tally, current) { this.current = current; }
    step(entry, done, total, step, current) {
      seen.push(['step', entry.id, done, total, current?.id ?? null]);
      this.current = current;
    }
    pin(find) { seen.push(['pin', find?.id ?? null]); }
    way(way, back) { this.ways = [way, back]; }
    next(step) { this.named = step; }
    recall() {}
  }
  const m = new Missions(game, pack, { Hud: Showing, store: memoryStore(), env, grace: 0 });
  game.camera = camera(1, 0);
  const go = (x, z, seconds = 0.2) => {
    Object.assign(walk.pos, { x, z });
    run(m, seconds);
  };
  go(0, 0);
  go(0, -40);
  assert.ok(m.engine.has('dome'));
  assert.deepEqual([m.state.following, m.hud.current, m.hud.ways[0]], [null, null, null]);
  // The list's control is the screen's way of asking: it's handed follow. The line is the mission's at once, with nothing of it done…
  assert.equal(m.hud.options.follow('walk'), true);
  assert.deepEqual([m.state.following, m.hud.current, m.state.current], ['walk', { id: 'walk', title: 'The Walk', done: 0, total: 2 }, { id: 'walk', title: 'The Walk', done: 0, total: 2 }]);
  // …and the way to its first step is worked out like any other: to the edge of the place, and how far round from where the eye is turned.
  go(0, -40);
  const way = m.hud.ways[0];
  assert.equal(way.id, 'walk');
  assert.ok(Math.abs(way.metres - (Math.hypot(100, 40) - 5)) < 1e-6 && way.turn > 0 && way.turn < Math.PI / 2, JSON.stringify(way));
  // …and the screen is told which of its steps that is, by name.
  assert.deepEqual(m.hud.named, { id: 'walk', index: 0, title: 'Out' });
  // Another mission's step is said as that mission's, and the line stays with the one that's followed.
  seen.length = 0;
  go(0, 50);
  assert.deepEqual(seen, [['step', 'rounds', 1, 2, 'walk']]);
  assert.deepEqual([m.hud.current.id, m.hud.ways[0].id, m.hud.named.title], ['walk', 'walk', 'Out']);
  // Going back to something is a turn aside: the mission's still followed. Following a mission lets go of what was being gone back to.
  seen.length = 0;
  assert.equal(m.revisit('dome'), true);
  assert.deepEqual([m.revisiting, m.state.following], ['dome', 'walk']);
  assert.equal(m.follow('rounds'), true);
  assert.deepEqual([m.revisiting, m.state.following, m.hud.current], [null, 'rounds', { id: 'rounds', title: 'Rounds', done: 1, total: 2 }]);
  assert.deepEqual(seen, [['pin', 'dome'], ['pin', null]]);
  // Stopped, the line is whichever got somewhere last (and the step that's named is that one's: the one of its two that's left);
  // and what can't be followed isn't, with nothing said of why.
  assert.equal(m.follow(null), false);
  assert.deepEqual([m.state.following, m.hud.current.id], [null, 'rounds']);
  go(0, 50);
  assert.deepEqual(m.hud.named, { id: 'rounds', index: 1, title: 'Two' });
  assert.deepEqual([m.follow('dome'), m.follow('nothing-of-the-kind'), m.state.following], [false, false, null]);
  // (Stopping doesn't let go of what's being gone back to: nothing else was asked for.)
  m.revisit('dome');
  m.follow(null);
  assert.equal(m.revisiting, 'dome');
  // A screen that knows nothing of any of it isn't upset by it.
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  Object.assign(plain.walk.pos, { x: 0, z: -40 });
  run(quiet, 0.2);
  assert.doesNotThrow(() => {
    quiet.follow('walk');
    Object.assign(plain.walk.pos, { x: 0, z: 50 });
    run(quiet, 0.2);
  });
  assert.equal(quiet.state.current.id, 'walk');
  // …and before there's a screen at all, it's still a choice the Engine keeps.
  const early = world();
  const unseen = new Missions(early.game, pack, { Hud: early.Hud, store: memoryStore(), env: early.env, grace: 5 });
  assert.equal(unseen.follow('walk'), true);
  assert.equal(unseen.state.following, 'walk');
});

test('in the game: a race run again is said to the screen and on the bus; a better time is made as much of as finding it was', () => {
  const step = (title, trigger) => ({ title, trigger });
  const pack = packOf({ id: 'lap', kind: 'mission', title: 'The Lap', order: 'sequence', within: 30, again: true, effect: ['fanfare', 'confetti'], steps: [step('Off', near(0, 0, 5, { dwell: 1, still: true })), step('Half way', near(50, 0)), step('Home', near(0, 0, 10))] });
  const { game, walk, said, Hud, env } = world();
  const seen = [];
  class Timing extends Hud {
    found(entry, tally, current, took) { seen.push(['found', entry.id, took, tally.found]); }
    again(entry, ran, current) { seen.push(['again', entry.id, ran.took, ran.best, ran.was, ran.better, current]); }
  }
  game.emit = (name, data) => void said.push(name === 'missionAgain' ? `emit ${name} ${data.id} ${data.took} ${data.best} ${data.better} ${data.city}` : `emit ${name} ${data.id}`);
  const m = new Missions(game, pack, { Hud: Timing, store: memoryStore(), env, grace: 0 });
  const go = (x, seconds) => {
    Object.assign(walk.pos, { x, z: 0 });
    run(m, seconds);
  };
  const lap = (out) => { go(0, 1.3); go(25, out); go(50, 0.2); go(25, out); go(0, 0.2); };
  lap(4);
  const first = seen.find((x) => x[0] === 'found');
  assert.deepEqual([first[1], first[3], typeof first[2], first[2] > 7 && first[2] < 10], ['lap', 1, 'number', true]);
  assert.ok(said.includes('sfx fanfare') && said.includes('confetti') && said.includes('emit missionFound lap'));
  // Slower: said, with the game's small sound and no more.
  seen.length = 0;
  said.length = 0;
  go(300, 0.5);
  lap(6);
  const slower = seen.find((x) => x[0] === 'again');
  assert.deepEqual([slower[1], slower[3], slower[4], slower[5], slower[6]], ['lap', first[2], first[2], false, null]);
  assert.ok(slower[2] > first[2]);
  assert.ok(!said.includes('sfx fanfare') && !said.includes('confetti') && !said.some((x) => x.startsWith('emit missionFound')));
  assert.equal(said.filter((x) => x === 'sfx ready').length, 3); // (its two steps, and the finish)
  assert.deepEqual(said.filter((x) => x.startsWith('emit missionAgain')), [`emit missionAgain lap ${slower[2]} ${first[2]} false test`]);
  assert.deepEqual(seen.filter((x) => x[0] === 'found'), []);
  // Faster: a new best, with all that finding it had.
  seen.length = 0;
  said.length = 0;
  go(300, 0.5);
  lap(2);
  const faster = seen.find((x) => x[0] === 'again');
  assert.deepEqual([faster[3], faster[4], faster[5]], [faster[2], first[2], true]);
  assert.ok(faster[2] < first[2]);
  assert.ok(said.includes('sfx fanfare') && said.includes('confetti'));
  assert.deepEqual([m.state.tally.found, m.engine.best.lap], [1, faster[2]]);
  // (A screen that knows nothing of it isn't asked.)
  const plain = world();
  const quiet = new Missions(plain.game, pack, { Hud: plain.Hud, store: memoryStore(), env: plain.env, grace: 0 });
  const walkOf = (x, seconds) => { Object.assign(plain.walk.pos, { x, z: 0 }); run(quiet, seconds); };
  assert.doesNotThrow(() => { for (let n = 0; n < 2; n++) { walkOf(0, 1.3); walkOf(25, 2); walkOf(50, 0.2); walkOf(25, 2); walkOf(0, 0.2); walkOf(300, 0.5); } });
  assert.ok(plain.said.some((x) => x.startsWith('emit missionAgain')));
});

test('in the game: a race’s clock runs on while the walker is indoors, and the tracker lets go of one that is over', () => {
  const RACE = packOf({ id: 'race', kind: 'mission', title: 'The Race', order: 'sequence', within: 10, steps: [{ title: 'Off', trigger: near(0, 0) }, { title: 'Half way', trigger: near(50, 0) }, { title: 'Home', trigger: near(100, 0) }] });
  const { game, walk, said, Hud, env } = world();
  // (A HUD that also notes which mission it's been told is under way, a lapse, and what it's given to ask the time with.)
  let clock = null;
  class Noting extends Hud {
    constructor(root, options) {
      super();
      clock = options.clock;
    }
    tally(tally, current) { this.tracked = current?.id ?? null; }
    lapse(entry) { said.push(`lapse ${entry.id}`); }
  }
  game.explore.interiors = { state: { inside: null } };
  const m = new Missions(game, RACE, { Hud: Noting, store: memoryStore(), env, grace: 0 });
  Object.assign(walk.pos, { x: 0, z: 0 });
  run(m, 0.5);
  assert.equal(m.hud.tracked, 'race');
  assert.deepEqual(clock(), { id: 'race', left: 10, within: 10 });
  Object.assign(walk.pos, { x: 50, z: 0 });
  run(m, 1);
  assert.ok(Math.abs(clock().left - 9) < 0.11, `${clock().left} s left`);
  // Through a door for four seconds: nothing's asked in there, and nothing's shown…
  game.explore.interiors.state.inside = 'a-foyer';
  run(m, 4);
  assert.equal(m.live, false);
  game.explore.interiors.state.inside = null;
  run(m, 0.2);
  // …but the clock didn't stop for it.
  assert.ok(Math.abs(clock().left - 4.8) < 0.16, `${clock().left} s left`);
  assert.ok(!said.includes('lapse race'));
  // In again, for longer than is left: out of time, said on coming out, and the tracker has nothing under way.
  game.explore.interiors.state.inside = 'a-foyer';
  run(m, 6);
  game.explore.interiors.state.inside = null;
  run(m, 0.2);
  assert.ok(said.includes('lapse race'));
  assert.equal(clock(), null);
  assert.equal(m.hud.tracked, null);
  // One given up at its first step says nothing, and the tracker lets go of it all the same.
  Object.assign(walk.pos, { x: 0, z: 0 });
  run(m, 0.3);
  assert.equal(m.hud.tracked, 'race');
  Object.assign(walk.pos, { x: 20, z: 0 });
  const before = said.filter((w) => w === 'lapse race').length;
  run(m, 10.5);
  assert.equal(said.filter((w) => w === 'lapse race').length, before);
  assert.equal(m.hud.tracked, null);
});

test('in the game: its F spots go into the street’s list, follow it when the list is a new one, and leave with the walker', () => {
  const { game, walk, said, Hud, env } = world();
  const m = new Missions(game, PACK, { Hud, store: memoryStore(), env, grace: 0 });
  const first = game.explore.spots;
  run(m, 0.2);
  assert.deepEqual(first.map((s) => s.id), ['bench', 'find:wish']);
  assert.deepEqual([first[1].label, first[1].x, first[1].z, first[1].r], ['Make a wish', 20, 0, 1.4]);
  run(m, 1);
  assert.equal(first.length, 2); // (put in once, not every frame)

  // The street is entered again: a fresh list (world/Lobby.js and cities/norfolk/Ground.js both make one).
  const second = (game.explore.spots = [{ id: 'bench' }]);
  run(m, 0.1);
  assert.deepEqual(first.map((s) => s.id), ['bench']);
  assert.deepEqual(second.map((s) => s.id), ['bench', 'find:wish']);

  // Upstairs, behind the curtain, or with something scripted going on: not ours to be in.
  for (const away of [() => (game.explore.world = 'office'), () => (game.curtain = true), () => (game.explore.cinematic = {}), () => (game.explore.active = false)]) {
    away();
    run(m, 0.1);
    assert.deepEqual(second.map((s) => s.id), ['bench']);
    assert.equal(m.live, false);
    Object.assign(game, { curtain: false });
    Object.assign(game.explore, { world: 'lobby', cinematic: null, active: true });
    run(m, 0.1);
    assert.deepEqual(second.map((s) => s.id), ['bench', 'find:wish']);
  }

  // F, as Explore presses it (spot.act): found there and then, with what it asked for, and the spot's gone.
  Object.assign(walk.pos, { x: 20, z: 0.5 });
  said.length = 0;
  second[1].act();
  assert.deepEqual(said, ['sfx ding', 'confetti', 'toast wish', 'emit missionFound wish']);
  run(m, 0.1);
  assert.deepEqual(second.map((s) => s.id), ['bench']);
  m.destroy();
  assert.equal(said.at(-1), 'hud gone');
});

test('on the stream: nothing is asked, nothing is found, nothing is shown, and no spot is anywhere', () => {
  for (const env of [page({ search: '?city=norfolk&stream=1' }), page({ classes: ['stream'] }), page({ streaming: true })]) {
    const { game, walk, said, Hud } = world({ env });
    const m = new Missions(game, PACK, { Hud, store: memoryStore(), env, grace: 0 });
    Object.assign(walk.pos, { x: 0, z: 0 });
    run(m, 3);
    assert.deepEqual(said, []);
    assert.deepEqual(game.explore.spots.map((s) => s.id), ['bench']);
    assert.deepEqual([m.live, m.hud, m.state.onAir, m.state.tally.found], [false, null, true, 0]);
  }
  // …and one that goes on air part way through is put away at once.
  const classes = [];
  const env = page({ classes });
  const { game, said, Hud } = world({ env });
  const m = new Missions(game, PACK, { Hud, store: memoryStore(), env, grace: 0 });
  run(m, 0.2);
  assert.deepEqual(game.explore.spots.map((s) => s.id), ['bench', 'find:wish']);
  game.stream = {};
  run(m, 0.2);
  assert.deepEqual(game.explore.spots.map((s) => s.id), ['bench']);
  assert.equal(said.at(-1), 'hud hidden');
  assert.equal(m.live, false);
});

test('while a picture is being taken nothing is over it', () => {
  const classes = [];
  const env = page({ classes });
  const { game, said, Hud } = world({ env });
  const m = new Missions(game, PACK, { Hud, store: memoryStore(), env, grace: 0 });
  run(m, 0.2);
  assert.equal(said.at(-1), 'hud shown');
  classes.push('photo');
  run(m, 0.2);
  assert.equal(said.at(-1), 'hud hidden');
});

test('attach: a city with a pack has it set going; the stream, ?missions=0 and a city with none have nothing', async () => {
  const fetched = [];
  const source = () => (fetched.push(1), Promise.resolve({ pack: { city: 'test', entries: [find('dome', near(0, 0, 10))] } }));
  for (const [env, more] of [[page({ search: '?stream=1' }), {}], [page({ classes: ['stream'] }), {}], [page({ search: '?missions=0' }), {}], [page(), { stream: true }], [page(), { pack: undefined }]]) {
    const { game, Hud } = world({ env });
    assert.equal(await attach(game, { pack: source, Hud, env, store: memoryStore(), ...more }), null);
    assert.equal(game.missions, undefined);
  }
  assert.equal(fetched.length, 0); // (not so much as fetched)

  const { game, walk, said, Hud, env } = world();
  const m = await attach(game, { pack: source, Hud, env, store: memoryStore(), grace: 0 });
  assert.ok(m instanceof Missions && game.missions === m);
  assert.equal(await attach(game, { pack: source, Hud, env }), m); // (once)
  Object.assign(walk.pos, { x: 0, z: 0 });
  for (let i = 0; i < 4; i++) game.tick(0.05);
  assert.ok(said.includes('toast dome'));

  // Another city's pack, a pack that breaks the rules, an effect there isn't: refused, and the game is as it was.
  const other = world();
  await assert.rejects(attach(other.game, { pack: { pack: { city: 'elsewhere', entries: [find('dome', near(0, 0))] } }, Hud: null, env: other.env }), /is for "elsewhere"/);
  await assert.rejects(attach(other.game, { pack: { pack: { city: 'test', entries: [find('dome', near(0, 0), { title: 'Suite 1800' })] } }, Hud: null, env: other.env }), PackError);
  await assert.rejects(attach(other.game, { pack: { pack: { city: 'test', entries: [find('dome', near(0, 0), { effect: 'fireworks' })] } }, Hud: null, env: other.env, store: memoryStore() }), /an effect there isn't: "fireworks"/);
  assert.equal(other.game.missions, undefined);
  // A city's own effect, exported beside its pack.
  let lit = 0;
  const own = await attach(other.game, { pack: { pack: { city: 'test', entries: [find('dome', near(500, 500), { effect: 'fireworks' })] }, effects: { fireworks: () => lit++ } }, Hud: null, env: other.env, store: memoryStore(), grace: 0 });
  run(own, 0.2);
  assert.equal(lit, 1);
});

// ------------------------------------------------------------------ the packs that ship

const PACKS = { norfolk: norfolkPack, sf: sfPack };
/** Every word a pack shows, with where it is. */
function* shown(pack) {
  if (pack.title) yield ['title', pack.title];
  if (pack.done) yield ['done', pack.done];
  for (const e of pack.entries) {
    for (const k of ['title', 'note', 'hint', 'clue', 'done']) if (e[k]) yield [`${e.id}.${k}`, e[k]];
    for (const s of e.steps ?? []) yield [`${e.id}.step`, s.title];
    const labels = (t) => (t.of ? t.of.flatMap(labels) : t.label ? [t.label] : []);
    for (const t of [e.trigger, ...(e.steps ?? []).map((s) => s.trigger)].filter(Boolean)) for (const label of labels(t)) yield [`${e.id}.label`, label];
  }
}
const points = (t) => (t.of ? t.of.flatMap(points) : t.at ? [t] : []);

test('each pack that ships is a pack, for its own city, with effects there are', () => {
  for (const [city, raw] of Object.entries(PACKS)) {
    assert.deepEqual(checkPack(raw), [], city);
    const pack = definePack(raw);
    assert.equal(pack.city, city);
    assert.ok(CITIES[city], `${city} is a city`);
    assert.equal(pack.world, 'lobby');
    for (const e of pack.entries) for (const name of e.effect ?? []) assert.ok(EFFECTS[name], `${city}: ${e.id}: ${name}`);
    const kinds = new Set(pack.entries.map((e) => e.kind));
    assert.ok(kinds.has('discovery') && kinds.has('egg') && kinds.has('mission'), `${city} has all three kinds`);
  }
});

test('every word they show passes this module’s rules, and the stream’s own two', () => {
  let n = 0;
  for (const [city, raw] of Object.entries(PACKS))
    for (const [where, text] of shown(raw)) {
      assert.deepEqual(lint(text), [], `${city}: ${where}: ${text}`);
      const both = checked(text);
      assert.ok(both.ok, `${city}: ${where}: "${text}" is refused by the stream's ${both.by} check: ${both.why}`);
      n++;
    }
  assert.ok(n > 80, `${n} pieces of text`);
});

test('Norfolk’s says nothing the map names: no building, business, street or park by its name', () => {
  const data = JSON.parse(readFileSync(new URL('../src/cities/norfolk/osm-scope.json', import.meta.url), 'utf8'));
  const names = new Set();
  for (const list of [data.buildings, data.streets, data.areas, data.points ?? []]) for (const thing of list) if (typeof thing.name === 'string' && thing.name.trim().length > 3) names.add(thing.name.trim().toLowerCase());
  assert.ok(names.size > 100 && names.has('scope arena') && names.has('monticello avenue'), `${names.size} names`);
  for (const [where, text] of shown(norfolkPack)) {
    const said = text.toLowerCase();
    for (const name of names) assert.ok(!said.includes(name), `${where}: "${text}" has "${name}" in it`);
  }
});

test('Norfolk’s is inside the city’s walk, and isn’t switched on for San Francisco', () => {
  assert.deepEqual(norfolkPack.bounds, { minX: WALK.minX, maxX: WALK.maxX, minZ: WALK.minZ, maxZ: WALK.maxZ });
  assert.equal(typeof CITIES.norfolk.missions, 'function');
  // San Francisco is as it was: its manifest names no pack, so none of this is fetched there.
  assert.equal(CITIES.sf.missions, undefined);
});

// The second set (the parts of town built out since the first): walked through here as the Engine walks them,
// with nothing of the game. tests/missions-test.mjs checks the same points against the real ground.
const SECOND = ['avenue-of-trees', 'painted-walls', 'square-station', 'footbridge', 'landing-jets'];

test('Norfolk’s second set: seven more places, two more Easter eggs and one more mission, none on top of another', () => {
  const pack = definePack(norfolkPack);
  // (How many there are of each kind in all is counted with the newest set, below.)
  for (const id of [...SECOND, 'sail-roof', 'tail-fountain', 'soaked', 'missed-the-tram', 'crosstown']) assert.ok(pack.entries.some((e) => e.id === id), id);
  // Walking up to one place isn't walking up to another: no two places' circles overlap.
  const discs = pack.entries.filter((e) => e.kind === 'discovery' && e.trigger.type === 'near').map((e) => [e.id, e.trigger]);
  for (const [a, ta] of discs)
    for (const [b, tb] of discs) {
      if (a >= b) continue;
      const d = Math.hypot(ta.at[0] - tb.at[0], ta.at[1] - tb.at[1]);
      assert.ok(d > ta.r + tb.r, `${a} and ${b} are ${d.toFixed(0)} m apart, and their circles are ${ta.r} and ${tb.r}`);
    }
  // Only the kinds of trigger there already were, and nothing asks for F that the first set didn't.
  const leaves = (t) => (t.of ? t.of.flatMap(leaves) : [t]);
  const second = pack.entries.filter((e) => [...SECOND, 'sail-roof', 'tail-fountain', 'soaked', 'missed-the-tram', 'crosstown'].includes(e.id));
  assert.deepEqual([...new Set(second.flatMap((e) => leaves(e.trigger)).map((t) => t.type))].sort(), ['near']);
});

test('Norfolk’s second set: Crosstown is its places one after another, and only in that order', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const crosstown = by.crosstown;
  assert.equal(crosstown.trigger.type, 'sequence');
  assert.equal(crosstown.trigger.within, undefined); // (a walk, not a race)
  assert.deepEqual(crosstown.steps.map((s) => s.title), ['The avenue of trees', 'The painted walls', 'The station on the square', 'The footbridge', 'The jets on the landing']);
  // Each step is the place itself: the same point and the same reach.
  SECOND.forEach((id, i) => assert.deepEqual(crosstown.trigger.of[i], by[id].trigger, id));
  // It ends at the river, a long way south of where it begins: about a mile, a leg at a time.
  const legs = crosstown.trigger.of.slice(1).map((t, i) => Math.hypot(t.at[0] - crosstown.trigger.of[i].at[0], t.at[1] - crosstown.trigger.of[i].at[1]));
  const metres = legs.reduce((a, b) => a + b, 0);
  assert.ok(metres > 1200 && metres < 2200, `${metres.toFixed(0)} m`);
  assert.ok(crosstown.trigger.of.at(-1).at[1] - crosstown.trigger.of[0].at[1] > 1000);

  const engine = new Engine(pack);
  const said = [];
  engine.on('step', ({ entry, done, total }) => said.push(`${entry.id} ${done}/${total}`));
  engine.on('found', ({ entry }) => said.push(entry.id));
  const stand = (id, seconds = 0.2, more = {}) => {
    const [x, z] = by[id].trigger.at;
    for (let t = 0; t < seconds; t += 0.1) engine.update(0.1, at(x, z, more));
  };
  // The wrong end first: the places are found, but the walk hasn't begun.
  stand('landing-jets');
  stand('footbridge');
  assert.deepEqual(said, ['landing-jets', 'footbridge']);
  assert.equal(engine.current(), null);
  // The avenue isn't there to be found until its trees are (and the street says when).
  stand('avenue-of-trees', 0.2, { built: (id) => id !== 'trees-brambleton' });
  assert.ok(!engine.has('avenue-of-trees'));
  // (The mission's own step isn't a piece of the city: it's the ground, and the ground is there.)
  assert.deepEqual(said.slice(2), ['crosstown 1/5']);
  said.length = 0;
  for (const id of SECOND) stand(id);
  assert.deepEqual(said, ['avenue-of-trees', 'painted-walls', 'crosstown 2/5', 'square-station', 'crosstown 3/5', 'crosstown 4/5', 'crosstown']);
  assert.ok(engine.has('crosstown'));
});

test('Norfolk’s second set: its two Easter eggs are for standing still, in the jets and at the stop', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const engine = new Engine(pack);
  const [jx, jz] = by['landing-jets'].trigger.at;
  const [sx, sz] = by['square-station'].trigger.at;
  const wait = (x, z, seconds, speed = 0) => { for (let t = 0; t < seconds; t += 0.25) engine.update(0.25, at(x, z, { speed })); };

  // The jets: found from their edge; the egg is for the middle, and for stopping there.
  wait(jx + 8, jz, 5);
  assert.ok(engine.has('landing-jets') && !engine.has('soaked'));
  wait(jx, jz, 5, 3.3); // (run through the middle, round and round)
  assert.ok(!engine.has('soaked'));
  wait(jx + 0.5, jz - 0.5, 1.75);
  assert.ok(!engine.has('soaked'));
  wait(jx + 0.5, jz - 0.5, 0.5);
  assert.ok(engine.has('soaked'));

  // The stop: eight seconds of standing anywhere at it, and walking about starts the count again.
  wait(sx - 6, sz + 4, 7.5);
  assert.ok(engine.has('square-station') && !engine.has('missed-the-tram'));
  wait(sx - 5, sz + 4, 0.5, 1.5);
  wait(sx - 5, sz + 4, 7.5);
  assert.ok(!engine.has('missed-the-tram'));
  wait(sx - 5, sz + 4, 0.5);
  assert.ok(engine.has('missed-the-tram'));
  // And every place there is to find still ends in the one egg that's for all of them.
  assert.equal(by['seen-it-all'].trigger.kind, 'discovery');
  assert.ok(!engine.has('seen-it-all'));
});

// The third set: views. A place to stand, and a thing to look at from it.
const VIEWS = ['dome-over-water', 'hall-across-boulevard', 'ship-from-quay', 'town-over-inlet'];

test('Norfolk’s third set: four views, one more Easter egg and one more mission; each view a place to stand and a thing well off to look at', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  // (How many there are of each kind in all is counted with the newest set, below.)
  for (const id of [...VIEWS, 'golden-hour', 'postcards']) assert.ok(by[id], id);
  for (const id of VIEWS) {
    const e = by[id];
    assert.equal(e?.kind, 'discovery', id);
    const t = e.trigger;
    assert.equal(t.type, 'near', id);
    // A small place to stand (the second set's test, above, has it clear of every other place's circle)…
    assert.ok(t.r <= 6, `${id}: r ${t.r}`);
    // …stood at, still, for a moment, with the eye toward the thing…
    assert.ok(t.still && t.dwell >= 1 && t.dwell <= 3 && t.arc <= 30, `${id}: ${JSON.stringify(t)}`);
    // …which is far enough off to be the same way from anywhere in that place, and near enough to be seen.
    const d = Math.hypot(t.facing[0] - t.at[0], t.facing[1] - t.at[1]);
    assert.ok(d >= 20 * t.r && d <= 250, `${id}: what it looks at is ${d.toFixed(0)} m off`);
    // The list says where to stand and which way to look, before it's found.
    assert.ok(e.hint.startsWith('From '), `${id}: "${e.hint}"`);
  }
  // The two that look at a piece of the city built in its own time wait for it.
  assert.deepEqual([by['dome-over-water'].chunk, by['hall-across-boulevard'].chunk], ['arena', 'hall']);
  // The mission is the four of them found, in whatever order.
  const cards = by.postcards;
  assert.equal(cards.trigger.type, 'all');
  assert.deepEqual(cards.trigger.of, VIEWS.map((id) => ({ type: 'found', ids: [id] })));
  assert.deepEqual(cards.steps.map((s) => s.title), ['The dome, over the water', 'The hall, across the boulevard', 'The ship, from the quay', 'The town, over the inlet']);
  // The egg is for looking one way from anywhere along a walk: at something far out of the city.
  const sun = by['golden-hour'].trigger;
  assert.equal(by['golden-hour'].kind, 'egg');
  assert.equal(sun.type, 'area');
  assert.ok(sun.still && sun.dwell >= 3 && sun.arc <= 15, JSON.stringify(sun));
  const { bounds } = pack;
  assert.ok(sun.facing[0] < bounds.minX - 1000, `the sun is at (${sun.facing})`);
});

test('Norfolk’s third set: a view is found by standing still and looking, and Postcards is the four of them', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const said = [];
  const engine = new Engine(pack);
  engine.on('found', ({ entry }) => VIEWS.concat('postcards', 'golden-hour').includes(entry.id) && said.push(entry.id));
  engine.on('step', ({ entry, done, total }) => entry.id === 'postcards' && said.push(`postcards ${done}/${total}`));
  const stand = (id, seconds, more = {}) => {
    const t = by[id].trigger;
    for (let s = 0; s < seconds; s += 0.25) engine.update(0.25, eyed(t.at[0], t.at[1], t.facing[0], t.facing[1], more));
  };

  // The dome over the water: not with one's back to it, not walking through with it ahead, not at a glance…
  stand('dome-over-water', 4, { off: 180 });
  stand('dome-over-water', 4, { off: 40 });
  stand('dome-over-water', 4, { speed: 1.5 });
  stand('dome-over-water', 1.25);
  stand('dome-over-water', 0.25, { off: 90 });
  stand('dome-over-water', 1.25);
  assert.deepEqual(said, []);
  // …and not before the dome is up.
  stand('dome-over-water', 4, { built: (id) => id !== 'arena' });
  assert.deepEqual(said, []);
  // Standing there, looking at it: found, and the first of the four.
  stand('dome-over-water', 1.5);
  assert.deepEqual(said, ['dome-over-water', 'postcards 1/4']);
  // (The pool's own places aren't found from there: it's south of the pool's rim, and well off the dome's doors.)
  assert.ok(!engine.has('reflecting-pool') && !engine.has('great-dome') && !engine.has('colonnade'));

  // The rest, in no particular order.
  stand('town-over-inlet', 2);
  stand('ship-from-quay', 2);
  assert.ok(!engine.has('battleship-pier') && !engine.has('riverfront'));
  stand('hall-across-boulevard', 2);
  assert.deepEqual(said, ['dome-over-water', 'postcards 1/4', 'town-over-inlet', 'postcards 2/4', 'ship-from-quay', 'postcards 3/4', 'hall-across-boulevard', 'postcards']);

  // The sun: from either end of the river walk, looked into for four seconds on end; and from nowhere else.
  const sun = by['golden-hour'].trigger;
  const [x0, z0, x1, z1] = sun.box;
  const gaze = (x, z, seconds, more = {}) => { for (let s = 0; s < seconds; s += 0.25) engine.update(0.25, eyed(x, z, sun.facing[0], sun.facing[1], more)); };
  gaze(x0 + 2, z0 + 2, 6, { off: 20 });
  gaze(x0 - 20, z0 + 2, 6);
  gaze(x1 - 2, z1 - 2, 3.75);
  assert.ok(!engine.has('golden-hour'));
  gaze(x1 - 2, z1 - 2, 0.25);
  assert.ok(engine.has('golden-hour'));
  assert.equal(said.at(-1), 'golden-hour');
});

// The fourth: a race. Round the dome against the clock, and (unsaid) the other way.
const DOME = [-14.8, -37.1];
/** Round the dome at a steady speed from its north side, `turn` 1 by the east: where the runner is each quarter-second, until they're back. */
function* round(speed, turn = 1, radius = 64) {
  const laps = (2 * Math.PI * radius) / speed;
  for (let t = 0.25; t <= laps + 0.25; t += 0.25) {
    const a = turn * Math.min(2 * Math.PI, (t * speed) / radius);
    yield at(DOME[0] + Math.sin(a) * radius, DOME[1] - Math.cos(a) * radius, { speed });
  }
}

test('Norfolk’s fourth set: a lap of the dome against the clock, the same lap the other way as an Easter egg; and the pack’s totals', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const count = (kind) => pack.entries.filter((e) => e.kind === kind).length;
  assert.deepEqual([count('discovery'), count('egg'), count('mission')], [24, 9, 8]);

  const lap = by['victory-lap'];
  const circle = by['full-circle'].trigger.of.map((t) => t.at);
  assert.equal(lap.kind, 'mission');
  // It's the plaza's third, after Full Circle, and goes by Full Circle's own four sides in the order it names them.
  assert.deepEqual(lap.after, ['full-circle']);
  assert.equal(lap.trigger.type, 'sequence');
  assert.deepEqual(lap.trigger.of.map((t) => t.at), [...circle, circle[0]]);
  assert.deepEqual(lap.steps.map((s) => s.title), ['On your marks: north side, standing', 'East side', 'South side', 'West side', 'North side again']);
  // A standing start, in a small place nobody stands in by walking past; and a finish that's run through.
  const [start, , , , finish] = lap.trigger.of;
  assert.deepEqual([start.r, start.dwell, start.still], [6, 1, true]);
  assert.deepEqual([finish.r, finish.dwell, finish.still], [16, 0, false]);
  // The time: more than a sprint needs for the whole circle (5.2 m/s: world/Explore.js), and less than a jog needs for the shortest way round (3.3).
  const all = 2 * Math.PI * 64;
  const least = 2 * Math.PI * (64 - 16);
  assert.ok(lap.trigger.within > (all / 5.2) * 1.1 && lap.trigger.within < least / 3.3, `${lap.trigger.within} s for ${all.toFixed(0)} m`);

  // The egg is the same lap by the west, in the same time; and nothing says it's there.
  const egg = by.widdershins;
  assert.equal(egg.kind, 'egg');
  assert.equal(egg.hint, '');
  assert.equal(egg.trigger.within, lap.trigger.within);
  assert.deepEqual(egg.trigger.of.map((t) => t.at), [circle[0], circle[3], circle[2], circle[1], circle[0]]);
  assert.deepEqual(egg.trigger.of.map((t) => [t.r, t.dwell]), lap.trigger.of.map((t) => [t.r, t.dwell]));
});

test('Norfolk’s fourth set: Victory Lap is run at a sprint from a standing start, and not at a jog; the other way round is Widdershins', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const within = by['victory-lap'].trigger.within;
  const north = by['victory-lap'].trigger.of[0].at;
  // (The plaza's first two are done: the lap is its third.)
  const fresh = () => {
    const engine = new Engine(pack, { store: memoryStore({ v: 1, found: { 'plaza-rounds': 1, 'full-circle': 1 }, parts: {} }) });
    const said = [];
    engine.on('found', ({ entry }) => ['victory-lap', 'widdershins'].includes(entry.id) && said.push(entry.id));
    engine.on('step', ({ entry, done, total }) => entry.id === 'victory-lap' && said.push(`${done}/${total}`));
    engine.on('lapse', ({ entry }) => said.push(`lapse ${entry.id}`));
    return { engine, said };
  };
  const stand = (engine, seconds) => { for (let t = 0; t < seconds; t += 0.25) engine.update(0.25, at(north[0], north[1])); };
  const go = (engine, speed, turn = 1) => { for (const where of round(speed, turn)) engine.update(0.25, where); };

  // A flying start is no start: round at a sprint with nobody having stood, and nothing's happened.
  const flying = fresh();
  go(flying.engine, 5.2);
  assert.deepEqual(flying.said, []);

  // On your marks, and round by the east at a sprint: done, with time in hand.
  const sprint = fresh();
  stand(sprint.engine, 1);
  assert.deepEqual(sprint.said, ['1/5']);
  assert.deepEqual(sprint.engine.clock(), { id: 'victory-lap', left: within, within });
  stand(sprint.engine, 5); // (the clock waits for the off)
  assert.equal(sprint.engine.clock().left, within);
  go(sprint.engine, 5.2);
  assert.deepEqual(sprint.said, ['1/5', '2/5', '3/5', '4/5', 'victory-lap']);
  assert.ok(!sprint.engine.has('widdershins'));
  assert.equal(sprint.engine.clock(), null);

  // At a jog the clock wins, somewhere on the last side: said once, and it's all to do again.
  const jog = fresh();
  stand(jog.engine, 1);
  go(jog.engine, 3.3);
  assert.deepEqual(jog.said, ['1/5', '2/5', '3/5', '4/5', 'lapse victory-lap']);
  assert.ok(!jog.engine.has('victory-lap'));
  assert.equal(jog.engine.current(), null);

  // By the west it's the egg. The mission goes by the east: it takes the east side for its second step when the runner
  // gets there, three quarters of the way round the wrong way, and then runs out of time with nothing more done.
  const west = fresh();
  stand(west.engine, 1);
  go(west.engine, 5.2, -1);
  assert.deepEqual(west.said, ['1/5', '2/5', 'widdershins']);
  assert.ok(!west.engine.has('victory-lap'));
  for (let t = 0; t < 30; t += 0.25) west.engine.update(0.25, at(north[0] + 30, north[1], { speed: 1.5 }));
  assert.deepEqual(west.said, ['1/5', '2/5', 'widdershins', 'lapse victory-lap']);

  // And before Full Circle is done the lap isn't asked for at all, though the egg can be had.
  const early = new Engine(pack);
  stand(early, 1);
  assert.equal(early.current(), null);
  go(early, 5.2, -1);
  assert.ok(early.has('widdershins') && !early.has('victory-lap'));
});

test('Norfolk: every step of every mission is somewhere the tracker can point to, and Crosstown is pointed out a step at a time', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const engine = new Engine(pack);
  const ctx = { has: () => false, of: (id) => engine.byId.get(id)?.root ?? null };
  let steps = 0;
  for (const e of pack.entries.filter((e) => e.kind === 'mission')) {
    assert.equal(e.guide, true, e.id);
    engine.byId.get(e.id).root.kids.forEach((kid, i) => {
      const to = kid.where(at(30, 78), ctx);
      assert.ok(to && Number.isFinite(to.x) && Number.isFinite(to.z) && to.r >= 0, `${e.id}: "${e.steps[i].title}" has no one place to point to`);
      steps++;
    });
  }
  assert.ok(steps >= 24, `${steps} steps`);

  // Crosstown: from each of its places the way is to the next, a long way off across town.
  const walk = by.crosstown.trigger.of;
  assert.equal(engine.way(at(30, 78)), null);
  walk.slice(0, -1).forEach((t, i) => {
    engine.update(0.25, at(t.at[0], t.at[1]));
    const to = engine.way();
    assert.deepEqual([to.id, to.x, to.z, to.r], ['crosstown', ...walk[i + 1].at, walk[i + 1].r], by.crosstown.steps[i + 1].title);
  });
  // Postcards: under way with one view found, it's to whichever of the others is nearest; and in a view's place, to what's looked at.
  const dome = by['dome-over-water'].trigger;
  for (let t = 0; t < 2; t += 0.25) engine.update(0.25, eyed(dome.at[0], dome.at[1], dome.facing[0], dome.facing[1]));
  assert.equal(engine.current().id, 'postcards');
  const hall = by['hall-across-boulevard'].trigger;
  assert.deepEqual(engine.way(), { id: 'postcards', x: hall.at[0], z: hall.at[1], r: hall.r, facing: hall.facing });
  const ship = by['ship-from-quay'].trigger;
  assert.deepEqual(engine.way(at(ship.at[0] + 2, ship.at[1])), { id: 'postcards', x: ship.at[0], z: ship.at[1], r: ship.r, facing: ship.facing });
});

test('Norfolk: every mission and every Easter egg has a line of its own for when it is finished, and no place has one', () => {
  const pack = definePack(norfolkPack);
  const lines = new Map();
  for (const e of pack.entries) {
    if (e.kind === 'discovery') {
      assert.equal(e.done, '', e.id);
      assert.equal(finish(e), null, e.id);
      continue;
    }
    // Its own words, not the plain ones; short; and about the doing of it, not its note or its name over again.
    assert.ok(e.done && e.done.length >= 12 && e.done.length <= LIMITS.done, `${e.id}: "${e.done}"`);
    assert.equal(finish(e).note, e.done);
    assert.ok(!Object.values(FINISHED).includes(e.done), e.id);
    assert.notEqual(e.done, e.note, e.id);
    assert.ok(!e.done.toLowerCase().includes(e.title.toLowerCase()), `${e.id}: "${e.done}" has its own name in it`);
    // (No figures, though privacy.js would let a pier's through: Norfolk has no piers to number.)
    assert.ok(!/\d/.test(e.done), e.id);
    assert.ok(!lines.has(e.done), `${e.id} says what ${lines.get(e.done)} says`);
    lines.set(e.done, e.id);
  }
  assert.equal(lines.size, 17);
  // A mission's line says how many steps it had; an egg has none to count.
  assert.deepEqual([finish(pack.entries.find((e) => e.id === 'victory-lap')).steps, finish(pack.entries.find((e) => e.id === 'widdershins')).steps], [5, 0]);
});

test('Norfolk: the lap of the dome can be run again; its time is kept, and a faster lap betters it', () => {
  const pack = definePack(norfolkPack);
  // (The two races, and nothing else: a walk is done when it's done.)
  assert.deepEqual(pack.entries.filter((e) => e.again).map((e) => e.id), ['victory-lap', 'two-lengths']);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const north = by['victory-lap'].trigger.of[0].at;
  const store = memoryStore({ v: 1, found: { 'plaza-rounds': 1, 'full-circle': 1 }, parts: {} });
  const engine = new Engine(pack, { store });
  const said = [];
  // (The lap goes by places that are found on the way: it's only the lap that's listened for.)
  engine.on('found', ({ entry, took }) => entry.id === 'victory-lap' && said.push(['found', entry.id, took]));
  engine.on('again', ({ entry, took, best, better }) => said.push(['again', entry.id, took, best, better]));
  const stand = (seconds) => { for (let t = 0; t < seconds; t += 0.25) engine.update(0.25, at(north[0], north[1])); };
  const go = (speed, turn = 1) => { for (const where of round(speed, turn)) engine.update(0.25, where); };
  // At a sprint: found, in about the time the browser check measures on the ground (the circle here is the round one).
  stand(1);
  go(5.2);
  assert.deepEqual(said.map((x) => x.slice(0, 2)), [['found', 'victory-lap']]);
  const first = said[0][2];
  assert.ok(first > 55 && first < 85, `${first} s`);
  assert.deepEqual([engine.best, store.load().best], [{ 'victory-lap': first }, { 'victory-lap': first }]);
  const row = () => engine.journal().find((r) => r.id === 'victory-lap');
  assert.deepEqual([row().found, row().best, row().again, row().back], [true, first, true, true]);
  // It's gone back to at its standing start, which is where it's run again from.
  assert.deepEqual([engine.back('victory-lap').x, engine.back('victory-lap').z], north);
  // Again at the same sprint: the same time, which is no better.
  stand(1);
  assert.deepEqual(engine.current(), { id: 'victory-lap', title: 'Victory Lap', done: 1, total: 5, again: true });
  go(5.2);
  assert.deepEqual(said[1], ['again', 'victory-lap', first, first, false]);
  // Faster than anybody can run (so it's the Engine that's checked, not the walker): a new best.
  stand(1);
  go(8);
  assert.equal(said[2][4], true);
  assert.ok(said[2][2] < first && engine.best['victory-lap'] === said[2][2]);
  // The other way round was an Easter egg the first time, and is nothing after that.
  const count = engine.tally().found;
  stand(1);
  go(5.2, -1);
  assert.ok(engine.has('widdershins'));
  assert.equal(typeof engine.best.widdershins, 'number');
  assert.equal(engine.tally().found, count + 1);
  const before = said.length;
  stand(1);
  go(5.2, -1);
  assert.deepEqual([said.length - before, engine.tally().found], [0, count + 1]);
  assert.deepEqual([engine.journal().find((r) => r.id === 'widdershins').again, engine.journal().find((r) => r.id === 'widdershins').best], [false, engine.best.widdershins]);
});

test('Norfolk: Two Lengths is the pool’s south rim and back from a standing start, made at a sprint and not at a jog; and it can be run again', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const race = by['two-lengths'];
  // The plaza's own, as soon as its three things are found; in order, against the clock, and to be run again.
  assert.deepEqual([race.kind, race.after, race.trigger.type, race.again, race.guide], ['mission', ['plaza-rounds'], 'sequence', true, true]);
  assert.deepEqual(race.steps.map((st) => st.title), ['On your marks: west end, standing', 'The east end', 'The west end again']);
  const [mark, turn, home] = race.trigger.of;
  // A standing start in a small place; a turn that's run round; and a finish where it began, that's run through.
  assert.deepEqual([mark.r, mark.dwell, mark.still], [4, 1, true]);
  assert.deepEqual([turn.r, turn.dwell, turn.still], [6, 0, false]);
  assert.deepEqual([home.at, home.r, home.dwell, home.still], [mark.at, 8, 0, false]);
  // Along the rim: both ends in a line, clear of the water (the pool's own box, with a stride round it) on its south side, and the mark west of it.
  const pool = by['reflecting-pool'].trigger.box;
  assert.ok(mark.at[1] === turn.at[1] && mark.at[1] > pool[3] && mark.at[1] - pool[3] < 4, `${mark.at} and ${turn.at}, south of ${pool[3]}`);
  assert.ok(mark.at[0] < turn.at[0] && Math.abs(mark.at[0] - pool[0]) <= 2 && Math.abs(turn.at[0] - pool[2]) <= 2);
  // The mark is nobody else's place: nothing's found, and no other race is begun, by standing on it.
  for (const e of pack.entries) {
    if (e.id === 'two-lengths') continue;
    for (const t of (e.trigger.of ?? [e.trigger]).filter((t) => t.at)) assert.ok(Math.hypot(t.at[0] - mark.at[0], t.at[1] - mark.at[1]) > t.r + mark.r, `${e.id} at ${t.at}`);
  }
  // The time: more than a sprint needs with time in hand (5.2 m/s), and less than a jog needs (3.3). The way is out from the mark's
  // middle to the edge of the turn, and from there to the edge of home.
  const out = Math.hypot(turn.at[0] - mark.at[0], turn.at[1] - mark.at[1]) - turn.r;
  const metres = out + (out + turn.r - turn.r - home.r);
  const within = race.trigger.within;
  assert.ok(metres / 5.2 <= within * 0.85 && metres / 3.3 > within, `${metres} m in ${within} s`);

  const fresh = () => {
    const engine = new Engine(pack, { store: memoryStore({ v: 1, found: { 'plaza-rounds': 1 }, parts: {} }) });
    const said = [];
    engine.on('found', ({ entry, took }) => entry.id === 'two-lengths' && said.push(['found', took]));
    engine.on('step', ({ entry, done, total }) => entry.id === 'two-lengths' && said.push(`${done}/${total}`));
    engine.on('lapse', ({ entry }) => said.push(`lapse ${entry.id}`));
    engine.on('again', ({ entry, took, better }) => said.push(['again', entry.id, took, better]));
    return { engine, said };
  };
  const stand = (engine, seconds) => { for (let t = 0; t < seconds; t += 0.25) engine.update(0.25, at(...mark.at)); };
  /** Along the rim to the other end and back, at so many metres a second. */
  const run = (engine, speed) => {
    const far = turn.at[0] - mark.at[0];
    for (let d = 0; d <= 2 * far; d += speed * 0.25) engine.update(0.25, at(mark.at[0] + (d <= far ? d : 2 * far - d), mark.at[1], { speed }));
  };
  // Before the plaza's three are found it isn't there to run.
  const early = new Engine(pack);
  stand(early, 2);
  assert.equal(early.current(), null);
  // A flying start is no start.
  const flying = fresh();
  run(flying.engine, 5.2);
  assert.deepEqual(flying.said, []);
  // On its marks, and at a sprint: done with time in hand, and timed. (This runner goes to the very end of the rim before
  // turning, which is further than need be: there's time for that too.)
  const sprint = fresh();
  stand(sprint.engine, 1);
  assert.deepEqual(sprint.said, ['1/3']);
  assert.deepEqual(sprint.engine.clock(), { id: 'two-lengths', left: within, within });
  run(sprint.engine, 5.2);
  assert.deepEqual(sprint.said.slice(0, 2), ['1/3', '2/3']);
  const [, took] = sprint.said[2];
  assert.ok(sprint.said[2][0] === 'found' && took > 12 && took < within - 2, JSON.stringify(sprint.said));
  assert.deepEqual([sprint.engine.best['two-lengths'], sprint.engine.clock()], [took, null]);
  // At a jog the clock wins on the way home: said, and it's all to do again.
  const jog = fresh();
  stand(jog.engine, 1);
  run(jog.engine, 3.3);
  assert.deepEqual(jog.said, ['1/3', '2/3', 'lapse two-lengths']);
  assert.ok(!jog.engine.has('two-lengths'));
  // Again from the same mark, faster than anybody runs (it's the Engine that's asked, not the walker): a better time.
  stand(sprint.engine, 1);
  run(sprint.engine, 8);
  const again = sprint.said.at(-1);
  assert.deepEqual([again[0], again[1], again[3]], ['again', 'two-lengths', true]);
  assert.ok(again[2] < took && sprint.engine.best['two-lengths'] === again[2]);
  // …and the lap of the dome is none the wiser: neither race is begun, or got further, by the other's running.
  assert.deepEqual(sprint.engine.journal().find((r) => r.id === 'victory-lap').count, [0, 5]);
});

test('Norfolk: asked for somewhere new over and over, every place is led to, each once, inside the city’s walk; and no Easter egg ever is', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const places = pack.entries.filter((e) => e.kind === 'discovery');
  const engine = new Engine(pack);
  // Every place can be pointed at from the first (none waits on another, and each has somewhere to make for); nothing else can.
  assert.deepEqual(engine.journal().filter((r) => r.seek).map((r) => r.id), places.map((e) => e.id));
  for (const e of pack.entries) if (e.kind !== 'discovery') assert.equal(engine.place(e.id), null, e.id);
  /** Standing in a place, as its trigger asks: in its zone, or in the middle of its box, looking at what it's a view of. */
  const stand = (e, to) => {
    const t = e.trigger;
    const [x, z] = t.box ? [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2] : [to.x, to.z];
    const look = to.facing ? [to.facing[0] - x, to.facing[1] - z] : [0, -1];
    const l = Math.hypot(...look);
    return at(x, z, { zone: t.type === 'zone' ? t.id : '', lookX: look[0] / l, lookZ: look[1] / l });
  };
  // From where the game begins, the nearest each time, found and asked again.
  let here = at(30, 78);
  const led = [];
  let walked = 0;
  for (let n = 0; n < places.length; n++) {
    const to = engine.nearest(here);
    assert.ok(to && by[to.id].kind === 'discovery' && !engine.has(to.id) && !led.includes(to.id), `${n}: ${JSON.stringify(to)}`);
    assert.ok(to.x >= WALK.minX && to.x <= WALK.maxX && to.z >= WALK.minZ && to.z <= WALK.maxZ, `${to.id}: ${JSON.stringify(to)}`);
    // It's the nearest of those left, to its edge; and what's said of it for the line is its hint, which never has its name in it.
    for (const e of places) {
      const other = engine.place(e.id, here);
      if (other) assert.ok(Math.hypot(other.x - here.x, other.z - here.z) - other.r >= Math.hypot(to.x - here.x, to.z - here.z) - to.r - 1e-9, `${to.id} before ${e.id}`);
    }
    assert.ok(!by[to.id].hint.toLowerCase().includes(by[to.id].title.toLowerCase()), to.id);
    walked += Math.max(0, Math.hypot(to.x - here.x, to.z - here.z) - to.r);
    here = stand(by[to.id], to);
    for (let t = 0; t < 12 && !engine.has(to.id); t += 0.25) engine.update(0.25, here);
    assert.ok(engine.has(to.id), `${to.id} isn’t found by standing in it`);
    assert.equal(engine.place(to.id, here), null);
    led.push(to.id);
  }
  assert.deepEqual([...led].sort(), places.map((e) => e.id).sort());
  // The first is the plaza itself, which the game begins in; the next is close by.
  assert.equal(led[0], 'the-plaza');
  assert.ok(['reflecting-pool', 'colonnade'].includes(led[1]), led[1]);
  // The whole round is a walk and not a marathon: well under the length of every street in the map.
  assert.ok(walked > 2000 && walked < 6000, `${Math.round(walked)} m`);
  // With every place found there's nowhere new, though Easter eggs are still to find: none was ever offered.
  assert.equal(engine.nearest(here), null);
  assert.deepEqual(engine.journal().filter((r) => r.seek), []);
  assert.ok(pack.entries.some((e) => e.kind === 'egg' && !engine.has(e.id)));
});

test('Norfolk: every view is held for as it is looked at, and each race as it is stood ready for: the mission under way says how long', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const views = by.postcards.steps.map((_, i) => norfolkPack.entries.find((e) => e.id === 'postcards').steps[i].trigger.ids[0]);
  assert.equal(views.length, 4);
  for (const id of views) {
    const t = by[id].trigger;
    assert.ok(t.facing && t.dwell >= 1 && t.dwell <= 3 && t.still, id);
    const engine = new Engine(pack, { store: memoryStore() });
    engine.follow('postcards');
    const there = (off = 0) => eyed(t.at[0], t.at[1], t.facing[0], t.facing[1], { off });
    // Looking away: nothing to wait for. Looking at it: the whole of its moment, less what's gone.
    engine.update(0.5, there(90));
    assert.equal(engine.wait(), null, id);
    engine.update(0.5, there());
    assert.ok(Math.abs(engine.wait() - (t.dwell - 0.5)) < 1e-9 && Math.abs(engine.wait(id) - (t.dwell - 0.5)) < 1e-9, id);
    engine.update(t.dwell, there());
    assert.ok(engine.has(id), id);
    assert.equal(engine.wait(), null, id);
  }
  // The races: each is stood ready for on its mark, and says so once it's the one under way.
  for (const [id, before] of [['victory-lap', ['plaza-rounds', 'full-circle']], ['two-lengths', ['plaza-rounds']]]) {
    const engine = new Engine(pack, { store: memoryStore() });
    for (const b of before) engine._find(engine.byId.get(b));
    engine.follow(id);
    const mark = by[id].trigger.of[0];
    assert.ok(mark.dwell > 0 && mark.still, id);
    engine.update(mark.dwell / 2, at(...mark.at));
    assert.ok(Math.abs(engine.wait() - mark.dwell / 2) < 1e-9, `${id}: ${engine.wait()}`);
    engine.update(mark.dwell, at(...mark.at));
    assert.deepEqual([engine.current().done, engine.wait()], [1, null], id);
  }
});

test('Norfolk: the lap of the dome, run again, is told how it stands to its best lap at each side; a faster lap’s times are the ones to beat from then on', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const north = by['victory-lap'].trigger.of[0].at;
  const store = memoryStore({ v: 1, found: { 'plaza-rounds': 1, 'full-circle': 1 }, parts: {} });
  const engine = new Engine(pack, { store });
  const said = [];
  engine.on('step', ({ entry, done, gap }) => entry.id === 'victory-lap' && said.push([done, gap]));
  const stand = (seconds) => { for (let t = 0; t < seconds; t += 0.25) engine.update(0.25, at(north[0], north[1])); };
  const go = (speed) => { for (const where of round(speed)) engine.update(0.25, where); };
  // The first lap, at a sprint: nothing to go by. Its times are kept, one for each step, from nought to how long it took.
  stand(1);
  go(5.2);
  const first = engine.splits['victory-lap'];
  assert.deepEqual(said, [[1, null], [2, null], [3, null], [4, null]]);
  assert.equal(first.length, by['victory-lap'].steps.length);
  assert.ok(first[0] === 0 && first.every((t, i) => i === 0 || t > first[i - 1]) && first.at(-1) === engine.best['victory-lap'], String(first));
  assert.deepEqual(store.load().splits, { 'victory-lap': first });
  // At a jog, it's behind at every side, and further behind at each.
  said.length = 0;
  stand(1);
  go(4.4);
  assert.deepEqual(said.map((x) => x[0]), [1, 2, 3, 4]);
  assert.equal(said[0][1], null);
  const behind = said.slice(1).map((x) => x[1]);
  assert.ok(behind.every((g, i) => g > 0 && (i === 0 || g > behind[i - 1])), String(behind));
  assert.deepEqual(engine.splits['victory-lap'], first);
  // Faster than the first: ahead at every side, and that lap's times are the ones kept.
  said.length = 0;
  stand(1);
  go(6.5);
  const ahead = said.slice(1).map((x) => x[1]);
  assert.ok(ahead.length === 3 && ahead.every((g) => g < 0), String(ahead));
  const second = engine.splits['victory-lap'];
  assert.ok(second.at(-1) === engine.best['victory-lap'] && second.at(-1) < first.at(-1) && second.every((t, i) => i === 0 || t < first[i]), String(second));
  // The pool's two lengths are a race of the same kind: its own times, kept apart.
  const pool = by['two-lengths'];
  assert.ok(pool.again && pool.trigger.within > 0 && pool.steps.length >= 3);
  assert.deepEqual(Object.keys(engine.splits), ['victory-lap']);
});

test('Norfolk: the pack has a last line of its own, said once when the last of its entries is found, whichever that is', () => {
  const pack = definePack(norfolkPack);
  assert.equal(pack.done, 'From the dome to the water, and nothing left unturned.');
  assert.ok(pack.done.length <= LIMITS.done);
  // It's no entry's own last line, nor its note: it's read after the last find's, and says something else.
  for (const e of pack.entries) assert.ok(e.done !== pack.done && e.note !== pack.done, e.id);
  // It names nothing that's hidden: no Easter egg's name, and none of its clue.
  for (const e of pack.entries.filter((x) => x.kind === 'egg')) assert.ok(!pack.done.toLowerCase().includes(e.title.toLowerCase()), e.id);
  // Found in the pack's order, or the other way about: said once, at the last, with every one of them counted.
  for (const order of [(ids) => ids, (ids) => [...ids].reverse()]) {
    const engine = new Engine(pack, { store: memoryStore() });
    const said = [];
    let finds = 0;
    engine.on('found', () => finds++);
    engine.on('complete', ({ tally, by }) => said.push([tally.found, tally.total, by.id, finds]));
    for (const id of order(pack.entries.map((e) => e.id))) {
      assert.equal(engine.complete, false, id);
      if (!engine.has(id)) engine._find(engine.byId.get(id));
      // (What waits on others being found is found by the next asking: the egg for every place, the missions made of places.)
      engine.update(0.1, at(5000, 5000));
      if (engine.complete) break;
    }
    assert.equal(said.length, 1);
    assert.deepEqual(said[0].slice(0, 2), [pack.entries.length, pack.entries.length]);
    assert.equal(said[0][3], pack.entries.length, 'after the last find, and not before');
    assert.ok(engine.complete);
  }
});

test('Norfolk: a visit begins with the mission the last one left under way: one that was followed, one that had got somewhere, one that had followed on', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const far = at(5000, 5000);
  // Followed from the list, with none of it done: the views.
  {
    const store = memoryStore();
    const engine = new Engine(pack, { store });
    engine.update(0.1, far);
    assert.equal(engine.follow('postcards'), true);
    assert.equal(store.load().follow, 'postcards');
    const next = new Engine(pack, { store });
    assert.deepEqual(next.current(), { id: 'postcards', title: 'Postcards', done: 0, total: 4 });
    assert.ok(next.way(far), 'and the way to the nearest of them');
  }
  // Got somewhere: the first of the way down to the river, with another mission further along.
  {
    const store = memoryStore();
    const engine = new Engine(pack, { store });
    for (const id of ['great-dome', 'reflecting-pool']) engine._find(engine.byId.get(id));
    engine.update(0.1, far);
    assert.deepEqual(engine.current(), { id: 'plaza-rounds', title: 'Plaza Rounds', done: 2, total: 3 });
    const [x, z] = norfolkPack.entries.find((e) => e.id === 'to-the-river').steps[0].trigger.at;
    engine.update(0.1, at(x, z));
    assert.deepEqual([engine.current(), store.load().going], [{ id: 'to-the-river', title: by['to-the-river'].title, done: 1, total: 3 }, 'to-the-river']);
    const next = new Engine(pack, { store });
    assert.deepEqual(next.current(), { id: 'to-the-river', title: by['to-the-river'].title, done: 1, total: 3 });
  }
  // Followed on: the plaza's first done, its second is under way on the next visit, unasked and lit.
  {
    const store = memoryStore();
    const engine = new Engine(pack, { store });
    for (const id of ['great-dome', 'reflecting-pool', 'colonnade']) engine._find(engine.byId.get(id));
    engine.update(0.1, far);
    assert.ok(engine.has('plaza-rounds'));
    assert.equal(store.load().sequel, 'full-circle');
    const next = new Engine(pack, { store });
    assert.deepEqual([next.sequel, next.chosen, next.current()], ['full-circle', null, { id: 'full-circle', title: 'Full Circle', done: 0, total: 4 }]);
    assert.equal(next.journal().find((r) => r.id === 'full-circle').followed, true);
  }
  // What's kept of it is ids of this pack's missions, and nothing else.
  for (const line of [{ follow: 'postcards' }, { going: 'crosstown' }, { sequel: 'full-circle' }]) {
    const kept = memoryStore({ v: 1, found: {}, parts: {}, ...line }).load();
    for (const k of ['follow', 'going', 'sequel']) assert.ok(kept[k] === undefined || by[kept[k]]?.kind === 'mission', k);
  }
});

test('Norfolk: each chain carries on by itself: the dome’s three, and the river’s two, each next one under way with none of it done and the way to where it begins', () => {
  const pack = definePack(norfolkPack);
  const engine = new Engine(pack, { store: memoryStore() });
  const here = at(30, 78);
  const done = (id) => engine._find(engine.byId.get(id));
  const under = () => ((c) => c && `${c.id} ${c.done}/${c.total}`)(engine.current());
  assert.deepEqual([engine.sequel, under()], [null, null]);
  // The plaza's first opens two: the walk round the dome follows on, as the first of them; the race along the pool is in the list.
  done('plaza-rounds');
  assert.deepEqual([engine.sequel, under()], ['full-circle', 'full-circle 0/4']);
  assert.ok(engine.way(here) && engine.next(here)?.title);
  assert.deepEqual(engine.journal().filter((r) => r.followed).map((r) => r.id), ['full-circle']);
  // Round the dome, and the lap follows on: the way is to its mark, where its clock starts.
  done('full-circle');
  const lap = pack.entries.find((e) => e.id === 'victory-lap');
  assert.deepEqual([engine.sequel, under()], ['victory-lap', `victory-lap 0/${lap.steps.length}`]);
  assert.deepEqual([engine.way(here).x, engine.way(here).z], lap.trigger.of[0].at);
  assert.equal(engine.clock(), null);
  // The lap run, nothing follows on: the line is nobody's, though the pool's race is still to run.
  done('victory-lap');
  assert.deepEqual([engine.sequel, under(), engine.has('two-lengths')], [null, null, false]);
  // Down to the river, and the shore follows on: the way is to the marina.
  done('to-the-river');
  const shore = pack.entries.find((e) => e.id === 'along-the-shore');
  assert.deepEqual([engine.sequel, under()], ['along-the-shore', `along-the-shore 0/${shore.steps.length}`]);
  assert.deepEqual([engine.way(here).x, engine.way(here).z, engine.next(here).title], [...shore.trigger.of[0].at, 'The marina']);
});

test('Norfolk: the places have their two milestones whichever way round they are found: halfway at the twelfth, and one left at the last but one, which has a hint to be said', () => {
  const pack = definePack(norfolkPack);
  const places = pack.entries.filter((e) => e.kind === 'discovery');
  assert.equal(places.length, 24);
  for (const order of [places, [...places].reverse()]) {
    const engine = new Engine(pack, { store: memoryStore() });
    const said = [];
    engine.on('milestone', (m) => said.push([m.at, m.found, m.total, m.left?.id ?? null, engine.tally().kinds.discovery[0]]));
    for (const e of order) engine._find(engine.byId.get(e.id));
    assert.deepEqual(said, [['half', 12, 24, null, 12], ['last', 23, 24, order.at(-1).id, 23]]);
  }
  // Whichever is the one left, there's something to say of it that isn't its name: what the list says already. (But
  // for where the game begins, which is found by being let in, and is never the one left.)
  assert.deepEqual(places.filter((e) => !e.hint).map((e) => e.id), ['the-plaza']);
  for (const e of places) assert.ok(!e.hint || !e.hint.toLowerCase().includes(e.title.toLowerCase()), e.id);
  // Nothing else in the pack is a milestone: every Easter egg and mission found, and not one said.
  const engine = new Engine(pack, { store: memoryStore() });
  let n = 0;
  engine.on('milestone', () => n++);
  for (const e of pack.entries.filter((x) => x.kind !== 'discovery')) engine._find(engine.byId.get(e.id));
  assert.equal(n, 0);
});

test('Norfolk: every Easter egg with a place has a clue, which gives away neither its name nor where it is; and each is given beside the thing it is about', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const eggs = pack.entries.filter((e) => e.kind === 'egg');
  // The one with no place of its own (it waits on every place) has a hint from the start, and no clue. Every other has a clue and no hint.
  assert.deepEqual(eggs.filter((e) => !e.clue).map((e) => [e.id, e.trigger.type, !!e.hint]), [['seen-it-all', 'found', true]]);
  for (const e of eggs.filter((x) => x.clue)) assert.equal(e.hint, '', e.id);
  const clues = new Map();
  for (const e of eggs.filter((x) => x.clue)) {
    // One sentence or two, short enough for a toast; its own; and none of the egg's name in it.
    assert.ok(e.clue.length >= 20 && e.clue.length <= LIMITS.hint && /[.]$/.test(e.clue), `${e.id}: "${e.clue}"`);
    assert.ok(!clues.has(e.clue), e.id);
    clues.set(e.clue, e.id);
    for (const word of e.title.toLowerCase().split(/\s+/).filter((w) => w.length > 3 && !['from', 'with', 'that', 'this'].includes(w))) assert.ok(!e.clue.toLowerCase().includes(word), `${e.id}: its clue has "${word}" of its name`);
    // (No compass point and no distance: by then the walker's beside it.)
    assert.ok(!/\b(north|south|east|west|metres?|yards?|paces?|blocks?)\b/i.test(e.clue), `${e.id}: "${e.clue}"`);
  }
  // Where each is given: from where the game begins, none. Then, walking up to the place each is about, that one's.
  const given = (x, z, found = {}) => {
    const engine = new Engine(pack, { store: memoryStore({ v: 1, found, parts: {} }) });
    const out = [];
    engine.on('clue', ({ entry }) => out.push(entry.id));
    engine.update(0.1, at(x, z, { speed: 3 }));
    return out;
  };
  assert.deepEqual(given(30, 78), []);
  const edge = (t) => t.at ?? [(t.box[0] + t.box[2]) / 2, (t.box[1] + t.box[3]) / 2];
  const BESIDE = { 'wishing-pool': 'reflecting-pool', 'curtain-call': 'open-pavilion', overture: null, soaked: 'landing-jets', 'missed-the-tram': 'square-station', widdershins: null, 'golden-hour': null, 'blue-tiles': null };
  assert.deepEqual(Object.keys(BESIDE).sort(), eggs.filter((e) => e.clue).map((e) => e.id).sort());
  for (const [egg, place] of Object.entries(BESIDE)) {
    if (!place) continue;
    // (At the middle of the place it's beside: a walker who's found that place has had the clue. For the pool, its south rim.)
    const [x, z] = place === 'reflecting-pool' ? [-15, 78] : edge(by[place].trigger);
    assert.ok(given(x, z).includes(egg), `${egg} isn’t given at ${place}: ${given(x, z)}`);
  }
  // The lap the other way: at the lap's own mark, on the north side of the dome. The low sun: on the river walk. The
  // run along the hall's front: at either end of it, and not from the middle of the colonnade, nor from where the game begins.
  assert.ok(given(...by['victory-lap'].trigger.of[0].at).includes('widdershins'));
  assert.ok(given(...edge(by['golden-hour'].trigger)).includes('golden-hour'));
  assert.ok(given(...by['blue-tiles'].trigger.at.map((v, i) => v + (i ? 10 : 0))).includes('blue-tiles'));
  const ends = by.overture.trigger.of.map((t) => t.of[0].at);
  for (const end of ends) assert.ok(given(end[0] - 8, end[1]).includes('overture'), `${end}`);
  assert.deepEqual(given(...by.colonnade.trigger.at), []);
  // No two are given at once anywhere a place is found: one thing at a time. (Standing start points included.)
  for (const e of pack.entries.filter((x) => x.kind === 'discovery')) {
    const [x, z] = edge(e.trigger);
    assert.ok(given(x, z).length <= 1, `${e.id}: ${given(x, z)}`);
  }
});

test('Norfolk: each mission that waits has its turn said when the one before it is done: the dome’s chain, the pool’s race, and the shore', () => {
  const pack = definePack(norfolkPack);
  /** Everything found but these (and whatever waits on them): then each is found in turn, by being told so. */
  const opens = {};
  const order = ['plaza-rounds', 'full-circle', 'victory-lap', 'two-lengths', 'to-the-river', 'along-the-shore', 'crosstown', 'postcards'];
  const waiting = pack.entries.filter((e) => e.after.length);
  // What waits in Norfolk is missions, each on one mission; nothing else waits on anything.
  assert.deepEqual(waiting.map((e) => [e.id, e.kind, e.after]), [['full-circle', 'mission', ['plaza-rounds']], ['victory-lap', 'mission', ['full-circle']], ['two-lengths', 'mission', ['plaza-rounds']], ['along-the-shore', 'mission', ['to-the-river']]]);
  // Found one at a time, through the Engine's own finding (a store that has all its steps' places, and the mission to do).
  const found = {};
  for (const id of order) {
    const engine = new Engine(pack, { store: memoryStore({ v: 1, found: { ...found }, parts: {} }) });
    engine.on('open', ({ entries, by }) => (opens[by.id] = entries.map((e) => e.title)));
    engine._find(engine.byId.get(id));
    found[id] = 1;
  }
  assert.deepEqual(opens, { 'plaza-rounds': ['Full Circle', 'Two Lengths'], 'full-circle': ['Victory Lap'], 'to-the-river': ['Along the Shore'] });
  // Two named together fit a toast's title, and every one has a note to say under its name when it's the only one.
  for (const titles of Object.values(opens)) assert.ok(titles.join(' · ').length <= 40, titles.join(' · '));
  for (const e of waiting) assert.ok(e.note.length > 0, e.id);
});

test('Norfolk: Along the Shore comes after the walk down to the river, and is six of the shore’s places in order, by their own points', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const shore = by['along-the-shore'];
  const PLACES = ['marina', 'riverfront', 'sail-roof', 'festival-lawn', 'tail-fountain', 'battleship-pier'];
  // The river's second, as the dome has a second and a third: in order, and no race.
  assert.deepEqual([shore.kind, shore.after, shore.trigger.type, shore.trigger.within ?? null, shore.again, shore.guide], ['mission', ['to-the-river'], 'sequence', null, false, true]);
  assert.deepEqual(shore.steps.map((st) => st.title), ['The marina', 'The rail at the water', 'The white roof', 'The great lawn', 'The fountain at the gate', 'The ship']);
  // Each step is a place's own point and reach: said once in the pack, so moving the place moves the step.
  assert.deepEqual(shore.trigger.of.map((t) => [t.type, t.at, t.r]), PLACES.map((id) => ['near', by[id].trigger.at, by[id].trigger.r]));
  // It goes one way: west along the water (the frame's +x is east), then north from the park to the ship (+z is south).
  const at_ = shore.trigger.of.map((t) => t.at);
  for (let i = 1; i < at_.length; i++) assert.ok(at_[i][0] < at_[i - 1][0], `${PLACES[i]} isn’t west of ${PLACES[i - 1]}`);
  for (let i = 3; i < at_.length; i++) assert.ok(at_[i][1] < at_[i - 1][1], `${PLACES[i]} isn’t north of ${PLACES[i - 1]}`);
  // A stroll between each and the next, and about half a mile in all, as the crow flies.
  const legs = at_.slice(1).map((p, i) => Math.hypot(p[0] - at_[i][0], p[1] - at_[i][1]));
  assert.ok(legs.every((d) => d > 40 && d < 200), legs.map(Math.round).join());
  const whole = legs.reduce((a, b) => a + b, 0);
  assert.ok(whole > 500 && whole < 800, `${Math.round(whole)} m`);
  // It begins a short way east of where the walk down to the river ends, and passes that spot second.
  const ends = by['to-the-river'].trigger.of.at(-1).at;
  assert.deepEqual(ends, at_[1]);

  const walker = (found = {}) => {
    const engine = new Engine(pack, { store: memoryStore({ v: 1, found, parts: {} }) });
    const said = [];
    engine.on('found', ({ entry }) => said.push(`found ${entry.id}`));
    engine.on('step', ({ entry, done, total, step }) => said.push(`step ${entry.id} ${done}/${total} ${step}`));
    return { engine, said, go: (id) => engine.update(0.25, at(...by[id].trigger.at)) };
  };
  // Before the walk down to the river is done it isn't asked for: the places are found, and no step is.
  const early = walker();
  for (const id of PLACES) early.go(id);
  assert.deepEqual(early.said, PLACES.map((id) => `found ${id}`));
  assert.deepEqual(early.engine.journal().find((r) => r.id === 'along-the-shore').waits, ['Down to the River']);
  assert.equal(early.engine.follow('along-the-shore'), false);
  // With that done, and the places found already: followed, it's pointed at the marina, and the first step is named.
  const found = Object.fromEntries(['to-the-river', ...PLACES].map((id) => [id, 1]));
  const second = walker(found);
  const row = second.engine.journal().find((r) => r.id === 'along-the-shore');
  assert.deepEqual([row.waits, row.follow, row.count, row.within], [[], true, [0, 6], 0]);
  assert.equal(second.engine.follow('along-the-shore'), true);
  const from = at(-129, 1073);
  assert.deepEqual([second.engine.way(from).x, second.engine.way(from).z, second.engine.next(from).title, second.engine.clock()], [16, 1073, 'The marina', null]);
  // The wrong way round is no way: from the ship back to the marina only the first step is done, at the very end.
  for (const id of [...PLACES].reverse()) second.go(id);
  assert.deepEqual(second.said, ['step along-the-shore 1/6 The marina']);
  // In order, each step is said as it's done, the way is to the next, and the last finishes it.
  for (const [i, id] of PLACES.entries()) {
    if (i === 0) continue;
    assert.deepEqual([second.engine.way(from).x, second.engine.way(from).z, second.engine.next(from).title], [...by[id].trigger.at, shore.steps[i].title], id);
    second.go(id);
  }
  assert.deepEqual(second.said.slice(1), [...[2, 3, 4, 5].map((n) => `step along-the-shore ${n}/6 ${shore.steps[n - 1].title}`), 'found along-the-shore']);
  assert.ok(second.engine.has('along-the-shore') && second.engine.chosen === null && second.engine.current() === null);
  // Its line, for the tracker: what was done, and how many steps it had.
  assert.deepEqual([finish(shore).note, finish(shore).steps], ['The river on the left hand, all the way to the ship.', 6]);
  // Walked for the first time, with nothing found: each place is found as its step is done.
  const fresh = walker({ 'to-the-river': 1 });
  for (const id of PLACES) fresh.go(id);
  assert.deepEqual(fresh.said.filter((x) => x.startsWith('found ')), [...PLACES.map((id) => `found ${id}`), 'found along-the-shore']);
  assert.equal(fresh.said.filter((x) => x.startsWith('step ')).length, 5);
});

test('Norfolk: every mission whose turn has come can be followed from the first, and each is then pointed somewhere inside the city’s walk', () => {
  const pack = definePack(norfolkPack);
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  const from = at(30, 78);
  const having = (...ids) => new Engine(pack, { store: memoryStore({ v: 1, found: Object.fromEntries(ids.map((id) => [id, 1])), parts: {} }) });
  const can = (engine) => engine.journal().filter((r) => r.follow).map((r) => r.id);
  /** Where a step is done: its own place, or the place of what it waits for. (Null for a place that's a box: the pool is anywhere along its edge.) */
  const spots = (e) => e.trigger.of.map((t) => (t.type === 'found' ? by[t.ids[0]].trigger.at : t.at) ?? null);
  const fresh = having();
  // At the start: the plaza's first, and the three walks. The dome's two wait their turn.
  assert.deepEqual(can(fresh), ['plaza-rounds', 'to-the-river', 'crosstown', 'postcards']);
  for (const id of can(fresh)) {
    assert.equal(fresh.follow(id), true, id);
    assert.deepEqual(fresh.current(), { id, title: by[id].title, done: 0, total: by[id].steps.length });
    const to = fresh.way(from);
    // The step that's named is the one the way leads to: the first, of one that's walked in order.
    const next = fresh.next(from);
    assert.ok(next && next.id === id && next.title === by[id].steps[next.index].title && next.title.length <= 40, `${id}: ${JSON.stringify(next)}`);
    if (by[id].trigger.type === 'sequence') assert.equal(next.index, 0, id);
    else {
      // (A place that's a box has no one point to compare: the way is to its nearest edge.)
      const point = spots(by[id])[next.index];
      if (point) assert.deepEqual(point, [to.x, to.z], id);
    }
    assert.ok(to && to.id === id && to.x >= WALK.minX && to.x <= WALK.maxX && to.z >= WALK.minZ && to.z <= WALK.maxZ, `${id}: ${JSON.stringify(to)}`);
    // One that's walked in order is pointed at where it sets out; one in any order at one of its own places.
    const places = spots(by[id]);
    if (by[id].trigger.type === 'sequence') assert.deepEqual([to.x, to.z], places[0], id);
    else assert.ok(places.some((p) => !p || (p[0] === to.x && p[1] === to.z)), `${id}: ${JSON.stringify(to)}`);
  }
  // The dome's two, as their turns come: round it by its nearest side; and the lap from its standing start, with no clock until the walker's on it.
  assert.equal(fresh.follow('full-circle'), false);
  const second = having('plaza-rounds');
  assert.deepEqual(can(second), ['full-circle', 'two-lengths', 'to-the-river', 'crosstown', 'postcards']);
  // (The pool's race is pointed at its mark, at the west end of the rim.)
  assert.equal(second.follow('two-lengths'), true);
  assert.deepEqual([second.way(from).x, second.way(from).z, second.next(from).title, second.clock()], [...by['two-lengths'].trigger.of[0].at, 'On your marks: west end, standing', null]);
  assert.equal(second.follow('full-circle'), true);
  assert.ok(by['full-circle'].trigger.of.some((t) => t.at[0] === second.way(from).x && t.at[1] === second.way(from).z));
  // The river's second, when the walk down to it is done: from the marina.
  assert.equal(fresh.follow('along-the-shore'), false);
  const river = having('to-the-river');
  assert.deepEqual(can(river), ['plaza-rounds', 'along-the-shore', 'crosstown', 'postcards']);
  assert.equal(river.follow('along-the-shore'), true);
  assert.deepEqual([river.way(from).x, river.way(from).z, river.next(from).title], [...by.marina.trigger.at, 'The marina']);
  const third = having('plaza-rounds', 'full-circle');
  assert.equal(third.follow('victory-lap'), true);
  const mark = by['victory-lap'].trigger.of[0];
  assert.deepEqual([third.way(from).x, third.way(from).z, third.way(from).r, third.clock()], [mark.at[0], mark.at[1], mark.r, null]);
  assert.deepEqual(third.current(), { id: 'victory-lap', title: 'Victory Lap', done: 0, total: 5 });
});

test('Norfolk: everything found can be gone back to but the one Easter egg that is nowhere, and each is somewhere inside the city’s walk', () => {
  const pack = definePack(norfolkPack);
  // (Everything found, as a store that already has it all.)
  const engine = new Engine(pack, { store: memoryStore({ v: 1, found: Object.fromEntries(pack.entries.map((e) => [e.id, 1])) }) });
  assert.equal(engine.tally().found, pack.entries.length);
  const rows = engine.journal();
  const nowhere = rows.filter((r) => !r.back).map((r) => r.id);
  // (Seen It All is for finding every place: it's nowhere in particular.)
  assert.deepEqual(nowhere, ['seen-it-all']);
  const from = at(30, 78);
  for (const e of pack.entries) {
    const to = engine.back(e.id, from);
    if (e.id === 'seen-it-all') {
      assert.equal(to, null);
      continue;
    }
    assert.ok(to && to.x >= WALK.minX && to.x <= WALK.maxX && to.z >= WALK.minZ && to.z <= WALK.maxZ, `${e.id}: ${JSON.stringify(to)}`);
  }
  const by = Object.fromEntries(pack.entries.map((e) => [e.id, e]));
  // A place is its own circle; a race is its standing start, whichever way round it was run; a walk is where it set out.
  const dome = by['great-dome'].trigger;
  assert.deepEqual(engine.back('great-dome', from), { id: 'great-dome', x: dome.at[0], z: dome.at[1], r: dome.r, facing: null });
  const start = by['victory-lap'].trigger.of[0];
  assert.deepEqual([engine.back('victory-lap', from).x, engine.back('victory-lap', from).z, engine.back('victory-lap', from).r], [...start.at, start.r]);
  assert.deepEqual([engine.back('widdershins', from).x, engine.back('widdershins', from).z], start.at);
  const out = by.crosstown.trigger.of[0];
  assert.deepEqual([engine.back('crosstown', at(-129, 1073)).x, engine.back('crosstown', at(-129, 1073)).z], out.at);
  // What's made of places is the nearest of them: the plaza's three, and the four views.
  const pool = by.colonnade.trigger;
  assert.deepEqual([engine.back('plaza-rounds', at(40, 60)).x, engine.back('plaza-rounds', at(40, 60)).z], pool.at);
  const ship = by['ship-from-quay'].trigger;
  assert.deepEqual(engine.back('postcards', at(ship.at[0] + 20, ship.at[1])), { id: 'postcards', x: ship.at[0], z: ship.at[1], r: ship.r, facing: ship.facing });
});

test('what is kept: a race’s best time is kept beside what is found, as a number and nothing else; and is not there until there is one', () => {
  const store = memoryStore();
  store.save({ v: 1, found: { lap: 12 }, parts: {} });
  assert.deepEqual(store.load(), { v: 1, found: { lap: 12 }, parts: {} });
  store.save({ v: 1, found: { lap: 12 }, parts: {}, best: { lap: 69.4 } });
  assert.deepEqual(store.load(), { v: 1, found: { lap: 12 }, parts: {}, best: { lap: 69.4 } });
  // Only what's the right shape is taken back.
  const odd = memoryStore({ v: 1, found: {}, parts: {}, best: { lap: 69.4, name: 'somebody', none: null, less: -3, nought: 0, much: Infinity, list: [1] } });
  assert.deepEqual(odd.load(), { v: 1, found: {}, parts: {}, best: { lap: 69.4 } });
  assert.deepEqual(memoryStore({ v: 1, found: {}, best: 'fast' }).load(), { v: 1, found: {}, parts: {} });
  assert.deepEqual(memoryStore({ v: 1, found: {}, best: [12] }).load(), { v: 1, found: {}, parts: {} });
});

test('San Francisco’s start keeps to the street the stream walks, at places it already goes to', async () => {
  const { TOUR, BORDER } = await import('../src/stream/Tour.js');
  assert.deepEqual(sfPack.bounds, { ...BORDER });
  // Where the walk stops, and where a game can begin on the street: ground that's known to be stood on.
  const known = [...TOUR.filter((s) => Array.isArray(s.at)).map((s) => s.at), ...Object.values(CITIES.sf.places).filter((p) => p.world === 'lobby').map((p) => [p.at.x, p.at.z])];
  for (const e of definePack(sfPack).entries)
    for (const p of points(e.trigger)) {
      const d = Math.min(...known.map(([x, z]) => Math.hypot(x - p.at[0], z - p.at[1])));
      assert.ok(d <= p.r, `${e.id}: (${p.at}) is ${d.toFixed(1)} m from the nearest place the walk goes`);
    }
});
