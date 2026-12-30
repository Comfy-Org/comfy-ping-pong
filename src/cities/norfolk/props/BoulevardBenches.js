import * as THREE from 'three';
import { buildBenches, indexedSection } from './BenchFittings.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { STREET } from '../landmarks/Podium.js';
import { strips } from '../plan.js';

const length = 1.86, leg = 0.76, feet = [-0.22, 0.215];

// A swept cast frame under the boards, with a continuous loop from
// the back rail to the front of the seat. The feet meet the anchor
// plates and the two brass pins share the axis of the cross rail.
function frames() {
  const iron = [], brass = [];
  const frame = new THREE.Shape();
  frame.moveTo(-0.26, 0.03);
  frame.lineTo(-0.216, 0.37);
  frame.lineTo(-0.35, 0.88);
  frame.lineTo(-0.29, 0.88);
  frame.lineTo(-0.2, 0.39);
  frame.lineTo(0.26, 0.41);
  frame.lineTo(0.26, 0.35);
  frame.quadraticCurveTo(0.17, 0.27, 0.255, 0.03);
  frame.lineTo(0.175, 0.03);
  frame.bezierCurveTo(0.1, 0.426, -0.125, 0.408, -0.18, 0.03);
  frame.closePath();
  const rest = new THREE.Shape();
  rest.moveTo(-0.245, 0.681);
  rest.bezierCurveTo(-0.06, 0.68, 0.29, 0.756, 0.22, 0.56);
  rest.lineTo(0.17, 0.444);
  rest.lineTo(0.103, 0.444);
  rest.lineTo(0.158, 0.574);
  rest.bezierCurveTo(0.192, 0.678, -0.1, 0.624, -0.245, 0.626);
  rest.closePath();
  const pin = (r, width, x) => new THREE.CylinderGeometry(r, r, width, 12)
    .rotateZ(Math.PI / 2).translate(x, 0.346, 0);
  iron.push(pin(0.031, 2 * leg, 0));
  const support = indexedSection(frame, 0.084);
  const armrest = indexedSection(rest, 0.069);
  for (const x of [-leg, leg]) {
    iron.push(support.clone().translate(x, 0, 0), armrest.clone().translate(x, 0, 0),
      pin(0.05, 0.1, x));
    brass.push(pin(0.025, 0.114, x));
  }
  return { iron, brass };
}

// Continue the through walk's slab joints into the bay. Turn the
// brick and granite border around three sides, sharing the fourth
// with the walk. The back row carries all four bench feet.
function seatBay(slabs, point, pitch) {
  const row = 1.1, trim = 0.3;
  const vertex = (u, d, s, t, light, y) => {
    const [x, z] = point(u, d);
    return [x, y, z, s, t, light];
  };
  for (let i = -2; i < 2; i++) {
    const start = i * pitch, mid = start + pitch / 2, end = start + pitch;
    slabs.flag(vertex, start, end, row, -1, i % 2 ? 0.94 : 0.99);
    slabs.flag(vertex, start, mid, row, 1, 0.83);
    slabs.flag(vertex, mid, end, row, 1, 0.87);
  }
  const back = (t, d, ...args) => vertex(t - 2 * pitch, d, ...args);
  slabs.edging(back, row, row + trim, 1, 4, pitch);
  for (const side of [-1, 1]) {
    const turn = (t, d, ...args) => vertex(side * 2 * pitch + d, row + trim - t, ...args);
    slabs.edging(turn, 0, trim, side, 1, 2 * row + trim);
  }
}

export function boulevardBenches(paths, slabs, shadows) {
  const walk = paths.find(p => p.id === 400696230);
  const sites = [], colliders = [];
  // East of Saint Pauls between Brambleton and Bute. Each straight
  // run starts just before the first tree. Centre the seat between
  // the first pair of grates, facing back across the public walk.
  for (const i of [10, 9, 8]) {
    const line = edgeFrame(walk.pts[i], walk.pts[i - 1]);
    const pitch = line.length / Math.round(line.length / 2.1);
    const centre = Math.round(14.4 / pitch) * pitch;
    const depth = walk.width / 2 + 1.1;
    seatBay(slabs, (u, d) => line.point(centre + u, depth + d), pitch);
    const at = (u, v) => line.point(centre + u, depth + 0.55 - v);
    const [x, z] = at(0, 0), [a, b] = at(1, 0);
    sites.push({ x, y: STREET, z, turn: Math.atan2(z - b, a - x) });
    const half = length / 2;
    colliders.push(...strips([at(-half, -0.35), at(half, -0.35), at(half, 0.29), at(-half, 0.29)],
      { step: 0.18, name: 'bench' }));
  }
  const group = buildBenches('Saint Pauls sidewalk benches', sites, shadows, { length, leg, feet }, frames());
  return { group, colliders };
}
