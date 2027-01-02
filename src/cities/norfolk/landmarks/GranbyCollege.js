// Granby door cuts are shared by the shop glass and the stone landings.
// Widths run along the mapped facade. Depth runs into the lot.
export const adamsShop = { id: 408624586, front: 3, head: 4.32, jamb: 1.02, depth: 1.36, sideDoors: true };
export const paintedShop = { id: 408624587, front: 1, head: 3.54, jamb: 0.31, depth: 1.08 };
export const displayInset = 0.16;

export function shopCuts({ length }, { jamb, sideDoors }) {
  const centre = { x: length / 2, half: 1.04, splay: 0.47 };
  if (!sideDoors) return [centre];
  const end = x => ({ x, half: 1, splay: 0 });
  return [end(jamb + 1), centre, end(length - jamb - 1)];
}

// The Loraine's corner shop turns onto Tazewell. On Granby both
// displays fold back to side doors flanking the deeper stone portal.
export function loraineBays(width) {
  const mid = width / 2;
  const shop = { half: 0.77, splay: 0.21, depth: 0.95, inset: 0.2 };
  return [
    { ...shop, l: 0.54, r: mid - 2.02, door: 2.01 },
    { l: mid - 1.39, r: mid + 1.39, door: mid, depth: 1.32, half: 1.39, splay: 0, inset: 0, portal: true },
    { ...shop, l: mid + 2.02, r: width - 0.34, door: width - 2.15 },
  ];
}

export const displayDoor = { depth: 1, half: 1, splay: 0.46 };
export const awningShop = { id: 613609608, front: 2, ...displayDoor };

// The corner entrance is on the short diagonal, below the projecting
// sash wall. The College Place door falls between the last two pairs
// of windows. Measure both paving fans from the same recessed sills.
export const collegeShop = { id: 408624588, turn: 4.4, bays: 6, doorBay: 4 };
export function collegeDoors(side, cut) {
  const run = side.length - collegeShop.turn;
  return [
    { wall: side, x: run * collegeShop.doorBay / collegeShop.bays, half: 0.78, depth: 0.72, reach: 1.38 },
    { wall: cut, x: cut.length / 2, half: 0.94, depth: 0.86, reach: 2.32 },
  ];
}
