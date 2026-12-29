import { FRONTAGE as t } from '../materials.js';
import { brickFace, face, lights } from './StreetFront.js';

// The three window stacks are recessed into a single brick wall. The
// last bay opens deeper at grade for the steps and pendant light.
const depth = 2.16, soffit = 3.08;
export const revealHalf = 0.94, revealDepth = 0.24;

export function stoneShell(mass, bricks, ring, top, tone) {
  const { point, band, length: w } = face(mass, ring[3], ring[0]);
  const head = top - 1.01;
  const outline = [...ring];
  const skin = (a, b, low, high, d) =>
    brickFace(bricks, point(a, d), point(b, d), high, tone, low, { offset: a, rise: low });
  let start = 0;
  for (let i = 0; i < 3; i++) {
    const x = (i + 0.5) * w / 3, l = x - revealHalf, r = x + revealHalf;
    const entry = i === 2, back = entry ? -depth : -revealDepth;
    outline.push(point(l), point(l, back), point(r, back), point(r));
    skin(start, l, 0, head, 0);
    skin(l, r, entry ? soffit : 0, head, -revealDepth);
    for (const u of [l, r]) {
      const pair = [point(u), point(u, -revealDepth)];
      if (u === r) pair.reverse();
      brickFace(bricks, ...pair, head, tone, 0, { offset: u });
    }
    if (entry) band(l, r, soffit, head, -revealDepth, tone, -depth);
    else {
      band(l, r, 0.43, 0.96, 0, tone, -revealDepth);
      skin(l, r, 0.43, 0.96, 0);
    }
    start = r;
  }
  skin(start, w, 0, head, 0);
  skin(0, w, head, top, 0);
  mass.block(outline, { top: head, tone, edges: false });
  mass.block(ring, { base: head, top, tone, roof: t.roofs[1], soffit: true, edges: false });
}

// The entire flight and landing sit behind the survey line. The
// stone jambs hide the ends of the steps from oblique street views.
export function recessedDoor(mass, glass, f, x) {
  const { band, point, rect } = f;
  const l = x - revealHalf, r = x + revealHalf;
  const rise = 0.146, run = 0.282, landing = rise * 5;
  for (let i = 0; i < 5; i++) {
    const y = (i + 1) * rise, d = -i * run - 0.056;
    band(l, r, 0, y, d, t.cornice, i === 4 ? -depth : d - run);
    band(l, r, y - 0.041, y, d + 0.034, t.lintel, d - 0.047);
  }
  for (const u of [l, r]) {
    const inner = u === l ? l + 0.042 : r - 0.042;
    const side = u === l ? face(mass, point(inner), point(inner, -depth))
      : face(mass, point(inner, -depth), point(inner));
    side.band(0, depth, 0, soffit, 0, t.bronze, -0.05);
    for (let i = 0; i < 4; i++) {
      const a = i * depth / 4;
      side.band(a + 0.012, a + depth / 4 - 0.012, 0, soffit, 0.027, t.stone);
    }
    for (const y of [0.83, 1.39, 1.95, 2.51]) side.panel(0, depth, y, y + 0.018, t.bronze, 0.034);
  }
  // A single bronze rail rises along the right cheek and levels out
  // beside the landing. All three sockets terminate on the reveal.
  const low = 0.99, high = low + 4 * rise;
  const rail = d => rect(l + 0.133, l + 0.187, -d + 0.06, -d - 0.06);
  mass.loft(rail(0.15), rail(0.15 + 4 * run), low, high, t.bronze);
  band(l + 0.133, l + 0.187, high - 0.028, high + 0.028, -1.23, t.bronze, -1.94);
  for (const [d, y] of [[0.15, low], [0.15 + 2 * run, low + 2 * rise], [1.85, high]]) {
    band(l + 0.05, l + 0.17, y - 0.037, y + 0.037, -d + 0.034, t.bronze, -d - 0.034);
  }
  const back = face(mass, point(l, -depth), point(r, -depth));
  back.panel(0, 2 * revealHalf, landing, soffit, t.bronze, 0.025);
  lights(glass, back, 0.31, 1.57, landing + 0.2, 2.79, 1, t.bronze);
  for (const u of [0.31, 1.57]) back.band(u - 0.047, u + 0.047, landing, 2.84, 0.124, t.precast);
  back.band(0.26, 1.62, 2.79, 2.86, 0.124, t.lintel);
  back.band(0.43, 0.479, 1.56, 1.96, 0.188, t.shop, 0.097);
  // Small tapered pendant in the shadow of the lintel.
  band(l, r, soffit - 0.045, soffit, 0, t.cornice, -depth);
  band(l, r, soffit, 3.31, 0.169, t.precast, -revealDepth);
  for (let i = -3; i <= 3; i++) {
    const u = x + i * 0.232;
    band(u - 0.062, u + 0.062, soffit + 0.041, 3.28, 0.203, t.lintel, 0.16);
  }
  const lamp = radius => rect(x - radius, x + radius, -0.79 + radius, -0.79 - radius);
  mass.loft(lamp(0.091), lamp(0.139), 2.59, 2.83, t.shop, { soffit: true });
  for (const sign of [-1, 1]) {
    const rib = d => rect(x + sign * d - 0.012, x + sign * d + 0.012, -0.776 + d, -0.804 + d);
    mass.loft(rib(0.091), rib(0.139), 2.59, 2.83, t.bronze);
  }
  band(x - 0.104, x + 0.104, 2.568, 2.59, -0.686, t.bronze, -0.894);
  mass.loft(lamp(0.155), lamp(0.046), 2.83, 2.925, t.bronze, { cap: true });
  band(x - 0.019, x + 0.019, 2.92, soffit, -0.77, t.bronze, -0.81);
}
