import * as THREE from 'three';
import { aluminium, bronze, galleryMetal, foyerLight, entranceGlass, glazing, granite } from '../materials.js';
import { Parts } from './parts.js';
import { hallEntrance, hallWindowSill } from './HallEntrance.js';

/** Shared curtain wall batches. Chrysler Hall uses straight runs facing
 * local +Z. The arena builds the same layers around a circular gallery. */
export class Facade {
  frames = new Parts();
  glass = new Parts();
  doors = new Parts();
  bands = new Parts();
  mullions = new Parts();
  light = new Parts();

  // The same bowed tube returns through two round escutcheons on
  // both levels of the Hall. The local X axis runs along the glass.
  bowedPull(x, base, z, turn, side) {
    const handle = (parts, shape, h) =>
      parts.add(shape, x, base + h, z, turn);
    const path = new THREE.CatmullRomCurve3([
      [0, -0.55, 0.046], [0, -0.55, 0.129], [0.1, -0.418, 0.185],
      [0.176, 0, 0.195], [0.1, 0.418, 0.185], [0, 0.55, 0.129], [0, 0.55, 0.046],
    ].map(([u, h, d]) => new THREE.Vector3(side * u, h, d)));
    handle(this.mullions, new THREE.TubeGeometry(path, 18, 0.027, 8), 1.32);
    for (const h of [0.77, 1.87]) {
      handle(this.frames, new THREE.CylinderGeometry(0.078, 0.078, 0.084, 12).rotateX(Math.PI / 2), h);
      handle(this.mullions, new THREE.CylinderGeometry(0.055, 0.055, 0.028, 12)
        .rotateX(Math.PI / 2).translate(0, 0, 0.048), h);
    }
  }

  // Chrysler Hall's tall panes start at the gallery beam. The street
  // doors use clear glass and sit behind the fixed side lights.
  run(x, base, z, turn, width, height, bays, gallery, opening, projection = 0, sills) {
    const bay = width / bays, pane = bay / 3;
    const c = Math.cos(turn), s = Math.sin(turn);
    const box = (parts, u, y, offset, w, h, d) =>
      parts.box(w, h, d, x + u * c + offset * s, base + y, z - u * s + offset * c, turn);
    const clear = (u, offset, w, h, bottom = 0) => this.doors.add(new THREE.PlaneGeometry(w, h),
      x + u * c + offset * s, base + bottom + h / 2, z - u * s + offset * c, turn);
    // A light and its rails share a chord, including the splayed
    // returns to the doors. Positive depth faces the public walk.
    const light = (u, w, left, right, bottom, top, rails, glazing = this.doors) => {
      const depth = (left + right) / 2, length = Math.hypot(w, right - left);
      const angle = turn - Math.atan2(right - left, w);
      const px = x + u * c + depth * s, pz = z - u * s + depth * c;
      const plate = new THREE.PlaneGeometry(length, top - bottom);
      glazing.add(plate, px, base + (top + bottom) / 2, pz, angle);
      for (const [y, h, d, out = 0, batch = this.frames] of rails) {
        batch.box(length, h, d, px + out * Math.sin(angle), base + y, pz + out * Math.cos(angle), angle);
      }
      return plate;
    };
    const upper = height - gallery;
    const pool = turn === -Math.PI / 2;
    // A dark recessed head and continuous sill tie the tall lights
    // into the stone wings. The door pockets stay behind this line.
    const upperBox = (parts, u, y, depth, w, h, d) => box(parts, u, y, projection + depth, w, h, d);
    upperBox(this.bands, 0, gallery - 0.35, -projection / 2, width, 0.36, projection + 0.58);
    // The tall plates sit below a dark strip set back under the roof.
    // At the pool the outer lights turn into the stone jambs and the
    // middle light catches the full reflection of the plaza.
    const fold = pool ? 0.19 : 0.14;
    const clerestory = height - (pool ? 1.14 : 1.46);
    const transoms = [gallery + 0.254 * upper, gallery + 0.63 * upper];
    const levels = [gallery, ...transoms, clerestory, height];
    upperBox(this.frames, 0, gallery, 0, width, 0.12, 0.36);
    upperBox(this.frames, 0, clerestory - 0.064, -0.14, width, 0.128, 0.56);
    upperBox(this.bands, 0, clerestory, -0.52, width, height - clerestory, 0.18);
    upperBox(this.frames, 0, height - 0.22, -0.21, width, 0.22, 0.58);
    for (let i = 0; i <= bays; i++) {
      const left = -width / 2 + i * bay, mid = left + bay / 2;
      box(this.bands, left, 0, 0.1, 0.18, gallery, 0.42);
      upperBox(this.frames, left, gallery, -0.15, 0.21, upper, 0.64);
      if (i === bays) break;
      for (let j = 0; j < 3; j++) {
        const u = left + j * pane;
        const a = projection - (j === 0 ? fold : 0), b = projection - (j === 2 ? fold : 0);
        // Individual panes share the sky gradient across both rails.
        // Keep the dark top strip of the glass map in the recessed row.
        for (let row = 0; row < levels.length - 1; row++) {
          const top = row === 3;
          const low = levels[row], high = levels[row + 1];
          const rails = row < 2 ? [[high, pool ? 0.076 : 0.11, 0.19]] : [];
          const plate = light(u + pane / 2, pane, top ? projection - 0.27 : a,
            top ? projection - 0.27 : b, low, high, rails, this.glass);
          const uv = plate.attributes.uv;
          for (let k = 0; k < uv.count; k++) {
            const y = uv.getY(k) ? high : low;
            const v = top ? 0.88 + 0.12 * uv.getY(k) : 0.87 * (y - gallery) / (clerestory - gallery);
            uv.setXY(k, (3 * i + j + uv.getX(k)) / (3 * bays), v);
          }
        }
        // The aluminium caps stop at the recessed upper lights.
        if (j) {
          upperBox(this.frames, u, gallery, -0.104, 0.11, upper, 0.64);
          upperBox(this.mullions, u, gallery, 0.218, 0.115, clerestory - gallery, 0.052);
        }
      }
      // Doors onto the dress circle sit in the centre light of
      // each end bay on the five-bay elevation facing the pool.
      if (pool && (i === 0 || i === bays - 1)) {
        const h = transoms[0] - gallery;
        upperBox(this.bands, mid, gallery + h - 0.08, 0.122, pane, 0.18, 0.27);
        for (const side of [-1, 1]) {
          upperBox(this.frames, mid + side * pane * 0.25, gallery, 0.08, pane / 2, 0.23, 0.16);
          upperBox(this.frames, mid + side * 0.14, gallery + 0.85, 0.154, 0.047, 0.7, 0.11);
        }
      }
      const entry = opening(i), head = 2.62;
      // The box office occupies the central opening on two fronts.
      if (entry === 'counter') continue;
      if (entry === 'window') {
        // The sill sits on a recessed granite foot. Carry the door
        // transom through the folds and return the head to the soffit.
        const recess = 0.82, lintel = gallery - 1.26, sill = 0.43;
        box(this.bands, mid, lintel, -recess / 2, bay, gallery - lintel, recess + 0.3);
        box(this.bands, mid, 0, -recess / 2 - 0.055, bay, sill - 0.102, recess + 0.11);
        hallWindowSill(sills, x + mid * c, base, z - mid * s, turn, pane, sill, recess);
        const bars = [
          [sill - 0.035, 0.136, 0.17], [sill + 0.101, 0.04, 0.024, 0.085, this.mullions],
          [head, 0.088, 0.16], [head + 0.017, 0.036, 0.035, 0.09],
          [lintel - 0.108, 0.112, 0.2],
        ];
        light(mid, pane, -recess, -recess, sill, lintel, bars);
        for (const side of [-1, 1]) {
          const edge = mid + side * pane / 2;
          light(mid + side * pane, pane, side > 0 ? -recess : 0, side > 0 ? 0 : -recess, sill, lintel, bars);
          // Sink the two jambs through the sloping surface at the joints.
          const foot = sill - 0.016;
          box(this.frames, edge, foot, -recess, 0.14, lintel - foot, 0.23);
          box(this.mullions, edge, foot, 0.123 - recess, 0.072, lintel - foot, 0.046);
        }
        continue;
      }
      // Flare the entrance out from paired doors to the arcade.
      // A deep bronze soffit closes the whole pocket, right back to
      // the fanlight, with one uninterrupted light over the threshold.
      const jamb = 1.24, door = jamb - 0.063, back = 1.74;
      const mouth = pane * 0.83, flank = bay / 2 - mouth;
      const soffit = gallery - 1.3;
      const bars = [[head, 0.088, 0.16], [0, 0.16, 0.16]];
      // The lintel spans the fixed sidelights. Behind it the ceiling
      // follows the splayed glass and rises towards the fanlight.
      const underside = soffit - 0.18, lift = 0.13;
      hallEntrance(this, x + mid * c, base, z - mid * s, turn, { jamb, mouth, back, underside, lift, head });
      box(this.frames, mid, underside, 0.1, bay, 0.26, 0.48);
      box(this.frames, mid, underside + 0.035, 0.36, bay, 0.095, 0.09);
      box(this.frames, mid, underside + lift - 0.09, -back, jamb * 2, 0.15, 0.19);
      box(this.frames, mid, head, -back, jamb * 2, 0.16, 0.27);
      for (const side of [-1, 1]) {
        const edge = mid + side * jamb;
        const leaf = mid + side * door / 2;
        const outer = mid + side * mouth;
        light(outer + side * flank / 2, flank, 0, 0, 0, underside, bars);
        const cheek = light((edge + outer) / 2, mouth - jamb, side > 0 ? -back : 0, side > 0 ? 0 : -back,
          0, underside, bars);
        // Raise only the top corner at the jamb, leaving the mouth level.
        cheek.attributes.position.setY(side > 0 ? 0 : 1, base + underside + lift);
        box(this.frames, outer, 0, 0, 0.125, soffit, 0.22);
        box(this.mullions, outer, 0, 0.13, 0.086, underside, 0.064);
        box(this.frames, edge, 0, -back, 0.14, soffit + lift, 0.19);
        clear(leaf, -back, door, head);
        box(this.frames, leaf, 0.04, -back, door, 0.22, 0.15);
        const pull = mid + side * 0.139;
        this.bowedPull(x + pull * c - back * s, base, z - pull * s - back * c, turn, side);
        // Fold the lower rail up over the foot of each glass leaf.
        box(this.bands, leaf, 0.085, 0.087 - back, door - 0.085, 0.248, 0.03);
        box(this.frames, leaf, 0.333, 0.078 - back, door - 0.06, 0.034, 0.061);
      }
      clear(mid, -back, jamb * 2, underside + lift - head, head);
      box(this.bands, mid, soffit, -0.38, bay, gallery - soffit - 0.35, 0.34);
    }
  }

  build(group, hall, bearing) {
    const glass = this.glass.mesh(glazing(hall), 'Foyer glazing');
    glass.castShadow = false;
    group.add(glass, this.frames.mesh(hall ? galleryMetal() : bronze(), 'Window frames'), this.bands.mesh(granite(), 'Gallery and door hoods'), this.light.mesh(foyerLight(), 'Entry lights'));
    if (!this.mullions.empty) group.add(this.mullions.mesh(aluminium(), 'Hall curtain wall caps'));
    const doors = this.doors.empty ? null : this.doors.mesh(entranceGlass(null, hall), 'Recessed lobby glazing');
    if (doors) {
      doors.castShadow = false;
      group.add(doors);
    }
    return (envMap) => {
      glass.material = glazing(hall, envMap, bearing);
      if (doors) doors.material = entranceGlass(envMap, hall);
    };
  }
}
