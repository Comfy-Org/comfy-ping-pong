import * as THREE from 'three';
import { bronze, foyerLight, glazing, granite } from '../materials.js';
import { Parts } from './parts.js';

/** Shared curtain wall batches. Chrysler Hall uses straight runs facing
 * local +Z. The arena builds the same layers around a circular gallery. */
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
    // Three tall lights per structural bay above the dress circle.
    // Each plate samples its own strip of the reflected skyline.
    const panes = 3;
    const pane = new THREE.PlaneGeometry(width, height);
    const uv = pane.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * bays * panes / 8);
    this.glass.add(pane, x, base + height / 2, z, turn);
    for (const y of [0.31, 0.46, 0.72, 0.925]) box(this.bands, 0, height * y, 0.05, width, 0.092, 0.16);
    box(this.bands, 0, height * 0.29, 0.1, width, 0.29, 0.28);
    box(this.bands, width / 2, 0, 0.09, 0.2, height, 0.35);
    for (let i = 0; i < bays; i++) {
      const u = -width / 2 + i * bay;
      const doors = entrance(i);
      box(this.bands, u, 0, 0.12, 0.17, height, 0.36);
      box(this.bands, u + bay / 2, height - 0.42, 0.11, bay, 0.42, 0.26);
      for (let j = 1; j < panes; j++) {
        const start = doors && Math.abs(j / panes - 0.5) * bay < 1.45 ? 3.2 : 0;
        box(this.bands, u + j * bay / panes, start, 0.08, 0.098, height - start, 0.22);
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
    glass.castShadow = false;
    group.add(glass, this.frames.mesh(bronze(), 'Window frames'), this.bands.mesh(granite(), 'Gallery and door hoods'), this.light.mesh(foyerLight(), 'Entry lights'));
    return (envMap) => { glass.material = glazing(hall, envMap); };
  }
}
