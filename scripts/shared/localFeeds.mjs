import { readFile, stat } from 'node:fs/promises';
import { received } from '../../src/cities/shared/DataFlow.js';
import { join } from 'node:path';

async function cached(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); } catch { return null; }
}

// One durable reservation per endpoint, one serial writer per output.
// A slow upstream never occupies an output queue. Rebuilds and clock
// transitions use only the cache. Never log an upstream exception or URL.
export function localFeeds({ cache, dist, publish, agent, flow, meter, endpoints, outputs, clock = Date.now, request = fetch }) {
  const state = {}, saved = {}, writes = {}, keys = {}, busy = new Set(), started = new Set();
  const path = name => join(cache, 'local-' + name + '.json');
  const ready = Promise.all([
    ...Object.keys(endpoints).map(async id => { state[id] = await cached(path(id)) ?? {}; }),
    ...Object.keys(outputs).map(async id => { saved[id] = await cached(path(id + '-state')); }),
  ]);
  function save(id) {
    writes[id] = (writes[id] ?? Promise.resolve()).then(async () => {
      const { snapshot, memory } = outputs[id](state, saved[id], clock());
      const file = join(dist, '__' + id + '.json');
      if (memory && JSON.stringify(memory) !== JSON.stringify(saved[id])) {
        await publish(path(id + '-state'), memory);
        saved[id] = memory;
      }
      const key = JSON.stringify(snapshot);
      if (keys[id] === key && await stat(file).catch(() => false)) return;
      await publish(file, snapshot);
      keys[id] = key;
    }).catch(() => {}); // retry this output at the next heartbeat
    return writes[id];
  }
  async function refresh(id, feed) {
    const row = state[id], now = clock();
    if (busy.has(id) || now < row.next || (feed.enabled && !feed.enabled(state,id))) return;
    busy.add(id);
    try {
      row.attemptedAt = now;
      row.next = now + feed.interval;
      await publish(path(id), row);
      // Keep only a bounded diagnostic in the private cache. In particular,
      // upstream errors can contain credentials, full URLs or payloads.
      let failure = 'network', sample;
      const group = meter?.[feed.output];
      function report(ok, records = 0) {
        if (sample) received(flow,group,{ ...sample,ok,records });
        sample = null;
      }
      try {
        const get = async (url, redirected = false) => {
          report(true);
          if (group && flow) sample = { attemptedAt:clock(),bytes:0 };
          const response = await request(url, { signal: AbortSignal.timeout(feed.timeout ?? 10000), redirect: feed.redirect ? 'manual' : 'error',
            headers: { 'User-Agent': feed.agent ?? agent ?? 'city-scene/1.0 (regional conditions)', Accept: feed.accept ?? 'application/json' } });
          if ([429,503].includes(response.status)) {
            const retry = response.headers.get('retry-after');
            const until = retry && Number.isFinite(+retry) ? clock() + Number(retry) * 1000 : Date.parse(retry);
            row.next = Math.max(row.next, until || clock() + 5 * feed.interval);
          }
          if (!response.ok) {
            failure = 'http-' + response.status;
            await response.body?.cancel();
            report(false);
            if (!redirected && feed.redirect && [301,302,303,307,308].includes(response.status)) {
              const location = response.headers.get('location');
              const next = location && new URL(location,url);
              if (next && feed.redirect(next)) return get(next.href,true);
            }
            throw Object.assign(Error('Unavailable'), { status: response.status });
          }
          if (!feed.limit) return feed.binary ? new Uint8Array(await response.arrayBuffer()) : response.json();
          const chunks = [];
          let size = 0;
          for await (const chunk of response.body) {
            size += chunk.length;
            if (sample) sample.bytes = size;
            if (size > feed.limit) {
              failure = 'size';
              throw Error('Oversized response');
            }
            chunks.push(chunk);
          }
          return { bytes: Buffer.concat(chunks), headers: response.headers };
        };
        const body = feed.load ? await feed.load(get, now, row.data) : await get(await feed.url());
        failure = 'parse';
        const at = clock();
        const data = feed.parse(body, at, row.data, !started.has(id));
        report(true,data.received ?? data.count ?? 0);
        started.add(id);
        Object.assign(row, { data, fetchedAt: at, failed: false });
        delete row.failure;
      } catch (error) {
        report(false);
        row.failed = true;
        if (feed.limit) row.failure = feed.diagnose?.(error) ?? failure;
      }
      await publish(path(id), row);
      await save(feed.output);
    } finally { busy.delete(id); }
  }
  return async () => {
    await ready;
    await Promise.allSettled([...Object.keys(outputs).map(save),
      ...Object.entries(endpoints).map(([id, feed]) => refresh(id, feed))]);
  };
}
