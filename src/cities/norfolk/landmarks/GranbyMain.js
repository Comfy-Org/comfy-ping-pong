// The south end of Granby, from Plume to Main. Keep the mapped walls
// at grade. The hotel survey includes the much lower meeting halls,
// the atrium and the accommodation tower in one outline.
import { FRONTAGE } from '../materials.js';
import { around, brickFace, face, lights, sash } from './StreetFront.js';
import { roofSheets } from './parts.js';

const { slate, recess, bronze, silver, lintel, cornice, masonry, precast, roofs, sky, officeGlass } = FRONTAGE;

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
    if (fins) panel(0, w, y + 0.14, y + 0.74, slate, 0.11);
    else panel(0, w, y + dy * 0.72, y + dy * 0.72 + 0.065, silver, 0.1);
  }
  const step = fins ? 2 : 4;
  for (let j = 0; j <= bays; j += step) {
    const x = j * dx;
    band(x - 0.076, x + 0.076, base, top, fins ? 0.38 : 0.18, fins ? slate : silver);
  }
}

function hotel({ mass, formwork }, { ring, top }, glass, decks) {
  const terrace = 21.8, shoulder = top - 6.2;
  volume(mass, ring, 0, terrace, slate, decks);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 4) return;
    if (i === 2 || i === 3 || i === 4) {
      curtain(glass, f, 0.25, terrace, 6, 1.65);
      // Keep the corner clear beneath the cantilever and follow the
      // two angled edges of the terrace with a low parapet.
      band(0, w, 4.85, 5.18, 1.5, slate);
      band(0, w, 5.18, 5.3, 1.56, silver);
      band(0, w, terrace, terrace + 0.42, 0, slate, -0.4);
      band(0, w, terrace + 1.06, terrace + 1.16, 0, silver, -0.15);
      const bays = Math.ceil(w / 2.2);
      for (let j = 0; j <= bays; j++) {
        const x = j * (w - 0.09) / bays;
        band(x, x + 0.09, terrace + 0.42, terrace + 1.06, 0, slate, -0.13);
      }
      band(-1, w + 1, terrace - 0.56, terrace, 1, silver);
      return;
    }
    brickFace(formwork, point(0), point(w), terrace, precast);
    const n = Math.ceil(w / 7);
    for (let j = 0; j < n; j++) {
      const a = j * w / n, b = (j + 1) * w / n;
      lights(glass, f, a + 0.36, b - 0.36, 0.32, 5.2, 4, bronze, j);
      if (i >= 9 && i <= 14) {
        lights(glass, f, a + 0.45, b - 0.45, 8.2, 15.9, 3, slate);
      } else {
        for (let k = 0; k < 4; k++) {
          const y = 5.56 + k * 3.9;
          lights(glass, f, a + 0.33, b - 0.33, y, y + 3.54, 4, silver, k);
        }
      }
      band(a, a + 0.28, 0, terrace, 0.19, lintel);
    }
    band(0, w, 5.18, 5.54, 0.44, silver);
    band(0, w, terrace - 0.46, terrace, 0.5, lintel);
  });

  // The low return beside the open deck is visible from Plume
  // and from across the river, below the long roof of the tower.
  const deck = face(mass, ring[3], ring[4]);
  const edge = deck.rect(4, 26, -15, -25);
  volume(mass, edge, terrace, terrace + 4.2, bronze);
  around(mass, edge, (f, i) => {
    lights(glass, f, 0, f.length, terrace + 0.22, terrace + 4, i % 2 ? 6 : 12, bronze);
  });
  volume(mass, deck.rect(3, 27, -13, -26), terrace + 4.2, terrace + 4.61, silver, decks);

  // Work back from the river-facing wall. Step the pale wing forward
  // of the curtain wall and wrap the same bay spacing around its end.
  const front = face(mass, ring[19], ring[0]);
  const box = (l, r, near, far) => front.rect(l, r, -near, -far);
  const lightWing = box(2, 24, 0.5, 30);
  const darkWing = box(24, 37, 1.8, 30);
  const back = box(12, 47, 30, 51);
  const floors = 17, pitch = (shoulder - terrace) / floors;
  function stoneBays(f) {
    const { length: w, band, point } = f;
    const bays = Math.round(w / 3.4), width = w / bays;
    brickFace(formwork, point(0), point(w), shoulder, lintel, terrace);
    for (let i = 0; i < bays; i++) {
      const a = i * width;
      band(a, a + 0.25, terrace, shoulder, 0.22, lintel);
      for (let j = 0; j < floors; j++) {
        const y = terrace + pitch * j;
        lights(glass, f, a + 0.52, a + width - 0.26, y + 0.62, y + pitch - 0.3, 2, silver, j + i);
      }
    }
    band(-0.6, w + 0.6, shoulder - 0.32, shoulder, 0.68, lintel);
  }
  for (const wing of [lightWing, back]) {
    volume(mass, wing, terrace, shoulder, lintel, decks);
    around(mass, wing, (f, i) => {
      if (wing === lightWing && i === 1) return;
      if (wing === lightWing && i === 2) return stoneBays(face(mass, f.point(12), f.point(f.length)));
      if (wing === back && i === 0) {
        stoneBays(face(mass, f.point(25), f.point(f.length)));
      } else stoneBays(f);
    });
  }
  volume(mass, darkWing, terrace, shoulder, slate, decks);
  around(mass, darkWing, (f, i) => {
    if (i < 2) curtain(glass, f, terrace, shoulder, floors, 1.65, true);
  });
  // One narrow rooftop lantern crosses the joint between wings.
  const lantern = box(9, 37, 1.8, 10);
  volume(mass, lantern, shoulder, top, slate);
  around(mass, lantern, f => curtain(glass, f, shoulder, top, 2, 1.6, true));
  volume(mass, box(7.4, 38.6, 0.4, 11.4), top, top + 0.47, silver, decks);
  volume(mass, box(16, 39, 33, 45), shoulder, shoulder + 2.6, cornice, decks);
}

// The bank turns the corner with a narrow three-bay entrance on
// Granby and a five-bay colonnade on Main. Keep the column bases
// tight to the surveyed walls at pedestrian height.
function bank({ mass, formwork }, { ring }, glass, decks) {
  // The footprint measures to the plinth, not the recessed glazing.
  // Set both walls back by the depth of a column base.
  const walls = ring.slice();
  walls[6] = [ring[6][0] - 0.76, ring[6][1]];
  walls[7] = [ring[7][0] - 0.76, ring[7][1] - 0.76];
  walls[0] = [ring[0][0], ring[0][1] - 0.76];
  volume(mass, ring, 0, 0.14, precast);
  volume(mass, walls, 0.14, 14.2, cornice, decks);
  for (const [edge, bays] of [[6, 3], [7, 5]]) {
    const f = face(mass, walls[edge], walls[(edge + 1) % walls.length]);
    const { point, length: w, band } = f;
    brickFace(formwork, point(0), point(w), 14.2, lintel);
    const bay = (w - 2.2) / bays;
    for (let j = 0; j < bays; j++) {
      const l = 1.1 + j * bay, r = l + bay;
      const door = edge === 6 && j === 1;
      for (let k = 0; k < 2; k++) {
        lights(glass, f, l, r, 4.3 + k * 3.5, 7.8 + k * 3.5, 4, bronze, k);
      }
      if (door) {
        lights(glass, f, l + 0.46, r - 0.46, 0.04, 4.05, 2, bronze);
        band(l, r, 4.05, 4.38, 0.56, lintel);
        mass.loft(f.rect(l, r, 0.51, 0), f.rect(w / 2 - 0.03, w / 2 + 0.03, 0.51, 0),
          4.38, 5.28, precast, { cap: true });
      } else {
        band(l, r, 0, 0.65, 0.19, cornice);
        lights(glass, f, l + 0.82, r - 0.82, 1, 3.72, 3, bronze, j);
      }
      if (!j) continue;
      const shaft = radius => Array.from({ length: 12 }, (_, k) =>
        point(l + Math.cos(k * Math.PI / 6) * radius, 0.18 - Math.sin(k * Math.PI / 6) * radius));
      mass.loft(shaft(0.54), shaft(0.44), 0.85, 10.85, lintel);
      band(l - 0.64, l + 0.64, 0, 0.85, 0.75, precast);
      band(l - 0.72, l + 0.72, 10.85, 11.3, 0.85, lintel);
    }
    for (const a of [0, w - 1.28]) band(a, a + 1.28, 0, 11.3, 0.38, lintel);
    band(-0.5, w + 0.5, 11.3, 11.65, 0.79, lintel);
    band(-0.46, w + 0.46, 11.65, 13.05, 0.46, precast);
    band(-0.83, w + 0.83, 13.05, 13.45, 0.83, lintel);
    band(0, w, 14.15, 14.4, 0.23, lintel);
  }
}

// Open horizontal decks behind a brick frame. The tall end bays
// break the parapet at the stairs, leaving the central roof exposed.
function garage({ mass, brick }, { ring, top }, glass, decks) {
  volume(mass, ring, 0, top, recess, decks);
  // The paired parking aisles and stair tower sit on the long, unbroken
  // west half of the roof. Leave the two cross aisles open at the ends.
  const west = face(mass, ring[16], ring[0]);
  for (const offset of [1, 12, 17.2, 28.2]) {
    for (let i = 0; i <= 26; i++) {
      const x = 10 + 2.66 * i;
      const mark = west.rect(x, x + 0.11, -offset, -offset - 5);
      mass.loft(mark, mark, top, top + 0.045, lintel, { cap: true });
    }
  }
  volume(mass, west.rect(82, 88, -1, -10), top, top + 3.3, masonry[2], decks);
  volume(mass, west.rect(81.7, 88.3, -0.7, -10.3), top + 3.3, top + 3.66, precast, decks);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 6) return;
    band(0, w, top, top + 0.84, 0, cornice, -0.28);
    const count = Math.ceil(w / 8.8);
    for (let j = 0; j < count; j++) {
      const a = j * w / count, b = (j + 1) * w / count;
      const stair = (i === 10 || i === 15) && j === count - 1;
      const high = stair ? top + 3 : top;
      const width = stair ? 1.65 : 0.63;
      if (stair) volume(mass, f.rect(a, b, 0, -5), top, high, masonry[2], decks);
      for (const x of [a, b - width]) {
        band(x, x + width, 0, high, 0.22, masonry[2]);
        brickFace(brick, point(x, 0.22), point(x + width, 0.22), high, masonry[0], 0, {});
      }
      if (stair) {
        for (let k = 0; k < 6; k++) lights(glass, f, a + width, b - width, k * 3.4, k * 3.4 + 3.38, 3, silver);
        band(a, b, high - 0.4, high, 0.44, lintel);
      } else {
        lights(glass, f, a + width, b - width, 0.32, 4.08, 5, bronze, j);
        for (let k = 0; k <= 4; k++) {
          const y = 4.1 + (top - 5.22) * k / 4;
          band(a + width, b - width, y, y + 1.12, 0.12, cornice);
          band(a + width, b - width, y + 1, y + 1.12, 0.18, lintel);
        }
      }
    }
    band(0, w, top - 0.3, top, 0.32, lintel);
  });
}

// Low shop wings on Plume, stepped parapets against the taller halls.
function shops({ mass, brick }, { ring, top, id }, glass, decks) {
  const east = id === 407402952;
  const tone = east ? masonry[0] : masonry[3];
  volume(mass, ring, 0, top, tone, decks);
  around(mass, ring, (f, i) => {
    const { length: w, band, point } = f;
    if (w < 4 || (east && i === 3)) return;
    brickFace(brick, point(0), point(w), top, tone);
    const n = Math.max(1, Math.round(w / 6));
    for (let j = 0; j < n; j++) {
      const a = j * w / n, b = (j + 1) * w / n;
      lights(glass, f, a + 0.38, b - 0.38, 0.3, 3.88, 4, bronze, j);
      band(a + 0.18, b - 0.18, 3.88, 4.13, 1.04, slate);
      for (let y = 5; y < top - 2.5; y += 3.4) {
        for (const t of [0.28, 0.72]) sash(glass, f, a + t * (b - a), 1.58, y, y + 2.32, j);
      }
      if (!(j % 3)) band(a, a + 0.45, 4.2, top + 0.48, 0.21, tone);
    }
    band(0, w, 4.12, 4.38, 0.32, lintel);
    band(0, w, top - 0.91, top - 0.61, 0.41, precast);
    band(0, w, top - 0.04, top + 0.16, 0.24, lintel);
  });
}

export function granbyMain(granby, b, glass, decks) {
  switch (b.id) {
    case 408470351: hotel(granby, b, glass, decks); break;
    case 333925718: garage(granby, b, glass, decks); break;
    case 407401716: bank(granby, b, glass, decks); break;
    case 407401797:
    case 407402952: shops(granby, b, glass, decks); break;
    default: return false;
  }
  return true;
}
