import * as THREE from 'three';

// The pool-facing dress circle has paired metal chairs and small round
// tables just behind the guard. Build the bent frames once in seat space.
function chairFrame() {
  const tube = (path, segments, radius) => {
    const curve = new THREE.CatmullRomCurve3(path.map(p => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, segments, radius, 6);
  };
  // One continuous tube from the rear feet up over the curved back.
  const half = [[-0.21, 0, -0.23], [-0.194, 0.41, -0.155],
    [-0.21, 0.77, -0.238], [-0.18, 0.842, -0.265]];
  const frame = [tube([...half, [0, 0.87, -0.296],
    ...half.slice().reverse().map(([x, y, z]) => [-x, y, z])], 24, 0.018)];
  for (const side of [-1, 1]) {
    const x = side * 0.194;
    frame.push(tube([[side * 0.21, 0, 0.205], [x, 0.36, 0.175],
      [x, 0.412, 0.127], [x, 0.412, -0.163]], 9, 0.017));
  }
  for (const h of [0.65, 0.745]) {
    const z = -0.21 - (h - 0.65) * 0.24;
    frame.push(tube([[-0.207, h, z], [0, h, z - 0.046], [0.207, h, z]], 6, 0.013));
  }
  for (let i = -2; i <= 2; i++) {
    frame.push(new THREE.BoxGeometry(0.434, 0.024, 0.069).translate(0, 0.44, i * 0.078));
  }
  return frame;
}

export function hallBalcony({ mullions: metal, frames, bands }, shadows, { rail, glass, z, gallery, bay }) {
  const chair = chairFrame();
  // Rolled rim, tapered foot and stem, with a dark reveal under the top.
  const stand = new THREE.LatheGeometry([
    [0.25, 0], [0.25, 0.021], [0.235, 0.031], [0.092, 0.05],
    [0.054, 0.091], [0.046, 0.66], [0.115, 0.705], [0.33, 0.716],
    [0.381, 0.727], [0.381, 0.75], [0.374, 0.759], [0, 0.759],
  ].map(([r, y]) => new THREE.Vector2(r, y)), 20);
  // Pick up the curtain wall grid with flush cuts across the balcony.
  // The narrow strip under the mullions returns into both thresholds.
  const pane = bay / 3, depth = glass - rail;
  bands.box(0.15, 0.009, 5 * bay, glass - 0.227, gallery, z);
  for (let j = 1; j < 30; j++) {
    const width = j % 2 ? 0.012 : 0.02;
    bands.box(depth - 0.31, 0.006, width, rail + (depth - 0.31) / 2, gallery, z + (j - 15) * pane / 2);
  }
  for (let i = -2; i <= 2; i++) {
    const end = Math.abs(i) === 2;
    if (end) {
      const mid = z + i * bay;
      metal.box(0.34, 0.019, pane, glass - 0.32, gallery, mid);
      for (const d of [0.31, 0.36, 0.41]) frames.box(0.012, 0.004, pane, glass - d, gallery + 0.019, mid);
    }
    for (const side of [-1, 1]) {
      // The end bays have a single set against the inner pier. Keep
      // the centre light of each end bay clear for the double doors.
      if (i * side === 2) continue;
      const x = rail + (end ? 1.01 : 0.81), pz = z + bay * (i + side * (end ? 0.318 : 0.255));
      metal.add(stand.clone(), x, gallery, pz);
      frames.add(new THREE.CylinderGeometry(0.35, 0.34, 0.027, 20), x, gallery + 0.711, pz);
      shadows.disc(x, gallery, pz, 0.24, 0.43, 0.52, 16, 0.006);
      for (const sign of [-1, 1]) {
        const turn = (sign < 0 ? 0 : Math.PI) + sign * (0.14 + 0.078 * Math.sin(i * 3 + side + sign));
        const cx = x + 0.065, cz = pz + sign * 0.662;
        for (const part of chair) metal.add(part.clone(), cx, gallery, cz, turn);
        shadows.pad(cx, gallery, cz, 0.31, 0.34, turn, 0.32, 0.29);
      }
    }
  }
}
