import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdir, mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { agentLabel, legacyLabel } from '../src/stream/AgentLabel.js';
import { liveSources, sourceLine, newSidebar } from '../src/stream/LiveSources.js';
import { NORFOLK_STATUS, NORFOLK_SAFE_STATUS, STATUS, checked, isStatus } from '../scripts/building/safe.mjs';
import { decide, settle } from '../scripts/building/status.mjs';
import { write, writeQueue } from '../scripts/building/sidebar.mjs';
import { streetLine } from '../scripts/building/norfolk-feed.mjs';
import { publish, vetFeed } from '../scripts/building/feed.mjs';

const city = 'norfolk';
const cases = [
  ['cOdEX rebuilt the plaza', 'An AI agent rebuilt the plaza'],
  ["CODEX's work on Granby", "An AI agent's work on Granby"],
  ['The AI agent added lights', 'An AI agent added lights'],
  ['Now building with Codex', 'Now building with an AI agent'],
  ['See codex’s paving. CODEX is back!', "See an AI agent's paving. An AI agent is back!"],
];

test('Norfolk generates only approved, privacy-checked statuses, including both active cases', async () => {
  const label = 'Scope Arena dome';
  for (const status of [...Object.values(NORFOLK_STATUS), NORFOLK_SAFE_STATUS]) {
    assert.doesNotMatch(status, /codex/i);
    assert.ok(isStatus(status) && checked(status, { most: 72 }).ok);
    assert.equal((await settle({ label, status }, null, { city })).status, status);
  }
  const now = Date.now();
  const active = { terminal: 'working', now, city };
  assert.equal(decide(active).status, 'An AI agent is working around downtown Norfolk');
  assert.equal(decide({ ...active, session: { active: true, at: now, said: [{ text: label, at: now }] } }).status,
    'An AI agent is building this right now');
  assert.equal((await settle({ label, status: STATUS.safe }, null, { city })).status, 'An AI agent is working along the waterfront');
  assert.equal(decide({ terminal: 'working' }).status, 'Codex is working along the waterfront');
  assert.equal(isStatus(NORFOLK_STATUS.active + '!'), false);
});

test('Norfolk sidebar writes and queue restores update old viewer copy without touching links', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'norfolk-copy-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, 'sidebar.json');
  const url = 'https://example.invalid/support';
  await writeFile(file, JSON.stringify({ notice: cases[3][0], building: { title: cases[1][0] }, support: { url }, queue: ['CODEX at Scope'] }));
  await write(file, { label: 'Scope Plaza', status: STATUS.active }, city);
  assert.doesNotMatch(await readFile(file, 'utf8'), /codex/i);
  await writeQueue(file, [cases[0][0]], city);
  const out = JSON.parse(await readFile(file, 'utf8'));
  assert.equal(out.support.url, url);
  assert.equal(out.notice, cases[3][1]);
  assert.equal(out.building.title, cases[1][1]);
  assert.equal(out.building.status, NORFOLK_STATUS.active);
  assert.deepEqual(out.queue, [cases[0][1]]);
});

test('Norfolk captions and staged feed entries use sentence case, with the same privacy filters', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'norfolk-feed-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  await mkdir(join(dir, 'img'));
  await writeFile(join(dir, 'img/view.jpg'), 'fixture');
  const entry = { id: 'abcdef', image: 'img/view.jpg', time: '2027-01-01', size: [80, 40], before: [0, 0, 40, 40], after: [40, 0, 40, 40] };
  for (const [text, expected] of cases) {
    assert.equal(streetLine(text), expected);
    assert.equal(agentLabel(expected), expected);
    const [entries, left] = await vetFeed({ entries: [{ ...entry, text }, { ...entry, text: 'CODEX in the office' }] }, { city });
    assert.deepEqual(entries, [{ ...entry, text: expected }]);
    await publish(dir, join(dir, 'published'), { entries }, null);
    assert.doesNotMatch(await readFile(join(dir, 'published/feed.json'), 'utf8'), /codex/i);
    assert.equal(left.length, 1);
  }
});

test('broadcast profile keeps its first choice across automatic reloads, local preview always opts in', () => {
  const saved = new Map();
  const page = { location: { port: '5182' }, localStorage: { getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v) } };
  saved.set('stream-walk:norfolk', '{}');
  assert.equal(newSidebar(page), false);
  saved.delete('stream-walk:norfolk');
  assert.equal(newSidebar(page), false);
  assert.equal(newSidebar({ ...page, location: { port: '54672' } }), true);
  assert.equal(legacyLabel(STATUS.active), legacyLabel(NORFOLK_STATUS.active));
  assert.equal(legacyLabel(NORFOLK_STATUS.active), 'The AI agent is building this right now');
  saved.clear();
  assert.equal(newSidebar(page), true);
  saved.set('stream-walk:norfolk', '{}');
  assert.equal(newSidebar(page), true);
  assert.equal(newSidebar({ location: page.location }), false);
});

function element() {
  const children = [];
  return {
    children, style: { setProperty() {} }, classList: { add() {}, toggle() {} },
    appendChild(child) { children.push(child); },
    querySelector(selector) { return children.find(c => '.' + c.className === selector); },
    get textContent() { return this.value ?? ''; },
    set textContent(value) { this.writes = (this.writes || 0) + 1; this.value = value; },
  };
}

test('one static credit with a meter, no rewrites, and traffic credit only when wired', t => {
  const side = element();
  side.appendChild({ className: 'so-dataflow' });
  globalThis.document = { createElement: element };
  t.after(() => delete globalThis.document);
  liveSources(side);
  liveSources(side);
  assert.equal(side.children.length, 2);
  const credit = side.querySelector('.so-sources');
  assert.equal(credit.writes, 1);
  assert.equal(credit.textContent, 'Live sources: adsb.fi (opendata.adsb.fi), adsb.lol (ODbL), NOAA, NWS, HRT');
  assert.equal(sourceLine(['traffic', 'traffic', 'ships']), 'Live sources: ©TomTom');
  assert.equal(sourceLine([]), '');
});

test('the Norfolk overlay renders older sidebar, chat and full-screen build copy safely', async t => {
  globalThis.location = new URL('http://localhost:54672/?city=norfolk&stream=1');
  globalThis.window = { location };
  globalThis.document = { createElement: element };
  t.after(() => { delete globalThis.window; delete globalThis.location; delete globalThis.document; });
  const { Overlay } = await import('../src/stream/Overlay.js');
  const { readSidebar } = await import('../src/stream/Sidebar.js');
  const o = Object.assign(Object.create(Overlay.prototype), {
    bar: { config: readSidebar({ building: { label: cases[1][0], status: STATUS.active } }) },
    top: element(), topTag: element(), topWhat: element(), topNote: element(),
    giveLabel: element(), giveTitle: element(), giveBar: element(), giveSum: element(), notice: element(),
    state: {}, _drawn: {}, _room() {}, _queueDraw() {},
  });
  o._coded = o.bar.config.support.url;
  o.bar.config.notice = cases[3][0];
  o._sideDraw();
  assert.equal(o.notice.textContent, cases[3][1]);
  assert.equal(o.topWhat.textContent, cases[1][1]);
  assert.equal(o.topNote.textContent, NORFOLK_STATUS.active);
  for (const [text, expected] of cases) {
    assert.equal(o._line(text), expected);
    const into = element();
    o._draw(into, { image: 'img/view.jpg', text }, { naturalWidth: 80, naturalHeight: 40 });
    assert.equal(into.querySelector('.so-what').textContent, expected);
  }
});
