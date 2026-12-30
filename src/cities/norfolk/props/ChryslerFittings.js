import * as THREE from 'three';
import { buildBenches, indexedSection } from './BenchFittings.js';

const LEG = 0.91, LENGTH = 2.36, FEET = [-0.175, 0.214];

function hardware() {
  const iron = [], brass = [];
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  // A single bent strap returns into the seat at the nose. The open
  // sides leave a clear view through to the stonework behind the bench.
  const arm = new THREE.Shape();
  arm.moveTo(-0.232, 0.65);
  arm.lineTo(0.094, 0.65);
  arm.quadraticCurveTo(0.184, 0.65, 0.184, 0.56);
  arm.lineTo(0.184, 0.445);
  arm.lineTo(0.223, 0.445);
  arm.lineTo(0.223, 0.56);
  arm.quadraticCurveTo(0.223, 0.692, 0.094, 0.692);
  arm.lineTo(-0.232, 0.692);
  arm.closePath();
  const leg = new THREE.Shape([
    [-0.21, 0.03], [-0.124, 0.352], [-0.25, 0.352], [-0.339, 0.88],
    [-0.285, 0.88], [-0.2, 0.394], [0.262, 0.414], [0.262, 0.355],
    [0.176, 0.355], [0.25, 0.03], [0.179, 0.03], [0.092, 0.35],
    [-0.042, 0.35], [-0.14, 0.03],
  ].map(([z, y]) => new THREE.Vector2(z, y)));
  const support = indexedSection(leg, 0.09);
  const armrest = indexedSection(arm, 0.068);
  for (const x of [-LEG, LEG]) {
    iron.push(support.clone().translate(x, 0, 0), armrest.clone().translate(x, 0, 0));
    iron.push(box(0.094, 0.016, 0.082, x, 0.462, 0.203));
    brass.push(box(0.07, 0.012, 0.312, x, 0.697, -0.058));
  }
  iron.push(box(2 * LEG, 0.075, 0.075, 0, 0.35, 0.035));
  // The indexed straps and boxes already share every reusable corner.
  return { iron, brass, frameLOD: false };
}

// Share one set of castings and boards across both gardens and the two
// stair returns. Each site is measured from the original walk edge.
export function buildChryslerBenches(sites, shadows) {
  const placements = sites.map(([x, edge, side]) => ({
    x, y: 0, z: edge - side * 0.34, turn: side > 0 ? 0 : Math.PI,
  }));
  return buildBenches('Chrysler Hall benches', placements, shadows, { length: LENGTH, leg: LEG, feet: FEET }, hardware());
}
