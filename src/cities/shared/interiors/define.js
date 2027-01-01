/**
 * What a city says about one of its public interiors, checked and filled in.
 *
 * Nothing here needs three.js or a browser: a city's list can be read by a check, a map or the
 * start screen without fetching any of the scene.
 *
 *   defineInterior({
 *     id: 'hall-lobby', name: 'Concert Hall', kind: 'lobby',
 *     portals: [{
 *       id: 'plaza',
 *       at: { x: doorX, z: doorZ, yaw: Math.PI / 2 },     // where you stand outside, and the way you face going in
 *       inside: { x: roomX, z: roomZ },                   // where you stand once you're in (the same way round, unless it says)
 *       // and, if wanted: arrive: { x, z, yaw } (where you're stood going in, if not at the door), r (how near, 1.6),
 *       // label, leave (what F says, out and in), marker: false, mark: { x, z, y }
 *     }],
 *     // and, if wanted: zone: { id, name }, loadWithin, unloadBeyond, linger,
 *     // bounds (a box to measure how far off it is from, in place of its doors)
 *     load: () => import('./HallLobby.js'),             // its own chunk: nothing of it is fetched until you're near
 *     build: (module, context) => module.buildHallLobby(context),
 *   })
 *
 * Distances are metres on the ground, in the city's own frame.
 */

/**
 * The rooms a city may open: the ones anybody can walk into off the street. The scene is on a
 * public stream all day, so an interior has to say which of these it is, and nothing else is taken:
 * no office, no back of house, no room behind a staff door.
 */
export const PUBLIC_KINDS = Object.freeze(['lobby', 'concourse', 'atrium', 'foyer', 'arcade', 'hall']);

/** How near a portal you are before its interior is fetched and built, and how far before it's let go again (m). */
export const LOAD_WITHIN = 14;
export const UNLOAD_BEYOND = 45;
/** How long you've to be that far off before it goes (s): a walk along the edge of the distance doesn't build it twice. */
export const LINGER = 4;
/** The room CityChunks leaves round `loadWithin` before it will try a failed fetch again. */
export const HYSTERESIS = 2;

const finite = (...n) => n.every(Number.isFinite);

function place(p, what, yaw = 0) {
  if (!p || !finite(p.x, p.z)) throw new Error(`${what} needs a place: { x, z }`);
  return Object.freeze({ x: p.x, z: p.z, yaw: finite(p.yaw) ? p.yaw : yaw, ...(finite(p.pitch) ? { pitch: p.pitch } : {}) });
}

/** A box on the ground round every place these portals name. */
export function boundsOf(portals) {
  const b = { minX: Infinity, maxX: -Infinity, minZ: Infinity, maxZ: -Infinity };
  for (const p of portals)
    for (const at of [p.at, p.inside, p.arrive ?? p.inside]) {
      b.minX = Math.min(b.minX, at.x);
      b.maxX = Math.max(b.maxX, at.x);
      b.minZ = Math.min(b.minZ, at.z);
      b.maxZ = Math.max(b.maxZ, at.z);
    }
  return b;
}

/** How far a point on the ground is from a box (0 inside it). As CityChunks measures. */
export function distanceTo(b, { x, z }) {
  const dx = Math.max(b.minX - x, 0, x - b.maxX);
  const dz = Math.max(b.minZ - z, 0, z - b.maxZ);
  return Math.hypot(dx, dz);
}

/**
 * How far off an interior is: from the nearest of its doors, 0 at one. (Not from a box round all of
 * them: a concourse with a door on each side of its building is no nearer for your standing between
 * two of them, round the back.)
 */
export function away(def, position) {
  let d = Infinity;
  for (const door of def.doors) d = Math.min(d, distanceTo(door, position));
  return d;
}

/** Is a point inside any of these rectangles, give or take `margin`? */
export function within(rects, { x, z }, margin = 0) {
  return rects.some((r) => x >= r.minX - margin && x <= r.maxX + margin && z >= r.minZ - margin && z <= r.maxZ + margin);
}

/**
 * One interior, as the manager (Interiors.js) takes it. Throws on anything it couldn't run with, so
 * a mistake in a city's list is found when the list is read and not when somebody's at the door.
 */
export function defineInterior(spec) {
  if (spec?.defined === defineInterior) return spec;
  const { id, kind, load, build } = spec ?? {};
  if (!id || typeof id !== 'string') throw new Error('An interior needs an id');
  const name = spec.name ?? id;
  if (!PUBLIC_KINDS.includes(kind)) throw new Error(`Interior ${id}: "${kind}" isn't a public room (${PUBLIC_KINDS.join(', ')})`);
  if (typeof load !== 'function' || typeof build !== 'function') throw new Error(`Interior ${id} needs load() and build()`);
  if (!Array.isArray(spec.portals) || !spec.portals.length) throw new Error(`Interior ${id} needs a portal`);

  const seen = new Set();
  const portals = spec.portals.map((p, i) => {
    const pid = p.id ?? `door-${i + 1}`;
    if (seen.has(pid)) throw new Error(`Interior ${id}: two portals called ${pid}`);
    seen.add(pid);
    const at = place(p.at, `Interior ${id}, portal ${pid}: at`);
    const inside = place(p.inside, `Interior ${id}, portal ${pid}: inside`, at.yaw);
    const r = p.r ?? 1.6;
    if (!(r > 0)) throw new Error(`Interior ${id}, portal ${pid}: r`);
    return Object.freeze({
      id: pid,
      /** Outside the door: where F takes you in from, and where you're stood coming out (facing the other way). */
      at,
      /** Inside the door: where F takes you out from. */
      inside,
      /** Where you're stood going in, if that's further in than the door (so the camera has room behind you). */
      arrive: p.arrive ? place(p.arrive, `Interior ${id}, portal ${pid}: arrive`, inside.yaw) : inside,
      r,
      /** What F says it will do, out on the street and in the room. */
      label: p.label ?? `Enter ${name}`,
      leave: p.leave ?? 'Step outside',
      /** The mark on the ground at the door (Portal.js). A door that's plain enough already can go without. */
      marker: p.marker !== false,
      /** Where the mark lies, if it isn't where you stand (the door's a step further in than you can walk): { x, z, y? }. */
      mark: p.mark ? Object.freeze({ x: place(p.mark, `Interior ${id}, portal ${pid}: mark`).x, z: p.mark.z, ...(finite(p.mark.y) ? { y: p.mark.y } : {}) }) : null,
    });
  });

  const loadWithin = spec.loadWithin ?? LOAD_WITHIN;
  const unloadBeyond = spec.unloadBeyond ?? Math.max(UNLOAD_BEYOND, loadWithin * 3);
  const linger = spec.linger ?? LINGER;
  if (!(loadWithin >= 0) || !(unloadBeyond > loadWithin + HYSTERESIS) || !(linger >= 0)) {
    throw new Error(`Interior ${id}: it's let go (${unloadBeyond} m) nearer than it's fetched (${loadWithin} m)`);
  }
  const bounds = spec.bounds ?? boundsOf(portals);
  if (!finite(bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ) || bounds.minX > bounds.maxX || bounds.minZ > bounds.maxZ) {
    throw new Error(`Interior ${id}: bounds`);
  }
  /** What it's measured from (away()): the box it gave, or else each door's own, round where you stand outside it and in. */
  const doors = spec.bounds ? [{ ...bounds }] : portals.map((p) => boundsOf([p]));

  return Object.freeze({
    defined: defineInterior,
    id,
    name,
    kind,
    /** What the place is called as you walk in (world/Explore.js: zoneAt). */
    zone: Object.freeze({ id: spec.zone?.id ?? id, name: spec.zone?.name ?? name }),
    portals: Object.freeze(portals),
    /** The box round all of it on the ground. */
    bounds: Object.freeze({ ...bounds }),
    doors: Object.freeze(doors.map((d) => Object.freeze(d))),
    loadWithin,
    unloadBeyond,
    linger,
    load,
    build,
  });
}

/** A city's whole list. Two interiors can't share an id. */
export function defineInteriors(list = []) {
  const out = list.map(defineInterior);
  const ids = new Set();
  for (const d of out) {
    if (ids.has(d.id)) throw new Error(`Two interiors called ${d.id}`);
    ids.add(d.id);
  }
  return out;
}
