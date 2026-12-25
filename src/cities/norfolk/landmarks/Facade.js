import * as THREE from 'three';
import { bronze, foyerLight, entranceGlass, glazing, granite } from '../materials.js';
import { Parts } from './parts.js';

/** Shared curtain wall batches. Chrysler Hall uses straight runs facing
 * local +Z. The arena builds the same layers around a circular gallery. */
export class Facade {
  frames = new Parts();
  glass = new Parts();
  doors = new Parts();
  bands = new Parts();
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
    const upper = height - gallery;
    // Above the recessed side entrances the glass comes forward
    // to the stone returns. On the pool front it stays behind the
    // full-depth gallery. Keep both grids on the same pier centres.
    const upperBox = (parts, u, y, depth, w, h, d) => box(parts, u, y, projection + depth, w, h, d);
    upperBox(this.bands, 0, gallery - 0.35, -projection / 2, width, 0.36, projection + 0.58);
    upperBox(this.bands, 0, height - 0.38, 0, width, 0.38, 0.52);
    upperBox(this.bands, 0, height - 1.01, 0.014, width, 0.63, 0.16);
    for (const t of [0.254, 0.605, 0.907]) {
      upperBox(this.frames, 0, gallery + t * upper, 0.043, width, 0.069, 0.241);
    }
    for (let i = 0; i <= bays; i++) {
      const left = -width / 2 + i * bay, mid = left + bay / 2;
      box(this.bands, left, 0, 0.1, 0.18, gallery, 0.42);
      upperBox(this.bands, left, gallery, 0.1, 0.18, upper, 0.42);
      if (i === bays) break;
      for (let j = 0; j < 3; j++) {
        // Recess the outer panes into bronze-lined jambs. The deeper
        // vertical caps run in front of both horizontal transoms.
        const u = left + j * pane, depth = projection - (j === 1 ? 0 : 0.104);
        const plate = new THREE.PlaneGeometry(pane, upper);
        const uv = plate.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setX(k, (3 * i + j + uv.getX(k)) / 8);
        this.glass.add(plate, x + (u + pane / 2) * c + depth * s, base + gallery + upper / 2,
          z - (u + pane / 2) * s + depth * c, turn);
        if (j) {
          upperBox(this.bands, u, gallery, 0.01, 0.14, upper, 0.36);
          upperBox(this.frames, u, gallery, 0.211, 0.087, upper, 0.054);
        }
      }
      // Doors onto the dress circle sit in the centre light of
      // each end bay on the five-bay elevation facing the pool.
      if (bays === 5 && (i === 0 || i === bays - 1)) {
        const h = 0.254 * upper;
        box(this.bands, mid, gallery + h - 0.08, 0.122, pane, 0.18, 0.27);
        for (const side of [-1, 1]) {
          box(this.frames, mid + side * pane * 0.25, gallery, 0.08, pane / 2, 0.23, 0.16);
          box(this.frames, mid + side * 0.14, gallery + 0.85, 0.154, 0.047, 0.7, 0.11);
        }
        box(this.bands, mid, gallery, 0.08, 0.095, h, 0.18);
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
        clear(mid, -recess, pane, rise, sill);
        for (const side of [-1, 1]) {
          const edge = mid + side * pane / 2;
          const length = Math.hypot(pane, recess);
          const angle = turn - side * Math.atan2(recess, pane);
          const px = x + (mid + side * pane) * c - recess * s / 2;
          const pz = z - (mid + side * pane) * s - recess * c / 2;
          this.doors.add(new THREE.PlaneGeometry(length, rise), px, base + sill + rise / 2, pz, angle);
          this.frames.box(length, 0.1, 0.14, px, base + head - 0.83, pz, angle);
          box(this.bands, edge, sill, -recess, 0.14, rise, 0.23);
        }
        box(this.frames, mid, head - 0.83, -recess, pane, 0.1, 0.14);
        continue;
      }
      // The middle third of each entrance folds back into a glazed
      // vestibule. Turn the fixed panes into the pocket, so the jambs
      // read in profile on the walk as well as head-on from the pool.
      const jamb = pane / 2, door = jamb - 0.063, back = 1.04;
      const head = 2.62, soffit = gallery - 1.3;
      box(this.bands, mid, soffit - 0.18, -0.33, bay, 0.18, 1.98);
      box(this.frames, mid, soffit - 0.17, 0.66, bay, 0.093, 0.058);
      box(this.light, mid, soffit - 0.21, 0.36, pane + 0.3, 0.045, 0.09);
      for (const side of [-1, 1]) {
        const edge = mid + side * jamb;
        const leaf = mid + side * door / 2;
        clear(mid + side * pane, 0, pane, soffit - 0.18);
        box(this.frames, mid + side * pane, 0, 0, pane, 0.15, 0.17);
        box(this.bands, edge, 0, 0, 0.135, soffit, 0.27);
        this.doors.add(new THREE.PlaneGeometry(back, soffit - 0.18),
          x + edge * c - back * s / 2, base + (soffit - 0.18) / 2,
          z - edge * s - back * c / 2, turn - side * Math.PI / 2);
        box(this.frames, edge, head, -back / 2, 0.088, 0.1, back);
        box(this.frames, edge, 0, -back, 0.14, soffit, 0.19);
        clear(leaf, -back, door, head);
        box(this.frames, leaf, 0.04, -back, door, 0.22, 0.15);
        box(this.frames, mid + side * 0.17, 0.79, 0.13 - back, 0.053, 0.96, 0.115);
      }
      clear(mid, -back, pane, soffit - head - 0.18, head);
      box(this.frames, mid, 0, -back, 0.115, head, 0.19);
      box(this.frames, mid, head, -back, pane, 0.125, 0.19);
      box(this.bands, mid, soffit, -0.38, bay, gallery - soffit - 0.35, 0.34);
    }
  }

  build(group, hall, bearing) {
    const glass = this.glass.mesh(glazing(hall), 'Foyer glazing');
    glass.castShadow = false;
    group.add(glass, this.frames.mesh(bronze(), 'Window frames'), this.bands.mesh(granite(), 'Gallery and door hoods'), this.light.mesh(foyerLight(), 'Entry lights'));
    const doors = this.doors.empty ? null : this.doors.mesh(entranceGlass(), 'Recessed lobby glazing');
    if (doors) {
      doors.castShadow = false;
      group.add(doors);
    }
    return (envMap) => {
      glass.material = glazing(hall, envMap, bearing);
      if (doors) doors.material = entranceGlass(envMap);
    };
  }
}
