import * as THREE from 'three';
import { WALK } from '../frame.js';
import { FRONTAGE, streetBrick, castStone, shopGlass, foyerLight, coping } from '../materials.js';
import { collegeFront } from './College.js';
import { Parts, brickPanel } from './parts.js';

const { cornice, lintel, recess, lancet, slate, shop, sky, windows, awnings, masonry } = FRONTAGE;
const ROPER = 408722003;
const MARTIN = 407401929;

// Public side elevations at cross streets and alleys, in ring order.
// Party walls on the same row keep the simpler treatment behind the shops.
const sideFronts = new Map([
  [407403143, [1, 3]], [407402133, [0]], [408624608, [0, 4, 5]], [408624598, [2]], [407402857, [0, 2]],
  [408722005, [1, 2]], [ROPER, [3]],
  [MARTIN, [3]],
]);

/** The wall itself stays at the mapped footprint. The reveals, cornices
 * and canopies go in the city massing batch. The textured surfaces are
 * collected across both sides of the street, one mesh per material. */
export class Granby {
  brick = new Parts();
  formwork = new Parts();
  glass = new Parts();
  stone = new Parts();
  lamps = new Parts();

  constructor(mass) {
    this.mass = mass;
  }

  build(y) {
    const group = new THREE.Group();
    group.name = 'Granby Street';
    group.position.y = y;
    const glass = this.glass.mesh(shopGlass(), 'Display windows');
    group.add(this.brick.mesh(streetBrick(), 'Granby running bond'),
      this.formwork.mesh(castStone(), 'Granby cast panels'),
      glass, this.stone.mesh(coping(), 'Stone arches'),
      this.lamps.mesh(foyerLight(), 'Marquee lamps'));
    return { group, glass };
  }

  front(building, i, frame, front) {
    const { id, top, box } = building;
    if (!front && !sideFronts.get(id)?.includes(i)) return false;
    // Only the north elevation of the Martin lies wholly inside the map.
    if (box.maxZ >= WALK.maxZ && !(id === MARTIN && i === 3)) return false;
    if (collegeFront(this.mass, this.brick, building, i)) return true;
    if (frame.length < 3.6) return false;
    const { point, band, length: w } = frame;
    const [x, z] = point(0), [u, v] = point(w);
    const turn = Math.atan2(v - z, x - u);
    const panel = (a, b, bottom, head, tone, out, high) =>
      this.mass.panel(point(a), point(b), bottom, head, tone, out, high);
    const put = (parts, g, t, y, out) => {
      const [px, pz] = point(t, out);
      parts.add(g, px, y, pz, turn);
    };
    const face = { ...frame, panel, put, id, top, w, front };
    const civic = id === ROPER;
    const brick = civic ? masonry[4] : masonry[id % masonry.length];
    put(this.brick, brickPanel(w, top, brick), w / 2, top / 2, 0.026);

    const base = civic ? 4.8 : 4.05;
    const floors = Math.max(1, Math.round((top - base - 0.7) / 3.65));
    const n = Math.max(2, Math.round(w / (civic ? 4.1 : 3.3)));
    const pitch = w / n, dy = (top - base - 0.72) / floors;
    const frameColor = civic || id % 5 === 0 ? lintel : id % 2 ? slate : lancet;
    this.shops(face, base, frameColor);
    band(0, w, base - 0.18, base, 0.29, cornice);
    band(0, w, base, base + 0.16, 0.42, lintel);

    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) * pitch;
      if (civic) {
        const a = j * pitch;
        band(a, a + 0.46, base, top - 0.55, 0.33, lintel);
        band(a - 0.08, a + 0.54, top - 1.06, top - 0.72, 0.44, lintel);
      }
      for (let k = 0; k < floors; k++) {
        const y = base + k * dy;
        const arch = k === floors - 1 && (id % 3 === 0 || id === ROPER);
        const half = Math.min(pitch * (civic ? 0.36 : 0.263), 1.92);
        const cx = t + (civic ? 0.12 : 0);
        const sill = y + 0.68;
        const head = y + dy - (arch ? 1.14 : 0.44);
        const l = cx - half, r = cx + half;
        const shade = windows[(id + j + k * 3) % windows.length];
        const out = 0.09;
        panel(l - 0.11, r + 0.11, sill - 0.09, head + 0.1, recess, out);
        panel(l, r, sill, head, k % 3 ? recess : windows[2], out + 0.025, (j + k) % 4 ? shade : sky);
        const count = civic ? 3 : 2;
        for (let m = 1; m < count; m++) {
          const bar = l + (r - l) * m / count;
          panel(bar - 0.037, bar + 0.037, sill, head, frameColor, out + 0.052);
        }
        const transom = (sill + head) / 2;
        panel(l, r, transom, transom + 0.072, frameColor, out + 0.06);
        band(l - 0.2, r + 0.2, sill - 0.19, sill, 0.35, lintel);
        if (arch) {
          const fan = new THREE.CircleGeometry(half, 16, 0, Math.PI).scale(1, 0.69 / half, 1);
          put(this.glass, fan, cx, head, out + 0.035);
          const hood = new THREE.RingGeometry(half, half + 0.21, 16, 1, 0, Math.PI).scale(1, 0.69 / half, 1);
          put(this.stone, hood, cx, head, 0.19);
          band(cx - 0.12, cx + 0.12, head + 0.59, head + 0.96, 0.27, lintel);
        } else {
          band(l - 0.16, r + 0.16, head + 0.04, head + 0.24, 0.27, civic ? cornice : lintel);
        }
      }
    }
    if (civic) band(w - 0.32, w, base, top - 0.55, 0.33, lintel);
    this.crown(face, brick, civic);
    if (id === ROPER && i === 1) this.marquee(face);
    return true;
  }

  shops({ point, panel, band, put, w, id, front }, base, frame) {
    const theater = id === ROPER;
    const shops = theater ? 3 : Math.max(1, Math.round(w / (front ? 8.5 : 10)));
    const span = w / shops;
    const hood = Math.min(3.13, base - 0.98);
    for (let j = 0; j < shops; j++) {
      const a = j * span, b = a + span, mid = (a + b) / 2;
      const door = Math.min(0.98, 0.235 * span);
      const pane = (l, r, y, h, out) => {
        const g = new THREE.PlaneGeometry(r - l, h);
        const uv = g.attributes.uv;
        for (let k = 0; k < uv.count; k++) uv.setX(k, (uv.getX(k) ? b - l : b - r) / span);
        put(this.glass, g, (l + r) / 2, y, out);
      };
      const fabric = awnings[(id + (w > 20 ? j : 0)) % awnings.length];
      // Recess the doors behind paired display cases. The deepest base
      // projects 22 cm, within the existing clearance at the wall.
      band(a, b, 0, base - 0.18, 0.064, frame);
      panel(a + 0.21, b - 0.21, 0.04, base - 0.32, recess, 0.074);
      pane(mid - door, mid + door, 1.265, 2.35, 0.086);
      panel(mid - 0.046, mid + 0.046, 0.02, 2.51, frame, 0.115);
      for (const side of [-1, 1]) {
        const l = side < 0 ? a + 0.26 : mid + door + 0.12;
        const r = side < 0 ? mid - door - 0.12 : b - 0.26;
        pane(l, r, 1.42, 2.1, 0.134);
        band(l, r, 0, 0.37, 0.18, frame);
        const jamb = mid + side * (door + 0.06);
        band(jamb - 0.06, jamb + 0.06, 0, 2.54, 0.175, frame);
        const handle = mid + side * 0.145;
        band(handle - 0.023, handle + 0.023, 0.84, 1.39, 0.16, shop, 0.08);
        if (r - l > 1.8) panel((l + r) / 2 - 0.04, (l + r) / 2 + 0.04, 0.36, 2.48, frame, 0.15);
      }
      band(a + 0.15, b - 0.15, 2.46, 2.57, 0.19, frame);
      const count = Math.ceil(span / 0.76), pitch = (span - 0.48) / count;
      for (let m = 0; m < count; m++) {
        const l = a + 0.24 + m * pitch;
        panel(l, l + pitch - 0.055, 2.58, hood, windows[2], 0.116, (m + j) % 4 ? sky : shop);
      }
      for (const x of [a + 0.12, b - 0.12]) {
        band(x - 0.12, x + 0.12, 0, base, 0.19, id % 3 ? cornice : masonry[2]);
        band(x - 0.12, x + 0.12, 0, 0.54, 0.22, slate);
      }
      if (theater || (id + j) % 4 === 0) continue;
      if ((id + j) % 4 === 1) {
        band(mid - 1.38, mid + 1.38, hood - 0.21, hood, 1.46, slate);
        band(mid - 1.41, mid + 1.41, hood, hood + 0.09, 1.5, shop);
        continue;
      }
      const depth = 1.12 + (id % 3) * 0.22;
      const outline = (d) => [point(a + 0.2, d), point(b - 0.2, d), point(b - 0.2), point(a + 0.2)];
      this.mass.loft(outline(depth), outline(0.2), hood, hood + 0.69, fabric, { cap: true, soffit: true });
      band(a + 0.2, b - 0.2, hood - 0.21, hood, depth, fabric, depth - 0.09);
      band(a + 0.2, b - 0.2, hood - 0.22, hood - 0.175, depth + 0.012, lintel, depth - 0.1);
    }
  }

  crown({ w, id, top, band, point }, brick, classical) {
    const dark = id % 2 && !classical ? slate : cornice;
    const cap = dark === slate ? lancet : lintel;
    band(0, w, top - 0.71, top - 0.51, 0.34, dark);
    band(0, w, top - 0.51, top - 0.22, 0.15, recess);
    const count = Math.ceil(w / (classical ? 0.57 : 1.12));
    for (let j = 0; j < count; j++) {
      const x = w * (j + 0.5) / count;
      band(x - 0.106, x + 0.106, top - 0.51, top - 0.2, 0.48, cap);
    }
    band(-0.06, w + 0.06, top - 0.22, top + 0.05, classical ? 0.85 : 0.61, cap, -0.32);
    const h = top + (classical ? 1.23 : 0.48);
    band(0, w, top + 0.05, h, 0.17, brick, -0.32);
    band(-0.04, w + 0.04, h, h + 0.15, 0.32, cap, -0.36);
    if (classical) return;
    if (id % 3 === 0) {
      const course = (s) => [point(s, 0.21), point(w - s, 0.21), point(w - s, -0.24), point(s, -0.24)];
      this.mass.loft(course(w * 0.11), course(w * 0.46), h + 0.15, h + 1.55, brick, { cap: true });
    } else if (id % 3 === 1) {
      for (const s of [0.14, 0.29]) {
        const y = h + (s < 0.2 ? 0.15 : 0.8);
        band(w * s, w * (1 - s), y, y + 0.53, 0.18, brick, -0.23);
        band(w * s - 0.06, w * (1 - s) + 0.06, y + 0.53, y + 0.65, 0.27, cap, -0.32);
      }
    }
  }

  marquee({ point, put, w }) {
    const center = w / 2;
    const layer = (base, top, extra, tone) => {
      const half = 4.14 + extra;
      const outline = [[-half, 2.45 + extra]];
      outline.push([half, 2.45 + extra], [half, 0], [-half, 0]);
      this.mass.block(outline.map(([t, d]) => point(t + center, d)), { base, top, tone, edges: false, soffit: true });
    };
    layer(3.32, 3.49, 0.1, slate);
    layer(3.49, 3.61, 0.14, shop);
    layer(3.61, 4.62, 0, lintel);
    layer(4.62, 4.74, 0.14, shop);
    layer(4.74, 4.87, 0.1, slate);
    for (let j = -6; j <= 6; j++) {
      for (const d of [0.7, 1.84]) put(this.lamps, new THREE.SphereGeometry(0.092, 8, 4), center + j * 0.6, 3.32, d);
    }
    const crest = new THREE.CircleGeometry(3.65, 32, 0, Math.PI).scale(1, 0.26, 1);
    put(this.stone, crest, center, 4.56, 2.61);
  }
}
