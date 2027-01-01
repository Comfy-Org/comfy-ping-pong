#!/usr/bin/env node
/**
 * Tests for city-aware Queue.js, places.mjs, status.mjs, sidebar.mjs patchQueue,
 * and perpetual local-model queue generator (scripts/stream-next-queue.mjs).
 */
import assert from 'node:assert/strict';
import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pass, upNext } from '../src/stream/Queue.js';
import { mentions, compose } from '../scripts/building/places.mjs';
import { vet, decide, settle } from '../scripts/building/status.mjs';
import { patchQueue } from '../scripts/building/sidebar.mjs';
import { tierFor, isQueueSafe, candidatesFor, refillQueue, peekQueue, popQueue } from '../scripts/stream-next-queue.mjs';

let passed = 0;
let failed = 0;
async function test(name, fn) {
  try {
    await fn();
    console.log(`PASS ${name}`);
    passed++;
  } catch (e) {
    console.error(`FAIL ${name}: ${e?.stack ?? e}`);
    failed++;
  }
}

await test('[city] places.mjs mentions & compose work for both SF and Norfolk', () => {
  const sf = mentions('Refining the Ferry Building clock tower and Pier 39 entrance', { city: 'sf' });
  assert.ok(sf.some((m) => m.name === 'Ferry Building'));
  assert.ok(sf.some((m) => m.name === 'Pier 39'));

  const nf = mentions('Reshape Scope Arena dome and Chrysler Hall colonnade on Scope Plaza', { city: 'norfolk' });
  assert.ok(nf.some((m) => m.name === 'Scope Arena'));
  assert.ok(nf.some((m) => m.name === 'Chrysler Hall'));
  assert.ok(nf.some((m) => m.name === 'Scope Plaza'));

  const composedNf = compose([{ text: 'Refine Scope Arena dome and flying buttresses', weight: 3 }], { city: 'norfolk' });
  assert.match(composedNf.label, /Scope Arena/);
  assert.ok(vet(composedNf.label, { city: 'norfolk' }).ok);
});

await test('[city] status.mjs decide & settle use Norfolk wording when idle/active', async () => {
  const idleNf = decide({ session: null, commits: [], terminal: '', now: Date.now(), city: 'norfolk' });
  assert.equal(idleNf.label, 'Refining downtown Norfolk details');
  const settledIdle = await settle(idleNf, null, { city: 'norfolk' });
  assert.equal(settledIdle.label, 'Refining downtown Norfolk details');

  const activeNf = decide({ session: { active: true, at: Date.now(), said: [] }, commits: [], terminal: 'working', now: Date.now(), city: 'norfolk' });
  assert.equal(activeNf.label, 'Downtown Norfolk plaza details');
  assert.equal(activeNf.status, 'An AI agent is working around downtown Norfolk');
  const settledActive = await settle(activeNf, null, { city: 'norfolk' });
  assert.equal(settledActive.label, 'Downtown Norfolk plaza details');
  assert.equal(settledActive.status, 'An AI agent is working around downtown Norfolk');
});

await test('[city] Queue.js pass() and upNext() vet SF and Norfolk queue items properly', () => {
  assert.equal(pass('Ferry Building clock tower', 'sf'), 'Ferry Building clock tower');
  assert.equal(pass('Pier 39 entrance', 'sf'), 'Pier 39 entrance');
  assert.equal(pass('Scope Arena dome', 'norfolk'), 'Scope Arena dome');
  assert.equal(pass('Chrysler Hall colonnade', 'norfolk'), 'Chrysler Hall colonnade');
  assert.equal(pass('Monticello Avenue street lamps', 'norfolk'), 'Monticello Avenue street lamps');

  // Cross-city rejection
  assert.equal(pass('Scope Arena dome', 'sf'), '');
  assert.equal(pass('Pier 39 entrance', 'norfolk'), '');

  // Privacy rejections
  for (const bad of [
    '201 Spear entrance',
    'One Market facade',
    '17th floor office',
    'Upstairs elevator lobby',
    'Scope Arena 123 Main St',
  ]) {
    assert.equal(pass(bad, 'sf'), '');
    assert.equal(pass(bad, 'norfolk'), '');
  }

  const nfItems = upNext({
    listed: ['Scope Arena dome', '201 Spear entrance', 'Chrysler Hall colonnade'],
    city: 'norfolk',
  });
  assert.deepEqual(
    nfItems.map((i) => i.text),
    ['Scope Arena dome', 'Chrysler Hall colonnade'],
  );
});

await test('[80/20] tierFor schedules exactly 4 major for every 1 props', () => {
  const seq = Array.from({ length: 20 }, (_, i) => tierFor(i));
  const major = seq.filter((t) => t === 'major').length;
  const props = seq.filter((t) => t === 'props').length;
  assert.equal(major, 16);
  assert.equal(props, 4);
  assert.deepEqual(seq.slice(0, 5), ['major', 'major', 'major', 'major', 'props']);
  assert.deepEqual(seq.slice(5, 10), ['major', 'major', 'major', 'major', 'props']);
});

await test('[privacy] isQueueSafe blocks addresses, office, upstairs, One Market, brands, sign text, door numbers', () => {
  assert.ok(isQueueSafe('Ferry Building clock tower', 'High-impact pass on Ferry Building clock tower.', 'sf').ok);
  assert.ok(isQueueSafe('Scope Arena dome', 'High-impact pass on Scope Arena dome.', 'norfolk').ok);

  const badCases = [
    ['201 Spear street lamps', 'Refine lamps on Spear St.', 'sf'],
    ['One Market facade', 'Refine One Market facade.', 'sf'],
    ['Ferry Building facade', 'Refine the 17th floor office desks.', 'sf'],
    ['Ferry Building facade', 'Add Starbucks brand logo sign text.', 'sf'],
    ['Scope Plaza paving', 'Add elevator and lobby interior details.', 'norfolk'],
    ['Scope Plaza paving', 'Refine building 404 door entrance.', 'norfolk'],
    ['Granby Street signage', 'Add neon lettering and billboards.', 'norfolk'],
  ];
  for (const [t, p, c] of badCases) {
    assert.equal(isQueueSafe(t, p, c).ok, false, `Expected blocked: ${t} | ${p}`);
  }
});

await test('[candidates] every candidate for SF and Norfolk passes isQueueSafe and Queue.pass', () => {
  for (const city of ['sf', 'norfolk']) {
    for (const tier of ['major', 'props']) {
      const cands = candidatesFor(city, tier);
      assert.ok(cands.length >= 25, `Expected rich candidate pool for ${city}/${tier}, got ${cands.length}`);
      for (const c of cands) {
        assert.equal(pass(c.title, city), c.title, `Queue.pass failed for ${city}: ${c.title}`);
        assert.ok(c.title.length <= 44);
      }
    }
  }
});

await test('[sidebar] patchQueue updates queue while preserving support, notice, and building', () => {
  const orig = JSON.stringify(
    {
      support: { title: 'Support the AI Compute', raised: 10, goal: 500, unit: '/mo', url: 'https://buymeacoffee.com/yOd1JU9MQe' },
      notice: 'Hello stream',
      building: { label: 'Scope Arena dome', status: 'An AI agent is building this right now' },
    },
    null,
    2,
  );
  const patched = patchQueue(orig, ['Scope Arena buttresses', 'Chrysler Hall colonnade']);
  assert.ok(patched);
  const parsed = JSON.parse(patched);
  assert.deepEqual(parsed.queue, ['Scope Arena buttresses', 'Chrysler Hall colonnade']);
  assert.equal(parsed.notice, 'Hello stream');
  assert.equal(parsed.support.raised, 10);
  assert.equal(parsed.building.label, 'Scope Arena dome');
});

await test('[queue] refill, deduplication, peek, pop preserve 80/20 split and update sidebar.json', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'next-queue-test-'));
  try {
    const state = path.join(tmp, 'next.json');
    const sidebar = path.join(tmp, 'sidebar.json');
    await fs.writeFile(
      sidebar,
      JSON.stringify({ support: { title: 'Support' }, notice: 'Keep me', building: { label: 'Refining downtown Norfolk details', status: 'Waiting for the next build' } }, null, 2),
    );
    const res = await refillQueue({
      city: 'norfolk',
      state,
      sidebar,
      noModel: true,
      recentCommits: ['Reshape Scope Arena dome and Chrysler Hall colonnade'],
    });
    assert.equal(res.items.length, 5);
    assert.equal(res.titles.length, 4);
    assert.deepEqual(
      res.items.map((i) => i.tier),
      ['major', 'major', 'major', 'major', 'props'],
    );
    // Deduplicated against recent commit
    assert.ok(!res.items.some((i) => i.title === 'Scope Arena dome'));
    assert.ok(!res.items.some((i) => i.title === 'Chrysler Hall colonnade'));

    // Unique titles
    assert.equal(new Set(res.items.map((i) => i.title)).size, 5);

    const sb = JSON.parse(await fs.readFile(sidebar, 'utf8'));
    assert.deepEqual(sb.queue, res.titles);
    assert.equal(sb.notice, 'Keep me');

    const peeked = await peekQueue({ city: 'norfolk', state, sidebar, noModel: true });
    assert.equal(peeked.id, res.items[0].id);

    const popped = await popQueue({ city: 'norfolk', state, sidebar, noModel: true, recentCommits: [] });
    assert.equal(popped.id, peeked.id);
    const nextPeek = await peekQueue({ city: 'norfolk', state, sidebar, noModel: true });
    assert.notEqual(nextPeek.id, popped.id);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

await test('[live-model] refill uses local jevos-v5 model at http://127.0.0.1:8017 when running', async () => {
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'next-queue-live-'));
  try {
    const state = path.join(tmp, 'sf-next.json');
    const sidebar = path.join(tmp, 'sidebar.json');
    await fs.writeFile(sidebar, JSON.stringify({ support: { title: 'Support' }, notice: '', building: { label: 'Ferry Building facade', status: 'Latest build · live on the walk now' } }, null, 2));
    const res = await refillQueue({
      city: 'sf',
      state,
      sidebar,
      recentCommits: ['Refine Ferry Building west facade'],
    });
    assert.equal(res.usedModel, true, 'Expected live local model at 127.0.0.1:8017 to answer');
    assert.equal(res.items.length, 5);
    assert.equal(res.titles.length, 4);
    for (const t of res.titles) assert.equal(pass(t, 'sf'), t);
  } finally {
    await fs.rm(tmp, { recursive: true, force: true });
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
