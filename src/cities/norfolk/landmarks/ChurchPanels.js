import { FRONTAGE as t } from '../materials.js';
import { balcony, brickFace, face, lights, sash } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { balconyDoor, displayInset, slidingDoor } from './ChurchStreet.js';
import { balconyGuard, goldBay, loggiaInset, streetBay } from './ChurchLoggias.js';

// The completed Church Street building has coloured sheet panels around
// the window pairs and recessed balconies, with pale lap siding between
// groups. Dimensions follow the mapped bay widths on the two long faces.
const floors = [3.64, 7.02, 10.4];
const towerPost = 0.37;

export function panelJoints({ length: w, panel }, base, top) {
  // Align the vertical joints with the jambs. The short joint between
  // paired lights stops outside the glass at each sill and head.
  for (const x of [w * 0.24, w * 0.76, w - 0.018]) {
    panel(x - 0.014, x + 0.014, base, top, t.silver, 0.029);
  }
  let seam = base;
  for (const y of floors) {
    if (y < base) continue;
    for (const h of [y + 0.6, y + 2.73]) panel(0, w, h, h + 0.028, t.silver, 0.03);
    panel(w / 2 - 0.013, w / 2 + 0.013, seam, y + 0.6, t.silver, 0.029);
    seam = y + 2.73;
  }
  panel(w / 2 - 0.013, w / 2 + 0.013, seam, top, t.silver, 0.029);
}

// Continue the stretcher courses from the face around both jambs,
// measuring the brick texture from the right edge of the paired bays.
function towerBrick(brick, { point, length: w }, a, b, reveal, sill, head, offset) {
  const lip = 0.017, tone = t.masonry[4];
  const origin = w + offset;
  const veneer = (l, r, low, high) => brickFace(brick, point(l), point(r), high, tone, low,
    { offset: origin - r, rise: low - 3.59 });
  veneer(0, a + lip, 3.59, 6.89);
  veneer(b - lip, w, 3.59, 6.89);
  veneer(a + lip, b - lip, 3.59, sill);
  veneer(a + lip, b - lip, head, 6.89);
  brickFace(brick, point(a, lip), point(a, -reveal), head, tone, sill,
    { offset: origin - a - reveal - 2 * lip, rise: sill - 3.59 });
  brickFace(brick, point(b, -reveal), point(b, lip), head, tone, sill,
    { offset: origin - b + lip, rise: sill - 3.59 });
}

// The two windows inside the charcoal frame sit further towards the
// outside corner than the storefront below. Allow for the post at the
// start of the pair and the red panels that wrap past the last bay.
export function towerWindows(mass, brick, glass, f, depth, top, edge, j) {
  const { length: w, point, rect, panel, band } = f;
  const shift = edge === 9 && j > 0 ? (towerPost + depth) / 2 : 0;
  const x = w / 2 + shift;
  const a = x - 0.79, b = x + 0.79, reveal = 0.25;
  const back = face(mass, point(0, -reveal), point(w, -reveal));
  const red = t.paint[3];
  // Bury the end of the projecting wall inside the post so the two
  // finishes don't share the exposed face beside the setback.
  const start = edge === 9 && j === 1 ? towerPost / 2 : 0;
  band(start, w, 3.59, top, -reveal, red, -depth - 0.12);
  band(start, w, 6.89, 7.07, 0.16, t.lintel, -reveal);

  for (const [l, r] of [[start, a], [b, w]]) {
    band(l, r, 3.59, 6.89, 0, t.masonry[4], -reveal);
    band(l, r, 7.07, top, 0, red, -reveal);
  }
  // Only the lintel closes the top of each reveal. A second soffit
  // on the same plane would flicker when viewed from the sidewalk.
  let base = 3.59;
  for (const [i, y] of floors.entries()) {
    const sill = y + 0.65, head = y + 2.68;
    band(a, b, base, sill - 0.078, 0, i ? red : t.masonry[4], -reveal);
    lights(glass, back, a, b, sill, head, 1, t.lintel, edge + j + i);
    for (const u of [a, b]) back.band(u - 0.043, u + 0.043, sill, head, 0.124, t.lintel);
    const rail = (sill + head) / 2;
    back.band(a, b, rail - 0.032, rail + 0.032, 0.112, t.silver);
    const nose = i ? 0.052 : 0.17;
    band(a - 0.055, b + 0.055, sill - 0.078, sill, nose, t.lintel, -reveal);
    mass.loft(rect(a, b, nose, -reveal), rect(a, b, 0.13 - reveal, -reveal),
      sill, sill + 0.062, t.lintel, { cap: true });
    if (!i) {
      towerBrick(brick, f, a, b, reveal, sill, head, j === 1 ? w : 0);
      band(a - 0.14, b + 0.14, head, head + 0.205, 0.181, t.lintel, -reveal);
      band(a, b, head + 0.205, 6.89, 0, t.masonry[4], -reveal);
      band(a - 0.09, b + 0.09, sill - 0.141, sill - 0.078, 0.137, t.cornice);
      base = 7.07;
    } else {
      base = head + 0.049;
      band(a - 0.042, b + 0.042, head, base, 0.05, t.silver, -reveal);
      for (const h of [sill - 0.05, head + 0.05]) panel(0, w, h, h + 0.028, t.silver, 0.03);
    }
  }
  band(a, b, base, top, 0, red, -reveal);
  // Keep the joint between the entrance windows centred on the pair.
  const joints = [a - 0.048, b + 0.048];
  if (j === 2) joints.push(shift);
  else if (!shift) joints.push(w - 0.018);
  for (const u of joints) {
    panel(u - 0.014, u + 0.014, 7.07, top, t.silver, 0.029);
  }
}

// A continuous metal surround crosses the roof and drops down both
// exposed edges of the red tower.
export function towerFrame(f, edge, j, top) {
  const { length: w, band } = f;
  const outer = j === 1;
  if (outer) {
    const l = edge === 9 ? 0 : w - towerPost;
    band(l, l + towerPost, 3.7, top - 0.66, 1.37, t.slate);
    band(l, l + towerPost, 3.7, top - 0.66, 1.41, t.tires, 1.36);
  }
  if (edge !== 9 || j !== 0) {
    band(0, w, top - 0.66, top, 1.42, t.slate);
    band(0, w, top - 0.71, top - 0.66, 1.45, t.tires);
  }
}

// The terrace has paired balconies. On Church a single grey stack
// separates the turquoise and silver windows beside a lap-sided bay.
const blueGroup = ['blue', 'bluePorch', 'bluePorch', 'blue'];
const streetGroup = ['aqua', 'greyPorch', 'pearl', 'pairedSiding'];
const goldGroup = ['loggia', 'gold', 'loggia'];
const repeat = ['siding', ...streetGroup, 'siding', 'siding', ...goldGroup, 'siding'];
const groups = {
  7: ['siding', ...blueGroup, 'siding'],
  8: ['siding'],
  // At Bute the last gold recess meets a grey bay, then the side entry.
  10: [...repeat, 'siding', ...streetGroup, 'siding', 'goldPorch', 'grey', 'siding'],
};

// A deeper cut spans both terrace doors. Either side of it, set
// the ground-floor glazing back as far as the corner storefront.
// Hide the edges of each cut inside the brick jambs.
const inset = 0.74, pier = 0.43, overlap = 0.06;
export function terraceCut({ length, point }, edge) {
  const pitch = length / panelCount(edge);
  return groups[edge].flatMap((type, i) => {
    const a = i * pitch, b = a + pitch;
    if (type === 'bluePorch') {
      return groups[edge][i - 1] === type ? [point(b, -inset), point(b)] : [point(a), point(a, -inset)];
    }
    const l = a + pier - overlap, r = b - pier + overlap;
    return [point(l), point(l, -displayInset), point(r, -displayInset), point(r)];
  });
}

// All four-storey stacks break the long wall. The short balcony
// beside the Bute entry retains its brick ground floor.
export function churchCuts({ length, point }) {
  const pitch = length / panelCount(10);
  return groups[10].flatMap((type, i) => {
    if (type !== 'loggia' && type !== 'greyPorch') return [];
    const a = (i + 2) * pitch, b = a + pitch;
    return [point(a), point(a, -loggiaInset), point(b, -loggiaInset), point(b)];
  });
}

// On the terrace wing, brick returns surround a full-height pair
// of glazed doors. The outer door opens onto the raised seating slab.
function terraceBay(mass, brick, glass, f, patio) {
  const { length: w, point, band } = f;
  const back = face(mass, point(0, -inset), point(w, -inset));
  const blue = t.neonHouse, sill = patio ? 0.082 : 0.024;
  const left = 0.46, right = w - left;
  for (const [l, r] of [[0, left], [right, w]]) {
    band(l, r, 0, 3.44, 0, t.masonry[4], -inset);
    brickFace(brick, point(l), point(r), 3.44, t.masonry[4], 0, { offset: l });
    const u = l ? l : r;
    const jamb = [point(u), point(u, -inset)];
    if (l) jamb.reverse();
    brickFace(brick, jamb[0], jamb[1], 3.44, t.masonry[4], 0, { offset: u });
  }
  band(left, right, 0, sill, 0, t.cornice, -inset);
  band(left, right, 3.18, 3.44, 0.09, t.lintel, -inset);
  band(left, right, sill, sill + 0.012, -inset + 0.21, t.silver, -inset);
  band(left, right, 3.144, 3.18, -0.14, t.cornice, -inset);
  lights(glass, back, left, right, sill, 3.18, 4, t.silver);
  doors(back, w / 2, (right - left) / 4, t.slate, 2.46);
  back.band(left, right, 2.46, 2.55, 0.146, t.silver);
  for (const u of [left, w / 2, right]) back.band(u - 0.04, u + 0.04, sill, 3.18, 0.123, t.silver);
  for (const u of patio ? [w] : [0, w]) {
    band(u - 0.094, u + 0.094, 1.54, 2.41, 0.188, t.slate);
    f.panel(u - 0.061, u + 0.061, 1.61, 2.34, t.silver, 0.201, t.lintel);
  }

  // A broad middle blade splits the railings. The outside cheeks
  // finish flush with the adjacent sheet panels and turn into the bay.
  const l = patio ? 0.31 : 0.12, r = w - (patio ? 0.12 : 0.31);
  back.panel(0, w, 3.44, 13.4, t.lancet, 0.026);
  for (const [a, b] of [[0, l], [r, w]]) {
    band(a, b, 3.44, 13.4, 0.79, blue, -inset);
    for (const y of floors) {
      for (const h of [y + 0.6, y + 2.73]) f.panel(a, b, h, h + 0.028, t.silver, 0.813);
    }
  }
  for (const y of floors) {
    const deck = y + 0.13;
    band(l, r, deck - 0.33, deck, 0.79, blue, -inset);
    band(l, r, deck, deck + 0.021, 0.77, t.slate, -inset);
    lights(glass, back, w * 0.26, w * 0.74, deck + 0.09, deck + 2.68, 2, t.silver);
    slidingDoor(back, deck);
    back.panel(w * 0.26, w * 0.74, deck + 1.95, deck + 2.02, t.silver, 0.102);
    balconyGuard(mass, f, l + 0.032, r - 0.032, deck + 0.021, 0.77);
  }
  band(0, w, 13.4, 13.8, 0, t.slate, -inset);
}

// The terrace photograph shows paired lights in the blue panels
// and single ones in the lap siding. Stop both finishes at the trim.
function terraceWindows(mass, glass, wall, seed, siding, top) {
  const { point, length: w, band, panel } = wall;
  const l = siding ? w / 2 - 0.63 : w * 0.24, r = w - l, depth = 0.19;
  const tone = siding ? t.lintel : t.neonHouse;
  const back = face(mass, point(0, -depth), point(w, -depth));
  band(0, w, 3.64, top, -depth, t.lancet, siding ? -0.42 : -0.79);
  for (const [a, b] of [[0, l], [r, w]]) band(a, b, 3.64, top, 0, tone, -depth);
  let base = 3.64;
  for (const y of floors) {
    const sill = y + 0.65, head = y + 2.68;
    band(l, r, base, sill, 0, tone, -depth);
    base = head;
    lights(glass, back, l, r, sill, head, siding ? 1 : 2, t.lintel, seed);
    back.band(l, r, y + 1.94, y + 2.01, 0.11, t.lintel);
    for (const x of [l, r]) band(x - 0.038, x + 0.038, sill, head, 0.043, t.lintel, -depth);
    band(l - 0.038, r + 0.038, sill - 0.069, sill, 0.087, t.lintel, -depth);
    band(l - 0.038, r + 0.038, head, head + 0.05, 0.046, t.silver, -depth);
    if (!siding) {
      for (const h of [sill - 0.083, head + 0.054]) panel(0, w, h, h + 0.021, t.silver, 0.013);
    }
  }
  band(l, r, base, top, 0, tone, -depth);
  if (siding) {
    for (let h = 3.87; h < top; h += 0.23) {
      if (floors.some(y => h > y + 0.56 && h < y + 2.74)) {
        panel(0, l - 0.038, h, h + 0.016, t.precast, 0.021);
        panel(r + 0.038, w, h, h + 0.016, t.precast, 0.021);
      } else panel(0, w, h, h + 0.016, t.precast, 0.021);
    }
  } else {
    for (const u of [l - 0.09, r + 0.09]) panel(u - 0.011, u + 0.011, 3.64, top, t.silver, 0.013);
  }
}

// Wrap the pale brick into the reveals below the projecting heads.
// The wider return beside the entry gets a third light. Each sill
// falls from the frame and has a joint below each mullion.
function terraceDisplay(mass, brick, glass, { point, length: w, band, rect }, edge, index) {
  const l = pier, r = w - pier, depth = displayInset, tone = t.masonry[4];
  const back = face(mass, point(0, -depth), point(w, -depth));
  const lip = 0.017;
  const panes = edge === 8 ? 3 : 2;
  // The diagonal sidewalk pinches at the first pier. Keep the sill
  // flush with the brick there, well behind the line of the old trim.
  const nose = edge === 7 && index === 0 ? lip : 0.16;
  for (const [a, b] of [[0, l + lip], [r - lip, w]]) {
    brickFace(brick, point(a), point(b), 3.44, tone, 0, { offset: w - b });
  }
  band(l - overlap, l, 0, 3.44, 0, tone, -depth);
  band(r, r + overlap, 0, 3.44, 0, tone, -depth);
  brickFace(brick, point(l, lip), point(l, -depth), 3.21, tone, 0, { offset: w - l - depth - 2 * lip });
  brickFace(brick, point(r, -depth), point(r, lip), 3.21, tone, 0, { offset: w - r + lip });
  band(l, r, 0, 0.31, 0, tone, -depth);
  brickFace(brick, point(l + lip), point(r - lip), 0.31, tone, 0, { offset: w - r + lip });
  band(l - 0.11, r + 0.11, 3.21, 3.44, 0.233, t.lintel, -depth);
  band(l, r, 3.16, 3.21, 0.142, t.cornice, -depth);
  lights(glass, back, l, r, 0.42, 3.16, panes, t.silver);
  back.band(l, r, 2.46, 2.54, 0.133, t.silver);
  const pitch = (r - l) / panes;
  for (let i = 0; i <= panes; i++) {
    const x = l + i * pitch;
    back.band(x - 0.036, x + 0.036, 0.42, 3.16, 0.128, t.silver);
    if (i === panes) break;
    const stone = d => rect(x + 0.007, x + pitch - 0.007, d, -depth);
    band(x + 0.007, x + pitch - 0.007, 0.31, 0.39, nose, t.precast, -depth);
    mass.loft(stone(nose), stone(0.13 - depth), 0.39, 0.46, t.lintel, { cap: true });
  }
}

// The pale heads project beyond the brick reveals.
function publicGlass(glass, f) {
  const { length: w, band } = f;
  const l = 0.43, r = w - l;
  lights(glass, f, l, r, 0.42, 3.22, 2, t.silver);
  band(l - 0.11, r + 0.11, 3.21, 3.38, 0.233, t.lintel);
  band(l - 0.07, r + 0.07, 3.16, 3.21, 0.142, t.cornice);
  for (const x of [l, r]) band(x - 0.055, x + 0.055, 0.33, 3.22, 0.143, t.lintel);
  band(l, r, 2.46, 2.54, 0.133, t.silver);
  band(w / 2 - 0.035, w / 2 + 0.035, 0.42, 3.18, 0.121, t.silver);
  band(l - 0.08, r + 0.08, 0.31, 0.42, 0.201, t.precast);
}

// Two custom bays at each end of the Church elevation.
export function panelCount(edge) {
  return groups[edge].length + (edge === 10 ? 4 : 0);
}

export function sideDoorStation(length) {
  return length - 1.5 * length / panelCount(10);
}

export function panelWing(mass, brick, glass, grade, edge, j) {
  const { length: w, band, point } = grade;
  const type = groups[edge][edge === 10 ? j - 2 : j];
  if (type === 'loggia' || type === 'gold') return goldBay(mass, brick, glass, grade, type === 'loggia');
  if (type === 'aqua' || type === 'greyPorch' || type === 'pearl') {
    return streetBay(mass, brick, glass, grade, type);
  }
  const porch = type === 'bluePorch' || type === 'goldPorch';
  const paired = type === 'pairedSiding';
  const pale = paired || type === 'siding', yellow = type === 'goldPorch';
  const blue = edge === 7 ? t.neonHouse : t.rotundaGreen;
  const tone = type === 'grey' ? t.paint[1] : pale ? t.lintel : yellow ? t.masonry[3] : blue;
  // The white bay adjoining each grey stack stands proud of the
  // single sashes and carries the higher step in the roof coping.
  const d = paired ? 1.16 : pale ? 0.42 : 0.79;
  const wall = face(mass, point(0, d), point(w, d));
  const top = paired ? 14.99 : 14.56;
  band(0, w, 13.8, top, 0, tone, -1.19);
  band(0, w, top, top + 0.105, (edge === 7 ? 0.42 : d) + 0.075, t.slate, -1.22);
  if (edge === 7 && pale) {
    // Square off the siding and coping where the terrace meets the
    // shallower rear wall on the left and the lap-sided return on the right.
    const side = j === 0 ? 0.39 : 0.42;
    const turn = (width, base, height, depth, finish) =>
      band(j === 0 ? -width : w, j === 0 ? 0 : w + width, base, height, depth, finish);
    turn(side + 0.11, 3.44, 3.64, d + 0.11, t.lintel);
    turn(side, 3.64, top, d, t.lintel);
    turn(side + 0.075, top, top + 0.105, d + 0.075, t.slate);
  }
  if (edge === 7 && !pale) {
    // The folded fascia spans the four blue bays below the pale parapet.
    band(0, w, 13.4, 14.12, 1.14, t.lancet);
    band(0, w, 13.4, 13.46, 1.17, t.tires, 1.11);
    band(0, w, 14.12, 14.18, 1.18, t.slate, 0.38);
    band(0, w, 14.12, top, 0.42, t.lintel);
  } else if (!pale) {
    band(0, w, 13.47, 14.12, 1.43, t.slate);
    band(0, w, 14.12, top, d, t.lintel);
    band(0, w, 13.4, 13.47, 1.48, t.tires);
  }
  if (edge === 7 && porch) return terraceBay(mass, brick, glass, grade, j === 3);
  if (edge === 7 || edge === 8) {
    terraceDisplay(mass, brick, glass, grade, edge, j);
    band(0, w, 3.44, 3.64, d + 0.11, t.lintel, -displayInset);
    return terraceWindows(mass, glass, wall, j, pale, pale ? top : 13.4);
  }
  brickFace(brick, point(0), point(w), 3.59, t.masonry[4]);
  band(0, w, 3.44, 3.64, d + 0.11, t.lintel);
  if (paired || j === 2 || type === 'grey') {
    publicGlass(glass, grade);
  } else {
    sash(glass, grade, w / 2, 1.83, 0.88, 2.95, j);
    band(w / 2 - 1.04, w / 2 + 1.04, 0.72, 0.87, 0.189, t.precast);
  }
  if (porch) {
    // The back of the recess stays on the footprint. Only the floor
    // slabs and slender pickets project past the coloured returns.
    grade.panel(0, w, 3.64, 13.47, yellow ? t.cornice : t.glass, 0.036);
    for (const x of [0, w - 0.126]) band(x, x + 0.126, 3.64, 13.4, 1.14, tone);
    for (const y of floors) {
      lights(glass, grade, w * 0.26, w * 0.74, y + 0.09, y + 2.68, 2, t.slate, j);
      grade.panel(w * 0.26, w * 0.74, y + 2, y + 2.066, t.silver, 0.101);
      balconyDoor(grade, y + 0.13);
      balcony(grade, w / 2, w - 0.43, y + 0.13, 1.09);
    }
    return;
  }
  band(0, w, 3.64, pale ? top : 13.4, d, tone);
  if (pale) {
    for (let k = 1; k * 0.23 < top - 3.64; k++) {
      const y = 3.64 + k * 0.23;
      wall.panel(0, w, y, y + 0.016, t.precast, 0.021);
    }
  } else panelJoints(wall, 3.64, 13.4);
  const half = paired ? 0.94 : pale ? 0.63 : w * 0.26;
  const l = w / 2 - half, r = w / 2 + half;
  for (const y of floors) {
    lights(glass, wall, l, r, y + 0.65, y + 2.68, half < 0.8 ? 1 : 2, t.lintel, j);
    wall.panel(l, r, y + 1.94, y + 2.006, t.lintel, 0.098);
    for (const x of [l, r]) wall.band(x - 0.037, x + 0.037, y + 0.65, y + 2.68, 0.103, t.lintel);
    wall.band(l - 0.065, r + 0.065, y + 0.565, y + 0.65, 0.147, t.lintel);
    if (paired) {
      wall.band(l - 0.09, r + 0.09, y + 2.68, y + 2.79, 0.124, t.lintel);
      for (const x of [l, r]) wall.band(x - 0.078, x + 0.078, y + 0.58, y + 2.68, 0.134, t.lintel);
    }
  }
}

// Blue open loops on small concrete feet in the completed building's
// forecourt. The two are turned differently in the corner photograph.
// Keep the bases between the hedge and the curved seat, inside the beds.
function gardenLoop(mass, { rect, band }, x, side) {
  const centre = 5.18;
  band(x - 0.36, x + 0.36, 0.01, 0.081, centre + 0.24, t.precast, centre - 0.24);
  band(x - 0.17, x + 0.17, 0.081, 0.145, centre + 0.114, t.slate, centre - 0.114);
  const angle = side > 0 ? 1.23 : -0.32;
  const section = (s, i) => {
    const r = s * (0.044 + 0.373 * Math.sin(i / 12 * Math.PI * 0.94));
    const u = x + r * Math.cos(angle), d = centre + r * Math.sin(angle);
    return rect(u - 0.037, u + 0.037, d + 0.037, d - 0.037);
  };
  for (const s of [-1, 1]) {
    for (let i = 0; i < 12; i++) {
      mass.loft(section(s, i), section(s, i + 1), 0.14 + i * 0.14, 0.28 + i * 0.14,
        t.studioPaint[0], { cap: i === 11 });
    }
  }
}

// Split the low curved seat wall at the entry walk. The two arcs sit
// within the existing grass beds, on the street side of the shrubs.
export function cornerBeds(mass, f) {
  const { length: w, point } = f;
  for (const s of [-1, 1]) {
    gardenLoop(mass, f, w / 2 + s * 3.88, s);
    const arc = (i, depth) => {
      const a = (i / 8 - 0.5) * 0.91;
      return point(w / 2 + s * 3.88 + (2.64 + depth) * Math.sin(a), 3.61 + (2.64 + depth) * Math.cos(a));
    };
    for (let i = 0; i < 8; i++) {
      const strip = r => [arc(i, r), arc(i + 1, r), arc(i + 1, -r), arc(i, -r)];
      mass.block(strip(0.19), { base: 0, top: 0.44, tone: t.cornice, edges: false });
      mass.block(strip(0.23), { base: 0.44, top: 0.52, tone: t.lintel, edges: false });
    }
  }
}
