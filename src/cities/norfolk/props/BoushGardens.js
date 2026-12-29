import { IcosahedronGeometry } from 'three';
import { FRONTAGE as t } from '../materials.js';
import { STREET } from '../landmarks/Podium.js';
import { edgeFrame } from '../landmarks/Frontage.js';
import { plan } from '../plan.js';

// Share the end cuts at every turn. The narrow brick headers roll
// around the verge corners, the longer limestone caps meet on a mitre.
function edging(mass, outline, width, pitch, y, tones) {
  const outer = outline(0), inner = outline(width);
  for (let i = 0; i < outer.length; i++) {
    const j = (i + 1) % outer.length;
    const n = Math.max(1, Math.round(edgeFrame(outer[i], outer[j]).length / pitch));
    const at = (u, v) => outer[i].map((p, k) => {
      const a = p + (outer[j][k] - p) * u;
      const b = inner[i][k] + (inner[j][k] - inner[i][k]) * u;
      return a + (b - a) * v;
    });
    for (let k = 0; k < n; k++) {
      const cut = inset => {
        const gap = inset / pitch, a = (k + gap) / n, b = (k + 1 - gap) / n, d = inset / width;
        return [at(a, d), at(b, d), at(b, 1 - d), at(a, 1 - d)];
      };
      mass.loft(cut(0.002), cut(0.011), y, y + 0.019, tones[(i + k) % tones.length], { cap: true });
    }
  }
}

// The walk stays straight while the curb tapers around the turn
// pocket. Offset the two brick courses from the same rounded ends.
export function abbeyVerge(mass, turf, edge, start, end) {
  const outline = d => {
    const points = [], radius = 0.48, left = -317.96;
    const corner = (cx, z, quadrant) => {
      for (let j = 0; j <= 5; j++) {
        const a = (quadrant + j / 5) * Math.PI / 2;
        const y = z + (radius - d) * Math.sin(a);
        points.push([cx(y) + (radius - d) * Math.cos(a), y]);
      }
    };
    const walk = () => left + radius, curb = z => edge(z) - 0.6 - radius;
    corner(walk, start + radius, 2);
    corner(curb, start + radius, 3);
    for (let z = start + 1; z < end - 0.7; z++) points.push([edge(z) - 0.6 - d, z]);
    corner(curb, end - radius, 0);
    corner(walk, end - radius, 1);
    return points;
  };
  turf.shape(outline(0.08));
  edging(mass, outline, 0.156, 0.181, 0, t.brick);
}

// Scale upright after turning, so the clipped faces stay parallel to
// the walk even as the leaf pattern varies along the row.
function crown(shrubs, x, y, z, w, h, d, angle) {
  shrubs.add(new IcosahedronGeometry(1, 1).rotateY(angle).scale(w, h, d), x, STREET + y, z);
}

function windowBed(mass, shrubs, shadows) {
  const bed = d => [[-336.67 + d, 260.42 + d], [-323.64 - d, 260.42 + d],
    [-323.64 - d, 263.86 - d], [-335.95 + d * 0.414, 263.86 - d], [-336.67 + d, 263.14 - d * 0.414]];
  mass.block(bed(0.035), { top: 0.255, tone: t.roofs[1], roof: t.bronze, edges: false });
  mass.block(bed(0), { base: 0.255, top: 0.32, tone: t.cornice, roof: t.slate, edges: false });
  edging(mass, bed, 0.22, 0.87, 0.32, [t.precast, t.cornice, t.precast]);
  mass.block(bed(0.22), { base: 0.32, top: 0.325, tone: t.bronze, roof: t.bronze, edges: false });
  shadows.pad(-330, STREET, 262.14, 12.59, 3.39, 0, 0.49, 0.61);

  // A dense clipped row below the glass, with smaller shoots along
  // its toe. Return the taller evergreen behind it at the Boush end.
  for (let i = 0; i <= 17; i++) {
    const x = -335.56 + i * 0.645, z = 262.37 + 0.055 * Math.sin(i * 3.6);
    const h = 0.56 + 0.041 * Math.cos(i * 2.6);
    crown(shrubs, x, 0.75, z, 0.59, h, 0.73, i);
    crown(shrubs, x - 0.07, 0.87, z - 0.42, 0.48, h * 0.74, 0.52, i + 1);
    crown(shrubs, x + 0.12, 0.49, z + 0.69, 0.38, 0.26, 0.34, -i);
    shadows.disc(x, STREET + 0.325, z, 0.42, 0.64, 0.58, 12, 0.004);
  }
  for (let i = 0; i < 4; i++) {
    const r = 0.86 - 0.145 * i;
    crown(shrubs, -324.89, 0.85 + i * 0.45, 261.49, r, 0.64, r * 0.95, i * 2.4);
  }
}

// Two low turf strips flank the brick opening opposite the stair.
function verge(mass, turf, shrubs, shadows, start, end) {
  const outline = d => {
    const points = [];
    for (const [x, z, first] of [[-318.32, start + 0.52, 2], [-317.26, start + 0.52, 3],
      [-317.26, end - 0.52, 0], [-318.32, end - 0.52, 1]]) {
      for (let j = 0; j <= 5; j++) {
        const a = (first + j / 5) * Math.PI / 2;
        points.push([x + (0.52 - d) * Math.cos(a), z + (0.52 - d) * Math.sin(a)]);
      }
    }
    return points;
  };
  turf.shape(outline(0.06));
  edging(mass, outline, 0.17, 0.19, 0, t.brick);
  // Small groups at the ends leave the centre open and stop well
  // short of the curb drop and the two crosswalks.
  for (const z of [start + 1.24, end - 1.24]) {
    for (const [u, v, r] of [[-0.22, -0.46, 0.44], [0.18, 0.03, 0.54], [-0.14, 0.52, 0.37]]) {
      crown(shrubs, -317.79 + u, 0.18, z + v, r, 0.74 * r, r, z + u);
    }
    shadows.pad(-317.79, STREET, z, 0.74, 1.12, 0, 0.48, 0.46);
  }
}

// Both mapped crossing heads begin at the same point. Fit two fields
// to one shared edge so neither ramp cuts across the other's flags.
function corner(landings, walk, mass) {
  const south = landings.find(r => r.crossing === 1492978517 && r.at(0, 0)[1] < 270);
  const east = landings.find(r => r.crossing === 1492978519 && r.at(0, 0)[0] < -310);
  const plates = [south, east].map(({ at, length }) => {
    const [x, z] = at(0, 0), [u, v] = at(length, 0);
    return [...at(length - 0.93, 0), Math.atan2(u - x, v - z)];
  });
  const join = south.at(south.length, south.width / 2);
  const west = walk.point(walk.length, -1.2);
  const turn = walk.point(walk.length, join[0] - west[0] - 1.2);
  const sill = [west[0], south.at(south.length, -south.width / 2)[1]];
  const lip = east.at(east.length, east.width / 2), toe = east.at(east.length, -east.width / 2);
  const mix = (a, b, t) => a.map((v, i) => v + t * (b[i] - v));
  const fit = (ramp, a, b, c, d) => {
    const length = edgeFrame(mix(a, b, 0.5), mix(c, d, 0.5)).length;
    ramp.length = length;
    ramp.at = (t, u) => {
      const k = 0.5 + u / ramp.width;
      return mix(mix(a, b, k), mix(c, d, k), t / length);
    };
  };
  fit(south, west, turn, sill, join);
  fit(east, join, turn, toe, lip);

  // The last raised stone ends just before the radius. Continue its
  // bevel as a flush sill up to the east crossing's angled edge.
  const end = d => mix(lip, turn, d / (lip[0] - turn[0]));
  const stone = d => [[-316.15 - d, 264.9], end(d), end(0.34 - d), [-316.49 + d, 264.9]];
  mass.loft(stone(0), stone(0.012), 0, 0.017, t.cornice, { cap: true });
  return plates;
}

function schoolGarden(mass, turf, shrubs, shadows) {
  // Turn the stone headers around the two rounded corners of each
  // lawn. Leave the brick cross aisles through the court clear.
  for (const [left, right, near, far] of [[-288.9, -284.42, 218.15, 231.91],
    [-277.46, -268.88, 223.1, 229.86], [-265.43, -260.95, 223.1, 229.86]]) {
    const outline = inset => {
      const radius = 1.37 - inset;
      const turn = (x, z, sign) => Array.from({ length: 9 }, (_, j) => {
        const a = j * Math.PI / 16;
        return [x + sign * radius * Math.cos(a), z + sign * radius * Math.sin(a)];
      });
      return [...turn(left + 1.37, near + 1.37, -1), [right - inset, near + inset],
        ...turn(right - 1.37, far - 1.37, 1), [left + inset, far - inset]];
    };
    turf.shape(outline(0.08));
    edging(mass, outline, 0.176, 0.61, 0, [t.precast, t.cornice, t.precast]);
    // Low planting follows the long side facing the classroom wing.
    const vertical = left < -280;
    const start = vertical ? near : left, end = vertical ? far : right;
    const count = Math.ceil((end - start - 2.4) / 0.82);
    for (let i = 0; i <= count; i++) {
      const along = start + 1.2 + (end - start - 2.4) * i / count;
      const depth = 0.99 + 0.08 * Math.sin(i * 2.37);
      const [a, b] = vertical ? [right - depth, along] : [along, near + depth];
      const h = 0.41 + 0.08 * Math.cos(i * 2.1);
      crown(shrubs, a, h * 0.76, b, 0.62, h, 0.6, i);
      shadows.disc(a, STREET, b, 0.72, 0.58, 0.59);
    }
  }
}

export function boushGardens({ landings }, mass, turf, shrubs, shadows) {
  schoolGarden(mass, turf, shrubs, shadows);
  windowBed(mass, shrubs, shadows);
  verge(mass, turf, shrubs, shadows, 227, 244.5);
  verge(mass, turf, shrubs, shadows, 253.8, 262.4);

  // Meet the end of the through walk along Boush and the painted
  // drive crossing at the other end of the garden.
  const path = id => plan.paths.find(p => p.id === id).pts;
  const [south, north] = path(400685154);
  const walk = edgeFrame(north, south);
  const [rightEdge] = walk.point(walk.length, -1.2);
  const [east, west] = path(400685153);
  const lip = x => west[1] - 1.2 + (east[1] - west[1]) * (x - west[0]) / (east[0] - west[0]);
  landings.push({ length: rightEdge + 343.54, width: 2.4, at(t, d) {
    const x = -343.54 + t;
    return [x, lip(x) + 1.2 - d];
  } });

  // Four files of flags continue under the canopy to the door sill.
  const left = -342.51, right = -336.94, length = lip(right) - 258.83;
  landings.push({ length, width: right - left, files: 4, at(t, d) {
    const x = (left + right) / 2 + d;
    return [x, 258.83 + (lip(x) - 258.83) * t / length];
  } });
  return corner(landings, walk, mass);
}
