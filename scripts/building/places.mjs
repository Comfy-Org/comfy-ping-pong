/**
 * What "Building now" can say (scripts/stream-building-status.mjs): the public places along the
 * walk, the things there are to build at them, and how a line is made of the two.
 *
 * City-aware for both San Francisco ('sf') and Norfolk ('norfolk').
 *
 * Nothing Codex writes is ever copied to the stream. What it writes is only read for which of
 * these places it names, and which of these things; the line is then put together from the names
 * as they're written HERE: "Pier 9 Embarcadero entrance", "Pier 7 boardwalk & Pier 9 freight
 * shed", "Ferry Building west facade", "Scope Arena dome", "Chrysler Hall colonnade". So whatever
 * else is in what Codex wrote (an address, a room upstairs, somebody's name) has no way onto the
 * screen: there's no word for it in this file. And a line of Codex's that has any of that in it
 * isn't read at all (safe.mjs, twice over).
 *
 * Every place here is somewhere anyone can stand: a pier, a plaza, a landmark, a street by its
 * name. No building is here by its number, and the building the walk begins in isn't here at all.
 *
 * Nothing here needs a browser, the network, or anything of Codex's.
 */
import { first, blocked } from './safe.mjs';

export const normalizeCity = (city) => (String(city ?? 'sf').trim().toLowerCase() === 'norfolk' ? 'norfolk' : 'sf');

/** The piers along the SF walk, Ferry Building to Pier 39 (and Pier 14, just south of it). A pier that isn't one of these isn't named. */
export const PIERS = [1, 3, 5, 7, 9, 14, 15, 17, 19, 23, 27, 29, 31, 33, 35, 39];

/**
 * San Francisco places, most particular first. `area`: it's a street or a stretch of the waterfront,
 * which most lines mention in passing ("from across the Embarcadero"): it's what's being built only
 * when nothing more particular is.
 */
export const SF_LANDMARKS = [
  { name: 'Ferry Building', test: /\bferry\s+(?:building|plaza|terminal|hall|arcade|clock|tower|portico)\b|\bferry\s+(?:west|south|north|east)\b/i },
  { name: 'Harry Bridges Plaza', test: /\bharry\s+bridges\b/i },
  { name: 'Embarcadero Plaza', test: /\bembarcadero\s+plaza\b|\bvaillancourt\b/i },
  { name: 'Bocce courts', test: /\bbocce\b/i },
  { name: 'Rincon Park', test: /\brincon\s+park\b|\bcupid[’']?s\s+span\b/i },
  { name: 'Bay Bridge', test: /\bbay\s+bridge\b/i },
  { name: 'Exploratorium', test: /\bexploratorium\b/i },
  { name: 'Fog Bridge', test: /\bfog\s+bridge\b/i },
  { name: 'Cruise Terminal', test: /\bcruise\s+(?:terminal|ship)\b/i },
  { name: 'Alcatraz Landing', test: /\balcatraz\b/i },
  { name: 'Aquarium of the Bay', test: /\baquarium\b/i },
  { name: 'Embarcadero', test: /\bembarcadero\b(?!\s+plaza)|\bherb\s+caen\b|\bpromenade\b/i, area: true },
  { name: 'Spear St', test: /\bspear\b/i, area: true },
  { name: 'Howard St', test: /\bhoward\b/i, area: true },
  { name: 'Steuart St', test: /\bsteuart\b/i, area: true },
  { name: 'Broadway', test: /\bbroadway\b/i, area: true },
];

/**
 * Downtown Norfolk places, most particular first.
 */
export const NORFOLK_LANDMARKS = [
  { name: 'Scope Arena', test: /\b(?:norfolk\s+)?scope\s+arena\b|\bscope(?:'s|’s)?\s+(?:dome|flying|supports?|gates?|facade|shell|buttress|podium)\b|\bscope\b(?!\s+plaza)|\barena\b|\bdome\b/i },
  { name: 'Chrysler Hall', test: /\bchrysler\s+hall\b|\bchrysler\b/i },
  { name: 'Scope Plaza', test: /\bscope\s+plaza\b|\bfountain\s+plaza\b|\bplaza\b/i },
  { name: 'MacArthur Green', test: /\bmacarthur(?:\s+center)?\s+green\b|\bmacarthur\b/i },
  { name: 'Waterside District', test: /\bwaterside(?:\s+district)?\b/i },
  { name: 'Monticello Avenue', test: /\bmonticello(?:\s+ave(?:nue)?)?\b/i, area: true },
  { name: 'Brambleton Avenue', test: /\bbrambleton(?:\s+ave(?:nue)?)?\b/i, area: true },
  { name: 'Saint Pauls Boulevard', test: /\b(?:saint|st\.?)\s+pauls?(?:\s+(?:blvd|boulevard))?\b/i, area: true },
  { name: 'Charlotte Street', test: /\bcharlotte(?:\s+st(?:reet)?)?\b/i, area: true },
  { name: 'Granby Street', test: /\bgranby(?:\s+st(?:reet)?)?\b/i, area: true },
  { name: 'Boush Street', test: /\bboush(?:\s+st(?:reet)?)?\b/i, area: true },
  { name: 'Downtown Norfolk', test: /\bdowntown(?:\s+norfolk)?\b|\bnorfolk\b/i, area: true },
];

/** Backward-compatible default export (San Francisco). */
export const LANDMARKS = SF_LANDMARKS;

export const landmarksFor = (city = 'sf') => (normalizeCity(city) === 'norfolk' ? NORFOLK_LANDMARKS : SF_LANDMARKS);
export const piersFor = (city = 'sf') => (normalizeCity(city) === 'norfolk' ? [] : PIERS);
export const areasFor = (city = 'sf') => new Set(landmarksFor(city).filter((l) => l.area).map((l) => l.name));
export const bothFor = (city = 'sf') => (normalizeCity(city) === 'norfolk' ? 'downtown' : 'waterfront');

/** "Pier 7", "Piers 19 and 23", "Pier 7 & Pier 9": the piers a line names, in the order it names them. */
const PIER_RUN = /\bpiers?\s+(\d{1,2})(?![\d½])((?:\s*(?:,|and|&)\s*(?:piers?\s+)?\d{1,2}(?![\d½]))*)/gi;
function piersIn(text) {
  const out = [];
  for (const m of text.matchAll(PIER_RUN)) {
    for (const n of [m[1], ...(m[2].match(/\d{1,2}/g) ?? [])]) out.push({ name: `Pier ${+n}`, index: m.index, pier: +n });
  }
  return out.filter((p) => PIERS.includes(p.pier));
}

/**
 * The things there are to build at a place, as they're said on the stream, most telling first.
 * `street`: it's of the street itself, so it can be said of a street ("Embarcadero street lamps").
 */
export const FEATURES = [
  { name: 'west facade', test: /\bwest(?:ern)?[\s-]+(?:fa[cç]ade|elevation|front|stonework|wing|approach)\b/i },
  { name: 'clock tower', test: /\bclock\b/i },
  // (No \b after an "é": it isn't a letter to a regular expression.)
  { name: 'café', test: /\bcaf(?:es?\b|és?(?![a-zÀ-ÿ]))/i },
  { name: 'entrance', test: /\bentrances?\b|\barchway\b|\bgateway\b|\bportal\b/i },
  { name: 'stonework', test: /\bstonework\b|\bmasonry\b|\bcornice\b|\bkeystone\b|\bmo(?:u)?ldings?\b|\bpediment\b/i },
  { name: 'arcade', test: /\barcade\b|\barches\b/i },
  { name: 'boardwalk', test: /\bboardwalk\b|\bdeck\b|\bplanks?\b|\btimbers?\b(?!\s+bench)/i },
  { name: 'freight doors', test: /\bfreight\s+doors?\b|\bloading\s+(?:doors?|apron|bays?)\b/i },
  { name: 'freight shed', test: /\bfreight\b|\bsheds?\b|\bbulkheads?\b|\bfenders?\b/i },
  { name: 'street lamps', test: /\blamps?\b|\blanterns?\b|\bstreet\s?lights?\b/i, street: true },
  { name: 'railings', test: /\brail(?:ing)?s?\b|\bhandrails?\b/i, street: true },
  { name: 'benches', test: /\bbench(?:es)?\b/i, street: true },
  { name: 'palms', test: /\bpalms?\b/i, street: true },
  { name: 'streetcar stop', test: /\bstreetcars?\b|\btram\b|\bf[\s-]line\b/i, street: true },
  { name: 'windows', test: /\bglazing\b|\bwindows?\b|\bsash(?:es)?\b/i },
  { name: 'signage', test: /\bsigns?\b|\bsignage\b|\blettering\b/i, street: true },
  { name: 'paving', test: /\bpaving\b|\bpavers?\b|\bpavement\b|\bmortar\b|\baggregate\b/i, street: true },
  { name: 'sidewalk', test: /\bsidewalks?\b|\bcurbs?\b|\bkerbs?\b|\bcrosswalks?\b/i, street: true },
  { name: 'street trees', test: /\btree\s+wells?\b|\btrees?\b|\bbark\b/i, street: true },
  { name: 'terrace', test: /\bterrace\b/i },
  { name: 'facade', test: /\bfa[cç]ades?\b|\belevations?\b|\bfrontages?\b/i, street: true },
  { name: 'promenade', test: /\bpromenade\b|\bherb\s+caen\b/i, street: true },
  // Additional architectural & streetscape features (used by both SF and Norfolk, and perpetual queue).
  { name: 'dome', test: /\bdome\b|\bshell\b/i },
  { name: 'fountain', test: /\bfountains?\b|\bwater\s+feature\b/i },
  { name: 'buttresses', test: /\bbuttress(?:es)?\b|\bflying\s+supports?\b/i },
  { name: 'colonnade', test: /\bcolonnades?\b|\bpillars?\b|\bcolumns?\b/i },
  { name: 'roofline', test: /\brooflines?\b|\bparapets?\b|\beaves?\b|\bgables?\b/i, street: true },
  { name: 'silhouette', test: /\bsilhouettes?\b|\bmassing\b|\bprofile\b/i, street: true },
  { name: 'awnings', test: /\bawnings?\b|\boverhangs?\b/i, street: true },
  { name: 'planters', test: /\bplanters?\b|\bplanting\b|\bflowerbeds?\b/i, street: true },
  { name: 'crosswalk', test: /\bcrosswalks?\b|\bintersections?\b/i, street: true },
  { name: 'gates', test: /\bgates?\b|\bbollards?\b/i, street: true },
  { name: 'steps', test: /\bsteps?\b|\bramps?\b|\bpodium\b/i, street: true },
  { name: 'plaza', test: /\bplazas?\b|\bcourtyards?\b/i },
  { name: 'lighting', test: /\blighting\b|\bfixtures?\b/i, street: true },
  { name: 'skyline', test: /\bskylines?\b/i, street: true },
  { name: 'approach', test: /\bapproach(?:es)?\b/i, street: true },
];
/** What's said of a street when nothing more particular is. */
const STREETSCAPE = 'streetscape';
/** And of two places at once, when what was built at each doesn't fit in a line. */
const BOTH = 'waterfront';

/** Every name and thing a line can be made of for a city: what safe.mjs's vocabulary is built from. */
export const phrasesFor = (city = 'sf') => {
  const c = normalizeCity(city);
  return [
    ...landmarksFor(c).map((l) => l.name),
    ...FEATURES.map((f) => f.name),
    STREETSCAPE,
    bothFor(c),
    ...(c === 'sf' ? ['Pier', BOTH] : ['downtown', 'Norfolk']),
    'details',
  ];
};

/** Backward-compatible SF phrases export. */
export const PHRASES = phrasesFor('sf');

/** A "Building now" line is two short lines of the panel at most. */
export const MOST = 44;

/**
 * May a line of Codex's be read at all? Not if it has an address in it, or anything of upstairs,
 * or anything on the strict list (safe.mjs: both checks). What's left is read for places only.
 */
export function readable(text) {
  return typeof text === 'string' && !!text.trim() && first(text).ok && !blocked(text);
}

/**
 * The places a line names, each with the thing it says of it (the nearest one named after the
 * place and before the next, in the same part of the sentence): [{ name, area, pier, feature }],
 * in the order they're named. [] if the line may not be read.
 */
export function mentions(text, { city = 'sf' } = {}) {
  if (!readable(text)) return [];
  const c = normalizeCity(city);
  const found = c === 'sf' ? [...piersIn(text)] : [];
  for (const l of landmarksFor(c)) {
    const m = l.test.exec(text);
    if (m) found.push({ name: l.name, index: m.index, area: !!l.area });
  }
  found.sort((a, b) => a.index - b.index);
  // (Named twice is named once.)
  const seen = new Set();
  const places = found.filter((p) => !seen.has(p.name) && seen.add(p.name));
  // What's said of a place is said after it and before the next place (a street named on the way, "Pier 9 Embarcadero entrance",
  // doesn't end it); of the first place in a line, before it if not after ("the deck of Pier 7").
  const out = [];
  for (let i = 0; i < places.length; i++) {
    const p = places[i];
    const next = places.slice(i + 1).find((q) => p.area || !q.area);
    const after = text.slice(p.index, next?.index ?? text.length);
    const before = i === 0 ? text.slice(0, p.index) : '';
    out.push({ name: p.name, area: !!p.area, pier: p.pier ?? 0, feature: featureIn(after, !!p.area, p.name) || featureIn(before, !!p.area, p.name) });
  }
  return out;
}

function featureIn(text, street, placeName = '') {
  let best = null;
  const placeWords = new Set(placeName.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean));
  for (const f of FEATURES) {
    if (street && !f.street) continue;
    if (placeWords.has(f.name.toLowerCase())) continue;
    const m = f.test.exec(text);
    // (The first one said; of two said together, the more telling: FEATURES is in that order.)
    if (m && (!best || m.index < best.index - 12)) best = { name: f.name, index: m.index };
  }
  return best?.name ?? '';
}

/**
 * What's being built, from what's been read: `lines` is [{ text, weight }], what Codex has lately
 * said or committed, each worth more the newer and surer it is (status.mjs weighs them). Returns
 * { label, places } ('' if no line names anywhere that can be said).
 */
export function compose(lines, { city = 'sf' } = {}) {
  const c = normalizeCity(city);
  const both = bothFor(c);
  const score = new Map();
  for (const line of Array.isArray(lines) ? lines : []) {
    const weight = Number.isFinite(line?.weight) ? line.weight : 1;
    if (!(weight > 0)) continue;
    const found = mentions(line?.text, { city: c });
    found.forEach((m, i) => {
      const s = score.get(m.name) ?? score.set(m.name, { name: m.name, area: m.area, pier: m.pier, score: 0, features: new Map(), with: new Map() }).get(m.name);
      // (The place a line names first is what the line is about; the rest are where it's seen from.)
      const w = weight * (i === 0 ? 1 : m.area ? 0.6 : 0.8);
      s.score += w;
      if (m.feature) s.features.set(m.feature, (s.features.get(m.feature) ?? 0) + w);
      for (const other of found) if (other !== m) s.with.set(other.name, (s.with.get(other.name) ?? 0) + weight);
    });
  }
  const all = [...score.values()].sort((a, b) => b.score - a.score);
  if (!all.length) return { label: '', places: [] };
  const top = (s) => [...s.features].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '';
  const spots = all.filter((s) => !s.area);
  const areas = all.filter((s) => s.area);
  const places = all.map((s) => s.name);
  const fits = (label) => label.length <= MOST;
  let label = '';
  if (spots.length) {
    const [a, b] = spots;
    const fa = top(a);
    // Two places built together (the second counts for nearly as much, and they were named in the same line).
    if (b && b.score >= 0.7 * a.score && a.with.has(b.name)) {
      const [x, y] = a.pier && b.pier && a.pier > b.pier ? [b, a] : [a, b];
      const [fx, fy] = [top(x), top(y)];
      const each = fx && fy && fx !== fy ? `${x.name} ${fx} & ${y.name} ${fy}` : '';
      const same = fx && (fx === fy || !fy) ? `${x.name} & ${y.name} ${fx}` : !fx && fy ? `${x.name} & ${y.name} ${fy}` : '';
      label = [each, same, `${x.name} & ${y.name} ${both}`].find((l) => l && fits(l)) ?? '';
    }
    if (!label) {
      // A pier's front is on the Embarcadero: said so when that's where it was built from.
      const street = a.pier && a.with.has('Embarcadero') && ['entrance', 'facade', 'signage', 'windows', 'stonework', 'street lamps'].includes(fa) ? ' Embarcadero' : '';
      label = [fa && `${a.name}${street} ${fa}`, fa && `${a.name} ${fa}`, `${a.name} details`].find((l) => l && fits(l)) ?? '';
    }
  } else {
    const a = areas[0];
    const fa = top(a) || STREETSCAPE;
    label = fits(`${a.name} ${fa}`) ? `${a.name} ${fa}` : `${a.name} ${STREETSCAPE}`;
  }
  // A street that's what's being built, with a place it's near: "Embarcadero street lamps near Pier 5".
  // If "near <spot>" won't fit (or the spot is a tiny leftover from older commits), fall back to the street itself.
  if (spots.length && areas.length && areas[0].score > 1.5 * spots[0].score) {
    const a = areas[0];
    const fa = top(a) || STREETSCAPE;
    const near = a.name + " " + fa + " near " + spots[0].name;
    if (fits(near) && areas[0].score <= 10 * spots[0].score) label = near;
    else label = fits(a.name + " " + fa) ? (a.name + " " + fa) : (a.name + " " + STREETSCAPE);
  }
  return { label, places };
}
