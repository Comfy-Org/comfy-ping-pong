import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { artsFront, monticelloPlace } from './MonticelloArts.js';
import { roofSheets } from './parts.js';

const { bronze, cornice, exchangeStone, lintel, masonry, precast, recess, roofs, silver, slate } = FRONTAGE;

// Both street ends have a lower wing behind them. Split the Granby
// end at the side of the mapped light court, keeping the rear shop
// cutouts on Monticello and the shared party line on the same chord.
export function granbySchool(site, { id, ring }, glass, decks) {
  const { mass, brick } = site;
  const perry = id === 408721990;
  const cut = (a, b, x) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  const courtX = perry ? ring[6][0] : -131.13;
  const middle = cut(ring[0], ring[perry ? 1 : 3], courtX);
  const north = perry ? middle : cut(ring[1], ring[2], courtX);
  const south = perry ? ring[6] : middle;
  const front = perry ? [ring[7], ring[0], north, south] : [ring[0], ring[1], north, south];
  const back = perry ? [north, ...ring.slice(1, 7)] : [south, north, ring[2], ring[3]];
  if (!perry) {
    monticelloPlace(site, glass, decks, back);
    corner(site, glass, decks, front);
    return;
  }
  const edge = 1, eaves = 11.7, tone = masonry[3];
  artsFront(mass, brick, glass, back, edge, eaves, tone);
  roofSheets(decks, back, eaves + 0.035, edge);
  around(mass, back, (f, i) => {
    if (i === edge || i === back.length - 1) return;
    const { point, length: w, band } = f;
    brickFace(brick, point(0), point(w), eaves, tone);
    band(0, w, eaves - 0.15, eaves + 0.31, 0.055, tone, -0.29);
    band(0, w, eaves + 0.31, eaves + 0.41, 0.12, cornice, -0.36);
  });
  monroe(site, glass, decks, front);
}

// Bend the ground floor into the central door pocket. Each piece of
// display glass follows the actual backing wall, including the splays.
function storefront(site, ring, f, count, height, trim = lintel, fascia = bronze) {
  const { point, length: w, band } = f;
  const pitch = w / count, base = [ring[0]];
  const door = Math.floor(count / 2);
  for (let i = 0; i < count; i++) {
    const entry = i === door;
    const a = i * pitch + 0.25, b = (i + 1) * pitch - 0.25;
    const outline = [point(a, -0.38), point(b, -0.38)];
    if (entry) outline.splice(1, 0, point(a + 0.47, -1.58), point(b - 0.47, -1.58));
    base.push(point(a), ...outline, point(b));
    for (let j = 1; j < outline.length; j++) {
      const [x, z] = outline[j - 1], [u, v] = outline[j];
      const pane = face(site.mass, outline[j - 1], outline[j]);
      const main = entry && j === 2, sill = main ? 0.035 : 0.36;
      const [gx, gz] = pane.point(pane.length / 2, 0.038);
      site.glass.add(new THREE.PlaneGeometry(pane.length, height - sill),
        gx, (height + sill) / 2, gz, Math.atan2(v - z, x - u));
      if (main) doors(pane, pane.length / 2, 1.06, bronze, 2.7);
      else pane.band(0, pane.length, 0, sill, 0.14, slate);
      pane.band(0, pane.length, 2.8, 2.96, 0.13, bronze);
      const n = Math.ceil(pane.length / 1.54);
      for (let k = 0; k < n; k++) {
        const t = k * pane.length / n;
        pane.band(t, t + 0.072, main ? 2.96 : sill, height, 0.11, bronze);
      }
    }
    band(a - (i ? 0.51 : 0.25), a + 0.01, 0, height, 0.04, trim, -0.365);
  }
  band(w - 0.26, w, 0, height, 0.04, trim, -0.365);
  band(0, w, height - 0.12, height + 0.04, 0.44, fascia, -1.6);
  return base;
}

// The school's Granby elevation has five tiers of three broad steel
// lights over a high transom. Carry the pale tiled frame to the
// projecting cornice, with the glazing set behind the pier faces.
function monroe(site, glass, decks, ring) {
  const { mass, brick, formwork } = site;
  const f = face(mass, ring[0], ring[1]);
  const { point, length: w, band } = f;
  const belt = 5.43, rise = 3.22, top = belt + 5 * rise + 1.33;
  const base = storefront(site, ring, f, 3, 4.4);
  mass.block([...base, ...ring.slice(1)], { top: 4.4, tone: bronze, edges: false });
  const core = [point(0, -0.28), point(w, -0.28), ...ring.slice(2)];
  mass.block(core, { base: 4.4, top, tone: masonry[2], roof: roofs[1], soffit: true });
  roofSheets(decks, core, top + 0.035, 0);
  const reveal = face(mass, ...core.slice(0, 2));
  const pitch = (w - 1.68) / 3;
  const tile = (a, b, y, h, d) => {
    band(a, b, y, h, d, precast, -0.3);
    brickFace(formwork, point(a, d), point(b, d), h, exchangeStone, y, { scale: 2.6, offset: a, rise: y });
  };
  band(0, w, 4.4, belt, 0.37, lintel, -0.3);
  band(0, w, belt - 0.09, belt, 0.46, cornice);
  for (let i = 0; i <= 3; i++) {
    const x = 0.84 + i * pitch;
    const a = i ? x - 0.31 : 0, b = i === 3 ? w : x + 0.31;
    tile(a, b, belt, top - 1.02, 0.18);
    for (let y = belt + 0.64; y < top - 1.08; y += 0.64) f.panel(a, b, y, y + 0.023, cornice, 0.202);
    if (i === 3) break;
    const r = x + pitch - 0.31;
    for (let j = 0; j < 5; j++) {
      const y = belt + rise * j, sill = y + 0.22, head = y + rise - 0.29;
      lights(glass, reveal, b, r, sill, head, 4, bronze, 3 * j + i);
      band(b, r, sill + 0.79, sill + 0.89, -0.12, bronze, -0.28);
      band(b, r, sill - 0.11, sill, 0.15, cornice, -0.3);
      tile(b, r, head, y + rise + 0.11, 0.034);
    }
  }
  tile(0, w, top - 1.02, top + 0.52, 0.21);
  band(0, w, top - 0.89, top - 0.72, 0.53, cornice);
  for (let i = 0; i < 18; i++) {
    const x = (i + 0.5) * w / 18;
    mass.loft(f.rect(x - 0.12, x + 0.12, 0.49, 0.19), f.rect(x - 0.16, x + 0.16, 0.94, 0.19),
      top - 0.72, top - 0.31, lintel, { soffit: true });
  }
  band(-0.14, w + 0.14, top - 0.31, top - 0.1, 1.08, lintel);
  band(-0.18, w + 0.18, top - 0.1, top, 1.14, slate);
  for (let i = 0; i < 3; i++) f.panel(1 + i * pitch, 0.68 + (i + 1) * pitch, top + 0.04, top + 0.42, slate, 0.25);
  band(0, w, top + 0.52, top + 0.64, 0.36, lintel, -0.38);

  around(mass, core, (side, i) => {
    if (!i) return;
    const { point, length, band } = side;
    const base = i === 2 ? 11.7 : i === 1 ? 15.5 : 18.42;
    brickFace(brick, point(0), point(length), top, masonry[2], base);
    band(0, length, top - 0.1, top + 0.46, 0.045, masonry[2], -0.34);
    band(0, length, top + 0.46, top + 0.56, 0.12, cornice, -0.39);
    // Only the court end has light below the party-wall roofs.
    const count = i === 2 ? 4 : 7;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * length / count;
      for (let k = Math.ceil((base - belt - 0.39) / rise); k < 5; k++) {
        const y = belt + rise * k;
        sash(glass, side, x, 1.45, y + 0.39, y + 2.74, j + k);
      }
    }
  });
  const head = f.rect(1.7, 6.1, -17.6, -24);
  mass.block(head, { base: top, top: top + 2.44, tone: masonry[2] });
  around(mass, head, ({ point, length, band }) => {
    brickFace(brick, point(0), point(length), top + 2.44, masonry[2], top);
    band(0, length, top + 2.28, top + 2.51, 0.17, cornice, -0.18);
  });
  roofSheets(decks, head, top + 2.48, 0);
}

// Recess the long display wall on the side street. The first jamb
// clears the last Granby window where the two streets meet off square.
function shopReturn(mass, glass, side, base, height) {
  const { length, point, band } = side;
  const count = 5, pitch = length / count, depth = 0.54;
  let start = 0;
  base.push(point(0));
  for (let i = 0; i < count; i++) {
    const a = i * pitch + (i ? 0.32 : 0.94), b = (i + 1) * pitch - 0.32;
    const left = point(a, -depth), right = point(b, -depth);
    base.push(point(a), left, right, point(b));
    const bay = face(mass, left, right);
    lights(glass, bay, 0, bay.length, 0.54, height, 3, slate, i);
    bay.band(0, bay.length, 2.8, 2.96, 0.13, bronze);
    band(a, b, 0, 0.54, -0.16, slate, -depth);
    band(start, a, 0, height, 0.04, FRONTAGE.paint[6], -0.18);
    start = b;
  }
  band(start, length, 0, height, 0.04, FRONTAGE.paint[6], -0.18);
}

// The two ribbon windows on Granby turn into longer runs on the
// return. Cut the actual window storey back, leaving broad brick
// jambs at the ends and one intermediate pier on each elevation.
function ribbonBays({ mass, brick }, glass, f, outline, sill, head, panes) {
  const { length: w, point, band } = f;
  const depth = 0.49, pitch = w / 2;
  outline.push(point(0));
  let start = 0;
  for (let i = 0; i < 2; i++) {
    const a = i * pitch + (i ? 0.82 : 1.09), b = (i + 1) * pitch - (i ? 1.09 : 0.82);
    const left = point(a, -depth), right = point(b, -depth);
    outline.push(point(a), left, right, point(b));
    for (const [p, q, offset] of [[point(start), point(a), start], [point(a), left, a], [right, point(b), b - depth]]) {
      brickFace(brick, p, q, head, masonry[4], sill, { offset, rise: sill });
    }
    const bay = face(mass, left, right);
    lights(glass, bay, 0, bay.length, sill, head, panes, slate, i);
    for (let j = 1; j < panes; j++) {
      const x = j * bay.length / panes;
      bay.band(x - 0.035, x + 0.035, sill, head, 0.116, slate);
    }
    band(a - 0.06, b + 0.06, sill - 0.12, sill, 0.12, cornice, -depth);
    band(a, b, head - 0.08, head, -0.04, recess, -depth);
    start = b;
  }
  brickFace(brick, point(start), point(w), head, masonry[4], sill, { offset: start, rise: sill });
}

// Keep the high stair enclosure behind the street parapet. The two
// shorter banks of vents sit on a common curb with an open aisle
// between them. Their pitched blades are inset behind the end walls.
function cornerRoof({ mass, brick }, decks, front, top) {
  const { rect, length: w } = front;
  const stair = rect(2.1, 7.24, -15.6, -23.5);
  mass.block(stair, { base: top, top: top + 2.45, tone: masonry[4], edges: false });
  around(mass, stair, ({ point, length, band }) => {
    brickFace(brick, point(0), point(length), top + 2.45, masonry[4], top);
    band(0, length, top + 2.22, top + 2.4, 0.12, cornice);
    band(-0.18, length + 0.18, top + 2.4, top + 2.56, 0.18, slate, -0.29);
  });
  const head = rect(2.62, 6.72, -16.12, -22.98);
  mass.loft(stair, head, top + 2.45, top + 2.83, slate, { cap: true });
  roofSheets(decks, head, top + 2.85, 0);
  const pad = rect(3.1, w - 3.6, -7.5, -14.5);
  mass.block(pad, { base: top, top: top + 0.31, tone: slate, edges: false });
  roofSheets(decks, pad, top + 0.33, 0);
  for (const [a, b, height] of [[3.42, 8.24, 1.66], [10.05, w - 3.92, 2.08]]) {
    const bank = rect(a, b, -8.17, -13.83);
    const cap = top + height;
    mass.block(bank, { base: top + 0.31, top: cap, tone: recess, edges: false });
    around(mass, bank, f => {
      const { length, band, rect } = f;
      band(-0.17, 0.17, top + 0.31, cap, 0.17, cornice, -0.17);
      const rise = (height - 0.4) / 5;
      for (let k = 0; k < 5; k++) {
        const y = top + 0.39 + k * rise;
        mass.loft(rect(0.17, length - 0.17, 0.14, 0.09), rect(0.17, length - 0.17, 0.05, 0),
          y, y + rise * 0.46, silver, { cap: true, soffit: true });
      }
    });
    const lid = rect(a - 0.24, b + 0.24, -7.93, -14.07);
    const ridge = rect(a + 0.84, b - 0.84, -10.86, -11.14);
    mass.loft(lid, ridge, cap, cap + 0.43, slate, { cap: true, soffit: true });
  }
}

function corner(site, glass, decks, ring) {
  const { mass, brick } = site;
  const front = face(mass, ring[0], ring[1]), side = face(mass, ring[1], ring[2]);
  const top = 15.5, height = 3.85, trim = FRONTAGE.paint[6];
  const base = storefront(site, ring, front, 5, height, trim, trim);
  shopReturn(mass, glass, side, base, height);
  mass.block([...base, ...ring.slice(2)], { top: height, tone: trim, edges: false });

  // Mitre the charcoal fascia and the pale cap around the skew corner.
  const [x, z] = ring[1], [a, b] = front.point(front.length, 1), [u, v] = side.point(0, 1);
  const scale = 1 / (1 + (a - x) * (u - x) + (b - z) * (v - z));
  const turn = d => [x + (a + u - 2 * x) * scale * d, z + (b + v - 2 * z) * scale * d];
  const wrap = (low, high, out, tone) => {
    const edge = [front.point(0, out), turn(out), side.point(side.length, out),
      side.point(side.length, -0.3), turn(-0.3), front.point(0, -0.3)];
    mass.block(edge, { base: low, top: high, tone, edges: false, soffit: true });
  };
  wrap(height, 4.84, 0.19, trim);
  wrap(4.63, 4.72, 0.23, FRONTAGE.patina);
  wrap(4.84, 5.04, 0.47, precast);

  // Match the storey lines of the adjoining wing. Leave the brick
  // bands solid above and below each recessed run of glass.
  const belt = (bottom, head) => {
    mass.block(ring, { base: bottom, top: head, tone: precast, roof: roofs[1], soffit: true, edges: false });
    const rise = Math.max(bottom, 5.04);
    for (const f of [front, side]) {
      brickFace(brick, f.point(0), f.point(f.length), head, masonry[4], rise, { rise });
    }
  };
  let bottom = height;
  for (const sill of [6.87, 10.01, 13.15]) {
    belt(bottom, sill);
    const outline = [], head = sill + 1.28;
    ribbonBays(site, glass, front, outline, sill, head, 5);
    ribbonBays(site, glass, side, outline, sill, head, 7);
    mass.block([...outline, ...ring.slice(2)], { base: sill, top: head, tone: precast, edges: false });
    bottom = head;
  }
  belt(bottom, top);
  wrap(top - 0.19, top + 0.32, 0.11, precast);
  wrap(top + 0.32, top + 0.47, 0.23, lintel);
  roofSheets(decks, ring, top + 0.035, 0);
  cornerRoof(site, decks, front, top);
}
