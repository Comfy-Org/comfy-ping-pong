import * as THREE from 'three';
import { bronze, foyerLight, glazing, granite } from '../materials.js';
import { Parts } from './parts.js';

/** The two buildings share a curtain wall. Each run faces local +Z and
 * spans one or more structural bays, with a double door at selected bays. */
export class Facade {
  frames = new Parts();
  glass = new Parts();
  bands = new Parts();
  light = new Parts();

  run(x, base, z, turn, width, height, bays, entrance) {
    const bay = width / bays;
    const c = Math.cos(turn), s = Math.sin(turn);
    const box = (parts, u, y, offset, w, h, d) =>
      parts.box(w, h, d, x + u * c + offset * s, base + y, z - u * s + offset * c, turn);
    const pane = new THREE.PlaneGeometry(width, height);
    const uv = pane.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * bays);
    this.glass.add(pane, x, base + height / 2, z, turn);
    for (const y of [0.31, 0.71]) box(this.frames, 0, height * y, 0.05, width, 0.12, 0.16);
    box(this.bands, 0, height * 0.29, 0.1, width, 0.29, 0.28);
    // Deeper box mullions and a bright outer cap catch the low sun.
    const panes = Math.max(2, Math.round(bay / 1.8));
    box(this.frames, width / 2, 0, 0.09, 0.2, height, 0.35);
    for (let i = 0; i < bays; i++) {
      const u = -width / 2 + i * bay;
      const doors = entrance(i);
      box(this.frames, u, 0, 0.22, 0.115, height, 0.31);
      box(this.bands, u + bay / 2, height - 0.42, 0.11, bay, 0.42, 0.26);
      for (let j = 0; j < panes; j++) {
        const start = doors && Math.abs(j / panes - 0.5) * bay < 1.45 ? 3.2 : 0;
        box(this.frames, u + j * bay / panes, start, 0.05, j ? 0.09 : 0.19, height - start, j ? 0.18 : 0.35);
      }
      if (!doors) {
        box(this.bands, u + bay / 2, 0, 0.04, bay, 0.32, 0.22);
        continue;
      }
      const mid = u + bay / 2;
      box(this.bands, mid, 3.2, 0.75, bay, 0.33, 1.65);
      box(this.light, mid, 3.22, 1.59, bay - 0.18, 0.09, 0.05);
      for (const side of [-1, 1]) {
        box(this.frames, mid + side * 0.7, 0.05, 0.13, 1.32, 0.18, 0.22);
        box(this.frames, mid + side * 1.38, 0, 0.25, 0.16, 3.2, 0.48);
        box(this.light, mid + side * 0.16, 0.88, 0.28, 0.045, 0.73, 0.05);
      }
      box(this.frames, mid, 0, 0.1, 0.1, 3.2, 0.18);
      box(this.frames, mid, 2.65, 0.16, 2.8, 0.13, 0.26);
    }
  }

  build(group, hall) {
    const glass = this.glass.mesh(glazing(hall), 'Foyer glazing');
    glass.castShadow = !hall;
    group.add(glass, this.frames.mesh(bronze(), 'Window frames'), this.bands.mesh(granite(), 'Gallery and door hoods'), this.light.mesh(foyerLight(), 'Entry lights'));
    return (envMap) => { glass.material = glazing(hall, envMap); };
  }
}
