import { festivalBeds } from './FestivalEntrance.js';
import { artsCentre, artsEntry } from './ArtsCentre.js';
import { fireStation, stationGround, stationId } from './FireStation.js';
import { academyGround, charlotteCurb, gutter, inletGrates, pairedInlet } from './NorfolkAcademy.js';
import { sidewalkCurb } from '../PlazaApproach.js';
import { edgeFrame } from './Frontage.js';
import { banks, panels } from '../props/WalkRuns.js';
import { building, plan } from '../plan.js';
import { laneGrid } from './CharlotteApartments.js';
import { charlotteEntries } from './PlazaTower.js';
import { bark, FRONTAGE } from '../materials.js';
import { STREET } from './PodiumLevels.js';
import { around, brickFace, face } from './StreetFront.js';
import { roofSheets } from './parts.js';
import { tube } from './NauticusSteel.js';

const { masonry, lintel, precast, cornice, slate } = FRONTAGE;

// The hall entrance lines up with the brick path between the two beds.
// Tuck the hardware inside the opening and the soffit behind the drip.
function hallDoors(mass, { band, point, rect }, x, y, head) {
  const { bronze, silver, tires } = FRONTAGE;
  for (const side of [-1, 1]) {
    const c = x + side * 0.47, pull = x + side * 0.146;
    band(c - 0.426, c + 0.426, y, 2.22, -0.162, slate, -0.22);
    for (const u of [c - 0.39, c + 0.39]) band(u - 0.036, u + 0.036, y, 2.2, -0.123, bronze, -0.17);
    band(c - 0.356, c + 0.356, y, 0.35, -0.124, bronze, -0.17);
    band(c - 0.356, c + 0.356, 2.06, 2.2, -0.124, bronze, -0.17);
    band(c - 0.34, c + 0.34, 0.116, 0.31, -0.113, silver, -0.125);
    for (const h of [0.99, 1.36]) {
      band(pull - 0.038, pull + 0.038, h - 0.042, h + 0.042, -0.14, bronze, -0.166);
      tube(mass, point(pull, -0.14), h, point(pull, -0.041), h, 0.017, silver);
    }
    tube(mass, point(pull, -0.041), 0.94, point(pull, -0.041), 1.41, 0.021, silver);
    band(c - 0.18, c + 0.18, head + 0.043, head + 0.09, 0.446, tires, 0.252);
    band(c - 0.144, c + 0.144, head + 0.036, head + 0.043, 0.407, lintel, 0.291);
  }
  band(x - 1.11, x + 1.11, head + 0.09, head + 0.26, 0.68, precast, -0.06);
  band(x - 1.15, x + 1.15, head + 0.26, head + 0.32, 0.72, silver);
  band(x - 1.15, x + 1.15, head + 0.214, head + 0.26, 0.72, slate, 0.684);
  mass.loft(rect(x - 0.94, x + 0.94, 0.23, -0.23), rect(x - 0.94, x + 0.94, 0.026, -0.23),
    0, y, cornice, { cap: true });
}

// Keep the five larger openings on the lawn. Around the returns and
// rear wing the paired lights have higher sills and no transom. Cut
// their reveals into the same shell, keeping the bond across each bay.
function hallWalls(mass, bricks, glass, ring, wall) {
  const { bronze, windows } = FRONTAGE;
  const shell = [];
  around(mass, ring, (f, i) => {
    const { length, point, rect, band } = f;
    const front = i === 7, count = front ? 5 : length > 10 ? 3 : 1;
    const half = front ? 0.94 : 0.76;
    const brick = (l, r, low, high) => {
      band(l, r, low, high, 0, masonry[0], -0.24);
      brickFace(bricks, point(l), point(r), high, masonry[0], low, { offset: l, rise: low });
    };
    shell.push(ring[i]);
    let start = 0;
    for (let j = 0; j < count; j++) {
      const x = (j + 0.5) * length / count, door = front && j === 2;
      const l = x - half, r = x + half;
      const y = door ? 0.058 : front ? 1.09 : 1.37;
      const head = door ? 2.65 : front ? 2.78 : 2.76;
      const [a, b, c, d] = rect(l, r, 0, -0.23);
      shell.push(a, d, c, b);
      brickFace(bricks, point(start), a, wall, masonry[0], 0, { offset: start });
      brickFace(bricks, a, d, head, masonry[2], y, { offset: l, rise: y });
      brickFace(bricks, c, b, head, masonry[2], y, { offset: r - 0.23, rise: y });
      start = r;
      brick(l, r, head, wall);
      band(l - 0.075, r + 0.075, head, head + 0.093, 0.072, bronze, -0.23);
      for (const u of [l, x, r]) band(u - 0.044, u + 0.044, y, head, -0.076, bronze, -0.226);
      band(l, r, head - 0.056, head, -0.09, bronze, -0.21);
      if (front) band(l, r, 2.185, 2.25, -0.068, bronze, -0.215);
      for (const u of [l, x]) {
        glass.panel(point(u + 0.044), point(u + half - 0.044), door ? 2.22 : y, head,
          windows[2], -0.16, windows[1]);
      }
      if (door) {
        hallDoors(mass, f, x, y, head);
      } else {
        brick(l, r, 0, y - 0.11);
        const sill = depth => rect(l - 0.065, r + 0.065, depth, -0.24);
        band(l - 0.065, r + 0.065, y - 0.11, y - 0.038, 0.129, cornice, -0.24);
        mass.loft(sill(0.129), sill(-0.05), y - 0.038, y, precast, { cap: true });
        band(l, r, y, y + 0.063, -0.086, bronze, -0.21);
      }
    }
    brickFace(bricks, point(start), point(length), wall, masonry[0], 0, { offset: start });
  });
  mass.block(shell, { top: wall, tone: masonry[2], edges: false });
}

// The low roof meets the standing seam slope. Mitre the three
// exposed sides of its coping and turn the flashing up at the join.
function hallWing(mass, decks, rear, wall) {
  const { silver, roofs } = FRONTAGE;
  const roof = wall + 0.23;
  mass.block(rear, { base: wall, top: roof - 0.02, tone: slate, edges: false });
  roofSheets(decks, rear, roof, 0, 1, 0, masonry[2]);
  const north = edgeFrame(rear[0], rear[1]), south = edgeFrame(rear[3], rear[2]);
  const rim = d => [north.point(0, d), north.point(north.length + d, d),
    south.point(south.length + d, -d), south.point(0, -d)];
  const coping = (outer, inner) => [...rim(outer), ...rim(inner).reverse()];
  mass.block(coping(0, -0.19), { base: roof - 0.02, top: roof + 0.18, tone: masonry[2], edges: false });
  mass.block(coping(0.04, -0.22), { base: roof + 0.18, top: roof + 0.24, tone: silver, soffit: true, edges: false });
  mass.block(coping(0.045, 0.017), { base: roof + 0.118, top: roof + 0.18, tone: slate, edges: false });
  const join = face(mass, rear[0], rear[3]);
  join.band(0, join.length, roof, roof + 0.17, 0.41, roofs[1], 0.24);

  // Rain heads sit under the cap near the two outside corners.
  // Keep their shoes within the projection of the front downpipes.
  const { band, length, rect } = face(mass, rear[1], rear[2]);
  for (const x of [0.53, length - 0.53]) {
    const head = half => rect(x - half, x + half, 0.1 + half, 0);
    band(x - 0.16, x + 0.16, roof - 0.12, roof + 0.085, 0.26, slate);
    mass.loft(head(0.052), head(0.16), roof - 0.28, roof - 0.12, silver, { soffit: true });
    band(x - 0.052, x + 0.052, 0.3, roof - 0.28, 0.14, silver, 0.035);
    band(x - 0.064, x + 0.064, 0, 0.31, 0.145, slate);
    for (const y of [0.48, 2.78]) band(x - 0.067, x + 0.067, y, y + 0.044, 0.156, slate);
  }
}

// The two construction aerials looking across Bank show a low brick
// hall behind the festival, with a separate roof over the rear wing.
function bankHall(mass, bricks, { ring }, { glass, decks }) {
  const { band, length: w, rect } = face(mass, ring[7], ring[0]);
  const { windows, roofs, silver } = FRONTAGE;
  const wall = 3.84, crown = 5.63;
  hallWalls(mass, bricks, glass, ring, wall);
  for (const x of [w * 0.4, w * 0.6]) {
    band(x - 0.052, x + 0.052, 0.07, wall, 0.146, silver);
    for (const h of [0.36, 2.81]) band(x - 0.07, x + 0.07, h, h + 0.043, 0.17, slate);
  }

  hallWing(mass, decks, ring.slice(2, 6), wall);
  // Slope the standing seams back under the silver edge. The lower
  // drip projects over the brick and returns around both short ends.
  const rim = d => rect(-d, w + d, d, -13.06 - d);
  mass.block(rim(0.37), { base: wall - 0.12, top: wall, tone: silver, soffit: true, edges: false });
  mass.loft(rim(0.35), rim(-0.22), wall, crown, slate);
  around(mass, rim(0.35), f => {
    const count = Math.round(f.length / 0.56);
    for (let j = 1; j < count; j++) {
      const x = j * f.length / count, u = x + 0.57 * (1 - 2 * j / count);
      mass.loft(f.rect(x - 0.022, x + 0.022, 0.053, -0.014),
        f.rect(u - 0.022, u + 0.022, -0.517, -0.584), wall, crown, windows[2]);
    }
  });
  mass.block(rim(-0.13), { base: crown, top: crown + 0.095, tone: silver, roof: slate, edges: false });
  roofSheets(decks, rim(-0.39), crown + 0.118, 0, 1.87, 0, FRONTAGE.stone);
  for (const x of [w - 8.1, w - 4.57]) {
    band(x - 0.54, x + 0.54, crown + 0.09, crown + 0.26, -5.8, roofs[1], -6.88);
    band(x - 0.35, x + 0.35, crown + 0.26, crown + 0.63, -5.99, slate, -6.69);
    mass.loft(rect(x - 0.5, x + 0.5, -5.84, -6.84), rect(x - 0.37, x + 0.37, -5.97, -6.71),
      crown + 0.63, crown + 0.84, silver, { cap: true, soffit: true });
  }
}

// The small rectangle off the rear lane is a screened service
// enclosure. Keep the double gates and metal coping below the hall.
function hallYard(mass, bricks, { ring }) {
  mass.block(ring, { top: 0.14, tone: cornice, roof: FRONTAGE.roofs[1] });
  around(mass, ring, ({ length: w, point, band, panel }, i) => {
    const wall = (a, b) => {
      band(a, b, 0.14, 2.47, 0, masonry[2], -0.27);
      brickFace(bricks, point(a), point(b), 2.47, masonry[0], 0.14, { offset: a });
      band(a - 0.04, b + 0.04, 2.47, 2.58, 0.04, cornice, -0.31);
    };
    if (i !== 0) return wall(0, w);
    wall(0, 0.7);
    wall(w - 0.7, w);
    for (const x of [0.71, w / 2 + 0.01]) {
      const r = x + w / 2 - 0.72;
      band(x, r, 0.19, 2.34, -0.05, slate, -0.13);
      for (let j = 1; j < 13; j++) {
        const u = x + (r - x) * j / 13;
        panel(u - 0.019, u + 0.019, 0.19, 2.34, FRONTAGE.tires, -0.033);
      }
      for (const h of [0.29, 2.17]) band(x, r, h, h + 0.08, -0.015, FRONTAGE.windows[3], -0.15);
    }
  });
}

export function addCharlotte(mass, b, bricks, surfaces) {
  switch (b.id) {
    case 407402134: artsCentre(mass, b, surfaces); break;
    case stationId: fireStation(mass, bricks, surfaces.glass, b); break;
    case 407402071: bankHall(mass, bricks, b, surfaces); break;
    case 407403064: hallYard(mass, bricks, b); break;
    default: return false;
  }
  return true;
}

// Continue the granite through the lowered parts of a return. Use
// the same radii as the roadway and mitre each stone on the radius.
function flushReturn(mass, outer, inner) {
  for (let i = 1; i < outer.length; i++) {
    const a = outer[i - 1], b = outer[i], c = inner[i], d = inner[i - 1];
    const reverse = (b[0] - a[0]) * (d[1] - a[1]) < (b[1] - a[1]) * (d[0] - a[0]);
    const mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
    const section = t => {
      const loop = [mix(a, c, t), mix(b, d, t), mix(c, a, t), mix(d, b, t)];
      return reverse ? loop.reverse() : loop;
    };
    mass.loft(section(0.005), section(0.032), 0, 0.008, i % 3 ? precast : cornice, { cap: true });
  }
}

// The granite is laid by plazaApproach. Follow its two straight runs
// and centre each twin casting on a stone joint. Replace two pours at
// each inlet so the gutter shoulders can fall into the iron grates.
function arcadeGutter(mass, curbLine) {
  const station = x => d => [x, curbLine(x) + d];
  for (const [left, right, drains] of [[-67, -32, [5, 20]], [-32, -14.7, [9]]]) {
    const run = edgeFrame(station(left)(0), station(right)(0));
    const count = Math.round(run.length / 1.55), pitch = (right - left) / count;
    const at = j => station(left + j * pitch);
    let start = 0;
    for (const j of drains) {
      gutter(mass, at(start), at(j - 1), true);
      const t = run.length * j / count;
      const f = face(mass, run.point(t - 0.87), run.point(t + 0.87));
      const cut = d => offset => f.point(d, -offset);
      gutter(mass, at(j - 1), cut(0), true);
      scupper(mass, f);
      gutter(mass, cut(f.length), at(j + 1), true);
      start = j + 1;
    }
    gutter(mass, at(start), at(count), true);
  }
}

function scupper(mass, f) {
  const { band, point, rect } = f;
  const pan = d => rect(d, 1.74 - d, 0.437 - d, 0);
  band(0, 1.74, 0, 0.005, 0.465, slate);
  mass.loft(pan(0), pan(0.009), 0.005, 0.018, FRONTAGE.roofs[1], { cap: true });
  for (const [l, r] of [[0.009, 0.205], [0.815, 0.925], [1.535, 1.731]]) {
    mass.loft(rect(l, r, 0.428, 0.066), rect(l + 0.019, r - 0.019, 0.389, 0.082),
      0.018, 0.035, cornice, { cap: true });
  }
  band(0.205, 1.535, 0.018, 0.032, 0.408, slate, 0.386);
  inletGrates(mass, f);
  band(0.12, 1.62, 0.018, 0.021, 0.107, FRONTAGE.roofs[1], 0.028);
  // The dark throat is behind the projecting lip. Carry the ribs
  // back to the granite and splay their feet out over the pan.
  band(0.12, 1.62, 0.018, 0.092, 0.009, FRONTAGE.tires, -0.03);
  const hood = d => rect(0.065 + d, 1.675 - d, 0.064 - d, -0.284 + d);
  mass.loft(hood(0), hood(0.009), 0.092, 0.122, slate, { soffit: true, cap: true });
  for (const x of [0.16, 0.87, 1.58]) {
    mass.loft(rect(x - 0.048, x + 0.048, 0.081, -0.01), rect(x - 0.033, x + 0.033, 0.053, -0.01),
      0.018, 0.092, slate);
  }
  // Two chamfered access lids sit over the grates. Each pair of
  // recessed lifting slots straddles the raised anti-slip ribs.
  for (const x of [0.495, 1.245]) {
    const lid = (w, cut) => [
      [-w + cut, 0.016], [w - cut, 0.016], [w, 0.016 - cut], [w, -0.253 + cut],
      [w - cut, -0.253], [cut - w, -0.253], [-w, -0.253 + cut], [-w, 0.016 - cut],
    ].map(([u, v]) => point(x + u, v));
    mass.loft(lid(0.367, 0.032), lid(0.36, 0.025), 0.122, 0.132, FRONTAGE.roofs[1], { cap: true });
    band(x - 0.34, x + 0.34, 0.101, 0.112, 0.068, FRONTAGE.silver, 0.054);
    for (const u of [x - 0.25, x + 0.25]) {
      mass.block(rect(u - 0.045, u + 0.045, -0.095, -0.143), {
        base: 0.132, top: 0.133, tone: FRONTAGE.tires, roof: FRONTAGE.tires, edges: false,
      });
      for (const d of [-0.145, -0.104]) {
        band(u - 0.05, u + 0.05, 0.132, 0.136, d + 0.011, slate, d);
      }
    }
    for (let j = -3; j <= 3; j++) {
      const u = x + 0.051 * j;
      mass.loft(rect(u - 0.011, u + 0.011, -0.032, -0.205),
        rect(u - 0.006, u + 0.006, -0.038, -0.199), 0.132, 0.136, slate, { cap: true });
    }
  }
}

// The triangular green ends in a tight curve opposite the glazed
// bay. Share the radial cuts between curb, gutter and brick header.
// Narrow the gutter to leave the yellow edge line on the asphalt.
export function charlottePoint(mass, rim, kerbs, borders) {
  const cuts = [];
  banks(mass, cuts, rim, 0, [1], false);
  const { stations } = cuts[0];
  const width = 0.29;
  kerbs.ribbon(stations.map(at => at(width / 2)), 0.64, false);
  sidewalkCurb(mass, stations, width, false, false);
  borders.push({ stations, width });
  const pans = stations.map(at => {
    const span = at(0)[0] < -255 ? 0.34 : 0.19;
    return d => at(d * span / 0.465);
  });
  for (let i = 1; i < pans.length; i++) gutter(mass, pans[i], pans[i - 1]);
}

// End the granite and dished pan at the two sides of the iron
// casting. Keep the original walk and brick header continuous.
function inletRun(mass, run, a, b, fromEnd) {
  const { point, length } = edgeFrame(a(0), b(0));
  const cut = fromEnd == null ? (length - 1.74) / 2 : length - fromEnd;
  const frame = face(mass, point(cut), point(cut + 1.74));
  run(a, d => frame.point(0, -d));
  run(d => frame.point(frame.length, -d), b);
  pairedInlet(mass, frame);
}

// Face the lane on both sides of Charlotte. Saw the granite and
// the dished concrete at the same stations and taper only the pan
// where the shoulder stripe closes in. The brick header stays whole.
function curbCourse(mass, width, lowerStart, lowerEnd) {
  const pan = at => {
    const span = Math.min(0.465, width(...at(0)));
    return d => at(d * span / 0.465);
  };
  return (a, b) => {
    sidewalkCurb(mass, [a, b], 0.3, a === lowerStart, b === lowerEnd);
    gutter(mass, pan(a), pan(b), true);
  };
}

// The shop walk rounds the Charlotte fork. Carry the joints into
// the gutter, tapering the pan clear of the painted shoulder. Seat
// double inlets on the two full-width pours either side of the bend.
export function charlotteShopCurb(mass, stations, shoulder) {
  const pan = at => shoulder.includes(at) ? d => at(d * 0.21 / 0.465) : at;
  const run = (a, b, first = false) => {
    charlotteCurb(mass, [a, b], first, 0.29);
    gutter(mass, pan(a), pan(b), true);
  };
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1], b = stations[i];
    const inlet = [-287.3, -268].some(x => a(0)[0] <= x && x < b(0)[0]);
    if (inlet) inletRun(mass, run, a, b);
    else run(a, b, i === 1);
  }
}

// Lay the flush granite at the road edge, up to the brick header.
// The end courses splay out towards the tangent of each curb return.
// The walk bends towards the road just beyond the last garage lane.
function driveSill(mass, curbLine, bend, left, right, bays, west, east) {
  const back = x => 121.04 + (x + 14.7) * 0.16 / 24.8 - Math.max(0, x - bend) * 0.185;
  const station = x => d => [x, curbLine(x) + d];
  const stone = (l, r, tone, rearL = l, rearR = r) => {
    // Carry each radial joint through the dished pan. Roll the lip
    // back towards the paving, leaving the brick header exposed.
    gutter(mass, station(l), station(r), true);
    const slab = (inset, roll) => {
      const front = x => [x, curbLine(x) + roll];
      const rear = x => [x, Math.max(curbLine(x) + 0.19, back(x) - 0.012) - inset];
      return [front(l + inset), front(r - inset), rear(rearR - inset), rear(rearL + inset)];
    };
    const lip = slab(0.006, 0.009), crown = slab(0.012, 0.046);
    mass.loft(slab(0, 0), lip, 0, 0.021, FRONTAGE.roofs[1]);
    mass.loft(lip, crown, 0.021, 0.036, precast);
    mass.loft(crown, slab(0.016, 0.083), 0.036, 0.04, tone, { cap: true });
  };
  const n = bays * 3, pitch = (right - left) / n;
  for (let i = 0; i < n; i++) {
    const x = left + i * pitch;
    stone(x, x + pitch, i % 3 === 1 ? FRONTAGE.roofs[2] : cornice);
  }
  for (const [x, side, span] of [[left, -1, west], [right, 1, east]]) {
    const count = Math.ceil(span / 0.92);
    const cut = i => x + side * span * i / count;
    const rear = i => cut(i) - side * 0.21 * Math.sin(Math.PI * i / count);
    for (let i = 0; i < count; i++) {
      const a = side < 0 ? i + 1 : i, b = side < 0 ? i : i + 1;
      if (cut(a) < bend && bend < cut(b)) {
        stone(cut(a), bend, precast, rear(a), bend);
        stone(bend, cut(b), precast, bend, rear(b));
      } else stone(cut(a), cut(b), precast, rear(a), rear(b));
    }
  }
}

// A single bullnose sits on the two short sill stones opposite
// the shared jamb. Keep its heel entirely ahead of the through walk.
function apronNose(mass, curbLine, centre, width) {
  const ring = inset => {
    const r = width / 2 - 0.018 - inset;
    const at = (x, d) => [centre + x, curbLine(centre + x) + d];
    const arc = Array.from({ length: 13 }, (_, i) => {
      const a = Math.PI * i / 12;
      return at(-r * Math.cos(a), 0.32 - (0.284 - inset) * Math.sin(a));
    });
    return [...arc, at(r, 0.39 - inset), at(-r, 0.39 - inset)];
  };
  const shoulder = ring(0.026);
  mass.loft(ring(0), shoulder, 0.026, 0.084, cornice);
  mass.loft(shoulder, ring(0.05), 0.084, 0.108, lintel, { cap: true });
}

// Charlotte ends of the two service courts. Keep the entire sidewalk
// at grade across each apron and raise the kerbs only beyond the walk.
function serviceCourts({ brick, walks, grass, landings }, kerbs, asphalt, mass, shadows) {
  // Follow the carriageway to the loading bays, then turn with the
  // mapped walk. Keep a full granite course outside the brick header.
  const bend = [10.1, 122.4];
  const walk = edgeFrame(bend, plan.paths.find(p => p.id === 407973516).pts[0]);
  const [tip, walkEdge] = walk.point(walk.length, 1.2);
  const lane = x => 120.59 + (x + 11.89) * (x < -11.89 ? 0.5 / 59.42 : 0.16 / 17.38);
  const slope = (walkEdge - 0.32 - lane(bend[0])) / (tip - bend[0]);
  const curbLine = x => x <= bend[0] ? lane(x) : lane(bend[0]) + (x - bend[0]) * slope;
  // Follow the raised kerb to the first apron. The lowered stones
  // take over the joint spacing across the two drives.
  arcadeGutter(mass, curbLine);
  const drives = [[-11.96, -1.52, 2, 2.74, 0.48], [-0.56, 9.89, 3, 0.48, 2.74]];
  for (const [left, right, bays, west, east] of drives) {
    driveSill(mass, curbLine, bend[0], left, right, bays, west, east);
    // Turn the flares into the through walk. Carry the
    // narrowed cheeks straight across to the shared centre pier.
    const arc = (x, side, radius) => {
      const lip = x + side * radius;
      const width = radius < 1 ? 0.22 : 0.34;
      const reach = radius < 1 ? 0.82 : 1.68;
      const steps = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * i / 16;
        return d => {
          const u = lip - side * (radius - d) * Math.sin(a);
          return [u, curbLine(u) + reach - (reach - d) * Math.cos(a)];
        };
      });
      steps.push(d => [x + side * d, 123.52], d => [x + side * d, 125]);
      kerbs.ribbon(steps.map(at => at(width / 2)), width + 0.09, false);
      return steps.map(at => at(0));
    };
    const a = arc(left, -1, west), b = arc(right, 1, east);
    // Extend into the road surface, closing the wedges where the
    // carriageway changes heading at the two median openings.
    asphalt.shape([...a.slice().reverse(), [a[0][0], 120], [b[0][0], 120], ...b]);

    // The through walk passes over both drives. Join its back edge
    // to the garage with one flush sill for each opening.
    const width = (right - left) / bays;
    for (let j = 0; j < bays; j++) {
      const x = left + (j + 0.5) * width;
      const back = u => 123.44 + (u + 14.7) * 0.16 / 24.8;
      const length = 124.96 - back(x);
      landings.push({ width, length, at(t, d) {
        const start = back(x + d);
        return [x + d, start + (124.96 - start) * t / length];
      } });
    }
  }
  // Continue the stone across the narrow point of the island. The
  // mapped through walk crosses both drives above the flush returns.
  const centre = (drives[0][1] + drives[1][0]) / 2;
  apronNose(mass, curbLine, centre, drives[1][0] - drives[0][1]);
  kerbs.ribbon([[centre, curbLine(centre)], [centre, 125]], 0.93, false);
  // Span the strip between the back of the through walk and the
  // recessed doors. One continuous landing spans the central portal.
  const back = x => 123.38 - 0.003 * (x + 21.37);
  for (const [[l, z], [r, v], files, foot] of charlotteEntries(building(833942976).ring)) {
    const width = r - l, length = z - back(l);
    // The two feet of each portal shade the brick beside the apron.
    // Keep the centre of the granite landing clear between them.
    const opening = face(mass, [l, z], [r, v]);
    for (const u of [-foot / 2, opening.length + foot / 2]) {
      const pad = d => opening.rect(u - foot / 2 - d, u + foot / 2 + d, 0.18 + d, -0.36 - d);
      shadows.patch(0, STREET, 0, 0, [[pad(0), 0.54], [pad(0.15), 0.26], [pad(0.58), 0]], 0.029);
    }
    // Put the two brick borders outside the clear opening. The flags
    // then follow the mullions all the way out to the through walk.
    landings.push({ width: width + 2 * 0.24, length, files, at(t, d) {
      const f = d / width + 0.5, x = l + width * f;
      const start = back(x);
      return [x, start + (z + (v - z) * f - start) * t / length];
    } });
  }

  // A service lane runs from West Charlotte between the podium and
  // the backs of the shops. Join the existing east-west service aisle.
  const x = -217.6, half = 3.52, radius = 5.36, start = 109.68;
  const turn = (sign, extra) => Array.from({ length: 13 }, (_, j) => {
    const t = j * Math.PI / 24;
    return [x + sign * (half + radius - (radius - extra) * Math.sin(t)),
      start + radius - (radius - extra) * Math.cos(t)];
  });
  for (const [layer, extra] of [[kerbs, 0.36], [asphalt, 0]]) {
    const left = x - half - extra, right = x + half + extra;
    layer.shape([...turn(-1, extra), [left, 153.54 + extra], [-209.9, 153.54 + extra],
      [-209.9, 147.48 - extra], [right + 1.2, 146.9 - extra], [right, 145.61],
      ...turn(1, extra).reverse()]);
    // Complete the sweep from the loading aisle into the return
    // behind the shops. Keep the route across the forecourt flush.
    layer.shape([[left, 152], [left, 157.8], [left + 0.78, 159.63],
      [right - 0.78, 159.63], [right, 157.8], [right, 152]]);
  }
  brick.shape([[-226.4, 110], [-200.1, 110], [-200.1, 132.1], [-209.2, 132.1],
    [-209.2, 146.8], [-209.2, 162.92], [-226.4, 162.92]]);
  walks.ribbon([[-224.01, 111.26], [-223.95, 157.36]], 2.55, false);
  walks.ribbon([[-202.1, 111.54], [-202.1, 129.93], [-210.69, 129.92], [-210.69, 146.1]], 2.43);
  grass.shape([[-212.7, 115.4], [-204.48, 115.4], [-204.48, 127.95], [-212.7, 127.95]]);
  walks.ribbon([[-223.95, 157.36], [-223.95, 161.32], [-211.36, 161.32]], 2.55);
  // Splay the four aprons between the skewed jambs and the straight
  // lane. Stop the raised curb just outside the end piers.
  const { ring } = building(408624623);
  const wall = edgeFrame(ring[6], ring[7]);
  const grid = laneGrid(wall.length);
  const lip = x - half, sill = lip - 0.34;
  const from = wall.point(grid.start)[1] - 0.55, to = wall.point(grid.end)[1] + 0.55;
  const files = 3;
  function landing(centre, edge, width) {
    const length = edge - wall.point(centre)[0];
    landings.push({ length, width, files, at(t, d) {
      const [a, z] = wall.point(centre + d);
      return [edge + (a - edge) * t / length, z];
    } });
  }
  for (let i = 0; i < grid.doors; i++) landing(grid.start + (i + 0.5) * grid.pitch, sill, grid.pitch);
  // Connect the recessed entrance to the through walk across the brick verge.
  landing(1.5 * grid.pitch, -225.26, grid.pitch - 0.54);

  // Follow the same radial cuts around the two returns, then carry
  // the dished gutter across the lowered granite at the garage.
  for (const sign of [-1, 1]) {
    const street = turn(sign, 0), back = turn(sign, 0.34);
    flushReturn(mass, street.slice(0, 11), back.slice(0, 11));
    const straight = z => d => [x + sign * (half + d), z];
    const arc = street.map(([a, b], i) => d => [
      a + (back[i][0] - a) * d / 0.34, b + (back[i][1] - b) * d / 0.34,
    ]);
    const first = [...arc.slice(10), straight(sign < 0 ? from : 145.36)];
    sidewalkCurb(mass, first, 0.34);
    // Start the trough beyond the through walk across the lane mouth.
    const runs = [...arc.slice(9), first.at(-1)];
    if (sign < 0) {
      const tail = [straight(to), straight(157.54)];
      sidewalkCurb(mass, tail, 0.34);
      const cuts = [from, ...Array.from({ length: grid.doors * files + 1 }, (_, i) =>
        wall.point(grid.start + i * grid.pitch / files)[1]), to];
      flushReturn(mass, cuts.map(z => [lip, z]), cuts.map(z => [sill, z]));
      runs.push(...cuts.slice(1, -1).map(straight), ...tail);
    }
    if (sign > 0) runs.reverse();
    for (let i = 1; i < runs.length; i++) gutter(mass, runs[i - 1], runs[i], true);
  }
  // Opposite the lane, keep the lawn edge on the original centreline.
  // Mitre the granite and the dished pan together as the green narrows.
  // Lower both ends and taper the gutter clear of the lane stripe.
  const verge = [[-242.3, 103.4], [-237.8, 104.43], [-205.75, 104.54], [-196.2, 104.72],
    [-186.89, 105.06], [-181.65, 105.28], [-180, 105.39]];
  kerbs.ribbon(verge, 0.68, false);
  const cuts = [];
  banks(mass, cuts, verge, 0, [1], false);
  const edge = cuts[0].stations.map(at => d => at(d - 0.16));
  sidewalkCurb(mass, edge, 0.32);
  const pan = edge.map((at, i) => {
    const width = i === 0 || i === edge.length - 1 ? 0.14 : 0.19;
    return d => at(d * width / 0.465);
  });
  for (let i = 1; i < pan.length; i++) gutter(mass, pan[i], pan[i - 1], true);
  return { walk, curbLine, tip };
}

// Set the south curb out from the eastbound lane. Ease away from
// the last garage flare to leave room for a continuous gutter, then
// run back down to the flush crossing at Bank.
function pavilionWalk({ walks, brick, landings, borders }, roads, kerbs, asphalt, mass, { walk, curbLine, tip }) {
  const road = roads.find(r => r.id === 20613336);
  const i = road.pts.findIndex(([x]) => x > 16);
  const [a, b] = road.pts[i], [c, e] = road.pts[i + 1];
  const lane = x => b + (e - b) * (x - a) / (c - a) + road.width / 2;
  // Ease the kerb around the roadward corner of the mapped flags.
  // Both bends share a horizontal tangent just before the end cut.
  // Match the garage sill on the west and the full gutter on the east.
  const sillEnd = 12.63, flagStart = 16.05, turn = tip - 0.22;
  const ease = (l, r, z, v, slopeIn, slopeOut) => Array.from({ length: 5 }, (_, i) => {
    const t = i / 5, s = 1 - t;
    return [l + t * (r - l), z + (v - z) * t * t * (3 - 2 * t)
      + (r - l) * s * t * (s * slopeIn - t * slopeOut)];
  });
  const low = curbLine(tip) - 0.094, high = 120.81;
  const arc = [
    ...ease(sillEnd, turn, curbLine(sillEnd), low, curbLine(sillEnd) - curbLine(sillEnd - 1), 0),
    ...ease(turn, flagStart, low, high, 0, (lane(a) + 0.36 - high) / (a - flagStart)),
  ];
  const edge = [...arc, [flagStart, high], ...[a, 41, 65.9].map(x => [x, lane(x) + 0.36]),
    [68.4, 120.86], [71, 120.63], [72.37, 120.54]];
  const stations = edge.map(([x, z]) => d => [x, z + d]);
  kerbs.ribbon(edge, 0.6, false);
  // The skew flags already carry their own brick header. Start the
  // separate soldier course only once there is room behind the kerb.
  borders.push({ stations: stations.slice(arc.length), width: 0.3 });
  const taper = x => Math.max(0.04, (72.37 - x) * 0.1);
  const lay = curbCourse(mass, taper, stations[0], stations.at(-1));
  for (let j = 1; j < stations.length; j++) {
    const start = stations[j - 1], end = stations[j];
    if (j === arc.length + 2 || j === arc.length + 3) inletRun(mass, lay, start, end, 3);
    else lay(start, end);
  }
  asphalt.shape([[sillEnd, 119.3], [72.37, 119.3], ...edge.slice().reverse()]);

  // Run both files of flags to the back of the granite. Use the
  // same interpolation for the flared paths into the two open bays.
  const verge = x => {
    const j = edge.findIndex(([u]) => u >= x);
    const [l, z] = edge[j - 1], [r, v] = edge[j];
    return z + (v - z) * (x - l) / (r - l) + 0.52;
  };
  const width = 2.58;
  // Cut both files from the skew end of the garage walk to the
  // first full flag. Its two ends are at different street stations.
  const [mx, mz] = walk.point(walk.length), [sx, sz] = walk.point(0);
  const gap = flagStart - mx;
  const walkEdge = (x, d) => {
    const [u, v] = walk.point(walk.length, d);
    return v + (x - u) * (mz - sz) / (mx - sx);
  };
  // Close the crescent behind the kerb with flush granite cuts. Split
  // at the walk corner so no stone cuts across the brick header.
  const rear = stations.slice(0, arc.length + 1).map(at => at(0.3));
  const next = rear.findIndex(([x]) => x > tip);
  const [l, z] = rear[next - 1], [r, v] = rear[next];
  rear.splice(next, 0, [tip, z + (v - z) * (tip - l) / (r - l)]);
  const front = walkEdge(tip, 1.2);
  flushReturn(mass, rear, rear.map(([x]) => [x, x <= tip ? walkEdge(x, 1.2)
    : front + (verge(flagStart) - front) * (x - tip) / (flagStart - tip)]));
  landings.push({ length: gap, width, at(t, d) {
    const [x, z] = walk.point(walk.length, d * 2.4 / width);
    const f = t / gap;
    return [x + (flagStart - x) * f, z + (verge(flagStart) + width / 2 - d - z) * f];
  } });
  landings.push({ length: 68.4 - flagStart, width, at(t, d) {
    const x = flagStart + t;
    return [x, verge(x) + width / 2 - d];
  } });
  const lip = edge.slice(arc.length, -2);
  walks.shape([...lip.map(([x, z]) => [x, z + 0.3]),
    [71, 120.93], [72.37, 120.54], [72.62, 120.54], [72.44, 124.52],
    ...lip.reverse().map(([x]) => [x, verge(x) + width])]);
  // Brick aprons wrap the gable posts. Each flush path widens
  // at the pavilion and runs back to the public walk, with the
  // stone sill at the sheltered end. Keep the centre aisle open.
  brick.shape([[12.2, 137.4], [18.4, 132.4], [66.4, 132.4], [70.8, 128],
    [74.7, 128], [74.7, 160], [70.8, 160], [66.4, 155.6],
    [18.4, 155.6], [12.2, 150.6]]);
  // Turn the public walk along the tower to the pavilion entrance.
  // The short sill runs into the door recess. Keep both cross joints
  // flush and let the long apron start at the far edge of the flags.
  const [ne, se] = building(833942976).ring;
  brick.shape([[9.8, 124.96], ...stations.slice(0, arc.length + 1).map(at => at(0.3)),
    [flagStart, verge(flagStart) + width], [14.12, 125.35], [14.12, 159.8], [16.05, 163.1], [9.56, 163.1]]);
  const widthAtDoor = 5.36;
  const runStart = 123.6, runEnd = 161.72;
  landings.push({ width: 2.4, length: runEnd - runStart, at(t, d) {
    const x = 12.2 + d;
    const flare = Math.max(0, 1 - t / 1.8);
    return [x, runStart + t + (walkEdge(x, -1.2) - runStart) * flare];
  } });
  const jamb = z => ne[0] + (se[0] - ne[0]) * (z - ne[1]) / (se[1] - ne[1]);
  landings.push({ width: widthAtDoor, length: 11 - jamb(144), at(t, d) {
    const start = jamb(144 - d);
    return [start + t * (11 - start) / (11 - jamb(144)), 144 - d];
  } });
  for (const [x, sign, end] of [[62, 1, 73.27], [20, -1, 13.4]]) {
    const length = Math.abs(end - x);
    const apron = (t, d) => {
      const f = Math.max(0, 1 - (length - t) / 4.2);
      return [end - sign * t, 144 + sign * d * (1 + 0.81 * f * f * (3 - 2 * f))];
    };
    landings.push({ length, width: widthAtDoor, at: apron });
  }
  for (const centre of [30.5, 44.5]) {
    const length = 132.4 - verge(centre) - width;
    landings.push({ length, width: 2.84, at(t, d) {
      const f = t / length;
      const x = centre + d * (1 + 0.56 * (1 - f) ** 6 + 0.84 * f ** 5);
      return [x, (verge(x) + width) * (1 - f) + 132.4 * f];
    } });
  }
}

// At the end of the festival frontage the service lane comes in on
// a skew. Fit the apron to its two tangents, not a square cut through
// Bank. The middle of each return is flush under the through walk.
function festivalDrive(roads, { brick, walks, downtown, borders, landings }, mass, kerbs, asphalt) {
  const drive = roads.find(r => r.id === 407837887);
  const [, lot, crossing, centre] = drive.pts;
  const lane = edgeFrame(crossing, lot);
  const half = drive.width / 2;
  const bank = roads.find(r => r.id === 20587031);
  const edges = [];
  for (const side of [-1, 1]) {
    const road = edgeFrame(centre, bank.pts[side < 0 ? 1 : 3]);
    const street = t => road.point(t, side * bank.width / 2);
    const verge = t => lane.point(t, -side * half);
    const start = street(side < 0 ? 6.24 : 7.76);
    const finish = verge(3.11);
    const control = street(side * (verge(-2.2)[1] - centre[1]));
    const arc = Array.from({ length: 13 }, (_, i) => {
      const t = i / 12, s = 1 - t;
      return start.map((p, j) => s * s * p + 2 * s * t * control[j] + t * t * finish[j]);
    });
    const edge = [...arc, verge(lane.length - 0.94)];
    // Mitre the whole return once. Stop each shoulder at the actual
    // edge of the skewed crossing, including the full width of the pan.
    const cuts = [];
    banks(mass, cuts, edge, 0, [-side], false);
    const [{ stations }] = cuts;
    const axis = side < 0 ? 89.71 : 90.09;
    for (const dir of [-1, 1]) {
      const x = axis + dir * 1.2;
      const run = dir < 0 ? stations : stations.slice().reverse();
      const stop = d => {
        const joint = run.findIndex(at => dir * (at(d)[0] - x) <= 0);
        const [a, u] = run[joint - 1](d), [b, v] = run[joint](d);
        return [x, u + (x - a) * (v - u) / (b - a)];
      };
      // Keep the brick header and the gutter clear of the flags.
      // Leave a lowered stone between each tapered kerb and the walk.
      const end = run.findIndex(at => [-0.465, 0.53].some(d => dir * (at(d)[0] - x) < 0.09));
      const curb = run.slice(0, end);
      kerbs.ribbon([...curb, stop].map(at => at(0)), 0.63, false);
      sidewalkCurb(mass, curb, 0.31);
      borders.push({ stations: curb, width: 0.31 });
      const lip = [curb.at(-1), stop];
      flushReturn(mass, lip.map(at => at(0)), lip.map(at => at(0.31)));
      const pans = [...curb, stop];
      if (dir === side) pans.reverse();
      for (let i = 1; i < pans.length; i++) gutter(mass, pans[i - 1], pans[i], true);
    }
    edges.push(edge);
  }
  asphalt.shape([...edges[0], ...edges[1].slice().reverse()]);

  // Close the wedges between the asphalt, the Academy garden and the
  // side wall. Carry the lane's heading through the paving joints.
  const [north, south] = edges;
  brick.shape([[87.6, 163.64], [110, 162.9], [116, 162.9], [116, 167.87],
    [105, 167.87], ...north.slice().reverse()]);
  brick.shape([...south, [104.3, 178.4], [104.3, 185.3], [88, 185.3]]);
  // Cut the flags on the two curves rather than rotating the path
  // perpendicular to the drive. Each course starts where the last ends.
  const meet = (edge, x) => {
    const i = edge.findIndex(p => p[0] >= x);
    const [u, a] = edge[i - 1], [v, b] = edge[i];
    return [x, a + (b - a) * (x - u) / (v - u)];
  };
  const cuts = [d => [89.72 + d, 163.8], d => meet(north, 89.71 + d),
    d => meet(south, 90.09 + d), d => [90.65 + d, 184.34]];
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], length = b(0)[1] - a(0)[1];
    landings.push({ length, width: 2.4, at(t, d) {
      const [x, z] = a(d), [u, v] = b(d);
      return [x + (u - x) * t / length, z + (v - z) * t / length];
    } });
  }

  // The two cross paths join the long walk down the glazed stair.
  // End each run at the edge of the next set of flags.
  // Fan the garden flags into Charlotte at the glass stair. Cut the
  // wide end to the two pitches of the through walk and narrow back
  // to the mapped path before the lawn starts.
  const garden = [[115.1, 124.85], [115.26, 131.93], [115.6, 147.38], [115.99, 164.54]];
  const [join] = garden;
  const apron = (t, d) => {
    const f = t / 2.52;
    const x = 115.04 + d * 1.51;
    const z = 122.33 + (x - 114.92) * (x < 114.92 ? -0.52 / 22.32 : 0.34 / 26.08);
    return [x + (join[0] + d - x) * f, z + (join[1] - z) * f];
  };
  landings.push({ at: apron, length: 2.52, width: 2.4, files: 2 });
  walks.shape([apron(0, -1.2), apron(0, 1.2), apron(2.52, 1.2), apron(2.52, -1.2)]);
  panels(downtown, garden, 2.4);
  panels(downtown, [[116.8, 147.38], [141.34, 147.33]], 2.4);
  panels(downtown, [[117.19, 164.55], [142, 164.66]], 2.4);
  const link = [[90.91, 166.05], [99.7, 166.21], [110.26, 165.6], [114.79, 164.54]];
  walks.ribbon(link, 2.18, false);
  panels(downtown, link, 2.18);
}

// From the Hall crossing to the drive, use the westbound carriageway
// to set out the gutter. Recess the curb opposite the median opening
// and return to the drive on a long tangent past the last inlet.
function hallGutter({ borders, landings }, roads, kerbs, asphalt, mass) {
  const [drive] = roads.find(r => r.id === 1246283647).pts;
  const [turn] = roads.find(r => r.id === 1078754147).pts;
  const lane = x => turn[1] + (x - turn[0]) * (drive[1] - turn[1]) / (drive[0] - turn[0]) - 3.75;
  const [axis] = turn, left = axis - 2, right = axis + 2;
  const ease = t => t * t * (3 - 2 * t);
  const cut = x => lane(x) - 0.53;
  const bend = Array.from({ length: 4 }, (_, i) => {
    const x = 78.15 + (left - 78.15) * i / 3;
    return [x, 104.54 + (cut(x) - 104.54) * ease(i / 3)];
  });
  const run = [[right, cut(right)], [90.4, cut(90.4)], [107.6, lane(107.6) - 0.32],
    [118.38, lane(118.38) - 0.32], [133, lane(133)], [139.99, 104.58]];
  const edge = [...bend, ...run];
  const stations = points => points.map(([x, z]) => d => [x, z - d]);
  const west = stations(bend), east = stations(run);
  // Both banks run east to west when viewed from the street.
  const lay = curbCourse(mass, (x, z) => lane(x) + 0.17 - z, west.at(-1), east[0]);
  for (const bank of [west, east]) {
    borders.push({ stations: bank, width: 0.3 });
    for (let i = 1; i < bank.length; i++) {
      if (bank === east && (i === 1 || i === 3)) inletRun(mass, lay, bank[i], bank[i - 1]);
      else lay(bank[i], bank[i - 1]);
    }
  }
  kerbs.ribbon(edge, 0.61, false);
  asphalt.shape([...edge, [139.99, 105.32], [78.15, 105.24]]);

  // A flush stone apron joins the dropped stones to the mapped
  // through walk. Flare only the back, keeping the gutter straight.
  const back = x => 102.49 + (x - 74.54) * 0.01;
  const length = cut(axis) - back(axis);
  const files = 4;
  const sill = stations(Array.from({ length: files + 1 }, (_, i) => {
    const x = right - (right - left) * i / files;
    return [x, cut(x)];
  }));
  for (let i = 1; i <= files; i++) gutter(mass, sill[i - 1], sill[i]);
  landings.push({ length, width: right - left, files, at(t, d) {
    const f = t / length;
    const x = axis + d * (1 + 0.23 * Math.max(0, 1 - t / (length - 0.3)));
    return [x, back(x) * (1 - f) + cut(x) * f];
  } });
}

// The path across the triangular green stays straight. Set the seat
// behind its brick border, with an open flag beside it and a low
// granite edging on the three grass sides.
function greenSeat(mass, shadows, centre, z) {
  const { band, rect, point } = face(mass, [centre, z], [centre + 1, z]);
  const pitch = 1.12;
  for (let j = 0; j < 3; j++) {
    const l = (j - 1) * pitch;
    for (let k = 0; k < 2; k++) {
      const flag = d => rect(l + d, l + pitch - d, -k - d, -k - 1 + d);
      mass.loft(flag(0), flag(0.008), 0, 0.019, cornice, { cap: true });
    }
    band(l + 0.006, l + pitch - 0.006, 0, 0.087, -2, precast, -2.16);
  }
  for (const l of [-pitch - 0.16, 2 * pitch]) {
    const edge = u => rect(l + u, l + 0.16 - u, -0.012 - 3 * u, -2.16 + u);
    mass.loft(edge(0), edge(0.01), 0, 0.087, precast, { cap: true });
  }
  // Bent metal ends follow the rake of the backrest. Feet, rails
  // and slats share the same seat line above the paving.
  const { tires, bronze } = FRONTAGE;
  for (const x of [-0.82, 0.82]) {
    for (const d of [-1.22, -1.65]) {
      band(x - 0.078, x + 0.078, 0.019, 0.055, d + 0.08, tires, d - 0.08);
      band(x - 0.042, x + 0.042, 0.055, 0.41, d + 0.039, tires, d - 0.039);
    }
    band(x - 0.045, x + 0.045, 0.39, 0.447, -1.15, tires, -1.71);
    const back = d => rect(x - 0.04, x + 0.04, d, d - 0.068);
    mass.loft(back(-1.65), back(-1.77), 0.43, 0.985, tires, { cap: true });
    band(x - 0.029, x + 0.029, 0.484, 0.678, -1.23, tires, -1.29);
    band(x - 0.04, x + 0.04, 0.678, 0.727, -1.18, tires, -1.72);
  }
  for (let j = 0; j < 5; j++) {
    const d = -1.143 - j * 0.102;
    band(-0.995, 0.995, 0.447, 0.49, d, j % 2 ? bronze : FRONTAGE.hotelGlass[0], d - 0.093);
  }
  for (let j = 0; j < 4; j++) {
    const y = 0.556 + j * 0.109;
    const slat = h => {
      const d = -1.65 - (h - 0.43) * 0.12 / 0.555;
      return rect(-0.995, 0.995, d + 0.045, d);
    };
    mass.loft(slat(y), slat(y + 0.094), y, y + 0.094, j % 2 ? FRONTAGE.hotelGlass[0] : bronze,
      { cap: true, soffit: true });
  }
  const [x, v] = point(0, -1.45);
  shadows.pad(x, STREET, v, 1.8, 0.49, 0, 0.62, 0.64);
}

function charlotteGreen({ trees }, mass, shadows) {
  greenSeat(mass, shadows, -210, 98.74);
  // Keep the wells clear of both the straight path and the narrowing
  // verge at the fork. The root flare laps onto the mulch inside
  // a thin steel collar.
  const wood = bark().color;
  for (const [i, x] of [-233, -218, -202].entries()) {
    const z = 101.18, size = i === 1 ? 1.04 : 0.91;
    trees.push({ id: -78560 - i, at: [x, z], size, spreading: true, clearance: 3.6 });
    const ring = (r, flare = 0) => Array.from({ length: 24 }, (_, j) => {
      const a = j * Math.PI / 12, reach = r + (j % 4 ? 0 : flare);
      return [x + reach * Math.cos(a), z + reach * Math.sin(a)];
    });
    mass.block(ring(1.08), { top: 0.024, tone: slate, roof: slate, edges: false });
    mass.loft(ring(1.035), ring(0.982), 0.024, 0.046, FRONTAGE.bronze, { cap: true });
    mass.loft(ring(0.27, 0.44), ring(0.224, 0.106), 0.04, 0.19, wood);
    mass.loft(ring(0.224, 0.106), ring(0.178 * size), 0.19, 0.51, wood);
    shadows.disc(x, STREET, z, 0.26, 0.73, 0.61, 24, 0.053);
  }
}

// Brick borders around the mapped concrete walks, below the crossings.
// Keep the three broad stairs and the drive at the east end in stone.
export function charlottePaving(avenues, roads, kerbs, asphalt, mass, shadows, shrubs) {
  const { brick, walks, grass } = avenues;
  stationGround(avenues, kerbs, asphalt, mass, shadows);
  const garage = serviceCourts(avenues, kerbs, asphalt, mass, shadows);
  const corner = bankJunction(roads, avenues, kerbs, asphalt, mass, shrubs, shadows);
  academyGround(avenues, kerbs, asphalt, mass, corner);
  festivalDrive(roads, avenues, mass, kerbs, asphalt);
  // The stair aprons are cut to the actual flight widths in Podium.
  // Brick fills the spaces between them, including the verge beside
  // the crossing. Turn the stone kerb down before the brick crossing.
  brick.shape([[-72, 95.88], [138, 94.75], [138, 104.42], [-72, 104.25]]);
  hallGutter(avenues, roads, kerbs, asphalt, mass);

  // Fan out towards the centre of the stair, west of the crossing.
  // Keep the final course square to the paint and the warning plate.
  const width = 4.28, length = 1.98, half = width / 2;
  const at = (t, d) => {
    const f = Math.min(1, t / (length - 0.3));
    const back = 74.32 + 2 * d;
    const walk = 102.49 + (back < 72.7 ? (back - 72.7) * 0.008 : Math.max(0, back - 74.54) * 0.01);
    return [back + f * (74.58 + d - back), 102.49 + t + (walk - 102.49) * (1 - f)];
  };
  avenues.landings.push({ at, width, length, files: 4 });
  avenues.brambleton.plates.push([...at(length - 0.82, 0), 0]);
  const fan = length - 0.3;
  walks.shape([at(0, -half), at(0, half), at(fan, half), at(length, half),
    at(length, -half), at(fan, -half)]);

  // Roll the two granite shoulders down along the splay. Leave the
  // full width between the outside edges of the stripes at grade.
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? 71 : 78.15;
    const z = sign < 0 ? 104.53 : 104.54;
    const [tip, lip] = at(fan, sign * half);
    const [back, walk] = at(0, sign * half);
    const toe = tip + sign * 0.14;
    const cut = walk + (x - back) * (lip - walk) / (toe - back);
    const foot = [[x, z], [x, cut], [toe, lip], [toe, z]];
    const hip = [[x, z], [x, 104.08], [x - sign * 0.38, 104.24], [x - sign * 0.38, z]];
    const cap = [[x, z - 0.026], [x, z - 0.274],
      [x - sign * 0.11, z - 0.25], [x - sign * 0.11, z - 0.026]];
    // Let the pan die away at the painted edge of the brick crossing.
    const shoulder = d => [x, z - d * (sign < 0 ? 0.26 : 0.17) / 0.465];
    const end = d => [toe, z - d * 0.09];
    if (sign > 0) for (const ring of [foot, hip, cap]) ring.reverse();
    if (sign > 0) gutter(mass, shoulder, end);
    else gutter(mass, end, shoulder);
    mass.loft(foot, hip, 0, 0.081, cornice);
    mass.loft(hip, cap, 0.081, 0.108, lintel, { cap: true });
  }
  brick.ribbon([[-66.8, 122.7], [10.6, 122.7]], 3.88, false);
  brick.ribbon([[65.7, 126], [65.7, 160]], 6.86, false);
  brick.ribbon([[90.15, 125], [89.7, 163.7]], 4.12, false);
  brick.ribbon([[112, 127], [150, 127]], 7.3, false);
  pavilionWalk(avenues, roads, kerbs, asphalt, mass, garage);
  // West of Granby the street narrows beside the long triangular green.
  grass.shape([[-226, 98.74], [-178.94, 98.74], [-179.35, 104.92], [-226, 104.13]]);
  charlotteGreen(avenues, mass, shadows);
  brick.ribbon([[-240, 98.42], [-179, 98.42]], 1.07, false);
  brick.ribbon([[-235, 111.28], [-179, 111.86]], 3.12, false);
}

// Carry the panel joints around the two unequal Bank radii. At the
// crossing the last painted bar nearly meets the west kerb. Pinch the
// pan down to a narrow lip there, without covering the stripe.
function crossingGutter(mass, arc, edge, side) {
  const run = side < 0 ? [d => edge(124.62, d), ...arc] : arc;
  const pans = run.map(at => {
    const [x] = at(0), [u, v] = at(-0.465);
    const limit = side < 0 ? 79.72 : 87.04;
    const scale = v > 124.62 || side * (u - limit) >= 0 ? 1 : (limit - x) / (u - x);
    return d => at(d * scale);
  });
  if (side < 0) pans.reverse();
  // Match the dished channels on both streets through the turn.
  for (let i = 1; i < pans.length; i++) gutter(mass, pans[i - 1], pans[i], true);

  if (side > 0) return;
  // The brick table across Charlotte meets the pavilion taper.
  // Keep the full sill flush between those two lowered ends.
  const [x, z] = arc.at(-1)(0);
  const sill = Array.from({ length: 5 }, (_, i) => d =>
    [72.37 + (x - 72.37) * i / 4, 120.57 + (z - 120.57) * i / 4 + d]);
  flushReturn(mass, sill.map(at => at(0)), sill.map(at => at(0.3)));
  for (let i = 1; i < sill.length; i++) gutter(mass, sill[i - 1], sill[i]);
}

// Fit a single course of flags under the gallery overhang. Share the
// mitres at each return, keeping the Charlotte through walk untouched.
function galleryWalk(mass, { ring }, landings, borders, shadows) {
  const width = 0.92;
  banks(mass, borders, ring.slice(4, 12), 2 * width, [1], false);
  const { stations } = borders.at(-1);
  for (let i = 1; i < stations.length; i++) {
    const start = stations[i - 1], end = stations[i];
    const { length } = edgeFrame(start(-width), end(-width));
    landings.push({ length, width, files: 1, at(t, d) {
      const [x, z] = start(d - width / 2), [a, b] = end(d - width / 2);
      return [x + (a - x) * t / length, z + (b - z) * t / length];
    } });
  }
  for (const i of [1, 3, 4, 6, 8, 10]) {
    const { point, length } = edgeFrame(ring[i], ring[i + 1]);
    const [x, z] = point(length / 2, 0.034);
    const turn = Math.atan2(ring[i][1] - ring[i + 1][1], ring[i + 1][0] - ring[i][0]);
    shadows.pad(x, STREET, z, length - 0.14, 0.16, turn, 0.34, 0.47);
  }
}

// The east end of the terrace looks down Bank between the festival
// lawn and the arts centre. Curve the gutters into the two corners,
// leaving the entire crossing flush between the tangents.
function bankJunction(roads, { brick, walks, grass, crossingBed, bars, landings, borders, brambleton }, kerbs, asphalt, mass, shrubs, shadows) {
  const bank = roads.find(r => r.id === 20587031);
  const [[x, z], [u, v]] = bank.pts.slice(1, 3);
  // The brick table from the Hall meets the west corner of Bank.
  // Keep the same level as the two through walks and flare the
  // concrete from the painted edges to the full footway width.
  const table = (t, d) => {
    const f = t / 3.98;
    return [74.76 + f * 0.08 + d * (1 + 0.08 * f), 120.54 + t];
  };
  landings.push({ length: 3.98, width: 4.28, at: table });
  brambleton.plates.push([...table(0.82, 0), 0]);
  const walkX = z => 90 - 0.28 * (z - 124.7) / 39.1;
  const corners = [];
  const rampEnd = 91.42;
  let corner;
  for (const side of [-1, 1]) {
    const edge = (t, offset) => [x + (u - x) * (t - z) / (v - z) + side * (bank.width / 2 + offset), t];
    const strip = (a, b, l, r) => {
      const loop = [edge(a, l), edge(b, l), edge(b, r), edge(a, r)];
      return side < 0 ? loop : loop.reverse();
    };
    // Ease the gutter out to the entrance and back into the original
    // tangent. The two banks share the road centre but the openings
    // line up with their respective doors. Drop the kerb at each sill.
    const mid = side < 0 ? 144 : 146.7;
    const half = side < 0 ? 2.68 : 3.74;
    const returns = [-1, 1].map(dir => {
      const joint = mid + dir * half;
      const stations = [dir < 0 ? 126 : 164, ...Array.from({ length: 7 }, (_, i) =>
        joint + dir * (6 - i) * 0.86)];
      return stations.map((t, i) => {
        const f = Math.max(0, (i - 1) / 6);
        const sweep = 0.36 * f * f * (3 - 2 * f);
        return d => edge(t, d - sweep);
      });
    });
    const line = [...returns[0], ...returns[1].slice().reverse()];
    kerbs.shape([...line.map(at => at(-0.12)), ...line.map(at => at(0.52)).reverse()]);
    // The flush granite strip covers the old straight asphalt edge.
    walks.shape([...line.map(at => at(0.02)), edge(164, 0.32), edge(126, 0.32)]);
    for (const run of returns) sidewalkCurb(mass, run, 0.32);
    brick.shape(strip(120.4, 166, 0, side < 0 ? 10.65 : 5.4));
    // Break the verge for the fan in front of the festival entrance.
    // Splay both ends away from the paving, leaving no raised edge.
    if (side < 0) {
      for (const [a, b] of [[129.3, 140.7], [147.3, 162]]) {
        grass.shape([edge(a, 0.52), edge(b, 0.52), edge(b - 0.64, 3.48), edge(a + 0.64, 3.48)]);
      }
    } else {
      festivalBeds(shrubs, shadows, grass, edge, walkX);
    }
    // Follow both sweeps and continue the lowered granite across
    // the entry fans. Reverse the east channel to face the traffic.
    const files = side < 0 ? 4 : artsEntry.bays;
    const throat = Array.from({ length: files + 1 }, (_, i) =>
      d => edge(mid - half + 2 * half * i / files, d - 0.36));
    const pans = [...returns[0], ...throat.slice(1, -1), ...returns[1].slice().reverse()];
    if (side > 0) pans.reverse();
    for (let i = 1; i < pans.length; i++) gutter(mass, pans[i - 1], pans[i], true);
    flushReturn(mass, throat.map(p => p(0)), throat.map(p => p(0.32)));
    // Keep the west return beside the Hall crossing and ease the east
    // past the overhang, clear of the first slabs along Charlotte.
    const r = side < 0 ? 2.55 : 5.45, start = side < 0 ? 120.54 : 120.28;
    const arc = Array.from({ length: 13 }, (_, i) => {
      const angle = i * Math.PI / 24;
      return d => edge(start + r - (r - d) * Math.sin(angle), r - (r - d) * Math.cos(angle));
    });
    for (const [layer, inset] of [[kerbs, 0.45], [asphalt, 0]]) {
      layer.shape([edge(start - 0.28, -0.3), ...arc.map(at => at(inset))]);
    }
    const bankEdge = z => {
      const dz = Math.max(0, start + r - z);
      return edge(z, r - Math.sqrt(Math.max(0, r * r - dz * dz)))[0];
    };
    const outline = [edge(126, 0), ...arc.map(at => at(0))];
    corners.push(outline);
    // Mirror the slab axes so the granite sill faces the road on
    // both banks. The west slabs share the table's flared joint.
    const joinAt = z => side < 0 ? table(z - start, 2.14)[0] : rampEnd;
    const near = 121.34, far = 124.54;
    walks.shape([[joinAt(near), near], [bankEdge(near), near],
      [bankEdge(far), far], [joinAt(far), far]]);
    landings.push({ width: 3.2, length: 2.85, at(t, d) {
      const z = 122.94 + side * d;
      const lip = bankEdge(z) + side * 0.06;
      const join = joinAt(z);
      return [join + (lip - join) * t / 2.85, z];
    } });
    // Seat the warning plate parallel to the chord, behind both
    // ends of the radius. The longer east return has a sharper skew.
    const chord = (bankEdge(124.32) - bankEdge(121.56)) / 2.76;
    const sill = (bankEdge(124.32) + bankEdge(121.56)) / 2;
    brambleton.plates.push([sill + side * 0.96 * Math.hypot(1, chord), 122.94, Math.atan2(1, -chord)]);
    crossingGutter(mass, arc, edge, side);
    const lowered = arc.slice(0, side > 0 ? 10 : 8);
    flushReturn(mass, lowered.map(at => at(0)), lowered.map(at => at(0.3)));
    if (side > 0) {
      corner = arc.slice(9);
    } else {
      sidewalkCurb(mass, [126, 124.62].map(z => d => edge(z, d)), 0.3, false, true);
      sidewalkCurb(mass, arc.slice(7), 0.3);
    }
  }
  // Trim the sidewalk ends along both curves before painting a
  // single run across the road, independent of the centre node.
  crossingBed.shape([...corners[0], ...corners[1].reverse()]);
  bars.stripes([[79.62, 122.94], [87.14, 122.94]], 3.18, 0.58, 0.53);
  // The crossing apron ends short of the skewed Charlotte walk.
  // Taper from the full ramp to the first joint beside the glass.
  const flags = edgeFrame([92.6, 121.88], [114.92, 121.36]);
  const run = 92.6 - rampEnd;
  landings.push({ length: run, width: 3.2, at(t, d) {
    const [a, b] = flags.point(0, 0.97 * d / 1.6);
    const f = t / run;
    return [rampEnd + (a - rampEnd) * f, (122.94 - d) * (1 - f) + b * f];
  } });
  walks.shape([[89.9, 121.63], [92.3, 120.86], [113.5, 120.86], [115.9, 121.55],
    [115.9, 123.04], [89.9, 123.04]]);
  // Pick up the skew of the shopfront and the through walk on Bank.
  // The two short wings of the entrance fan sit outside the scored path.
  // Carry the joints to the toe of each sloping entrance flag.
  const centre = building(407402134);
  galleryWalk(mass, centre, landings, borders, shadows);
  const [base, finish] = centre.ring;
  const wall = edgeFrame(base, finish);
  const { left, right, bays, toe } = artsEntry;
  for (const side of [-1, 1]) {
    const length = side < 0 ? 1.26 : 0.89;
    landings.push({ length, width: right - left, files: bays, at(t, d) {
      const f = t / length;
      const station = 146.7 - side * d * (1.08 - 0.08 * f);
      const start = walkX(station) + side * 1.2;
      const [end, endZ] = side < 0
        ? [x + (u - x) * (station - z) / (v - z) + bank.width / 2 - 0.04, station]
        : wall.point((left + right) / 2 + d, toe);
      return [start + (end - start) * f, station + (endZ - station) * f];
    } });
  }
  brick.shape([[86, 120.25], [145, 120.3], [145, 132], [111, 132], [111, 123.7], [86, 124.5]]);
  grass.shape([[117, 133.1], [142, 132.8], [142, 144.8], [117, 144.8]]);
  grass.shape([[117, 150], [138.5, 150], [141.3, 152.8], [141.3, 162.5], [117, 162.5]]);
  brick.shape([[108, 128], [117.2, 128], [117.2, 165.7], [108, 165.7]]);
  return corner;
}
