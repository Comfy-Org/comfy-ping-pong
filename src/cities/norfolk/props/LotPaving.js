import { Flat } from '../geometry.js';

// A single sheet for the ranks. Top of each cell is the wheel stop.
// Leave a gutter around each patch so mipmaps pick up neutral asphalt.
const columns = 4, rows = 2, margin = 0.04;
export const accessible = 6;
const aisle = 7;

function accessMark(g, palette) {
  g.fillStyle = palette.blue;
  g.fillRect(-0.82, -0.82, 1.64, 1.64);
  g.strokeStyle = g.fillStyle = palette.white;
  g.lineWidth = 0.045;
  g.strokeRect(-0.76, -0.76, 1.52, 1.52);
  g.beginPath();
  g.arc(-0.18, -0.53, 0.13, 0, 2 * Math.PI);
  g.fill();
  g.lineWidth = 0.105;
  g.beginPath();
  g.arc(-0.17, 0.22, 0.39, 0.24, 4.17);
  g.moveTo(-0.18, -0.39);
  g.lineTo(-0.11, 0.06);
  g.lineTo(0.28, 0.06);
  g.lineTo(0.46, 0.48);
  g.lineTo(0.63, 0.41);
  g.moveTo(-0.15, -0.16);
  g.lineTo(0.21, -0.16);
  g.stroke();
}

// Larger patches of exposed aggregate sit underneath the fine grain
// and paint. Bake once into the sheet, leaving the gutters untouched.
function weatherBay(g, palette, cell) {
  let seed = 1971 + cell;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let k = 0; k < 90; k++) {
    const x = random() * 2.8 - 1.4, y = random() * 4.74 - 2.37;
    const r = 0.08 + 0.56 * random() ** 2;
    const wash = g.createRadialGradient(x, y, 0, x, y, r);
    wash.addColorStop(0, k % 3 ? palette.seam : palette.white);
    wash.addColorStop(1, 'transparent');
    g.globalAlpha = k % 3 ? 0.09 : 0.045;
    g.fillStyle = wash;
    g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  // Darken the turn-in where the wheel paths meet the drive aisle.
  const edge = g.createLinearGradient(0, 1.42, 0, 2.37);
  edge.addColorStop(0, 'transparent');
  edge.addColorStop(1, palette.seam);
  g.globalAlpha = 0.43;
  g.fillStyle = edge;
  g.fillRect(-1.41, 1.42, 2.82, 0.97);
}

// Coordinates in metres. Wheel tracks feather out before the drive,
// with a darker aggregate strip where the paving machine doubled back.
export function paintBays(g, w, h, palette) {
  const sx = w / columns, sy = h / rows;
  g.fillStyle = palette.asphalt;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < columns * rows; i++) {
    g.save();
    g.translate((i % columns + 0.5) * sx, (Math.floor(i / columns) + 0.5) * sy);
    g.scale(sx * (1 - 2 * margin) / 2.8, sy * (1 - 2 * margin) / 4.74);
    g.beginPath();
    g.rect(-1.41, -2.39, 2.82, 4.78);
    g.clip();
    weatherBay(g, palette, i);
    g.fillStyle = palette.seam;
    g.globalAlpha = 0.15;
    g.fillRect(-1.41, -2.39, 2.82, 0.75);
    g.fillRect(-1.41, -1.67, 2.82, 0.035);
    if (i === aisle) {
      g.globalAlpha = 0.94;
      g.strokeStyle = palette.white;
      g.lineWidth = 0.105;
      g.beginPath();
      for (let k = -3; k <= 3; k++) {
        g.moveTo(-1.4, k * 0.95 - 1.4);
        g.lineTo(1.4, k * 0.95 + 1.4);
      }
      g.stroke();
      g.fillStyle = palette.blue;
      for (const x of [-1.34, 1.34]) g.fillRect(x - 0.06, -2.32, 0.12, 4.69);
    } else if (i === accessible) {
      g.globalAlpha = 0.95;
      g.translate(0, 0.58);
      accessMark(g, palette);
    } else {
      // Stagger the sweep and wear between neighbouring bays.
      const wear = g.createLinearGradient(0, -1.7, 0, 2.37);
      wear.addColorStop(0, 'rgba(36, 39, 42, 0)');
      wear.addColorStop(0.27, 'rgba(36, 39, 42, 0.66)');
      wear.addColorStop(0.76, 'rgba(36, 39, 42, 0.52)');
      wear.addColorStop(1, 'rgba(36, 39, 42, 0)');
      g.strokeStyle = wear;
      for (const side of [-1, 1]) {
        for (let k = 0; k < 5; k++) {
          g.globalAlpha = 0.03 + 0.009 * i;
          g.lineWidth = 0.12 + k * 0.075;
          g.beginPath();
          g.moveTo(side * 0.77, -1.43 + 0.09 * i);
          g.quadraticCurveTo(side * 0.77, 1.47, side * 0.77 + (i - 2.5) * 0.14, 2.52);
          g.stroke();
        }
      }
      g.globalAlpha = 0.053;
      for (let j = 0; j < i * 3; j++) {
        g.beginPath();
        g.ellipse(0.22 * Math.sin(j * 3.7), -1.09 + 0.19 * Math.cos(j * i),
          0.06 + 0.03 * (j % 5), 0.04 + 0.025 * (j % 4), j, 0, 2 * Math.PI);
        g.fill();
      }
    }
    g.restore();
  }
}

// Select a vacant adjacent pair closest to a mapped walk in each lot.
// Keep the transfer side completely flush, including at its head.
export function accessPairs(ranks, paths) {
  const nearest = new Map(), sizes = new Map();
  for (const rank of ranks) {
    const { lot } = rank[0];
    sizes.set(lot, (sizes.get(lot) ?? 0) + rank.length);
  }
  for (const rank of ranks) {
    // Keep tiny courts usable. A transfer aisle takes up a whole bay.
    if (sizes.get(rank[0].lot) < 5) continue;
    for (let i = 1; i < rank.length; i++) {
      const a = rank[i - 1], b = rank[i];
      if (a.parked || b.parked) continue;
      for (const [space, strip] of [[a, b], [b, a]]) {
        const [x, z] = strip.at(0, 2.37 * strip.side);
        let best = nearest.get(strip.lot)?.distance ?? 6;
        for (const p of paths) {
          const dx = x - p.x, dz = z - p.z;
          const reach = best + p.road.width / 2;
          if (Math.abs(dx * p.v - dz * p.u) > reach) continue;
          const t = Math.max(0, Math.min(p.length, dx * p.u + dz * p.v));
          const ex = t * p.u - dx, ez = t * p.v - dz;
          // Avoid a nominally close footway behind the row across the drive.
          if ((strip.u * ez - strip.v * ex) * strip.side < 0) continue;
          const distance = Math.hypot(ex, ez) - p.road.width / 2;
          if (distance >= best) continue;
          best = distance;
          nearest.set(strip.lot, { space, strip, distance });
        }
      }
    }
  }
  const paint = new Map();
  for (const { space, strip } of nearest.values()) {
    paint.set(space, accessible);
    paint.set(strip, aisle);
  }
  return paint;
}

export class LotPaving extends Flat {
  uv = [];

  // Both rows face their drive. Reverse both local axes together
  // so the symbol stays upright and the triangles always face up.
  bay({ at, side, seed }, mark, width = 2.8, length = 4.74) {
    const cell = mark ?? (seed >>> 16) % accessible;
    const u = cell % columns, v = Math.floor(cell / columns);
    for (const [x, y] of [[0, 0], [0, 1], [1, 1], [0, 0], [1, 1], [1, 0]]) {
      const [a, b] = at((0.5 - x) * side * width, (0.5 - y) * side * length);
      this.at.push(a, 0, b);
      this.uv.push((u + (x ? 1 - margin : margin)) / columns, 1 - (v + (y ? 1 - margin : margin)) / rows);
    }
    return mark !== aisle;
  }

  geometry() {
    const g = super.geometry();
    g.attributes.uv.array.set(this.uv);
    return g;
  }
}
