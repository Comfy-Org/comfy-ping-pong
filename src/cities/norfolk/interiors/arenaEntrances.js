// The street needs the five entrances before the concourse loads. Lay
// them out from the same drum and bays used by the interior and its stairs.
export const BAYS = 24;
export const FLOOR = 0; // level with the plaza
export const DOORS = { inner: 3.76, inset: 0.34, pool: 1.34 }; // a bank of doors: the outer row stands in by `inset`, the inner row `inner` behind it

/** The middle of a ring of points, and how far out they are. (As landmarks/ScopeArena.js reads the footprint.) */
export function circle(ring) {
  let x = 0;
  let z = 0;
  for (const p of ring) (x += p[0]), (z += p[1]);
  x /= ring.length;
  z /= ring.length;
  let r = 0;
  for (const p of ring) r += Math.hypot(p[0] - x, p[1] - z);
  return { x, z, r: r / ring.length };
}

/**
 * @param footprint the arena's outline from the map ([x, z] points), or its circle: { x, z, r }
 */
export function arenaEntrances(footprint) {
  const { x: cx, z: cz, r: R } = Array.isArray(footprint) ? circle(footprint) : footprint;
  const step = Math.PI * 2 / BAYS;
  /** A place round the arena: at an angle, `depth` in from the glass line, and `u` metres along the wall toward lower angles. */
  const at = (angle, depth = 0, u = 0) => ({
    x: cx + Math.cos(angle) * (R - depth) + Math.sin(angle) * u,
    z: cz + Math.sin(angle) * (R - depth) - Math.cos(angle) * u,
  });

  /** The way a walker faces (yaw) to look in toward the centre, and along the concourse toward higher angles. */
  const facingIn = (angle) => Math.atan2(-Math.cos(angle), -Math.sin(angle));
  const facingAlong = (angle) => Math.atan2(-Math.sin(angle), Math.cos(angle));

  // Only the five banks of doors are needed on the street. Keep them
  // in walking order around the drum, starting just east of the pool.
  const pool = BAYS / 4;
  const doorInset = i => i === pool ? DOORS.pool : DOORS.inset;
  const portals = [
    [4, 'plaza-east'],
    [pool, 'plaza'],
    [10, 'monticello', 'Step out to Monticello Avenue'],
    [16, 'brambleton', 'Step out to Brambleton Avenue'],
    [22, 'east'],
  ].map(([bay, id, leave = 'Step out to the plaza']) => {
    const angle = bay * step;
    const line = doorInset(bay) + DOORS.inner;
    // Stood in the lane a little way round from the doors, looking along it: the bowl's wall is
    // only a few steps in from the doors, and the camera wants the length of the concourse behind you.
    const round = angle + 2.2 / (R - 6.9);
    return {
      id, bay,
      // On the entrance paving, in front of the middle doors of the bank, facing them.
      at: { ...at(angle, -1.5), yaw: facingIn(angle) },
      inside: { ...at(angle, line + 1.05), yaw: facingIn(angle) },
      arrive: { ...at(round, 6.9), yaw: facingAlong(round) },
      mark: { ...at(angle, -0.85), y: FLOOR },
      // (A bank is six pairs of doors wide: F at any of the middle four.)
      r: 3.2,
      label: 'Enter Scope Arena',
      leave,
    };
  });

  return { cx, cz, R, step, at, pool, doorInset, facingIn, facingAlong, portals };
}
