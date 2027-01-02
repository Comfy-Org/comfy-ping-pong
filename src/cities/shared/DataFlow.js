// The same calendar and freshness rules run in the watcher and the page.
// Dates are civil days, not 24-hour intervals. All times are epoch ms.
export const flowVersion = 1;
export const heartbeatMs = 10000;
const calendars = new Map();
function dayAt(timeZone, now) {
  if (!calendars.has(timeZone)) calendars.set(timeZone, new Intl.DateTimeFormat('en-CA', {
    timeZone, year: 'numeric', month: '2-digit', day: '2-digit',
  }));
  return calendars.get(timeZone).format(now);
}

const empty = () => ({ records: 0, bytes: 0, requests: 0, failures: 0 });
const valid = n => Number.isSafeInteger(n) && n >= 0;
function add(counts, delta) {
  for (const key of Object.keys(counts)) counts[key] += delta[key];
}
const current = (until, now) => valid(until) && now < until;

// Register only wired feeds in config.feeds. A single call belongs to the
// receiving request, before any consumers filter or republish the payload.
export function dataFlow({ city, timeZone, feeds, sources = {} }, clock = Date.now) {
  const startedAt = clock();
  let day = dayAt(timeZone, startedAt);
  const rows = new Map(Object.entries(feeds).map(([id, { label }]) => [id, {
    id, label, attemptedAt: null, succeededAt: null, freshUntil: null,
    latest: { records: 0, bytes: 0 }, sinceStart: empty(), today: empty(),
  }]));
  function rollover(now) {
    const date = dayAt(timeZone, now);
    if (day === date) return;
    day = date;
    for (const row of rows.values()) row.today = empty();
  }

  function record(id, { bytes = 0, records = 0, ok = true, source, attemptedAt } = {}) {
    const now = clock();
    rollover(now);
    const row = rows.get(id);
    if (!row || !valid(bytes) || !valid(records)) throw Error('Invalid feed aggregate');
    const config = feeds[id].alternatives?.[source] ?? feeds[id];
    row.attemptedAt = attemptedAt ?? now;
    row.latest = { bytes, records: ok ? records : 0 };
    if (ok) {
      row.succeededAt = now;
      row.freshUntil = now + config.freshMs;
      row.credit = config.credit;
    }
    const delta = { ...row.latest, requests: 1, failures: ok ? 0 : 1 };
    add(row.sinceStart, delta);
    add(row.today, delta);
  }

  // May finish after polling starts. Merge only same-day counts; a restart
  // cannot turn a cached report into a fresh request.
  function restore(saved) {
    rollover(clock());
    if (saved?.version !== flowVersion || saved.city !== city || saved.day !== day) return;
    for (const [id, row] of rows) {
      const counts = saved.feeds?.[id]?.today;
      if (Object.keys(row.today).every(key => valid(counts?.[key]))) add(row.today, counts);
    }
  }

  // Concurrent sources can share a lane. Retain a required credit while
  // the associated snapshot is in use, including after a watcher restart.
  // Restoring its expiry never adds a request, byte or record.
  const credits = new Map();
  function creditUntil(id,source,until) {
    const credit = feeds[id]?.alternatives?.[source]?.credit;
    if (credit && valid(until)) credits.set(id,{ credit,until });
  }
  function snapshot() {
    const updatedAt = clock();
    rollover(updatedAt);
    const totals = { sinceStart: empty(), today: empty(), active: 0 };
    const result = { version: flowVersion, city, day, startedAt, updatedAt, feeds: {}, totals, attribution: [] };
    for (const [id, base] of rows) {
      const extra = credits.get(id);
      const row = current(extra?.until, updatedAt) ?
        { ...base, credit:extra.credit, freshUntil:Math.max(base.freshUntil ?? 0,extra.until) } : base;
      const stale = !current(row.freshUntil, updatedAt);
      const active = feeds[id].live !== false && !stale;
      if (active) {
        totals.active++;
        const credit = sources[row.credit];
        if (credit && !result.attribution.includes(credit)) result.attribution.push(credit);
      }
      add(totals.sinceStart, row.sinceStart);
      add(totals.today, row.today);
      result.feeds[id] = { ...row, active, stale, sinceStart: { ...row.sinceStart }, today: { ...row.today } };
    }
    return result;
  }
  return { record, snapshot, restore, creditUntil };
}

// Never let a counter error affect a feed or expose a request or exception.
export function received(flow, id, payload) {
  try { flow?.record(id, payload); }
  catch { console.warn('Data flow counter unavailable'); }
}

// The display never copies strings out of the JSON. Compare cumulative
// records only within one uninterrupted watcher session and civil day.
export function flowReading(config, data, previous, now = Date.now()) {
  if (data?.version !== flowVersion || data.city !== config.city ||
      !valid(data.startedAt) || !valid(data.updatedAt) || data.startedAt > data.updatedAt ||
      data.updatedAt > now + 5000 || data.day !== dayAt(config.timeZone, now) ||
      !valid(data.totals?.today?.records)) return null;
  const stale = now - data.updatedAt > 3 * heartbeatMs;
  const same = !stale && previous && !previous.stale &&
    previous.startedAt === data.startedAt && previous.day === data.day;
  const reading = { startedAt: data.startedAt, day: data.day, stale, records: data.totals.today.records,
    active: 0, credits: [], lanes: {} };
  let total = 0;
  for (const [id, spec] of Object.entries(config.feeds)) {
    const row = data.feeds?.[id];
    if (!valid(row?.sinceStart?.records) || !valid(row.today?.records)) return null;
    total += row.today.records;
    if (spec.live === false) continue;
    const records = row.sinceStart.records;
    const active = !stale && row.active === true && current(row.freshUntil, now);
    const delta = active && same ? Math.max(0, records - previous.lanes[id].records) : 0;
    reading.lanes[id] = { active, records, delta };
    if (active) {
      reading.active++;
      const choices = [spec, ...Object.values(spec.alternatives ?? {})];
      const credit = choices.find(c => c.credit === row.credit)?.credit;
      if (credit && !reading.credits.includes(credit)) reading.credits.push(credit);
    }
  }
  return total === reading.records ? reading : null;
}
