import { mkdir, readFile, stat } from 'node:fs/promises';
import { Worker } from 'node:worker_threads';
import { layers, roadAge, permitAge } from '../../src/cities/shared/StreetEvents.js';
import { received } from '../../src/cities/shared/DataFlow.js';
import { validFerry } from '../../src/cities/shared/RiverService.js';
import { responseJSON } from './dataFlow.mjs';
import { permits, roadEvents } from './streetEvents.mjs';

const hour = 3600000;
const read = file => readFile(file,'utf8').then(JSON.parse).catch(() => null);
export function retryTime(response, now, interval) {
  if (![429,503].includes(response.status)) return 0;
  const value = response.headers.get('retry-after');
  const retry = value && (/^\d+$/.test(value) ? now + Number(value)*1000 : Date.parse(value));
  return Math.max(now + interval, retry || now + 2*interval);
}

function publisher(dist, name, publish) {
  const file = new URL('__'+name+'.json',dist);
  let previous, writes = Promise.resolve();
  return value => {
    writes = writes.then(async () => {
      const text = JSON.stringify(value);
      if (text === previous && await stat(file).catch(() => false)) return;
      await mkdir(dist,{ recursive:true });
      await publish(file,value);
      previous = text;
    }).catch(() => console.warn('Local snapshot unavailable:',name));
    return writes;
  };
}

function snapshot(state, now, age, seen) {
  const { fetchedAt, sourceAt } = state;
  const stale = !fetchedAt || now - fetchedAt >= age || fetchedAt > now + 10000;
  const live = !stale && state.ok;
  const records = live ? state.records.filter(r => {
    if (r.kind === 'bridge') return true;
    if (r.end && now >= r.end) return false;
    if (r.key && seen.has(r.key)) return false;
    if (r.key) seen.add(r.key);
    return true;
  }).map(({ key, ...record }) => record) : [];
  return { status:live ? 'live':'offline', stale, fetchedAt, sourceAt, count:records.length, records };
}

function permitURL(config, now, offset) {
  const date = config.calendar.date(now);
  const url = new URL(config.urls.permits);
  url.search = new URLSearchParams({
    $select:'type,permit_kind,street,start_date,end_date,coordinates',
    $where:"start_date <= '"+date+"T23:59:59' AND end_date >= '"+date+"T00:00:00' AND within_box(coordinates, "+config.box.join(', ')+")",
    $order:':id', $limit:'1000', $offset:String(offset),
  });
  return url;
}

export function streetWatcher(config, { dist, cache, publish, flow, request = fetch, clock = Date.now }) {
  const states = {}, pending = {};
  const roads = publisher(dist,'roadwork',publish), permit = publisher(dist,'permits',publish);
  function write(key) {
    const now = clock();
    if (key === 'permits') return permit(snapshot(states[key],now,permitAge));
    const seen = new Set(), parts = {};
    for (const id of layers) parts[id] = snapshot(states[id],now,roadAge,seen);
    const all = Object.values(parts), live = all.some(p => p.status === 'live');
    return roads({ status:live ? 'live':'offline', stale:all.every(p => p.stale),
      fetchedAt:Math.max(...all.map(p => p.fetchedAt || 0)), count:all.reduce((n,p) => n+p.count,0), layers:parts });
  }

  const keys = [...layers,'permits'];
  const ready = Promise.all(keys.map(async key => {
    const state = await read(new URL(key+'.json',cache));
    states[key] = Number.isFinite(state?.next) && Array.isArray(state.records) ? state : { next:0,records:[] };
  }));
  async function refresh(key) {
    const now = clock(), state = states[key], municipal = key === 'permits';
    if (now < state.next) return;
    const file = new URL(key+'.json',cache);
    const interval = municipal ? 2*hour : 180000;
    state.attemptedAt = now;
    state.next = now + interval;
    async function get(offset) {
      const sample = { attemptedAt:clock(),ok:false };
      try {
        const url = municipal ? permitURL(config,now,offset) : config.urls[key];
        const response = await request(url,{ headers:{ 'User-Agent':config.agent,Accept:'application/json' },
          signal:AbortSignal.timeout(12000),redirect:'error' });
        state.next = Math.max(state.next,retryTime(response,clock(),interval));
        const data = await responseJSON(response,sample);
        // Discard any fields the service supplied beyond the projection.
        const result = municipal && Array.isArray(data)
          ? permits(data.filter(Boolean).map(({ type, permit_kind, street, start_date, end_date, coordinates }) =>
            ({ type, permit_kind, street, start_date, end_date, coordinates })), config, now)
          : municipal ? permits(data, config, now) : roadEvents(key, data, config, now);
        sample.records = municipal ? data.length : data.features.length;
        sample.ok = true;
        result.more = municipal && data.length === 1000;
        result.sourceAt ??= Date.parse(response.headers.get('last-modified')) || null;
        return result;
      } finally {
        received(flow,municipal ? 'permits':'roads',sample);
      }
    }
    try {
      await mkdir(cache,{ recursive:true });
      await publish(file,state);
      const result = await get(0);
      for (let page = 1; result.more; page++) {
        if (page >= 10) throw Error('Incomplete pages');
        const next = await get(page*1000);
        result.records.push(...next.records);
        result.more = next.more;
      }
      Object.assign(state,{ fetchedAt:clock(),ok:true,records:result.records,sourceAt:result.sourceAt });
    } catch {
      state.ok = false;
      state.records = [];
      console.warn('Street layer unavailable:',key);
    }
    await publish(file,state);
  }
  return async () => {
    await ready;
    await Promise.all(keys.map(key => pending[key] ??= refresh(key)
      .catch(() => console.warn('Street cache unavailable:',key))
      .then(() => write(key)).finally(() => { delete pending[key]; })));
  };
}

// The archive is parsed off the watcher's event loop. Use a separate
// copy so the other consumers can still read their original bytes.
function parse(worker, archive) {
  return new Promise((resolve,reject) => {
    const task = new Worker(worker,{ workerData:{ archive } });
    const timer = setTimeout(() => void task.terminate(), 30000);
    task.once('exit', () => clearTimeout(timer));
    task.once('message',resolve);
    task.once('error',reject);
    task.once('exit',() => reject(Error('Incomplete ferry archive')));
  });
}

export function ferryWatcher({ dist, cache, publish, serviceDays, worker, download, flow, clock = Date.now,
  decode = bytes => parse(worker,bytes) }) {
  const file = new URL('ferry.json',cache), write = publisher(dist,'ferry',publish);
  let state = { next:0 }, pending;
  const ready = read(file).then(value => { if (Number.isFinite(value?.next)) state = value; });
  async function refresh(shared) {
    await ready;
    const now = clock();
    if (now >= state.next || (shared && state.ok && now - state.attemptedAt >= hour)) {
      state.attemptedAt = now;
      state.next = now + hour;
      state.ok = false;
      let archive;
      try {
        await mkdir(cache,{ recursive:true });
        await publish(file,state);
        archive = await (shared ?? download());
        const schedule = await decode(archive);
        Object.assign(state,{ schedule,ok:true,fetchedAt:clock(),next:now+24*hour });
      } catch (error) {
        state.next = Math.max(state.next,error?.retryAt || 0);
        console.warn('Ferry timetable refresh unavailable');
      } finally {
        // The transit path accounts for the entire shared archive.
        if (!shared && archive) received(flow,'schedules',{ attemptedAt:now,ok:state.ok,bytes:archive.byteLength });
      }
      await publish(file,state);
    }
    const valid = validFerry(state.schedule,serviceDays(clock()/1000));
    await write({ status:valid ? 'scheduled':'offline', stale:!valid, fetchedAt:state.fetchedAt ?? null,
      count:valid ? state.schedule.legs.length : 0, schedule:valid ? state.schedule : null });
  }
  return shared => pending ??= refresh(shared).catch(() => console.warn('Ferry cache unavailable'))
    .finally(() => { pending = null; });
}
