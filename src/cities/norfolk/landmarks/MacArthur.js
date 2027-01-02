import { Color, Float32BufferAttribute, PlaneGeometry } from 'three';
import { STREET } from './Podium.js';
import { pierBase, porchLights, doorSills } from './GreenPorch.js';
import { northDeck } from '../props/Parking.js';
import { brickPanel, casting, roofSheets } from './parts.js';
import { marketRoofEdge, marketShop, shopAprons } from './MarketShops.js';
import { plantScreen } from './GranbyRow.js';
import { edgeFrame } from './Frontage.js';
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, shopWindows } from './StreetFront.js';

const { slate, bronze, brick, masonry, lintel, precast, cornice, recess, windows, roofs, sky, patina, lancet, silver } = FRONTAGE;

// Build the two haunches of a shallow segmental arch. Each course
// narrows the opening up to the crown, leaving a real curved soffit.
export function arch(mass, f, x, half, spring, rise, depth, back = 0, tone = lintel, n = 6) {
  for (const side of [-1, 1]) {
    const course = (i) => {
      const t = i / n;
      const opening = half * Math.sqrt(1 - t);
      const edge = x + side * (half + 0.24);
      const inner = x + side * opening;
      return f.rect(Math.min(edge, inner), Math.max(edge, inner), depth, back);
    };
    for (let i = 0; i < n; i++) {
      mass.loft(course(i), course(i + 1), spring + i * rise / n, spring + (i + 1) * rise / n,
        tone, { soffit: i === 0 });
    }
  }
  f.band(x - half - 0.24, x + half + 0.24, spring + rise, spring + rise + 0.32, depth, tone, back);
}

// Repeated brick pavilions, framed by limestone and a raking cornice.
export function pediment(mass, f, x, w, y, out, back, pitch = 0.19) {
  const { band, rect } = f;
  const h = w * pitch;
  band(x - w, x + w, y - 0.48, y, out + 0.31, cornice, back);
  band(x - w - 0.31, x + w + 0.31, y, y + 0.27, out + 0.52, lintel, back);
  const gable = (width, d) => rect(x - width, x + width, d, back);
  mass.loft(gable(w, out), gable(0.035, out), y + 0.27, y + h + 0.27, precast, { cap: true });
  for (const side of [-1, 1]) {
    const strip = (u) => rect(x + side * u - 0.44, x + side * u + 0.44, out + 0.32, back);
    mass.loft(strip(w + 0.06), strip(0), y + 0.27, y + h + 0.49, lintel, { cap: true, soffit: true });
  }
}

// Inset both public faces in the render mesh only. Keep the walk limit
// on the surveyed line, including the narrow return at the service bay.
const PORTICO = 7.6, SHOP_REVEAL = 1.36, RETURN = 6.25;
const JAMB = 3.76, PORCH = 2.62, SETBACK = 1.85, ARCADE = 1.72, LOGGIA = 5.12;
export { ARCADE as GREEN_ARCADE };

export function cinemaFootprint(ring) {
  const west = edgeFrame(ring[25], ring[26]);
  const { point } = edgeFrame(ring[27], ring[0]);
  const drive = edgeFrame(ring[21], ring[23]);
  const entry = edgeFrame(ring[19], ring[21]);
  // The arcade is open at the diagonal return. Bring the shop wall
  // round to the back of the colonnade, leaving the corner undercroft.
  const shops = edgeFrame(ring[14], ring[15]);
  return [...ring.slice(0, 15), shops.point(0, -SHOP_REVEAL), shops.point(shops.length, -SHOP_REVEAL),
    entry.point(-RETURN, -PORTICO), entry.point(entry.length - 1.38, -PORTICO),
    drive.point(0, -SETBACK), drive.point(drive.length, -SETBACK),
    ...ring.slice(23, 26), ...galleryLine(west),
    point(-JAMB), point(-JAMB, -PORCH), point(JAMB, -PORCH), point(JAMB)];
}

// The diagonal drive ends inside a deep masonry opening, under a
// shorter return of the gallery. The shutter stays behind the walk limit.
function serviceBay(mass, bricks, ring, top, shadows) {
  const f = face(mass, ring[21], ring[23]);
  const { point, length: w, band, panel } = f;
  const [x, z] = point(w / 2);
  shadows.pad(x, STREET, z, w, 1.68, Math.atan2(ring[21][1] - ring[23][1], ring[23][0] - ring[21][0]), 1.06);
  const back = -SETBACK;
  // Continue the five concrete files of the lowered drive up to the shutter.
  const file = (w - 1.56) / 5;
  band(0, w, 0, 0.012, 0, roofs[1], back);
  for (let i = 0; i < 5; i++) {
    const left = 0.78 + i * file;
    band(left + 0.012, left + file - 0.012, 0.012, 0.021, 0, cornice, back + 0.22);
  }
  band(0.78, w - 0.78, 0.012, 0.021, back + 0.19, slate, back);
  panel(0.69, w - 0.69, 0, 4.83, slate, back + 0.06, recess);
  for (let i = 1; i < 19; i++) {
    const y = i * 0.25;
    panel(0.69, w - 0.69, y, y + 0.04, roofs[1], back + 0.083);
  }
  for (const t of [0, w - 0.78]) {
    band(t, t + 0.78, 0, 4.26, 0.08, precast, back);
    band(t, t + 0.78, 0, 0.57, 0.14, cornice);
    band(t - 0.08, t + 0.86, 4.07, 4.26, 0.32, lintel, back);
  }
  arch(mass, f, w / 2, w / 2 - 0.24, 4.26, 0.68, 0.46, back);
  band(0, w, 5.26, 5.43, 0, masonry[0], back - 0.1);
  const walls = [f, face(mass, ring[23], ring[24]), face(mass, ring[24], ring[25])];
  for (const wall of walls) {
    const { length, point, band } = wall;
    if (wall !== f) brickFace(bricks, point(0), point(length), 5.26, masonry[1], 0, {});
    band(-0.1, length + 0.1, 5.26, 6.47, 0.46, lintel);
    brickFace(bricks, point(0), point(length), 10.88, masonry[1], 6.47, {});
    band(-0.1, length + 0.1, 10.88, 11.26, 0.41, cornice);
    if (wall === f) continue;
    band(-0.045, length + 0.045, 11.26, top + 0.35, 0.19, precast, -0.53);
    band(-0.1, length + 0.1, top + 0.35, top + 0.52, 0.34, silver, -0.65);
  }
  // Fold the attic round the chamfer. The intake sits in the shadow
  // of a brick head, with the blades sloping down towards the drive.
  const sill = 12.11, head = 17.68;
  const rear = back - 0.1;
  band(0, w, 11.55, top - 1.04, -0.18, masonry[1], rear);
  panel(1.08, w - 1.08, sill, head, slate, -0.16);
  const returns = [[point(0, rear), point(0, 0.29)], [point(w, 0.29), point(w, rear)]];
  for (const [a, b] of returns) {
    brickFace(bricks, a, b, top - 1.04, masonry[1], sill, { rise: sill });
  }
  band(0, w, 11.26, sill, 0.48, precast, rear);
  band(0, w, sill - 0.24, sill, 0.64, lintel, -0.24);
  for (const [l, r] of [[0, 1.08], [w - 1.08, w]]) {
    band(l, r, sill, head, 0.39, masonry[1], -0.23);
    brickFace(bricks, point(l, 0.39), point(r, 0.39), head, masonry[1], sill, { rise: sill });
  }
  band(w / 2 - 0.11, w / 2 + 0.11, sill, head, 0.36, bronze, -0.2);
  const blade = d => f.rect(1.08, w - 1.08, d, d - 0.085);
  for (let i = 0; i < 13; i++) {
    const y = sill + i * (head - sill) / 13;
    mass.loft(blade(0.29), blade(-0.14), y, y + 0.32, patina, { cap: true, soffit: true });
  }
  band(-0.06, w + 0.06, head, head + 0.52, 0.63, lintel, rear);
  band(0, w, head + 0.52, top - 1.04, 0.29, masonry[1], -0.24);
  brickFace(bricks, point(0, 0.29), point(w, 0.29), top - 1.04, masonry[1], head + 0.52, {});
  band(-0.09, w + 0.09, top - 1.04, top - 0.91, 0.51, cornice, rear);

  // Return the cornice under the low copper hip between galleries.
  const eaves = f.rect(-0.12, w + 0.12, 0.62, -4.1);
  const crest = f.rect(1.64, w - 1.64, -1.52, -2.04);
  mass.block(eaves, { base: top - 0.91, top: top - 0.72, tone: lintel, soffit: true, edges: false });
  hipRoof(mass, eaves, crest, top - 0.72, top + 1.12, patina);
  band(1.54, w - 1.54, top + 1.12, top + 1.26, -1.45, patina, -2.11);
}

// Cut the upper four bays back into the roof as well as the wall. The
// outer shops retain their shallow returns at the two street corners.
function galleryLine({ length: w, point }) {
  const bay = w / 6;
  return [point(0, -ARCADE), point(bay, -ARCADE), point(bay, -LOGGIA),
    point(w - bay, -LOGGIA), point(w - bay, -ARCADE), point(w, -ARCADE)];
}

// The raised terrace projects over the middle arches. Chamfer both
// corners of the slab and carry the running bond around its returns.
function cinemaTerrace(mass, bricks, f, bay) {
  const { point, band } = f;
  const l = bay, r = 5 * bay;
  // Offset both legs of each mitre. The cornice and balustrade
  // follow the same five faces, including the short end returns.
  const rim = d => {
    const shift = (Math.SQRT2 - 1) * d;
    return [point(l - d, 0), point(l - d, 0.82 + shift),
      point(l + 1.42 - shift, 2.24 + d), point(r - 1.42 + shift, 2.24 + d),
      point(r + d, 0.82 + shift), point(r + d, 0)];
  };
  const slab = (d, base, top, tone) => mass.block(rim(d), { base, top, tone, edges: false, soffit: true });
  slab(0.24, 5.26, 5.62, cornice);
  slab(0.14, 5.62, 6.47, lintel);
  const edge = rim(0);
  // Leave two deep openings in the brickwork for the louvres.
  const bays = [l + 5.46, r - 5.46];
  const cuts = [];
  const bond = (a, b) => brickFace(bricks, a, b, 10.29, masonry[0], 6.47, { rise: 6.47 });
  for (const t of bays) {
    bond(cuts.at(-1) ?? edge[2], point(t - 3, 2.24));
    cuts.push(point(t - 3, 2.24), point(t - 3, 1.86), point(t + 3, 1.86), point(t + 3, 2.24));
  }
  bond(cuts.at(-1), edge[3]);
  mass.block([...edge.slice(0, 3), ...cuts, ...edge.slice(3)],
    { base: 6.47, top: 10.29, tone: masonry[0], edges: false });
  for (const t of bays) {
    band(t - 3, t + 3, 6.47, 10.29, 1.89, recess, 1.85);
    for (const u of [t - 3.08, t + 3.08]) band(u - 0.11, u + 0.11, 6.47, 10.29, 2.35, precast, 1.87);
    band(t - 3.36, t + 3.36, 6.47, 6.74, 2.43, lintel, 1.86);
    band(t - 3.36, t + 3.36, 10.02, 10.29, 2.41, lintel, 1.86);
    const blade = out => f.rect(t - 2.99, t + 2.99, out, out - 0.09);
    for (let i = 0; i < 5; i++) {
      const y = 6.82 + i * 0.65;
      mass.loft(blade(2.29), blade(2.04), y, y + 0.38, cornice, { cap: true, soffit: true });
    }
  }
  mass.loft(rim(0.04), rim(0.31), 10.29, 10.49, cornice, { soffit: true });
  slab(0.23, 10.49, 11.13, lintel);
  slab(0.34, 11.13, 11.26, bronze);
  for (let i = 1; i < edge.length; i++) {
    const a = edge[i - 1], b = edge[i];
    const rail = face(mass, a, b);
    if (i !== 3) bond(a, b);
    rail.band(0, rail.length, 11.26, 11.46, 0.13, precast, -0.22);
    const n = Math.ceil(rail.length / 0.24);
    for (let j = 0; j < n; j++) {
      const t = rail.length * j / n, w = j % 5 ? 0.021 : 0.044;
      rail.band(t - w, t + w, 11.46, 12.34, w, patina, -w);
    }
    for (const y of [11.55, 12.14]) rail.band(0, rail.length, y, y + 0.05, 0.05, patina, -0.05);
    rail.band(0, rail.length, 12.33, 12.42, 0.08, bronze, -0.08);
  }
  for (const t of [l + 1.6, 2 * bay, 4 * bay, r - 1.6]) {
    band(t - 0.51, t + 0.51, 11.26, 12.46, 2.46, precast, 1.55);
    band(t - 0.59, t + 0.59, 12.46, 12.64, 2.55, lintel, 1.46);
    f.panel(t - 0.35, t + 0.35, 11.55, 12.28, cornice, 2.47);
  }
}

// Reflective glass between the green mullions, shared by the two
// cinema pavilions and the recessed displays along the plaza.
function arcadeScreen(panes, { band, point }) {
  const [a, b] = point(0), [u, v] = point(1);
  return (l, r, base, head, depth, divisions, transom) => {
    const [px, pz] = point((l + r) / 2, depth + 0.036);
    panes.add(new PlaneGeometry(r - l, head - base), px, (base + head) / 2, pz, Math.atan2(v - b, a - u));
    for (let i = 0; i <= divisions; i++) {
      const c = l + (r - l) * i / divisions;
      band(c - 0.074, c + 0.074, base, head, depth + 0.21, patina, depth);
    }
    for (const y of transom ? [base, transom, head - 0.15] : [base, head - 0.15]) band(l, r, y, y + 0.15, depth + 0.22, patina, depth);
  };
}

// The open terrace faces the avenue. Set the glazed doors at the
// back of the portico and carry each copper hip on three round shafts.
function terraceWing(mass, decks, { point, band, rect }, l, r, top, screen, wall) {
  const back = -LOGGIA, glass = -3.47;
  band(l, r, 11.26, 16.48, glass, slate, back);
  screen(l + 0.17, r - 0.17, 11.3, 16.48, glass, 8, 14.51);
  for (const c of [l + 0.48, (l + r) / 2, r - 0.48]) {
    const shaft = radius => Array.from({ length: 12 }, (_, i) => {
      const angle = i * Math.PI / 6;
      return point(c + radius * Math.cos(angle), 0.77 - radius * Math.sin(angle));
    });
    band(c - 0.37, c + 0.37, 11.26, 11.54, 1.14, cornice, 0.4);
    mass.loft(shaft(0.35), shaft(0.27), 11.54, 11.73, precast);
    mass.loft(shaft(0.27), shaft(0.23), 11.73, 16.06, lintel);
    mass.loft(shaft(0.23), shaft(0.37), 16.06, 16.3, precast);
    band(c - 0.4, c + 0.4, 16.3, 16.48, 1.17, lintel, 0.37);
  }
  mass.block(rect(l, r, 1.3, back), { base: 16.48, top: 16.83, tone: cornice, edges: false, soffit: true });
  band(l, r, 16.83, 17.12, 1.51, lintel, back);
  band(l, r, 17.12, 17.28, 1.63, patina, back);
  hipRoof(mass, rect(l, r, 1.63, -3.63), rect(l + 1.68, r - 1.68, -0.87, -1.13),
    17.28, 18.68, patina);
  // Step the brick parapet behind the ridge and meet the main roof.
  wall(l, r, 17.28, top - 1.51, -2.26, back);
  band(l, r, top - 1.51, top - 1.22, -2.04, lintel, back);
  const skirt = rect(l, r, -2.19, back), crest = rect(l, r, back + 0.23, back);
  mass.loft(skirt, crest, top - 1.22, top + 0.09, patina, { cap: true });
  roofSheets(decks, [skirt[0], skirt[1], crest[1], crest[0]], top - 1.19, 0, 1.65, 1.31 / (LOGGIA - 2.42), patina);
}

// The cinema entrance rises a storey above the two recessed loggias.
// Set the brick shoulders forward of the columns and return the stone
// window surround all the way to the glass, inside the terrace rail.
function cinemaPavilion(mass, bricks, panes, decks, f, bay, top, x, { terrace = false } = {}) {
  const { band, point, rect } = f;
  const half = 5.72, back = -LOGGIA;
  const screen = arcadeScreen(panes, f);
  const wall = (l, r, base, head, out, rear) => {
    band(l, r, base, head, out, masonry[0], rear);
    const a = point(l, out), b = point(r, out);
    for (const [from, to] of [[point(l, rear), a], [a, b], [b, point(r, rear)]])
      brickFace(bricks, from, to, head, masonry[0], base, { rise: base });
  };

  // Two bays on each side. A flat stone soffit spans from the glazing
  // to the columns. The brick attic hides most of the shallow metal roof.
  for (const [l, r] of [[x - 2 * bay, x - half], [x + half, x + 2 * bay]]) {
    if (terrace) {
      terraceWing(mass, decks, f, l, r, top, screen, wall);
      continue;
    }
    const middle = (l + r) / 2, eave = top - 1.16;
    band(l, r, 11.26, 17.03, -3.47, slate, back);
    screen(l + 0.16, r - 0.16, 11.31, 17.03, -3.47, 6, 15.14);
    for (const c of [l + 0.34, middle, r - 0.34]) {
      band(c - 0.28, c + 0.28, 11.26, 16.56, -0.73, lintel, -1.36);
      band(c - 0.39, c + 0.39, 16.56, 17.03, -0.6, precast, -1.49);
    }
    band(l, r, 17.03, 17.53, -0.34, cornice, back);
    band(l, r, 17.53, 17.84, -0.12, lintel, back);
    band(l, r, 17.84, 17.97, -0.06, patina, back);
    wall(l, r, 17.97, eave - 0.27, -0.52, back);
    band(l, r, eave - 0.27, eave, -0.25, lintel, back);
    mass.loft(rect(l, r, -0.36, back), rect(l, r, back + 0.23, back),
      eave, top + 0.09, patina, { cap: true });
    for (let j = 1; j < 9; j++) {
      const t = l + j * (r - l) / 9;
      const rib = d => rect(t - 0.035, t + 0.035, d, d - 0.18);
      mass.loft(rib(-0.28), rib(back + 0.34), eave, top + 0.14, patina, { cap: true });
    }
    band(l, r, top, top + 0.25, back + 0.42, silver, back - 0.34);
  }

  const centre = (w, y, h, out, tone, rear = back) => band(x - w, x + w, y, h, out, tone, rear);
  const front = 1.27, glassLine = 0.32, light = 2.96;
  const spring = 15.64, rise = 1.31;
  // On the open side the pavilion cheeks are visible all the way
  // to the doors. Return the brick and stone along those walls.
  const rearPier = terrace ? back : -0.16;
  centre(terrace ? 3.44 : half, 11.26, 21.92, -0.12, recess);
  for (const side of [-1, 1]) {
    const pier = x + side * (half + 3.44) / 2, width = (half - 3.44) / 2;
    wall(pier - width, pier + width, 11.26, 20.18, 0.46, rearPier);
    band(pier - width - 0.09, pier + width + 0.09, 20.18, 20.54, 0.72, lintel, rearPier - 0.01);
    band(pier - width, pier + width, 20.54, 21.92, 0.46, precast, rearPier - 0.01);
    const jamb = x + side * (light + 0.24);
    band(jamb - 0.24, jamb + 0.24, 11.26, 20.81, front, lintel, -0.16);
    // The horizontal cornice breaks at the projected centre light.
    const c = x + side * (half + 2.37) / 2, w = (half - 2.37) / 2;
    band(c - w, c + w, 21.59, 21.92, 1.04, cornice, 0.45);
    band(c - w - 0.15, c + w + 0.15, 21.92, 22.18, 1.25, lintel, 0.38);
  }
  centre(light, 11.26, spring + rise, glassLine, slate);
  screen(x - light, x + light, 11.3, spring + rise, glassLine, 4, 14.34);
  arch(mass, f, x, light, spring, rise, front, glassLine + 0.04);
  centre(light, spring + rise + 0.32, 18.42, front, lintel, -0.16);
  if (terrace) {
    // Four stone panels below the transom continue the glazing grid.
    for (let j = 0; j < 4; j++) {
      const a = x - light + j * light / 2, b = a + light / 2;
      f.panel(a + 0.09, b - 0.09, 17.34, 18.32, precast, front + 0.01, cornice);
      band(a + 0.18, b - 0.18, 17.4, 18.23, front + 0.09, lintel, front);
    }
  }
  centre(light, 18.42, 20.16, glassLine, slate);
  screen(x - light, x + light, 18.42, 20.16, glassLine, 4);
  centre(light, 20.16, 20.81, front, lintel, -0.16);
  centre(3.61, 20.81, 21.05, front + 0.2, cornice, -0.16);
  centre(3.45, 21.05, 21.92, 0.46, precast, -0.16);

  // Keep the stone pediment at the street. At the back, pitch the
  // roof down from the lantern to clear the first bank of skylights.
  const rear = -10.1, ridge = 24.68, hipLine = -5.85, drip = rear - 0.19;
  centre(half, top, 21.92, back, precast, rear);
  mass.loft(rect(x - half, x + half, 0.46, rear), rect(x - 0.04, x + 0.04, 0.46, hipLine),
    21.92, ridge, precast, { cap: true });
  const eave = 22.29, peak = ridge + 0.37, run = half + 0.34;
  const skirt = rect(x - run, x + run, 0.37, drip);
  const crest = rect(x - 0.06, x + 0.06, 0.37, hipLine);
  centre(run, 21.92, eave, 0.37, lintel, drip);
  mass.loft(skirt, crest, eave, peak, patina, { cap: true, soffit: true });
  for (const i of [1, 2, 3]) {
    const j = (i + 1) % 4;
    const slope = (peak - eave) / (i === 2 ? hipLine - drip : run - 0.06);
    roofSheets(decks, [skirt[i], skirt[j], crest[j], crest[i]], eave + 0.036, 0, 1.65, slope, patina);
  }
  centre(0.15, peak - 0.04, peak + 0.14, 1.35, patina, hipLine);
  for (const side of [-1, 1]) {
    const strip = (t, width, out, behind) => rect(x + side * t - width, x + side * t + width, out, behind);
    const rake = (out, behind, width, lift, tone) => {
      mass.loft(strip(half + 0.15, width, out, behind), strip(0, width, out, behind),
        21.92 + lift, ridge + lift, tone, { cap: true, soffit: true });
    };
    rake(1.03, 0.37, 0.5, 0, cornice);
    rake(1.31, 0.35, 0.35, 0.26, lintel);
    rake(1.36, 0.32, 0.19, 0.47, patina);
    mass.loft(strip(run, 0.11, drip + 0.11, drip - 0.11), strip(0.06, 0.11, hipLine + 0.11, hipLine - 0.11),
      eave + 0.08, peak + 0.08, patina, { cap: true });
  }
  // Give the hip a continuous raised drum above the main ridge.
  const hip = r => rect(x - r, x + r, -6.14 + r, -6.14 - r);
  centre(1.51, 23.48, 25.42, -4.63, precast, -7.65);
  centre(1.59, 25.42, 25.68, -4.55, bronze, -7.73);
  centre(1.77, 25.68, 25.92, -4.37, lintel, -7.91);
  // The terrace has a taller glazed lantern in cinemaFrontage.
  if (!terrace) hipRoof(mass, hip(1.86), hip(0.14), 25.92, 27.16, patina);
}

// Shared setting-out for the piers, recessed shopfronts and the
// three stone thresholds that lead into them from the gallery walk.
export function terraceOpenings(bay) {
  const start = bay + 1.42, pitch = (4 * bay - 2.84) / 3;
  return [-2.94, -LOGGIA + 0.18, -2.94].map((front, i) => ({
    l: start + i * pitch, r: start + (i + 1) * pitch, front,
  }));
}

// Three wide openings support the projecting terrace. Keep the feet on
// the survey line and bring only the heads forward over the public walk.
function terraceArcade(mass, f, bricks, panes, bay, turn, shadows) {
  const { point, rect, band } = f;
  const openings = terraceOpenings(bay);
  const start = openings[0].l, end = openings.at(-1).r;
  const back = openings[1].front, spring = 3.98;
  const [cx, cz] = point(3 * bay, 0.62);
  shadows.pad(cx, STREET, cz, 4 * bay - 1.4, 2.84, turn, 1.45, 0.49);
  band(bay, 5 * bay, 0, 5.26, back, recess, -LOGGIA);
  for (const [l, r, a, b] of [[bay, start, 0.82, 2.22], [end, 5 * bay, 2.22, 0.82]]) {
    mass.block([point(l, a), point(r, b), point(r, back), point(l, back)],
      { base: spring, top: 5.26, tone: lintel, edges: false, soffit: true });
    band(l, r, 0, spring, 0.04, masonry[1], back);
    brickFace(bricks, point(l, 0.04), point(r, 0.04), spring, masonry[1], 0.42, {});
    band(l, r, 0.018, 0.42, 0.13, cornice);
  }
  for (const { l, r, front } of openings) {
    const pitch = r - l, x = (l + r) / 2, radius = pitch / 2 - 0.42;
    // A shallow arch at the balcony lip opens into a taller flat
    // coffer. Return the transverse beams to the recessed shop wall.
    const rise = 0.79, head = spring + rise;
    for (const side of [-1, 1]) {
      const section = t => side < 0 ? rect(l, x - radius * t, 2.22, 1.47) : rect(x + radius * t, r, 2.22, 1.47);
      const height = t => spring + rise * (1 - t * t);
      for (let j = 0; j < 8; j++) {
        const a = 1 - j / 8, b = 1 - (j + 1) / 8;
        mass.loft(section(a), section(b), height(a), height(b), lintel, { soffit: !j });
      }
      const pier = x + side * radius;
      band(Math.min(pier, pier + side * 0.42), Math.max(pier, pier + side * 0.42),
        spring, 5.26, 1.47, precast, back);
    }
    band(l, r, head, 5.26, 2.22, lintel, 1.47);
    band(l + 0.42, r - 0.42, 5.16, 5.26, 1.47, cornice, front);
    band(l + 0.42, r - 0.42, head, 5.16, front + 0.34, precast, front);
    band(l + 0.42, r - 0.42, 4.86, 5.16, -0.28, lintel, -0.82);
    if (front !== back) {
      band(l, r, 0, 5.26, front, masonry[2], back);
      const jamb = l === start ? r : l;
      const a = point(jamb, front), b = point(jamb, back);
      brickFace(bricks, ...(l === start ? [a, b] : [b, a]), spring, masonry[1], 0.4, {});
    } else {
      // A second, lower head over the two pairs of entrance doors.
      band(l, r, 3.66, 3.87, front + 1.96, cornice, front);
      band(l, r, 3.87, 3.98, front + 1.99, lintel, front);
      for (const s of [-1, 1]) {
        const c = x + s * (pitch - 0.94) / 6;
        for (const d of [-0.16, 0.16]) band(c + d - 0.03, c + d + 0.03, 0.94, 1.69, front + 0.19, silver, front);
      }
    }
    const [dx, dz] = point(x, front);
    shadows.pad(dx, STREET, dz, pitch, 0.4, turn, 1.34, 0.46);
    const [px, pz] = point(x, front + 0.044);
    panes.add(new PlaneGeometry(pitch - 0.94, 4.61), px, 2.4, pz, turn);
    const bar = (a, b, y, h) => band(a, b, y, h, front + 0.18, patina, front);
    for (let k = 0; k <= 6; k++) {
      const t = x + (k - 3) * (pitch - 0.94) / 6;
      bar(t - 0.07, t + 0.07, 0.04, 4.76);
    }
    for (const y of [0.04, 2.66, 3.64, 4.62]) bar(l + 0.39, r - 0.39, y, y + 0.14);
  }
  for (const x of [start, ...openings.map(o => o.r)]) {
    const [px, pz] = point(x, -0.18);
    shadows.pad(px, STREET, pz, 0.86, 0.83, turn, 0.59);
    shadows.pad(px, STREET, pz, 0.82, 0.82, turn, 0.16, 0.68);
    const shaft = r => Array.from({ length: 12 }, (_, j) => {
      const a = j * Math.PI / 6;
      return point(x + r * Math.cos(a), -0.18 - r * Math.sin(a));
    });
    band(x - 0.42, x + 0.42, 0, 0.4, 0.24, cornice, -0.61);
    mass.loft(shaft(0.4), shaft(0.35), 0.4, 0.61, precast);
    mass.loft(shaft(0.35), shaft(0.29), 0.61, 3.09, lintel);
    mass.loft(shaft(0.29), shaft(0.41), 3.09, 3.32, precast);
    band(x - 0.44, x + 0.44, 3.32, 3.58, 0.32, cornice, -0.68);
    const head = d => rect(x - 0.42, x + 0.42, d, -ARCADE);
    mass.loft(head(0.32), head(2.22), 3.58, spring, precast, { soffit: true });
  }
}

function brickDiamonds(mass, { band, rect }, l, r) {
  const x = (l + r) / 2;
  // Recessed diamond brickwork between the stone belts.
  for (const y of [6.89, 10.29]) band(l + 0.34, r - 0.34, y, y + 0.17, 0.16, masonry[2]);
  for (const t of [l + 0.34, r - 0.51]) band(t, t + 0.17, 7.06, 10.29, 0.16, masonry[2]);
  for (const t of [x - 1.47, x + 1.47]) {
    for (const [half, d, tone] of [[1.39, 0.11, masonry[2]], [1.04, 0.14, brick[0]], [0.62, 0.17, masonry[0]]]) {
      const diamond = radius => rect(t - radius, t + radius, d, 0);
      mass.loft(diamond(0.02), diamond(half), 8.67 - half, 8.67, tone, { soffit: true });
      mass.loft(diamond(half), diamond(0.02), 8.67, 8.67 + half, tone, { cap: true });
    }
  }
}

// The street turns from the Green under the limestone arches. Set the
// shops behind the piers and close the continuous soffit over the walk.
function gallery({ mass, glass: panes }, bricks, f, top, shadows, decks) {
  const { length: w, band, rect, point } = f;
  const [a, b] = point(0), [u, v] = point(w);
  const turn = Math.atan2(v - b, a - u);
  const bays = 6, pitch = w / bays;
  const back = -ARCADE;
  const [sx, sz] = point(w / 2, back / 2);
  shadows.pad(sx, STREET, sz, w, ARCADE, turn, 1.62, 0.42);
  terraceArcade(mass, f, bricks, panes, pitch, turn, shadows);
  band(0, w, 5.26, 11.26, 0, masonry[0], -LOGGIA);
  band(0, w, 5.26, 5.73, 0.53, precast);
  band(0, w, 5.73, 6.47, 0.32, lintel);
  band(0, w, 10.88, 11.26, 0.41, cornice);
  cinemaTerrace(mass, bricks, f, pitch);
  cinemaPavilion(mass, bricks, panes, decks, f, pitch, top, 3 * pitch, { terrace: true });
  for (const j of [0, bays - 1]) {
    const l = j * pitch, r = l + pitch, x = l + pitch / 2;
    band(l, r, 0, 0.018, 0, cornice, back);
    const [px, pz] = point(x, back + 0.064);
    panes.add(new PlaneGeometry(pitch - 0.64, 4.34), px, 2.27, pz, turn);
    const bar = (left, right, y, h) => band(left, right, y, h, back + 0.17, patina, back);
    for (let i = 1; i < 6; i++) {
      const t = l + 0.32 + (pitch - 0.64) * i / 6;
      bar(t - 0.055, t + 0.055, 0.09, 4.44);
    }
    bar(l, r, 2.7, 2.88);
    bar(l, r, 0.03, 0.23);
    arch(mass, f, x, pitch / 2 - 0.24, 3.96, 0.98, 0.46, back);
    mass.loft(rect(l + 0.54, r - 0.54, 1.26, back), rect(l + 0.54, r - 0.54, back + 0.24, back),
      3.1, 4.01, patina, { cap: true, soffit: true });
    band(l + 0.54, r - 0.54, 2.91, 3.1, 1.26, lancet, 1.15);
    brickFace(bricks, point(l), point(r), 10.88, masonry[1], 6.47);
    brickDiamonds(mass, f, l, r);
    // The two gallery ends have the same low copper eave. Set the
    // glazing inside the masonry, with stone returns on both jambs.
    const reveal = -0.52;
    band(l, r, 11.26, 12.43, 0.86, lintel, back);
    band(l, r, 12.43, 16.88, reveal, recess, back);
    arcadeScreen(panes, f)(l + 0.74, r - 0.74, 12.43, 16.88, reveal, 5, 15.78);
    for (const c of [l + 0.37, r - 0.37]) {
      band(c - 0.37, c + 0.37, 12.43, 16.88, 0.74, precast, back);
      band(c - 0.27, c + 0.27, 12.43, 16.57, 0.94, lintel, 0.65);
      band(c - 0.42, c + 0.42, 16.57, 16.88, 1.08, cornice, 0.62);
    }
    band(l + 0.46, r - 0.46, 12.26, 12.51, 1.04, precast, reveal);
    band(l, r, 16.88, 17.28, 1.13, cornice, back);
    band(l, r, 17.28, 17.62, 1.46, lintel, back);
    // Pitch the standing seams back to the roof behind the gallery.
    // The end hip shares its diagonal with the short face on the Green.
    const hip = j === bays - 1;
    const eave = rect(l, hip ? r + 0.88 : r, 1.46, back);
    const ridge = rect(l, r, back + 0.24, back);
    mass.loft(eave, ridge, 17.62, 19.56, patina, { cap: true });
    roofSheets(decks, [eave[0], eave[1], ridge[1], ridge[0]], 17.65, 0, 1.65, 1.94 / (1.22 - back), patina);
    if (hip) roofSheets(decks, [eave[1], eave[2], ridge[2], ridge[1]], 17.65, 0, 1.65, 1.94 / 0.88, patina);
    band(l, r, 19.56, top + 0.18, back + 0.24, precast, back);
    band(l, r, top + 0.18, top + 0.35, back + 0.35, silver, back);
  }
  for (const i of [0, bays]) {
    // The sidewalk bends into the service drive at the first arch.
    // Keep that jamb on the inner line of the arcade below its capital.
    const c = i === 0 ? 0.36 : w - 0.36;
    const inset = i === 0 ? 1.14 : 0;
    const [px, pz] = point(c, -inset - 0.18);
    shadows.pad(px, STREET, pz, 0.86, 0.83, turn, 0.59);
    band(c - 0.36, c + 0.36, 0.018, 4.94, 0.16 - inset, masonry[2], back);
    band(c - 0.42, c + 0.42, 0, 0.41, 0.24 - inset, cornice, -0.65 - inset);
    band(c - 0.48, c + 0.48, 3.45, 3.96, 0.51, precast, -0.72 - inset);
  }
  // The corner pier turns back onto the north wall.
  band(w - 0.83, w + 0.21, 0, 5.24, 0.24, lintel, back);
  for (const [base, high, depth, tone] of [
    [5.24, 6.47, 0.68, lintel], [6.47, 10.88, 0.59, masonry[0]],
    [10.88, 12.11, 0.67, lintel], [12.11, 17.28, 0.62, precast],
  ]) band(w - 0.68, w + depth, base, high, 1.01, tone, -1.18);
}

// On the Green the auditorium is blind above the small pediment.
// The belt between the two brick courses stops at the projecting
// entrance, but the upper panels run straight behind it to the deck.
function lawnWall({ mass, formwork }, bricks, a, b, top, west) {
  const f = face(mass, a, b);
  const { length: w, point, band, rect } = f;
  const l = west ? 0 : 5.43, r = west ? w - 5.43 : w;
  const turn = Math.atan2(b[1] - a[1], a[0] - b[0]);
  // The cast wall is continuous between the brick bands. Bed the
  // units on a stone backing so the joints never open onto the sky.
  function slabs(start, end, base, high, depth, upper = false) {
    // Full-height precast leaves sit above a shorter belt of ashlar.
    // The shadow behind each bevel continues down to the water table.
    const count = Math.round((end - start) / (upper ? 2.94 : 1.87));
    const pitch = (end - start) / count;
    band(start, end, base, high, 0.06, cornice, -0.08);
    for (let i = 0; i < count; i++) {
      const [x, z] = point(start + (i + 0.5) * pitch);
      // The auditorium projects over the brickwork. Fold the foot of
      // each panel back onto the ledge and tuck its head under the cap.
      const section = (y, d) => [y, pitch - 0.036, d, 0, d / 2];
      if (upper) {
        // Broad faces with a battered foot and a deep chamfer at each
        // joint. Let the head disappear into shadow under the coping.
        const light = [1.06, 1.12, 1.03, 1.09][i % 4];
        const leaf = [section(base, 0.35), section(base + 0.26, depth),
          section(base + 1.04, depth), section(high - 0.92, depth),
          section(high - 0.21, depth), section(high, 0.39)];
        formwork.add(casting(leaf, 0.13, [0.42, 0.73, light, light, 0.84, 0.52]), x, 0, z, turn);
      } else {
        const out = depth - (i % 3 === 1 ? 0.045 : 0);
        const light = [1.12, 1.04, 1.08, 1.14][i % 4];
        const leaf = [section(base, out - 0.045), section(base + 0.08, out),
          section(high - 0.15, out), section(high - 0.035, out - 0.018)];
        formwork.add(casting(leaf, 0.06, [0.56, light, light, 0.72]), x, 0, z, turn);
      }
    }
  }
  // The deep green plinth turns down into a dark stone foot.
  band(l, r, 0, 0.22, 0.17, slate);
  band(l, r, 0.22, 0.94, 0.15, patina);
  brickFace(bricks, point(l, 0.15), point(r, 0.15), 0.94, patina, 0.22);
  band(l, r, 0.94, 1.05, 0.19, bronze);
  // Carry the red bond across the control joints in both storeys.
  // The upper wall sits over a sloping stone water table, leaving a
  // continuous shadow beneath the panels along the two lawn approaches.
  const count = Math.round((r - l) / 5.46), pitch = (r - l) / count;
  for (const [y, h] of [[1.05, 5.05], [6.89, 11.42]]) {
    band(l, r, y, h, 0.048, masonry[2]);
    for (let i = 0; i < count; i++) {
      const start = l + i * pitch, end = start + pitch - 0.048;
      const out = i % 2 ? 0.13 : 0.16;
      band(start, end, y, h, out, masonry[0]);
      // Turn the last course upright beneath the limestone drip.
      brickFace(bricks, point(start, out), point(end, out), h - 0.24, masonry[0], y, { offset: start, rise: y });
      const [x, z] = point((start + end) / 2, out + 0.024);
      bricks.add(brickPanel(0.24, end - start, masonry[0], { rise: start }).rotateZ(Math.PI / 2), x, h - 0.12, z, turn);
    }
    band(l, r, h, h + 0.13, 0.26, cornice);
    band(l, r, h + 0.13, h + 0.3, 0.33, lintel);
  }
  slabs(l, r, 5.35, 6.89, 0.23);
  const ledge = d => [point(l, d), point(r, d), point(r), point(l)];
  mass.loft(ledge(0.28), ledge(0.58), 11.72, 12.06, cornice, { cap: true });
  // Only the low gallery returns around the corner. The taller
  // auditorium starts on its back line, leaving the eave in silhouette.
  const span = west ? ARCADE : 0;
  if (west) {
    band(-0.86, span, 12.06, 16.88, 0.57, precast, -0.82);
    band(-1.13, span, 16.88, 17.28, 0.71, cornice, -0.87);
    band(-1.46, span, 17.28, 17.62, 0.88, lintel, -0.91);
  }
  // The survey splits at the entrance axis. Bring both cladding
  // runs to that joint, carrying the full thickness of the coping
  // around the slight change in bearing above the gable.
  const section = d => rect(span, w, d, -0.18);
  band(span, w, 12.06, 12.31, 0.26, slate, -0.12);
  mass.loft(section(0.29), section(0.57), 12.31, 12.56, cornice, { soffit: true });
  slabs(span, w, 12.56, top - 0.36, 0.52, true);
  band(span, w, top - 0.36, top - 0.24, 0.56, cornice, -0.36);
  band(span, w, top - 0.24, top + 0.18, 0.62, precast, -0.36);
  mass.loft(section(0.71), section(0.63), top + 0.18, top + 0.32, lintel, { cap: true, soffit: true });
  band(span, w, top + 0.32, top + 0.4, 0.66, silver, -0.44);
}

// Carry the fan paving into the same splayed jambs as the door screen.
export function greenSill(ring) {
  const { point } = edgeFrame(ring[27], ring[0]);
  return [point(-JAMB), point(JAMB), point(-3.39, -PORCH), point(3.39, -PORCH)];
}

// Two pairs of doors between fixed sidelights, with a continuous
// transom above. Keep even the pull rails behind the surveyed line.
function greenDoors(panes, { point, band }, turn) {
  const pitch = 3.4 / 3, depth = 0.11 - PORCH;
  const section = (l, r, low, high, d) => {
    const [x, z] = point((l + r) / 2, d);
    const pane = new PlaneGeometry(r - l, high - low);
    const uv = pane.attributes.uv;
    for (let i = 0; i < uv.count; i++)
      uv.setXY(i, 0.5 + (uv.getX(i) ? -l : -r) / 6.8, (uv.getY(i) ? high : low) / 4);
    panes.add(pane, x, (low + high) / 2, z, turn);
  };
  band(-3.44, 3.44, 0, 4, depth - 0.04, recess, -PORCH);
  for (let i = -3; i < 3; i++) {
    const l = i * pitch, r = l + pitch;
    const door = i >= -2 && i < 2;
    const d = depth + (door ? 0 : 0.15);
    section(l, r, 0.13, 2.61, d);
    band(l, r, 0, door ? 0.26 : 0.44, d + 0.07, door ? silver : patina, d - 0.04);
    band(l, r, 0.9, 1.01, d + 0.074, patina, d);
    if (door) {
      const u = i % 2 ? l + 0.16 : r - 0.16;
      band(u - 0.026, u + 0.026, 0.78, 1.48, d + 0.21, silver, d + 0.16);
      for (const y of [0.83, 1.39]) band(u - 0.025, u + 0.025, y, y + 0.052, d + 0.18, silver, d);
    }
  }
  section(-3.4, 3.4, 2.61, 3.94, depth + 0.16);
  for (let i = -3; i <= 3; i++) {
    const x = i * pitch, width = i % 2 ? 0.046 : 0.073;
    band(x - width, x + width, 0, 4, depth + 0.25, patina, -PORCH);
  }
  band(-3.45, 3.45, 2.51, 2.72, depth + 0.31, patina, -PORCH);
  band(-3.46, 3.46, 3.86, 4.02, depth + 0.32, slate, -PORCH);
}

// A shallow stone pediment with a recessed tympanum. Each metal
// roof plane goes all the way back to the high auditorium wall.
function greenGable(mass, { band, rect }, front) {
  band(-5.48, 5.48, 10.41, 11.47, front, lintel, -0.08);
  band(-5.63, 5.63, 11.47, 11.64, front + 0.22, cornice, -0.08);
  band(-5.83, 5.83, 11.64, 11.89, front + 0.45, lintel, -0.08);
  const base = 11.89, peak = 14.47;
  mass.loft(rect(-5.72, 5.72, front, -0.1), rect(-0.04, 0.04, front, -0.1),
    base, peak, precast, { cap: true });
  for (const side of [-1, 1]) {
    const rake = (half, low, high, width, nose, back, tone) => {
      const edge = x => rect(x - width, x + width, nose, back);
      mass.loft(edge(side * half), edge(0), low, high, tone, { cap: true, soffit: true });
    };
    rake(5.08, base, peak - 0.32, 0.14, front + 0.08, front - 0.21, cornice);
    rake(5.7, base, peak, 0.32, front + 0.39, -0.24, lintel);
    rake(5.96, base, peak + 0.16, 0.2, front + 0.49, -0.38, slate);
    // A separate return below each eave follows the pier, leaving
    // the shadow at the head of the upper glass uninterrupted.
    const c = 4.59 * side;
    band(c - 0.94, c + 0.94, 9.87, 10.41, front + 0.13, lintel, -0.12);
    band(c - 1, c + 1, 9.79, 9.95, front + 0.19, cornice, -0.14);
  }
}

// On the Green the two brick piers carry a shallow projecting bay.
// Corbel the masonry above the through walk, without moving the jambs.
function greenEntry({ mass, glass: panes, formwork, lamps }, bricks, f, top) {
  const { band, point, rect } = f;
  const [x, z] = point(0), [u, v] = point(1);
  const turn = Math.atan2(v - z, x - u);
  const front = 2.38;
  greenDoors(panes, f, turn);
  doorSills(mass, f, PORCH);
  porchLights(mass, lamps, f, front, JAMB);
  // Stay behind the continuous stone backing above the pediment so
  // the vertical panel joints stay the same colour across the bay.
  band(-JAMB, JAMB, 4.02, top, -0.04, recess, -PORCH);
  for (const s of [-1, 1]) {
    const c = s * 4.6;
    const pier = [point(s * JAMB, 0.22), point(s * 5.44, 0.22),
      point(s * 5.44, -PORCH), point(s * 3.39, -PORCH)];
    mass.block(s > 0 ? pier : pier.slice().reverse(), { base: 0.56, top: 4.02, tone: masonry[2], edges: false });
    brickFace(bricks, point(c - 0.84, 0.22), point(c + 0.84, 0.22), 3.01, masonry[0], 0.56, {});
    brickFace(bricks, s > 0 ? pier[3] : pier[0], s > 0 ? pier[0] : pier[3], 3.94, masonry[0], 0.56, {});
    pierBase(mass, f, s, JAMB, PORCH);
    // Two sloping stone courses turn the brick pier out over the walk.
    const knee = (d, half) => rect(c - half, c + half, d, -0.12);
    mass.loft(knee(0.24, 0.74), knee(1.02, 0.76), 3, 3.57, precast);
    mass.loft(knee(1.02, 0.76), knee(front, 0.84), 3.57, 3.92, cornice);
    band(c - 0.89, c + 0.89, 3.92, 4.2, front + 0.1, cornice, -0.12);
    band(c - 0.84, c + 0.84, 4.2, 10.41, front, masonry[0], -0.05);
    const left = point(c - 0.84, front), right = point(c + 0.84, front);
    for (const [a, b] of [[point(c - 0.84), left], [left, right], [right, point(c + 0.84)]])
      brickFace(bricks, a, b, 9.85, masonry[0], 4.2, { rise: 4.2 });
  }

  // Return the dark green fascia through the entrance. Pale coffers
  // step back to the glazed doors inside the deep jambs.
  band(-JAMB, JAMB, 3.93, 4.35, front, patina, -PORCH);
  for (let i = -3; i < 3; i++) {
    const a = i * JAMB / 3;
    for (const [back, out] of [[-2.18, -0.16], [-0.08, front - 0.32]])
      band(a + 0.04, a + JAMB / 3 - 0.04, 3.88, 3.94, out, cornice, back);
  }
  // Broad stone spandrel between the canopy and the short ribbon
  // of glass. Turn the ends back to the brick reveals over the doors.
  const sill = 7.36, head = 10.11;
  const apron = front - 0.16;
  band(-JAMB, JAMB, 4.35, sill, apron, cornice, -0.12);
  const panel = 2 * JAMB / 3;
  for (let i = 0; i < 3; i++) {
    const l = -JAMB + i * panel;
    brickFace(formwork, point(l + 0.02, apron), point(l + panel - 0.02, apron),
      sill - 0.3, lintel, 4.62, { offset: l, scale: 2 });
  }
  band(-JAMB, JAMB, 4.35, 4.62, front + 0.08, lintel, -0.1);
  band(-JAMB, JAMB, sill - 0.3, sill, front + 0.16, lintel, -0.1);

  // Splay the head and sill into the recess. Return the masonry
  // into both jambs and set the glazing behind the structural grid.
  const depth = front - 0.72;
  const reveal = d => rect(-JAMB, JAMB, d, -0.14);
  const base = sill + 0.18;
  mass.loft(reveal(front + 0.16), reveal(depth), sill, base, precast, { cap: true });
  mass.loft(reveal(depth), reveal(front), head, 10.41, cornice, { soffit: true });
  band(-JAMB, JAMB, base, head, depth - 0.09, recess, -0.16);
  arcadeScreen(panes, f)(-JAMB, JAMB, base, head, depth, 4, head - 0.72);
  greenGable(mass, f, front);
}

// Rows of sloping roof lights above the auditorium and beside the
// atrium. Carry the dark metal backs down to a common gutter, with
// each north light sitting on a continuous upstand above the membrane.
function roofLights(mass, panes, f, deck, l, r, front, rise) {
  const { point, rect, band } = f;
  const [x, z] = point(0), [u, v] = point(1);
  const turn = Math.atan2(v - z, x - u);
  const sill = deck + 0.61, ridge = sill + rise;
  const run = 4.78, back = front - 8.2;
  const pitch = Math.atan2(run, rise);
  band(l, r, deck, sill, front, slate, back);
  mass.loft(rect(l, r, front, back), rect(l, r, front - run, front - run - 0.34),
    sill, ridge, lancet, { cap: true });
  // Leave a solid skirt at the foot of the glass. Sample just the cool
  // reflection strip of the shared glass atlas, clear of the shop bays.
  const foot = 0.12, head = 0.97, mid = (foot + head) / 2;
  const [px, pz] = point((l + r) / 2, front - run * mid + 0.07);
  const sheet = new PlaneGeometry(r - l, Math.hypot(run, rise) * (head - foot));
  const uv = sheet.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, 0.04 + 0.265 * uv.getY(i));
  panes.add(sheet.rotateX(-pitch), px, sill + rise * mid, pz, turn);

  // The transverse rails and the folded apron follow the pitch, so
  // both ends land on the same glazing bars even on the taller bays.
  const cross = (a, b, out, tone) => {
    const cut = t => rect(l, r, front - run * t + out, front - run * t - 0.032);
    mass.loft(cut(a), cut(b), sill + rise * a, sill + rise * b, tone, { cap: true, soffit: true });
  };
  cross(0, foot, 0.104, patina);
  for (const t of [foot, 0.405, 0.69, head]) {
    cross(t - 0.016, t + 0.016, 0.12, FRONTAGE.tires);
    cross(t - 0.009, t + 0.009, 0.164, silver);
  }
  const n = Math.round((r - l) / 1.68);
  for (let j = 0; j <= n; j++) {
    const t = l + (r - l) * j / n;
    const edge = !j || j === n;
    const rib = (d, w, out) => rect(t - w, t + w, d + out, d - 0.054);
    const width = edge ? 0.17 : 0.054;
    if (!edge) mass.loft(rib(front, 0.084, 0.122), rib(front - run, 0.084, 0.122), sill, ridge, FRONTAGE.tires);
    mass.loft(rib(front, width, 0.22), rib(front - run, width, 0.22), sill, ridge,
      edge ? lintel : silver, { cap: true });
    // The short metal slope has its own steeper rake. Return the
    // standing seams under the ridge cover and over the rear drip.
    const seam = d => rect(t - width, t + width, d + 0.05, d - 0.115);
    mass.loft(seam(back), seam(front - run - 0.34), sill, ridge, edge ? cornice : slate);
  }

  const cap = w => rect(l - 0.19, r + 0.19, front - run - 0.17 + w, front - run - 0.17 - w);
  mass.loft(cap(0.408), cap(0.408), ridge, ridge + 0.103, recess, { soffit: true });
  mass.loft(cap(0.497), cap(0.497), ridge + 0.103, ridge + 0.162, silver, { soffit: true });
  mass.loft(cap(0.497), cap(0.128), ridge + 0.162, ridge + 0.241, lintel, { cap: true });
  band(l - 0.19, r + 0.19, sill - 0.115, sill + 0.025, back + 0.06, slate, back - 0.165);
  // Recess the gutter between a folded outer lip and the metal skirt.
  band(l - 0.19, r + 0.19, sill - 0.17, sill - 0.047, front + 0.29, slate, front - 0.17);
  band(l - 0.19, r + 0.19, sill - 0.13, sill + 0.052, front + 0.31, cornice, front + 0.235);
  for (const x of [l - 0.19, r + 0.14]) band(x, x + 0.05, sill - 0.047, sill + 0.052, front + 0.235, slate, front - 0.14);
}

// The three ridges converge over the west court. Share their cut
// lines with the hip so the short cinema arm cannot run through it.
const courtX = -28, courtZ = 408.8, courtHalf = 10;

// The dark blind end of the atrium stands directly above the porch.
// Its first span crosses the high auditorium. The glazed pitches step
// down behind it to meet the transverse lights on the lower roof.
function cinemaRoof({ mass }, decks, f, top, parapet) {
  const { band, rect } = f;
  const half = 9.76;
  const end = f.point(0)[1] - (courtZ - courtHalf);
  // The high, blind end of the roof stands just behind the lawn
  // parapet. Keep the lower glazed ridges on the concourse grid.
  const spans = [-1.72, -14.72, -21.48, end - 0.2];
  for (let i = 0; i < spans.length - 1; i++) {
    const a = spans[i], b = spans[i + 1], bay = a - b;
    const deck = i === 0 ? parapet : top;
    const eave = top + [7.08, 2.26, 1.38][i];
    const ridge = eave + [4.32, 4.25, 4.68][i];
    const gable = r => rect(-r, r, a, b);
    band(-half, half, deck, eave, a, slate, b);
    mass.loft(gable(half), gable(0.11), eave, ridge, i ? patina : slate, { cap: true });
    band(-0.24, 0.24, ridge, ridge + 0.13, a + 0.14, silver, b - 0.14);
    if (!i) {
      // Close the change in deck height behind the lawn parapet.
      band(-half, half, top, deck, -13.16, slate, b);
      // The blind gable rises on straight shoulders above the lawn
      // parapet. Recess the standing seams behind the folded verge.
      const slope = (ridge - eave) / (half - 0.11);
      mass.loft(rect(-half, half, a + 0.15, a), rect(-0.11, 0.11, a + 0.15, a),
        eave, ridge, slate, { cap: true, soffit: true });
      // Fold the end sheet onto the deck between the two corner posts.
      mass.loft(rect(-half, half, a + 0.62, a), rect(-half, half, a + 0.21, a),
        deck, deck + 0.58, slate, { cap: true });
      // Carry the standing seams up the entire face to the rake.
      f.panel(-half, half, deck + 0.54, eave, slate, a + 0.15, roofs[1]);
      const height = x => ridge - Math.max(0, Math.abs(x) - 0.11) * slope;
      for (let k = -9; k <= 9; k++) {
        const x = k * half / 10;
        band(x - 0.039, x + 0.039, deck + 0.54, height(x), a + 0.27, slate, a + 0.12);
      }
      for (const s of [-1, 1]) {
        const l = s * half;
        band(l - 0.15, l + 0.15, deck, eave + 0.1, a + 0.46, lintel, a - 0.24);
        band(l - 0.19, l + 0.19, eave - 0.17, eave + 0.08, a + 0.47, slate, b);
        const side = face(mass, f.point(l, s > 0 ? a : b), f.point(l, s > 0 ? b : a));
        const sheets = Math.round(bay / 1.04);
        for (let j = 0; j < sheets; j++) {
          const start = j * bay / sheets, end = (j + 1) * bay / sheets;
          side.panel(start, end, deck, eave - 0.17, slate, 0.03, lancet);
          side.band(start, start + 0.07, deck, eave - 0.17, 0.12, slate);
        }
        const plane = s < 0 ? rect(-half, -0.11, a, b) : rect(0.11, half, a, b);
        roofSheets(decks, plane, eave + 0.044, s < 0 ? 3 : 1, 1.65, slope, patina);
      }
    }
    for (const s of [-1, 1]) {
      // Form a watertight sloping strip between two offsets from the ridge.
      const strip = (outer, inner, front, back, lift, tone) => {
        const section = r => rect(s * r - 0.085, s * r + 0.085, front, back);
        const height = r => ridge - (r - 0.11) * (ridge - eave) / (half - 0.11) + lift;
        mass.loft(section(outer), section(inner), height(outer), height(inner), tone, { cap: true });
      };
      strip(half, 0.13, a + (i ? 0.14 : 0.53), a - 0.19, 0.14, lintel);
      if (!i) strip(half, 0.13, a + 0.48, a, -0.16, cornice);
      strip(half, 0.13, b + 0.19, b - 0.14, 0.14, cornice);
      const count = Math.round(bay / 1.04);
      for (let j = 0; j < count; j++) {
        const pitch = (bay - 0.36) / count, z = a - 0.18 - j * pitch;
        if (i) strip(4.72, 0.26, z, z - pitch + 0.04, 0.09, FRONTAGE.officeGlass[(j + i) % 4]);
        strip(half, 0.21, z + 0.04, z - 0.048, 0.19, silver);
      }
      if (i) for (const r of [2.18, 4.72]) strip(r + 0.1, r - 0.1, a, b, 0.19, silver);
    }
  }

  // Low screened plant on the flanking membrane, below the ridge.
  for (const x of [-28.32, 14.14]) {
    plantScreen(mass, decks, rect(x, x + 12.4, -6.12, -11.8), parapet, 1.18);
  }
}

// The high court and the six smaller roof lights over the west wing
// share a hipped frame. The small lights sit diagonally on metal curbs.
function courtLantern(mass, bricks, deck, x = courtX, z = courtZ, half = courtHalf) {
  const small = half < courtHalf;
  const axis = face(mass, [x, z], [x + 1, z + (small ? 1 : 0)]);
  const square = r => axis.rect(-r, r, r, -r);
  const base = square(half), sill = deck + (small ? 0.66 : 1.38);
  const peak = sill + (small ? 1.83 : 6.14), cap = small ? 0.43 : 1.62;
  mass.block(base, { base: deck, top: sill, tone: small ? slate : masonry[2], edges: false });
  mass.loft(base, square(cap), sill, peak, slate);
  around(mass, base, ({ band, point, rect, length }) => {
    if (!small) brickFace(bricks, point(0), point(length), sill, masonry[0], deck);
    band(0, length, sill - 0.16, sill + 0.12, 0.18, silver, -0.16);
    // A strip narrows towards the crown. Keep the standing ribs a
    // constant width all the way up, including the corner seams.
    const strip = (left, right, from, to, lift, tone, extra = 0) => {
      const cut = t => {
        const r = half + (cap - half) * t;
        return rect(half + left * r - extra, half + right * r + extra,
          r - half + 0.07, r - half - 0.07);
      };
      mass.loft(cut(from), cut(to), sill + (peak - sill) * from + lift,
        sill + (peak - sill) * to + lift, tone, { cap: true });
    };
    const n = small ? 2 : 5;
    for (let j = -n; j < n; j++) {
      strip(j / n, (j + 1) / n, 0.19, 0.97, 0.084, FRONTAGE.officeGlass[(j + n) % 4]);
      strip(j / n, j / n, 0, 1, 0.2, j === -n ? lintel : silver, j === -n ? 0.15 : 0.063);
    }
    for (const t of small ? [0.19] : [0.19, 0.49, 0.76]) strip(-1, 1, t - 0.012, t + 0.012, 0.21, silver);
  });
  mass.block(square(cap + 0.16), { base: peak, top: peak + 0.34, tone: lintel, roof: roofs[1] });
}

// On the north side of the concourse the big courts have long green
// aprons below the glass. Narrow links between them sit on lower curbs.
// Hold the ridge on the court axis as the eaves step out either side.
function concourseLight({ mass, glass }, bricks, decks, f, deck, l, r, centre, span, glazed) {
  const { point, rect, band } = f;
  const court = span >= 16;
  const apron = span * (court ? 0.54 : 0.47);
  const front = centre + apron, back = front - span;
  const rise = span * (court ? 0.29 : 0.32);
  const sill = deck + (court ? 1.62 : 1.04), ridge = sill + rise;
  const width = r - l;
  const curb = rect(l, r, front, back);
  mass.block(curb, { base: deck, top: sill, tone: masonry[2], edges: false });
  curb.forEach((a, i) => brickFace(bricks, a, curb[(i + 1) % 4], sill, masonry[0], deck));
  mass.loft(curb, rect(l, r, centre + 0.12, centre - 0.12),
    sill, ridge, slate, { cap: true });

  const [x, z] = point(l), [u, v] = point(r);
  const turn = Math.atan2(z - v, u - x);
  for (const side of [1, -1]) {
    const foot = side > 0 ? front : back;
    const head = centre + side * 0.12, run = Math.abs(foot - head);
    const slope = rise / run;
    const roof = rect(l, r, Math.max(foot, head), Math.min(foot, head));
    roofSheets(decks, roof, sill + 0.035, side > 0 ? 0 : 2, 2.32, slope,
      side > 0 ? FRONTAGE.rotundaGreen : silver);
    band(l, r, sill - 0.21, sill + 0.11, foot + 0.22, silver, foot - 0.22);

    // Leave a solid skirt below the glass. The extrusion of the
    // mullions follows the actual pitch, including the shorter bays.
    const light = glazed && (side < 0 || court);
    if (light) {
      // The wider courts have a second tier of glazing below the
      // clerestory. The short spans have a deeper solid apron.
      const start = side > 0 ? 0.55 : court ? 0.27 : 0.51, end = 0.96;
      const mid = (start + end) / 2;
      const [px, pz] = point((l + r) / 2, foot - side * run * mid);
      const sheet = new PlaneGeometry(width - 0.58, Math.hypot(run, rise) * (end - start));
      const uv = sheet.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setY(i, 0.04 + 0.265 * uv.getY(i));
      glass.add(sheet.rotateX(-Math.atan2(run, rise)), px, sill + rise * mid + 0.094, pz, side > 0 ? turn + Math.PI : turn);
      const rails = court && side < 0 ? [start, mid, (mid + end) / 2, end] : [start, mid, end];
      for (const t of rails) {
        const rail = foot - side * run * t;
        band(l, r, sill + rise * t, sill + rise * t + 0.23, rail + 0.11, lintel, rail - 0.11);
      }
    }
    // The pale vent hoods sit level on the blind pitches. Bury the
    // uphill side of the curb in the slope so the hood never floats.
    if (!glazed && side < 0) {
      const x = (l + r) / 2, d = foot + run * 0.35;
      const y = sill + rise * 0.35, head = y + slope + 0.41;
      band(x - 1, x + 1, y - slope - 0.1, head, d + 1, lintel, d - 1);
      band(x - 1.07, x + 1.07, head, head + 0.16, d + 1.07, silver, d - 1.07);
    }
    const count = Math.max(2, Math.round(width / (light ? 1.34 : 3.1)));
    for (let j = 0; j <= count; j++) {
      const end = !j || j === count;
      const t = l + 0.15 + (width - 0.3) * j / count;
      const w = end ? 0.15 : light ? 0.078 : 0.035;
      const lift = end ? 0.38 : light ? 0.24 : 0.06;
      const rib = d => rect(t - w, t + w, d + (side > 0 ? 0.1 : lift / slope),
        d - (side > 0 ? lift / slope : 0.1));
      mass.loft(rib(foot), rib(head), sill + lift, ridge + lift, end || light ? lintel : slate,
        { cap: true });
    }
  }
  band(l, r, ridge, ridge + 0.31, centre + 0.4, lintel, centre - 0.4);
  return front;
}

// Warm ballast over the broad upper roof. Each course runs to the
// actual diagonal cut, with a darker strip where it drains to the edge.
// Keep the membrane UVs continuous across the change in bearing.
function ballast(decks, y, left, right, north, southLeft, southRight) {
  const width = right - left, depth = Math.max(southLeft, southRight) - north;
  const field = new PlaneGeometry(1, 1, Math.ceil(width / 2.4), Math.ceil(depth / 2.4));
  field.rotateX(-Math.PI / 2);
  const { position, uv } = field.attributes;
  const colors = new Float32BufferAttribute(new Float32Array(position.count * 3), 3);
  const tone = new Color(masonry[3]);
  for (let i = 0; i < position.count; i++) {
    const t = uv.getX(i), x = left + width * t;
    const south = southLeft + t * (southRight - southLeft);
    const z = south - uv.getY(i) * (south - north);
    const fall = Math.min(1, (z - north) / 4, (south - z) / 4);
    const shade = 2.52 + 1.04 * fall + 0.54 * Math.sin(x * 0.57 + z) * Math.cos(z * 0.84);
    colors.setXYZ(i, tone.r * shade, tone.g * shade, tone.b * shade);
    position.setXYZ(i, x, 0, z);
    uv.setXY(i, z / 32, x / 32);
  }
  field.setAttribute('color', colors);
  decks.add(field, 0, y + 0.034, 0);
}

// Along the inside of the north garage a short return backs the high
// roof. The long slot beyond it sits behind a row of concrete piers.
function garageReturn(mass, formwork, decks, a, b, top) {
  const { band, length, point, rect } = face(mass, a, b);
  const step = 9.1, head = top + 2.38;
  const end = rect(0, step, 0, -6.22);
  mass.block(end, { base: top, top: head + 0.95, tone: cornice, edges: false });
  roofSheets(decks, end, head + 0.98, 0, 1.62, 0, masonry[4]);
  around(mass, end, ({ length, point, band }) => {
    brickFace(formwork, point(0), point(length), head + 0.95, precast, top, { scale: 3.1 });
    band(0, length, head + 0.95, head + 1.19, 0.08, lintel, -0.32);
  });
  // Recess the screen behind the concrete frame. The slab returns
  // to the back of the slot, with a continuous shadow under its lip.
  const depth = 1.64, sill = top + 0.48, lintelBase = head - 0.46;
  band(step, length, top, sill, 0, precast, -depth);
  band(step, length, sill, lintelBase, -depth, recess, -depth - 0.16);
  band(step, length, lintelBase, head, 0.16, lintel, -depth - 0.16);
  band(step, length, head, head + 0.12, 0.24, silver, -depth - 0.24);
  const n = Math.ceil((length - step) / 10);
  for (let j = 0; j <= n; j++) {
    const x = step + (length - step - 0.69) * j / n;
    band(x, x + 0.69, sill, lintelBase, 0, precast, -depth);
  }
  brickFace(formwork, point(step, 0.16), point(length, 0.16), head, lintel, lintelBase,
    { scale: 2.8 });
}

// The paired air handlers stand clear of the lower exhaust hoods.
// Recess the intake into the short end below the fan tray.
function airHandler(mass, f, x, deck, d) {
  const { band, point } = f;
  band(x - 1.86, x + 1.86, deck, deck + 0.34, d, slate, d - 8.66);
  band(x - 1.68, x + 1.68, deck + 0.34, deck + 2.32, d - 0.21, lintel, d - 8.45);
  band(x - 1.72, x + 1.72, deck + 2.32, deck + 2.48, d - 0.17, silver, d - 8.49);
  band(x - 1.42, x + 1.42, deck + 0.5, deck + 2.18, d - 8.45, slate, d - 8.48);
  for (let i = 0; i < 4; i++) {
    const y = deck + 0.79 + i * 0.36;
    band(x - 1.42, x + 1.42, y, y + 0.09, d - 8.47, silver, d - 8.58);
  }
  for (const u of [x - 0.72, x + 0.72]) {
    for (const v of [d - 1.24, d - 2.68]) {
      const ring = Array.from({ length: 10 }, (_, i) => {
        const a = i * Math.PI / 5;
        return point(u + 0.54 * Math.cos(a), v - 0.54 * Math.sin(a));
      });
      mass.block(ring, { base: deck + 2.48, top: deck + 2.57, tone: bronze, roof: recess, edges: false });
    }
  }
}

// Behind the north garage the concourse roof rises in two steps.
// A transverse run of roof lights continues east from the cinema.
// The middle bank sits higher and further back than the end bays.
function concourseRoof(batch, bricks, decks, top, ring) {
  const { mass, formwork } = batch;
  const north = 372.4, ridge = courtZ - north;
  const f = face(mass, [0, north], [190, north]);
  const { band, rect } = f;
  const west = 44, east = 126;
  const centreRise = 4.86, eastRise = 0.54;
  // Continue the raised decks to the diagonal party wall. The
  // eastern bank steps down before the low roof over the anchor.
  const atX = (a, b, x) => [x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])];
  const corner = ring[9], join = atX(corner, ring[8], east), end = atX(corner, ring[10], west);
  const middle = [[west, north], [east, north], join, corner, end];
  const side = [[east, north], [188, north], atX(corner, ring[8], 188), join];
  ballast(decks, top + centreRise, west, corner[0], north, end[1], corner[1]);
  ballast(decks, top + centreRise, corner[0], east, north, corner[1], join[1]);
  ballast(decks, top + eastRise, east, 188, north, join[1], side[2][1]);
  garageReturn(mass, formwork, decks, side[0], side[1], top + eastRise);
  for (const [outline, high] of [[middle, top + centreRise], [side, top + eastRise]]) {
    mass.block(outline, { base: top, top: high, tone: cornice, roof: roofs[2], edges: false });
    around(mass, outline, ({ length, point, band }, i) => {
      if (outline === side && (i === 0 || i === outline.length - 1)) return;
      if (outline === side) {
        brickFace(bricks, point(0), point(length), high, masonry[2], top);
        band(0, length, high, high + 0.19, 0.12, silver, -0.24);
        return;
      }
      // On the garage side the full-height panels below run right
      // up to this cap. Only the three inner faces need a base here.
      if (i !== 2 && i !== 3) {
        band(0, length, top, top + 0.31, 0.14, cornice);
        roofPanels(formwork, point, length, top + 0.31, high);
      }
      band(0, length, high - 0.21, high + 0.39, 0.19, precast, -0.25);
      band(0, length, high + 0.39, high + 0.51, 0.26, lintel, -0.31);
    });
  }

  // Split the garage wall where the roof steps down. Run each joint
  // continuously from the parking deck to the coping above it.
  const crown = top + centreRise;
  // Broad pale strips at the two height changes continue down to
  // the diagonal edge. Stop at the brick returns of the roof lights.
  for (const [x, finish, base] of [[west, end[1], top], [east, join[1], top + eastRise]]) {
    const left = x === west ? x - 3.46 : x;
    const right = x === west ? x : x + 3.46;
    for (const [a, b] of [[north + (x === west ? 0.6 : 6.32), courtZ - 8], [courtZ + 8, finish - 0.64]]) {
      const curb = rect(left, right, north - a, north - b);
      mass.block(curb, { base, top: base + 0.17, tone: cornice, edges: false });
      roofSheets(decks, curb, base + 0.19, 1, 2.14, 0, precast);
    }
  }
  for (const [a, b, base, head] of [
    [ring[8], join, 19, top + 0.46], [join, corner, 19, crown],
    [corner, end, 16.4, crown], [end, ring[10], 16.4, top + 0.46],
    [ring[12], ring[13], 16.4, top + 0.46],
  ]) {
    const { point, band, length } = face(mass, a, b);
    band(0, length, base, base + 0.52, 0.18, cornice);
    roofPanels(formwork, point, length, base + 0.52, head);
    if (head === crown) band(0, length, top, top + 0.18, 0.14, precast);
    else {
      band(0, length, top, top + 0.48, 0.02, precast, -0.55);
      band(0, length, top + 0.48, top + 0.61, 0.11, silver, -0.64);
    }
  }

  // The aerial shows three wide projecting bays over the high court
  // and a second fan at the east anchor. Separate the brick returns
  // by a narrow valley where adjacent pitches change height.
  courtLantern(mass, bricks, top);
  for (const x of [-51.7, -43.4, -2.6]) {
    for (const z of [389.74, x < courtX ? 400.28 : 397.96]) courtLantern(mass, bricks, top, x, z, 2.54);
  }
  for (const [l, r, rise, spans] of [
    [courtX + courtHalf, west, 0, [18, 14, 12, 12, 11, 10, 12]],
    [west, east, centreRise, [14, 12, 10, 10, 12, 15, 20, 24, 19, 12]],
    [east, 187.8, eastRise, [11, 10, 11, 12, 14, 18, 21, 23]],
  ]) {
    const deck = top + rise, count = spans.length;
    const pitch = (r - l) / count;
    for (const [j, span] of spans.entries()) {
      const x = l + pitch * j;
      const blind = l === west ? j === 3 || j === 5 || j === count - 1 : j === 3;
      const gap = span >= 16 ? 0.34 : 0.09;
      const foot = concourseLight(batch, bricks, decks, f, deck, x + gap, x + pitch - gap, -ridge, span, !blind);
      // Keep the lower hoods clear of the eaves and the two small hips.
      if (l < 0 && j < 2) continue;
      const mid = x + pitch / 2, d = foot + 4.36;
      band(mid - 1.23, mid + 1.23, deck, deck + 0.36, d, slate, d - 2.55);
      mass.loft(rect(mid - 1.17, mid + 1.17, d, d - 2.55),
        rect(mid - 0.86, mid + 0.86, d - 0.31, d - 2.24), deck + 0.36, deck + 0.86, lintel, { cap: true });
    }
  }
  // Continue on the cinema axis to the south anchor. Leave a
  // valley behind the final gable and stop before the street parapet.
  const lights = face(mass, [courtX, 500], [courtX, courtZ + courtHalf]);
  const southSpans = [23, 21, 17, 13, 12, 12, 14, 17, 20];
  const pitch = lights.length / southSpans.length;
  for (const [i, span] of southSpans.entries()) {
    concourseLight(batch, bricks, decks, lights, top, pitch * i + 0.18, pitch * (i + 1) - 0.18,
      0, span, i !== 4);
  }

  // Stagger pairs of intake housings on the three roof levels.
  // Their smaller raised vents follow the fall towards the deck.
  const high = top + centreRise, low = top + eastRise;
  for (const [y, z, sites] of [
    [top, 382, [18, 23]], [high, 379, [50, 55, 91, 96]],
    [low, 384, [132, 138, 162, 168]], [low, 437, [169, 174]],
    [top, 457, [-54, -49, 2]], [top, 488, [-56, -51, -1, 4]],
  ]) {
    for (const x of sites) airHandler(mass, f, x, y, north - z);
  }
  for (const [z, y, sites] of [
    [384, high, [68, 76, 112]], [430, high, [51, 68, 87, 111]],
    [444, high, [57, 73, 100]], [457, high, [64, 79]],
    [437, low, [139, 154]], [448, top, [-52, -44, 6, 27]],
    [472, top, [-49, 9, 27]], [489, top, [-44]],
  ]) {
    const { band, rect } = face(mass, [0, z], [1, z]);
    for (const [i, x] of sites.entries()) {
      const d = (i + 1) % 3 * 1.45;
      const unit = i % 2 === 0;
      const depth = unit ? 7.9 : 3.54;
      band(x - 2.15, x + 2.15, y, y + 0.34, d, slate, d - depth);
      mass.loft(rect(x - 1.96, x + 1.96, d - 0.18, d - depth + 0.18),
        rect(x - 1.65, x + 1.65, d - 0.56, d - depth + 0.56), y + 0.34, y + 1.14, precast, { cap: true });
      if (unit) {
        band(x - 1.7, x + 1.7, y + 1.14, y + 1.86, d - 0.51, lintel, d - depth + 0.51);
        for (const t of [d - 1, d - 4.5]) band(x - 1.09, x + 1.09, y + 1.86, y + 1.94, t, recess, t - 2.17);
      }
      const l = x + 4.63;
      band(l, l + 1.92, y, y + 0.38, d + 3, slate, d + 1);
      mass.loft(rect(l, l + 1.92, d + 3, d + 1), rect(l + 0.35, l + 1.57, d + 2.65, d + 1.35),
        y + 0.38, y + 0.89, lintel, { cap: true });
    }
  }
}

function roofPanels(formwork, point, length, base, head) {
  const bays = Math.ceil(length / 4.8);
  for (let i = 0; i < bays; i++) {
    const l = i * length / bays, r = (i + 1) * length / bays;
    brickFace(formwork, point(l, 0.08), point(r - 0.065, 0.08), head,
      lintel, base, { scale: 3.1, offset: l });
  }
}

// The drop-off opens out of the cinema gallery. Keep all four shafts
// inside the survey line, with a deep soffit and a second glass wall
// behind the arches. Only the upper cornices project over the walk.
function plazaArcade({ mass, glass: panes }, bricks, ring, top, shadows, decks) {
  const f = face(mass, ring[19], ring[21]);
  const { point, length: w, band } = f;
  const turn = Math.atan2(ring[19][1] - ring[21][1], ring[21][0] - ring[19][0]);
  const mid = w / 2, pitch = (w - 1.42) / 3;
  const [x, z] = point((w - RETURN) / 2, -3.5);
  shadows.pad(x, STREET, z, w + RETURN, 7, turn, 1.6, 0.56);
  const screen = arcadeScreen(panes, f);
  band(0, w, 0, 0.018, 0.04, cornice, -PORTICO);
  band(0, w, 5.43, 5.81, 0.04, lintel, -PORTICO);
  for (let j = -1; j < 3; j++) {
    const l = j < 0 ? -RETURN : j * pitch;
    const r = j === 2 ? w - 1.38 : (j + 1) * pitch;
    band(l, r, 0.03, 5.43, -7.41, recess, -PORTICO);
    screen(l + 0.14, r - 0.14, 0.06, 5.39, -7.41, 6, 3.21);
    band(l, r, 0.02, 0.2, -7.14, bronze, -7.44);
    band(l, r, 2.57, 2.72, -7.14, silver, -7.44);
    // The clipped bay has only the diagonal beam below.
    if (j < 0) continue;
    for (const d of [2.1, 5.45]) {
      band(l + 0.61, r - 0.32, 5.31, 5.48, -d, cornice, -d - 0.56);
      band(l + 0.74, r - 0.45, 5.28, 5.35, -d - 0.13, lintel, -d - 0.43);
    }
  }
  for (let i = 0; i <= 3; i++) {
    const t = 0.71 + i * pitch;
    const [u, v] = point(t, -0.61);
    const course = r => Array.from({ length: 16 }, (_, j) => {
      const a = j * Math.PI / 8;
      return [u + r * Math.cos(a), v + r * Math.sin(a)];
    });
    mass.loft(course(0.51), course(0.43), 0.47, 4.15, lintel, { cap: true });
    for (const [bottom, high, radius, tone] of [[0, 0.47, 0.62, cornice], [4.1, 4.34, 0.56, slate],
      [4.34, 4.57, 0.69, precast]]) {
      band(t - radius, t + radius, bottom, high, radius - 0.61, tone, -radius - 0.61);
    }
    shadows.disc(u, STREET, v, 0.64, 0.7, 0.52);
    // A transverse beam runs from each capital to the back wall.
    band(t - 0.31, t + 0.31, 4.56, 5.46, -0.04, precast, -PORTICO);
    if (i === 3) continue;
    arch(mass, f, t + pitch / 2, pitch / 2 - 0.27, 4.57, 0.86, 0.32, -1.21);
  }
  // The brick balcony turns the two clipped corners in one piece.
  const apron = [...ring.slice(16, 22), ring[23], point(w, -8.6), point(-7.95, -8.6)];
  mass.block(apron, { base: 5.43, top: 11.55, tone: masonry[0], roof: roofs[2], soffit: true, edges: false });
  // A round support behind the pavement carries the outer end of the
  // diagonal beam. Its foot stays inside the original chamfer.
  const foot = point(-4.37, -5.58);
  const shaft = radius => Array.from({ length: 16 }, (_, i) => {
    const a = i * Math.PI / 8;
    return [foot[0] + radius * Math.cos(a), foot[1] + radius * Math.sin(a)];
  });
  mass.loft(shaft(0.51), shaft(0.41), 0, 4.82, lintel);
  mass.loft(shaft(0.41), shaft(0.7), 4.82, 5.45, precast);
  shadows.disc(foot[0], STREET, foot[1], 0.64, 0.7, 0.52);
  const diagonal = face(mass, foot, point(0.71, -0.61));
  diagonal.band(-0.66, diagonal.length + 0.65, 4.56, 5.46, 0.49, precast, -0.49);
  around(mass, apron, ({ point, length, band }, i) => {
    if (i > 4) return;
    band(0, length, 5.21, 5.79, 0.18, lintel, -0.46);
    brickFace(bricks, point(0), point(length), 10.42, masonry[0], 6.74, { rise: 6.74 });
    for (const y of [5.78, 10.42]) {
      band(-0.08, length + 0.08, y, y + 0.84, 0.28, precast, -0.14);
      band(-0.16, length + 0.16, y + 0.84, y + 1, 0.44, lintel, -0.17);
    }
    band(0, length, 11.55, 11.76, 0.04, slate, -0.18);
    band(0, length, 12.28, 12.39, 0.03, patina, -0.12);
    const count = Math.ceil(length / 1.55);
    for (let j = 0; j < count; j++) {
      const t = j * length / count;
      band(t, t + 0.079, 11.56, 12.32, 0, patina, -0.09);
    }
  });

  // Deep bronze screens over the outer arches echo the cinema gallery.
  for (const c of [mid - pitch, mid + pitch]) {
    band(c - 2.44, c + 2.44, 7.12, 9.97, 0.12, masonry[2]);
    band(c - 2.24, c + 2.24, 7.32, 9.77, 0.17, recess);
    for (let k = 0; k < 5; k++) {
      const y = 7.44 + k * 0.5;
      band(c - 2.21, c + 2.21, y, y + 0.18, 0.36, bronze, 0.14);
    }
  }

  // The dining wings turn back from the balustrade. Keep the same
  // brick attic and low hip as the pavilion beside the Green.
  const pavilion = face(mass, point(0, -2.48), point(w, -2.48));
  const bay = 7.21;
  cinemaPavilion(mass, bricks, panes, decks, pavilion, bay, top, mid);
  // Close the upper return between the last roof slope and shop wing.
  band(-7.95, mid - 2 * bay, 11.55, top, -5.12, precast, -8.6);
  band(-7.95, mid - 2 * bay, top, top + 0.33, -4.94, lintel, -7.84);
  for (const c of [0.71, mid - pitch / 2, mid + pitch / 2, w - 0.71]) {
    band(c - 0.38, c + 0.38, 11.5, 12.64, 0.13, precast, -0.58);
    band(c - 0.47, c + 0.47, 12.64, 12.82, 0.23, lintel, -0.67);
  }
  // Stop at the solid return of the new south lantern.
  for (let i = 0; i < 2; i++) {
    roofLights(mass, panes, f, top, mid - 5.24, mid + 5.24, -13.6 - 9.8 * i, 2.82);
  }
}

// Project the heads of the shop arches over the brick apron. The
// recessed doors, transoms and sill cuts share one centre per opening.
export function plazaBays(ring) {
  const f = edgeFrame(ring[14], ring[15]);
  const pitch = f.length / 6;
  return Array.from({ length: 6 }, (_, i) => ({
    l: i * pitch, r: (i + 1) * pitch,
    at: (t, d) => f.point((i + 0.5) * pitch + d, t - SHOP_REVEAL + 0.34),
  }));
}

function plazaShops({ mass, formwork, glass: panes }, bricks, ring, top, shadows) {
  const f = face(mass, ring[14], ring[15]);
  const { point, band, length: w, rect } = f;
  const screen = arcadeScreen(panes, f);
  const back = -SHOP_REVEAL;
  const [x, z] = point(w / 2, back / 2);
  shadows.pad(x, STREET, z, w, SHOP_REVEAL, Math.atan2(ring[14][1] - ring[15][1], ring[15][0] - ring[14][0]), 1.8);
  band(0, w, 5.57, 11.26, 0, masonry[0], back);
  brickFace(bricks, point(0), point(w), 10.88, masonry[1], 6.47);
  band(0, w, 5.57, 6.47, 0.32, lintel, back);
  band(0, w, 10.88, 11.26, 0.41, cornice, back);

  const bays = plazaBays(ring);
  for (const [i, { l, r }] of bays.entries()) {
    const c = (l + r) / 2;
    // Splayed display windows flank a pair of doors behind the arch.
    const a = l + 0.52, b = r - 0.52;
    const trim = (u, v, d) => {
      band(u, v, 0, 4.52, d, recess, back);
      screen(u, v, 0.07, 4.52, d, 2, 3.09);
      band(u, v, 0.04, 0.29, d + 0.24, bronze, d);
    };
    trim(a, c - 1.59, -0.42);
    trim(c + 1.59, b, -0.42);
    trim(c - 1.1, c + 1.1, back + 0.12);
    for (const side of [-1, 1]) {
      const cheek = [point(c + side * 1.1, back + 0.12), point(c + side * 1.59, -0.42)];
      if (side < 0) cheek.reverse();
      const wall = face(mass, ...cheek);
      arcadeScreen(panes, wall)(0, wall.length, 0.07, 4.52, 0, 1, 3.09);
      const handle = c + side * 0.21;
      band(handle - 0.034, handle + 0.034, 0.86, 1.63, back + 0.46, silver, back + 0.14);
    }
    for (const [u, v] of [[l, a], [b, r]]) {
      band(u, v, 0, 5.57, 0.1, masonry[0], back);
      brickFace(bricks, point(u, 0.1), point(v, 0.1), 4.36, masonry[1], 0.46, { offset: u });
      band(u, v, 0, 0.46, 0.17, cornice);
      band(u, v, 4.36, 4.65, 0.27, precast);
    }
    band(a, b, 4.52, 5.57, -0.42, recess, back);
    screen(a, b, 4.52, 5.57, -0.42, 6);
    arch(mass, f, c, (b - a) / 2, 4.65, 0.92, 0.34, -0.43);
    if (i !== 0 && i !== bays.length - 1) {
      mass.loft(rect(a, b, 1.98, 1.7), rect(a, b, 0.22, -0.1),
        3.37, 4.47, patina, { cap: true, soffit: true });
      band(a, b, 3.09, 3.38, 1.98, lancet, 1.71);
    }
    brickDiamonds(mass, f, l, r);

    // Return stone piers onto the inset glass. The paired upper bays
    // share a folded metal skirt and a continuous projecting sill.
    const d = -0.68;
    band(l, r, 11.26, 12.17, 0.35, lintel, back);
    band(l, r, 12.17, 17.46, d, slate, back);
    screen(l + 0.51, r - 0.51, 12.17, 17.46, d, 5, 15.81);
    for (const t of [l + 0.26, r - 0.26]) {
      band(t - 0.26, t + 0.26, 12.17, 17.46, 0.32, precast, d);
      band(t - 0.31, t + 0.31, 16.84, 17.46, 0.47, lintel, d);
    }
    band(l, r, 11.96, 12.27, 0.72, lintel, d);
    for (const y of [12.58, 13.32]) band(a, b, y, y + 0.08, 0.35, bronze, 0.23);
    for (let j = 0; j <= 10; j++) {
      const t = a + j * (b - a) / 10;
      band(t - 0.035, t + 0.035, 12.27, 13.32, 0.32, patina, 0.26);
    }
  }
  band(0, w, 17.46, top, -0.08, precast, back);
  brickFace(formwork, point(0, -0.08), point(w, -0.08), top, lintel, 17.46, { scale: 3 });
  for (let i = 0; i < bays.length; i += 2) {
    const l = bays[i].l, r = bays[i + 1].r;
    const high = top + (i === 2 ? 0.83 : 0.38);
    band(l, r, top - 0.34, high, 0.19, precast, back);
    band(l, r, high, high + 0.16, 0.38, lintel, back);
    band(l, r, 17.46, 17.84, 1.36, cornice, back);
    band(l, r, 17.84, 18.12, 1.52, lintel, back);
    mass.loft(rect(l, r, 1.48, -0.11), rect(l + 0.96, r - 0.96, 0.04, -0.11),
      18.12, 19.48, patina, { cap: true });
    for (let j = 0; j < 16; j++) {
      const t = l + 1.1 + j * (r - l - 2.2) / 15;
      const seam = d => rect(t - 0.032, t + 0.032, d, d - 0.14);
      mass.loft(seam(1.55), seam(0.11), 18.12, 19.5, lancet, { cap: true });
    }
  }
  // The short wing ends at the balcony, above the open drive.
  const end = face(mass, ring[15], ring[16]);
  end.band(0, end.length, 5.43, 11.26, 0, masonry[1], -1.66);
  brickFace(bricks, ring[15], ring[16], 11.26, masonry[1], 6.47, {});
  end.band(0, end.length, 5.43, 6.47, 0.32, lintel);
  end.band(0, end.length, 11.26, top + 0.38, 0.2, precast, -1.66);
  end.band(0, end.length, top + 0.38, top + 0.54, 0.38, lintel, -1.4);
}

export function greenFront(batch, bricks, { ring, top }, decks, shadows) {
  const { mass } = batch;
  const west = face(mass, ring[25], ring[26]);
  plazaArcade(batch, bricks, ring, top, shadows, decks);
  plazaShops(batch, bricks, ring, top, shadows);
  serviceBay(mass, bricks, ring, top, shadows);
  gallery(batch, bricks, west, top, shadows, decks);
  for (const [a, b] of [[ring[26], ring[27]], [ring[27], ring[0]]]) {
    const { length, point } = edgeFrame(a, b);
    const [x, z] = point(length / 2);
    shadows.pad(x, STREET, z, length, 0.42, Math.atan2(a[1] - b[1], b[0] - a[0]), 1.08, 0.43);
  }
  shadows.pad(ring[27][0], STREET, ring[27][1], 9.8, 2.8, 0, 1.64, 0.38);
  // The high auditorium is a full-depth volume behind the lawn
  // parapet. Step back down before the first glazed atrium bay.
  const entry = face(mass, ring[27], ring[0]);
  // Follow the gallery setback above the last copper skirt. Taking
  // the parapet straight across here leaves it hanging over the loggia.
  const galleryEdge = galleryLine(west);
  const parapet = top + 3.24;
  const hall = [galleryEdge[5], ring[27], ring[0], entry.point(entry.length, -13.4),
    west.point(west.length - 13.4, -LOGGIA), galleryEdge[3], galleryEdge[4]];
  mass.block(hall, { base: top, top: parapet, tone: lintel, roof: roofs[1] });
  roofSheets(decks, hall, parapet + 0.034, 0);
  around(mass, hall, ({ length, point, band }, i) => {
    if (i < 2) return;
    brickFace(batch.formwork, point(0), point(length), parapet, lintel, top, { scale: 2.4 });
    band(0, length, parapet - 0.46, parapet + 0.27, 0.32, lintel, -0.42);
    band(0, length, parapet + 0.27, parapet + 0.42, 0.41, slate, -0.46);
  });
  lawnWall(batch, bricks, ring[26], ring[27], parapet, true);
  lawnWall(batch, bricks, ring[27], ring[0], parapet, false);
  greenEntry(batch, bricks, entry, top);
  // The cinema and south wing meet at the transverse expansion joint.
  const south = [[189.86, 426.7], [-67.1, 426.7]];
  // Carry the sheet round the diagonal drive to the back of the arcade.
  const drive = edgeFrame(ring[21], ring[23]);
  const roof = [...ring.slice(23, 26), ...galleryEdge, ...ring.slice(26), ...ring.slice(0, 8), ...south,
    drive.point(0, -SETBACK), drive.point(drive.length, -SETBACK)];
  roofSheets(decks, roof, top + 0.052, 3, 3.04, 0, masonry[3]);
  const joint = face(mass, ...south);
  joint.band(0, joint.length, top, top + 0.24, 0, cornice, -0.39);
  // Stone coping and a field of seamed roof panels over the south wing.
  // The sheet ends at the inside of the balcony, above the entry recess.
  const wing = [[-64.63, 426.7], south[0], ...ring.slice(8, 18), [-64.63, 446.68]];
  roofSheets(decks, wing, top + 0.052, 5, 3.04, 0, masonry[3]);
  for (const i of [10, 11, 13]) {
    const { length, band } = face(mass, ring[i], ring[i + 1]);
    band(0, length, top, top + 0.48, 0.02, precast, -0.55);
    band(0, length, top + 0.48, top + 0.61, 0.11, silver, -0.64);
  }
  cinemaRoof(batch, decks, entry, top, parapet);
  for (const [a, b] of [[0, 2], [5, 7]]) {
    const { band, length } = face(mass, ring[a], ring[b]);
    band(0, length, top, top + 0.63, 0, precast, -0.54);
    band(0, length, top + 0.63, top + 0.74, 0.12, lintel, -0.61);
  }
  concourseRoof(batch, bricks, decks, top, ring);
}

// Cool glass block, with broad darker bands for the stair landings
// behind the opening. Size the grid in metres on each elevation.
export function glassBlocks({ panel }, x, span, sill, head, out) {
  const cols = Math.round(span * 2 / 0.43), rows = Math.round((head - sill) / 0.44);
  const dx = span * 2 / cols, pitch = (head - sill) / rows;
  panel(x - span, x + span, sill, head, patina, out - 0.05);
  for (let j = 0; j < cols; j++) {
    const a = x - span + dx * j;
    for (let k = 0; k < rows; k++) {
      const y = sill + pitch * k, landing = k % 10 < 2 && j > 2 && j < cols - 3;
      const tint = (3 * k + j * 7) % 11 < 4 ? sky : silver;
      panel(a + 0.016, a + dx - 0.016, y + 0.016, y + pitch - 0.016,
        landing ? windows[1] : sky, out, landing ? sky : tint);
    }
  }
}

// The entrance and the fan of flags share the slightly skewed
// west wall. Positive offsets face the Green.
export function liftGate(ring) {
  const { point, length } = edgeFrame(ring[21], ring[23]);
  const centre = length - 6.4 - 6.35;
  return { centre, at: (t, out) => point(centre + t, out) };
}

// Large pale perimeter panes and a clear central strip. Recess the
// landings and their guards behind the green mullions, so the floor
// edges shift against the frame on the diagonal walk across the lawn.
function liftLight(panes, f, x, span, sill, head, border = 1) {
  const { point, band, panel } = f;
  const columns = 4 + 2 * border;
  const left = x - span, pitch = 2 * span / columns;
  const row = (head - sill) / 12;
  for (let j = 0; j < columns; j++) {
    const a = left + j * pitch, b = a + pitch;
    for (let k = 0; k < 12; k++) {
      const y = sill + k * row;
      const clear = j >= border && j < columns - border && k > 0 && k < 11;
      // Only the central lights reflect the sky. The pale opaque
      // spandrels at the sides stay readable in the afternoon sun.
      if (clear) panes.panel(point(a), point(b), y, y + row, recess, -0.96, windows[0]);
      else panel(a, b, y, y + row, sky, -0.14, silver);
    }
  }
  for (let j = 0; j <= columns; j++) {
    const t = left + j * pitch;
    // Turn both jambs into the recessed strip, closing the gap
    // between the pale perimeter lights and the inner glazing.
    const jamb = border === 2 && (j === border || j === columns - border);
    band(t - 0.045, t + 0.045, sill, head, 0.075, patina, jamb ? -1.02 : -0.21);
  }
  for (let k = 0; k <= 12; k++) {
    const y = sill + k * row;
    band(left, x + span, y - 0.043, y + 0.043, 0.055, patina, -0.16);
    if (k !== 2 && k !== 6 && k !== 10) continue;
    const l = left + border * pitch, r = x + span - border * pitch;
    band(l, r, y - 0.19, y + 0.09, -0.36, cornice, -1.02);
    band(l, r, y + 0.86, y + 0.95, -0.33, silver, -0.49);
    for (let i = 1; i < 24; i++) {
      const t = l + (r - l) * i / 24;
      band(t - 0.022, t + 0.022, y + 0.08, y + 0.86, -0.37, silver, -0.43);
    }
  }
}

// Bronze doors under a projecting stone bridge. The two round
// supports and the door leaves sit entirely behind the survey line.
function greenLobby(mass, bricks, panes, f, x, top, formwork) {
  const { point, band, rect } = f;
  const half = 6.35, span = 3.45, h = top + 1.62;
  const across = (w, ...args) => band(x - w, x + w, ...args);
  const sill = 6.72, head = h - 1.37;
  // Leave the centre open for the flush continuation of the terrace flags.
  for (const t of [x - half, x + 2.4]) band(t, t + half - 2.4, 0, 0.021, 0, cornice, -2.38);
  across(half, 0, 3.84, -2.29, recess, -3.12);
  across(half, 3.84, 4.84, -1.12, recess, -3.12);
  across(half, 4.84, h, -1.12, recess, -6.27);

  for (let i = 0; i < 4; i++) {
    const a = x - 2.44 + i * 1.22;
    panes.panel(point(a + 0.04), point(a + 1.18), 0.23, 2.64, recess, -1.67, FRONTAGE.shop);
    band(a - 0.05, a + 0.05, 0, 2.73, -1.59, bronze, -2.3);
  }
  across(2.44, 0.035, 0.24, -1.58, bronze, -2.3);
  across(2.44, 2.62, 2.77, -1.58, bronze, -2.3);
  // Daylight above the doors continues up to the stone bridge.
  // Close the last leaf at the north jamb and splay both returns.
  band(x + 2.39, x + 2.49, 0, 2.77, -1.59, bronze, -2.3);
  across(2.44, 2.77, 3.94, -1.78, recess, -2.3);
  for (let i = -2; i < 2; i++) {
    const a = x + i * 1.22;
    panes.panel(point(a + 0.04), point(a + 1.18), 2.77, 3.69, windows[1], -1.66, sky);
    band(a - 0.04, a + 0.04, 2.77, 3.69, -1.56, bronze, -1.8);
  }
  across(2.52, 3.69, 3.94, -1.52, bronze, -2.3);
  for (const s of [-1, 1]) {
    const side = (a, b, ...args) => {
      if (s > 0) band(x + a, x + b, ...args);
      else band(x - b, x - a, ...args);
    };
    side(0.11, 0.15, 0.84, 1.57, -1.49, silver, -1.71);
    const jamb = [point(x + s * 2.44, -1.6), point(x + s * 3.5, -0.64),
      point(x + s * (span + 0.22), -0.64), point(x + s * (span + 0.22), -2.3), point(x + s * 2.44, -2.3)];
    mass.block(s > 0 ? jamb : jamb.slice().reverse(), { top: 3.94, tone: cornice, edges: false });
    brickFace(formwork, jamb[s > 0 ? 0 : 1], jamb[s > 0 ? 1 : 0], 3.94, lintel, 0, { scale: 1.7 });
    const shaft = r => Array.from({ length: 16 }, (_, j) => {
      const a = j * Math.PI / 8;
      return point(x + s * 2.93 + r * Math.cos(a), -0.47 - r * Math.sin(a));
    });
    side(2.54, 3.32, 0, 0.38, -0.08, cornice, -0.86);
    mass.loft(shaft(0.38), shaft(0.31), 0.38, 0.57, precast);
    mass.loft(shaft(0.31), shaft(0.28), 0.57, 3.64, lintel);
    mass.loft(shaft(0.28), shaft(0.39), 3.64, 3.82, precast);
    side(2.51, 3.35, 3.82, 4.04, -0.05, cornice, -0.89);
    side(span + 0.16, half, 0, 5.55, 0.065, cornice, -2.32);
    for (let i = 0; i < 7; i++) {
      const y = 0.04 + i * 0.78;
      side(span + 0.22, half, y, y + 0.754, 0.152, i ? precast : cornice, 0.05);
      const l = x + (s > 0 ? span + 0.22 : -half);
      brickFace(formwork, point(l, 0.152), point(l + half - span - 0.22, 0.152),
        y + 0.754, i ? lintel : cornice, y, { scale: 2, offset: i % 2, rise: y });
    }
    side(span, span + 0.42, sill - 0.26, head + 0.3, 0.54, precast, -1.18);
    const a = x + s * (span + 0.42), b = x + s * half;
    const wrap = rect(Math.min(a, b), Math.max(a, b), 0.77, -1.2);
    mass.block(wrap, { base: 5.54, top: h - 0.53, tone: masonry[0], edges: false, soffit: true });
    for (let j = 0; j < 3; j++) {
      brickFace(bricks, wrap[(j + 3) % 4], wrap[j], h - 0.53, masonry[0], 5.54, { rise: 5.54 });
    }
    side(span + 0.32, half + 0.07, 5.18, 5.57, 0.87, lintel, -1.2);
  }
  // Carry the deep reveal through the bridge above the walk. The
  // sloping bed picks up the shadow of the sill under the glass.
  const bridge = out => rect(x - span - 0.24, x + span + 0.24, out, -2.3);
  mass.loft(bridge(0.12), bridge(0.96), 3.94, 4.26, cornice, { soffit: true });
  across(span + 0.56, 4.26, 4.53, 1.02, lintel, -2.3);
  across(span + 0.24, 4.53, sill, 0.19, cornice, -2.3);
  for (let i = 0; i < 3; i++) {
    const a = x - span + i * 2 * span / 3;
    brickFace(formwork, point(a + 0.024, 0.19), point(a + 2 * span / 3 - 0.024, 0.19),
      sill - 0.56, lintel, 4.56, { scale: 2.7, offset: a });
  }
  mass.loft(bridge(0.2), bridge(0.74), sill - 0.56, sill - 0.32, precast);
  across(span + 0.51, sill - 0.32, sill, 0.79, lintel, -1.16);
  liftLight(panes, f, x, span, sill, head, 2);
  // Match the stone gable on the drive side. Enclose the lift
  // overrun in the pitched roof, with the glazed porch behind it.
  across(half, head, h - 0.53, 0.46, precast, -1.18);
  across(half + 0.11, h - 0.53, h - 0.2, 0.99, lintel, -6.35);
  greenPediment(mass, f, x, half, h + 0.28, 0.84, 6.35, 0.41);
  const porch = rect(x - 2.72, x + 2.72, -6.19, -10.12);
  const threshold = top + 0.17, rail = top + 2.41, eave = top + 3.18;
  mass.block(porch, { base: top, top: threshold, tone: cornice });
  around(mass, porch, (wall, i) => {
    if (!i) return;
    const { length, band } = wall;
    lights(panes, wall, 0, length, threshold, rail, i === 2 ? 4 : 3, bronze);
    lights(panes, wall, 0, length, rail, eave, i === 2 ? 4 : 3, bronze);
    for (const t of [0, length / 2, length]) {
      band(t - 0.11, t + 0.11, threshold, eave, 0.18, lintel, -0.16);
    }
    band(0, length, rail - 0.08, rail + 0.08, 0.15, precast, -0.14);
  });
  const hood = rect(x - 3.13, x + 3.13, -6.19, -10.68);
  mass.block(hood, { base: eave, top: eave + 0.22, tone: lintel, soffit: true });
  mass.loft(hood, rect(x - 2.76, x + 2.76, -6.19, -10.19),
    eave + 0.22, eave + 0.49, patina, { cap: true });
}

// The Bank walk meets the middle of the brick lift tower. Fold the
// glazed doors into a short porch behind the two stone returns.
function bankLobby(mass, bricks, panes, f, top, formwork) {
  const { point, band, length, rect } = f;
  const x = length / 2, h = top + 4.16, back = -5.92;
  const span = 3.14, left = x - span, right = x + span;
  const across = (w, ...args) => band(x - w, x + w, ...args);
  band(0, length, 0, h, -3.42, recess, back);
  const doors = face(mass, point(left, -3.42), point(right, -3.42));
  shopWindows(doors, span, span * 2, true);
  for (const [a, b] of [[0, left], [right, length]]) {
    band(a, b, 0, 4.82, 0.09, cornice, -3.55);
    for (let i = 0; i < 6; i++) {
      const y = i * 0.8;
      band(a, b, y, y + 0.775, 0.19, i ? precast : cornice, -0.08);
    }
    // Return the running bond into the opening and around the
    // shoulders where the brick steps back above the sill.
    for (const [base, head, inset] of [[4.82, 9.1, 0], [9.1, h - 0.54, 0.46]]) {
      const l = a === 0 ? inset : a, r = a === 0 ? b : b - inset;
      const turn = rect(l, r, 0.4, -3.55);
      mass.block(turn, { base, top: head, tone: masonry[1], edges: false, soffit: true });
      for (const i of [3, 0, 1]) {
        brickFace(bricks, turn[i], turn[(i + 1) % 4], head, masonry[1], base, { rise: base });
      }
    }
    band(a, b, 8.95, 9.16, 0.52, precast, -3.56);
  }

  // The central lights are well behind the piers. Leave the lift
  // landings visible through the grid from both diagonal paths.
  across(span, 3.84, h, -1.17, recess, -3.49);
  across(span, 3.86, 4.34, -0.14, bronze, -1.23);
  arch(mass, f, x, span - 0.04, 3.9, 0.61, 0.26, -1.28);
  band(0, length, 4.72, 5.03, 0.59, lintel, -3.55);
  across(span, 5.03, 8.7, -0.27, cornice, -1.25);
  for (let j = 0; j < 3; j++) {
    const a = left + j * 2 * span / 3;
    brickFace(formwork, point(a, -0.22), point(a + 2 * span / 3 - 0.035, -0.22),
      8.69, lintel, 5.04, { scale: 1.5 });
  }
  liftLight(panes, f, x, span, 9.02, h - 1.41);
  for (const t of [left, right]) band(t - 0.17, t + 0.17, 5.03, h, 0.21, precast, -1.24);
  across(span + 0.29, 8.69, 9.04, 0.56, lintel, -1.24);
  across(span, h - 1.41, h, 0.18, lintel, -1.26);

  // The roof straddles the shallow projection. Keep the rear doors
  // on the deck between the two ramp cuts rather than roofing the aisle.
  const end = -8.72;
  const head = rect(0, length, back + 0.1, end);
  mass.block(head, { base: top, top: h, tone: masonry[1], edges: false });
  const rear = face(mass, head[2], head[3]);
  brickFace(bricks, head[2], head[3], h, masonry[1], top);
  for (const i of [1, 3]) {
    brickFace(bricks, head[i], head[(i + 1) % 4], h, masonry[1], top);
  }
  for (const l of [1.8, length - 4.65]) {
    lights(panes, rear, l, l + 2.85, top + 0.06, top + 3.1, 2, bronze);
    rear.band(l - 0.18, l + 3.03, top + 3.1, top + 3.32, 0.74, lintel);
  }
  band(-0.12, length + 0.12, h - 0.69, h, 0.57, precast, end - 0.2);
  band(-0.36, length + 0.36, h, h + 0.32, 0.86, lintel, end - 0.45);
  const eave = h + 0.52, peak = eave + 2.87;
  const hip = rect(-0.62, length + 0.62, 1.03, end - 0.62);
  const run = (1.03 - end + 0.62) / 2 - 0.09;
  const ridge = rect(run - 0.62, length + 0.62 - run, 1.03 - run, end - 0.62 + run);
  mass.block(hip, { base: h + 0.32, top: eave, tone: slate, soffit: true });
  hipRoof(mass, hip, ridge, eave, peak, patina);
  pediment(mass, f, x, x - 0.16, h - 0.25, 0.72, -0.83, 0.46);
}

function hipRoof(mass, hip, ridge, eave, peak, tone, seam = slate) {
  mass.loft(hip, ridge, eave, peak, tone, { cap: true });
  // Standing seams run up the pitch and terminate on the diagonal hips.
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const edge = face(mass, hip[i], hip[j]);
    const crown = edgeFrame(ridge[i], ridge[j]);
    const inset = (edge.length - crown.length) / 2;
    // On rectangular hips the distance along the eave to the hip
    // joint differs from the distance up the pitch in plan.
    const [x, z] = edge.point(inset);
    const run = Math.hypot(ridge[i][0] - x, ridge[i][1] - z);
    const count = Math.ceil(edge.length / 0.68);
    for (let k = 1; k < count; k++) {
      const t = k * edge.length / count;
      const rise = Math.min(1, t / inset, (edge.length - t) / inset);
      const rib = d => edge.rect(t - 0.024, t + 0.024, 0.06 - d, -0.06 - d);
      mass.loft(rib(0), rib(run * rise), eave, eave + (peak - eave) * rise, seam);
    }
  }
}

// The gate and the two Market gutters meet on the same skew chord.
const driveHalf = 5.99;
export function marketGate(ring) {
  const turn = edgeFrame(ring[8], ring[9]).point(4.75);
  const { point, length } = edgeFrame(ring[5], turn);
  // Set the storefronts and the inner ends of their walks on one line.
  const wall = edgeFrame(turn, ring[9]);
  const shops = [wall.point(0, -0.86), wall.point(wall.length, -0.86)];
  return { turn, shops, north: point(length / 2 - driveHalf), south: point(length / 2 + driveHalf) };
}

// Keep the open drive under a deep arched lintel. The two lanes and
// centre pier line up with the flare in the approach from Freemason.
function driveEntry(mass, bricks, f, width, top, setback, { depth = setback, formwork, panes } = {}) {
  const tunnel = depth > setback;
  const { band, panel, point } = f;
  const x = width / 2, half = driveHalf;
  const left = x - half, right = x + half;
  if (tunnel) {
    // Carry the concrete apron under the arch and into the shade.
    const cuts = [0, 1.24, 5.56, 10.29, depth];
    const tones = [cornice, roofs[2], roofs[1], slate];
    for (let i = 0; i < tones.length; i++) {
      mass.block(f.rect(left, right, -cuts[i], -cuts[i + 1]),
        { top: 0.031, tone: tones[i], roof: tones[i], edges: false });
    }
  } else band(left, right, 0, 0.031, 0, roofs[1], -depth);
  band(left, right, 0, 4.91, -depth + 0.15, FRONTAGE.tires, -depth);
  // The dividing island continues the stone nose in the court. Open
  // the space between the supports so both lanes read through the arch.
  if (tunnel) {
    band(x - 0.68, x + 0.68, 0, 0.19, 0, cornice, -depth);
    for (const d of [0.83, 5.56, 10.29]) {
      band(x - 0.38, x + 0.38, 0.19, 4.88, -d, precast, -d - 0.93);
      band(x - 0.61, x + 0.61, 3.64, 4.08, -d + 0.22, cornice, -d - 1.15);
    }
  } else {
    band(x - 0.38, x + 0.38, 0, 4.79, -0.83, cornice, -depth);
    band(x - 0.68, x + 0.68, 0, 0.24, 0, precast, -depth);
  }
  // Continue the two lanes through the opening. Let the back
  // wall fall into shade beyond the last pair of columns.
  for (const s of [-1, 1]) {
    const post = x + s * (half - 0.67);
    if (tunnel) {
      for (const d of [5.56, 10.29]) band(post - 0.43, post + 0.43, 0, 4.91, -d, cornice, -d - 0.93);
      for (const [offset, color] of [[0.77, FRONTAGE.shop], [half - 0.41, lintel]]) {
        const t = x + s * offset;
        band(t - 0.065, t + 0.065, 0.031, 0.045, 0, color, -depth);
      }
    } else band(post - 0.43, post + 0.43, 0, 4.55, -3.88, cornice, -4.84);
    const mid = x + s * 3.14;
    panel(mid - 2.48, mid + 2.48, 0.04, 3.86, slate, -depth + 0.22, FRONTAGE.tires);
  }
  for (const d of tunnel ? [1.24, 5.56, 10.29] : [1.24, 3.18, 5.56]) {
    band(left, right, 3.89, tunnel ? 4.84 : 4.47, -d, slate, -d - 0.35);
    for (const t of [x - 3, x + 3]) band(t - 0.86, t + 0.86, 3.8, 3.89, -d, lintel, -d - 0.31);
  }
  for (const [a, b] of [[0, left], [right, width]]) {
    band(!tunnel && a === 0 ? 0.54 : a, b, 0, 4.91, 0.12, precast, -setback);
    band(a, b, 0, 0.62, 0.19, cornice);
    band(a, b, 3.44, 3.8, 0.5, lintel);
    if (tunnel) {
      for (let j = 0; j < 4; j++) {
        const y = 0.62 + j * 0.71;
        band(a, b, y, y + 0.684, 0.18, lintel, 0.1);
      }
      const cheek = d => point(a === 0 ? left : right, -d);
      for (let j = 0; j < 4; j++) {
        const d = 0.06 + j * 1.55;
        const ends = [cheek(d), cheek(d + 1.52)];
        if (a === right) ends.reverse();
        brickFace(formwork, ends[0], ends[1], 3.77, j < 2 ? precast : cornice, 0.18, { scale: 2 });
      }
    }
  }
  // Only the tunnel extends past the front bay. The upper brick
  // return stops short of the glass on the perpendicular elevation.
  const crown = 4.84;
  if (tunnel) {
    band(left - 0.29, left, 0, crown, -setback, cornice, -depth);
    band(left, right, crown, 5.21, -setback, precast, -depth);
  }
  band(0, width, crown, 5.21, 0.08, precast, -setback);
  arch(mass, f, x, half, 3.8, crown - 3.8, 0.54, -1.23);
  band(0, width, 5.16, 5.57, 0.61, lintel, -0.18);
  if (!tunnel) {
    marketTower(mass, bricks, formwork, f, top, setback);
    return;
  }
  // Recess a plain fabric valance within the spring of the arch.
  // Its straight hem clears the full width of both lanes.
  const valance = r => f.rect(x - r, x + r, 0.28, -0.4);
  band(left, right, 3.62, 3.8, 0.28, FRONTAGE.awnings[0], -0.4);
  const section = j => valance(Math.max(0.04, half * Math.sqrt(1 - j / 6)));
  const y = j => 3.8 + (crown - 3.8) * j / 6;
  for (let i = 0; i < 6; i++)
    mass.loft(section(i), section(i + 1), y(i), y(i + 1), FRONTAGE.awnings[0]);
  greenGate(mass, bricks, formwork, panes, f, width, top, setback);
}

// From across the Green the arch and the lantern above it share an
// axis. Set the outer brick returns back under the flat stair roof,
// leaving the centre to rise independently of the parking galleries.
function greenGate(mass, bricks, formwork, panes, f, width, top, depth) {
  const { band, rect, point } = f;
  const x = width / 2, h = top + 1.22, eave = h + 1.04;
  const span = 3.14, shoulder = 6.62, sill = 10.86, head = eave - 3.06;
  const across = (w, ...args) => band(x - w, x + w, ...args);
  // Stop behind the stair lights on the west return.
  band(1.08, width, 5.21, h, -1.23, recess, -depth);
  for (const side of [-1, 1]) {
    const pier = (inside, outside, front) => {
      const a = x + side * inside, b = x + side * outside;
      return rect(Math.min(a, b), Math.max(a, b), front, -1.25);
    };
    const brickPier = (ring, base, high) => {
      mass.block(ring, { base, top: high, tone: masonry[0], edges: false });
      for (const j of [3, 0, 1])
        brickFace(bricks, ring[j], ring[(j + 1) % 4], high, masonry[0], base, { rise: base });
    };
    const wing = pier(shoulder, x, 0.02);
    mass.block(wing, { base: 5.57, top: h - 0.85, tone: cornice, edges: false });
    brickFace(formwork, wing[0], wing[1], h - 0.85, precast, 5.57, { scale: 3.2 });
    // Keep one continuous running bond up the full front of each pier.
    brickPier(pier(span + 0.34, shoulder, 0.51), 5.57, eave - 1.82);
    const cheek = r => pier(shoulder - 0.04, r, 0.5);
    brickPier(cheek(shoulder + 1.25), 5.57, 10.18);
    // A quarter-round cut draws the wide springing back to the shaft.
    const cut = i => {
      const a = i * Math.PI / 12;
      return [cheek(shoulder + 1.25 * (1 - Math.sin(a))), 10.18 + 1.25 * (1 - Math.cos(a))];
    };
    for (let i = 0; i < 6; i++) {
      const [lo, y] = cut(i), [hi, z] = cut(i + 1);
      mass.loft(lo, hi, y, z, masonry[0]);
    }
    const jamb = x + side * (span + 0.17);
    band(jamb - 0.17, jamb + 0.17, 5.57, eave - 1.82, 0.39, lintel, -1.26);
  }

  // A pale two-light border surrounds a deeper reflective field.
  // Keep the formed panels below it blank, with a projecting sill.
  across(span, 5.21, sill, -0.19, cornice, -1.24);
  for (let j = -1; j <= 1; j++) {
    const a = x + (2 * j - 1) * span / 3, b = a + 2 * span / 3;
    brickFace(formwork, point(a + 0.018, -0.18), point(b - 0.018, -0.18), sill,
      lintel, 5.77, { scale: 2.4, offset: a });
  }
  across(span + 0.18, 5.57, 5.77, 0.3, lintel, -0.23);
  across(span + 0.21, sill - 0.24, sill, 0.42, precast, -1.24);
  const dx = span * 2 / 8, dy = (head - sill) / 9;
  for (let i = 0; i < 8; i++) {
    const a = x - span + i * dx;
    for (let j = 0; j < 9; j++) {
      const y = sill + j * dy;
      if (i >= 2 && i < 6 && j >= 2 && j < 7)
        panes.panel(point(a), point(a + dx), y, y + dy, windows[2], -0.57, sky);
      else f.panel(a, a + dx, y, y + dy, sky, -0.19, silver);
    }
  }
  for (let i = 0; i <= 8; i++) {
    const a = x - span + i * dx;
    band(a - 0.045, a + 0.045, sill, head, -0.03, patina, -0.61);
  }
  for (let j = 0; j <= 9; j++) {
    const y = sill + j * dy;
    across(span, y - 0.044, y + 0.044, -0.06, patina, -0.59);
  }
  across(span, head, eave - 1.82, 0.13, precast, -1.24);

  // Continue the stair cornice behind the raised bay and close the
  // gable at the back, before the first cut in the parking roof.
  band(0, width, h - 0.85, h - 0.23, 0.42, precast, -depth);
  band(-0.08, width + 0.08, h - 0.23, h, 0.62, lintel, -depth);
  band(0, width, h, h + 0.08, 0.11, roofs[1], -depth);
  for (const d of [0.18, -depth + 0.34]) {
    band(0, width, h, h + 0.31, d, lintel, d - 0.38);
    band(0, width, h + 0.31, h + 0.39, d + 0.04, silver, d - 0.42);
  }
  across(shoulder + 0.12, eave - 1.82, eave - 1.54, 0.74, lintel, -depth);
  across(shoulder, eave - 1.54, eave - 0.48, 0.66, precast, -depth);
  greenPediment(mass, f, x, shoulder + 0.12, eave, 0.56, depth, 0.42);
}

function greenPediment(mass, f, x, half, eave, front, depth, pitch) {
  const { rect } = f;
  pediment(mass, f, x, half, eave, front, -depth, pitch);
  // The stone rake stays proud of the two metal roof slopes.
  for (const side of [-1, 1]) {
    const edge = t => rect(x + side * t - 0.47, x + side * t + 0.47, front - 0.14, -depth - 0.12);
    mass.loft(edge(half + 0.06), edge(0), eave + 0.31, eave + half * pitch + 0.53,
      slate, { cap: true, soffit: true });
  }
}

// The garage galleries end at the side of the Market entrance.
// Turn the masonry onto the lane, with the stair lights recessed
// behind full-height jambs and the coping returned over the corner.
function marketReturn(mass, bricks, formwork, f, depth, shoulder) {
  const wall = face(mass, f.point(0, -depth), f.point(0));
  const { point, band } = wall;
  const left = 1.42, right = depth - 1.42;
  band(0, depth, 0, 0.6, 0.08, cornice, -0.56);
  band(0, depth, 0.6, 4.84, -0.46, cornice, -0.56);
  for (let i = 0; i < 5; i++) {
    const y = 0.6 + i * 0.84;
    brickFace(formwork, point(0, -0.41), point(depth, -0.41), y + 0.8, precast, y, { scale: 2.4 });
  }
  for (const [a, b] of [[0, left], [right, depth]]) {
    band(a, b, 0.6, 4.84, 0.08, precast, -0.54);
    band(a, b, 5.21, shoulder - 0.76, 0.05, masonry[0], -0.54);
    brickFace(bricks, point(a, 0.05), point(b, 0.05), shoulder - 0.76, masonry[0], 5.57,
      { offset: a, rise: 5.57 });
  }
  band(0, depth, 4.84, 5.57, 0.31, lintel, -0.54);
  // A single tall, recessed stair light faces the fork. Bring the
  // brick jambs round into the opening and step the glass back from
  // the stone frame. The landings sit behind the continuous grid.
  const sill = 5.76, head = shoulder - 0.98;
  band(left, right, 5.21, shoulder, -0.49, recess, -0.54);
  for (const [a, b] of [[left - 0.18, left], [right, right + 0.18]]) {
    band(a, b, 5.57, head, 0.19, lintel, -0.52);
  }
  glassBlocks(wall, depth / 2, (right - left) / 2, sill, head, -0.39);
  band(left, right, 5.57, sill, 0.24, precast, -0.54);
  band(left, right, head, shoulder, 0.05, masonry[0], -0.54);
  band(0, depth, shoulder - 0.76, shoulder, 0.29, lintel, -0.54);
}

// Market's brick headhouse rises out of two lower stone shoulders.
// Return the brick down the sides of the gable and wrap the stone
// frame back to the recessed glass-block wall.
function marketTower(mass, bricks, formwork, f, top, depth) {
  const { length: w, point, rect, band } = f;
  const x = w / 2, half = 6.1, span = 3.04;
  const shoulder = top + 0.72, eave = top + 2.44;
  const a = x - span, b = x + span;
  marketReturn(mass, bricks, formwork, f, depth, shoulder);
  band(a, b, 5.21, eave, -1.05, recess, -depth);
  band(a, b, 5.21, 10.34, -0.17, precast, -1.05);
  brickFace(formwork, point(a, -0.17), point(b, -0.17), 10.34, lintel, 5.57, { scale: 3.2 });
  band(a, b, 10.31, 10.53, 0.19, cornice, -1.05);
  // The tall light has a clear central field surrounded by two
  // courses of frosted blocks. Keep the grid behind the stone reveals.
  const sill = 10.53, head = eave - 1.32;
  const dx = (b - a) / 8, dy = (head - sill) / 13;
  f.panel(a, b, sill, head, patina, -0.63);
  for (let i = 0; i < 8; i++) {
    for (let j = 0; j < 13; j++) {
      const l = a + i * dx, y = sill + j * dy;
      const clear = i >= 2 && i < 6 && j >= 2 && j < 11;
      f.panel(l + 0.024, l + dx - 0.024, y + 0.024, y + dy - 0.024,
        clear ? windows[1] : sky, -0.58, clear ? sky : silver);
    }
  }
  band(a, b, head, eave, 0.12, precast, -1.05);
  for (const sign of [-1, 1]) {
    const left = sign < 0 ? 0 : x + half, right = sign < 0 ? x - half : w;
    band(sign < 0 ? 0.54 : left, right, 5.21, shoulder, 0.07, precast, -depth);
    brickFace(formwork, point(left, 0.07), point(right, 0.07), shoulder - 0.76, precast, 5.57, { scale: 4 });
    band(left, right, shoulder - 0.76, shoulder, 0.29, lintel, -depth);
    const l = sign < 0 ? right : b, r = sign < 0 ? a : left;
    const pier = rect(l, r, 0.16, -depth);
    mass.block(pier, { base: 5.21, top: eave, tone: masonry[0], edges: false });
    for (const i of [3, 0, 1]) {
      brickFace(bricks, pier[i], pier[(i + 1) % 4], eave, masonry[0], 5.57, { offset: 0 });
    }
    const jamb = x + sign * (span + 0.19);
    band(jamb - 0.19, jamb + 0.19, 5.57, eave - 0.72, 0.24, lintel, -0.85);
    band(l, r, 10.33, 10.45, 0.26, cornice);
  }
  // The upper stair returns onto the deck behind the pediment.
  // Wrap the brick and stone around a recessed pair of glazed bays
  // instead of leaving the back of the high gable open to the ramp.
  const rear = face(mass, point(x + half, -depth), point(x - half, -depth));
  for (const [l, r] of [[0, half - span], [half + span, 2 * half]]) {
    brickFace(bricks, rear.point(l), rear.point(r), eave - 0.76, masonry[0], top);
  }
  for (const mid of [half - span / 2, half + span / 2]) {
    glassBlocks(rear, mid, span / 2 - 0.18, top + 0.22, eave - 0.39, 0.08);
  }
  for (const mid of [half - span, half, half + span]) {
    rear.band(mid - 0.17, mid + 0.17, top, eave, 0.32, precast);
  }
  rear.band(0, 2 * half, eave - 0.37, eave, 0.44, lintel);
  // The pediment is a recessed stone face in front of a metal roof.
  // Carry both pitches back to the deck, leaving a short ridge cap.
  const gable = (r, front, back) => rect(x - r, x + r, front, back);
  const peak = eave + 3.28;
  band(x - 0.34, x + 0.34, peak + 0.18, peak + 0.27, 0.31, slate, -depth - 0.2);
  band(x - half, x + half, eave - 0.76, eave, 0.44, precast, -depth);
  band(x - half - 0.27, x + half + 0.27, eave, eave + 0.28, 0.71, lintel, -depth);
  mass.loft(gable(half, 0.27, -depth), gable(0.06, 0.27, -depth), eave + 0.28, peak,
    precast, { cap: true });
  for (const sign of [-1, 1]) {
    const slope = (r, front, back) => rect(x + sign * r - 0.32, x + sign * r + 0.32, front, back);
    mass.loft(slope(half, 0.31, -depth - 0.2), slope(0, 0.31, -depth - 0.2),
      eave + 0.28, peak + 0.18, patina, { cap: true, soffit: true });
    mass.loft(slope(half, 0.77, 0.3), slope(0, 0.77, 0.3),
      eave + 0.28, peak + 0.18, lintel, { cap: true, soffit: true });
  }
}

// From the terrace the short west wall is seen almost square on.
// Behind the level perimeter bays the inner aisle climbs one storey
// between the two end walls. Leave air both above and below the runs.
function greenRamps(mass, f, length, top, aisle, depth) {
  const { band, rect, panel } = f;
  const back = -depth, front = -aisle;
  band(0, length, 0, 0.08, front, roofs[1], back);
  for (const t of [0, length - 0.31]) band(t, t + 0.31, 0, top - 0.38, front, cornice, back);
  for (let k = 0; k < 5; k++) {
    const y = deckLevel(k, top), ceiling = deckLevel(k + 1, top);
    panel(0, length, y, ceiling, roofs[1], back + 0.04, recess);
    // The uppermost aisle turns onto the existing north roof ramps.
    if (k === 4) break;
    // Clip the horizontal slices to both landings. The deeper barrier
    // used to overshoot the slab and run into the lift hall. Its foot
    // and coping now share the exact grade of the exposed deck.
    const start = 0.68, end = length - 2.5;
    const ramp = (out, inset, low, high, color) => {
      const span = (end - start) * (high - low) / (ceiling - y);
      const foot = rect(start, start + span, out, inset);
      const head = rect(end - span, end, out, inset);
      mass.loft(rect(start, start + 0.01, out, inset), foot, y + low, y + high, color);
      mass.loft(foot, head, y + high, ceiling + low, color);
      mass.loft(head, rect(end - 0.01, end, out, inset), ceiling + low, ceiling + high, color);
    };
    ramp(front, back, -0.34, 0, roofs[1]);
    ramp(front + 0.11, front - 0.18, -0.28, 0.76, cornice);
    ramp(front + 0.15, front - 0.23, 0.76, 0.9, precast);
    for (const [a, b, level] of [[0, start, y], [end, length, ceiling]]) {
      band(a, b, level - 0.34, level, front, roofs[1], back);
      band(a, b, level - 0.28, level + 0.76, front + 0.11, cornice, front - 0.18);
      band(a, b, level + 0.76, level + 0.9, front + 0.15, precast, front - 0.23);
    }
    for (let j = 1; j < 6; j++) {
      const t = j * length / 6;
      band(t - 0.24, t + 0.24, y, ceiling - 0.38, front + 0.53, roofs[2], front - 0.07);
    }
  }
}

export const deckLevel = (i, top) => i ? 4.64 + (i - 1) * (top - 4.64) / 4 : 0;

// The two runs facing the Bank court expose the sloping ramp
// barriers behind the level galleries. Stop the cross beams short
// of this inner aisle so the slope reads through successive bays.
function rampGallery(mass, { rect }, l, r, depth, top) {
  const front = -depth + 1.21;
  // The last incline is the exposed parking surface itself.
  for (let i = 0; i < 4; i++) {
    const low = deckLevel(i, top), high = deckLevel(i + 1, top);
    // Section length along the grade gives the vertical depth of
    // the beam. Bury both short ends inside the level floor edges.
    const run = (r - l) / (high - low);
    const section = t => rect(t, t + run * 0.84, front, -depth + 0.18);
    mass.loft(section(r - run * 0.84), section(l), low, high - 0.84, cornice,
      { cap: true, soffit: true });
    const cap = t => rect(t, t + run * 0.14, front + 0.05, front - 0.24);
    mass.loft(cap(r - run * 0.14), cap(l + run * 0.7), low, high - 0.84, lintel,
      { cap: true, soffit: true });
  }
}

// The ramp parapet stands above the open balustrade. Carry a deep
// pier through the change of height and flare it under the paired
// arches. All of the extra width is above the service walk.
function courtPier(mass, f, formwork, x, top, cap, major) {
  const { rect, band, point } = f;
  const width = major ? 0.74 : 0.46, out = major ? 0.82 : 0.5;
  const shaft = (w, d) => rect(x - w, x + w, d, -0.78);
  mass.loft(shaft(0.4, 0.21), shaft(width, out), 3.26, 4.18, precast);
  band(x - width, x + width, 4.18, top - 1.31, out, lintel, -0.78);
  const inset = width - 0.15;
  brickFace(formwork, point(x - inset, out), point(x + inset, out),
    top - 1.31, lintel, 4.18, { scale: 2.25 });
  mass.loft(shaft(width, out), shaft(width + 0.4, out + 0.16), top - 1.31, top - 0.39, lintel);
  band(x - width - 0.4, x + width + 0.4, top - 0.39, top, out + 0.16, precast, -0.78);
  band(x - width, x + width, top, cap, out, lintel, -0.47);
  if (major) brickFace(formwork, point(x - inset, out), point(x + inset, out),
    cap - 0.16, precast, top + 0.16, { scale: 2.25 });
  band(x - width - 0.12, x + width + 0.12, cap, cap + 0.24, out + 0.14, lintel, -0.55);
}

// Long opening shadows under the precast deck edges. Deep piers, pale
// rails and a slotted balustrade keep the levels distinct in raking light.
function deckRun(mass, f, l, r, top, depth = 0, { ramp, formwork, openBack } = {}) {
  const { band, panel } = f;
  // Set a pier at each end of the roof cut, then space the bays in
  // each run independently. The level aisles bookend the incline.
  const axes = [l];
  const [start, end] = ramp ?? [l, l];
  for (const limit of [start, end, r]) {
    const from = axes.at(-1);
    if (limit <= from) continue;
    const count = Math.max(1, Math.round((limit - from) / 10));
    for (let j = 1; j < count; j++) axes.push(from + j * (limit - from) / count);
    axes.push(limit);
  }
  const n = axes.length - 1;
  // Taller entry level, four shallower parking floors above it.
  const floor = i => deckLevel(i, top);
  const court = !!ramp;
  // The Green returns the open balustrades and arched top storey
  // of the north court, with the sloping aisle visible behind them.
  const framed = court || openBack;
  const aisle = court ? depth - 1.43 : depth;
  if (court) rampGallery(mass, f, start, end, depth, top);
  band(l, r, 0, 0.71, 0.14, cornice);
  for (let i = 0; i < 5; i++) {
    const y = floor(i), dy = floor(i + 1) - y;
    // Let the sloped deck show through the top row of arches. Stop
    // the backing panels and beams at its two abutments.
    if (!openBack) {
      const spans = court && i === 4 ? [[l, start], [end, r]] : [[l, r]];
      for (const [a, b] of spans) {
        if (b > a) panel(a, b, y + 0.73, y + dy - 0.29, windows[2], 0.14 - depth, FRONTAGE.tires);
      }
    }
    if (depth) {
      band(l, r, y, y + 0.7, 0.09, precast, -0.34);
      band(l, r, y, y + 0.08, 0, roofs[1], -aisle);
      // At the upper level the roof slab already closes the bay.
      if (i < 4) band(l, r, y + dy - 0.38, y + dy, 0.04, slate, -aisle);
    }
    band(l, r, y + 0.65, y + 0.87, i ? 0.29 : 0.19, lintel);
    if (!framed || i === 4) band(l, r, y + dy - 0.32, y + dy, 0.33, precast);
    if (framed) {
      band(l, r, y + 1.18, y + 1.33, openBack && !i ? 0.2 : 0.27, lintel, -0.14);
      for (let j = 0; j < n; j++) {
        const a = axes[j], dx = axes[j + 1] - a;
        for (let k = 1; k < 16; k++) {
          const t = a + dx * k / 16;
          panel(t - 0.07, t + 0.07, y + 0.87, y + 1.18, precast, 0.11);
          panel(t + 0.07, t - 0.07, y + 0.87, y + 1.18, cornice, 0.11);
        }
      }
    } else panel(l, r, y + 1.14, y + 1.23, silver, 0.14);
  }
  const coping = x => x >= start && x <= end && court
    ? top + 1.56 + 0.92 * (x - start) / (end - start) : top + 1.06;
  for (let j = 0; j <= n; j++) {
    const axis = axes[j];
    const a = Math.min(r - 0.8, Math.max(l, axis - 0.4));
    if (depth) {
      const head = court && axis > start && axis < end ? floor(4) : top - 0.38;
      band(a, a + 0.8, 0, head, -3.98, cornice, -4.81);
      if (!framed) band(a, a + 0.8, 3.26, top - 0.38, 0, precast, -0.78);
    }
    band(a, a + 0.8, 0, 3.26, 0.21, lintel, -Math.min(depth, 0.78));
    if (framed) {
      const major = openBack ? j === 0 || j === n : j % 2 === 0 || axis === start || axis === end;
      courtPier(mass, f, formwork, a + 0.4, top, coping(axis) + 0.29, major);
    } else {
      band(a, a + 0.8, 3.26, top + 1.22, 0.57, lintel);
      band(a - 0.13, a + 0.93, top + 1.22, top + 1.51, 0.72, cornice, -0.35);
    }
    if (j === n) break;
    const dx = axes[j + 1] - axis, x = axis + dx / 2;
    // Ceiling lights and beams recede behind the open bays.
    for (let k = 0; k < 5; k++) {
      if (k === 4 && x > start && x < end) continue;
      const y = floor(k + 1) - (k === 4 ? 1.19 : 0.82);
      if (depth) {
        band(a + 0.03, a + 0.77, y - 0.09, floor(k + 1) - 0.32, -0.73, roofs[1], -aisle);
        band(x - 0.84, x + 0.84, y + 0.28, y + 0.45, -3.23, lintel, -3.42);
        continue;
      }
      panel(x - 0.84, x + 0.84, y, y + 0.083, silver, 0.088);
      for (const t of [x - dx * 0.29, x + dx * 0.29]) {
        panel(t - 0.12, t + 0.12, y - 1.34, y + 0.32, recess, 0.08);
      }
    }
    if (openBack) {
      // Return the weathered stone plinth under the full length
      // of the openings. Keep its toe inside the existing pier face.
      const left = axis + 0.4, right = axis + dx - 0.4;
      const skirt = out => f.rect(left, right, out, -0.35);
      mass.loft(skirt(0.19), skirt(0.155), 0, 0.18, slate);
      brickFace(formwork, f.point(left, 0.155), f.point(right, 0.155),
        0.65, precast, 0.18, { scale: 2.2, offset: axis });
    }
    if (formwork) {
      // Haunched spandrels span the deep openings. Return the precast
      // faces onto the piers, stepping the heads out under the roof.
      const half = dx / 2 - 0.4;
      for (let k = 1; k < 5; k++) {
        const y = floor(k);
        const section = width => f.rect(x - width, x + width, 0.215, -0.46);
        mass.loft(section(half - 0.12), section(half), y - 0.37, y + 0.61, cornice, { soffit: true });
        brickFace(formwork, f.point(x - half + 0.15, 0.22), f.point(x + half - 0.15, 0.22),
          y + 0.61, precast, y - 0.29, { scale: 1.8 });
        for (const side of [-1, 1]) {
          const shoulder = w => f.rect(x + side * (half - w / 2) - w / 2,
            x + side * (half - w / 2) + w / 2, 0.34, -0.8);
          mass.loft(shoulder(0.06), shoulder(1.12), y - 0.96, y - 0.32, precast);
        }
      }
    }
    if (framed) {
      // A deeper spring at the capitals, with the crown tucked just
      // beneath the projecting lip of the roof slab.
      arch(mass, f, x, dx / 2 - 0.39, top - 1.34, 1.01, 0.46, -1.21);
      band(axis, axes[j + 1], top - 0.28, top, 0.67, precast, 0.42);
    } else arch(mass, f, x, dx / 2 - 0.39, top - 1.08, 0.75, 0.38, depth ? -1.21 : 0);
    // The ramp bays have solid precast backs. Leave the open grille
    // over the flat deck and step the coping down at the last pier.
    if (x > start && x < end) {
      const a = axis, b = axes[j + 1], cap = coping(x);
      band(a, b, top, cap, 0.23, precast, -0.31);
      if (formwork) brickFace(formwork, f.point(a + 0.47, 0.24), f.point(b - 0.47, 0.24),
        cap - 0.12, precast, top + 0.24, { scale: 2.6 });
      band(a, b, cap, cap + 0.23, 0.51, lintel, -0.43);
      continue;
    }
    // The grille is open to the sky and upper deck from either side.
    band(x - dx / 2, x + dx / 2, top, top + 0.24, 0.26, precast, -0.25);
    for (let k = 1; k < 20; k++) {
      const t = axis + dx * k / 20;
      // A pair of facing blades leaves actual gaps in the balustrade.
      panel(t - 0.11, t + 0.11, top + 0.24, top + 1.12, lintel, 0.15);
      panel(t + 0.11, t - 0.11, top + 0.24, top + 1.12, precast, 0.15);
    }
  }
  band(l, r, top + 1.12, top + 1.35, 0.52, lintel, -0.32);
}

// The narrow ramps extend the void below the cross aisle so the slope
// runs into the floor below, with a full slab over its low end.
export function rampCuts(mass, top, low, runs) {
  const slab = [], core = [];
  for (const f of runs) {
    const run = f.length;
    const road = (l, r) => f.rect(l, r, 0, -8.9);
    slab.push(road(0, run).reverse());
    core.push(road(0, run + 7).reverse());
    mass.block(road(0, run + 7), { top: low, tone: recess, roof: slate, edges: false });
    mass.loft(road(0, run), road(0, 0.035), low, top, roofs[1], { cap: true });
    // The two long barriers return over the tunnel, open at the crest.
    const cut = road(0, run);
    for (const i of [0, 1, 2]) {
      const { band, length } = face(mass, cut[i], cut[i + 1]);
      band(0, length, top, top + 1.06, 0.31, cornice);
      band(0, length, top + 1.06, top + 1.23, 0.36, lintel, -0.04);
    }
    // Cast wheel strips and centre line follow the same grade.
    for (const d of [0.32, 4.45, 8.58]) {
      const w = d === 4.45 ? 0.07 : 0.18;
      const strip = t => f.rect(0, t, w - d, -w - d);
      const lift = d === 4.45 ? 0.035 : 0.18;
      mass.loft(strip(run), strip(0.035), low + lift, top + lift, lintel, { cap: true });
    }
  }
  return { slab, core };
}

// The short face between the lift and the drive is the return of
// the brick headhouse. Keep its north pier deep enough to enclose
// the end of the arch, with the stair lights set back inside it.
function greenStair(mass, bricks, panes, formwork, f, start, top) {
  const { length: end, band, point, rect } = f;
  const l = start + 0.68, r = end - 1.32, h = top + 1.22;
  band(start, end + 0.12, 0, 5.21, 0.08, cornice, -1.1);
  band(start, end + 0.18, 0, 0.62, 0.19, cornice);
  // Return the courses of the drive piers, breaking the joints
  // on alternate lifts along the public walk.
  for (let i = 0; i < 6; i++) {
    const y = 0.62 + i * 0.71;
    const pitch = (end + 0.18 - start) / 4;
    for (let j = 0; j < 4 + i % 2; j++) {
      const a = start + pitch * (j - (i % 2) / 2);
      const left = Math.max(a, start), right = Math.min(a + pitch - 0.02, end + 0.16);
      band(left, right, y, y + 0.684, 0.16, lintel, 0.07);
      brickFace(formwork, point(left, 0.16), point(right, 0.16), y + 0.684,
        lintel, y, { scale: 2, offset: left, rise: y });
    }
  }
  band(start, end + 0.5, 3.44, 3.8, 0.5, lintel, -0.2);
  band(start, end + 0.18, 4.88, 5.16, 0.29, precast, -0.2);
  band(start, end + 0.61, 5.16, 5.57, 0.61, lintel, -0.23);

  const brickwork = (a, b, base, high, out) => {
    const ring = rect(a, b, out, -0.83);
    mass.block(ring, { base, top: high, tone: masonry[0], edges: false, soffit: true });
    for (const j of [3, 0, 1])
      brickFace(bricks, ring[j], ring[(j + 1) % 4], high, masonry[0], base, { offset: a, rise: base });
  };
  brickwork(start, l, 5.57, h - 0.85, 0.32);
  brickwork(r, end, 5.57, h - 0.85, 0.32);
  band(l, r, 5.57, h - 0.85, -0.66, recess, -1.17);
  let base = 5.57;
  for (const head of [8.92, 12.97, 17.02]) {
    const sill = head - 2.38;
    brickwork(l, r, base, sill - 0.19, 0.17);
    const ledge = d => rect(l - 0.09, r + 0.09, d, -0.69);
    mass.loft(ledge(0.47), ledge(0.32), sill - 0.19, sill, precast, { cap: true, soffit: true });
    band(l, r, sill, head, -0.51, patina, -0.69);
    const row = (head - sill) / 3;
    for (let i = 0; i < 6; i++) {
      const a = l + i * (r - l) / 6, b = l + (i + 1) * (r - l) / 6;
      for (let j = 0; j < 3; j++) {
        const y = sill + j * row;
        panes.panel(point(a + 0.04), point(b - 0.04), y + 0.04, y + row - 0.04, windows[j], -0.48, sky);
      }
      if (i % 2) band(a - 0.04, a + 0.04, sill, head, -0.29, patina, -0.55);
    }
    band(l, r, head, head + 0.16, 0.21, masonry[2], -0.69);
    base = head + 0.16;
  }
  brickwork(l, r, base, h - 0.85, 0.17);
  // Fold the street cornice around to the higher lift hall. The
  // inner upstand closes the exposed end of the flat roof tray.
  band(start, end + 0.42, h - 0.85, h - 0.23, 0.42, precast, -0.84);
  band(start, end + 0.62, h - 0.23, h, 0.62, lintel, -0.84);
  band(start, end + 0.18, h, h + 0.31, 0.18, lintel, -0.2);
  band(start, end + 0.22, h + 0.31, h + 0.39, 0.22, silver, -0.24);
}

// The north roof has two parking aisles that descend a full storey.
// Only their inner lanes cut the solid core. The outer stalls pitch
// over the open gallery, almost to the back of the street parapet.
function northInclines(mass, formwork, top, runs) {
  const low = deckLevel(4, top), slab = [], core = [];
  for (const [i, f] of runs.entries()) {
    // Clear the rear of the west gable before starting the descent.
    const crest = i ? 0 : 4.4, end = f.length, length = end - crest;
    const front = 5.52, back = -8.9, width = front - back;
    const grade = (top - low) / length;
    const floor = t => top - (t - crest) * grade;
    slab.push(f.rect(crest, end, front, back).reverse());
    core.push([f.point(0), f.point(0, back), f.point(end + 7, back), f.point(end + 7)]);
    // The low landing runs under the level cross aisle. Keep the
    // mouth open all the way from the wall to the centre divider.
    mass.block(f.rect(0, end + 7, 0, back), { top: low, tone: recess, roof: roofs[1], edges: false });
    mass.block(f.rect(crest, end + 7, front, 0), {
      base: low - 0.36, top: low, tone: recess, roof: roofs[1], edges: false, soffit: true,
    });
    const section = t => f.rect(crest, t, front, back);
    mass.loft(section(end), section(crest + 0.025), low, top, cornice, { cap: true });
    const concrete = brickPanel(Math.hypot(length, top - low), width, silver, { scale: 7 });
    const [x, z] = f.point(crest + length / 2, (front + back) / 2);
    formwork.add(concrete.rotateX(-Math.PI / 2).rotateZ(-Math.atan(grade)),
      x, (low + top) / 2 + 0.032, z);

    // A continuous retaining wall under the pale divider. The two
    // ends turn onto the level deck at different heights.
    f.band(crest, end + 7, low, top, back + 0.035, precast, back - 0.26);
    f.band(crest, end, top, top + 0.93, back, precast, back - 0.26);
    f.band(crest, end, top + 0.93, top + 1.08, back + 0.06, lintel, back - 0.32);
    const lip = face(mass, f.point(end, front), f.point(end, back));
    lip.band(0, width, top, top + 0.93, 0.28, precast);
    lip.band(0, width, top + 0.93, top + 1.08, 0.34, lintel, -0.06);

    // Cast the raised outer curb and the lane stripe on the slope.
    for (const [d, w, h, tone] of [[front - 0.19, 0.17, 0.21, precast], [-4.46, 0.065, 0.05, lintel]]) {
      const strip = t => f.rect(crest, t, d + w, d - w);
      mass.loft(strip(end), strip(crest + 0.025), low + h, top + h, tone, { cap: true });
    }
    const stalls = Math.floor((length - 9) / 2.85);
    for (let j = 0; j <= stalls; j++) {
      const t = crest + (length - stalls * 2.85) / 2 + j * 2.85;
      const y = floor(t);
      mass.block(f.rect(t - 0.064, t + 0.064, front - 0.4, 0.14),
        { base: y, top: y + 0.052, tone: lintel, roof: lintel, edges: false });
    }
  }
  return { core, slab };
}

export function northGarage(mass, bricks, panes, { ring, top }, formwork) {
  const side = (a, b) => face(mass, ring[a], ring[b]);
  const west = side(21, 23), north = side(23, 0), bank = side(1, 3);
  const long = side(4, 5);
  const { turn, shops } = marketGate(ring);
  const east = face(mass, ring[5], turn);
  const market = face(mass, turn, ring[9]);
  // Carry the recess through to the eastern ramp. The pedestrian
  // boundary stays on the original survey line.
  const depth = 6.3, westDepth = 13.2, entryDepth = 13.4;
  const corner = west.length - 6.4, bays = corner - 12.7;
  // Step around the gallery, lift hall and drive independently. Return
  // to the north setback just before the first rooftop ramp cut.
  const core = [long.point(0, -depth), long.point(long.length - depth, -depth),
    east.point(east.length, -depth), market.point(0, -1.24),
    market.point(market.length, -1.24), ...ring.slice(9, 21),
    west.point(0, -westDepth), west.point(bays, -westDepth), west.point(bays, -depth),
    north.point(depth, -entryDepth), north.point(14.7, -entryDepth), north.point(14.7, -depth),
    north.point(north.length, -depth)];
  const runs = [face(mass, [23, 326.42], [78, 326.42]), face(mass, [98, 326.42], [176, 326.42])];
  const cuts = northInclines(mass, formwork, top, runs);
  const rampSpan = (wall, run, from) => {
    const [x, z] = wall.point(0), [u, v] = wall.point(wall.length);
    return [run.point(0), run.point(run.length)].map(([a, b]) =>
      Math.max(from, ((a - x) * (u - x) + (b - z) * (v - z)) / wall.length));
  };
  // Open the top storey all the way to the gallery. A closed hole
  // here leaves a strip of the backing wall standing through the ramp.
  const low = deckLevel(4, top);
  mass.block(core, { holes: cuts.core, top: low, tone: recess, edges: false });
  const upper = [...core.slice(1, -1), ...cuts.core[0], core[0], ...cuts.core[1]];
  mass.block(upper, { base: low, top: top - 0.38, tone: recess, edges: false });
  // Stop the slab behind the tower. Its front edge would otherwise
  // cut across the recessed glass just below the pediment.
  const perimeter = [...ring.slice(0, 5), east.point(0, -1.05), east.point(east.length, -1.05), turn, ...ring.slice(9)];
  mass.block(perimeter, { holes: cuts.slab, base: top - 0.38, top, tone: cornice, roof: roofs[3], soffit: true });
  // Formed concrete fields between the cross aisles. Align the
  // transverse joints with the same breaks as the painted rows.
  const breaks = [15, 72, 127, 182, 236];
  for (let i = 1; i < breaks.length; i++) {
    const a = breaks[i - 1], b = breaks[i];
    const slab = brickPanel(b - a - 0.15, 29, silver, { scale: 7, offset: a });
    formwork.add(slab.rotateX(-Math.PI / 2), (a + b) / 2, top + 0.032, 350.25);
  }
  // The flat turning landings meet the incline at the two crests.
  // Carry the pale concrete and its cross joints to the Market stair.
  for (const [l, r] of [[78, 98], [176, 203.5], [203.5, 236]]) {
    const slab = brickPanel(r - l - 0.12, 14.76, silver, { scale: 7, offset: l, rise: 29 });
    formwork.add(slab.rotateX(-Math.PI / 2), (l + r) / 2, top + 0.032, 328.31);
  }
  const level = face(mass, [183.5, 320.92], [232, 320.92]);
  for (let i = 0; i <= 17; i++) {
    const t = i * level.length / 17;
    level.band(t - 0.065, t + 0.065, top + 0.03, top + 0.085, -0.16, lintel, -5.26);
  }
  // The second lighting spine follows the retaining wall, leaving
  // the two cross aisles open and the lamps level above the incline.
  const spine = face(mass, [0, 335.5], [236, 335.5]);
  for (const x of [36, 64.5, 107, 135.5, 164, 192.5, 221]) {
    const post = (w, d) => spine.rect(x - w, x + w, d, -d);
    const base = x < 176 ? top + 1.08 : top + 0.032;
    mass.loft(post(0.21, 0.17), post(0.14, 0.14), base, base + 0.67, precast, { cap: true });
    mass.loft(post(0.1, 0.1), post(0.07, 0.07), base + 0.67, top + 6.31, silver);
    spine.band(x - 0.16, x + 0.16, top + 6.23, top + 6.47, 0.87, lintel, -0.87);
  }
  northDeck(mass, top + 0.032);

  greenRamps(mass, west, bays, top, depth, westDepth);
  deckRun(mass, west, 0, bays, top, depth, { formwork, openBack: true });
  greenLobby(mass, bricks, panes, west, liftGate(ring).centre, top, formwork);
  greenStair(mass, bricks, panes, formwork, west, corner, top);
  driveEntry(mass, bricks, north, 18.9, top, depth, { depth: entryDepth, formwork, panes });
  deckRun(mass, north, 18.9, north.length, top, depth, { formwork, ramp: rampSpan(north, runs[0], 18.9) });
  bankLobby(mass, bricks, panes, bank, top, formwork);
  for (const wall of [side(0, 1), side(3, 4)]) {
    wall.band(0, wall.length, 0, top + 0.62, 0.015, precast, -0.23);
    wall.band(0, wall.length, 3.86, 4.17, 0.38, cornice);
    for (const y of [5.18, 9.2, 13.22]) {
      glassBlocks(wall, wall.length / 2, wall.length / 2 - 1.2, y, y + 3.25, 0.14);
      wall.band(1, wall.length - 1, y - 0.19, y, 0.27, precast);
    }
    brickFace(bricks, wall.point(0, 0.02), wall.point(wall.length, 0.02), top + 0.62, masonry[0], 4.42);
    wall.band(0, wall.length, top + 0.62, top + 1.36, 0.34, lintel, -0.32);
    wall.band(0, wall.length, top + 1.36, top + 2.46, 0.1, masonry[1], -0.32);
    brickFace(bricks, wall.point(0, 0.1), wall.point(wall.length, 0.1), top + 2.46, masonry[1], top + 1.36);
  }
  // End the open bays at the brick return, clear of the stair lights.
  deckRun(mass, long, 0, long.length - depth, top, depth, { formwork, ramp: rampSpan(long, runs[1], 0) });
  driveEntry(mass, bricks, east, east.length, top, depth, { formwork });
  marketGallery(mass, bricks, panes, market, face(mass, ...shops), top, formwork);
  // Keep the exposed edges of the roof legible behind the lower shops.
  for (const i of [9, 11, 13]) {
    const wall = side(i, i + 1);
    deckRun(mass, wall, 0, wall.length, top);
  }
}

// Flush entrance aprons. The mapped paths continue across the brick.
export function greenPaving({ brick, walks, landings }) {
  brick.shape([[-66.4, 371.6], [-66.4, 367], [-39.5, 367], [-32.5, 359.84],
    [-23.5, 359.84], [-16.3, 367], [4.6, 367], [4.1, 341.1], [-1.6, 335.4],
    [-1.6, 328.5], [3.1, 323.8], [8.3, 323.8], [9, 371.3]]);
  walks.ribbon([[-66, 367.6], [5.2, 367.6], [4.7, 339.3]], 0.42, false);
  brick.shape([[78, 319.6], [78, 310], [81.5, 307.5], [92, 307.5], [95.5, 310], [95.5, 319.4]]);
  // The scored central walk splits at the diagonals outside the porch.
  // Continue only the threshold paving on the building side of the V.
  const at = (t, d) => {
    const v = t / 3.42;
    const cut = 315.26 - Math.abs(d) * 0.98;
    return [86.65 + d, cut + (316.96 - cut) * v];
  };
  for (const side of [-1, 1]) {
    const half = 1.55;
    const slab = (t, d) => at(t, side * half + d);
    landings.push({ at: slab, length: 3.42, width: 2 * half, files: 2 });
    walks.shape([slab(0, half), slab(0, -half), slab(3.42, -half), slab(3.42, half)]);
  }
}

// The central pair of openings borrows the brickwork and frosted
// glass of the drive tower. Set the glass behind the arch so the
// curve and the two deep jambs cast a continuous shadow across it.
function marketArch(mass, bricks, f, l, r, sill, crown) {
  const { point, band } = f;
  const mid = (l + r) / 2, half = (r - l) / 2 - 0.95;
  const spring = crown - 2.34;
  for (const [a, b] of [[l, mid - half - 0.24], [mid + half + 0.24, r]]) {
    band(a, b, sill, crown, -0.08, masonry[0], -1.24);
    brickFace(bricks, point(a, -0.08), point(b, -0.08), crown, masonry[0], sill, { offset: a });
  }
  for (const x of [mid - half - 0.12, mid + half + 0.12]) {
    band(x - 0.12, x + 0.12, sill, spring, 0.14, lintel, -1.24);
    band(x - 0.27, x + 0.27, spring - 0.28, spring, 0.28, precast, -0.39);
  }
  band(mid - half, mid + half, sill, sill + 0.31, 0.22, precast, -1.24);
  glassBlocks(f, mid, half, sill + 0.31, crown - 0.32, -0.81);
  arch(mass, f, mid, half, spring, crown - 0.32 - spring, 0.14, -1.24, lintel, 24);
}

// The end bays keep their paired green insets in a recessed stone
// field. Return the slab edge and coping around the higher middle bays.
function marketGallery(mass, bricks, panes, f, shops, top, formwork) {
  const { band, point, rect, length: w } = f;
  const count = shopAprons.length, pitch = (w - 1.12) / count;
  const rail = 6.18, head = 7.89;
  shops.band(0, w, 0, 4.33, 0, recess, -0.4);
  // The corner returns close the setback against the drive and mall.
  for (const x of [0, w - 0.36]) band(x, x + 0.36, 0, rail, 0, precast, -1.24);
  for (let i = 0; i <= count; i++) {
    const x = pitch * i;
    const inner = i > 0 && i < count;
    const cap = inner ? top + 1.54 : top + 0.72;
    shops.band(x, x + 1.12, 0, rail, 0.29, lintel, -0.4);
    shops.band(x, x + 1.12, 0, 0.67, 0.34, cornice);
    const pier = d => rect(x, x + 1.12, d, -1.24);
    mass.loft(pier(-0.43), pier(0.29), rail, rail + 0.67, precast, { soffit: true });
    band(x, x + 1.12, rail + 0.67, cap, 0.29, lintel, -1.24);
    band(x - 0.14, x + 1.26, cap - 1.76, cap - 1.18, 0.52, precast);
    if (i === count) break;
    const l = x + 1.12, r = x + pitch;
    marketShop(mass, panes, shops, l, r, i);
    band(l, r, 4.33, rail, -0.76, precast, -1.24);
    mass.loft(rect(l, r, -0.72, -1.24), rect(l, r, 0.34, -1.24),
      rail - 0.63, rail - 0.24, cornice, { soffit: true });
    band(l, r, rail - 0.24, rail, 0.34, lintel, -1.24);
    const step = (r - l) / 16;
    for (let j = 0; j < 16; j++) {
      const t = l + (j + 0.5) * step;
      band(t - 0.078, t + 0.078, rail, head, -0.19, lintel, -0.47);
    }
    band(l, r, (rail + head) / 2 - 0.08, (rail + head) / 2 + 0.08, -0.17, lintel, -0.48);
    band(l, r, head, head + 0.27, 0.29, lintel, -1.24);
    if (i > 0 && i < count - 1) {
      marketArch(mass, bricks, f, l, r, head + 0.27, top - 0.38);
      continue;
    }
    const rise = (top - 0.83 - head - 0.27) / 6;
    for (let j = 0; j < 6; j++) {
      const base = head + 0.27 + j * rise;
      band(l, r, base, base + rise - 0.036, -0.54, precast, -1.24);
      brickFace(formwork, point(l, -0.54), point(r, -0.54), base + rise - 0.036,
        lintel, base, { scale: 4, offset: i * pitch, rise: base });
      for (const t of [l + 1.94, r - 1.94]) {
        const y = base + rise / 2;
        f.panel(t - 0.21, t + 0.21, y - 0.21, y + 0.21, cornice, -0.5);
        f.panel(t - 0.16, t + 0.16, y - 0.16, y + 0.16, patina, -0.48);
      }
    }
  }
  const coping = [[0, pitch, top + 0.84], [pitch, w - pitch, top + 1.66], [w - pitch, w, top + 0.84]];
  for (const [l, r, cap] of coping) {
    band(l, r, cap - 1.67, cap - 1.32, 0.24, cornice, -1.24);
    band(l, r, cap - 1.32, cap - 0.2, 0.41, precast, -1.24);
    mass.loft(rect(l, r, 0.41, -1.24), rect(l, r, 0.62, -1.24),
      cap - 0.2, cap, lintel, { cap: true });
  }
}

const displayDepth = 0.48;

// The three upper lights sit in the brick setback below the continuous
// eave. Recess the backing wall and lay the brick around the openings.
const eastWindowEdge = 8, reveal = 0.38;
function eastWindows(bricks, panes, wall, eave, head) {
  const { length, point, band } = wall;
  const sill = head - 3.28, mid = length / 2;
  const field = (l, r, base, top) => {
    band(l, r, base, top, reveal, masonry[1]);
    brickFace(bricks, point(l, reveal), point(r, reveal), top, masonry[1], base,
      { offset: l, rise: base });
  };
  field(0, length, 4.3, sill);
  field(0, length, head, eave);
  let start = 0;
  for (let i = 0; i < 3; i++) {
    const centre = mid + (i - 1) * 3.14;
    const l = centre - 1.16, r = centre + 1.16;
    field(start, l, sill, head);
    start = r;
    const transom = head - 0.94;
    lights(panes, wall, l, r, sill, transom, 2, lintel, i);
    lights(panes, wall, l, r, transom, head, 2, lintel, i + 1);
    for (const x of [l, r]) band(x - 0.09, x + 0.09, sill, head, reveal + 0.04, precast);
    band(l, r, transom - 0.07, transom + 0.07, 0.19, lintel);
  }
  field(start, length, sill, head);
  band(mid - 4.65, mid + 4.65, sill - 0.48, sill, reveal + 0.22, precast);
  band(mid - 4.65, mid + 4.65, head - 0.17, head, reveal + 0.14, lintel);
}

// The two end pavilions step forward of the middle bay. All the columns
// land behind the mapped line, leaving the entire crossing apron clear.
function eastArcade(mass, bricks, panes, shadows, f, bays) {
  for (const [i, [l, r, front, back]] of bays.entries()) {
    const mid = (l + r) / 2, centre = i === 1;
    const wall = face(mass, f.point(l, back), f.point(r, back));
    const spans = centre ? [l + 0.55, mid - 3.38, mid + 3.38, r - 0.55] : [l + 0.58, mid, r - 0.58];
    f.band(l, r, 0, 0.045, front, precast, back - displayDepth);
    for (const t of spans) {
      f.band(t - 0.42, t + 0.42, 0, 0.55, front - 0.06, cornice, front - 0.98);
      f.band(t - 0.34, t + 0.34, 0.55, 5.65, front - 0.14, precast, front - 0.9);
      f.band(t - 0.44, t + 0.44, 5.48, 5.72, front - 0.04, lintel, front - 1);
      const [u, v] = f.point(t, front - 0.52);
      shadows.pad(u, STREET + 0.05, v, 0.98, 0.89, 0, 0.54);
    }
    // A continuous stone header and a darker soffit below the folded metal.
    f.band(l, r, 5.65, 5.81, front, cornice, back);
    f.band(l, r, 5.81, 7.23, front + 0.03, precast, back);
    f.band(l - 0.08, r + 0.08, 6.57, 6.69, front + 0.12, lintel, front - 0.08);
    f.band(l - 0.26, r + 0.26, 7.23, 7.46, front + 0.38, lintel, back - 0.25);
    // Market's connectingRoof supplies the middle pitch and both
    // valleys. Only the flanking pavilions have hipped roofs.
    if (!centre) {
      const hip = f.rect(l - 0.24, r + 0.24, 0.37, back - 0.24);
      const depth = (back + 0.13) / 2;
      const ridge = f.rect(mid - 0.62, mid + 0.62, depth + 0.62, depth - 0.62);
      hipRoof(mass, hip, ridge, 7.46, 9.94, silver, roofs[1]);
      const cap = f.rect(mid - 0.59, mid + 0.59, depth + 0.59, depth - 0.59);
      mass.block(cap, { base: 9.9, top: 11.12, tone: precast });
      around(mass, cap, ({ band, panel }) => {
        panel(0.14, 1.04, 10.07, 10.96, cornice, 0.023);
        band(-0.09, 1.27, 11.08, 11.22, 0.09, lintel, -0.16);
      });
    }

    // Return the brickwork into each opening. The piers under the
    // porch frame the displays and the recessed double doors.
    const glassWall = face(mass, wall.point(0, -displayDepth), wall.point(wall.length, -displayDepth));
    const jamb = (a, b) => {
      wall.band(a, b, 0, 4.3, 0, masonry[1], -displayDepth);
      brickFace(bricks, wall.point(a), wall.point(b), 4.3, masonry[1], 0, { offset: a });
    };
    let start = 0;
    for (let j = 1; j < spans.length; j++) {
      const a = spans[j - 1] - l + 0.68, b = spans[j] - l - 0.68;
      const door = centre && j === 2;
      jamb(start, a);
      start = b;
      if (door) {
        for (const t of [a, b]) wall.band(t - 0.16, t + 0.16, 0, 4.3, 0.13, precast, -displayDepth);
        wall.band(a, b, 0, 0.19, -0.23, bronze, -displayDepth);
        // A broad transom and four recessed leaves between fixed sidelights.
        for (let k = 1; k <= 5; k++) {
          const t = a + k * (b - a) / 6;
          glassWall.band(t - 0.055, t + 0.055, 0, 2.76, 0.19, silver);
        }
        wall.band(a, b, 2.64, 2.85, 0.06, precast, -displayDepth);
      } else {
        wall.band(a, b, 0, 0.54, 0.06, precast, -displayDepth);
      }
      lights(panes, glassWall, a, b, door ? 0.06 : 0.54, 4.3, door ? 6 : 3, lintel, i + j);
      for (const h of door ? [1.04, 3.62] : [1.72, 2.84, 3.64]) {
        glassWall.band(a, b, h, h + 0.092, 0.14, lintel);
      }
      wall.band(a - 0.18, b + 0.18, 4.3, 4.59, 0.23, lintel, -displayDepth);
    }
    jamb(start, wall.length);
  }
}

// The Market roof steps in around a lower equipment well beside the
// concourse. Cut the deck back to the well so the units sit below the
// roofline, with the narrow ends tucked behind the two garage walls.
function eastRoof(mass, bricks, decks, outline, top, well, eave) {
  const [a, b, c, d] = well;
  // Start the pitch at the north garage corner. The short transverse
  // cheek there closes the cut end of the standing-seam roof.
  const edge = marketRoofEdge(mass, outline.slice(1, -1), eave, top + 0.42);
  const deck = [outline[0], outline[1], ...edge, outline.at(-1), d, c, b, a];
  mass.block(deck, { base: eave, top, tone: masonry[1], edges: false });
  roofSheets(decks, deck, top + 0.024, 0, 2.06, 0, lintel);
  roofSheets(decks, well, eave + 0.03, 0, 0.86);
  around(mass, deck, ({ length, band, point }, i) => {
    if (i >= 2 && i < edge.length + 1) return;
    const inside = i >= deck.length - well.length && i < deck.length - 1;
    const cap = top + (inside ? 0.44 : 0.78);
    band(0, length, top, cap, 0, precast, -0.48);
    if (!inside) {
      brickFace(bricks, point(0), point(length), cap - 0.34, brick[1], eave, { rise: eave });
      band(-0.05, length + 0.05, cap - 0.34, cap - 0.21, 0.1, cornice);
    }
    band(-0.09, length + 0.09, cap - 0.21, cap, 0.15, lintel, -0.56);
    band(-0.12, length + 0.12, cap, cap + 0.08, 0.19, roofs[1], -0.61);
  });
}

function eastPlant(mass, decks, f, top, well, eave) {
  // Four long housings in the lowered strip, two out on the roof.
  // All six run parallel to the joint with the concourse.
  const run = face(mass, well[0], well[1]);
  for (let i = 0; i < 4; i++) airHandler(mass, run, 3.57, eave + 0.03, -1.34 - i * 10.3);
  const cross = face(mass, f.point(-14, -53), f.point(-14, -20));
  for (const [x, d] of [[25, 0], [11, -58]]) airHandler(mass, cross, x, top + 0.024, d);

  // A single square, pale headhouse at the junction of the service
  // walks. Set its intake grilles into the walls below the coping.
  const shaft = f.rect(12.2, 22.66, -33.8, -44.26);
  const head = top + 4.32;
  mass.block(shaft, { base: top, top: head, tone: precast, edges: false });
  roofSheets(decks, shaft, head + 0.025, 0, 1.52);
  around(mass, shaft, ({ length, band, panel }) => {
    band(0, length, top, top + 0.42, 0.1, cornice);
    for (const [l, r] of [[1.05, 2.15], [3.21, length - 3.21], [length - 2.15, length - 1.05]]) {
      band(l - 0.12, r + 0.12, top + 0.67, top + 2.44, 0.13, lintel);
      panel(l, r, top + 0.78, top + 2.33, recess, 0.15);
      for (let i = 1; i < 6; i++) {
        const y = top + 0.78 + i * 0.26;
        panel(l, r, y, y + 0.09, roofs[1], 0.17, silver);
      }
    }
    band(0, length, head - 0.28, head + 0.24, 0.09, lintel, -0.27);
    band(-0.13, length + 0.13, head + 0.24, head + 0.33, 0.17, silver, -0.35);
  });
  // A flush intake beside the well, divided down the middle.
  f.band(-0.5, 6.8, top, top + 0.2, -50.6, recess, -55.3);
  for (const x of [-0.5, 3.1, 6.7]) f.band(x, x + 0.1, top + 0.2, top + 0.28, -50.6, roofs[1], -55.3);
  for (let i = 0; i < 9; i++) {
    const d = -50.8 - i * 0.52;
    f.band(-0.5, 6.8, top + 0.2, top + 0.24, d, slate, d - 0.13);
  }
  // Low dark service pads on the membrane, stopping at each bank.
  for (const [a, b, d] of [[-7.18, 12.2, -38.4], [22.66, 45.2, -38.4], [-7.18, 17, -12.4]]) {
    f.band(a, b, top, top + 0.18, d, slate, d - 0.82);
  }
  for (const [t, a, b] of [[-8, -12.4, -39.22], [17, -12.4, -33.8], [45.2, -39.22, -40.25]]) {
    f.band(t, t + 0.82, top, top + 0.18, a, slate, b);
  }
  for (const x of [-7, 0, 36, 43]) {
    f.band(x, x + 3.28, top, top + 0.3, -14, slate, -17.2);
    mass.loft(f.rect(x, x + 3.28, -14, -17.2), f.rect(x + 0.28, x + 3, -14.28, -16.92),
      top + 0.3, top + 1.24, cornice, { cap: true });
    f.band(x + 0.12, x + 3.16, top + 1.24, top + 1.39, -14.12, lintel, -17.08);
  }
}

// The stair links occupy the two offsets between the anchor and the
// parking slabs. Interpolate between the surveyed outer edge and the
// brick wall so the pitched glass follows the slight skew of each deck.
function deckLink(mass, panes, outer, inner, top) {
  const f = face(mass, ...outer);
  const { length: w, band, point } = f;
  const wall = edgeFrame(...inner);
  const depth = t => {
    const [x, z] = point(t), [a, b] = wall.point(0), [u, v] = wall.point(wall.length);
    const [dx, dz] = point(t, 1);
    return ((a - x) * (v - b) - (b - z) * (u - a)) / ((dx - x) * (v - b) - (dz - z) * (u - a));
  };
  const step = (t, k, d = 0) => point(t, k * depth(t) + d);
  const strip = (a, b, k, width, d = 0) => [step(a, k, d + width), step(b, k, d + width),
    step(b, k, d - width), step(a, k, d - width)];
  const sill = 19.36, eave = 20.84, peak = top + 0.86;
  mass.block([outer[0], outer[1], step(w, 1), step(0, 1)], { top: sill, tone: cornice, edges: false });
  // The gallery rises out of the deck on a low stone sill. A short
  // cross gable breaks through the slope above the central bay.
  const bays = 2 * Math.round(w / 2.6), pitch = w / bays;
  const mid = w / 2, left = mid - 2 * pitch, right = mid + 2 * pitch;
  band(0, w, sill, sill + 0.22, 0.18, precast, -0.21);
  lights(panes, f, 0, w, sill + 0.22, eave, bays, slate);
  band(0, w, eave - 0.16, eave, 0.2, lintel, -0.16);
  // The two surveyed edges are skew. Pitch every light to its own
  // back edge so the glass can't cut across the intermediate rafters.
  for (let i = 0; i <= bays; i++) {
    const t = pitch * i, end = i === 0 || i === bays;
    const half = end || Math.abs(i - bays / 2) === 2 ? 0.111 : 0.053;
    band(t - half, t + half, sill, eave, 0.16, lintel, -0.08);
    if (i < bays) {
      const pane = k => strip(t + 0.044, t + pitch - 0.044, k, 0.014);
      panes.loft(pane(0), pane(1), eave, peak, windows[i % 3 === 1 ? 1 : 3]);
    }
    const rib = k => strip(t - half, t + half, k, 0.17);
    mass.loft(rib(0), rib(1), eave, peak + 0.09, lintel, { cap: true });
  }
  for (const k of [0.32, 0.65, 1]) {
    const y = eave + (peak - eave) * k;
    mass.block(strip(0, w, k, 0.13), { base: y - 0.043, top: y + 0.043, tone: silver, edges: false });
  }
  // The gable dies into the back flashing. Project the glazed end
  // just past the gutter and carry its white ribs over both pitches.
  const crown = peak + 0.72, nose = 0.42;
  const gable = (a, b) => [point(a, nose), point(b, nose), step(b, 1), step(a, 1)];
  panes.loft(gable(left, right), gable(mid - 0.04, mid + 0.04), eave, crown, windows[1]);
  band(left, right, eave - 0.18, eave, nose + 0.08, precast, -0.12);
  for (const side of [-1, 1]) {
    const foot = mid + side * 2 * pitch;
    for (const k of [0, 0.33, 0.66, 1]) {
      const rake = x => strip(x - 0.076, x + 0.076, k, 0.086, nose * (1 - k));
      mass.loft(rake(foot), rake(mid), eave, crown, lintel, { cap: true });
    }
    const bar = mid + side * pitch;
    band(bar - 0.05, bar + 0.05, eave, (eave + crown) / 2, nose + 0.06, lintel, 0);
  }
  band(mid - 0.08, mid + 0.08, eave, crown, nose + 0.07, lintel, 0);
  mass.block(gable(mid - 0.13, mid + 0.13), { base: crown - 0.05, top: crown + 0.11, tone: silver, edges: false });
  for (const t of [0, w]) {
    const end = k => [step(t - 0.09, k), step(t + 0.09, k), step(t + 0.09, 1), step(t - 0.09, 1)];
    mass.block(end(0), { base: sill, top: eave, tone: precast });
    mass.loft(end(0), end(0.994), eave, peak, precast);
  }
}

// The broad brick wings have recessed bed joints below the soldier
// course. Keep the running bond aligned up the wall, with sloped
// shoulders catching the light above each recess.
function marketWing(mass, bricks, { length, point, band, rect }) {
  // The limestone course sits above a brick plinth. Its individual
  // stones stop at the side door in wingCourses.
  band(0, length, 0, 0.112, 0.082, masonry[2]);
  band(0, length, 0.112, 1.04, 0.054, brick[1]);
  brickFace(bricks, point(0, 0.054), point(length, 0.054), 1.04, brick[1], 0.112, { rise: 0.112 });
  const pitch = (6.77 - 1.04) / 8;
  const inset = rect(0, length, 0.024, 0), proud = rect(0, length, 0.071, 0);
  for (let i = 0; i < 8; i++) {
    const y = 1.04 + i * pitch, head = y + pitch;
    band(0, length, y, y + 0.048, 0.024, masonry[2]);
    mass.loft(inset, proud, y + 0.048, y + 0.076, brick[2]);
    band(0, length, y + 0.076, head - 0.034, 0.054, brick[1]);
    brickFace(bricks, point(0, 0.054), point(length, 0.054), head - 0.034,
      brick[1], y + 0.076, { rise: y + 0.076 });
    mass.loft(proud, inset, head - 0.034, head, brick[0]);
  }
}

// Keep the main brick volume above the two parking decks. Only the
// lower glass links follow the notches in the shared property line.
export function marketFront(mass, bricks, { ring }, decks, panes, shadows) {
  const top = 21.72;
  const f = face(mass, ring[10], ring[15]);
  const bays = [[0, 10.7, 0, -5.1], [10.7, f.length - 10.6, -2.52, -6.6], [f.length - 10.6, f.length, 0, -5.1]];
  const shell = (depth, inset = 0) => [ring[0], ...ring.slice(5, 10), ...bays.flatMap(([l, r, , back], i) => {
    const d = back - depth - (i === 1 ? inset : 0);
    return [f.point(l, d), f.point(r, d)];
  }), ...ring.slice(16, 20), ring[26]];
  const outline = shell(0);
  // The outer wall rises behind the projecting Market cornice.
  const eave = 20.215, belt = top - 5.94;
  const back = edgeFrame(ring[0], ring[26]);
  const well = [back.point(21), back.point(21, 7.2), back.point(64, 7.2), back.point(64)];
  mass.block(shell(displayDepth), { top: 4.3, tone: masonry[1], edges: false });
  mass.block(shell(0, reveal), { base: 4.3, top: eave, tone: masonry[1], edges: false, soffit: true });
  around(mass, outline, (wall, i) => {
    const { length: w, band, point } = wall;
    const flank = i === 0 || i >= outline.length - 2;
    const a = point(0), b = point(w);
    const arcade = i >= 6 && i < 11;
    const base = flank ? 18.5 : arcade ? 4.3 : 6.77;
    if (i === eastWindowEdge) {
      eastWindows(bricks, panes, face(mass, point(0, -reveal), point(w, -reveal)), eave, belt);
    } else {
      brickFace(bricks, a, b, eave, arcade ? masonry[1] : brick[1], base, { rise: base });
    }
    // The south parking deck pulls away at the stair. Continue the
    // bond, battered base and stone belt down the exposed return.
    if (i === outline.length - 2) {
      const end = edgeFrame(ring[19], ring[20]).length;
      const cheek = face(mass, a, point(end));
      marketWing(mass, bricks, cheek);
      brickFace(bricks, a, point(end), base, brick[1], 6.77, { rise: 6.77 });
      band(0, end, belt, belt + 0.33, 0.085, precast);
    }
    if (flank) return;
    if (!arcade) marketWing(mass, bricks, wall);
    band(0, w, belt, belt + 0.33, 0.085, precast);
    const [x, z] = point(w / 2);
    shadows.pad(x, STREET, z, w, 0.16, Math.atan2(a[1] - b[1], b[0] - a[0]), 2.1);
  });
  eastRoof(mass, bricks, decks, outline, top, well, eave);
  deckLink(mass, panes, [ring[2], ring[3]], [ring[0], ring[5]], top);
  deckLink(mass, panes, [ring[23], ring[24]], [ring[19], ring[26]], top);
  // The south stair rises through the open slot between decks.
  // Carry the bond down the exposed walls and step the pale coping
  // around a recessed roof instead of closing the stair with a slab.
  const stair = [ring[20], ring[21], ring[22], [ring[22][0], ring[20][1]]];
  const landing = top - 0.48;
  mass.block(stair, { top: landing, tone: precast, edges: false });
  around(mass, stair, ({ length, band, point, rect }) => {
    band(0, length, landing, top + 0.42, 0, brick[1], -0.42);
    brickFace(bricks, point(0), point(length), top + 0.42, brick[1], 0.112, { rise: 0.112 });
    band(-0.07, length + 0.07, belt, belt + 0.33, 0.07, precast);
    mass.loft(rect(-0.04, length + 0.04, 0.04, -0.42), rect(-0.18, length + 0.18, 0.18, -0.46),
      top + 0.42, top + 0.67, lintel, { cap: true });
    band(-0.2, length + 0.2, top + 0.67, top + 0.76, 0.2, silver, -0.49);
  });
  roofSheets(decks, stair, landing + 0.03, 0, 0.86);
  eastArcade(mass, bricks, panes, shadows, f, bays);
  eastPlant(mass, decks, f, top, well, eave);
}
