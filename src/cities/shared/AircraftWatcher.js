// Node-only side of the feed. The browser never needs an ADS-B client.
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, stat } from 'node:fs/promises';
import { responseJSON } from '../../../scripts/shared/dataFlow.mjs';
import { received } from './DataFlow.js';
import { liveUntil, parseAircraft } from './AircraftFeed.js';

const day = 86400000;
const offline = fetchedAt => ({ fetchedAt, status: 'offline', aircraft: [] });
const report = error => console.warn('Aircraft watcher:', error.code ?? error.message);

function delayUntil(value, now, reset = false) {
  if (!value) return 0;
  const n = Number(value);
  if (!Number.isFinite(n)) return Date.parse(value) || 0;
  if (reset && n >= 1e9) return n < 1e12 ? n * 1000 : n;
  return now + n * 1000;
}

function limits(state, response, now) {
  const get = key => response.headers.get(key);
  const remaining = get('x-ratelimit-remaining');
  const limit = Number(get('x-ratelimit-limit'));
  if (remaining != null && Number(remaining) <= Math.max(5, limit * 0.02)) {
    const reset = delayUntil(get('x-ratelimit-reset'), now, true);
    state.next = Math.max(state.next, reset > now ? reset : (Math.floor(now / day) + 1) * day);
  }
  if (!response.ok) state.next = Math.max(state.next, delayUntil(get('retry-after'), now));
}

// A fast local heartbeat repairs dist after builds. Only the two
// persisted source clocks can grant a request, even on a cold restart.
export function aircraftWatcher(city, dist, publish, { cache, clock = Date.now, request = fetch, flow, flowId = 'air' }) {
  const file = new URL(city.file ?? '__planes.json', dist), journal = new URL(city.journal ?? 'planes.json', cache);
  const ids = new Map();
  let state, running, published;
  const save = () => publish(journal, state);
  async function restore() {
    try {
      const data = JSON.parse(await readFile(journal, 'utf8'));
      if (![data.primary, data.fallback].every(s => Number.isFinite(s?.next) && Number.isInteger(s.failures)) ||
          !Number.isInteger(data.fallback.used) || !Number.isInteger(data.fallback.window)) throw Error('invalid aircraft journal');
      state = data;
    } catch (error) {
      // Never guess the remaining allowance if the journal is unreadable.
      if (error.code !== 'ENOENT') throw error;
      state = { primary: { next: 0, failures: 0 }, fallback: { next: 0, failures: 0, used: 0, window: -1 } };
    }
  }

  async function output() {
    const now = clock();
    if (!liveUntil(state.snapshot, city, now) && state.snapshot?.status !== 'offline') state.snapshot = offline(now);
    if (published === state.snapshot && await stat(file).catch(() => false)) return;
    await mkdir(dist, { recursive: true });
    await publish(file, state.snapshot);
    published = state.snapshot;
  }

  async function poll(key) {
    const source = city[key], budget = state[key], now = clock();
    if (now < budget.next) return;
    if (key === 'fallback') {
      const window = Math.floor(now / day);
      if (window > budget.window) Object.assign(budget, { window, used: 0 });
      if (budget.used >= 400) return;
      budget.used++;
    }
    const interval = source.seconds * 1000;
    budget.next = now + interval;
    await save(); // A failed request or killed process still spends its slot.
    let response;
    const sample = { source: key, attemptedAt: now, ok: false };
    try {
      response = await request(source.url, { signal: AbortSignal.timeout(10000), redirect: 'error',
        headers: { 'User-Agent': city.agent ?? 'city-aircraft/1.0', Accept: 'application/json' } });
      limits(budget, response, clock());
      const body = await responseJSON(response, sample), fetchedAt = clock();
      if (sample.empty) {
        sample.ok = true;
        throw Error('Missing aircraft snapshot');
      }
      // Raw addresses never leave this process. Keep a short grace period
      // so changing providers doesn't change the ID of a moving aircraft.
      for (const [hex, entry] of ids) if (fetchedAt - entry.at > 600000) ids.delete(hex);
      const parsed = parseAircraft(body, fetchedAt, city, hex => {
        const id = ids.get(hex)?.id ?? randomUUID();
        ids.set(hex, { id, at: fetchedAt });
        return id;
      });
      sample.records = (body.ac ?? body.aircraft).length;
      sample.ok = true;
      state.snapshot = { fetchedAt, status: 'live', source: source.name, pollSeconds: source.seconds, ...parsed };
      budget.failures = 0;
    } catch {
      budget.failures++;
      const blocked = [400, 401, 403, 404].includes(response?.status);
      const backoff = blocked ? 1800000 : Math.min(3600000, interval * 2 ** Math.min(8, budget.failures - 1));
      budget.next = Math.max(budget.next, now + backoff);
      if (key === 'fallback' || state.snapshot?.source !== city.fallback.name) state.snapshot = offline(clock());
      console.warn('Aircraft source unavailable:', source.name, response?.status ?? 'network');
    } finally {
      received(flow, flowId, sample);
    }
    await save();
  }

  async function tick() {
    if (!state) await restore();
    await output();
    await poll('primary');
    if (state.primary.failures) await poll('fallback');
    await output();
  }
  return () => running ??= tick().catch(report).finally(() => { running = null; });
}
