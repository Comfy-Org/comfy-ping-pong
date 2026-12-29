import * as THREE from 'three';
import { casting } from './parts.js';

// The west balcony has a pair of doors in each end bay. Work out
// from the glass towards the pool (-X), between the fixed mullions.
export function balconyDoors(facade, x, base, z, pane, height) {
  const { frames, bands, mullions, doors } = facade;
  const bar = (batch, u, y, d, w, h, depth) =>
    batch.box(depth, h, w, x - d, base + y, z + u);
  const jamb = pane / 2 - 0.075, head = height - 0.107;
  bar(frames, 0, head, 0.07, 2 * jamb, 0.148, 0.29);
  bar(bands, 0, head + 0.018, 0.219, 2 * jamb, 0.1, 0.022);
  bar(frames, 0, head + 0.118, 0.234, 2 * jamb, 0.024, 0.048);

  // One rebate at the jamb and two meeting stiles. The pulls use
  // the same sockets as the entrance doors on the arcade below.
  const edge = jamb - 0.038, leaf = edge - 0.006;
  const glass = x - 0.072;
  bar(frames, 0, 0.02, 0.048, 0.028, head - 0.02, 0.024);
  for (const side of [-1, 1]) {
    const mid = side * (edge - leaf / 2);
    bar(frames, side * (jamb - 0.019), 0.018, 0.072, 0.038, head - 0.018, 0.222);
    doors.add(new THREE.PlaneGeometry(leaf, head - 0.22),
      glass, base + (head + 0.22) / 2, z + mid, -Math.PI / 2);
    for (const u of [0.036, edge - 0.03]) {
      bar(frames, side * u, 0.024, 0.072, 0.06, head - 0.024, 0.096);
      bar(bands, side * u, 0.024, 0.124, 0.033, head - 0.024, 0.014);
    }
    bar(frames, mid, head - 0.078, 0.072, leaf, 0.074, 0.105);
    bar(frames, mid, 0.024, 0.072, leaf, 0.224, 0.106);
    bar(bands, mid, 0.044, 0.131, leaf - 0.122, 0.167, 0.016);
    bar(mullions, mid, 0.215, 0.13, leaf - 0.12, 0.014, 0.022);
    facade.bowedPull(glass, base, z + side * 0.139, -Math.PI / 2, side);
    for (const h of [0.33, head - 0.48]) {
      frames.add(new THREE.CylinderGeometry(0.023, 0.023, 0.15, 10),
        x - 0.136, base + h, z + side * edge);
    }
  }

  // Carry the sill under both kicks and bevel its outer edge into
  // the flags. Keep the three ribs beyond the projecting jambs.
  const sill = new THREE.BoxGeometry(0.47, 0.02, 2 * jamb);
  const p = sill.attributes.position;
  for (let i = 0; i < p.count; i++) {
    if (p.getX(i) < 0 && p.getY(i) > 0) p.setX(i, p.getX(i) + 0.063);
  }
  sill.computeVertexNormals();
  mullions.add(sill, x - 0.255, base + 0.01, z);
  for (const d of [0.29, 0.34, 0.39]) bar(frames, 0, 0.02, d, 2 * jamb - 0.03, 0.004, 0.012);
}

// Each fixed light has two stones below it, on the same half-pane
// grid as the paving. The ledge is deepest under the recessed centre
// light. Fall the cap towards the arcade and ease the projecting nose.
export function hallWindowSill(stones, x, base, z, turn, pane, sill, recess) {
  const pitch = pane / 2, width = pitch - 0.014;
  const back = -recess - 0.12, front = 0.12;
  const depth = front - back, centre = (front + back) / 2;
  for (let i = 0; i < 6; i++) {
    const u = (i - 2.5) * pitch;
    const place = (sections, tones) => stones.add(casting(sections, 0.006, tones),
      x + u * Math.cos(turn), base, z - u * Math.sin(turn), turn);
    place([
      [0.078, width - 0.02, 0.14, 0, -0.014],
      [0.097, width, 0.16, 0, -0.014],
      [sill - 0.146, width, 0.16, 0, -0.014],
      [sill - 0.128, width - 0.014, 0.144, 0, -0.014],
    ], [0.36, 0.61, 0.68, 0.38]);
    place([
      [sill - 0.115, width, depth - 0.046, 0, centre - 0.023],
      [sill - 0.096, width, depth, 0, centre],
      [sill - 0.038, width, depth, 0, centre],
      [sill - 0.014, width - 0.02, depth - 0.018, 0, centre - 0.009, -0.027],
    ], [0.38, 0.72, 0.82, 0.92]);
  }
}

// The two leaves meet at a recessed seal. Keep the aluminium edges
// just inside the pull sockets and the pivots on the jamb side.
function arcadeDoors({ frames, bands, mullions }, place, jamb, back, head) {
  const rail = (batch, u, y, d, w, h, depth) =>
    place(batch, new THREE.BoxGeometry(w, h, depth).translate(u, y + h / 2, d - back));
  const edge = jamb - 0.07;
  rail(frames, 0, 0.024, -0.03, 0.032, head - 0.024, 0.085);
  // A dark fascia below the narrow fanlight, framed by the two
  // jambs. Fold the cap back to the glass above the pivot housings.
  rail(frames, 0, head + 0.155, 0.052, 2 * edge, 0.286, 0.15);
  rail(bands, 0, head + 0.031, 0.136, 2 * edge - 0.05, 0.385, 0.028);
  rail(frames, 0, head + 0.047, 0.154, 2 * edge - 0.084, 0.353, 0.016);
  rail(mullions, 0, head + 0.416, 0.122, 2 * edge, 0.015, 0.093);
  for (const side of [-1, 1]) {
    const stile = side * 0.032, pivot = side * edge;
    rail(frames, stile, 0.024, 0, 0.051, head - 0.026, 0.194);
    rail(bands, stile, 0.038, 0.099, 0.033, head - 0.062, 0.01);
    rail(mullions, side * 0.012, 0.038, 0.105, 0.009, head - 0.062, 0.014);
    // Seat the ends of the bowed pull in turned aluminium collars,
    // with a dark washer between each collar and the round backplate.
    for (const y of [0.77, 1.87]) {
      const seat = (batch, r, base, depth, h) => place(batch,
        new THREE.CylinderGeometry(r, base, h, 12).rotateX(Math.PI / 2)
          .translate(side * 0.139, y, depth - back));
      seat(bands, 0.045, 0.045, 0.065, 0.009);
      seat(mullions, 0.032, 0.043, 0.081, 0.024);
    }
    const mid = side * (edge + 0.058) / 2, width = edge - 0.058;
    rail(frames, mid, head - 0.086, 0, width, 0.078, 0.154);
    rail(bands, mid, head - 0.07, 0.081, width - 0.02, 0.05, 0.014);
    rail(mullions, mid, head - 0.084, 0.082, width, 0.012, 0.022);
    // Channel around the foot plate, clear of the saddle ribs.
    for (const y of [0.087, 0.318]) {
      rail(mullions, mid, y, 0.104, width - 0.02, 0.014, 0.012);
    }
    rail(frames, mid, 0.023, 0.054, width, 0.034, 0.076);
    // The narrow metal stop runs between the offset pivots. Leave
    // the moving stile clear of the rebate fixed to the jamb.
    rail(frames, pivot - side * 0.024, 0.267, 0.03, 0.048, head - 0.36, 0.107);
    rail(mullions, pivot - side * 0.016, 0.267, 0.087, 0.016, head - 0.36, 0.012);
    rail(bands, pivot + side * 0.046, 0.313, 0.1, 0.052, head - 0.367, 0.025);
    for (const y of [0.206, head - 0.05]) {
      rail(frames, pivot - side * 0.063, y - 0.04, 0.099, 0.152, 0.08, 0.055);
      rail(bands, pivot + side * 0.033, y + 0.04, 0.105, 0.09, 0.065, 0.04);
      place(mullions, new THREE.CylinderGeometry(0.024, 0.024, 0.15, 12)
        .translate(pivot, y + 0.024, 0.124 - back));
      place(frames, new THREE.CylinderGeometry(0.026, 0.026, 0.009, 12)
        .translate(pivot, y + 0.04, 0.124 - back));
    }
  }
}

// Twin flush walk-off grilles follow the centre joint under the
// doors. Keep the outside rim inside the splayed glass returns.
function entranceGrille({ frames, bands, mullions }, place, jamb, back, halfWidth, plate) {
  const half = jamb - 0.096, start = 0.3, end = back - 0.11;
  const depth = end - start, mid = (start + end) / 2 - back;
  const bed = (batch, w, d, h) =>
    place(batch, new THREE.BoxGeometry(w, h + 0.004, d).translate(0, (h - 0.004) / 2, mid));
  bed(mullions, half * 2, depth, 0.004);
  bed(frames, half * 2 - 0.044, depth - 0.044, 0.006);
  const count = 22, pitch = (depth - 0.068) / count;
  // Only the upper faces of the strips show above the dark bed.
  const rib = new THREE.PlaneGeometry(half * 2 - 0.068, pitch - 0.014).rotateX(-Math.PI / 2);
  for (let i = 0; i < count; i++) {
    const d = start + 0.034 + pitch * (i + 0.5) - back;
    place(bands, rib.clone().translate(0, 0.008, d));
  }
  place(mullions, new THREE.BoxGeometry(0.014, 0.005, depth - 0.044).translate(0, 0.007, mid));

  // Cut the stone at the grille rim and the two splayed window
  // shoes. Square the front course to the arcade beyond the posts.
  for (const side of [-1, 1]) {
    const flag = (a, b, inside) => {
      const outer = t => side * (halfWidth(Math.min(back, t)) - 0.136);
      const inner = () => side * inside;
      plate(bands, a, b, () => -0.001, 0.007,
        side < 0 ? outer : inner, side < 0 ? inner : outer);
    };
    flag(start, start + depth / 2 - 0.006, half + 0.007);
    flag(start + depth / 2 + 0.006, end, half + 0.007);
    flag(end + 0.009, back, 0.006);
    flag(back + 0.009, back + 0.23, 0.006);
  }
}

// The doors sit at the narrow end of a pocket in the curtain wall.
// Cut the soffit and the sill to the same pair of glass lines. Local
// depth runs from the door towards the arcade. All three finishes
// join the existing facade batches.
export function hallEntrance(facade, x, base, z, turn, { jamb, mouth, back, underside, lift, head }) {
  const { frames, bands, mullions, light } = facade;
  const place = (batch, g) => batch.add(g, x, base, z, turn);
  arcadeDoors(facade, place, jamb, back, head);

  const half = t => jamb + (mouth - jamb) * t / back;
  const ceiling = t => underside + lift * (1 - t / back);
  const plate = (batch, start, end, bottom, thickness, left, right) => {
    const g = new THREE.BoxGeometry(1, 1, 1);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = p.getZ(i) < 0 ? start : end;
      p.setXYZ(i, p.getX(i) < 0 ? left(t) : right(t),
        bottom(t) + (p.getY(i) + 0.5) * thickness, t - back);
    }
    g.computeVertexNormals();
    place(batch, g);
  };
  entranceGrille(facade, place, jamb, back, half, plate);

  // Return the dark hood over the fanlight. Three sloping pans
  // sit inside its shadow line, with a fine joint above the door split.
  plate(frames, 0, back, ceiling, 0.24, t => -half(t) - 0.04, t => half(t) + 0.04);
  const end = back - 0.12;
  for (let i = 0; i < 3; i++) {
    const pitch = (end - 0.14) / 3;
    const a = 0.14 + i * pitch, b = a + pitch;
    for (const side of [-1, 1]) {
      const outer = t => side * (half(t) - 0.104), inner = () => side * 0.009;
      plate(bands, a + 0.009, b - 0.009, t => ceiling(t) - 0.025, 0.03,
        side < 0 ? outer : inner, side < 0 ? inner : outer);
    }
  }
  // Recess the diffuser between two aluminium lips under the header.
  const strip = (batch, width, y, depth, height, run) =>
    place(batch, new THREE.BoxGeometry(width, height, run).translate(0, y, depth));
  strip(frames, 2 * mouth, underside - 0.026, 0.092, 0.056, 0.19);
  strip(light, 2 * mouth - 0.14, underside - 0.057, 0.092, 0.012, 0.087);
  for (const d of [0.027, 0.157]) strip(mullions, 2 * mouth, underside - 0.058, d, 0.024, 0.022);

  // A shallow bevel runs out onto the flags. Stop the ribbed sill
  // inside the jambs, then follow the two fixed panes to the walk.
  plate(mullions, 0.074, 0.29, t => 0.018 * (0.29 - t) / 0.216 - 0.003,
    0.005, () => -jamb + 0.07, () => jamb - 0.07);
  for (const d of [0.132, 0.176, 0.22]) {
    strip(frames, 2 * jamb - 0.16, 0.018 * (0.29 - d) / 0.216 + 0.002, d - back, 0.004, 0.013);
  }
  for (const side of [-1, 1]) {
    // Follow the glass all the way to the metal post at the arcade.
    // The sill steps back into the lower rail. The transom bead
    // returns into the jamb without crossing the top pivot.
    const trim = (batch, y, height, inner, outer) => {
      const a = t => side * (half(t) - inner), b = t => side * (half(t) - outer);
      plate(batch, 0.095, back, () => y, height, side < 0 ? a : b, side < 0 ? b : a);
    };
    trim(bands, 0, 0.05, 0.074, 0.135);
    trim(mullions, 0.05, 0.012, 0.074, 0.135);
    trim(frames, 0.062, 0.032, 0.071, 0.106);
    trim(bands, head + 0.009, 0.065, 0.072, 0.101);
    trim(mullions, head + 0.024, 0.014, 0.1, 0.113);
  }
}
