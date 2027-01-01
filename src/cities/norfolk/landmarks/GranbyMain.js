// The south end of Granby, from Plume to Main. Keep the mapped walls
// at grade. The hotel survey includes the much lower meeting halls,
// the atrium and the accommodation tower in one outline.
import { BoxGeometry, Color, Float32BufferAttribute } from 'three';
import { FRONTAGE } from '../materials.js';
import { doors, fanlight, roundel } from './NorthTrim.js';
import { around, canopy, brickFace, face, lights, sash } from './StreetFront.js';
import { mainDecks } from './MainDecks.js';
import { edgeFrame } from '../frame.js';
import { roofSheets } from './parts.js';

const { slate, recess, bronze, silver, lintel, cornice, masonry, precast, roofs, sky, officeGlass } = FRONTAGE;
export const hotelDoorAxis = 10.8;

function volume(mass, ring, base, top, tone, decks) {
  mass.block(ring, { base, top, tone, roof: roofs[1], soffit: base > 0, edges: false });
  if (decks) roofSheets(decks, ring, top + 0.02, 0);
}

// Recessed blue spandrels and full-height fins on the dark glass blade.
// The projecting atrium below has a much lighter, finer frame.
function curtain(glass, f, base, top, rows, pitch, fins = false) {
  const { length: w, point, panel, band } = f;
  const bays = Math.max(1, Math.round(w / pitch)), dx = w / bays;
  const dy = (top - base) / rows;
  for (let i = 0; i < rows; i++) {
    const y = base + i * dy;
    for (let j = 0; j < bays; j++) {
      const left = j * dx;
      glass.panel(point(left + 0.04), point(left + dx - 0.04), y + 0.07, y + dy - 0.07,
        officeGlass[(j + i) % 3 ? 0 : 3], 0.08, fins ? officeGlass[2] : sky);
    }
    if (fins) {
      panel(0, w, y + 0.14, y + 0.74, slate, 0.11, officeGlass[0]);
      band(0, w, y + 0.74, y + 0.83, 0.17, slate);
      panel(0, w, y + dy - 0.48, y + dy - 0.4, slate, 0.12);
    } else panel(0, w, y + dy * 0.72, y + dy * 0.72 + 0.065, silver, 0.1);
  }
  const step = fins ? 2 : 4;
  for (let j = 0; j <= bays; j += step) {
    const x = j * dx;
    band(x - 0.076, x + 0.076, base, top, fins ? 0.38 : 0.18, fins ? slate : silver);
  }
}

// The dark crown rises toward Granby. The high end sits directly
// over the glazed prow, the low end stops short of the pale east wing.
function crown(mass, glass, decks, front, base, top) {
  const east = 14.6, west = 72.4, slope = 2.74 / (west - east);
  const height = t => top - (west - t) * slope;
  const l = east + 1.96, r = 68.35;
  const at = (a, b) => front.rect(a, b, -20.32, -30.48);
  const screen = at(l, r), low = height(l) - 0.58;
  volume(mass, screen, base, low, slate);
  mass.loft(screen, at(r - 0.01, r), low, height(r) - 0.58, slate);

  // Dark projecting uprights divide each bank of gridded metal
  // screens. Keep the bars level as the last row meets the eave.
  around(mass, screen, (f, i) => {
    const bays = i % 2 ? 3 : 14, pitch = f.length / bays;
    const eave = u => height([l + u, r, r - u, l][i]) - 0.6;
    for (let j = 0; j < bays; j++) {
      const a = j * pitch, b = a + pitch;
      const head = Math.min(eave(a), eave(b));
      f.band(a - 0.25, a + 0.25, base, eave(a), 0.78, slate);
      glass.panel(f.point(a + 0.25), f.point(b - 0.25), base + 0.18, head, officeGlass[0], 0.045, silver);
      for (let k = 1; k < 4; k++) {
        const t = a + 0.25 + (pitch - 0.5) * k / 4;
        f.panel(t - 0.04, t + 0.04, base + 0.18, head, slate, 0.08);
      }
      for (let y = base + 1; y < head - 0.12; y += 0.92)
        f.panel(a + 0.25, b - 0.25, y, y + 0.09, slate, 0.09);
    }
    f.band(f.length - 0.25, f.length + 0.25, base, eave(f.length), 0.78, slate);
    f.band(0, f.length, base, base + 0.2, 0.8, recess);
  });

  // Shear the roof section so the fascia stays plumb. The exposed
  // soffit and folded edge share the same pitch as the membrane.
  const [x, z] = front.point((west + east) / 2, -25.4);
  const [ax, az] = front.point(0), [bx, bz] = front.point(1);
  const turn = Math.atan2(az - bz, bx - ax);
  const roof = (inset, y, thickness, tone) => {
    const g = new BoxGeometry(west - east - inset * 2, thickness, 15.6 - inset * 2);
    const { position, normal, uv } = g.attributes;
    const tint = new Color(tone), colors = [];
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i);
      uv.setXY(i, u / 32, (position.getZ(i) + position.getY(i)) / 32);
      position.setY(i, position.getY(i) + slope * u);
      if (normal.getY(i) > 0) colors.push(1, 1, 1);
      else colors.push(tint.r, tint.g, tint.b);
    }
    g.computeVertexNormals();
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    decks.add(g, x, height((east + west) / 2) - y - thickness / 2, z, turn);
  };
  roof(0.24, 0.39, 0.32, slate);
  roof(0, 0.09, 0.3, recess);
  roof(0, 0, 0.09, silver);
}

// The two room wings stop short of the ends of the glass spine. Keep
// the projecting western end visible all the way down to the atrium.
function tower({ mass, formwork }, front, glass, decks, terrace, top) {
  const box = (l, r, near, far) => front.rect(l, r, -near, -far);
  const shoulder = top - 8.6, floors = 13, dy = (shoulder - terrace) / floors;
  const southEnd = 39.5, northEnd = 47, setback = 3.8;
  // Turn the blue wall in narrow lights around the Granby end. Stop
  // the long elevations where the stone wings meet the glass.
  const spine = (d = 0) => [
    front.point(1.3 - d, -19.6 + d), front.point(67.9 + d, -19.6 + d),
    front.point(69.1 + d, -20.8 + d), front.point(69.1 + d, -30 - d),
    front.point(67.9 + d, -31.2 - d), front.point(1.3 - d, -31.2 - d),
  ];
  const blade = spine();
  volume(mass, spine(0.39), terrace - 0.37, terrace + 0.32, slate);
  volume(mass, blade, terrace, shoulder, slate);
  around(mass, blade, (f, i) => {
    if (i === 0) f = face(mass, front.point(southEnd - setback, -19.6), blade[1]);
    if (i === 4) f = face(mass, blade[4], front.point(northEnd - setback, -31.2));
    curtain(glass, f, terrace + 0.32, shoulder, floors, 1.89, true);
  });

  // Only one stone bay turns the Granby corner. Recess the glass
  // return behind it all the way to the spine, including at roof level.
  for (const [end, near, far, north] of [[southEnd, 1.1, 19.6, false], [northEnd, 31.2, 49.7, true]]) {
    const rim = d => {
      const outer = near - d, inner = far + d;
      // Mirror the plan about its centreline and restore the winding.
      const p = (x, z) => front.point(x, north ? z - near - far : -z);
      const ring = [
        p(3.25 - d, outer), p(end + d, outer), p(end + d, near + 6.3 + d),
        p(end - setback + d, near + 6.3 + d), p(end - setback + d, inner), p(3.25 - d, inner),
      ];
      return north ? ring.reverse() : ring;
    };
    const wing = rim(0);
    volume(mass, wing, terrace, shoulder, recess, decks);
    around(mass, wing, (f, i) => {
      const side = north ? [4, 3, 2, 1, 0, 5][i] : i;
      if (side === 4) return;
      const { point, band, length: w } = f;
      if (side === 3) {
        curtain(glass, f, terrace, shoulder, floors, 1.55, true);
        return;
      }
      if (side === 2) {
        band(0, w, terrace, shoulder, 0.42, lintel);
        brickFace(formwork, point(0, 0.42), point(w, 0.42), shoulder, lintel, terrace, { scale: 1.54 });
        return;
      }
      const bays = side === 1 ? 1 : Math.round(w / 4.12), pitch = w / bays;
      // The slot faces the street, leaving a broad stone cheek at the reveal.
      const pier = j => side === 1 && j === (north ? 0 : 1) ? 2.54 : 0.54;
      for (let j = 0; j <= bays; j++) {
        const x = j * pitch;
        const a = x - (j === 0 ? 0.47 : pier(j)), b = x + (j === bays ? 0.47 : pier(j));
        band(a, b, terrace, shoulder, 0.47, lintel);
        brickFace(formwork, point(a, 0.47), point(b, 0.47), shoulder, lintel, terrace, { scale: 1.54 });
      }
      for (let k = 0; k < floors; k++) {
        const y = terrace + k * dy;
        const sill = y + (k < 2 ? 0.54 : 0.88);
        band(0, w, y, sill, 0.38, lintel);
        brickFace(formwork, point(0, 0.38), point(w, 0.38), sill - 0.09, lintel, y, { scale: 1.54 });
        band(0, w, sill - 0.09, sill, 0.5, cornice);
        band(0, w, y + dy - 0.22, y + dy, 0.4, lintel);
        for (let j = 0; j < bays; j++) {
          const a = j * pitch + pier(j), b = (j + 1) * pitch - pier(j + 1);
          lights(glass, f, a, b, sill, y + dy - 0.22, 2, slate, j + k);
          f.panel(a, b, sill + 0.48, sill + 0.55, slate, 0.096);
        }
      }
      // A double-height limestone frame above the terrace gives
      // way to the tighter grid of the upper floors.
      const belt = terrace + 2 * dy;
      band(-0.57, w + 0.57, belt - 0.37, belt - 0.19, 0.57, cornice);
      band(-0.76, w + 0.76, belt - 0.19, belt + 0.19, 0.76, lintel);
      for (let j = 0; j <= bays; j++) {
        const t = pitch * j;
        band(t - 0.56, t + 0.56, terrace, belt - 0.37, 0.64, lintel);
      }
    });
    // Keep the roof membrane visible down inside the folded coping.
    const parapet = (out, base, top, tone) => mass.block(rim(out), {
      holes: [rim(-0.32).reverse()], base: shoulder + base, top: shoulder + top, tone, soffit: true, edges: false,
    });
    parapet(0.56, -0.24, 0.17, cornice);
    parapet(0.82, 0.17, 1.19, lintel);
    parapet(1.06, 1.19, 1.36, silver);
    // Offset plant courts behind the perimeter coping. Leave the centre
    // glazing higher and the west ends of both roofs open to the sky.
    const screen = box(8, end - 9, near + 4.1, far - 4.1);
    volume(mass, screen, shoulder, shoulder + 2.22, slate, decks);
    around(mass, screen, f => {
      for (let k = 0; k < 3; k++) {
        const y = shoulder + 1.42 + k * 0.29;
        f.band(0, f.length, y, y + 0.12, 0.09, silver);
      }
    });
  }

  // The glass ends at a deep, stepped steel belt under the crown.
  volume(mass, spine(0.45), shoulder, shoulder + 0.36, slate);
  volume(mass, spine(0.3), shoulder + 0.36, shoulder + 0.51, recess);
  volume(mass, spine(0.54), shoulder + 0.51, shoulder + 0.88, slate, decks);
  crown(mass, glass, decks, front, shoulder + 0.88, top);
}

// Main Street's entrance wraps onto Granby. The upper floors
// project over a double-height glazed base and carry the terrace.
function atrium(mass, glass, ring, terrace) {
  const main = face(mass, ring[1], ring[3]);
  const west = face(mass, ring[3], ring[4]);
  const turn = west.point(16.5);
  const edge = [ring[1], ring[2], ring[3], turn];
  // Mitre both projecting bands at the same corner as the glass.
  const wrap = d => [main.point(0, d), main.point(main.length + d * 1.06, d), west.point(16.5, d)];
  const outer = wrap(0.75);
  const lower = 10.2;
  for (let i = 1; i < edge.length; i++) {
    const f = face(mass, edge[i - 1], edge[i]);
    curtain(glass, f, 0.14, lower, 2, 1.58);
    f.band(0, f.length, 4.8, 5.18, 0.22, slate);
  }
  const end = face(mass, turn, ring[4]);
  curtain(glass, end, 0.18, lower, 2, 1.5);
  end.band(0, end.length, lower - 0.5, lower, 0.61, slate);
  curtain(glass, end, lower, terrace, 4, 1.5, true);

  const rim = (depth, base, top, tone) =>
    volume(mass, [...wrap(depth), ...edge.slice().reverse()], base, top, tone);
  rim(1.25, lower - 0.33, lower + 0.5, slate);
  rim(0.75, lower + 0.5, terrace - 0.8, slate);
  rim(1.5, terrace - 0.8, terrace + 0.55, recess);
  rim(1.58, terrace + 0.55, terrace + 0.68, silver);
  for (let i = 1; i < outer.length; i++) {
    const { length: w, band, point, panel } = face(mass, outer[i - 1], outer[i]);
    const bays = Math.round(w / 1.55);
    const height = (terrace - lower - 1.3) / 3;
    for (let j = 0; j < 3; j++) {
      const y = lower + 0.5 + j * height;
      for (let k = 0; k < bays; k++) {
        glass.panel(point(w * k / bays + 0.04), point(w * (k + 1) / bays - 0.04),
          y, y + height - 0.23, slate, 0.075, FRONTAGE.rotundaGreen);
      }
      panel(0, w, y + 0.61, y + 0.74, slate, 0.11);
      band(0, w, y + height - 0.26, y + height, 0.24, recess);
    }
    for (let k = 0; k <= bays; k += 2) {
      const x = w * k / bays;
      band(x - 0.06, x + 0.06, lower + 0.5, terrace - 0.8, 0.19, slate);
      band(x, x + 0.09, terrace + 0.68, terrace + 1.47, 0.09, slate);
    }
    band(0, w, terrace + 1.47, terrace + 1.56, 0.1, slate);
  }

  // The occupied terrace steps above the perimeter band. A covered
  // gallery sits against the glass spine, leaving the river edge open.
  const floor = terrace + 0.69;
  main.band(0, main.length, terrace, floor, 0.04, roofs[2], -12.88);
  const gallery = main.rect(2.4, 29.8, -9.2, -13.1);
  volume(mass, gallery, floor, floor + 3.08, slate);
  around(mass, gallery, (f, i) => {
    if (i !== 2) curtain(glass, f, floor, floor + 3.08, 1, 1.4);
  });
  main.band(1.88, 30.32, floor + 3.08, floor + 3.31, -7.9, slate, -13.12);
  // Four pitched fabric shades repeat along the open deck.
  for (const x of [5.2, 11.6, 18, 24.4]) {
    main.band(x - 0.07, x + 0.07, floor, floor + 2.96, -3.83, silver, -3.97);
    mass.loft(main.rect(x - 2.38, x + 2.38, -1.7, -6.1),
      main.rect(x - 0.25, x + 0.25, -3.65, -4.15), floor + 2.45, floor + 3.08, lintel, { cap: true });
  }

  // Suspended canopy over the approach, without supports in the walk.
  const entry = face(mass, ring[1], ring[2]);
  // Three paired doors face the broad concrete strip through the brick.
  const centre = hotelDoorAxis;
  entry.panel(centre - 3.3, centre + 3.3, 0, 3.35, slate, 0.19);
  for (let k = -3; k < 3; k++) {
    const a = centre + 1.06 * k;
    glass.panel(entry.point(a + 0.05), entry.point(a + 1.01), 0.13, 3.12, recess, 0.21, officeGlass[1]);
  }
  entry.band(centre - 3.3, centre + 3.3, 3.22, 3.4, 0.37, slate);
  entry.band(0, entry.length, 4.88, 5, 5.1, FRONTAGE.rotundaGreen);
  entry.band(0, entry.length, 4.68, 4.88, 5.1, slate, 4.91);
  for (let k = 0; k <= 8; k++) {
    const x = k * (entry.length - 0.14) / 8;
    entry.band(x, x + 0.14, 4.55, 4.88, 5, slate);
  }
}

function hotel(granby, { ring, top }, glass, decks) {
  const { mass, formwork } = granby;
  const terrace = 23.8;
  const { halls, roof } = mainDecks(granby, glass, ring);
  volume(mass, halls, 0, terrace, slate, decks);
  atrium(mass, glass, ring, terrace);
  around(mass, halls, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 4 || (i >= 1 && i <= 3)) return;
    if (i === 7) {
      brickFace(formwork, point(0), point(w), terrace, precast, roof);
      band(0, w, terrace - 0.46, terrace, 0.5, lintel);
      return;
    }
    if (i === 4 || i === 5 || i === 6) {
      curtain(glass, f, 0.2, 10.2, 2, 1.55);
      band(0, w, 9.7, 10.2, 0.61, slate);
      curtain(glass, f, 10.2, terrace, 4, 1.55, true);
      return;
    }
    brickFace(formwork, point(0), point(w), terrace, precast);
    const n = Math.ceil(w / 7);
    for (let j = 0; j < n; j++) {
      const a = j * w / n, b = (j + 1) * w / n;
      lights(glass, f, a + 0.36, b - 0.36, 0.32, 5.2, 4, bronze, j);
      const pitch = (terrace - 5.8) / 4;
      for (let k = 0; k < 4; k++) {
        const y = 5.56 + k * pitch;
        lights(glass, f, a + 0.33, b - 0.33, y, y + pitch - 0.36, 4, silver, k);
      }
      band(a, a + 0.28, 0, terrace, 0.19, lintel);
    }
    band(0, w, 5.18, 5.54, 0.44, silver);
    band(0, w, terrace - 0.46, terrace, 0.5, lintel);
  });

  tower(granby, face(mass, ring[19], ring[0]), glass, decks, terrace, top);
}

// The two street fronts share a stone corner pier. Measure the
// columns and the recessed bronze screens from the surveyed plinth.
function bank({ mass, formwork }, { ring }, glass, decks) {
  const granby = face(mass, ring[6], ring[7]);
  const main = face(mass, ring[7], ring[0]);
  const inset = 1.62;
  const head = 13.52;
  const walls = [...ring.slice(1, 4), granby.point(0.52, -inset),
    main.point(inset, -inset), main.point(main.length, -inset)];
  volume(mass, ring, 0, 0.12, precast);
  volume(mass, walls, 0.12, head, bronze);
  // Return the punched stone wall along the narrow gap at the west.
  around(mass, walls, (f, i) => {
    if (i === 3 || i === 4) return;
    brickFace(formwork, f.point(0), f.point(f.length), head, precast, 0.12, { scale: 1.48 });
    if (i === 0 || i === 5) {
      for (const y of [1.55, 6.01, 10.42]) sash(glass, f, f.length / 2, 1.04, y, y + 2.1, i);
    }
  });

  for (const front of [main, granby]) {
    const { length: w, point, band } = front;
    const side = front === granby;
    const pier = side ? (w - 7.62) / 2 : 2.59;
    const count = side ? 1 : 5;
    const pitch = (w - 2 * pier) / count;
    const screen = face(mass, point(0, -inset), point(w, -inset));
    // Keep the solid Main pier at the corner and wrap its plinth
    // and lintel back to the Granby entrance.
    for (const [l, r] of [[0, pier], [w - pier, w]]) {
      const end = side && r === w ? w - inset : r;
      band(l, end, 0.12, head, -0.19, precast, -inset);
      brickFace(formwork, point(l, -0.19), point(end, -0.19), head, lintel, 0.12, { scale: 1.48 });
      band(l, r, 0.12, 0.84, -0.05, cornice, -0.19);
      band(l, r, 0.84, 1.08, 0, lintel, -0.19);
      band(l, r, head - 0.56, head, -0.04, lintel, -0.19);
    }
    for (let j = 0; j < count; j++) {
      const a = pier + j * pitch, b = a + pitch, x = (a + b) / 2;
      for (const [y, top] of [[4.08, 7.66], [8.34, 11.02], [11.56, head]]) {
        lights(glass, screen, a, b, y, top, 3, bronze, j);
        screen.band(a, b, y - 0.19, y, 0.33, slate);
        screen.panel(a, b, y + 0.43, y + 0.52, bronze, 0.09);
      }
      // Dark metal aprons pick out the two upper floors behind the
      // colonnade. Set their rails forward of the reflective screens.
      for (const [y, top] of [[7.66, 8.15], [11.02, 11.37]]) {
        screen.band(a, b, y, y + 0.08, 0.39, slate);
        screen.band(a, b, top - 0.06, top, 0.39, silver);
        const n = Math.round(pitch / 0.3);
        for (let k = 1; k < n; k++) {
          const u = a + k * pitch / n;
          screen.panel(u - 0.028, u + 0.028, y + 0.08, top - 0.06, slate, 0.37);
        }
      }
      // Pedimented limestone surrounds project from the deep reveals.
      const sill = side ? 0.12 : 1.33;
      const half = side ? 1.54 : 0.96;
      if (!side) screen.band(a, b, 0.12, sill, 0.42, cornice);
      lights(glass, screen, x - half, x + half, sill, 3.72, 2, bronze, j);
      if (side) {
        doors(screen, x, 1.15, bronze, 3.12);
        screen.band(x - half, x + half, 0.12, 0.22, 1.21, cornice);
      }
      for (const sign of [-1, 1]) {
        const u = x + sign * (half + 0.16);
        screen.band(u - 0.16, u + 0.16, sill, 3.72, 0.56, lintel);
      }
      const r = half + 0.48;
      screen.band(x - r, x + r, 3.72, 3.91, 0.74, lintel);
      mass.loft(screen.rect(x - r, x + r, 0.72, 0), screen.rect(x - 0.03, x + 0.03, 0.72, 0),
        3.91, 4.68, precast, { cap: true });
    }
    const axes = side ? [pier + 0.78, w - pier - 0.78] :
      Array.from({ length: count - 1 }, (_, j) => pier + (j + 1) * pitch);
    for (const x of axes) {
      // Cut the flutes into the taper, keeping the foot and the bell
      // circular. The outer edge of the plinth stays on the survey.
      const shaft = (radius, fluted = false) => {
        const n = fluted ? 60 : 20;
        return Array.from({ length: n }, (_, k) => {
          const a = k * Math.PI * 2 / n;
          const r = fluted && k % 3 ? radius - 0.035 : radius;
          return point(x + Math.cos(a) * r, -0.82 - Math.sin(a) * r);
        });
      };
      band(x - 0.81, x + 0.81, 0.12, 0.86, -0.01, cornice, -inset);
      band(x - 0.82, x + 0.82, 0.86, 1.02, 0, lintel, -inset);
      mass.loft(shaft(0.81), shaft(0.68), 1.02, 1.19, precast);
      mass.loft(shaft(0.74), shaft(0.74), 1.19, 1.35, lintel, { cap: true, soffit: true });
      mass.loft(shaft(0.64, true), shaft(0.54, true), 1.35, head - 0.77, precast);
      mass.loft(shaft(0.6), shaft(0.82), head - 0.77, head - 0.26, lintel, { soffit: true });
      band(x - 0.66, x + 0.66, head - 0.54, head - 0.26, -0.07, precast, -0.74);
      for (const sign of [-1, 1]) {
        const u = x + sign * 0.62;
        roundel(mass, front, u, head - 0.49, 0.24, -0.02, lintel, 10);
        roundel(mass, front, u, head - 0.49, 0.12, 0.02, cornice, 8);
      }
      band(x - 0.87, x + 0.87, head - 0.26, head, 0, lintel, -inset);
    }
  }

  // One continuous overhanging cornice ties the elevations together.
  // Leave a lower roof inside the stone parapet, visible from above.
  const rim = d => [...ring.slice(1, 4), granby.point(0.5, d),
    main.point(-d, d), main.point(main.length, d)];
  volume(mass, rim(0.12), head, 13.86, lintel);
  volume(mass, rim(0), 13.86, 15.02, precast);
  volume(mass, rim(0.21), 14.57, 14.7, lintel);
  for (const f of [main, granby]) {
    const n = Math.round(f.length / 0.46);
    for (let k = 0; k < n; k++) {
      const x = (k + 0.5) * f.length / n;
      f.band(x - 0.13, x + 0.13, 14.78, 15.02, 0.33, lintel);
    }
  }
  volume(mass, rim(0.36), 15.02, 15.08, cornice);
  mass.loft(rim(0.36), rim(0.68), 15.08, 15.26, cornice);
  volume(mass, rim(0.72), 15.26, 15.54, lintel, decks);
  around(mass, rim(-0.17), ({ band, length }) => {
    band(0, length, 15.54, 16.29, 0, precast, -0.35);
    band(0, length, 16.29, 16.45, 0.07, cornice, -0.42);
  });
}

// The long Granby wall changes direction at the third pier. Use the
// same cuts for the shop windows, backing wall and pavement thresholds.
export function garageBays(ring) {
  const bays = [];
  for (const [i, count] of [[9, 2], [10, 4], [12, 1]]) {
    const { point, length } = edgeFrame(ring[i], ring[i + 1]);
    const pitch = length / count, stair = i === 12;
    for (let j = 0; j < count; j++) {
      const a = j * pitch, b = a + pitch, x = (a + b) / 2;
      const half = stair ? 2.18 : pitch / 2 - 0.68;
      const entry = stair || j % 2 === 0;
      const reveal = [point(x - half, -0.54)];
      if (entry) reveal.push(point(x - 1.61, -0.54), point(x - 1.1, -1.47),
        point(x + 1.1, -1.47), point(x + 1.61, -0.54));
      reveal.push(point(x + half, -0.54));
      bays.push({ i, a, b, x, half, stair, entry, reveal,
        outline: [point(x - half - 0.08, -0.08), ...reveal, point(x + half + 0.08, -0.08)] });
    }
  }
  return bays;
}

function garageFront({ mass, brick, formwork }, glass, decks, f, bay, lower, high) {
  const { a, b, x, half, stair, entry, reveal } = bay;
  const { point, band, rect } = f;
  const l = x - half, r = x + half;
  const stone = (u, v, y, h, d, back) => {
    band(u, v, y, h, d, precast, back);
    brickFace(formwork, point(u, d), point(v, d), h, lintel, y, { scale: 1.85, offset: u, rise: y });
  };
  const buff = (u, v, y, h, d, back) => {
    band(u, v, y, h, d, masonry[4], back);
    brickFace(brick, point(u, d), point(v, d), h, masonry[3], y, { offset: u, rise: y });
  };
  // Tall transoms follow the splayed returns into the paired doors.
  // Everything below the first floor sits behind the sidewalk edge.
  for (let j = 1; j < reveal.length; j++) {
    const pane = face(mass, reveal[j - 1], reveal[j]);
    const door = entry && j === 3, w = pane.length;
    lights(glass, pane, 0, w, door ? 0.04 : 0.36, 3.71, Math.ceil(w / 1.45), bronze, j);
    pane.band(0, w, 2.52, 2.65, 0.14, bronze);
    if (door) doors(pane, w / 2, 1.02, bronze, 2.5);
    else pane.band(0, w, 0, 0.36, 0.15, slate);
  }
  stone(l, r, 3.69, lower, 0.15, -1.5);
  band(l, r, 3.59, 3.69, 0.09, bronze, -1.49);
  const cap = stair ? high + 3.54 : high + 1.21;
  for (const [u, v] of [[a, l], [r, b]]) {
    stone(u, v, 0.57, lower, 0, -0.61);
    band(u, v, 0, 0.57, 0.045, cornice, -0.61);
    buff(u, v, lower, cap, 0.29, -0.79);
    band(u, v, cap - 0.39, cap - 0.22, 0.35, precast, -0.84);
  }
  if (stair) {
    // A glazed stair rises beside the bank. Step its enclosure above
    // the low roof and wrap the coping around the back of the shaft.
    const core = rect(a, b, -0.39, -5.24);
    volume(mass, core, lower, cap, recess);
    around(mass, core, (side, i) => {
      if (i) brickFace(brick, side.point(0), side.point(side.length), cap, masonry[3], high);
    });
    const frame = FRONTAGE.awnings[0];
    const tier = (cap - lower - 0.44) / 5;
    for (let k = 0; k < 5; k++) {
      const y = lower + k * tier;
      glass.panel(point(l), point(r), y, y + tier, slate, 0.055, officeGlass[k % 4]);
      band(l, r, y, y + 0.14, 0.14, frame, -0.39);
    }
    for (let j = 0; j <= 3; j++) {
      const u = l + j * (r - l) / 3;
      band(u - 0.07, u + 0.07, lower, cap, 0.19, frame, -0.4);
    }
    buff(l, r, cap - 0.44, cap, 0.05, -0.45);
    volume(mass, rect(a - 0.12, b + 0.12, 0.41, -5.38), cap, cap + 0.22, lintel, decks);
    return;
  }

  // Recess continuous ventilation slots between the brick piers.
  // The sloping inside beam and the rear columns remain visible.
  const rise = (high - lower) / 4;
  for (let k = 0; k <= 4; k++) {
    const y = lower + k * rise;
    buff(l, r, k ? y - 0.72 : y, y + 0.94, 0.05, -0.56);
    stone(l, r, y + 0.94, y + 1.09, 0.12, -0.62);
    if (k === 4) break;
    band(l, r, y + 1.12, y + 1.21, -0.38, bronze, -0.49);
    const beam = (depth) => rect(l, r, -0.55, depth);
    mass.loft(beam(-0.74), beam(-1.27), y + rise - 0.72, y + rise - 0.25, cornice, { soffit: true });
  }
  band(x - 0.27, x + 0.27, lower, high, -2.81, precast, -3.34);
}

// Two ranks of decks between Plume and Main. Split at the re-entrant
// corners so the Granby roof can sit half a lift below the west aisle.
// Carry the surveyed outlines out to the slab edges only. The shadow
// walls and the second line of columns sit well behind the openings.
function garage(site, { ring, top }, glass, decks) {
  const { mass, brick } = site;
  const west = face(mass, ring[16], ring[0]);
  const east = face(mass, ring[10], ring[11]);
  const lower = 4.38, rise = (top - lower) / 4;
  const apron = [ring[0], ring[1], ...ring.slice(14)];
  const wing = ring.slice(1, 15);
  const low = top - rise / 2;

  const bays = garageBays(ring);
  const grade = ring.slice(1, 10);
  for (let i = 9; i < 14; i++) {
    for (const bay of bays.filter(bay => bay.i === i)) grade.push(...bay.outline);
    grade.push(ring[i + 1]);
  }
  function rank(plan, axis, high, first, last, depth, base = plan) {
    const dy = (high - lower) / 4;
    volume(mass, base, 0, lower, recess);
    volume(mass, axis.rect(first, last, -3.6, -depth), lower, high - 0.22, recess);
    for (let i = 0; i <= 4; i++) {
      const y = lower + i * dy;
      volume(mass, plan, y - 0.25, y, slate, i === 4 ? decks : null);
    }
  }
  rank(apron, west, top, 3.7, 85.4, 32.5);
  rank(wing, east, low, -14.1, 40.4, 29.5, grade);

  // Paint the stalls in the roof batch so the stripes share the
  // deck's depth settings, including at shallow viewing angles.
  function stalls(f, start, count, offsets, y) {
    for (const d of offsets) {
      for (let i = 0; i <= count; i++) {
        const x = start + i * 2.64;
        roofSheets(decks, f.rect(x, x + 0.105, -d - 0.11, -d - 4.92), y + 0.04, 0, 2.4);
      }
      roofSheets(decks, f.rect(start, start + count * 2.64 + 0.105, -d, -d - 0.11), y + 0.04, 0, 2.4);
    }
  }
  stalls(west, 11, 25, [1.2, 12.4, 17.54], top);
  stalls(west, 11, 4, [28.74], top);
  stalls(west, 34.76, 16, [28.74], top);
  stalls(east, -6.5, 13, [1.3, 12.5], low);
  stalls(east, -6.5, 11, [17.64], low);

  // Build from the common edge so the ramp head meets the high slab
  // exactly. Stop both parapets before the opening in the last aisle.
  const joint = face(mass, ring[1], ring[14]);
  const a = joint.length - 19, b = joint.length - 11;
  for (const [l, r] of [[0, a], [b, joint.length]]) {
    joint.band(l, r, top, top + 0.82, 0, cornice, -0.35);
    joint.band(l, r, top + 0.82, top + 0.96, 0.04, lintel, -0.39);
  }
  const ramp = depth => joint.rect(a, b, depth, 0);
  mass.loft(ramp(11.9), ramp(0.05), low, top, roofs[0], { cap: true });
  for (const x of [a, b - 0.32]) {
    const cheek = d => joint.rect(x, x + 0.32, d, 0);
    volume(mass, cheek(11.9), low, low + 0.9, cornice);
    mass.loft(cheek(11.9), cheek(0.05), low + 0.9, top + 0.9, precast, { cap: true });
  }
  const core = west.rect(80, 88, -1, -10);
  volume(mass, core, top, top + 3.3, masonry[2]);
  around(mass, core, ({ length, point, panel }) => {
    brickFace(brick, point(0), point(length), top + 3.3, masonry[0], top);
    panel(1, length - 1, top + 0.73, top + 2.72, slate, 0.06);
  });
  volume(mass, west.rect(79.7, 88.3, -0.7, -10.3), top + 3.3, top + 3.66, precast, decks);

  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 1) return;
    const high = i >= 2 && i < 14 ? low : top;
    if (i === 8 || i === 11) {
      band(0, w, 0, 0.57, 0.08, cornice, -0.62);
      band(0, w, 0.57, lower, 0.035, precast, -0.62);
      brickFace(site.formwork, point(0, 0.035), point(w, 0.035), lower, lintel, 0.57, { scale: 1.85 });
      band(0, w, lower, high + 1.21, 0.04, masonry[4], -0.64);
      brickFace(brick, point(0, 0.04), point(w, 0.04), high + 1.21, masonry[3], lower, {});
      for (const y of [lower, high + 0.82]) band(0, w, y, y + 0.17, 0.12, precast, -0.65);
      return;
    }
    const frontage = bays.filter(bay => bay.i === i);
    if (frontage.length) {
      for (const bay of frontage) garageFront(site, glass, decks, f, bay, lower, high);
      return;
    }
    const count = Math.ceil(w / 8.8), bay = w / count;
    const dy = (high - lower) / 4;
    if (w < 6) {
      band(0, w, 0, high + 0.84, 0.08, masonry[2], -0.27);
      brickFace(brick, point(0, 0.08), point(w, 0.08), high + 0.84, masonry[0]);
      return;
    }
    for (let j = 0; j < count; j++) {
      const a = j * bay, b = a + bay;
      const stair = i === 15 && j === count - 1;
      const cap = stair ? top + 3 : high + 0.88;
      const width = stair ? 1.38 : 0.56;
      for (const x of [a, b - width]) {
        band(x, x + width, 0, cap, 0.16, masonry[2], -0.86);
        brickFace(brick, point(x, 0.16), point(x + width, 0.16), cap, masonry[0], 0, {});
        if (bay > 6) band(x, x + width, lower, high, -2.62, cornice, -3.2);
      }
      if (stair) {
        volume(mass, f.rect(a, b, 0, -4.6), lower, cap, masonry[2], decks);
        for (let k = 0; k < 6; k++) {
          const y = k * cap / 6;
          lights(glass, f, a + width, b - width, y, y + cap / 6 - 0.08, 3, silver);
        }
        band(a, b, cap - 0.4, cap, 0.34, lintel);
        continue;
      }
      lights(glass, f, a + width, b - width, 0.34, lower - 0.38, 5, bronze, j);
      band(a, b, 0, 0.34, 0.14, cornice);
      for (let k = 0; k <= 4; k++) {
        const y = lower + dy * k;
        band(a + width, b - width, y - 0.32, y + 0.74, 0.04, cornice, -0.32);
        band(a + width, b - width, y + 0.74, y + 0.88, 0.11, lintel, -0.36);
      }
    }
  });
}

// A recessed sash wall behind the red brick and the pale attic storey.
// Run the same bond through piers and spandrels without covering the glass.
function lawBays({ brick, formwork }, glass, f, left, right, count, base, floor, granby) {
  const { point, band, panel } = f;
  const pitch = (right - left) / count;
  const wall = (l, r, y, h, stone) => {
    const tone = stone ? precast : masonry[1];
    band(l, r, y, h, 0.29, tone);
    brickFace(stone ? formwork : brick, point(l, 0.29), point(r, 0.29), h, tone, y,
      { offset: l, rise: y, scale: stone ? 0.62 : 1 });
  };
  for (let k = 0; k < 6; k++) {
    const y = base + k * floor, attic = k === 5;
    const sill = y + (attic ? 0.4 : 0.57), lint = y + (attic ? 2.46 : 2.76);
    wall(left, right, y, sill, attic);
    wall(left, right, lint, y + floor, attic);
    let last = left;
    for (let n = 0; n < count; n++) {
      const x = left + (n + 0.5) * pitch;
      const small = granby && (n === 1 || n === count - 2);
      const half = pitch * (small ? 0.21 : 0.34), a = x - half, b = x + half;
      wall(last, a, sill, lint, attic);
      const foot = small ? sill + 0.64 : sill;
      if (small) wall(a, b, sill, foot, attic);
      lights(glass, f, a, b, foot, lint, 1, bronze, n + k);
      panel(a, b, foot + (lint - foot) * 0.54, foot + (lint - foot) * 0.54 + 0.08, bronze, 0.1);
      band(a - 0.05, b + 0.05, foot - 0.1, foot, 0.37, cornice);
      last = b;
    }
    wall(last, right, sill, lint, attic);
  }
}

// Return the projecting cornice at the open light court. The upper
// coping stands clear of the lower membrane, even on the short ends.
function lawCornice(f, head, floor) {
  const { band, length: w } = f;
  const belt = head - floor;
  band(-0.44, w + 0.44, belt - 0.17, belt + 0.08, 0.44, precast);
  band(-0.56, w + 0.56, belt + 0.08, belt + 0.23, 0.56, lintel);
  band(-0.49, w + 0.49, head - 0.75, head - 0.54, 0.49, cornice);
  const bays = Math.round(w / 0.84);
  for (let j = 0; j < bays; j++) {
    const x = (j + 0.5) * w / bays;
    band(x - 0.14, x + 0.14, head - 0.54, head - 0.13, 0.9, lintel);
  }
  band(-1.08, w + 1.08, head - 0.13, head + 0.13, 1.08, lintel, -0.26);
  band(-0.87, w + 0.87, head + 0.13, head + 0.68, 0.87, precast, -0.26);
  band(-1.01, w + 1.01, head + 0.68, head + 0.85, 1.01, lintel, -0.31);
}

// The Law Building. Fit the grouped bays of the city elevations to
// the shorter mapped frontages. Above the Plume door the second bay
// opens into a court, leaving the mapped shop wall intact below.
function lawBuilding(granby, { ring }, glass, decks) {
  const { mass, brick, formwork } = granby;
  const base = 4.86, floor = 3.34, head = base + 6 * floor;
  const plume = face(mass, ring[8], ring[9]), pier = 0.73;
  const groups = [4, 2, 4, 2, 4];
  const pitch = (plume.length - pier * (groups.length + 1)) / groups.reduce((a, b) => a + b);
  const left = 2 * pier + groups[0] * pitch, right = left + groups[1] * pitch;
  const well = plume.rect(left, right, 0, -3.9);
  const upper = [...ring.slice(0, 9), well[0], well[3], well[2], well[1], ring[9]];
  volume(mass, ring, 0, base, masonry[3]);
  volume(mass, upper, base, head, masonry[0], decks);
  roofSheets(decks, well, base + 0.02, 0);

  around(mass, upper, (f, i) => {
    const { length: w, point, band } = f;
    const court = i > 8 && i < 8 + well.length;
    if (i >= 8 && !court) {
      lawCornice(f, head, floor);
      return;
    }
    const tone = court ? masonry[3] : masonry[0];
    const foot = court || w < 3 ? base : 0;
    brickFace(brick, point(0), point(w), head, tone, foot, { rise: foot });
    const count = court ? 2 : Math.floor(w / 2.5);
    for (let j = 0; j < count; j++) {
      const x = w * (j + 0.5) / count;
      for (let k = 0; k < 6; k++) {
        const y = base + k * floor;
        if (y < 18 && i === 5) continue;
        lights(glass, f, x - 0.52, x + 0.52, y + 0.64, y + 2.74, 1, bronze, k + j);
      }
    }
    band(0, w, head, head + 0.62, 0, tone, -0.29);
    band(0, w, head + 0.62, head + 0.76, 0.1, lintel, -0.34);
  });

  for (const [f, bays] of [[plume, groups], [face(mass, ring[9], ring[0]), [6]]]) {
    const { length: w, point, band } = f;
    const step = f === plume ? pitch : (w - 2 * pier) / bays[0];
    let start = pier;
    for (const [j, count] of bays.entries()) {
      const end = start + count * step;
      const entry = f === plume && j === 1;
      const shops = Math.ceil(count / 2);
      for (let n = 0; n < shops; n++) {
        const span = (end - start) / shops, a = start + span * n;
        const door = entry || (f !== plume && n === 1);
        lights(glass, f, a, a + span, door ? 0.04 : 0.37, 4.24, door ? 4 : 3, bronze, j + n);
        if (door) doors(f, a + span / 2, span / 4, bronze, 2.7);
        else band(a, a + span, 0, 0.37, 0.12, slate);
        band(a, a + span, 3.12, 3.19, 0.16, bronze);
        if (n) band(a - 0.12, a + 0.12, 0, 4.28, 0.21, cornice);
      }
      if (entry) {
        band(start - 0.18, end + 0.18, 3.68, 4.05, 0.62, lintel);
        band(start - 0.24, end + 0.24, 4.05, 4.16, 0.72, cornice);
      } else canopy(mass, f, start, end, 2.98, 3.83, 0.93, slate);

      if (!entry) lawBays(granby, glass, f, start, end, count, base, floor, f !== plume);
      start = end + pier;
    }

    // Alternating stone quoins frame the corners and the court.
    let u = 0;
    for (let j = 0; j <= bays.length; j++) {
      band(u, u + pier, 0, base, 0.15, precast);
      brickFace(formwork, point(u, 0.15), point(u + pier, 0.15), base, lintel, 0, { scale: 0.5 });
      // Lap the two returns at Granby so the corner reads as solid stone.
      const corner = f === plume && j === bays.length;
      band(u, u + pier + (corner ? 0.35 : 0), base, head, 0.35, precast);
      for (let k = 0; k < 30; k++) {
        const y = base + k * floor / 6, d = k % 2 ? 0.03 : 0.16;
        band(u - d, u + pier + (corner ? 0.4 : d), y, y + floor / 6 - 0.046, 0.4, lintel, 0.28);
      }
      if (j < bays.length) u += pier + bays[j] * step;
    }
    band(-0.34, w + 0.34, 4.23, base - 0.14, 0.34, precast);
    band(-0.52, w + 0.52, base - 0.14, base, 0.52, lintel);
  }

  const stair = plume.rect(5.1, 13.8, -4.6, -9.2);
  volume(mass, stair, head, head + 2.15, masonry[0], decks);
  around(mass, stair, ({ point, band, length }) => {
    brickFace(brick, point(0), point(length), head + 2.15, masonry[0], head, { rise: head });
    band(-0.13, length + 0.13, head + 1.99, head + 2.17, 0.13, slate);
  });
  volume(mass, plume.rect(5.55, 7.25, -5.1, -6.61), head + 2.15, head + 3.95, masonry[2]);
  volume(mass, plume.rect(5.42, 7.38, -4.97, -6.74), head + 3.95, head + 4.16, cornice);
}

// The Albemarle has a raised brick upper wall over a rusticated storey.
// Wrap the same two stone belts around both streets. The recessed
// glazing sits on the core, leaving the arched soffits open to view.
function albemarle({ mass, brick, formwork }, row, glass, decks) {
  const granby = face(mass, row[0], row[1]);
  const plume = face(mass, row[1], row[2]);
  const depth = 0.42, belt = 4.86, upper = 8.08, roof = 15.38;
  const outline = d => [granby.point(0, d), granby.point(granby.length + d, d),
    plume.point(plume.length, d), row[3]];
  const core = outline(-depth);
  volume(mass, core, 0, roof - 0.18, recess);
  for (const f of [granby, plume]) {
    const { point, length: w, band, rect } = f;
    const inset = face(mass, point(0, -depth), point(w, -depth));
    const street = f === granby;
    const bays = street ? 6 : 4;
    const pitch = (w - 0.56) / bays, spring = 3.43, rise = 0.38;
    let edge = 0;
    for (let i = 0; i < bays; i++) {
      const x = 0.28 + (i + 0.5) * pitch;
      const r = pitch / 2 - 0.24, l = x - r, h = x + r;
      const entry = i === (street ? 1 : bays - 1);
      const sill = entry ? 0 : 0.79;
      band(edge, l, 0, 4.16, 0, precast, -depth);
      if (!entry) band(l, h, 0, sill, 0, cornice, -depth);
      lights(glass, inset, l, h, sill, spring + rise, 2, bronze, i);
      if (entry) doors(inset, x, r - 0.08, bronze, 2.63);
      inset.band(l, h, 2.63, 2.72, 0.13, bronze);
      // Horizontal slices leave a shallow segmental head above each
      // pane. The cheeks widen towards the crown, meeting at its apex.
      const half = t => (r - 0.002) * (1 - t);
      const left = t => rect(l, x - half(t), 0, -depth);
      const right = t => rect(x + half(t), h, 0, -depth);
      const y = t => spring + rise * (1 - (1 - t) ** 2);
      for (let j = 0; j < 6; j++) {
        const a = j / 6, b = (j + 1) / 6;
        mass.loft(left(a), left(b), y(a), y(b), precast);
        mass.loft(right(a), right(b), y(a), y(b), precast);
      }
      band(l, h, spring + rise, 4.16, 0, precast, -depth);
      edge = h;
    }
    band(edge, w, 0, 4.16, 0, precast, -depth);

    // Five punched bays on each elevation. The three centre windows
    // on Plume form a closer group between the two outer lights.
    const centres = street ? [0.115, 0.31, 0.5, 0.69, 0.885] : [0.1, 0.36, 0.5, 0.64, 0.9];
    for (const [k, base] of [belt, upper, 11.59].entries()) {
      const head = [upper - 0.19, 11.59, roof - 0.18][k];
      const sill = base + (k ? 0.63 : 0.16), top = sill + (k ? 2.18 : 2.58);
      const skin = (a, b, low, high) => {
        const tone = k ? lintel : masonry[4];
        band(a, b, low, high, 0, tone, -depth);
        brickFace(k ? brick : formwork, point(a), point(b), high, tone, low,
          { offset: a, rise: low, scale: k ? 0.89 : 1.56 });
        if (!k && low === sill) {
          for (let j = 1; j <= 5; j++) {
            const y = sill + 0.43 * j;
            f.panel(a, b, y, y + 0.035, bronze, 0.024);
          }
        }
      };
      skin(0, w, base, sill);
      skin(0, w, top, head);
      let start = 0;
      for (const [i, t] of centres.entries()) {
        const x = t * w, l = x - 0.53, h = x + 0.53;
        skin(start, l, sill, top);
        lights(glass, inset, l, h, sill, top, 1, bronze, i + k);
        inset.band(l, h, sill + 1.18, sill + 1.25, 0.13, bronze);
        band(l - 0.07, h + 0.07, sill - 0.11, sill, 0.12, cornice, -depth);
        if (k) mass.loft(rect(l, h, 0.06, 0), rect(l - 0.13, h + 0.13, 0.06, 0),
          top, top + 0.28, precast, { cap: true });
        start = h;
      }
      skin(start, w, sill, top);
    }
    for (const start of [0, w - 0.55]) {
      for (let j = 0; j < 18; j++) {
        const y = upper + j * 0.4;
        band(start, start + 0.55, y, y + 0.38, 0.074, precast);
      }
    }
  }
  for (const [base, top, out, tone] of [[4.16, 4.34, 0.28, cornice], [4.34, 4.66, 0.13, masonry[4]],
    [4.66, belt, 0.43, cornice], [upper - 0.19, upper, 0.17, precast],
    [roof - 0.18, roof, 0.23, cornice]]) {
    volume(mass, outline(out), base, top, tone, top === roof ? decks : null);
  }
  around(mass, row, ({ length, band }, i) => {
    if (i >= 2) brickFace(brick, core[i], core[(i + 1) % core.length], roof - 0.18, masonry[4]);
    band(0, length, roof, roof + 0.91, 0, precast, -0.34);
    band(0, length, roof + 0.91, roof + 1.02, 0.05, slate, -0.39);
  });
}

// The narrow neighbour is a red brick frame with two stacked triplets
// and a tall recessed shop. Keep the terra cotta inside its own lot.
function plumeShop({ mass, brick, formwork }, row, glass, decks) {
  const { point, length: w, band } = face(mass, row[0], row[1]);
  const l = 0.92, r = w - l, depth = 0.48, top = 13.06;
  const wall = face(mass, point(0, -depth), point(w, -depth));
  volume(mass, [wall.point(0), wall.point(w), row[2], row[3]], 0, top, masonry[0], decks);
  for (const x of [0, r]) {
    band(x, x + l, 0, 4.57, 0, lintel, -depth);
    band(x, x + l, 4.57, top, 0, masonry[0], -depth);
    brickFace(brick, point(x), point(x + l), top, masonry[0], 4.57, { rise: 4.57 });
  }
  lights(glass, wall, l, r, 0.03, 3.93, 4, bronze);
  doors(wall, r - 0.87, 0.8, bronze, 2.73);
  wall.band(l, r, 2.73, 2.85, 0.19, lintel);
  band(l, r, 3.93, 4.57, 0, lintel, -depth);
  for (const y of [4.57, 8.18]) {
    band(l, r, y, y + 0.47, 0.1, precast, -depth);
    lights(glass, wall, l, r, y + 0.47, y + 3.14, 3, bronze);
    for (let j = 0; j <= 3; j++) {
      const x = l + (r - l) * j / 3;
      band(x - 0.09, x + 0.09, y + 0.47, y + 3.14, 0.07, lintel, -depth);
    }
    band(l, r, y + 2.43, y + 2.56, 0, lintel, -depth);
    band(l - 0.14, r + 0.14, y + 3.14, y + 3.61, 0.22, lintel, -depth);
  }
  band(0, w, 11.79, top, 0.09, precast, -depth);
  brickFace(formwork, point(0, 0.09), point(w, 0.09), top, lintel, 11.79);
  band(0, w, top - 0.21, top + 0.14, 0.34, lintel, -depth);
  brickFace(brick, row[2], row[3], top, masonry[0]);
}

// A single mapped outline takes in the Albemarle corner, the narrow
// terra cotta front and the four related brick stores in the district
// survey. Divide both long edges so the roofs meet along party walls.
function plumeRow(granby, { ring }, glass, decks) {
  const { mass, brick } = granby;
  const front = face(mass, ring[0], ring[1]);
  const back = face(mass, ring[3], ring[2]);
  const cuts = [0, 0.17, 0.32, 0.46, 0.62, 0.727, 1];
  const heights = [12.3, 11.72, 11.72, 12.3];
  const tones = [masonry[1], masonry[2], masonry[0], masonry[1]];
  const lot = i => {
    const a = cuts[i], b = cuts[i + 1];
    const l = a * front.length, r = b * front.length;
    const far = back.point(b * back.length), near = back.point(a * back.length);
    return [front.point(l), front.point(r), far, near];
  };
  albemarle(granby, lot(5), glass, decks);
  plumeShop(granby, lot(4), glass, decks);
  for (const [i, top] of heights.entries()) {
    const tone = tones[i], row = lot(i);
    const [, , far, near] = row;
    const f = face(mass, row[0], row[1]);
    const { length: w, point, band } = f;
    // Fold the ground floor into a shallow entrance bay. The original
    // wall line and clear sidewalk width stay fixed at each jamb.
    const mid = w / 2, jamb = 1.26;
    const base = [row[0], point(mid - jamb), point(mid - 1, -0.76),
      point(mid + 1, -0.76), point(mid + jamb), ...row.slice(1)];
    volume(mass, base, 0, 3.18, slate);
    volume(mass, row, 3.18, top, tone, decks);
    for (let j = 0; j < 5; j++) {
      const bay = face(mass, base[j], base[j + 1]);
      const outer = j === 0 || j === 4;
      const inset = outer ? 0.18 : 0.01;
      lights(glass, bay, inset, bay.length - inset, j === 2 ? 0 : 0.31, 3.14,
        outer ? Math.ceil(bay.length / 1.32) : j === 2 ? 2 : 1, bronze, i + j);
      if (j === 2) doors(bay, 1, 0.94, bronze);
      if (outer) bay.band(0, bay.length, 0, 0.31, 0.12, cornice);
    }
    band(0, w, 3.18, 4.22, 0.11, i % 2 ? bronze : slate);
    if (i === 2) {
      // Round-headed fanlight above the central entry.
      roundHead(mass, f, mid, 3.18, 1.18, 0.96, 0.16, lintel);
      fanlight(mass, f, mid, 3.18, 0.96, bronze, 0.22);
    } else canopy(mass, f, 0.26, w - 0.26, 3.02, 3.81, 1.05, i % 2 ? slate : bronze);
    band(0, w, 4.23, 4.46, 0.33, lintel);
    brickFace(brick, row[0], row[1], top, tone, 4.46, { rise: 4.46 });
    brickFace(brick, far, near, top, tone);
    const count = 4;
    const span = (w - 1.04) / count;
    for (let j = 0; j < count; j++) {
      const x = mid + (j - (count - 1) / 2) * span, half = Math.min(0.76, span * 0.35);
      for (let k = 0; k < 2; k++) {
        const sill = 4.91 + k * 3.18;
        sash(glass, f, x, 2 * half, sill, sill + 2.31, i + j + k);
        band(x - half - 0.14, x + half + 0.14, sill - 0.16, sill, 0.23, lintel);
        if (!k) roundHead(mass, f, x, sill + 2.31, half, 0.28, 0.09, cornice);
        else band(x - half - 0.13, x + half + 0.13, sill + 2.32, sill + 2.54, 0.19, precast);
      }
    }
    for (const x of [0.17, w - 0.17]) {
      band(x - 0.17, x + 0.17, 0, top, 0.19, tone);
    }
    band(0, w, 10.86, 11.03, 0.19, cornice);
    band(0, w, top - 0.58, top - 0.34, 0.39, lintel);
    // Turn each parapet back to the alley with a single cap at
    // the higher roof wherever two stores share a wall.
    band(0, w, top, top + 0.17, 0.24, precast, -0.22);
    const party = face(mass, row[1], far);
    const cap = Math.max(top, heights[i + 1] ?? top);
    party.band(0, party.length, cap, cap + 0.22, 0, cornice, -0.24);
    party.band(0, party.length, cap + 0.22, cap + 0.31, 0.025, precast, -0.27);
    if (cap > top) party.band(0, party.length, top, cap, 0, tones[i + 1], -0.24);
  }
}

// Nested half ellipses leave a stone hood around the dark transom.
function roundHead(mass, f, x, y, radius, rise, depth, tone) {
  for (const [r, h, out, tint] of [[radius + 0.14, rise + 0.14, depth, tone],
    [radius, rise, depth + 0.018, FRONTAGE.windows[2]]]) {
    const cut = a => {
      const half = Math.max(0.002, r * Math.cos(a));
      return f.rect(x - half, x + half, out, 0);
    };
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12;
      mass.loft(cut(a), cut(b), y + h * Math.sin(a), y + h * Math.sin(b), tint);
    }
  }
  f.band(x - 0.11, x + 0.11, y + rise - 0.03, y + rise + 0.23, depth + 0.07, lintel);
}

export function granbyMain(granby, b, glass, decks) {
  switch (b.id) {
    case 408470351: hotel(granby, b, glass, decks); break;
    case 333925718: garage(granby, b, glass, decks); break;
    case 407401716: bank(granby, b, glass, decks); break;
    case 407401797: lawBuilding(granby, b, glass, decks); break;
    case 407402952: plumeRow(granby, b, glass, decks); break;
    default: return false;
  }
  return true;
}
