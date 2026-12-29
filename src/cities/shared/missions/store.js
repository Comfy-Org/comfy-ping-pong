/**
 * Where what's been found is kept between visits: this browser's localStorage, a city to a key.
 *
 *   { v: 1, found: { id: when (s since 1970) }, parts: { 'mission-id': [0, 2] },
 *     best: { 'race-id': seconds },           (only once a race has been run)
 *     splits: { 'race-id': [0, seconds, …] }, (with it: the clock at each step of that best run)
 *     clues: { 'egg-id': 1 },                 (only once an Easter egg's clue has been given)
 *     follow: 'mission-id',                   (only while one's been asked for by name)
 *     going: 'mission-id',                    (only while there's one that last got somewhere)
 *     sequel: 'mission-id' }                  (only while one follows on from the last thing found)
 *
 * The last three are whose the tracker's line is, so that a visit begins where the last one left
 * off (Engine.current).
 *
 * Ids and times, and nothing else: no name, nothing typed, nowhere it's sent. A browser that won't
 * keep anything (private windows, storage switched off) is one where finds last as long as the page.
 *
 * Nothing here needs anything of the game.
 */

/** What the key is called for a city. */
export const keyFor = (city) => `missions:${city}`;

/** An entry's id, as one's kept by itself: what a pack would call something (schema.js), or it's nothing. */
const ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;
const named = (v) => (typeof v === 'string' && v.length <= 80 && ID.test(v) ? v : null);
/** Whose the line is: each there only if there is one. */
const LINE = ['follow', 'going', 'sequel'];

/** Only what's the right shape is taken back: anything else in there is as good as nothing. */
function sound(kept) {
  if (!kept || typeof kept !== 'object' || kept.v !== 1) return null;
  const found = {};
  if (kept.found && typeof kept.found === 'object')
    for (const [id, when] of Object.entries(kept.found).slice(0, 2000)) if (typeof when === 'number' && Number.isFinite(when)) found[id] = when;
  const parts = kept.parts && typeof kept.parts === 'object' && !Array.isArray(kept.parts) ? { ...kept.parts } : {};
  // The best time for each race that's been run (s): there only if there is one.
  const best = {};
  if (kept.best && typeof kept.best === 'object' && !Array.isArray(kept.best))
    for (const [id, took] of Object.entries(kept.best).slice(0, 2000)) if (typeof took === 'number' && Number.isFinite(took) && took > 0) best[id] = took;
  // What the clock said at each step of each race's best run (s): a short list of times that never go back, from nought.
  const splits = {};
  if (kept.splits && typeof kept.splits === 'object' && !Array.isArray(kept.splits))
    for (const [id, at] of Object.entries(kept.splits).slice(0, 2000))
      if (id in best && Array.isArray(at) && at.length >= 2 && at.length <= 16 && at[0] === 0 && at.every((t, i) => typeof t === 'number' && Number.isFinite(t) && t >= (at[i - 1] ?? 0))) splits[id] = [...at];
  // Which Easter eggs have given their clue: there only if one has.
  const clues = {};
  if (kept.clues && typeof kept.clues === 'object' && !Array.isArray(kept.clues)) for (const [id, given] of Object.entries(kept.clues).slice(0, 2000)) if (given) clues[id] = 1;
  const out = { v: 1, found, parts };
  if (Object.keys(best).length) out.best = best;
  if (Object.keys(splits).length) out.splits = splits;
  if (Object.keys(clues).length) out.clues = clues;
  for (const k of LINE) if (named(kept[k])) out[k] = kept[k];
  return out;
}

/** Kept for as long as the page is: for a browser with no storage, and for the checks. */
export function memoryStore(start = null) {
  let kept = sound(start);
  return {
    load: () => kept,
    save: (state) => void (kept = sound(JSON.parse(JSON.stringify(state)))),
  };
}

/** Kept in localStorage (or `storage`, if that's something else with getItem and setItem); in memory where that can't be had. */
export function localStore(city, storage = undefined) {
  const key = keyFor(city);
  const fallback = memoryStore();
  const box = () => {
    try {
      return storage ?? globalThis.localStorage ?? null;
    } catch {
      return null; // (asking for it can itself be refused)
    }
  };
  return {
    key,
    load() {
      try {
        return sound(JSON.parse(box()?.getItem(key) || 'null')) ?? fallback.load();
      } catch {
        return fallback.load();
      }
    },
    save(state) {
      fallback.save(state);
      try {
        box()?.setItem(key, JSON.stringify(state));
      } catch {
        // (Full, or not allowed: it's kept for the page, above.)
      }
    },
  };
}
