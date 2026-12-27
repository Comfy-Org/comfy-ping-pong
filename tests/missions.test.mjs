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
import { compile } from '../src/cities/shared/missions/triggers.js';
import { Engine } from '../src/cities/shared/missions/Engine.js';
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
  for (const e of pack.entries) {
    for (const k of ['title', 'note', 'hint']) if (e[k]) yield [`${e.id}.${k}`, e[k]];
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
  const count = (kind) => pack.entries.filter((e) => e.kind === kind).length;
  assert.deepEqual([count('discovery'), count('egg'), count('mission')], [20, 7, 4]);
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
