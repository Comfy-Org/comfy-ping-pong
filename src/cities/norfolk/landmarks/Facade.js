import * as THREE from 'three';
import { aluminium, bronze, galleryMetal, foyerLight, entranceGlass, glazing, granite } from '../materials.js';
import { Parts } from './parts.js';

/** Shared curtain wall batches. Chrysler Hall uses straight runs facing
 * local +Z. The arena builds the same layers around a circular gallery. */
export class Facade {
  frames = new Parts();
  glass = new Parts();
  doors = new Parts();
  bands = new Parts();
  mullions = new Parts();
  light = new Parts();

  // Chrysler Hall's tall panes start at the gallery beam. The street
  // doors use clear glass and sit behind the fixed side lights.
  run(x, base, z, turn, width, height, bays, gallery, opening, projection = 0) {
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
      for (const [y, h, d] of rails) this.frames.box(length, h, d, px, base + y, pz, angle);
      return plate;
    };
    const upper = height - gallery;
    const pool = turn === -Math.PI / 2;
    // A dark recessed head and continuous sill tie the tall lights
    // into the stone wings. The door pockets stay behind this line.
    const upperBox = (parts, u, y, depth, w, h, d) => box(parts, u, y, projection + depth, w, h, d);
    upperBox(this.bands, 0, gallery - 0.35, -projection / 2, width, 0.36, projection + 0.58);
    // At the pool the tall upper lights run right up to the soffit.
    // Only the shallow side galleries have a stepped clerestory.
    const fold = pool ? 0.095 : 0.062;
    const clerestory = pool ? height : gallery + upper * 0.832;
    const transoms = [gallery + 0.254 * upper, gallery + (pool ? 0.63 : 0.605) * upper];
    const levels = [gallery, ...transoms, clerestory];
    upperBox(this.frames, 0, gallery, 0, width, 0.12, 0.36);
    if (!pool) {
      levels.push(height);
      upperBox(this.frames, 0, clerestory - 0.085, -0.14, width, 0.17, 0.52);
      upperBox(this.bands, 0, clerestory, -0.52, width, height - clerestory, 0.18);
    }
    upperBox(this.frames, 0, height - 0.22, pool ? -0.08 : -0.21, width, 0.22, 0.58);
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
        // A narrow bronze nose stands proud of the deep glazing pocket.
        if (j) {
          upperBox(this.frames, u, gallery, -0.104, 0.11, upper, 0.64);
          upperBox(this.frames, u, gallery, 0.218, pool ? 0.105 : 0.157, upper, 0.052);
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
        upperBox(this.bands, mid, gallery, 0.08, 0.095, h, 0.18);
      }
      const entry = opening(i);
      // The box office occupies the central opening on two fronts.
      if (entry === 'counter') continue;
      if (entry === 'window') {
        // Fold the flanking lights into the deep lower arcade. End
        // the bronze sill and lintel on the same plane as the piers.
        const recess = 0.82, head = gallery - 1.16, sill = 0.43;
        const rise = head - sill;
        box(this.bands, mid, head, -recess / 2, bay, gallery - head, recess + 0.3);
        box(this.bands, mid, 0, -recess / 2, bay, sill, recess + 0.24);
        const bars = [[head - 0.83, 0.1, 0.14]];
        light(mid, pane, -recess, -recess, sill, head, bars);
        for (const side of [-1, 1]) {
          const edge = mid + side * pane / 2;
          light(mid + side * pane, pane, side > 0 ? -recess : 0, side > 0 ? 0 : -recess, sill, head, bars);
          box(this.bands, edge, sill, -recess, 0.14, rise, 0.23);
        }
        continue;
      }
      // Flare the entrance out from paired doors to the arcade.
      // A deep bronze soffit closes the whole pocket, right back to
      // the fanlight, with one uninterrupted light over the threshold.
      const jamb = 1.24, door = jamb - 0.063, back = 1.74;
      const mouth = pane * 0.83, flank = bay / 2 - mouth;
      const head = 2.62, soffit = gallery - 1.3;
      const bars = [[head, 0.088, 0.16], [0, 0.16, 0.16]];
      box(this.frames, mid, soffit - 0.18, (0.66 - back) / 2, bay, 0.18, back + 0.84);
      box(this.frames, mid, head, -back, jamb * 2, 0.16, 0.27);
      box(this.light, mid, soffit - 0.21, -0.48, mouth * 2, 0.045, 0.12);
      for (const side of [-1, 1]) {
        const edge = mid + side * jamb;
        const leaf = mid + side * door / 2;
        const outer = mid + side * mouth;
        light(outer + side * flank / 2, flank, 0, 0, 0, soffit - 0.18, bars);
        light((edge + outer) / 2, mouth - jamb, side > 0 ? -back : 0, side > 0 ? 0 : -back,
          0, soffit - 0.18, bars);
        box(this.frames, outer, 0, 0, 0.125, soffit, 0.22);
        box(this.mullions, outer, 0, 0.13, 0.086, soffit - 0.18, 0.064);
        box(this.frames, edge, 0, -back, 0.14, soffit, 0.19);
        clear(leaf, -back, door, head);
        box(this.frames, leaf, 0.04, -back, door, 0.22, 0.15);
        box(this.frames, mid + side * 0.17, 0.79, 0.13 - back, 0.053, 0.96, 0.115);
      }
      clear(mid, -back, jamb * 2, soffit - head - 0.18, head);
      box(this.frames, mid, 0, -back, 0.115, head, 0.19);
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
