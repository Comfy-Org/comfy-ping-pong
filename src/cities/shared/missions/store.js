/**
 * Where what's been found is kept between visits: this browser's localStorage, a city to a key.
 *
 *   { v: 1, found: { id: when (s since 1970) }, parts: { 'mission-id': [0, 2] },
 *     best: { 'race-id': seconds },           (only once a race has been run)
 *     clues: { 'egg-id': 1 } }                (only once an Easter egg's clue has been given)
 *
 * Ids and times, and nothing else: no name, nothing typed, nowhere it's sent. A browser that won't
 * keep anything (private windows, storage switched off) is one where finds last as long as the page.
 *
 * Nothing here needs anything of the game.
 */

/** What the key is called for a city. */
export const keyFor = (city) => `missions:${city}`;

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
  // Which Easter eggs have given their clue: there only if one has.
  const clues = {};
  if (kept.clues && typeof kept.clues === 'object' && !Array.isArray(kept.clues)) for (const [id, given] of Object.entries(kept.clues).slice(0, 2000)) if (given) clues[id] = 1;
  const out = { v: 1, found, parts };
  if (Object.keys(best).length) out.best = best;
  if (Object.keys(clues).length) out.clues = clues;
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
