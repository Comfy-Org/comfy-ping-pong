/**
 * What "Building now" should say, from what Codex is doing (scripts/stream-building-status.mjs):
 * the place it's building at, and a line under it. Only the deciding is here: what's read of Codex
 * is given to it (codex.mjs reads), and what it decides is checked again before it's written
 * (safe.mjs, sidebar.mjs).
 *
 *   building   a turn is under way: the place Codex has said it's working on in this turn; until
 *              it has named one, the place it last finished
 *   shipped    it finished something a little while ago: that place
 *   latest     … a few hours ago
 *   recent     … within the day
 *   idle       nothing since yesterday that can be named: "Refining SF waterfront details"
 *
 * A place is only ever one of places.mjs's, by the name written there. If the line that comes of
 * it fails either check (it can't, being made of those names: but if it did), what's written is
 * the line that's safe whatever happens: "Embarcadero waterfront details".
 *
 * Nothing here reads a file or asks anything of anyone.
 */
import { compose, mentions, PHRASES, PIERS, MOST } from './places.mjs';
import { checked, vocabulary, isStatus, opinion, STATUS, SAFE_LABEL, IDLE_LABEL } from './safe.mjs';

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

const allowed = vocabulary(PHRASES, PIERS);

/**
 * Is this a line that may be written under "Building now"? Both checks, and every word of it one
 * that places.mjs has: { ok, by, why }.
 */
export function vet(label) {
  const c = checked(label, { most: 64 });
  if (!c.ok) return c;
  if (label !== SAFE_LABEL && label !== IDLE_LABEL && !allowed(label)) return { ok: false, by: 'second', why: 'a word that is not one of the known ones' };
  return { ok: true, by: '', why: '' };
}

/** The commits that are of somewhere that can be named: of the street by the files they touched, and naming a place in words that may be read. Newest first, as given. */
export const named = (commits) => (Array.isArray(commits) ? commits : []).filter((c) => c && c.street !== false && typeof c.text === 'string' && Number.isFinite(c.at) && mentions(c.text).length > 0);

/**
 * What Codex is doing, as lines to read for places, each weighed: [{ text, weight }]. `turn`: only
 * what's of the turn under way. What it's saying now counts for most, then what it last finished
 * (its newest commit, and its summing-up of that turn), then what it finished before.
 */
export function evidence({ session = null, commits = [], now = Date.now() }, { turn = false } = {}) {
  const age = (at) => 0.5 ** (Math.max(0, now - at) / HALF);
  const lines = [];
  const street = named(commits);
  // (Between turns, what it said last is of what it last finished only if that's when it finished it: a turn that built nothing says nothing here.)
  const said = turn || (street[0] && Math.abs((session?.ended || session?.at || 0) - street[0].at) < SAME) ? (session?.said ?? []) : [];
  for (const m of said) {
    if (typeof m?.text !== 'string') continue;
    // (Its summing-up says what it built in its first sentence or two, and what it checked after.)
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
 * What to say: { label, status, mode, why }. `why` says how it was come by, in words that are safe
 * to log (never anything Codex wrote).
 *
 *   session    codex.mjs's session(), or null: { active, at, said: [{ text, at, final }] }
 *   commits    codex.mjs's commits(), newest first: [{ at, text, street }]
 *   terminal   'working', 'waiting' or ''
 */
export function decide({ session = null, commits = [], terminal = '', now = Date.now() } = {}) {
  const spoke = session?.at ?? 0;
  const live = (!!session?.active && now - spoke < QUIET && terminal !== 'waiting') || terminal === 'working';
  // (What it last finished is what it last committed that can be named: a turn that only answered a question shipped nothing,
  // and neither did a commit of upstairs, or one that tidied the scripts.)
  const finished = named(commits)[0]?.at ?? 0;
  let mode = 'idle';
  let made = { label: '', places: [] };
  if (live) {
    mode = 'active';
    // What it's said in this turn, if that names a place of its own; or with what it last finished, while it's still looking.
    made = compose(evidence({ session, commits, now }, { turn: true }));
    if (!made.label || made.places.every((p) => AREAS.has(p))) {
      const wider = compose([...evidence({ session, commits, now }, { turn: true }), ...evidence({ session: null, commits, now })]);
      if (wider.label) made = wider;
    }
  } else {
    const since = now - finished;
    mode = since < AGO.shipped ? 'shipped' : since < AGO.latest ? 'latest' : since < AGO.recent ? 'recent' : 'idle';
    if (mode !== 'idle') made = compose(evidence({ session, commits, now }));
  }
  if (!made.label) {
    // Nothing that can be named. While it's building, the neighbourhood; otherwise nothing's building.
    if (mode === 'active') return { label: SAFE_LABEL, status: STATUS.safe, mode, why: 'building, with nowhere named yet that can be said' };
    return { label: IDLE_LABEL, status: STATUS.idle, mode: 'idle', why: 'nothing built lately that can be named' };
  }
  const v = vet(made.label);
  if (!v.ok) return { label: SAFE_LABEL, status: STATUS.safe, mode, why: `the line failed the ${v.by} check (${v.why}): the safe one instead` };
  return { label: made.label, status: STATUS[mode], mode, why: `${mode}: ${made.places.slice(0, 3).join(', ')}` };
}
const AREAS = new Set(['Embarcadero', 'Spear St', 'Howard St', 'Steuart St', 'Broadway']);

/**
 * The last word, before anything's written: the label and the status as they'll be shown, both
 * checked again and (if `decide` is given: the local model) given a third opinion. Whatever fails
 * is replaced by what's always safe. Returns { label, status, safe, why }.
 */
export async function settle(want, ask = null) {
  let { label, status } = want ?? {};
  let why = '';
  const v = vet(label);
  if (!v.ok) why = `label refused by the ${v.by} check (${v.why})`;
  else if (label !== SAFE_LABEL && label !== IDLE_LABEL) {
    const o = await opinion(label, ask);
    if (!o.ok) why = `label refused: ${o.why}`;
  }
  if (why) {
    label = SAFE_LABEL;
    status = STATUS.safe;
  }
  if (!isStatus(status) || !checked(status, { most: 72 }).ok) {
    status = STATUS.safe;
    why ||= 'the line under it was not one of the known ones';
  }
  return { label, status, safe: !!why, why };
}

export { MOST };
