import * as THREE from 'three';
import { flagCloth, flagColors, FRONTAGE } from '../materials.js';
import { Parts } from './parts.js';

// Both rail centres and the returns of the sewn sleeves use this axis.
const standOff = 0.064, sleeve = 0.036;

function bannerRail({ fins, metal }, at, turn, chord, y) {
  const rod = (r, length) => new THREE.CylinderGeometry(r, r, length, 12).rotateZ(Math.PI / 2);
  metal.add(rod(0.031, chord - 0.14), ...at(0, y, standOff), turn);
  for (const sign of [-1, 1]) {
    // The shoe starts inside the fin. The collar stops short of
    // the fabric, leaving a little of the round rail exposed.
    const u = sign * (chord / 2 - 0.073);
    fins.box(0.081, 0.132, 0.066, ...at(u, y - 0.066, -0.093), turn);
    metal.box(0.044, 0.075, 0.129, ...at(u, y - 0.0375, -0.001), turn);
    fins.add(rod(0.052, 0.06), ...at(u, y, standOff), turn);
    metal.add(rod(0.046, 0.014), ...at(u - sign * 0.036, y, standOff), turn);
  }
}

// Three pairs of hangings face the reflecting pool. Each pair shares
// a wave across the centre mullion. The cloth fits between the fins,
// on short rails held off the glass at the sill and transom.
export function arenaBanners(group, parts, cx, cz, radius, axis, step, panes, sill, transom) {
  const cloth = new Parts();
  const arc = step / panes;
  const chord = 2 * radius * Math.sin(arc / 2);
  const width = chord - 0.29;
  const bottom = sill + 0.16, top = transom - 0.17;
  const height = top - bottom;

  for (let bay = -1; bay <= 1; bay++) {
    for (const side of [-1, 1]) {
      const a = axis + bay * step + side * arc / 2;
      const turn = Math.PI / 2 - a;
      const x = cx + radius * Math.cos(a), z = cz + radius * Math.sin(a);
      const at = (u, y, d) => [x + u * Math.sin(a) + d * Math.cos(a), y, z - u * Math.cos(a) + d * Math.sin(a)];
      for (const y of [bottom, top]) bannerRail(parts, at, turn, chord, y);
      cloth.add(hanging(width, height, chord, bay, side), ...at(0, bottom, standOff), turn);
    }
  }
  group.add(cloth.mesh(flagCloth(), 'Arena gallery hangings'));
}

// Form the pattern from strips with shared boundaries. Double the
// vertices at each colour change so the woven edges stay sharp.
function hanging(width, height, chord, bay, side) {
  const { studioPaint, lintel, slate, officeGlass } = FRONTAGE;
  const [, blue, gold, , sand] = flagColors;
  const bands = [slate, studioPaint[0], blue, lintel, studioPaint[0], sand, gold, officeGlass[0], slate];
  const positions = [], colors = [], indices = [];
  const tones = bands.map(tone => new THREE.Color(tone));
  // Sweep each straight sleeve in one span. Only the billowing field
  // needs the finer grid across the width of the banner.
  function strip(columns, draw) {
    let previous = 0;
    columns.forEach((x, i) => {
      const start = positions.length / 3, stride = start - previous;
      previous = start;
      draw(x, i, (y, depth, tone, light, join = true) => {
        const j = positions.length / 3;
        positions.push(x - width / 2, y, depth);
        colors.push(tone.r * light, tone.g * light, tone.b * light);
        if (i && j > start && join) indices.push(j - stride - 1, j - 1, j, j - stride - 1, j, j - stride);
      });
    });
  }
  const seam = 0.09;
  const pocket = [[seam, sleeve - 0.004, 0.64], [0.026, -sleeve, 0.7]];
  for (let j = -6; j <= 0; j++) {
    const angle = j * Math.PI / 6;
    pocket.push([sleeve * Math.sin(angle), sleeve * Math.cos(angle), 0.82]);
  }
  pocket.push([0.076, sleeve, 1.08], [seam, sleeve - 0.003, 0.58]);
  for (const top of [false, true]) {
    const rows = top ? pocket.slice().reverse() : pocket;
    strip([0, width], (x, i, vertex) => {
      for (const [y, depth, light] of rows) vertex(top ? height - y : y, depth, tones[0], light);
    });
  }

  // Extra stations keep the folded side hems narrow.
  const columns = [0, 0.009, 0.024, 0.031];
  for (let i = 1; i < 32; i++) columns.push(width * i / 32);
  columns.push(width - 0.031, width - 0.024, width - 0.009, width);
  strip(columns, (x, i, vertex) => {
    const u = x / width, edge = Math.min(i, columns.length - 1 - i);
    // Continue the wave through the gap occupied by the centre post.
    const phase = (x - width / 2 - side * chord / 2) * 2.34 / chord + bay * 0.88;
    const wave = Math.sin(phase), crest = Math.sin(phase + 1.38);
    const cuts = [0.044, 0.17 + 0.067 * wave, 0.287 + 0.095 * crest,
      0.309 + 0.095 * crest, 0.47 + 0.108 * wave, 0.5 + 0.108 * wave,
      0.64 + 0.14 * Math.sin(phase - 0.74), 0.86];
    // Pin the cloth at the stitched seams. Let the free edges curl
    // back between them, staggering the creases on the two halves.
    const hem = edge === 0 ? -0.013 : edge < 3 ? 0.005 : 0;
    const shade = edge === 0 ? 0.58 : edge < 3 ? 0.78 : 1;
    const surface = (v, tone, join) => {
      const bow = Math.sin(Math.PI * (v * height - seam) / (height - 2 * seam));
      const fold = Math.sin(6 * Math.PI * u + side * 1.42 * v + bay);
      const ripple = Math.sin(13 * Math.PI * u - 2.9 * v + side);
      const d = sleeve + bow * (0.083 + 0.038 * fold + 0.011 * ripple + hem);
      vertex(v * height, d, tone, shade * (0.93 + 0.14 * fold + 0.09 * bow), join);
    };
    vertex(seam, sleeve - 0.003, tones[0], 0.58);
    cuts.forEach((v, k) => {
      surface(v, tones[k], true);
      surface(v, tones[k + 1], false);
    });
    vertex(height - seam, sleeve - 0.003, tones[0], 0.58);
  });
  const g = new THREE.BufferGeometry();
  g.setIndex(indices);
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
