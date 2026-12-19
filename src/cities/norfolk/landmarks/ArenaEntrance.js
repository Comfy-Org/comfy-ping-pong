import * as THREE from 'three';

// Local +Z faces the plaza. The canopy and apron follow the drum, but
// each pair of doors is flat and set on its own chord of the circle.
export function addEntrance(parts, cx, cz, radius, turn, span, ceiling) {
  const { facade, decks, metal, canopy, doors, apron, joints } = parts;
  const { frames, bands, light } = facade;
  const pitch = span / 4;
  const point = (a, d) => [cx + (radius + d) * Math.sin(a), cz + (radius + d) * Math.cos(a)];

  // Bend a slab in plan. Keeping the end faces lets the tiered fascia
  // return around the ends of the canopy as seen along the gallery.
  function sweep(batch, back, front, y, h, angle = turn, width = span) {
    const g = new THREE.BoxGeometry(1, h, front - back, Math.ceil(width * radius));
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const a = angle + p.getX(i) * width;
      const [x, z] = point(a, p.getZ(i) + (front + back) / 2);
      p.setXYZ(i, x, y + h / 2 + p.getY(i), z);
    }
    g.computeVertexNormals();
    batch.add(g);
  }

  // Pale projecting cap over a recessed bronze fascia and a slender
  // illuminated reveal. The entire span is free of posts on the plaza.
  sweep(bands, -0.52, 4.53, 3.34, 0.51);
  sweep(frames, -0.31, 4.62, 3.5, 0.34, turn, span + 0.002);
  sweep(metal, -0.18, 4.69, 3.42, 0.08, turn, span + 0.004);
  sweep(light, 4.51, 4.55, 3.365, 0.044);
  sweep(decks, -0.19, 4.82, 3.85, 0.23, turn, span + 0.007);
  sweep(metal, 4.71, 4.85, 3.86, 0.054, turn, span + 0.008);
  sweep(bands, 0.12, 4.62, 4.08, 0.045);
  sweep(metal, -0.42, 0.03, 3.13, 0.17);

  // The lobby floor returns to the inner door line, with darker metal
  // thresholds. All raised surfaces end inside the mapped drum.
  sweep(decks, -4.03, -0.28, 0.016, 0.018);
  sweep(frames, -3.91, -3.38, 0.034, 0.01);

  // A row of pendant drums behind the upper glass marks the entrance
  // from across the plaza. Hang each one between two vertical mullions.
  for (let i = 0; i < 8; i++) {
    const a = turn + (i - 3.5) * pitch / 2;
    const [x, z] = point(a, -2.61);
    const y = 7.52 + 0.32 * Math.abs(i - 3.5);
    frames.add(new THREE.CylinderGeometry(0.028, 0.028, ceiling - y, 6, 1, true), x, (ceiling + y) / 2, z);
    metal.add(new THREE.CylinderGeometry(0.35, 0.49, 0.17, 14), x, y + 0.22, z);
    light.add(new THREE.CylinderGeometry(0.43, 0.4, 0.32, 14), x, y, z);
    frames.add(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 14, 1, true), x, y - 0.14, z);
  }

  // A shallow fan of stone slabs extends beyond the drip line. The
  // joints and dark entrance mats are painted flush with the paving.
  const edge = turn - span / 2;
  const arc = (d) => Array.from({ length: 17 }, (_, i) => point(edge + i * span / 16, d));
  apron.shape([...arc(0), ...arc(5.5).reverse()]);
  for (const d of [1.65, 3.08, 4.51, 5.24]) joints.ribbon(arc(d), d === 5.24 ? 0.12 : 0.026);
  for (let i = 0; i <= 8; i++) {
    const a = edge + i * pitch / 2;
    joints.ribbon([point(a, 0), point(a, 5.5)], i % 2 ? 0.025 : 0.048, false);
  }

  // The projecting ribs taper towards the lip. Each meets a mullion
  // between the four door banks and carries a narrow metal cap.
  for (let i = 0; i <= 4; i++) {
    const a = edge + i * pitch;
    const [x, z] = point(a, 0);
    decks.pier(x, z, a, [
      [2.91, 0.14, 0.64, 0, 0.03], [3.2, 0.19, 4.66, 0, 2.04], [3.35, 0.24, 4.8, 0, 2.11],
    ]);
    bands.box(0.26, 3.13, 0.39, x - 0.21 * Math.sin(a), 0, z - 0.21 * Math.cos(a), a);
    metal.box(0.13, 2.95, 0.07, x, 0, z, a);
  }

  for (let j = 0; j < 4; j++) {
    const a = edge + (j + 0.5) * pitch;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (u, y, d) => [cx + (radius + d) * s + u * c, y, cz + (radius + d) * c - u * s];
    const box = (batch, u, y, d, w, h, depth) => batch.box(w, h, depth, ...at(u, y, d), a);

    // Two recessed timber fields with downlights and a deeper central
    // slot over each door pair. Continue the ceiling into the vestibule.
    for (const side of [-1, 1]) {
      sweep(canopy, -0.36, 4.31, 3.255, 0.1, a + side * pitch / 4, pitch / 2 - 0.002);
      for (const d of [0.76, 3.53]) {
        const u = side * 0.89;
        bands.add(new THREE.CylinderGeometry(0.17, 0.155, 0.036, 12, 1, true), ...at(u, 3.244, d));
        light.add(new THREE.CircleGeometry(0.14, 12).rotateX(Math.PI / 2), ...at(u, 3.225, d));
      }
    }
    box(bands, 0, 3.205, 2, 0.24, 0.12, 4.4);
    box(light, 0, 3.196, 2, 0.091, 0.012, 3.83);
    box(canopy, 0, 3.31, -2.2, 3.12, 0.14, 3.8);
    box(light, 0, 3.29, -1.83, 2.86, 0.04, 0.26);

    // Outer doors and narrow sidelights. The glass is let into the
    // stiles so that the grips meet the rails even in a grazing view.
    const w = 2 * (radius - 0.3) * Math.tan(pitch / 2);
    doors.add(new THREE.PlaneGeometry(w, 3.22), ...at(0, 1.63, -0.3), a);
    box(frames, 0, 2.48, -0.21, w, 0.17, 0.29);
    box(metal, 0, 2.49, -0.06, w, 0.038, 0.045);
    box(bands, 0, 3.06, -0.21, w, 0.18, 0.32);
    box(light, 0, 3.083, -0.044, w - 0.42, 0.046, 0.034);
    box(metal, 0, 0.015, -0.19, w, 0.047, 0.31);
    box(frames, 0, 0.05, -0.257, 0.107, 2.44, 0.15);
    const mat = [[-1.29, 0.19], [1.29, 0.19], [1.29, 1.45], [-1.29, 1.45]];
    joints.shape(mat.map(([u, d]) => {
      const [x, , z] = at(u, 0, d);
      return [x, z];
    }));
    for (const side of [-1, 1]) {
      box(frames, side * 1.14, 0.04, -0.195, 0.134, 3.06, 0.33);
      box(metal, side * 1.14, 0.045, -0.026, 0.067, 3.02, 0.04);
      box(frames, side * 0.57, 0.06, -0.26, 1.04, 0.25, 0.16);
      box(metal, side * 0.57, 0.08, -0.172, 1.01, 0.17, 0.022);
      box(frames, side * 1.38, 0.06, -0.22, 0.42, 0.36, 0.18);
      box(metal, side * 0.57, 0.99, -0.359, 1.04, 0.072, 0.09);
      const u = side * 0.155;
      metal.add(new THREE.CylinderGeometry(0.026, 0.026, 0.88, 12), ...at(u, 1.24, -0.116), a);
      for (const y of [0.88, 1.6]) {
        box(frames, u, y - 0.059, -0.287, 0.085, 0.118, 0.054);
        box(metal, u, y - 0.021, -0.19, 0.044, 0.042, 0.16);
      }
      // Inner set of doors and return panels in the illuminated lobby.
      box(frames, side * 1.08, 0.02, -3.76, 0.15, 2.72, 0.22);
      box(canopy, side * 1.37, 0.02, -3.76, 0.47, 3.29, 0.21);
      box(bands, side * 1.37, 0.04, -3.74, 0.48, 0.22, 0.25);
      box(light, side * 1.24, 0.53, -3.646, 0.042, 1.92, 0.024);
      box(metal, side * 0.56, 1.02, -3.62, 0.97, 0.09, 0.12);
    }
    box(frames, 0, 0.02, -3.76, 0.096, 2.72, 0.15);
    box(bands, 0, 2.74, -3.76, 2.35, 0.57, 0.24);
    box(light, 0, 2.79, -3.63, 2.14, 0.1, 0.04);
  }
}
