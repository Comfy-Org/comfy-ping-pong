// Offline accounting only. All products share a calendar and rolling cap.
// The lock holds no traffic or keys. SQLite's exclusive OS file lock dies
// with the owner, without a timeout race against a slow or suspended writer.
import { DatabaseSync } from 'node:sqlite';
import { constants, closeSync, fsyncSync, openSync, readFileSync, renameSync, writeFileSync, fstatSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';

export const trafficHome = join(homedir(), '.config', 'tomtom');
export const pollMs = 600000;
export const limits = Object.freeze({ vector:160000, raster:160000, flowSegmentData:16000, incidentDetails:2000, other:2000 });
const buckets = Object.keys(limits);
const counts = () => Object.fromEntries(buckets.map(key => [key, 0]));
const valid = n => Number.isSafeInteger(n) && n >= 0;
const day = ms => new Date(ms).toISOString().slice(0,10);

function seed() {
  const prior = { ...counts(), vector:100, flowSegmentData:100 };
  return { version:1, months:{ '2027-01':prior }, days:{ '2027-01-01':{ ...prior } }, polls:{}, backoff:{} };
}

function validate(state) {
  const table = t => t && typeof t === 'object' && !Array.isArray(t);
  if (state?.version !== 1 || ![state.months,state.days,state.polls,state.backoff].every(table) ||
      !state.months['2027-01']) throw Error();
  for (const [dates,size] of [[state.months,7],[state.days,10]]) {
    for (const [date,row] of Object.entries(dates)) {
      if (date.length !== size || day(Date.parse(date)).slice(0,size) !== date ||
          !buckets.every(k => valid(row[k]))) throw Error();
    }
  }
  const january = state.months['2027-01'];
  if (january.vector < 100 || january.flowSegmentData < 100) throw Error();
  const sums = {};
  for (const [date, row] of Object.entries(state.days)) {
    const month = date.slice(0,7), sum = sums[month] ??= counts();
    for (const k of buckets) {
      sum[k] += row[k];
      if (sum[k] > state.months[month][k]) throw Error();
    }
  }
  // Only the oldest retained month may have lost earlier daily rows.
  const first = Object.keys(state.days).sort()[0];
  if (!first) throw Error();
  for (const [month,row] of Object.entries(state.months)) {
    if (month + '-01' >= first && buckets.some(k => sums[month]?.[k] !== row[k])) throw Error();
  }
  for (const row of Object.values(state.polls)) {
    if (!valid(row.last) || !valid(row.next) || row.next < row.last + pollMs || !valid(row.index)) throw Error();
  }
  for (const [key,row] of Object.entries(state.backoff)) {
    if (!buckets.includes(key) || !valid(row.until) || !valid(row.delay)) throw Error();
  }
}

function store(dir, path, state) {
  const tmp = join(dir, 'usage.' + randomUUID() + '.tmp');
  const fd = openSync(tmp, 'wx', 0o600);
  try {
    writeFileSync(fd, JSON.stringify(state) + '\n');
    fsyncSync(fd);
  } finally { closeSync(fd); }
  renameSync(tmp, path);
  const parent = openSync(dir, 'r');
  try { fsyncSync(parent); } finally { closeSync(parent); }
}

// A persistent initialization marker distinguishes first use from deletion.
// The JSON rename and fsync both finish before any caller can issue a GET.
function transaction(dir, edit) {
  const path = join(dir, 'usage.json'), lock = join(dir, 'usage.lock');
  let db;
  try {
    const handle = openSync(lock, constants.O_CREAT | constants.O_RDWR | constants.O_NOFOLLOW, 0o600);
    try { if (!fstatSync(handle).isFile()) return false; } finally { closeSync(handle); }
    db = new DatabaseSync(lock);
    db.exec('PRAGMA busy_timeout=1500; BEGIN EXCLUSIVE');
    const initialized = db.prepare("SELECT 1 FROM sqlite_master WHERE name='initialized'").get();
    let state, creating = false;
    try {
      const fd = openSync(path, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
      try {
        const info = fstatSync(fd);
        if (!info.isFile() || info.size > 4000000 || info.uid !== process.getuid() || info.mode & 0o077) return false;
        state = JSON.parse(readFileSync(fd, 'utf8'));
      } finally { closeSync(fd); }
    } catch (e) {
      if (initialized || e.code !== 'ENOENT') return false;
      creating = true;
      state = seed();
    }
    validate(state);
    const result = edit(state);
    if (result || creating) store(dir, path, state);
    if (!initialized) db.exec('CREATE TABLE initialized (version INTEGER)');
    db.exec('COMMIT');
    return result;
  } catch { return false; }
  finally { db?.close(); }
}

// index 0 claims a whole poll interval. Following tiles must belong to that
// exact poll, in sequence. Even a crash immediately after this call counts.
export function reserve({ city, bucket = 'vector', now, index = 0, cycle = now, dir = trafficHome }) {
  if (!buckets.includes(bucket) || !valid(now) || !valid(index) || !city) return false;
  return transaction(dir, state => {
    if (now < state.backoff[bucket]?.until) return false;
    const key = bucket + ':' + city;
    const previous = state.polls[key];
    if (index ? previous?.last !== cycle || previous.index + 1 !== index || now >= cycle + pollMs :
      now < previous?.next || now !== cycle) return false;
    const date = day(now), month = date.slice(0,7), first = day(now - 31 * 86400000);
    let total = 0;
    for (const [d,row] of Object.entries(state.days)) {
      if (d > date) return false;
      if (d < first) delete state.days[d];
      else total += row[bucket];
    }
    const monthly = state.months[month] ??= counts();
    if (monthly[bucket] >= limits[bucket] || total >= limits[bucket]) return false;
    monthly[bucket]++;
    (state.days[date] ??= counts())[bucket]++;
    state.polls[key] = { last:cycle, next:cycle + pollMs, index };
    return true;
  });
}

export function feedback({ city, bucket = 'vector', now, status, retry, dir = trafficHome }) {
  return transaction(dir, state => {
    const row = state.polls[bucket + ':' + city];
    if (!row) return false;
    const previous = state.backoff[bucket];
    if (status === 429) {
      const until = /^\d+$/.test(retry) ? now + Number(retry) * 1000 : Date.parse(retry);
      const delay = Math.min(7200000, previous?.delay * 2 || pollMs);
      state.backoff[bucket] = { delay, until:Math.max(previous?.until || 0,
        valid(until) && until > now ? until : now + delay) };
    } else if (status === 401 || status === 403) {
      row.next = Math.max(row.next, now + 3600000);
    } else if (status === 200 && previous?.until <= now) delete state.backoff[bucket];
    return true;
  });
}
