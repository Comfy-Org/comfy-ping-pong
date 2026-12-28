import * as THREE from 'three';
import { flagCloth, flagColors, FRONTAGE } from '../materials.js';
import { Parts } from './parts.js';

// Three pairs of hangings face the reflecting pool. Each pair shares
// a wave across the centre mullion. The cloth fits between the fins,
// on short rails held off the glass at the sill and transom.
export function arenaBanners(group, { fins, metal }, cx, cz, radius, axis, step, panes, sill, transom) {
  const cloth = new Parts();
  const arc = step / panes;
  const chord = 2 * radius * Math.sin(arc / 2);
  const width = chord - 0.24;
  const bottom = sill + 0.16, top = transom - 0.17;
  const height = top - bottom;

  for (let bay = -1; bay <= 1; bay++) {
    for (const side of [-1, 1]) {
      const a = axis + bay * step + side * arc / 2;
      const turn = Math.PI / 2 - a;
      const x = cx + radius * Math.cos(a), z = cz + radius * Math.sin(a);
      const at = (u, y, d) => [x + u * Math.sin(a) + d * Math.cos(a), y, z - u * Math.cos(a) + d * Math.sin(a)];
      for (const y of [bottom, top]) {
        fins.box(chord - 0.09, 0.068, 0.082, ...at(0, y - 0.034, 0.026), turn);
        for (const sign of [-1, 1]) {
          const u = sign * (chord / 2 - 0.095);
          metal.box(0.093, 0.108, 0.28, ...at(u, y - 0.054, -0.073), turn);
        }
      }
      cloth.add(hanging(width, height, bay, side), ...at(0, bottom, 0.07), turn);
    }
  }
  group.add(cloth.mesh(flagCloth(), 'Arena gallery hangings'));
}

// Form the pattern from strips with shared boundaries. Double the
// vertices at each colour change so the woven edges stay sharp.
function hanging(width, height, bay, side) {
  const { studioPaint, lintel, slate, officeGlass } = FRONTAGE;
  const [, blue, gold, , sand] = flagColors;
  const bands = [slate, studioPaint[0], blue, lintel, studioPaint[0], sand, gold, officeGlass[0], slate];
  const columns = 18, positions = [], colors = [], indices = [];
  for (let i = 0; i <= columns; i++) {
    const u = i / columns;
    const phase = (u - (side > 0 ? 1 : 0)) * 2.34 + bay * 0.88;
    const wave = Math.sin(phase), crest = Math.sin(phase + 1.38);
    const cuts = [0, 0.044, 0.17 + 0.067 * wave, 0.287 + 0.095 * crest,
      0.309 + 0.095 * crest, 0.47 + 0.108 * wave, 0.5 + 0.108 * wave,
      0.64 + 0.14 * Math.sin(phase - 0.74), 0.86, 1];
    for (let k = 0; k < bands.length; k++) {
      const color = new THREE.Color(bands[k]);
      const start = positions.length / 3;
      for (const v of [cuts[k], cuts[k + 1]]) {
        const fold = Math.sin(5 * Math.PI * u + 0.74 * v + bay);
        const bow = Math.sin(Math.PI * v);
        const exposure = (i === 0 || i === columns ? 0.7 : 1) * (0.89 + 0.09 * fold + 0.1 * bow);
        positions.push((u - 0.5) * width, v * height, bow * (0.052 + 0.022 * fold));
        colors.push(color.r * exposure, color.g * exposure, color.b * exposure);
      }
      if (i) {
        const prev = start - bands.length * 2;
        indices.push(prev, start, start + 1, prev, start + 1, prev + 1);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
