import * as THREE from 'three';

// Local +Z faces the queue. Work in the plane of the glass so the
// hardware fits both the narrow travertine reveals and the east windows.
function grille() {
  // Match the bezel's facets without oversampling each short slot.
  const plate = new THREE.Shape(Array.from({ length: 32 }, (_, i) => {
    const a = i * Math.PI / 16;
    return new THREE.Vector2(0.085 * Math.cos(a), 0.085 * Math.sin(a));
  }));
  for (let i = -2; i <= 2; i++) {
    const x = 0.056 - i * i * 0.006, y = i * 0.022;
    const slot = new THREE.Path();
    slot.absarc(x, y, 0.006, -Math.PI / 2, Math.PI / 2);
    slot.absarc(-x, y, 0.006, Math.PI / 2, 3 * Math.PI / 2);
    plate.holes.push(slot);
  }
  return new THREE.ExtrudeGeometry(plate, { depth: 0.006, bevelEnabled: false, curveSegments: 4 });
}

function rounded(width, depth, radius) {
  const x = width / 2 - radius, y = depth / 2 - radius;
  const shape = new THREE.Shape();
  for (const [i, [u, v]] of [[x, y], [-x, y], [-x, -y], [x, -y]].entries()) {
    shape.absarc(u, v, radius, i * Math.PI / 2, (i + 1) * Math.PI / 2);
  }
  return shape;
}

// Sweep the thin rim down into a shallow pan, with a longer slope
// towards the customer. Fold the lip over the cut in the dark counter.
function tray(width) {
  const profile = [
    [0, 0, 0], [0.006, 0.006, 0], [0.021, 0.006, 0],
    [0.029, 0.002, 0], [0.047, -0.023, 0.018], [0.057, -0.028, 0.021],
  ];
  const rows = profile.map(([inset, y, extra]) =>
    rounded(width - 2 * inset, 0.356 - 2 * inset - extra, 0.032 - inset * 0.32)
      .getPoints(2).reverse().map(p => [p.x, y, -p.y - extra / 2]));
  const shell = new THREE.PlaneGeometry(1, 1, rows[0].length, rows.length - 1);
  let k = 0;
  for (const row of rows) {
    for (const point of [...row, row[0]]) shell.attributes.position.setXYZ(k++, ...point);
  }
  const folded = shell.toNonIndexed();
  folded.computeVertexNormals();
  return folded;
}

export function ticketWindow({ frames, mullions, bands, doors }, x, y, z, turn,
  { pane, head, counter, back, front, trayWidth, port }) {
  const place = (batch, g, h, d) => batch.add(g, x + d * Math.sin(turn), y + h, z + d * Math.cos(turn), turn);
  // Stop the glazing inside the bottom rail. Leave the opening below
  // it clear across the full width of the tray.
  const bottom = 0.118;
  place(doors, new THREE.PlaneGeometry(pane, head - bottom), (head + bottom) / 2, 0);
  place(frames, new THREE.BoxGeometry(pane, 0.054, 0.106), bottom, 0.023);
  place(mullions, new THREE.BoxGeometry(pane - 0.012, 0.009, 0.019), bottom - 0.016, 0.076);

  const centre = 0.19;
  const bevel = 0.003;
  const slab = rounded(counter - 2 * bevel, front - back - 2 * bevel, 0.026);
  const hole = rounded(trayWidth - 0.026, 0.33, 0.027);
  const offset = (front + back) / 2;
  slab.holes.push(new THREE.Path(hole.getPoints(2).map(p => p.setY(p.y + offset - centre))));
  place(frames, new THREE.ExtrudeGeometry(slab, { depth: 0.028, curveSegments: 3,
    bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 }).rotateX(-Math.PI / 2), -0.031, offset);
  place(mullions, tray(trayWidth), 0, centre);
  place(bands, new THREE.BoxGeometry(trayWidth - 0.072, 0.005, 0.26), -0.03, centre - 0.01);

  // The dark backing is visible through five rounded slots. A spun
  // aluminium bezel overlaps the plate and seats on the rubber gasket.
  place(frames, new THREE.CylinderGeometry(0.111, 0.111, 0.023, 32).rotateX(Math.PI / 2), port, 0.011);
  const rim = [[0.109, 0.021], [0.107, 0.034], [0.098, 0.047],
    [0.089, 0.052], [0.081, 0.048], [0.081, 0.038]];
  place(mullions, new THREE.LatheGeometry(rim.map(([r, d]) => new THREE.Vector2(r, d)), 32)
    .rotateX(Math.PI / 2), port, 0);
  place(mullions, grille(), port, 0.036);
}
