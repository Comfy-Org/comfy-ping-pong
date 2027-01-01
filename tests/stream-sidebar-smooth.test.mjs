import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Overlay } from '../src/stream/Overlay.js';
import { newSidebar } from '../src/stream/LiveSources.js';

test('smooth sidebar rollout stays independent of the earlier credits rollout', () => {
  const saved = new Map();
  const page = { location: { port: '5182' }, localStorage: {
    getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, v),
  } };
  const key = 'stream-smooth-sidebar:norfolk';
  assert.ok(newSidebar(page));
  saved.set('stream-walk:norfolk', '{}');
  assert.equal(newSidebar(page, key), false);
  assert.ok(newSidebar(page));
  saved.delete('stream-walk:norfolk');
  assert.equal(newSidebar(page, key), false);
  assert.ok(newSidebar({ ...page, location: { port: '54682' } }, key));
  saved.clear();
  assert.ok(newSidebar(page, key));
  saved.set('stream-walk:norfolk', '{}');
  assert.ok(newSidebar(page, key));
  assert.equal(newSidebar({ location: page.location }, key), false);
});

test('the panel and showcase share pending decodes, retry misses and release pictures removed from the feed', async t => {
  const original = globalThis.Image;
  t.after(() => { if (original) globalThis.Image = original; else delete globalThis.Image; });
  let fail = true;
  globalThis.Image = class {
    async decode() {
      if (fail) throw Error('unavailable');
    }
  };
  const o = Object.assign(Object.create(Overlay.prototype), {
    _pictures: new Map(), state: { upNext: '' }, next: { hidden: true }, panel: {}, _queueDraw() {},
    _json: async url => url.endsWith('feed.json') ? { entries: [{ image: 'a', text: 'Plaza steps' }] } : null,
  });
  const first = o._picture({ image: 'a' });
  assert.equal(o._picture({ image: 'a' }), first);
  assert.equal(await first, null);
  fail = false;
  const a = await o._picture({ image: 'a' });
  assert.equal(a.decoding, 'async');
  await o._picture({ image: 'b' });
  await o.refresh();
  assert.equal(await o._picture(o.entries[0]), a);
  assert.deepEqual([...o._pictures.keys()], ['a']);
});
