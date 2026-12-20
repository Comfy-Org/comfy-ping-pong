import * as THREE from 'three';
import { WALK } from '../frame.js';
import { FRONTAGE, streetBrick, shopGlass, foyerLight, coping } from '../materials.js';
import { collegeFront } from './College.js';
import { Parts, brickPanel } from './parts.js';

const { cornice, lintel, recess, lancet, slate, shop, sky, windows, awnings, masonry } = FRONTAGE;
const THEATER = 407402098, ROPER = 408722003, METRO = 408624606, JAMES = 407402022, ANDREWS = 408624596;
const MARTIN = 407401929;

// Public side elevations at cross streets and alleys, in ring order.
// Party walls on the same row keep the simpler treatment behind the shops.
const sideFronts = new Map([
  [407403143, [1, 3]], [407401707, [0, 1, 3]], [407402133, [0]], [408624608, [0, 4, 5]], [408624598, [2]], [407402857, [0, 2]],
  [408624609, [0]], [408624610, [1]], [408624611, [0, 1]], [407402790, [5, 6]], [407402936, [0, 1, 2, 4]],
  [METRO, [13]], [JAMES, [0, 2, 3, 4, 5, 6, 7, 10, 11, 12]], [408722005, [1, 2]], [ROPER, [3]], [407402893, [0, 1, 4, 5, 8, 9, 10]],
  [ANDREWS, [0, 1, 3, 4, 8, 11, 12]], [MARTIN, [3]],
]);

/** The wall itself stays at the mapped footprint. The reveals, cornices
 * and canopies go in the city massing batch. The textured surfaces are
 * collected across both sides of the street, one mesh per material. */
export class Granby {
  brick = new Parts();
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
    const inset = (id === JAMES && i >= 3 && i <= 5) || (id === ANDREWS && i === 8);
    if (frame.length < 3.6 && !inset) return false;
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
    const metro = id === METRO, james = id === JAMES;
    const civic = id === 407401707 || id === 408722005 || id === ROPER;
    const brick = id === THEATER ? lintel : james ? masonry[3] : metro ? masonry[0]
      : civic ? masonry[4] : masonry[id % masonry.length];
    put(this.brick, brickPanel(w, top, brick), w / 2, top / 2, 0.026);

    // Narrow returns inside the light well need masonry as well. Keep
    // the courses tight to the inner corners, clear of the facing wall.
    if (inset) {
      band(0, w, 0, 0.54, 0.12, cornice);
      band(0, w, 4.58, 4.96, 0.21, lintel);
      band(0, w, top - 0.4, top + 0.05, 0.24, lintel);
      if (james) {
        band(0, w, top + 0.05, top + 1.22, 0.13, brick, -0.18);
        band(0, w, top + 1.22, top + 1.38, 0.23, lintel, -0.27);
        if (i === 4) for (let j = 0; j < 8; j++) {
          const sill = 5.48 + j * (top - 5.52) / 8;
          panel(0.67, w - 0.67, sill, sill + 2.05, recess, 0.08, windows[j % 3]);
          panel(w / 2 - 0.05, w / 2 + 0.05, sill, sill + 2.05, slate, 0.115);
          band(0.52, w - 0.52, sill - 0.15, sill, 0.21, lintel);
        }
      }
      return true;
    }
    const base = id === THEATER ? 4.6 : james || civic ? 4.8 : 4.05;
    const floors = james ? 8 : metro ? 4 : id === THEATER ? 1 : Math.max(1, Math.round((top - base - 0.7) / 3.65));
    const n = id === THEATER ? 3 : Math.max(2, Math.round(w / (metro ? 5.7 : civic ? 4.1 : james ? 3 : 3.3)));
    const pitch = w / n, dy = (top - base - 0.72) / floors;
    const frameColor = metro || civic || id === THEATER || id % 5 === 0 ? lintel : id % 2 ? slate : lancet;
    this.shops(face, base, frameColor);
    band(0, w, base - 0.18, base, 0.29, cornice);
    band(0, w, base, base + 0.16, 0.42, lintel);

    for (let j = 0; j < n; j++) {
      const t = (j + 0.5) * pitch;
      if (metro || civic || id === THEATER) {
        const a = j * pitch;
        const color = metro ? brick : lintel;
        band(a, a + 0.46, base, top - 0.55, 0.33, color);
        band(a - 0.08, a + 0.54, top - 1.06, top - 0.72, 0.44, color);
        if (metro) band(a + 0.46, a + pitch, base + dy, top - 0.62, 0.1, lintel);
      }
      for (let k = 0; k < floors; k++) {
        const y = base + k * dy;
        const arch = k === floors - 1 && !metro && !james && (id % 3 === 0 || id === ROPER);
        const wide = metro || civic || id === THEATER;
        const half = Math.min(pitch * (wide ? 0.36 : 0.263), james ? 0.78 : 1.92);
        const cx = t + (wide ? 0.12 : 0);
        const sill = y + (metro ? 0.43 : 0.68);
        const head = y + dy - (arch ? 1.14 : 0.44);
        const l = cx - half, r = cx + half;
        const shade = windows[(id + j + k * 3) % windows.length];
        const out = metro ? 0.16 : 0.09;
        panel(l - 0.11, r + 0.11, sill - 0.09, head + 0.1, recess, out);
        panel(l, r, sill, head, k % 3 ? recess : windows[2], out + 0.025, (j + k) % 4 ? shade : sky);
        const count = id === THEATER ? 6 : wide ? 3 : 2;
        for (let m = 1; m < count; m++) {
          const bar = l + (r - l) * m / count;
          panel(bar - 0.037, bar + 0.037, sill, head, frameColor, out + 0.052);
        }
        for (let m = 1; m < (id === THEATER ? 4 : 2); m++) {
          const bar = sill + (head - sill) * m / (id === THEATER ? 4 : 2);
          panel(l, r, bar, bar + 0.072, frameColor, out + 0.06);
        }
        band(l - 0.2, r + 0.2, sill - 0.19, sill, 0.35, lintel);
        if (arch) {
          const fan = new THREE.CircleGeometry(half, 16, 0, Math.PI).scale(1, 0.69 / half, 1);
          put(this.glass, fan, cx, head, out + 0.035);
          const hood = new THREE.RingGeometry(half, half + 0.21, 16, 1, 0, Math.PI).scale(1, 0.69 / half, 1);
          put(this.stone, hood, cx, head, 0.19);
          band(cx - 0.12, cx + 0.12, head + 0.59, head + 0.96, 0.27, lintel);
        } else if (!james || k === floors - 1) {
          band(l - 0.16, r + 0.16, head + 0.04, head + 0.24, 0.27, wide ? cornice : lintel);
        }
        if (metro && k > 0 && (j % 3 !== 1)) {
          band(l - 0.18, r + 0.18, sill - 0.26, sill - 0.08, 1.12, lintel);
          band(l - 0.14, r + 0.14, sill + 0.76, sill + 0.84, 1.08, lintel, 0.99);
          for (let p = l - 0.1; p < r + 0.15; p += 0.24) panel(p, p + 0.045, sill - 0.1, sill + 0.77, lintel, 1.04);
        }
      }
    }
    if (metro || civic || id === THEATER) {
      band(w - 0.32, w, base, top - 0.55, 0.33, metro ? brick : lintel);
    }
    if (james || metro) {
      const y = base + (metro ? 1 : floors - 1) * dy;
      band(0, w, y - 0.22, y + 0.12, 0.48, metro ? masonry[0] : lintel);
    }
    if (james && front) {
      // Paired iron landings run up the centre of the old hotel. Nothing
      // reaches the sidewalk below the second floor.
      const mid = w / 2;
      for (let k = 0; k < floors - 1; k++) {
        const y = base + dy * k + 0.34;
        band(mid - 2.8, mid + 2.8, y, y + 0.13, 1.43, slate);
        band(mid - 2.8, mid + 2.8, y + 1.05, y + 1.13, 1.43, slate, 1.34);
        for (let m = -12; m <= 12; m++) {
          const x = mid + m * 0.23;
          panel(x - 0.024, x + 0.024, y + 0.12, y + 1.05, slate, 1.39);
        }
        for (const side of [-1, 1]) {
          const x = mid + side * 2.76;
          band(x - 0.04, x + 0.04, y + 1.05, y + 1.13, 1.42, slate);
        }
        if (k < floors - 2) {
          const side = k % 2 ? -1 : 1;
          const tread = (t) => [point(t - 0.11, 1.24), point(t + 0.11, 1.24), point(t + 0.11, 0.53), point(t - 0.11, 0.53)];
          this.mass.loft(tread(mid - side * 1.9), tread(mid + side * 1.9), y, y + dy, slate);
        }
      }
    }
    this.crown(face, brick, james || civic || id === THEATER);
    if (james && w > 10) this.hotelCrown(face, i);
    if (id === ANDREWS && (i === 7 || i === 1)) this.bays(face, pitch, base);
    if (id === THEATER || (id === ROPER && i === 1)) this.marquee(face);
    return true;
  }

  // Carry the limestone courses around the returns of the James.
  // Above the fire stairs a set-back lift house rises over the parapet.
  hotelCrown({ band, w, top, panel }, edge) {
    for (let i = 0; i < 2; i++) {
      const a = i ? w - 4.2 : 0;
      band(a, a + 4.2, top + 0.12, top + 1.66, 0.28, lintel, -0.57);
      band(a - 0.09, a + 4.29, top + 1.66, top + 1.92, 0.44, cornice, -0.7);
      panel(a + 0.38, a + 3.82, top + 0.43, top + 1.41, masonry[3], 0.31);
      for (const u of [1.04, 2.1, 3.16]) band(a + u - 0.09, a + u + 0.09, top + 0.36, top + 1.53, 0.42, lintel);
    }
    if (edge !== 1) return;
    const x = w / 2;
    band(x - 5.4, x + 5.4, top, top + 3.7, -4.6, masonry[3], -12.2);
    band(x - 4.6, x + 4.6, top + 1.2, top + 3.14, -4.48, recess, -4.6);
    for (let i = -4; i <= 4; i++) {
      const t = x + i * 0.98;
      band(t - 0.092, t + 0.092, top + 1.2, top + 3.14, -4.29, lintel, -4.6);
    }
    band(x - 5.74, x + 5.74, top + 3.7, top + 4.04, -4.28, lintel, -12.5);
    band(x - 3.62, x + 3.62, top + 4.04, top + 5.12, -5.87, slate, -11);
  }

  // Faceted oriels at the south approach. The diagonal cheeks and
  // metal hoods return to the wall above the storefront entablature.
  bays({ point, band, w, top }, pitch, base) {
    for (const x of [pitch * 1.5, w - pitch * 1.5]) {
      const outline = (d, half) => [point(x - half, 0.02), point(x - half + 0.58, d),
        point(x + half - 0.58, d), point(x + half, 0.02)];
      const body = outline(1.08, 1.62);
      const sill = outline(1.24, 1.74);
      this.mass.loft(outline(0.28, 1.34), sill, base + 0.16, base + 0.57, cornice, { soffit: true });
      this.mass.block(body, { base: base + 0.57, top: top - 0.42, tone: lintel, edges: false });
      for (let i = 0; i < 3; i++) {
        const a = body[i], b = body[i + 1];
        const at = (t) => a.map((v, k) => v + t * (b[k] - v));
        const n = i === 1 ? 2 : 1;
        for (let j = 0; j < n; j++) for (let k = 0; k < 2; k++) {
          const left = at((j + 0.085) / n), right = at((j + 0.915) / n);
          const y = base + 0.81 + k * 2.96;
          this.mass.panel(left, right, y, y + 2.18, recess, 0.035, sky);
          this.mass.panel(left, right, y + 1.42, y + 1.5, slate, 0.067);
        }
      }
      for (const y of [base + 0.57, base + 3.38, top - 0.56]) {
        this.mass.block(sill, { base: y, top: y + 0.16, tone: cornice, edges: false, soffit: true });
      }
      this.mass.loft(sill, outline(0.33, 1.18), top - 0.4, top + 0.86, lancet, { cap: true });
      band(x - 1.28, x + 1.28, top + 0.86, top + 1, 0.41, slate, -0.22);
    }
  }

  shops({ point, panel, band, put, w, id, front }, base, frame) {
    const theater = id === THEATER || id === ROPER;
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
      if (theater || id === 407401707 || (id + j) % 4 === 0) continue;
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
    if (id !== METRO) for (let j = 0; j < count; j++) {
      const x = w * (j + 0.5) / count;
      band(x - 0.106, x + 0.106, top - 0.51, top - 0.2, 0.48, cap);
    }
    band(-0.06, w + 0.06, top - 0.22, top + 0.05, classical ? 0.85 : 0.61, cap, -0.32);
    const h = top + (id === METRO ? 0.27 : classical ? 1.23 : 0.48);
    band(0, w, top + 0.05, h, 0.17, brick, -0.32);
    band(-0.04, w + 0.04, h, h + 0.15, 0.32, cap, -0.36);
    if (classical || id === METRO) return;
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

  marquee({ id, point, put, w, band }) {
    const center = w / 2, granby = id === THEATER;
    // The Granby canopy comes to a rounded prow over the doors. Roper's
    // has a straight front with a swept crest. Both faces are unlettered.
    const layer = (base, top, extra, tone) => {
      const half = 4.14 + extra;
      const outline = [[-half, 2.45 + extra]];
      if (granby) for (let i = -3; i <= 3; i++) {
        const theta = i * 0.21;
        outline.push([Math.sin(theta), 2.78 + Math.cos(theta) + extra]);
      }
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
    if (granby) {
      // The paired roundels flank a solid wall above the entrance.
      band(center - 2.4, center + 2.4, 4.87, 9.38, 0.24, cornice);
      put(this.stone, new THREE.RingGeometry(1.22, 1.38, 24, 1, 0, Math.PI), center, 7.32, 0.28);
      for (const side of [-1, 1]) {
        const x = center + side * 2;
        put(this.stone, new THREE.TorusGeometry(0.45, 0.098, 6, 24), x, 8.32, 0.35);
        band(x - 0.41, x + 0.41, 7.94, 8.7, 0.29, slate);
      }
    } else {
      const crest = new THREE.CircleGeometry(3.65, 32, 0, Math.PI).scale(1, 0.26, 1);
      put(this.stone, crest, center, 4.56, 2.61);
    }
  }
}
