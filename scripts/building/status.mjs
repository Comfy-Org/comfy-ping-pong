/**
 * What "Building now" should say, from what Codex is doing (scripts/stream-building-status.mjs):
 * the place it's building at, and a line under it. Only the deciding is here: what's read of Codex
 * is given to it (codex.mjs reads), and what it decides is checked again before it's written
 * (safe.mjs, sidebar.mjs).
 *
 * City-aware for both San Francisco ('sf') and Norfolk ('norfolk').
 *
 * Nothing here reads a file or asks anything of anyone.
 */
import { compose, mentions, phrasesFor, piersFor, areasFor, normalizeCity, MOST } from './places.mjs';
import { agentLabel } from '../../src/stream/AgentLabel.js';
import { checked, vocabulary, isStatus, opinion, STATUS, NORFOLK_STATUS, cityLabels } from './safe.mjs';

const MIN = 60e3;
/** A turn that's said nothing for this long (ms) isn't building: it's waiting for somebody. */
export const QUIET = 20 * MIN;
/** How long ago (ms) something finished is "just shipped", "the latest build", "the most recent build"; after that there's nothing lately to name. */
export const AGO = { shipped: 25 * MIN, latest: 4 * 60 * MIN, recent: 26 * 60 * MIN };
/** What Codex said this long ago (ms) counts for half as much as what it's saying now. */
const HALF = 40 * MIN;
/** A turn that ended within this long (ms) of a commit is the turn that made it. */
const SAME = 15 * MIN;

/** A line about checking the work, not about the work: it names every place on the way round. */
const CHECKING = /\broute\s+checks?\b|\bchecks?\s+passed\b|\bpassed\b|\bcollisions?\b|\bverif(?:y|ied|ying)\b|\bpushed\b|\bproduction\s+build\b|\bwalk\s+from\b|\bonward\s+to\b/i;

const allowedCache = new Map();
function allowedFor(city = 'sf') {
  const c = normalizeCity(city);
  if (!allowedCache.has(c)) allowedCache.set(c, vocabulary(phrasesFor(c), piersFor(c)));
  return allowedCache.get(c);
}

/**
 * Is this a line that may be written under "Building now" or "Building next"? Both checks, and
 * every word of it one that places.mjs has for this city: { ok, by, why }.
 */
export function vet(label, { city = 'sf' } = {}) {
  const c = normalizeCity(city);
  const check = checked(label, { most: 64 });
  if (!check.ok) return check;
  const labels = cityLabels(c);
  if (label !== labels.safe && label !== labels.idle && !allowedFor(c)(label)) {
    return { ok: false, by: 'second', why: 'a word that is not one of the known ones' };
  }
  return { ok: true, by: '', why: '' };
}

/** The commits that are of somewhere that can be named: of the street by the files they touched, and naming a place in words that may be read. Newest first, as given. */
export const named = (commits, { city = 'sf' } = {}) =>
  (Array.isArray(commits) ? commits : []).filter((c) => c && c.street !== false && typeof c.text === 'string' && Number.isFinite(c.at) && mentions(c.text, { city }).length > 0);

/**
 * What Codex is doing, as lines to read for places, each weighed: [{ text, weight }].
 */
export function evidence({ session = null, commits = [], now = Date.now() }, { turn = false, city = 'sf' } = {}) {
  const age = (at) => 0.5 ** (Math.max(0, now - at) / HALF);
  const lines = [];
  const street = named(commits, { city });
  const said = turn || (street[0] && Math.abs((session?.ended || session?.at || 0) - street[0].at) < SAME) ? (session?.said ?? []) : [];
  for (const m of said) {
    if (typeof m?.text !== 'string') continue;
    const text = m.final ? m.text.split(/(?<=[.!?])\s+/).slice(0, 2).join(' ') : m.text;
    lines.push({ text, weight: (m.final ? 3.5 : 3) * (CHECKING.test(text) ? 0.3 : 1) * age(m.at) });
  }
  if (turn) return lines;
  street
    .filter((c) => now - c.at < AGO.recent)
    .slice(0, 4)
    .forEach((c, i) => lines.push({ text: c.text, weight: [4, 1.2, 0.5, 0.25][i] * age(c.at) }));
  return lines;
}

/**
 * What to say: { label, status, mode, why }.
 */
export function decide({ session = null, commits = [], terminal = '', now = Date.now(), city = 'sf' } = {}) {
  const c = normalizeCity(city);
  const labels = cityLabels(c);
  const areas = areasFor(c);
  const spoke = session?.at ?? 0;
  const live = (!!session?.active && now - spoke < QUIET && terminal !== 'waiting') || terminal === 'working';
  const finished = named(commits, { city: c })[0]?.at ?? 0;
  let mode = 'idle';
  let made = { label: '', places: [] };
  if (live) {
    mode = 'active';
    made = compose(evidence({ session, commits, now }, { turn: true, city: c }), { city: c });
    if (!made.label || made.places.every((p) => areas.has(p))) {
      const wider = compose([...evidence({ session, commits, now }, { turn: true, city: c }), ...evidence({ session: null, commits, now }, { city: c })], { city: c });
      if (wider.label) made = wider;
    }
  } else {
    const since = now - finished;
    mode = since < AGO.shipped ? 'shipped' : since < AGO.latest ? 'latest' : since < AGO.recent ? 'recent' : 'idle';
    if (mode !== 'idle') made = compose(evidence({ session, commits, now }, { city: c }), { city: c });
  }
  if (!made.label) {
    if (mode === 'active') return { label: labels.safe, status: labels.safeStatus, mode, why: 'building, with nowhere named yet that can be said' };
    return { label: labels.idle, status: STATUS.idle, mode: 'idle', why: 'nothing built lately that can be named' };
  }
  const v = vet(made.label, { city: c });
  if (!v.ok) return { label: labels.safe, status: labels.safeStatus, mode, why: `the line failed the ${v.by} check (${v.why}): the safe one instead` };
  const statuses = c === 'norfolk' ? NORFOLK_STATUS : STATUS;
  return { label: made.label, status: statuses[mode], mode, why: `${mode}: ${made.places.slice(0, 3).join(', ')}` };
}

/**
 * The last word, before anything's written: the label and the status as they'll be shown, both
 * checked again and (if `decide` is given: the local model) given a third opinion. Whatever fails
 * is replaced by what's always safe. Returns { label, status, safe, why }.
 */
export async function settle(want, ask = null, { city = 'sf' } = {}) {
  const c = normalizeCity(city);
  const labels = cityLabels(c);
  let { label, status } = want ?? {};
  let why = '';
  const v = vet(label, { city: c });
  if (!v.ok) why = `label refused by the ${v.by} check (${v.why})`;
  else if (label !== labels.safe && label !== labels.idle) {
    const o = await opinion(label, ask);
    if (!o.ok) why = `label refused: ${o.why}`;
  }
  if (why) {
    label = labels.safe;
    status = labels.safeStatus;
  }
  if (c === 'norfolk') status = agentLabel(status);
  if (!isStatus(status) || !checked(status, { most: 72 }).ok) {
    status = labels.safeStatus;
    why ||= 'the line under it was not one of the known ones';
  }
  return { label, status, safe: !!why, why };
}

export { MOST };
