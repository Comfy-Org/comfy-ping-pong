import * as THREE from 'three';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { doors } from './NorthTrim.js';
import { artsEdge, artsFront } from './MonticelloArts.js';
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
  const edge = artsEdge(id), eaves = perry ? 11.7 : 15.5;
  const tone = perry ? masonry[3] : masonry[1];
  artsFront(mass, brick, glass, back, edge, eaves, tone);
  roofSheets(decks, back, eaves + 0.035, edge);
  around(mass, back, (f, i) => {
    if (i === edge || i === (perry ? back.length - 1 : 0)) return;
    const { point, length: w, band } = f;
    brickFace(brick, point(0), point(w), eaves, tone);
    band(0, w, eaves - 0.15, eaves + 0.31, 0.055, tone, -0.29);
    band(0, w, eaves + 0.31, eaves + 0.41, 0.12, cornice, -0.36);
    if (!perry && i === 1) marketReturn(site, glass, f, eaves);
  });
  if (perry) monroe(site, glass, decks, front);
  else corner(site, glass, decks, front);
}

// Bend the ground floor into the central door pocket. Each piece of
// display glass follows the actual backing wall, including the splays.
function storefront(site, ring, f, count, height) {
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
    band(a - (i ? 0.51 : 0.25), a + 0.01, 0, height, 0.04, lintel, -0.365);
  }
  band(w - 0.26, w, 0, height, 0.04, lintel, -0.365);
  site.mass.block([...base, ...ring.slice(1)], { top: height, tone: bronze, edges: false });
  band(0, w, height - 0.12, height + 0.04, 0.44, bronze, -1.6);
}

// The school's Granby elevation has five tiers of three broad steel
// lights over a high transom. Carry the pale tiled frame to the
// projecting cornice, with the glazing set behind the pier faces.
function monroe(site, glass, decks, ring) {
  const { mass, brick, formwork } = site;
  const f = face(mass, ring[0], ring[1]);
  const { point, length: w, band } = f;
  const belt = 5.43, rise = 3.22, top = belt + 5 * rise + 1.33;
  storefront(site, ring, f, 3, 4.4);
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

// Low horizontal lights on the pale corner return contrast with
// the deep square grid on Monroe. Keep the roof back from Granby.
function corner(site, glass, decks, ring) {
  const { mass, formwork } = site;
  const f = face(mass, ring[0], ring[1]);
  const { point, length: w, band } = f;
  const top = 15.5;
  storefront(site, ring, f, 5, 3.85);
  mass.block(ring, { base: 3.85, top, tone: precast, roof: roofs[1], soffit: true });
  roofSheets(decks, ring, top + 0.035, 0);
  // Recess the ribbon lights between full-depth piers and spandrels.
  const render = (a, b, y, head) => {
    band(a, b, y, head, 0.29, precast, -0.05);
    brickFace(formwork, point(a, 0.29), point(b, 0.29), head, exchangeStone, y,
      { scale: 3.4, offset: a, rise: y });
  };
  band(0, w, 3.85, 4.14, 0.88, lintel, -0.41);
  const pitch = w / 2;
  render(0, 1.09, 4.14, top);
  render(pitch - 1.09, pitch + 1.09, 4.14, top);
  render(w - 1.09, w, 4.14, top);
  for (let i = 0; i < 2; i++) {
    const a = i * pitch + 1.09, b = (i + 1) * pitch - 1.09;
    for (let k = 0; k < 3; k++) {
      const y = 5.32 + 3.14 * k;
      lights(glass, f, a, b, y, y + 1.31, 5, slate, i + k);
      render(a, b, k ? y - 1.83 : 4.14, y - 0.14);
      band(a, b, y - 0.14, y, 0.35, cornice);
      if (k === 2) render(a, b, y + 1.31, top);
    }
  }
  const flank = face(mass, ring[1], ring[2]);
  brickFace(formwork, ring[1], ring[2], top, lintel, 3.85, { scale: 3.4 });
  marketReturn(site, glass, flank, top);
  around(mass, ring, ({ band, length }, i) => {
    if (i > 1) return;
    const lip = i ? 0.11 : 0.33;
    band(0, length, top - 0.46, top + 0.33, lip, precast, -0.39);
    band(0, length, top + 0.33, top + 0.47, lip + 0.16, lintel, -0.51);
  });
  const attic = f.rect(2.1, w - 3.6, -7.5, -23.5);
  mass.block(attic, { base: top, top: top + 2.45, tone: slate });
  roofSheets(decks, attic, top + 2.48, 0);
  around(mass, attic, ({ length, band }) => {
    for (let i = 0; i < 7; i++) band(0, length, top + 0.4 + i * 0.26, top + 0.49 + i * 0.26, 0.12, cornice);
    band(0, length, top + 2.41, top + 2.56, 0.21, silver, -0.2);
  });
}

function marketReturn({ mass }, glass, wall, top) {
  const { length: w, band } = wall;
  const n = Math.round(w / 5.3), pitch = w / n;
  for (let j = 0; j < n; j++) {
    const a = j * pitch + 0.48, b = (j + 1) * pitch - 0.48;
    lights(glass, wall, a, b, 0.52, 3.72, 3, bronze, j);
    band(a, b, 0, 0.52, 0.14, slate);
    band(a, b, 2.77, 2.91, 0.16, bronze);
    for (let k = 0; k < 3; k++) {
      const y = 5.32 + 3.14 * k;
      lights(glass, wall, a, b, y, y + 1.31, 3, slate, k + j);
      band(a - 0.08, b + 0.08, y - 0.13, y, 0.2, cornice);
    }
    const bay = wall.rect(a - 0.36, a - 0.09, 0.14, -0.04);
    mass.loft(bay, bay, 0, top - 0.46, precast);
  }
  band(0, w, 3.85, 4.14, 0.48, lintel, -0.23);
}
