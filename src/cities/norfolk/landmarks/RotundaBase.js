import { FRONTAGE } from '../materials.js';
import { brickFace } from './StreetFront.js';

const { masonry, tires, silver, recess, slate, cornice, roofs, theatreBlock } = FRONTAGE;

// The threshold is a straight chord behind a curved walk. Start each
// concrete panel under a door stile and ease it down to the walk, leaving
// a narrow recessed joint between pours. Keep the metal saddles exposed.
export function entryPaving(mass, bricks, doors, distance, radius, street) {
  const { length, point, band } = doors;
  const files = street ? 4 : 3, pitch = length / files;
  const toe = u => point(u, Math.sqrt(radius ** 2 - (u - length / 2) ** 2) - distance);
  for (let i = 0; i < files; i++) {
    const a = i * pitch, b = a + pitch;
    const section = (l, r, front) => [front(l), front(r), point(r), point(l)];
    const ramp = (l, r, y, tone) => mass.loft(section(l, r, toe),
      section(l, r, u => point(u, 0.27)), 0, y, tone, { cap: true });
    ramp(a, b, 0.117, recess);
    ramp(a + 0.007, b - 0.007, 0.131, i % 2 ? cornice : roofs[2]);
    if (street && (i === 0 || i === files - 1)) {
      band(a, b, 0.13, 0.39, 0.122, masonry[0]);
      brickFace(bricks, point(a, 0.122), point(b, 0.122), 0.39, masonry[1], 0.13, {});
      band(a, b, 0.39, 0.418, 0.161, tires);
    }
  }
}

// The court has small ribbed condensers at the ends of the deep window
// recesses. Keep the front guards behind the outside line of the piers.
function condenser({ band, panel }, mid) {
  const l = mid - 0.37, r = mid + 0.37;
  band(l - 0.025, r + 0.025, 0, 0.075, 0.534, roofs[1], 0.34);
  band(l + 0.03, r - 0.03, 0.075, 0.407, 0.446, tires, 0.32);
  band(l, r, 0.105, 1.114, 0.462, roofs[1], 0.15);
  panel(l + 0.035, r - 0.035, 0.147, 1.087, recess, 0.469);
  for (let j = -4; j <= 4; j++) {
    const u = mid + 0.074 * j;
    band(u - 0.009, u + 0.009, 0.143, 1.095, 0.487, silver, 0.461);
  }
  band(l - 0.012, r + 0.012, 1.114, 1.159, 0.488, silver, 0.144);
}

export function drumSill(bricks, f, i) {
  const { length: w, band, point } = f;
  band(0, w, 0, 0.29, 0.36, masonry[0], -0.56);
  brickFace(bricks, point(0, 0.36), point(w, 0.36), 0.29, masonry[1], 0, {});
  band(0, w, 0.29, 0.356, 0.39, masonry[2], -0.19);
  band(0.13, w - 0.13, 0.356, 0.382, 0.113, slate);
  if (i === 12 || i === 16) {
    condenser(f, 0.62);
    condenser(f, w - 0.62);
  }
}

// Brushed metal half-round lanterns flank the boulevard blade. The
// court has a smaller pair of fittings high on each side of the hood.
export function pierLights(mass, f, street) {
  const mid = f.length / 2;
  for (const u of street ? [mid] : [mid - 0.19, mid + 0.19]) {
    const y = street ? 3.79 : 4.45, r = street ? 0.165 : 0.069;
    f.band(u - r, u + r, y - 1.25 * r, y + 1.25 * r, 0.043, roofs[1], -0.03);
    const shell = (size, bottom, top, tone) => {
      const arc = Array.from({ length: 9 }, (_, i) => {
        const a = Math.PI * i / 8;
        return f.point(u - size * Math.cos(a), 0.039 + size * Math.sin(a));
      });
      mass.block(arc, { base: y + bottom * r, top: y + top * r, tone, edges: false, soffit: true });
    };
    shell(0.91 * r, -1, 1, FRONTAGE.lintel);
    for (const v of [-0.91, 0, 0.91]) shell(r, v - 0.15, v + 0.15, silver);
  }
}

// Yellow curb faces follow the service court. The two tapered returns
// leave the centre of the landing flush, with a jointed concrete gutter.
export function courtCurb(mass, rim, yellow) {
  // The painted clear zone follows the service lane in front of the
  // hood. Bring the short returns up to the outer edge of the gutter.
  const line = rim.slice(39, 46).map(at => at(3.12));
  yellow.ribbon([rim[39](2.16), ...line, rim[45](2.16)], 0.093, false);
  for (let i = 15; i < 59; i++) {
    const left = i === 44 || i === 15, right = i === 39 || i === 58;
    const section = (inner, outer, rise = 0) => {
      const point = (t, d) => {
        const [x, z] = rim[i](d), [u, v] = rim[i + 1](d);
        return [x + (u - x) * t, z + (v - z) * t];
      };
      const a = 0.005 + (left ? rise : 0), b = 0.995 - (right ? rise : 0);
      return [point(a, outer), point(b, outer), point(b, inner), point(a, inner)];
    };
    const flush = i >= 40 && i < 44;
    mass.block(section(flush ? 1.63 : 1.89, 2.16),
      { top: 0.009, tone: roofs[1], roof: flush ? cornice : roofs[1], edges: false });
    if (flush) continue;
    const shoulder = section(1.65, 1.89, 0.57);
    mass.loft(section(1.65, 1.89), shoulder, 0, 0.081, theatreBlock);
    mass.loft(shoulder, section(1.67, 1.87, 0.76), 0.081, 0.108, theatreBlock, { cap: true });
  }
}
