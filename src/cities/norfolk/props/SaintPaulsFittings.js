import * as THREE from 'three';
import { casting, sidewalkFittings } from './Casting.js';
import { rackFoot as foot } from './BoulevardWalk.js';
import { railFoot, flagTop } from './SaintPaulsCrossings.js';
import { FRONTAGE, lampIron, lampBrass, walkMetal } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';

const turn = (profile, steps = 24) =>
  new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), steps);

// A dark backing closes the slots over the recessed stone seat. The
// locking screws sit in the centre web, below the rolled frame edge.
function sidewalkGrate() {
  const { tires, windows, slate, silver } = FRONTAGE;
  const parts = [];
  const strip = (x, z, w, d, height, tint) => {
    const h = height + 0.005;
    parts.push([new THREE.BoxGeometry(w, h, d).translate(x, height - h / 2, z), tint]);
  };
  strip(0, 0, 0.266, 0.266, 0.001, tires);
  for (const s of [-1, 1]) {
    strip(0, s * 0.121, 0.258, 0.016, 0.006, windows[1]);
    strip(s * 0.121, 0, 0.016, 0.226, 0.006, windows[1]);
    strip(0, s * 0.115, 0.226, 0.004, 0.007, windows[2]);
    for (let i = -4; i <= 4; i++) strip(i * 0.025, s * 0.062, 0.013, 0.102, 0.005, slate);
    parts.push([new THREE.CylinderGeometry(0.007, 0.007, 0.002, 6)
      .translate(s * 0.091, 0.005, 0), silver]);
  }
  strip(0, 0, 0.226, 0.022, 0.004, windows[0]);
  return casting(parts, { keepIndex: true });
}

// Open-sided rain hood. Recess the liner behind the vertical bars so
// the slots and the throat stay dark even on the sunny side of the road.
function litterBasket() {
  const iron = lampIron().color, brass = lampBrass().color;
  const { tires, windows, slate } = FRONTAGE;
  const parts = [
    [turn([[0.279, 0], [0.279, 0.035], [0.248, 0.06], [0.248, 0.095],
      [0.301, 0.106], [0.301, 0.148], [0.272, 0.158]]), iron],
    [turn([[0.27, 0.145], [0.27, 0.688], [0.209, 0.711], [0.209, 0.54], [0, 0.54]]), tires],
    [turn([[0.275, 0.665], [0.307, 0.681], [0.307, 0.735],
      [0.29, 0.748], [0.21, 0.748], [0.201, 0.739], [0.201, 0.692]]), iron],
    [turn([[0.308, 0.706], [0.308, 0.717]]), brass],
    [turn([[0, 0.924], [0.321, 0.924], [0.321, 0.955], [0.306, 0.966],
      [0.265, 0.999], [0.19, 1.024], [0.09, 1.036], [0, 1.04]]), iron],
    [turn([[0.322, 0.938], [0.322, 0.95]]), windows[1]],
  ];
  // Rolled hoops hold the staves proud of the liner. The lower
  // cast shoe turns out into the stone pad, with four anchor lugs.
  for (const h of [0.198, 0.625]) {
    parts.push([turn([[0.292, h - 0.025], [0.31, h - 0.018],
      [0.31, h + 0.018], [0.292, h + 0.025]]), windows[2]]);
    parts.push([turn([[0.311, h - 0.004], [0.311, h + 0.004]]), brass]);
  }
  for (let i = 0; i < 24; i++) {
    const angle = i * Math.PI / 12;
    const bar = (w, h, d, y, r, color) => {
      parts.push([new THREE.BoxGeometry(w, h, d).translate(0, y, r).rotateY(angle), color]);
    };
    bar(0.049, 0.54, 0.024, 0.412, 0.283, i % 3 ? iron : windows[2]);
    if (i % 6 === 0) {
      bar(0.098, 0.028, 0.082, 0.014, 0.276, iron);
      parts.push([new THREE.CylinderGeometry(0.017, 0.019, 0.018, 6)
        .translate(0, 0.037, 0.296).rotateY(angle), windows[1]]);
      bar(0.048, 0.19, 0.036, 0.837, 0.267, slate);
      bar(0.064, 0.023, 0.05, 0.76, 0.267, windows[2]);
      parts.push([new THREE.SphereGeometry(0.012, 8, 5).translate(0, 0.889, 0.284).rotateY(angle), brass]);
    }
  }
  return casting(parts, { keepIndex: true });
}

// One continuous bent tube with sleeves at the locking points. Make
// the two bends tangent to the uprights and the flat crown.
function cycleStand() {
  const iron = lampIron().color, brass = lampBrass().color;
  const radius = 0.16, shoulder = 0.695;
  const path = new THREE.CurvePath();
  const line = (x, y, u, v) => path.add(new THREE.LineCurve3(new THREE.Vector3(x, y, 0), new THREE.Vector3(u, v, 0)));
  const bend = side => {
    const x = side * (foot - radius);
    const curve = new THREE.CubicBezierCurve3(
      new THREE.Vector3(side * foot, shoulder, 0),
      new THREE.Vector3(side * foot, shoulder + radius * 0.5523, 0),
      new THREE.Vector3(x + side * radius * 0.5523, shoulder + radius, 0),
      new THREE.Vector3(x, shoulder + radius, 0));
    if (side > 0) return new THREE.CubicBezierCurve3(curve.v3, curve.v2, curve.v1, curve.v0);
    return curve;
  };
  line(-foot, 0.04, -foot, shoulder);
  path.add(bend(-1));
  line(radius - foot, shoulder + radius, foot - radius, shoulder + radius);
  path.add(bend(1));
  line(foot, shoulder, foot, 0.04);
  const parts = [[new THREE.TubeGeometry(path, 48, 0.035, 12, false), iron]];
  // Bow the lower locking rail under the crown. Both ends enter
  // the sleeves, keeping the clear opening above the rail usable.
  const brace = new THREE.CubicBezierCurve3(
    new THREE.Vector3(-foot, 0.48, 0), new THREE.Vector3(-0.17, 0.29, 0),
    new THREE.Vector3(0.17, 0.29, 0), new THREE.Vector3(foot, 0.48, 0));
  parts.push([new THREE.TubeGeometry(brace, 20, 0.026, 10, false), iron]);
  for (const side of [-1, 1]) {
    const x = side * foot;
    parts.push([turn([[0.116, 0], [0.116, 0.022], [0.106, 0.03], [0.061, 0.03],
      [0.052, 0.043], [0.052, 0.085], [0.039, 0.099], [0.033, 0.099]], 16).translate(x, 0, 0), iron]);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      parts.push([new THREE.CylinderGeometry(0.014, 0.014, 0.014, 6)
        .translate(x + 0.084 * Math.cos(a), 0.037, 0.084 * Math.sin(a)), FRONTAGE.silver]);
    }
    parts.push([turn([[0.035, 0.385], [0.04, 0.391], [0.04, 0.58], [0.035, 0.586]], 12)
      .translate(x, 0, 0), FRONTAGE.windows[1]]);
    for (const y of [0.394, 0.572]) {
      parts.push([new THREE.CylinderGeometry(0.041, 0.041, 0.012, 12, 1, true)
        .translate(x, y, 0), brass]);
    }
  }
  return casting(parts, { keepIndex: true });
}

// Short double rails sit on the fan paving behind the straight kerb.
// The posts straddle the marker collar even on the narrow Bute island.
function refugeRail() {
  const { slate, silver, tires, theatreBlock } = FRONTAGE;
  const parts = [];
  const bend = 0.115, shoulder = 0.91;
  const bar = (half, y, radius) => parts.push([
    new THREE.CylinderGeometry(radius, radius, half * 2, 10, 1, true)
      .rotateZ(Math.PI / 2).translate(0, y, 0), slate,
  ]);
  bar(railFoot - bend, shoulder + bend, 0.036);
  bar(railFoot, 0.32, 0.024);
  bar(railFoot, 0.81, 0.024);
  for (const side of [-1, 1]) {
    const x = side * railFoot;
    const elbow = new THREE.TorusGeometry(bend, 0.036, 10, 6, Math.PI / 2);
    if (side < 0) elbow.rotateY(Math.PI);
    parts.push([elbow.translate(x - side * bend, shoulder, 0), slate]);
    // A flared shoe beds into the flags. Reflective cuffs sit just
    // below the swept return, clear of the top tie.
    const sleeve = (profile, tone) => parts.push([new THREE.LatheGeometry(
      profile.map(([r, h]) => new THREE.Vector2(r, h)), 12).translate(x, 0, 0), tone]);
    sleeve([[0.11, -0.006], [0.11, 0.018], [0.098, 0.029], [0.062, 0.029],
      [0.049, 0.056], [0.049, 0.102], [0.036, 0.114], [0.036, shoulder]], slate);
    sleeve([[0.05, 0.075], [0.05, 0.093]], silver);
    sleeve([[0.037, 0.846], [0.037, 0.899]], theatreBlock);
    for (const sign of [-1, 1]) {
      parts.push([new THREE.CylinderGeometry(0.013, 0.015, 0.012, 6)
        .translate(x + sign * 0.08, 0.035, 0), silver]);
    }
    // Pair the narrow pickets in each half of the frame.
    for (const centre of [0.21, 0.63]) for (const offset of [-0.045, 0.045]) {
      parts.push([new THREE.BoxGeometry(0.019, 0.49, 0.026)
        .translate(side * (centre + offset), 0.565, 0), tires]);
    }
  }
  return casting(parts, { keepIndex: true }).translate(0, flagTop, 0);
}

export function saintPaulsFittings({ racks, baskets, grates, rails }) {
  const group = sidewalkFittings('Saint Pauls sidewalk fittings', STREET, [
    [racks, cycleStand(), walkMetal(), 'Saint Pauls bicycle stands'],
    // The indexed basket already shares every matching corner by the far tier.
    [baskets, litterBasket(), walkMetal(), 'Saint Pauls litter baskets', 'far'],
    [grates, sidewalkGrate(), walkMetal(), 'Saint Pauls sidewalk drains'],
    [rails, refugeRail(), walkMetal(), 'Saint Pauls refuge rails'],
  ]);
  return { group };
}
