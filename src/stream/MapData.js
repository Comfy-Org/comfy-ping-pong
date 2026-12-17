/**
 * The shapes on the map in the corner (stream/Minimap.js) that aren't the game's own ground: the bay,
 * the buildings' footprints, the streets round the block and the green in it. All of it is from the
 * two files the street itself is laid out from (world/Lobby.js, world/BayView.js):
 * public/assets/view/street.json and bayview.json, © OpenStreetMap contributors (ODbL), which is why
 * the map carries their credit. Positions in them are metres east and north of the building's
 * middle; here they're the street's own [x, z], turned the way Lobby.js turns them.
 *
 * Only shapes are taken. The files have names in them as well (the buildings', and some of those are
 * addresses): none is read here, so none can be drawn.
 */

const BEARING = (44 * Math.PI) / 180;
const SIN = Math.sin(BEARING);
const COS = Math.cos(BEARING);

/** Metres east/north of the data's origin → the street's [x, z] (world/Lobby.js: toGame). */
export const toStreet = (e, n) => {
  const de = e + 3.8;
  const dn = n - 14.2;
  return [2 + de * COS - dn * SIN, -13.6 - (de * SIN + dn * COS)];
};

/** What the walk goes through, with room to spare (the street's frame, m): nothing outside it is kept. */
export const CORRIDOR = { minX: -3200, maxX: 600, minZ: -1200, maxZ: 500 };

/** The streets that are drawn, by OpenStreetMap's word for them: how wide (m), at the least. */
const WIDTHS = { primary: 11, secondary: 13, tertiary: 12, residential: 9, unclassified: 9, busway: 7, service: 4.5 };
const GREEN = (a) => a.leisure === 'park' || a.leisure === 'garden' || a.landuse === 'grass';

/** A run of [e, n] points as a shape in the street's frame: `{ pts: [x, z, x, z, …], box: [minX, minZ, maxX, maxZ] }`. */
function shape(list, more) {
  const pts = new Float32Array(list.length * 2);
  let minX = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxZ = -Infinity;
  for (let i = 0; i < list.length; i++) {
    const [x, z] = toStreet(list[i][0], list[i][1]);
    pts[2 * i] = x;
    pts[2 * i + 1] = z;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (z < minZ) minZ = z;
    if (z > maxZ) maxZ = z;
  }
  return { pts, box: [minX, minZ, maxX, maxZ], ...more };
}
const within = (s, c = CORRIDOR) => s.box[2] >= c.minX && s.box[0] <= c.maxX && s.box[3] >= c.minZ && s.box[1] <= c.maxZ;
const plain = (p) => Array.isArray(p) && p.length >= 2 && p.every((q) => Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]));

/**
 * The land, from the shore's ways (bayview.json: `coast`). They come in pieces: joined end to end, a
 * piece that comes back to where it began is an island, and the long one that passes the building is
 * the city's own shore, round the peninsula from the bay side to the ocean side. Its two ends are far
 * to the south, one on each side: joined straight across, what's inside is the city. Everything else is
 * water.
 */
export function land(coast) {
  const ways = (coast ?? []).filter(plain);
  const key = (p) => `${Math.round(p[0] * 10)},${Math.round(p[1] * 10)}`;
  const from = new Map();
  const ends = new Set();
  ways.forEach((w, i) => {
    from.set(key(w[0]), i);
    ends.add(key(w[w.length - 1]));
  });
  const used = new Set();
  const runs = [];
  const follow = (i) => {
    const pts = [...ways[i]];
    used.add(i);
    for (let j = from.get(key(pts[pts.length - 1])); j !== undefined && !used.has(j); j = from.get(key(pts[pts.length - 1]))) {
      used.add(j);
      pts.push(...ways[j].slice(1));
    }
    runs.push(pts);
  };
  // (A run begins at a way no other leads into; what's left after those are rings made of several ways.)
  ways.forEach((w, i) => {
    if (!used.has(i) && !ends.has(key(w[0]))) follow(i);
  });
  ways.forEach((w, i) => {
    if (!used.has(i)) follow(i);
  });
  const out = [];
  let shore = null;
  let nearest = Infinity;
  for (const pts of runs) {
    if (pts.length < 3) continue;
    if (key(pts[0]) === key(pts[pts.length - 1])) {
      const s = shape(pts);
      if (within(s)) out.push(s);
      continue;
    }
    let d = Infinity;
    for (const p of pts) d = Math.min(d, Math.hypot(p[0], p[1]));
    if (d < nearest) {
      nearest = d;
      shore = pts;
    }
  }
  if (shore && nearest < 2000) out.unshift(shape(shore));
  return out;
}

/** The buildings' footprints near the walk, from both files (the block's own in more detail, the rest of the city's shore). */
export function blocks(street, bay) {
  const out = [];
  const add = (p) => {
    if (!plain(p) || p.length < 3) return;
    const s = shape(p);
    if (within(s)) out.push(s);
  };
  add(street?.own?.p);
  for (const b of street?.buildings ?? []) add(b?.p);
  for (const b of bay?.buildings ?? []) add(b?.p);
  return out;
}

/** The green round the block: parks, gardens, grass. */
export function parks(street) {
  return (street?.areas ?? []).filter((a) => a && GREEN(a) && plain(a.p) && a.p.length >= 3).map((a) => shape(a.p)).filter((s) => within(s));
}

/** The streets round the block that cars are on, as lines with a width (m). */
export function streets(street) {
  const out = [];
  for (const w of street?.streets ?? []) {
    const least = WIDTHS[w?.kind];
    if (!least || !plain(w.p)) continue;
    const lanes = Number(w.lanes);
    const s = shape(w.p, { width: Math.max(least, lanes > 0 ? lanes * 3.2 + 1 : 0) });
    if (within(s)) out.push(s);
  }
  return out;
}

/** Is [x, z] inside a shape? */
export function inside(s, x, z) {
  const p = s.pts;
  let on = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const zi = p[i + 1];
    const zj = p[j + 1];
    if (zi > z !== zj > z && x < ((p[j] - p[i]) * (z - zi)) / (zj - zi) + p[i]) on = !on;
  }
  return on;
}

/** Everything the map draws under the game's ground, from the two files as they were read (either may be null: then there's less on the map). */
export function chart(street, bay) {
  return { land: land(bay?.coast), blocks: blocks(street, bay), parks: parks(street), streets: streets(street), credit: street || bay ? '© OpenStreetMap' : '' };
}

const read = (url) =>
  fetch(url)
    .then((res) => (res.ok ? res.json() : null))
    .catch(() => null);

/** The same, from the game's own files (already fetched for the street itself, so this is the browser's copy of them). */
export async function loadChart() {
  const [street, bay] = await Promise.all([read('/assets/view/street.json'), read('/assets/view/bayview.json')]);
  const ok = (d) => (d && typeof d === 'object' && !Array.isArray(d) ? d : null);
  return chart(ok(street), ok(bay));
}
