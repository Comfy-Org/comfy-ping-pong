import * as THREE from 'three';

// At Steuart the close-up street meshes meet the mapped waterfront streets.
export const HOWARD_JOIN = -78;
const RINCON_OUTLINE = 32862406;
const TOWERS = [944891683, 944891684];
const RINCON_IDS = [RINCON_OUTLINE, ...TOWERS, 944891685, 944891686, 944891687, 944891688, 1301393950, 1301393951];
const STEUART = 667097308;
const PODIUM = 21.6;

function openRing(points) {
  const p = points.filter((v, i) => !i || Math.hypot(v[0] - points[i - 1][0], v[1] - points[i - 1][1]) > 0.04);
  if (p.length > 1 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.04) p.pop();
  return p;
}

function solid(color, roughness = 0.82) {
  return new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
}

// Bake fixed surfaces by material. A balcony, a window jamb, or a stone joint
// contributes vertices to the building without adding an object to the scene.
class SurfaceBatch {
  constructor() {
    this.parts = new Map();
  }

  triangle(mat, a, b, c) {
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(...a, ...b, ...c);
  }

  quad(mat, a, b, c, d) {
    this.triangle(mat, a, b, c);
    this.triangle(mat, a, c, d);
  }

  floor(mat, ring, h) {
    const pts = openRing(ring);
    for (const tri of THREE.ShapeUtils.triangulateShape(
      pts.map(([x, z]) => new THREE.Vector2(x, z)),
      [],
    )) {
      const [a, b, c] = tri.map((i) => [pts[i][0], h, pts[i][1]]);
      this.triangle(mat, c, b, a);
    }
  }

  strip(mat, path, width, h) {
    let last = null;
    for (let i = 1; i < path.length; i++) {
      const [x, z] = path[i - 1],
        [u, v] = path[i];
      const len = Math.hypot(u - x, v - z);
      if (len < 0.01) continue;
      const dx = ((v - z) * width) / (2 * len),
        dz = ((x - u) * width) / (2 * len);
      const a = [x - dx, h, z - dz],
        b = [x + dx, h, z + dz];
      this.quad(mat, a, b, [u + dx, h, v + dz], [u - dx, h, v - dz]);
      // A bend: fill the wedge between this segment's end and the last one's on the outside
      // (both sides, as either can be the outside), wound the same way up as the quads.
      if (last) {
        const up = Math.sign((b[2] - a[2]) * (u + dx - a[0]) - (b[0] - a[0]) * (v + dz - a[2]));
        for (const [p, q] of [[last[0], a], [last[1], b]]) {
          const s = (p[2] - z) * (q[0] - x) - (p[0] - x) * (q[2] - z);
          if (Math.abs(s) < 1e-9) continue;
          if (Math.sign(s) === up) this.triangle(mat, [x, h, z], p, q);
          else this.triangle(mat, [x, h, z], q, p);
        }
      }
      last = [[u - dx, h, v - dz], [u + dx, h, v + dz]];
    }
  }

  finish(parent, name, shadow = true) {
    const group = new THREE.Group();
    group.name = name;
    for (const [mat, positions] of this.parts) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    parent.add(group);
  }
}

// u runs along a footprint edge, d out toward the street, and y is elevation.
class Wall {
  constructor(batch, left, right) {
    this.batch = batch;
    this.origin = left;
    this.length = Math.hypot(right[0] - left[0], right[1] - left[1]);
    this.tx = (right[0] - left[0]) / this.length;
    this.tz = (right[1] - left[1]) / this.length;
  }
  point(u, y, d) {
    return [this.origin[0] + this.tx * u - this.tz * d, y, this.origin[1] + this.tz * u + this.tx * d];
  }
  panel(mat, a, b, lo, hi, d = 0) {
    this.batch.quad(mat, this.point(a, lo, d), this.point(b, lo, d), this.point(b, hi, d), this.point(a, hi, d));
  }
  box(mat, a, b, lo, hi, back, front) {
    const p = (u, y, d) => this.point(u, y, d),
      q = (...v) => this.batch.quad(mat, ...v);
    this.panel(mat, a, b, lo, hi, front);
    q(p(b, lo, back), p(a, lo, back), p(a, hi, back), p(b, hi, back));
    q(p(a, hi, front), p(b, hi, front), p(b, hi, back), p(a, hi, back));
    q(p(a, lo, back), p(b, lo, back), p(b, lo, front), p(a, lo, front));
    q(p(a, lo, back), p(a, lo, front), p(a, hi, front), p(a, hi, back));
    q(p(b, lo, front), p(b, lo, back), p(b, hi, back), p(b, hi, front));
  }
}

function walls(batch, ring) {
  const p = openRing(ring);
  // In game x/z, clockwise runs left-to-right as seen from outdoors.
  if (THREE.ShapeUtils.area(p.map(([x, z]) => new THREE.Vector2(x, z))) > 0) p.reverse();
  return p.map((a, i) => new Wall(batch, a, p[(i + 1) % p.length]));
}

function inset(ring, scale) {
  const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const z = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  return ring.map(([u, v]) => [x + (u - x) * scale, z + (v - z) * scale]);
}

export class HowardFrontage {
  static rinconIds = RINCON_IDS;
  static models(id) {
    return RINCON_IDS.includes(id) || id === STEUART;
  }

  constructor(parent, reflections) {
    this.parent = parent;
    this.stone = solid('#ccc7b9');
    this.trim = solid('#dad6ca');
    this.joint = solid('#827f76');
    this.dark = solid('#414747');
    this.frame = solid('#7f898b', 0.56);
    this.rail = solid('#586162', 0.55);
    this.travertine = solid('#d8d3c7');
    this.travertineShade = solid('#bcb8ab');
    this.glass = reflections.glass('rincon', { color: '#263239', reflectivity: 0.18, side: THREE.DoubleSide });
    this.blueGlass = reflections.glass('rincon', { color: '#3f5567', reflectivity: 0.44, side: THREE.DoubleSide });
    this.clearGlass = reflections.glass('steuart', { color: '#53605d', reflectivity: 0.6, side: THREE.DoubleSide });
  }

  build(street, bay, project) {
    const byId = new Map((street?.buildings ?? []).map((b) => [b.id, b]));
    const footprint = (b) => openRing(b.p.map(project));
    const podium = byId.get(RINCON_OUTLINE);
    if (podium) {
      // The mapped low projection in the centre is the entrance canopy.
      const ring = footprint(podium).filter(([x, z]) => !(z > -41 && z < -28 && x > -39.7));
      const batch = new SurfaceBatch();
      for (const wall of walls(batch, ring)) this.podiumFace(wall);
      batch.floor(this.trim, ring, PODIUM);
      this.entrance(batch);
      batch.finish(this.parent, 'Rincon street frontage');
    }
    for (const id of TOWERS) {
      const b = byId.get(id);
      if (b) this.tower(footprint(b), b.h);
    }
    const steuart = byId.get(STEUART);
    if (steuart) this.steuart(footprint(steuart), steuart.h);
    this.waterfront(street, bay, project);
  }

  podiumFace(w) {
    const L = w.length;
    // Ground-floor curtain wall and the deep arcade underneath the offices.
    w.panel(this.glass, 0, L, 0, 7.35, -1.15);
    w.box(this.stone, 0, L, 7.35, 8.12, -1.25, 0.18);
    const bays = Math.max(1, Math.round(L / 5.3));
    for (let i = 0; i < bays; i++) {
      const a = (i * L) / bays,
        b = ((i + 1) * L) / bays,
        pier = Math.min(0.83, (b - a) * 0.22);
      w.box(this.stone, a, a + pier, 0, 7.36, -1.17, 0.05);
      w.panel(this.joint, a, a + pier, 1.16, 1.23, 0.055);
      w.panel(this.dark, a + pier, b, 3.6, 3.74, -1.12);
      w.panel(this.frame, (a + b) / 2, (a + b) / 2 + 0.065, 0, 7.35, -1.11);
    }
    // The three occupied floors above the arcade have inset ribbon windows,
    // paired horizontal joints and occasional solid end panels.
    for (let i = 0; i < 3; i++) {
      const y = 8.12 + i * 4.32,
        recess = i === 2 ? -0.48 : -0.06;
      w.box(this.stone, 0, L, y, y + 1.68, -1.3, recess);
      w.panel(this.joint, 0, L, y + 0.68, y + 0.72, recess + 0.008);
      w.panel(this.joint, 0, L, y + 1.28, y + 1.32, recess + 0.008);
      w.panel(this.glass, 0, L, y + 1.68, y + 4.32, recess - 0.22);
      const panes = Math.max(1, Math.round(L / 1.55));
      for (let n = 0; n < panes; n++) {
        const u = (n * L) / panes;
        w.panel(this.frame, u, u + Math.min(0.065, L / panes), y + 1.68, y + 4.32, recess - 0.2);
      }
      if (L > 6) w.box(this.stone, 0, Math.min(1.1, L * 0.1), y + 1.68, y + 4.32, recess - 0.25, recess);
    }
    w.box(this.trim, 0, L, 21.08, PODIUM, -1.22, 0.15);
  }

  tower(ring, h) {
    const batch = new SurfaceBatch();
    const cap = h - 6.1,
      floors = 17,
      step = (cap - PODIUM) / floors;
    for (const w of walls(batch, ring)) {
      const L = w.length,
        curved = Math.abs(w.tx) > 0.3 && Math.abs(w.tz) > 0.3;
      w.panel(this.blueGlass, 0, L, PODIUM, cap, -0.18);
      const panes = Math.max(1, Math.round(L / 1.44));
      for (let n = 0; n < panes; n++) {
        const u = (n * L) / panes;
        w.panel(this.frame, u, u + Math.min(0.074, L / panes), PODIUM, cap, -0.15);
      }
      for (let f = 0; f < floors; f++) {
        const y = PODIUM + f * step;
        w.box(curved ? this.frame : this.stone, 0, L, y, y + (curved ? 0.3 : 0.83), -0.2, 0.03);
        if (curved) {
          w.panel(this.frame, 0, L, y + step * 0.67, y + step * 0.67 + 0.045, -0.14);
        } else if (L > 7) {
          // Stacked projecting balconies bookend the rounded, faceted window bays.
          const width = Math.min(4.65, L * 0.43),
            a = L * 0.13,
            b = a + width;
          w.box(this.trim, a, b, y + 0.1, y + 0.36, -0.2, 1.23);
          w.box(this.stone, a, b, y + 0.36, y + 1.12, 1.06, 1.23);
          w.box(this.stone, a, a + 0.14, y + 0.36, y + 1.12, 0, 1.2);
          w.box(this.stone, b - 0.14, b, y + 0.36, y + 1.12, 0, 1.2);
          w.box(this.rail, a, b, y + 1.19, y + 1.24, 1.09, 1.16);
        }
      }
    }
    batch.floor(this.trim, ring, cap);
    for (const [scale, low, high] of [
      [0.88, cap, h - 2.65],
      [0.65, h - 2.65, h],
    ]) {
      const crown = inset(ring, scale);
      for (const w of walls(batch, crown)) {
        w.panel(this.blueGlass, 0, w.length, low, high);
        w.box(this.trim, 0, w.length, high - 0.32, high, -0.15, 0.1);
        for (let u = 0; u < w.length - 0.1; u += 1.35) w.panel(this.frame, u, u + 0.09, low, high, 0.02);
      }
      batch.floor(this.trim, crown, high);
    }
    batch.finish(this.parent, 'Rincon residential tower');
  }

  entrance(batch) {
    // 88 Howard faces +x, between the two residential wings. The awning has
    // a glazed pitch and spans the shallow projection in the map.
    const w = new Wall(batch, [-39.85, -29.35], [-39.85, -39.65]);
    // The tall arched curtain wall breaks through the podium's horizontal
    // ribbons. Build each light to the arch so no frame ends outside the glass.
    const centre = w.length / 2,
      radius = centre + 0.8,
      spring = 15.4;
    const head = (offset) => spring + Math.sqrt(Math.max(0, radius ** 2 - offset ** 2));
    const paneCount = 12;
    for (let i = 0; i < paneCount; i++) {
      const left = -radius + (2 * radius * i) / paneCount;
      const right = -radius + (2 * radius * (i + 1)) / paneCount;
      const a = centre + left,
        b = centre + right;
      batch.quad(
        this.blueGlass,
        w.point(a, 4.15, 0.31),
        w.point(b, 4.15, 0.31),
        w.point(b, head(right), 0.31),
        w.point(a, head(left), 0.31),
      );
      w.panel(this.frame, a, a + 0.07, 4.15, head(left), 0.34);
    }
    for (let y = 6.2; y < spring + radius; y += 1.75) {
      const width = Math.sqrt(radius ** 2 - Math.max(0, y + 0.07 - spring) ** 2);
      w.panel(this.frame, centre - width, centre + width, y, y + 0.07, 0.35);
    }
    const arcPoint = (angle, r) => w.point(centre + r * Math.cos(angle), spring + r * Math.sin(angle), 0.42);
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 24,
        b = ((i + 1) * Math.PI) / 24;
      batch.quad(
        this.trim,
        arcPoint(a, radius - 0.03),
        arcPoint(a, radius + 0.31),
        arcPoint(b, radius + 0.31),
        arcPoint(b, radius - 0.03),
      );
    }
    for (const edge of [centre - radius - 0.3, centre + radius]) {
      w.box(this.trim, edge, edge + 0.3, 4.15, spring, 0.28, 0.42);
    }
    w.box(this.dark, 0, 10.3, 0.08, 4.3, -1.23, -1.09);
    for (let u = 0.24; u < 10; u += 1.22) {
      w.panel(this.glass, u, u + 1.14, 0.12, 3.26, -1.03);
      w.panel(this.frame, u, u + 0.045, 0.12, 3.26, -1.0);
    }
    const project = (u, d) => w.point(u, 5.28 - 0.31 * d, d);
    for (let u = 0; u < 10; u += 1.7) {
      const b = Math.min(10.24, u + 1.67);
      batch.quad(this.blueGlass, project(u, 0), project(b, 0), project(b, 4.4), project(u, 4.4));
      batch.quad(this.frame, project(u, 0), project(u + 0.065, 0), project(u + 0.065, 4.42), project(u, 4.42));
    }
    w.box(this.frame, 0, 10.3, 3.81, 3.94, 4.32, 4.46);
    const c = document.createElement('canvas');
    c.width = 768;
    c.height = 72;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#393e3e';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#e5e2d5';
    ctx.font = '36px Georgia,serif';
    ctx.textAlign = 'center';
    ctx.fillText('88    THE TOWERS AT RINCON    88', 384, 49);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.7, 0.78), new THREE.MeshStandardMaterial({ map }));
    sign.rotation.y = Math.PI / 2;
    sign.position.set(-40.86, 3.69, -34.5);
    this.parent.add(sign);
  }

  steuart(ring, h) {
    const batch = new SurfaceBatch();
    // Travertine frames wrap the glass. Successive groups of floors pull back
    // from alternating sides, leaving terraces at each change of volume.
    const floors = 20,
      pitch = h / floors;
    for (let tier = 0; tier < 5; tier++) {
      const outline = ring.map(([x, z]) => [
        x + (x < 0 ? tier * 0.53 : -tier * 0.26),
        z + (z < -50 ? tier * 0.24 : -tier * 0.44),
      ]);
      const base = tier * 4 * pitch,
        top = base + 4 * pitch;
      for (const w of walls(batch, outline)) {
        const L = w.length;
        w.panel(this.clearGlass, 0, L, base, top, -0.66);
        const grid = Math.max(1, Math.round(L / 2.5));
        for (let i = 0; i < grid; i++) {
          const a = (i * L) / grid;
          w.panel(this.frame, a, a + Math.min(0.055, L / grid), base, top, -0.62);
          if (i % 3 === tier % 3) w.box(this.travertine, a, a + Math.min(0.43, L / grid), base, top, -0.69, 0.02);
        }
        for (let f = 0; f < 4; f++) {
          const y = base + f * pitch;
          w.box(this.travertine, 0, L, y, y + 0.38, -0.75, 0.11);
          if (L > 10 && (f + tier) % 3 === 0) {
            const a = L * 0.08,
              b = L * 0.42;
            w.box(this.travertineShade, a, b, y, y + 0.28, 0.1, 1.05);
            w.panel(this.frame, a, b, y + 1.08, y + 1.13, 1);
            for (let u = a; u <= b; u += 2) w.panel(this.frame, u, u + 0.055, y + 0.28, y + 1.13, 1);
          }
        }
      }
      batch.floor(this.travertineShade, outline, top);
    }
    batch.finish(this.parent, 'One Steuart Lane');
  }

  waterfront(street, bay, project) {
    const batch = new SurfaceBatch();
    const roads = solid('#555758'),
      concrete = solid('#b2afa5'),
      walk = solid('#c2b7a6');
    const white = solid('#e0ded6'),
      yellow = solid('#dcae4e'),
      green = solid('#62916b');
    const sea = new THREE.MeshBasicMaterial({ color: '#668b9a', side: THREE.DoubleSide, fog: false });
    // Locate the section of mapped seawall directly in front of Howard.
    let edge = [
      [-138.2, -196.2],
      [232.9, -177.5],
    ];
    for (const coast of bay?.coast ?? []) {
      const pts = coast.map(project);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i];
        if (Math.min(a[0], b[0]) >= -23 || Math.max(a[0], b[0]) <= -23) continue;
        const z = a[1] + ((-23 - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
        if (z < -170 && z > -215) edge = [a, b];
      }
    }
    const shore = (x) => edge[0][1] + ((x - edge[0][0]) * (edge[1][1] - edge[0][1])) / (edge[1][0] - edge[0][0]);
    batch.floor(
      concrete,
      [
        [-310, HOWARD_JOIN],
        [310, HOWARD_JOIN],
        [310, shore(310)],
        [-310, shore(-310)],
      ],
      -0.17,
    );
    batch.quad(sea, [-360, -2.2, shore(-360)], [360, -2.2, shore(360)], [360, -0.45, -386], [-360, -0.45, -386]);
    batch.strip(
      walk,
      [
        [-300, shore(-300) + 3.5],
        [300, shore(300) + 3.5],
      ],
      7.0,
      0.02,
    );
    // Twin carriageways and park follow the local OSM geometry, including the
    // bend away from the straight Howard approach at the crossing.
    for (const road of street?.streets ?? []) {
      const path = road.p.map(project);
      if (road.name === 'The Embarcadero' && road.kind === 'primary') {
        batch.strip(roads, path, 10.8, -0.085);
      } else if (road.name === 'Steuart Street' || road.name === 'Steuart Lane') {
        if (path.some((p) => p[1] < HOWARD_JOIN)) batch.strip(roads, path, 8.8, -0.1);
      } else if (road.name?.startsWith('Herb Caen')) {
        batch.strip(walk, path, 4.1, 0.025);
      }
    }
    for (const area of street?.areas ?? []) {
      if (area.name === 'Rincon Park') batch.floor(solid('#8a9a66'), area.p.map(project), -0.015);
    }
    // Match the full-width foreground street at the join and taper slightly
    // toward the centreline mapped through the Embarcadero intersection.
    const end = -172.0;
    batch.floor(
      roads,
      [
        [-35.2, HOWARD_JOIN],
        [-17.1, HOWARD_JOIN],
        [-15.8, end],
        [-30.3, end],
      ],
      -0.075,
    );
    batch.strip(
      green,
      [
        [-33.85, HOWARD_JOIN],
        [-33.4, -81.2],
      ],
      2.1,
      -0.062,
    );
    for (const dx of [-0.11, 0.11]) {
      for (const [a, b] of [
        [-78, -81],
        [-92, -132],
      ]) {
        batch.strip(
          yellow,
          [
            [-22.8 + dx, a],
            [-22.8 + dx, b],
          ],
          0.12,
          -0.056,
        );
      }
    }
    for (const z of [-80.8, -92.2, -131.6, -177.2]) {
      for (let x = -30; x < -16; x += 1.03)
        batch.strip(
          white,
          [
            [x, z - 1.45],
            [x, z + 1.45],
          ],
          0.45,
          -0.035,
        );
    }
    // The median narrows away from Howard. The palm positions nearest it are
    // from the mapped tree points; trunks, fronds and lights are batched.
    const palmSites = (street?.points ?? [])
      .filter((p) => p.natural === 'tree')
      .map((p) => project(p.at))
      .filter(([x, z]) => x > -85 && x < 70 && z < -114 && z > shore(x) + 2);
    const bark = solid('#867d68'),
      leaf = solid('#5c7251'),
      litLeaf = solid('#829061');
    for (const [x, z] of palmSites) {
      const seed = Math.abs(Math.sin(x * 1.31 + z * 3.15)),
        h = 7.4 + seed * 3.3;
      const ring = Array.from({ length: 7 }, (_, i) => [
        x + 0.2 * Math.cos((i * 2 * Math.PI) / 7),
        z + 0.2 * Math.sin((i * 2 * Math.PI) / 7),
      ]);
      for (const wall of walls(batch, ring)) wall.panel(bark, 0, wall.length, 0, h);
      for (let i = 0; i < 13; i++) {
        const a = i * 2.399 + seed * 6.28,
          r = 2.2 + 0.65 * Math.cos(i),
          dx = Math.cos(a),
          dz = Math.sin(a);
        const mid = [x + dx * r * 0.55, h + 1.0 + (i % 3) * 0.2, z + dz * r * 0.55],
          tip = [x + dx * r, h - 0.5 + (i % 4) * 0.22, z + dz * r];
        const l = [mid[0] - dz * 0.4, mid[1], mid[2] + dx * 0.4],
          rt = [mid[0] + dz * 0.4, mid[1], mid[2] - dx * 0.4];
        batch.quad(i % 3 === 0 ? litLeaf : leaf, [x, h, z], l, tip, rt);
      }
    }
    const metal = solid('#697473'),
      lamp = solid('#d9d7cb');
    for (let x = -105; x < 110; x += 12) {
      const z = shore(x) + 0.5,
        rail = new Wall(batch, [x, z], [x + 12, shore(x + 12) + 0.5]);
      rail.box(metal, 0, 12, 0.92, 0.99, -0.035, 0.035);
      rail.box(metal, 0, 12, 0.46, 0.5, -0.025, 0.025);
      for (let i = 0; i < 12; i += 3) rail.box(metal, i, i + 0.065, 0, 0.97, -0.035, 0.035);
    }
    for (const [x, z] of [
      [-35, -81],
      [-15, -94],
      [-35, -132],
      [-12, -143],
      [-36, -168],
      [-10, -178],
    ]) {
      const post = new Wall(batch, [x, z], [x + 1, z]);
      post.box(metal, 0, 0.15, 0, 6.25, -0.08, 0.08);
      post.box(this.dark, -0.15, 0.26, 4.4, 5.25, -0.19, 0.18);
      post.box(lamp, -0.54, 0.05, 6.19, 6.32, -0.11, 0.12);
    }
    batch.finish(this.parent, 'Howard at Steuart and the Embarcadero', false);
    if (bay) this.bayHorizon(bay, project);
  }

  bayHorizon(bay, project) {
    const batch = new SurfaceBatch(),
      radius = 342;
    const distant = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: false });
    const hills = distant('#a8b8bd'),
      bridge = distant('#9aaab1');
    const eyeX = -23,
      eyeZ = 1.5;
    const peaks = bay.peaks
      .map((p) => {
        const [x, z] = project([p.e, p.n]),
          d = Math.hypot(x - eyeX, z - eyeZ);
        return { angle: Math.atan2(x - eyeX, eyeZ - z), rise: (p.ele - (d * d) / 12742000) / d };
      })
      .filter((p) => Math.abs(p.angle) < 1.65 && p.rise > 0);
    let prev;
    for (let i = 0; i <= 180; i++) {
      const a = -1.45 + (i * 2.9) / 180;
      let h = 0.004;
      for (const p of peaks) h = Math.max(h, p.rise * Math.exp(-(((p.angle - a) / 0.073) ** 2)));
      const x = eyeX + Math.sin(a) * radius,
        z = eyeZ - Math.cos(a) * radius,
        top = 1.65 + h * radius;
      if (prev) batch.quad(hills, [prev.x, -0.65, prev.z], [x, -0.65, z], [x, top, z], [prev.x, prev.top, prev.z]);
      prev = { x, z, top };
    }
    // Project the west span along its surveyed axis. The central Howard
    // sightline is open bay; the suspension span falls to its right.
    const line = bay.bridge
      .flatMap((w) => w.pts.slice(1).map((v, i) => [project(w.pts[i]), project(v)]))
      .find(([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]) > 2800 && Math.max(a[1], b[1]) > 0);
    if (line) {
      const [near, far] = line.sort((a, b) => b[1] - a[1]);
      const dx = far[0] - near[0],
        dz = far[1] - near[1],
        len = Math.hypot(dx, dz);
      const pos = (s, height, offset = 0) => {
        const x = near[0] + (dx * s - dz * offset) / len,
          z = near[1] + (dz * s + dx * offset) / len;
        const k = (radius - 5) / Math.hypot(x - eyeX, z - eyeZ);
        return [eyeX + (x - eyeX) * k, 1.65 + (height - 1.65) * k, eyeZ + (z - eyeZ) * k];
      };
      const spans = [0, 354, 1058, 1412, 1766, 2470, 2824],
        heights = [50, 160, 160, 88, 160, 160, 70];
      for (let i = 1; i < spans.length; i++) {
        const a = spans[i - 1],
          b = spans[i];
        for (let j = 0; j < 28; j++) {
          const t = j / 28,
            t1 = (j + 1) / 28,
            u = a + (b - a) * t,
            v = a + (b - a) * t1;
          const cable = (f) =>
            (1 - f) * heights[i - 1] +
            f * heights[i] -
            4 * f * (1 - f) * (Math.min(heights[i - 1], heights[i]) - 65) * 0.92;
          batch.quad(bridge, pos(u, 56), pos(v, 56), pos(v, 64), pos(u, 64));
          batch.quad(bridge, pos(u, cable(t)), pos(v, cable(t1)), pos(v, cable(t1) + 1.3), pos(u, cable(t) + 1.3));
          if (j % 2 === 0) batch.quad(bridge, pos(u, 63), pos(u + 1.2, 63), pos(u + 1.2, cable(t)), pos(u, cable(t)));
        }
        for (const offset of [-12, 12])
          batch.quad(
            bridge,
            pos(b - 4, 0, offset),
            pos(b + 4, 0, offset),
            pos(b + 3, heights[i], offset),
            pos(b - 3, heights[i], offset),
          );
      }
    }
    batch.finish(this.parent, 'Distant bay horizon', false);
  }
}
