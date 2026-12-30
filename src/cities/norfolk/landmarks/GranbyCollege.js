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
