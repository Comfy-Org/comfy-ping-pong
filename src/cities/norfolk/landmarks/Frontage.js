import { FRONTAGE as tones } from '../materials.js';

/** Keep detail on the blocks around the four approaches to the plaza. */
export function facesPlaza({ box, area, kind, top, base }) {
  return box.minX < 240 && box.maxX > -206 && box.minZ < 190 && box.maxZ > -235 &&
    area > 175 && top >= 6 && !base && kind !== 'roof' && kind !== 'church';
}

/** Flat window bays in the same mesh as the blocks. Tall offices have
 * ribbon windows, garages have open decks and flats have punched openings. */
export function addFrontage(mass, { ring, id, top, use, kind }) {
  const garage = use === 'parking';
  const flats = kind === 'apartments' || kind === 'residential';
  const tower = top > 40;
  const floors = Math.max(1, Math.round((top - 0.9) / (garage || flats ? 3.15 : 4)));
  const storey = (top - 0.9) / floors;
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length];
    const dx = b[0] - a[0], dz = b[1] - a[1];
    const width = Math.hypot(dx, dz);
    if (width < 0.1) continue;
    mass.panel(a, b, top - 0.93, top - 0.5, tones.cornice, 0.08);
    mass.panel(a, b, top - 0.5, top, tones.lintel, 0.15);
    if (width < 4) continue;
    const bays = Math.max(1, Math.round(width / (garage ? 8 : flats ? 3.4 : 4.2)));
    const along = (u) => [a[0] + dx * u / bays, a[1] + dz * u / bays];
    const inset = garage ? 0.05 : flats ? 0.26 : tower ? 0.035 : 0.13;
    for (let j = 0; j < bays; j++) {
      const left = along(j + inset), right = along(j + 1 - inset);
      for (let k = 0; k < floors; k++) {
        const sill = storey * (k + (k || flats || garage ? 0.27 : 0.06));
        const shade = tones.windows[(id + 7 * i + 3 * j + Math.floor(k / 3)) % tones.windows.length];
        mass.panel(left, right, sill, storey * (k + 0.86), garage ? tones.recess : shade, 0.075);
      }
    }
  }
  // The broad, rectangular bank tower directly across Charlotte Street.
  if (use === 'bank' && tower && ring.length === 4) {
    const cx = ring.reduce((v, p) => v + p[0] / 4, 0);
    const cz = ring.reduce((v, p) => v + p[1] / 4, 0);
    const inset = (scale) => ring.map(([x, z]) => [cx + (x - cx) * scale, cz + (z - cz) * scale]);
    mass.block(inset(0.93), { base: top, top: top + 1.5, tone: tones.recess, roof: tones.roof });
    mass.block(inset(0.56), { base: top + 1.5, top: top + 4.2, tone: tones.cornice });
  }
}
