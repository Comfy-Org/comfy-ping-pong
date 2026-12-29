import * as THREE from 'three';
import { paintBays } from './props/LotPaving.js';
// Shared vertex-alpha gradients on pavement below the structures.
export { groundShade } from '../../world/Materials.js';
import { standard, shared, phong, basic } from '../../world/Materials.js';

/**
 * Norfolk's surfaces, each named once. Every one of them is a shared material from
 * world/Materials.js (read its header: what's shared is read-only), so asking here twice gives the
 * same object, and a surface that's wanted in a second Norfolk file is asked for by its name here,
 * not made again there with numbers that are nearly the same.
 *
 * Day 0 is a bare canvas, in the tones of an architect's model: pale ground, dark streets, buildings
 * in a few quiet colours, and the late sun to give them their shadows.
 */

/**
 * The ground is painted, not stacked. Each flat layer lies at street or plaza level and is drawn before anything
 * else, the land first and each layer over the one before (Ground.js gives them their order), with
 * the depth test passed whatever's there already. So a street doesn't flicker against the land it's
 * on from a kilometre up, as two sheets a centimetre apart would, and what stands on the ground is
 * still drawn in front of it.
 */
const ground = (color, more = {}) => standard({ color, roughness: 1, depthFunc: THREE.AlwaysDepth, ...more });

// Graduated blue-green ceramic dots on the lower Andrews glazing.
// Keep the gaps cut out so the reflected street stays visible behind them.
let frit;
export function andrewsFrit() {
  frit ??= canvasMap(512, 512, g => {
    g.fillStyle = '#81c9ba';
    for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) {
      const x = (i + 0.5) / 12, y = (j + 0.5) / 12;
      const wave = Math.cos((x + 0.32 * y) * Math.PI * 2);
      g.beginPath();
      g.arc(x * 512, y * 512, 4 + 14 * y + 3 * wave, 0, Math.PI * 2);
      g.fill();
    }
  });
  frit.wrapS = THREE.RepeatWrapping;
  return standard({ map: frit, alphaTest: 0.42, roughness: 0.42 });
}

/** The land where the map says nothing in particular: the blocks between the streets. */
export const land = () => ground('#cfcabf');
export const asphalt = () => ground('#4b4e53');
/** The pale line of kerb down each side of a street. */
export const kerb = () => ground('#bdb8ac');
/** Car parks: asphalt that's had less traffic. */
const lotTone = '#73767a';
export const lot = () => ground(lotTone);
// Sawn joints between concrete sidewalk panels.
let slabs;
function scoredSlab() {
  slabs ??= canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = '#dbd7cd';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#b4aa9a';
    g.lineWidth = 3;
    g.strokeRect(0, 0, w, h);
    grain(g, w, h, 19);
  });
  slabs.wrapS = slabs.wrapT = THREE.RepeatWrapping;
  return slabs;
}
export const sidewalk = () => ground('#ffffff', { map: scoredSlab() });
// Broad concrete pours with baked shade through the Scope garage portal.
export const garageConcrete = () => ground('#ffffff', { map: scoredSlab(), vertexColors: true });

// The Waterside lamp walks have a red and charcoal herringbone verge.
// Each four-diagonal repeat pairs two horizontal cells, then two
// vertical ones. Wrap the cut ends with the same brick and arris.
export const PROMENADE_TILE = 3.36;
let promenade;
export function promenadeBrick() {
  if (!promenade) {
    promenade = canvasMap(1024, 1024, (g, w, h) => {
      g.fillStyle = '#694e45';
      g.fillRect(0, 0, w, h);
      const pavers = ['#a96149', '#ae7055', '#9c5846', '#b77a61', '#945946',
        '#ae6952', '#996048', '#ad7257', '#776860', '#776159', '#8f6c5c'];
      let seed = 71;
      for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) {
        if ((i + j) % 2) continue;
        const across = (i + j) % 4 === 0;
        const dx = across ? 64 : 32, dy = across ? 32 : 64;
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const fill = pavers[seed % pavers.length];
        const lay = (x, y) => {
          g.fillStyle = fill;
          g.fillRect(x + 1, y + 1, dx - 2, dy - 2);
          g.fillStyle = '#e3d3bb8c';
          g.fillRect(x + 1, y + 1, dx - 2, 1);
          g.fillRect(x + 1, y + 2, 1, dy - 3);
          g.fillStyle = '#49393688';
          g.fillRect(x + 1, y + dy - 2, dx - 2, 1);
          g.fillRect(x + dx - 2, y + 1, 1, dy - 3);
        };
        lay(i * 32, j * 32);
        if (across && i === 31) lay(-32, j * 32);
        if (!across && j === 31) lay(i * 32, -32);
      }
      grain(g, w, h, 39);
    });
    promenade.wrapS = promenade.wrapT = THREE.RepeatWrapping;
    promenade.anisotropy = 8;
  }
  return ground('#ffffff', { map: promenade });
}

// One bay of the downtown walks. Brick soldiers run across the two
// edges, with a narrow granite stripe inside each band. UVs follow the
// walk, so the expansion joints stay square even at the gradual bends.
let avenueSlab;
export function avenuePaving() {
  if (!avenueSlab) {
    avenueSlab = canvasMap(1024, 1024, (g, w, h) => {
      // A smooth trowelled margin around a transverse broom finish.
      const border = h / 8;
      g.fillStyle = '#dbd7cd';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#cfc9bb';
      g.fillRect(31, border + 27, w - 62, h - 2 * border - 54);
      for (let i = 31; i < w - 31; i += 2) {
        g.fillStyle = i % 3 ? '#eae1d443' : '#b4aa9a36';
        const gap = 14 + Math.round(12 * Math.sin(i * 0.93));
        g.fillRect(i, border + 27 + gap, 1, h - 2 * (border + 27 + gap));
      }
      // Keep a fine dark cut and a pale arris in the mip levels
      // where the physical bevel is narrower than a screen pixel.
      for (const [inset, tone, size] of [[3, '#868786', 6], [9, '#f1ede3', 5], [29, '#b4aa9a', 3]]) {
        g.lineWidth = size;
        g.strokeStyle = tone;
        g.strokeRect(inset, border + inset, w - 2 * inset, h - 2 * (border + inset));
      }
      for (let i = 0; i < 5200; i++) {
        const x = (i * 137.17) % w, y = (i * i * 0.327 + i * 71) % h;
        g.fillStyle = i % 3 ? '#86878640' : '#f1ede3a0';
        g.fillRect(x, y, 1 + i % 3, 1.6);
      }

      // Reuse the same brick course across the wider movement joints.
      for (const y of [0, h - border]) {
        g.fillStyle = '#555657';
        g.fillRect(0, y, w, border);
        g.fillStyle = '#868786';
        for (const v of [2, border - 13]) g.fillRect(0, y + v, w, 11);
        g.fillStyle = '#694e45';
        g.fillRect(0, y + 15, w, border - 30);
        for (let i = 0; i < 20; i++) {
          const x = Math.round(i * w / 20);
          g.fillStyle = clay[(i * 7 + Math.floor(i / 3) + y) % clay.length];
          g.fillRect(x + 2, y + 17, 48, border - 34);
          g.fillStyle = '#e3d3bb8c';
          g.fillRect(x + 2, y + 17, 2, border - 34);
          g.fillRect(x + 2, y + 17, 48, 2);
          g.fillStyle = '#694e4566';
          g.fillRect(x + 48, y + 19, 2, border - 36);
          g.fillRect(x + 4, y + border - 19, 46, 2);
        }
      }
      grain(g, w, h, 32);
    });
    avenueSlab.wrapS = THREE.RepeatWrapping;
    avenueSlab.anisotropy = 8;
  }
  return ground('#ffffff', { map: avenueSlab, vertexColors: true });
}

// Raised light rail platforms share the downtown walk atlas. Their
// sloping flags use normal depth testing above the street layers.
export const stationPaving = () => standard({
  map: avenuePaving().map, vertexColors: true, roughness: 0.93,
}, 'instanced');

/** Light concrete units at the outside edge of the Brambleton walk. */
export const avenueKerb = () => standard({ color: '#cfc9bb', roughness: 0.9 }, 'instanced');

/** Dark cast iron with machined edges and bronze collars along Brambleton. */
export const walkMetal = () => standard({ vertexColors: true, roughness: 0.51, metalness: 0.22 }, 'instanced');

/** Signal lenses on the mast arms across the main approaches. */
export const stopLens = () => basic({ color: '#ff4938' });
export const amberLens = () => basic({ color: '#ffb33b' });
export const goLens = () => basic({ color: '#42efae' });

// Satin composite sheets on the transit vaults. Each UV cell is a panel,
// with a recessed gasket and a narrow rolled lip catching the light.
let transitSheet;
export function transitAluminium() {
  if (!transitSheet) {
    transitSheet = canvasMap(256, 256, (g, w, h) => {
      g.fillStyle = FRONTAGE.windows[1];
      g.fillRect(0, 0, w, h);
      g.fillStyle = FRONTAGE.paint[0];
      g.fillRect(1, 1, w - 2, h - 2);
      const wash = g.createLinearGradient(0, 0, 75, h);
      wash.addColorStop(0, '#cad2d5');
      wash.addColorStop(.5, '#e0e4e3');
      wash.addColorStop(1, '#d2d8da');
      g.fillStyle = wash;
      g.fillRect(3, 3, w - 5, h - 5);
    });
    transitSheet.wrapS = transitSheet.wrapT = THREE.RepeatWrapping;
  }
  return phong({ map: transitSheet, vertexColors: true, specular: FRONTAGE.silver, shininess: 42 });
}

/** Street-probe reflections on clear cabin glass and the bus's smoked window band. */
export function trafficFinishes(envMap) {
  const glass = phong({ color: '#52616a', transparent: true, opacity: 0.58, depthWrite: false,
    envMap, combine: THREE.MixOperation, reflectivity: 0.43, shininess: 96 });
  const busGlass = phong({ color: '#26343d', envMap, combine: THREE.MixOperation, reflectivity: 0.38 });
  return { envMap, paints: new Map(), glass, tintedGlass: glass, busGlass };
}
/** White pedestrian silhouette in the hooded signal head. */
export const walkLens = () => basic({ color: '#fffaf0' });
/** The bars of a crossing. */
const marking = '#efeee8';
export const paint = () => ground(marking);
export const lawn = () => ground('#93a777');
export const park = () => ground('#85a06b');
export const water = () => ground('#6c9cc0', { roughness: 0.35 });

// Glazed blue mosaic in the flush pool outline opposite Scope.
let courtTiles;
export function poolMosaic() {
  if (!courtTiles) {
    courtTiles = canvasMap(256, 256, (g, w, h) => {
      g.fillStyle = '#b9c9cc';
      g.fillRect(0, 0, w, h);
      const blues = ['#42acba', '#59bfca', '#54b7c2', '#4bb3bf'];
      for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
        g.fillStyle = blues[(i * 3 + j + (i * j >> 2)) % blues.length];
        g.fillRect(i * 16, j * 16, 15, 15);
      }
      grain(g, w, h, 12);
    });
    courtTiles.wrapS = courtTiles.wrapT = THREE.RepeatWrapping;
    courtTiles.anisotropy = 8;
  }
  return ground('#ffffff', { map: courtTiles, roughness: 0.31 });
}

/** Deterministic aggregate and weathering for the local masonry textures. */
function grain(g, w, h, amplitude, pixels = g.getImageData(0, 0, w, h)) {
  let seed = 1971;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = amplitude * (seed / 4294967296 - 0.5);
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
  }
  g.putImageData(pixels, 0, 0);
}

// Worn granite setts on West Freemason. Stagger the courses, wrapping
// the first stone across the repeat so there is no continuous seam.
let setts;
export function freemasonStone() {
  if (!setts) {
    setts = canvasMap(512, 512, (g, w, h) => {
      const colors = ['#827d77', '#968d82', '#716f70', '#908a83', '#777574', '#897d70', '#777a7c'];
      g.fillStyle = '#474546';
      g.fillRect(0, 0, w, h);
      for (let row = 0; row < 20; row++) {
        const count = 11 + row % 3, pitch = w / count, height = h / 20;
        const cut = i => pitch * (i - 0.5 * (row % 2) + 0.13 * Math.sin(row + i * 8 * Math.PI / count));
        for (let i = -1; i <= count; i++) {
          const seed = (i + count) % count + row * 31;
          const x = cut(i) + 1, y = row * height + 1, span = cut(i + 1) - cut(i) - 2;
          for (const [dy, color] of [[1, '#373535'], [-1, '#bcb3a8'], [0, colors[(seed * 37 + row * row) % colors.length]]]) {
            g.fillStyle = color;
            g.beginPath();
            g.roundRect(x, y + dy, span, height - 2.6, 3 + seed % 5);
            g.fill();
          }
        }
      }
      grain(g, w, h, 58);
    });
    setts.wrapS = setts.wrapT = THREE.RepeatWrapping;
    setts.rotation = -0.45;
  }
  return ground('#ffffff', { map: setts });
}

// Short grass interspersed with warm, dry patches. Interpolate
// wrapped samples so neither the large washes nor the fine tufts
// leave a straight seam across the Green.
let turf;
export function greenTurf() {
  if (turf) return ground('#ffffff', { map: turf });
  turf = canvasMap(1024, 1024, (g, w, h) => {
    let seed = 1971;
    const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const field = new Float32Array(w * h);
    for (const [n, strength] of [[4, 0.52], [8, 0.29], [32, 0.18], [128, 0.14], [512, 0.17]]) {
      const samples = Float32Array.from({ length: n * n }, random);
      const step = w / n;
      for (let y = 0; y < h; y++) {
        const row = Math.floor(y / step) * n, next = (row + n) % samples.length;
        const v = (y % step) / step;
        for (let x = 0; x < w; x++) {
          const i = Math.floor(x / step), j = (i + 1) % n, u = (x % step) / step;
          field[y * w + x] += strength * ((samples[row + i] * (1 - u) + samples[row + j] * u) * (1 - v)
            + (samples[next + i] * (1 - u) + samples[next + j] * u) * v - 0.5);
        }
      }
    }
    const pixels = g.createImageData(w, h);
    for (let i = 0; i < field.length; i++) {
      const light = (random() - 0.5) * 48;
      pixels.data[i * 4] = 145 + field[i] * 122 + light;
      pixels.data[i * 4 + 1] = 170 + field[i] * 71 + light;
      pixels.data[i * 4 + 2] = 85 + field[i] * 34 + light;
      pixels.data[i * 4 + 3] = 255;
    }
    g.putImageData(pixels, 0, 0);
  });
  // A single field spans the lawn; keep the large patches from
  // repeating between the two diagonal paths.
  turf.repeat.setScalar(1 / 3);
  turf.wrapS = turf.wrapT = THREE.RepeatWrapping;
  return ground('#ffffff', { map: turf });
}

/** Cooler turf under the riverside canopy, sharing the open lawn's grass field. */
export const riverTurf = () => ground('#c3e4d5', { map: greenTurf().map });

// Broad mower passes fade into the darker grass beneath the loop trees.
// Centre one 120 m tile on Town Point so no seam crosses the field.
let festivalGrass;
export function festivalTurf() {
  if (!festivalGrass) {
    festivalGrass = canvasMap(1024, 1024, (g, w, h) => {
      g.drawImage(greenTurf().map.image, 0, 0);
      g.translate(w / 2, h / 2);
      g.rotate(Math.PI / 8);
      for (let i = -24; i < 24; i++) {
        g.fillStyle = i % 2 ? 'rgba(255,243,167,0.075)' : 'rgba(36,85,51,0.07)';
        g.fillRect(i * 32, -h, 32, h * 2);
      }
      const shade = g.createRadialGradient(0, 0, 245, 0, 0, 445);
      shade.addColorStop(0, 'rgba(41,93,67,0)');
      shade.addColorStop(1, 'rgba(41,93,67,0.34)');
      g.fillStyle = shade;
      g.fillRect(-w, -h, w * 2, h * 2);
    });
    festivalGrass.offset.set(0.5 + 373 / 120, 0.5 - 958 / 120);
    festivalGrass.wrapS = festivalGrass.wrapT = THREE.RepeatWrapping;
  }
  return ground('#ffffff', { map: festivalGrass });
}

// A single lawn-sized field at MacArthur. Sun-bleached areas
// between the paths fade into a greener, cooler central grove.
// Work on a separate canvas so the avenue verges retain their palette.
let plazaGrass;
export function plazaTurf() {
  if (plazaGrass) return ground('#ffffff', { map: plazaGrass });
  plazaGrass = canvasMap(1024, 1024, (g, w, h) => {
    g.drawImage(greenTurf().map.image, 0, 0);
    const pixels = g.getImageData(0, 0, w, h);
    const data = pixels.data;
    for (let j = 0; j < h; j++) {
      const dz = (0.5 - j / h) * 96;
      for (let i = 0; i < w; i++) {
        const dx = (i / w - 0.5) * 96;
        const n = 4 * (j * w + i);
        const sun = Math.min(1, (dx * dx + dz * dz) / 1050);
        const wash = sun * Math.max(0, Math.min(1, (data[n] - 90) / 98));
        const stripe = Math.sin((dx + 0.24 * dz) * 1.52) * 3;
        data[n] += wash * 44 + stripe;
        data[n + 1] += wash * 10 + stripe;
        data[n + 2] -= wash * 7;
      }
    }
    g.putImageData(pixels, 0, 0);
  });
  // Centre the texture on the roundel, keeping the seam outside the grass.
  plazaGrass.offset.set(0.5 + 33.1 / 96, 0.5 - 326.17 / 96);
  plazaGrass.wrapS = plazaGrass.wrapT = THREE.RepeatWrapping;
  return ground('#ffffff', { map: plazaGrass });
}

// Fine aggregate in the dark paths and paved event apron.
export const GREEN_STONE = '#85807a';
let pathStone;
export function greenAggregate() {
  pathStone ??= canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = GREEN_STONE;
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 47);
  });
  pathStone.wrapS = pathStone.wrapT = THREE.RepeatWrapping;
  return ground('#ffffff', { map: pathStone, vertexColors: true });
}

// Large, staggered granite flags on the two event terraces.
let greenSlabs;
export function greenFlags() {
  greenSlabs ??= canvasMap(512, 512, (g, w, h) => {
    const tones = ['#a49b91', '#a99f92', '#a69d94', '#afa69a', '#aba397'];
    g.fillStyle = '#71695f';
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) {
      const y = Math.round(h * j / 6);
      for (let i = -1; i < 3; i++) {
        const x = Math.round((i + (j % 2) / 2) * w / 3);
        g.fillStyle = tones[((i + 3) % 3 * 3 + 2 * j + j * j) % tones.length];
        g.fillRect(x + 1, y + 1, 169, 83);
        g.fillStyle = '#d5cbbd';
        g.fillRect(x + 1, y + 1, 169, 1);
      }
    }
    grain(g, w, h, 32);
  });
  greenSlabs.wrapS = greenSlabs.wrapT = THREE.RepeatWrapping;
  return ground('#ffffff', { map: greenSlabs });
}

/** Long pitch of the interlocking clay pavers on the plaza and stair landings. */
export const PAVER = 0.22;
// Files across a repeat, courses along it and shoulder as a fraction of pitch.
export const PLAZA_BOND = { files: 22, rows: 16, shoulder: 5 / 32 };
const clay = ['#ad8166', '#bf9175', '#ae8069', '#b88b71', '#c4997d', '#b88d76'];
// Dusty rose and buff pavers across the Scope terrace.
const plazaClay = ['#a88172', '#b18c7d', '#a48376', '#b99481', '#aa887b', '#ae8677'];
let paving;
function plazaBrick() {
  if (!paving) {
    paving = canvasMap(1024, 1024, (g, w, h) => {
      // Work at twice the resolution of the setting-out grid. Preserve
      // the pitch where the raised landings meet the flat brickwork.
      const grid = 512;
      g.scale(w / grid, h / grid);
      g.fillStyle = '#594641';
      g.fillRect(0, 0, grid, grid);
      // Half a course of stagger puts the projecting shoulders into
      // the next file's waist. Repeat the same cut units across each
      // tile edge, including the half bricks at the ends of odd files.
      const { files, rows, shoulder } = PLAZA_BOND;
      const pitch = grid / files, step = grid / rows, ear = step * shoulder;
      const waist = pitch - ear;
      const tile = [[0, 0], [waist, 0], [waist, 5.5], [pitch, 10.5],
        [pitch, 21.5], [waist, 26.5], [waist, step], [0, step],
        [0, 26.5], [-ear, 21.5], [-ear, 10.5], [0, 5.5]];
      g.lineJoin = 'round';
      let seed = 1971;
      for (let i = 0; i < files; i++) for (let j = 0; j < rows; j++) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        const x = i * pitch, y = (j + (i % 2) * 0.5) * step;
        const clayTone = plazaClay[Math.floor(seed / 4294967296 * plazaClay.length)];
        // Repeat the bevel too, including strokes straddling a tile edge.
        const across = !i ? [x, grid] : i === files - 1 ? [x, x - grid] : [x];
        const down = !y ? [y, grid] : j === rows - 1 ? [y, y - grid] : [y];
        for (const u of across) for (const v of down) {
          g.beginPath();
          for (const [dx, dy] of tile) g.lineTo(u + dx, v + dy);
          g.closePath();
          g.fillStyle = clayTone;
          g.fill();
          // Round the arrises into the packed joint. Keep the broad
          // bevel lighter than the narrow recess down its centre.
          g.lineWidth = 2.8;
          g.strokeStyle = '#694e4559';
          g.stroke();
          g.lineWidth = 1.54;
          g.strokeStyle = '#694e4599';
          g.stroke();
          g.lineWidth = 0.88;
          g.strokeStyle = '#594641b0';
          g.stroke();
          g.beginPath();
          for (const [dx, dy] of tile.slice(6)) g.lineTo(u + dx + 0.9, v + dy);
          g.lineTo(u + 0.9, v + 0.9);
          g.lineTo(u + waist, v + 0.9);
          g.lineWidth = 0.72;
          g.strokeStyle = '#e3d3bb99';
          g.stroke();
          // Small exposed grains in the worn centre, with the same
          // flecks on the two halves of a brick split by the repeat.
          let fleck = seed;
          for (let k = 0; k < 27; k++) {
            fleck = (Math.imul(fleck, 1664525) + 1013904223) >>> 0;
            g.fillStyle = k % 3 ? '#694e4559' : '#e3d3bb77';
            const dx = 1 + (fleck & 255) / 255 * (waist - 3);
            const dy = 1 + ((fleck >>> 8) & 255) / 255 * (step - 3);
            g.fillRect(u + dx, v + dy, 0.5 + (fleck >>> 24) / 330, 0.74);
          }
        }
      }
      grain(g, w, h, 36);
    });
    paving.wrapS = paving.wrapT = THREE.RepeatWrapping;
    paving.anisotropy = 8;
  }
  // Use the same packed joints for relief on the terrace and on the
  // raised paving so the bevels meet at the pool step and landings.
  return { map: paving, bumpMap: paving, bumpScale: 0.005 };
}
export const plaza = () => ground('#ffffff', plazaBrick());
/** The clay border continues from the flat plaza onto the raised pool apron. */
const poolClay = '#d6b9a4';
export const terraceBrick = () => ground(poolClay, plazaBrick());
export const poolApron = () => standard({ color: poolClay, ...plazaBrick(), roughness: 1 });
/** Honed precast sections, with one recessed joint per slab. */
let precast;
function precastMap() {
  precast ??= canvasMap(512, 256, (g, w, h) => {
    g.fillStyle = '#e3d3bb';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#555657';
    g.fillRect(0, 0, 4, h);
    g.fillStyle = '#f1ede3';
    g.fillRect(4, 0, 3, h);
    grain(g, w, h, 37);
  });
  precast.wrapS = THREE.RepeatWrapping;
  precast.anisotropy = 8;
  return precast;
}
export const terraceStone = () => standard({ map: precastMap(), roughness: 0.87 });
/** Warm aggregate on the plaza seat walls. */
export function poolFascia() {
  return standard({ color: FRONTAGE.stone, map: precastMap(), roughness: 0.87 });
}
/** Exposed chips on the deep pool rim. The geometry carries the warmer
 * face tint and the damp band on the inside of the basin. */
let rimAggregate;
export function poolRim() {
  if (!rimAggregate) {
    rimAggregate = canvasMap(512, 512, (g, w, h) => {
      g.fillStyle = '#e3d3bb';
      g.fillRect(0, 0, w, h);
      let seed = 1971;
      const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      for (const tone of ['#8a8175', '#b4aa9a', '#f1ede3']) {
        g.fillStyle = tone;
        g.beginPath();
        for (let i = 0; i < 4600; i++) {
          const x = random() * w, y = random() * h, r = 0.55 + random() * 1.55;
          g.moveTo(x - r, y);
          g.lineTo(x, y - r);
          g.lineTo(x + r, y - 0.4 * r);
          g.lineTo(x + random() * r, y + r);
          g.closePath();
        }
        g.fill();
      }
      grain(g, w, h, 46);
    });
    rimAggregate.wrapS = rimAggregate.wrapT = THREE.RepeatWrapping;
    rimAggregate.anisotropy = 8;
  }
  return standard({ map: rimAggregate, bumpMap: rimAggregate, bumpScale: 0.004, roughness: 0.87, vertexColors: true });
}
/** Raised stair landings share the plaza brick but take a normal depth test. */
export const landingBrick = () => standard({ ...plazaBrick(), roughness: 1 });

// Broad, pale concrete flags at the Monticello entrance. The same
// warm aggregate runs through the landings and the nosings below.
let stairFlags;
export function landingStone() {
  stairFlags ??= canvasMap(512, 512, (g, w, h) => {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * w / 2, y = j * h / 2;
      g.fillStyle = '#8a8175';
      g.fillRect(x, y, w / 2, h / 2);
      g.fillStyle = '#f1ede3';
      g.fillRect(x + 2, y + 2, w / 2 - 2, h / 2 - 2);
      g.fillStyle = ['#dbd7cd', '#d5d1c7', '#d9d3c8', '#d3cec4'][i + j * 2];
      g.fillRect(x + 4, y + 4, w / 2 - 5, h / 2 - 5);
    }
    grain(g, w, h, 37);
  });
  stairFlags.wrapS = stairFlags.wrapT = THREE.RepeatWrapping;
  return standard({ map: stairFlags, roughness: 0.9 });
}

/** A sawn slab from back to front, wrapping over the bullnose and down the
 * recessed riser. The section in Podium.js uses these same fractions. */
let stairSlab;
export function stairStone() {
  if (!stairSlab) {
    stairSlab = canvasMap(512, 256, (g, w, h) => {
      const finish = g.createLinearGradient(0, 0, 0, h);
      for (const [at, color] of [
        [0, '#a99d8d'], [0.09, '#cfc9bb'], [0.59, '#dbd7cd'],
        [0.63, '#f1ede3'], [0.72, '#e3d3bb'], [0.76, '#555657'],
        [0.82, '#8a7152'], [0.92, '#bdb8ac'], [1, '#a99d8d'],
      ]) finish.addColorStop(at, color);
      g.fillStyle = finish;
      g.fillRect(0, 0, w, h);
      // Flush traction strip and a narrow control joint between adjacent slabs.
      g.fillStyle = '#555657';
      g.fillRect(0, 0.47 * h, w, 0.054 * h);
      g.fillRect(0, 0, 3, h);
      g.fillStyle = '#f1ede3';
      g.fillRect(3, 0, 1, h);
      grain(g, w, h, 38);
    });
    stairSlab.wrapS = THREE.RepeatWrapping;
    stairSlab.anisotropy = 8;
  }
  return standard({ map: stairSlab, roughness: 0.87 });
}

/**
 * Every building that's only a footprint drawn up to its height: one material, with each
 * building's tone at its corners (TONES). Set a hair back from where it is, so its own outline is
 * drawn cleanly over it.
 */
export const massing = () => standard({ vertexColors: true, roughness: 0.93, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
/** The outline of a building: its roof line, its corners, its foot. */
export const outline = () => shared(THREE.LineBasicMaterial, { color: '#57534b' });

/** A building's tone, by what it is. (The landmarks have their own: below.) */
export const TONES = {
  residential: ['#e6dccb', '#e0d4c2', '#eae2d4'],
  apartments: ['#dccfbd', '#d6cab9'],
  commercial: ['#dedbd3', '#d5d3cc', '#e4e1da'],
  retail: ['#e0d9cc'],
  parking: ['#c4c2bc'],
  civic: ['#e3dccd', '#dad3c4'],
  plain: ['#dcd8cf', '#d4d0c7', '#e3dfd6'],
};

// The landmarks: Norfolk Scope's arena and Chrysler Hall, both of the same pale concrete.
let aggregate;
export function concrete() {
  aggregate ??= canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = '#e3d3bb';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 29);
  });
  return standard({ map: aggregate, roughness: 0.86 });
}
/** Concrete in shade: the underside of the dome's rim, the reveal behind a colonnade. */
export const concreteDeep = () => standard({ color: '#cfc9bb', roughness: 0.9 });
/** Pale capstones along the edges of the podium and roofs. */
export const coping = () => standard({ color: '#f1ede3', roughness: 0.8 });
/** Clean buff concrete. Subtle pour variation at full scale and a finer
 * bump pattern for the bearing faces a walker passes close to. */
let formwork;
export function castStone() {
  if (!formwork) {
    formwork = canvasMap(512, 1024, (g, w, h) => {
      // Long form boards, with lightly eased edges and a few fine
      // streaks from the wood. No stains or painted markings.
      g.fillStyle = '#e3d3bb';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 32) {
        g.fillStyle = 'rgba(151,130,105,' + (0.058 + 0.04 * Math.cos(x * 0.53)) + ')';
        g.fillRect(x, 0, 32, h);
        g.fillStyle = '#8e776444';
        g.fillRect(x, 0, 1.4, h);
        g.fillStyle = '#f1ede3a0';
        g.fillRect(x + 1.4, 0, 1, h);
        for (let i = 0; i < 9; i++) {
          g.fillStyle = '#8e776411';
          g.fillRect(x + 3 + (17 * i + x) % 28, (91 * i + x * 3) % h, 1, 190);
        }
      }
      grain(g, w, h, 36);
    });
    formwork.wrapS = formwork.wrapT = THREE.RepeatWrapping;
    formwork.anisotropy = 8;
  }
  return standard({ map: formwork, bumpMap: formwork, bumpScale: 0.01, roughness: 0.83, vertexColors: true });
}
// The inclined forks at Scope have deeper board impressions than
// the rim. Pick up the same grain, with fine transverse butt joints.
let forkBoards;
export function arenaFormwork() {
  if (!forkBoards) {
    const boards = castStone().map.image;
    forkBoards = canvasMap(boards.width, boards.height, (g, w, h) => {
      g.drawImage(boards, 0, 0);
      // Alternate the dark recesses with the paler raised edges
      // left by adjacent boards, keeping the original aggregate.
      for (let x = 0; x < w; x += 32) {
        const raised = x % 64 !== 0;
        g.fillStyle = raised ? '#e3d3bb88' : '#57534b68';
        g.fillRect(x, 0, 1.5, h);
        g.fillStyle = raised ? '#f1ede3d0' : '#f1ede380';
        g.fillRect(x + 1.5, 0, 1.25, h);
      }
      g.fillStyle = '#57534b66';
      g.fillRect(0, h / 2, w, 1.5);
      g.fillStyle = '#f1ede3a0';
      g.fillRect(0, h / 2 + 1.5, w, 1);
    });
    forkBoards.wrapS = forkBoards.wrapT = THREE.RepeatWrapping;
    forkBoards.anisotropy = 8;
  }
  return standard({ map: forkBoards, bumpMap: forkBoards, bumpScale: 0.01, roughness: 0.86, vertexColors: true });
}
// The foam coating runs continuously over the shell. Break up the
// sheen at the scale of a spray pass, without a grid of panel joints.
let shell;
export function domeSkin() {
  if (!shell) {
    shell = canvasMap(3072, 1024, (g, w, h) => {
      const finish = g.createLinearGradient(0, 0, 0, h);
      finish.addColorStop(0, '#c6b5a4');
      finish.addColorStop(0.06, '#d2c0ac');
      finish.addColorStop(0.57, '#bdaa96');
      finish.addColorStop(0.96, '#b6a290');
      finish.addColorStop(1, '#998776');
      g.fillStyle = finish;
      g.fillRect(0, 0, w, h);
      // Broad fields of coating run up the slope between the forks.
      // Stagger the ends of successive lifts and feather the overlap
      // so the shell reads as one surface even in grazing light.
      for (let row = 0; row < 8; row++) {
        const sectors = 12 + row * 6;
        const pitch = w / sectors;
        for (let j = -1; j <= sectors; j++) {
          const i = (j + sectors) % sectors;
          const phase = i * 31.07 + row * 11.26;
          const u = (j + 0.5 + 0.29 * Math.sin(row * 3.7)) * pitch;
          const y = h * (row + 0.5 + 0.15 * Math.cos(phase)) / 8;
          const level = Math.sin(phase * 4.16) * Math.cos(i * 0.43 + row);
          const tint = level < 0 ? '#65594f' : '#fff3df';
          g.save();
          g.translate(u, y);
          g.scale(pitch * 0.86, h * 0.114);
          const coat = g.createRadialGradient(0, 0, 0.26, 0, 0, 1);
          coat.addColorStop(0, tint);
          coat.addColorStop(1, tint + '00');
          g.globalAlpha = 0.095 * Math.abs(level);
          g.fillStyle = coat;
          g.fillRect(-1, -1, 2, 2);
          g.restore();
        }
      }
      // Broken, overlapping swaths of foam, most visible around the
      // crown. Follow the local circumference so the patches keep
      // their scale as the radius falls. Blend across the UV seam.
      for (let row = 0; row < 32; row++) {
        const v = (row + 0.5) / 32;
        const count = Math.round(95 * Math.sin(0.068 + 0.594 * v));
        const pitch = w / count;
        for (let j = -1; j <= count; j++) {
          const i = (j + count) % count;
          const phase = i * 3.76 + row * 5.83;
          const x = (j + 0.5 + 0.37 * Math.sin(row * 6.7)) * pitch;
          const y = v * h + 13 * Math.cos(phase);
          const level = Math.sin(phase * 2.38) * Math.cos(phase + row);
          const tint = level > 0 ? '#fff2db' : '#695b51';
          g.save();
          g.translate(x, y);
          g.scale(pitch * (0.63 + 0.26 * Math.sin(phase)), 17 + 6 * Math.cos(phase));
          const coat = g.createRadialGradient(0, 0, 0.48, 0, 0, 1);
          coat.addColorStop(0, tint);
          coat.addColorStop(1, tint + '00');
          g.globalAlpha = Math.abs(level) * (level < 0 ? 0.062 : 0.09 + 0.13 * Math.exp(-9 * v));
          g.fillStyle = coat;
          g.fillRect(-1, -1, 2, 2);
          g.restore();
        }
      }
      // Pale repairs below the lantern follow the pitch in small groups.
      // Keep the strips roughly the same physical width as the shell
      // flares. Carry any group crossing the longitude seam onto both ends.
      for (let row = 0; row < 11; row++) {
        const v = (row + 0.5) / 11;
        const count = Math.round(7 + 32 * v), pitch = w / count;
        for (let j = -1; j < count; j++) {
          const phase = (j + count) % count * 17.47 + row * 2.87;
          const level = Math.cos(phase) * Math.sin(phase * 3.17);
          if (Math.abs(level) < 0.32 + v * 0.38) continue;
          const start = (j + 0.45 + 0.26 * Math.cos(phase * 4)) * pitch;
          const y = h * v + 28 * Math.sin(phase * 2);
          const width = pitch * (0.14 + 0.047 * Math.sin(phase));
          const tint = level > 0 ? '#fff3df' : '#65594f';
          for (let k = 0; k < 3; k++) {
            const x = start + k * width;
            const top = y - 29 + 9 * Math.sin(phase + k);
            const end = y + 27 + 16 * Math.cos(phase * 2.1 + k);
            const coat = g.createLinearGradient(x, top, x, end);
            coat.addColorStop(0, tint + '00');
            coat.addColorStop(0.12, tint);
            coat.addColorStop(0.88, tint);
            coat.addColorStop(1, tint + '00');
            g.fillStyle = coat;
            g.globalAlpha = (level > 0 ? 0.46 : 0.13) * Math.abs(level) *
              (1 - v * v) * (0.76 + 0.24 * Math.sin(phase * 5 + k * 3));
            g.fillRect(x, top, width * 0.96, end - top);
          }
        }
      }
      // Slim, interrupted laps run downslope above the concrete forks.
      // Leave the rolled gutter and the lantern skirt clear.
      const pitch = w / 24;
      for (let j = 0; j < 24; j++) {
        const x = (j + 0.5) * pitch;
        const lap = g.createLinearGradient(x - 7, 0, x + 7, 0);
        lap.addColorStop(0, '#fff3df00');
        lap.addColorStop(0.36, '#fff3df');
        lap.addColorStop(0.63, '#65594f');
        lap.addColorStop(1, '#65594f00');
        g.fillStyle = lap;
        for (let k = 0; k < 5; k++) {
          const phase = j * 3.27 + k * 7.32;
          g.globalAlpha = 0.058 + 0.046 * Math.cos(phase);
          g.fillRect(x - 7, 85 + k * 182 + 15 * Math.sin(phase), 14, 165 + 18 * Math.cos(phase));
        }
      }
      // Shallow concentric lifts show in raking light. Vary the gap
      // between sweeps, and fade the lap at the end of each spray run.
      // Shorter courses near the vent need fewer runs around the ring.
      for (let y = 0; y < h; ) {
        const height = 11 + 4 * Math.cos(0.34 * y);
        const sectors = Math.round(16 + 110 * y / h);
        const pitch = w / sectors;
        const offset = 0.5 + 0.45 * Math.cos(y);
        for (let j = -1; j < sectors; j++) {
          const i = (j + sectors) % sectors;
          const phase = i * 17.74 + y * 2.31;
          const x = (j + offset) * pitch;
          const value = Math.sin(phase) * Math.cos(phase * 0.41);
          const swath = g.createLinearGradient(x, 0, x + pitch, 0);
          const tint = value > 0 ? '#fff3df' : '#65594f';
          swath.addColorStop(0, tint + '00');
          swath.addColorStop(0.08, tint);
          swath.addColorStop(0.87, tint);
          swath.addColorStop(1, tint + '00');
          g.fillStyle = swath;
          g.globalAlpha = (0.15 - 0.068 * y / h) * Math.abs(value);
          const drift = 3 * Math.sin(phase * 0.72);
          g.fillRect(x, y - 2 + drift, pitch, height + 4 - drift);
        }
        y += height;
      }
      // Follow the circumference with uneven overlaps in the roof
      // coating. Close each pass at its starting height across the
      // longitude seam and let it fade into the next one.
      for (let y = 9; y < h; y += 8 + 2 * Math.sin(y)) {
        const strength = (0.024 + 0.045 * y / h) * (0.68 + 0.32 * Math.sin(y * 2.3));
        for (const side of [-1, 1]) {
          g.beginPath();
          for (let j = 0; j <= 192; j++) {
            const a = j * Math.PI / 96;
            const drift = 2.4 * Math.sin(5 * a + y * 0.015) + 1.2 * Math.sin(19 * a + y);
            g.lineTo(w * j / 192, y + drift + side * 1.21);
          }
          g.globalAlpha = strength;
          g.strokeStyle = side > 0 ? '#ffefd5' : '#634c3e';
          g.lineWidth = side > 0 ? 1.9 : 2.8;
          g.stroke();
        }
      }
      g.globalAlpha = 1;
      grain(g, w, h, 21);
    });
    shell.wrapS = THREE.RepeatWrapping;
    shell.anisotropy = 8;
  }
  return standard({ map: shell, bumpMap: shell, bumpScale: 0.012, roughness: 0.86, vertexColors: true });
}
/** Buff fluted fascia on the retaining walls and planter faces. */
let flutes;
export function ribbed() {
  flutes ??= canvasMap(512, 128, (g, w, h) => {
    g.fillStyle = '#c4b097';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 8) {
      g.fillStyle = '#978269'; g.fillRect(i, 0, 2, h);
      g.fillStyle = '#d6c6ac'; g.fillRect(i + 2, 0, 1, h);
    }
    grain(g, w, h, 36);
  });
  return standard({ map: flutes, roughness: 0.98 });
}

// What grows.
export const bark = () => standard({ color: '#6d5a48', roughness: 0.95 }, 'instanced');
// Broken vertical ridges on the street trees, visible through the guards.
let ridges;
export function avenueBark() {
  ridges ??= canvasMap(256, 512, (g, w, h) => {
    g.fillStyle = '#6d5a48';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 540; i++) {
      const x = i * 97 % w, y = i * 157 % h;
      const lean = Math.sin(i * 7.1) * 6, length = 14 + i * 47 % 86;
      g.lineWidth = 1 + i % 5;
      g.strokeStyle = i % 3 ? '#33292358' : '#dbceaa66';
      for (const t of [y, y - h]) {
        g.beginPath();
        g.moveTo(x, t);
        g.lineTo(x + lean, t + length * 0.56);
        g.lineTo(x + lean * 0.75, t + length);
        g.stroke();
      }
    }
    grain(g, w, h, 32);
  });
  ridges.wrapS = ridges.wrapT = THREE.RepeatWrapping;
  return standard({ map: ridges, bumpMap: ridges, bumpScale: 0.014, roughness: 0.95 }, 'instanced');
}

// Monticello's cast bowls, dark mulch and two-sided border foliage.
// Reuse the canopy greens and warm flag colours for the planting.
export const planterFinish = () => standard({ vertexColors: true, roughness: 1, side: THREE.DoubleSide });
export const leafTints = ['#527647', '#628b51', '#4a7845', '#74954d', '#3a653f'];

// Overlapping sprays of leaves break up both the silhouette and the
// light on the crown. Wrap clusters over the UV seam before mipmapping.
function leafSprays(sprays) {
  const canopy = canvasMap(512, 256, (g, w, h) => {
    let seed = 701;
    const random = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    const tints = leafTints;
    for (let i = 0; i < sprays; i++) {
      const x = random() * w, y = random() * h;
      const tint = tints[Math.floor(random() * tints.length)];
      for (let j = 0; j < 26; j++) {
        const angle = random() * Math.PI * 2, radius = random() * 18;
        const px = x + Math.cos(angle) * radius, py = y + Math.sin(angle) * radius;
        g.fillStyle = j < 18 ? tint : py > y ? '#325435' : '#89ab57';
        const length = 2 + random() * 4;
        for (const u of [px, px + (px < w / 2 ? w : -w)]) {
          g.beginPath();
          g.ellipse(u, py, length, length * 0.55, angle, 0, 2 * Math.PI);
          g.fill();
        }
      }
    }
  });
  canopy.wrapS = THREE.RepeatWrapping;
  return canopy;
}

function foliage(map) {
  return standard({ map, alphaTest: 0.44, roughness: 1, vertexColors: true }, 'instanced');
}

let canopy, streetLeaves;
export const leaf = () => foliage(canopy ??= leafSprays(520));
// Dense low planting below the gallery uses the same leaf clusters on solid crowns.
export const galleryShrubs = () => standard({ map: canopy ??= leafSprays(520), roughness: 1 });
// More sky between the leaves on Brambleton's overlapping branch tips.
export const avenueLeaf = () => foliage(streetLeaves ??= leafSprays(305));

// Folded leaves on the street trees are visible from both sides.
export const avenueLeafTips = () => standard({ vertexColors: true, roughness: 1, side: THREE.DoubleSide }, 'instanced');

// Slate enamel, warm brass collars and opal diffusers on the waterfront lanterns.
export const lampIron = () => standard({ color: '#384653', roughness: 0.46, metalness: 0.18 }, 'instanced');
export const lampBrass = () => standard({ color: '#ceb993', roughness: 0.36, metalness: 0.24 }, 'instanced');
export const lampGlass = () => standard({ color: '#fffaf0', emissive: '#f2bb68', roughness: 0.47 }, 'instanced');

// Polished, clouded blue-grey granite around the Market Street fanlight
// and doors. Wrap each octave before scaling it to keep the grain seamless.
let marketSlab;
export function marketGranite() {
  if (!marketSlab) {
    marketSlab = canvasMap(512, 512, (g, w, h) => {
      g.fillStyle = '#808080';
      g.fillRect(0, 0, w, h);
      for (let n = 4; n <= 128; n *= 2) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = n;
        const layer = tile.getContext('2d');
        layer.fillStyle = '#808080';
        layer.fillRect(0, 0, n, n);
        grain(layer, n, n, 255);
        g.globalAlpha = 0.32;
        g.fillStyle = g.createPattern(tile, 'repeat');
        g.save();
        g.scale(w / n, h / n);
        g.fillRect(0, 0, n, n);
        g.restore();
      }
      g.globalAlpha = 1;
      const pixels = g.getImageData(0, 0, w, h);
      for (let i = 0; i < pixels.data.length; i += 4) {
        const shade = pixels.data[i] - 128;
        const vein = Math.max(0, 1 - Math.abs(shade - 12) / 6);
        const tone = 184 + shade * 0.86 + vein * 36;
        pixels.data[i] = tone;
        pixels.data[i + 1] = tone;
        pixels.data[i + 2] = tone + 6;
      }
      grain(g, w, h, 34, pixels);
    });
    marketSlab.wrapS = marketSlab.wrapT = THREE.RepeatWrapping;
    marketSlab.anisotropy = 4;
  }
  return standard({ map: marketSlab, vertexColors: true, roughness: 0.62 });
}

/** Recesses between the roof slabs, dark granite at the waterline and the feet of piers. */
export const granite = () => standard({ color: '#555657', roughness: 0.78 });
/** Black anodized fins and spandrels outside Scope's curtain wall. */
export const galleryMetal = () => standard({ color: '#26323c', roughness: 0.46, metalness: 0.25 });
/** Bronze anodized sections around the glazing and entrance doors. */
export const bronze = () => standard({ color: '#8a7152', roughness: 0.46, metalness: 0.25 });
/** The slatted walnut wall of the arena bowl seen through the gallery. */
let wallPanels;
export function bowlLining() {
  if (!wallPanels) {
    wallPanels = canvasMap(512, 512, (g, w, h) => {
      g.fillStyle = '#704933';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 8) {
        g.fillStyle = x % 128 ? '#493322' : '#281f1c';
        g.fillRect(x, 0, x % 128 ? 1 : 3, h);
        g.fillStyle = '#ad7c4a';
        g.fillRect(x + 2, 0, 1, h);
      }
      const shade = g.createLinearGradient(0, 0, 0, h);
      for (const [t, a] of [[0, 0.87], [0.11, 0.1], [0.66, 0.52], [0.75, 0.85], [0.83, 0.22], [1, 0.5]]) {
        shade.addColorStop(t, 'rgba(18, 14, 16, ' + a + ')');
      }
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
    });
    wallPanels.wrapS = THREE.RepeatWrapping;
    wallPanels.repeat.x = 24;
  }
  return standard({ map: wallPanels, emissiveMap: wallPanels, emissive: '#573524', roughness: 0.82 });
}
/** Anodized champagne trim on Scope's exterior mullions and entrance pulls. */
export const satinMetal = () => standard({ color: '#ceb993', roughness: 0.36, metalness: 0.24 });
/** Crimson fabric lit from the foyer side of the pool entrance. */
export const hallDrape = () => standard({
  color: '#b91f3d', emissive: '#650919', roughness: 0.96, vertexColors: true, side: THREE.DoubleSide,
});
/** The warm light behind the foyer's transoms. */
export const foyerLight = () => basic({ color: '#ffe8a6' });
// Four adjacent vein cuts for the tall screens on the street sides
// of Chrysler Hall. Each quarter spans three courses from sill to head.
let upperTravertine;
export function hallScreenStone() {
  if (upperTravertine) return upperTravertine;
  const map = canvasMap(1024, 1024, (g, w, h) => {
    const pitch = w / 4, rise = h / 3;
    g.fillStyle = '#f1ede3';
    g.fillRect(0, 0, w, h);
    // Broad, slightly wandering mineral beds with narrow splits inside
    // them. Each leaf can be flipped to book-match its neighbour.
    for (let i = 0; i < 470; i++) {
      const x = (i * 173) % w;
      const broad = i % 7 === 0;
      const wave = y => x + 3 * Math.sin(y * 0.012 + x * 0.021) + 1.2 * Math.sin(y * 0.037 + x * 0.063);
      g.strokeStyle = broad ? (i % 3 ? '#99735a1f' : '#ffffff99') : '#8e776422';
      g.lineWidth = broad ? 9 + i % 19 : 0.7 + i % 3;
      g.beginPath();
      for (let y = 0; y <= h; y += 8) g.lineTo(wave(y), y);
      g.stroke();
      g.fillStyle = '#795e4a42';
      for (let j = 0; j < 13; j++) {
        const y = (i * 127 + j * 193 + i * j) % h;
        g.fillRect(wave(y) + (j * 3 + i) % 7, y, 0.9 + i % 2, 1 + (i + j) % 7);
      }
    }
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 3; j++) {
        const x = i * pitch, y = j * rise;
        g.fillStyle = ['#92735a10', '#ffffff3a', '#7790a00f', '#b79a7d12'][(i + j * 3) % 4];
        g.fillRect(x, y, pitch, rise);
        // Narrow dark bed and light arris. Split the joint across both
        // tiles so it closes at mirrored edges and around each return.
        g.strokeStyle = '#736657ad';
        g.lineWidth = 2.6;
        g.strokeRect(x, y, pitch, rise);
        g.fillStyle = '#ffffffbf';
        g.fillRect(x + 2, y + 1.5, pitch - 4, 1.4);
      }
    }
    grain(g, w, h, 18);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  upperTravertine = standard({ map, bumpMap: map, bumpScale: 0.022, roughness: 0.76, vertexColors: true });
  return upperTravertine;
}

/** Light travertine screens at the ends of Chrysler Hall's glass walls. */
let hallTravertine;
export function travertine() {
  if (hallTravertine) return hallTravertine;
  const veining = canvasMap(512, 512, (g, w, h) => {
    g.fillStyle = '#f1ede3'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i++) {
      g.fillStyle = 'rgba(114,90,71,' + (0.075 + 0.06 * Math.sin(3.7 * i) * Math.cos(i * 0.26)) + ')';
      g.fillRect(i, 0, 1, h);
    }
    // Mineral bands run vertically, with short open pores along the vein.
    for (let i = 0; i < 64; i++) {
      const x = (i * 83) % w;
      g.fillStyle = i % 3 ? '#bc9b841c' : '#f1ede355';
      g.fillRect(x, 0, 3 + 9 * Math.cos(i) ** 2, h);
      g.fillStyle = '#8e776447';
      for (let j = 0; j < 21; j++) {
        g.fillRect(x + (j * i) % 11, (i * 77 + j * 193) % h, 1.25, 1 + (i + j) % 7);
      }
    }
    grain(g, w, h, 21);
  });
  veining.wrapS = veining.wrapT = THREE.RepeatWrapping;
  hallTravertine = standard({ map: veining, bumpMap: veining, bumpScale: 0.026, roughness: 0.74, vertexColors: true });
  return hallTravertine;
}

function canvasMap(w, h, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// The distant city comes from the static cube at the centre of the drum.
// The forks are too close to include in it. Intersect the reflected ray
// with the cone through their end sections and unfold one sector to find
// the two tapered blades. No additional cameras or per-frame updates.
function forkReflections(surface, { cx, cz, bottom, top, inner, outer, root, tip, halfWidth, waist, step, lip }) {
  const plate = surface.clone();
  plate.onBeforeCompile = shader => {
    shader.uniforms.drum = { value: new THREE.Vector3(cx, 0, cz) };
    shader.uniforms.cone = { value: new THREE.Vector4(bottom, top, inner, outer) };
    shader.uniforms.forkWaist = { value: waist };
    shader.uniforms.rimRadius = { value: lip };
    shader.uniforms.fork = { value: new THREE.Vector4(root, tip, halfWidth, step) };
    shader.fragmentShader = `
      uniform vec3 drum;
      uniform vec4 cone;
      uniform vec4 fork;
      uniform float forkWaist;
      uniform float rimRadius;
    ` + shader.fragmentShader.replace('#include <envmap_fragment>', `
      #include <envmap_fragment>
      #ifdef ENVMAP_TYPE_CUBE
        vec3 origin = cameraPosition - drum - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
        vec3 ray = normalize(reflectVec);
        float slope = (cone.w - cone.z) / (cone.y - cone.x);
        float radius = cone.z + slope * (cone.y - origin.y);
        float dy = slope * ray.y;
        float a = dot(ray.xz, ray.xz) - dy * dy;
        float b = dot(ray.xz, origin.xz) + radius * dy;
        float c = radius * radius - dot(origin.xz, origin.xz);
        float det = b * b + a * c;
        float t = c / max(b + sqrt(max(0.0, det)), 0.001);
        vec3 hit = origin + ray * t;
        float h = clamp((hit.y - cone.x) / (cone.y - cone.x), 0.0, 1.0);
        float angle = fract(atan(hit.z, hit.x) / fork.w) - 0.5;
        float offset = abs(angle) * fork.w * length(hit.xz);
        float width = mix(fork.x, fork.z, h) - forkWaist * h * (1.0 - h);
        float edge = abs(offset - mix(fork.x, fork.y, h)) - width;
        // Continue the reflection over the splayed base below the pin.
        float shoe = clamp(1.0 - hit.y / cone.x, 0.0, 1.0);
        edge -= 0.78 * shoe;
        float blur = clamp(fwidth(edge), 0.04, 0.32);
        float mask = 1.0 - smoothstep(-blur, blur, edge);
        mask *= smoothstep(0.0, 0.12, hit.y) * step(hit.y, cone.y) * step(0.0, det);
        // Smoked plate transmits the foyer head-on. At shallow angles
        // it picks up more sky. Suppress the false second horizon from
        // the centre probe in the shadow beneath the gallery slab.
        float grazing = pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 3.0);
        float sky = smoothstep(-0.08, 0.29, ray.y);
        float gallery = smoothstep(3.4, 4.0, origin.y);
        // The deep ring casts a blue-grey shadow across the upper
        // ribbon. Retain the warm plaza reflection below the fascia.
        float shade = smoothstep(5.0, cone.y, origin.y);
        float mirror = mix(0.24, 0.36, sky) + 0.19 * grazing + gallery * 0.07;
        vec3 smoke = mix(vec3(0.94, 0.73, 0.54), vec3(0.76, 0.88, 0.97), sky);
        outgoingLight *= smoke * mirror * (1.0 - 0.32 * shade);
        // Cool sky above the warmer reflections from the brick apron.
        // Keep the stair glass below it clear in the shade of the deck.
        outgoingLight += vec3(0.018, 0.034, 0.052) * sky * gallery;
        diffuseColor.a = min(0.97, mix(0.73, 0.81, gallery) + 0.15 * grazing + 0.04 * shade);
        // A dark rear plane and a narrow lit return follow the taper
        // of each reflected blade all the way down to the bearing.
        vec3 underside = vec3(0.022, 0.019, 0.016) * (1.0 - 0.32 * h);
        float reveal = smoothstep(-min(0.44, width * 0.73), -0.065, edge);
        underside += vec3(0.046, 0.038, 0.027) * reveal * (1.0 - h) * (1.0 - 0.64 * shoe);
        outgoingLight = mix(outgoingLight, underside, (0.66 + 0.24 * grazing) * mask);
        // The projecting soffit blocks the sky in the heads of the panes.
        float ceiling = (cone.y - origin.y) / max(ray.y, 0.001);
        float eave = length(origin.xz + ray.xz * ceiling);
        outgoingLight *= 0.32 + 0.68 * smoothstep(rimRadius - 0.85, rimRadius - 0.19, eave);
      #endif
    `);
  };
  return plate;
}

// The probe misses the near side of the colonnade. Project each reflected
// ray onto the row of piers in front of its pane. An octagon projects to
// the wider of its two visible pairs of corners, even at a grazing angle.
function pierReflections(surface, { x, z, level, top, shoulder, head, west, side, sideGlass }) {
  const plate = surface.clone();
  plate.onBeforeCompile = shader => {
    shader.uniforms.hall = { value: new THREE.Vector4(x, z, level, top) };
    shader.uniforms.westRow = { value: new THREE.Vector3(...west) };
    shader.uniforms.sideGlass = { value: new THREE.Vector2(...sideGlass) };
    shader.uniforms.sideRow = { value: new THREE.Vector3(...side) };
    shader.uniforms.shoulder = { value: new THREE.Vector3(...shoulder) };
    shader.uniforms.head = { value: new THREE.Vector3(...head) };
    shader.fragmentShader = `
      uniform vec4 hall;
      uniform vec2 sideGlass;
      uniform vec3 westRow, sideRow, shoulder, head;
    ` + shader.fragmentShader.replace('#include <envmap_fragment>', `
      #include <envmap_fragment>
      #ifdef ENVMAP_TYPE_CUBE
        vec3 pane = cameraPosition - (vec4(vViewPosition, 0.0) * viewMatrix).xyz;
        pane.xz -= hall.xy;
        vec3 ray = normalize(reflectVec);
        vec3 n = inverseTransformDirection(normal, viewMatrix);
        bool west = abs(n.x) > 0.5;
        vec3 row = west ? westRow : sideRow;
        // The ray follows the folded glass, but the pier row and
        // the edge of the canopy stay parallel to the building.
        vec2 axis = west ? vec2(-1.0, 0.0) : vec2(0.0, sign(n.z));
        float eave = row.x - dot(pane.xz, axis);
        float forward = max(0.01, dot(ray.xz, axis));
        vec2 slope = vec2(west ? ray.z : ray.x, ray.y) / forward;
        vec2 hit = vec2(west ? pane.z : pane.x, pane.y) + slope * (eave - row.y);
        float t = clamp((hit.y - hall.z) / (hall.w - hall.z), 0.0, 1.0);
        vec3 size = mix(shoulder, head, t);
        float radius = 0.5 * (size.x + abs(slope.x) * size.y) - size.z * min(1.0, abs(slope.x));
        float offset = (fract(hit.x / row.z) - 0.5) * row.z;
        float edge = abs(offset) - radius;
        float blur = clamp(fwidth(hit.x), 0.045, 0.28);
        float mask = 1.0 - smoothstep(-blur, blur, edge);
        mask *= 1.0 - smoothstep(west ? 2.65 : 3.65, west ? 2.9 : 3.9, abs(hit.x) / row.z);
        mask *= step(hall.z, hit.y) * step(hit.y, hall.w);
        // Reflected sky gives way to the shaded soffit under the
        // overhang. The bronze glass darkens towards the head.
        float ceiling = smoothstep(hall.w - 0.19, hall.w + 0.19, pane.y + slope.y * eave);
        float sky = smoothstep(-0.07, 0.31, ray.y);
        // The deep gallery and stone cheeks shade the ends of each
        // glazed elevation even outside the moving shadow map.
        float jamb = west ? 2.5 * row.z - abs(pane.z) : sideGlass.y - abs(pane.x - sideGlass.x);
        float reveal = smoothstep(0.0, 1.45, jamb) * smoothstep(0.0, 2.1, hall.w - pane.y);
        // Broad sky reflections on the upper glass, falling away at
        // the reflected roof edge. The gallery stays visible below.
        float grazing = 1.0 - clamp(forward, 0.0, 1.0);
        outgoingLight *= mix(vec3(0.3, 0.37, 0.36), vec3(0.42, 0.63, 0.67), sky);
        outgoingLight += vec3(0.012, 0.032, 0.046) * sky * (1.0 + grazing);
        // The gallery shades the foot of every light. Keep the
        // reflected shafts distinct from the darker bronze glazing.
        float sill = smoothstep(hall.z + 0.55, hall.z + 2.7, pane.y);
        outgoingLight *= (1.0 - 0.81 * ceiling) * mix(0.34, 0.82, reveal) * mix(0.58, 1.0, sill);
        // The central panes pick up warm light from the curved wall.
        // The bronze reads almost opaque along the two side walks.
        diffuseColor.a = mix(0.985, west ? 0.83 : 0.89, reveal * forward * forward);
        vec3 stone = vec3(0.032, 0.029, 0.026) * (1.0 + 1.4 * smoothstep(-0.26, 0.0, edge));
        outgoingLight = mix(outgoingLight, stone, mask * 0.8);
      #endif
    `);
  };
  return plate;
}

// Eight lights per repeat, from the gallery sill up to the soffit.
// The entrance level uses clear glass below this band.
let windowMap;
export function glazing(hall, envMap = null, bearing) {
  if (!hall) {
    // Bronze plate over the two concourses, cooler in the shadow of the dome.
    const plate = phong({
      color: '#26323c', vertexColors: true, transparent: true, opacity: 0.865, depthWrite: false,
      specular: '#26323c', shininess: 96, envMap, combine: THREE.MixOperation, reflectivity: 0.29,
    });
    return envMap && bearing ? forkReflections(plate, bearing) : plate;
  }
  if (!windowMap) {
    const map = canvasMap(512, 512, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      for (const [t, color] of [[0, '#112233'], [0.124, '#233341'], [0.125, '#50718a'], [0.49, '#8bb1bf'], [0.79, '#50718a'], [1, '#263b47']]) sky.addColorStop(t, color);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 3 ? '#aacfd51a' : '#11223333';
        g.fillRect(i * 64, 0, 64, h);
      }
    });
    map.wrapS = THREE.RepeatWrapping;
    windowMap = map;
  }
  const map = windowMap;
  // Behind the Hall glass is a full-height foyer, lit by pendant clusters.
  const plate = phong({ map, transparent: true, color: '#50718a', opacity: 0.89, depthWrite: false,
    specular: '#26323c', envMap, combine: THREE.MixOperation, reflectivity: 0.245 });
  return envMap && bearing ? pierReflections(plate, bearing) : plate;
}

/** Narrow walnut soffit slats and the matching vestibule lining. */
let entrySlats;
export function entryTimber() {
  entrySlats ??= canvasMap(512, 512, (g, w, h) => {
    const boards = ['#874f38', '#8a533b', '#9c6043', '#93583b'];
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = boards[(x / 32) % boards.length];
      g.fillRect(x, 0, 32, h);
      g.fillStyle = '#482517';
      g.fillRect(x, 0, 2, h);
      g.fillStyle = '#ceb993';
      g.fillRect(x + 2, 0, 1, h);
    }
    grain(g, w, h, 26);
  });
  entrySlats.anisotropy = 8;
  return standard({ map: entrySlats, roughness: 0.75, emissiveMap: entrySlats, emissive: '#b9876e' });
}

// Blue office glass across Charlotte, reflecting the existing plaza probe.
export const towerGlass = (envMap = null) => phong({
  vertexColors: true, specular: '#536065', shininess: 86, envMap, combine: THREE.MixOperation, reflectivity: 0.125,
});

/** Clearer door leaves below the tinted concourse glass, sharing its reflection probe. */
export const entranceGlass = (envMap = null, hall = false) => phong({
  color: hall ? '#26323c' : '#50718a', transparent: true, opacity: hall ? 0.49 : 0.41, depthWrite: false,
  specular: '#536065', shininess: 86, envMap, combine: THREE.MixOperation, reflectivity: 0.11,
});
/** Sawn stone fan with inset granite joints and mats at the arena thresholds. */
let terrazzo;
export function entranceStone() {
  terrazzo ??= canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = '#dbd7cd';
    g.fillRect(0, 0, w, h);
    grain(g, w, h, 46);
  });
  terrazzo.wrapS = terrazzo.wrapT = THREE.RepeatWrapping;
  return ground('#ffffff', { map: terrazzo });
}
export const entranceInlay = () => ground('#555657');

/** Dark aggregate bands set flush into the plaza paving. */
export const inlay = () => ground('#a99d8d');
/** The low evergreen beds under the plaza trees. */
export const planting = () => standard({ color: '#607747', roughness: 1 });
/** Aerated water at the jets and where the streams land. */
export const foam = () => standard({ color: '#d5f6fa', emissive: '#74939b', roughness: 0.24, transparent: true, opacity: 0.57, depthWrite: false });
/** Feathered sheets of aerated water above the Scope pool. */
export const poolPlume = () => basic({ color: '#efffff', vertexColors: true, transparent: true,
  side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }, 'vertex alpha');
/** Windblown drops over the pool. */
let mist;
export function spray(size = 0.37, opacity = 0.49) {
  mist ??= canvasMap(32, 32, (g) => {
    const fade = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    fade.addColorStop(0, '#ffffff');
    fade.addColorStop(1, '#ffffff00');
    g.fillStyle = fade;
    g.fillRect(0, 0, 32, 32);
  });
  return shared(THREE.PointsMaterial, { map: mist, color: '#efffff', size, opacity, transparent: true, depthWrite: false }, 'points');
}

/** Small crossing waves. The UVs of the water plane move over this repeating
 * normal field, so every part of the reflection shimmers at very little cost. */
let waves;
export function pool(envMap = null) {
  if (!waves) {
    const n = 256;
    const data = new Uint8Array(n * n * 4);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = i * 2 * Math.PI / n, z = j * 2 * Math.PI / n;
      const a = 8 * x + 21 * z + 3 * Math.sin(4 * x + z);
      const b = 13 * x - 7 * z + 2 * Math.cos(6 * z - x);
      const c = 5 * x + 39 * z + 4 * Math.cos(7 * x - 3 * z);
      data.set([128 + 15 * Math.cos(a) + 22 * Math.sin(b), 128 + 32 * Math.cos(a) - 16 * Math.sin(b) + 18 * Math.cos(c), 255, 255], 4 * (j * n + i));
    }
    waves = new THREE.DataTexture(data, n, n);
    waves.wrapS = waves.wrapT = THREE.RepeatWrapping;
    waves.magFilter = THREE.LinearFilter;
    waves.minFilter = THREE.LinearMipmapLinearFilter;
    waves.generateMipmaps = true;
    waves.needsUpdate = true;
  }
  return phong({ color: FRONTAGE.lancet, vertexColors: true, specular: '#b7eeff', shininess: 168, normalMap: waves, normalScale: new THREE.Vector2(0.048, 0.048), envMap, combine: THREE.MixOperation, reflectivity: 0.56 });
}

/** Vertex colours on the blocks facing the plaza. */
export const FRONTAGE = {
  windows: ['#506473', '#607582', '#455964', '#71848b'],
  recess: '#3a444b',
  cornice: '#b4aa9a',
  lintel: '#eee9dc',
  // Ballasted roofs, including the pale caps on mechanical penthouses.
  roofs: ['#9e9a92', '#868786', '#b0a697', '#a19f99'],
  // Reflected sky at the heads of panes and warm light on the ground floor.
  sky: '#90acb7',
  shop: '#cfab7b',
  // Slate, warm masonry and blue-green window glass on Freemason Street.
  slate: '#394551',
  stone: '#bc9b84',
  lancet: '#385563',
  // Blue curtain wall, silver mullions and the warm precast frame at 440 Monticello.
  officeGlass: ['#476379', '#527a94', '#648ca4', '#496d87'],
  silver: '#b9c9cc',
  precast: '#d6c6ac',
  // Cool white aggregate over the warm board texture of the Boush exchange.
  exchangeStone: '#d6e6ff',
  // Dark red face brick under the pale parapet at Monticello Station.
  stationBrick: '#693439',
  // Bronze mullions and smoke-tinted glass on the Monticello hotel.
  bronze: '#493936',
  hotelGlass: ['#78584b', '#968273', '#968e86', '#818a8c'],
  // Weathered green metal on the dormers and corner roof at 388 Boush.
  patina: '#48776c',
  // Pale green painted concrete on the Rotunda columns and slab edges.
  rotundaGreen: '#82bcb0',
  // Bodywork, tires and windscreens in the lots and on the garage deck.
  paint: ['#e8e3db', '#a2acb4', '#384653', '#9d4840', '#597691', '#d2cebe', '#333a41'],
  tires: '#26282b',
  glass: '#3f5362',
  // Yellow block at the Wilson theatre and painted planes on West Olney.
  theatreBlock: '#e4b855',
  studioPaint: ['#267dba', '#1d9e81', '#f2ba39', '#dd4752', '#ec8345', '#5063a7'],
  // Painted brick and sage shop surrounds on the east corner of Granby and Wilson.
  wilsonBlue: '#aac8f3',
  wilsonSage: '#a4bbae',
  // Turquoise painted render below the white cornice on upper Granby.
  neonHouse: '#56a7b9',
  // Granby storefront fascias and the projecting theatre marquee.
  awnings: ['#8d4141', '#296561', '#3c4f61', '#ac6339'],
  // Pale buff brick on the two wings facing the Boush approach.
  wainwrightBrick: '#ecd3ab',
  masonry: ['#a06451', '#b9876e', '#83564a', '#dab992', '#c8bba8'],
  brick: ['#b7876b', '#c29881', '#a77b67'],
};

/** Centre lines and the left edge of each divided carriageway. */
export const yellow = () => ground('#eab852');
// Aggregate, tyre wear and access markings, under the shared stall paint.
let bays;
export function bayAsphalt() {
  bays ??= canvasMap(1024, 864, (g, w, h) => {
    paintBays(g, w, h, { asphalt: lotTone, white: marking, blue: '#356d98', seam: FRONTAGE.recess });
    grain(g, w, h, 26);
  });
  return ground('#ffffff', { map: bays });
}
// Precast concrete with the socket and reflector colours baked into the casting.
export const parkingConcrete = () => standard({ vertexColors: true, roughness: 0.93 }, 'instanced');
/** Weathered paint in the surface lots. */
export const parkingStripe = () => ground('#c4c2bc');

/** The warm wall of the auditorium seen through the foyer. */
export const walnut = () => standard({ color: '#874f38', roughness: 0.75, emissive: '#482517' });
// Ten planks of oiled hardwood on the benches at Chrysler Hall and MacArthur Green.
let hardwood;
export function benchTimber() {
  hardwood ??= canvasMap(1024, 512, (g, w, h) => {
    for (let i = 0; i < 10; i++) {
      g.fillStyle = [FRONTAGE.brick[0], FRONTAGE.masonry[1], FRONTAGE.brick[2]][i % 3];
      g.fillRect(0, Math.floor(i * h / 10), w, Math.ceil(h / 10) + 1);
      for (let j = 0; j < 36; j++) {
        const y = (i + (j + Math.sin(7 * j + i)) / 36) * h / 10;
        const bend = 3 * Math.sin(i * 4 + j * 0.31);
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(w * 0.31, y + bend, w * 0.64, y - bend * 2, w, y);
        g.strokeStyle = j % 4 ? 'rgba(70,32,16,0.18)' : 'rgba(255,222,171,0.24)';
        g.stroke();
      }
    }
  });
  return standard({ map: hardwood, roughness: 0.62 }, 'instanced');
}

/** Staggered asphalt shingle courses on the pitched roofs of Young Terrace. */
let shingles;
export function terraceShingles() {
  shingles ??= canvasMap(512, 256, (g, w, h) => {
    g.fillStyle = FRONTAGE.recess;
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 16; j++) {
      for (let i = -1; i < 16; i++) {
        const x = i * 32 + j % 2 * 16;
        const shade = 76 + (i * 7 + j * 11 + i * j + 20) % 14;
        g.fillStyle = 'rgb(' + [shade, shade, shade + 3] + ')';
        g.fillRect(x, j * 16, 31, 15);
      }
    }
    grain(g, w, h, 39);
  });
  shingles.wrapS = shingles.wrapT = THREE.RepeatWrapping;
  shingles.anisotropy = 8;
  return standard({ map: shingles, roughness: 0.94 });
}

/** The dark membrane inside the parapets of the hall. */
let membrane;
function roofMembrane() {
  const map = canvasMap(1024, 1024, (g, w, h) => {
    g.fillStyle = FRONTAGE.roofs[1];
    g.fillRect(0, 0, w, h);
    // Broad changes in tone across the rolls, repeated at the same
    // scale on the lower deck, the auditorium and the fly loft.
    for (let y = 0; y < h; y++) {
      const t = y * 2 * Math.PI / h;
      g.fillStyle = 'rgba(69,89,100,' + (0.115 + 0.074 * Math.cos(t * 2) + 0.038 * Math.sin(t * 5)) + ')';
      g.fillRect(0, y, w, 1);
    }
    for (let x = 0; x < w; x += 32) {
      g.fillStyle = x % 96 ? '#b4aa9a26' : '#eae1d41c';
      g.fillRect(x, 0, 31, h);
      g.fillStyle = '#55565755';
      g.fillRect(x, 0, 1.6, h);
      for (let y = x % 160; y < h; y += 320) g.fillRect(x, y, 32, 1);
    }
    grain(g, w, h, 27);
  });
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

export function roofDeck() {
  membrane ??= roofMembrane();
  return standard({ map: membrane, vertexColors: true, roughness: 0.92 });
}

/** A shallow ring of white water spreading from the falling jets. */
export const ripples = () => basic({ color: '#d5f6fa', vertexColors: true, blending: THREE.AdditiveBlending,
  transparent: true, opacity: 0.48, depthWrite: false }, 'instanced');
/** Small-leaved shrubs above the trimmed hedges. */
export const hedge = () => standard({ color: '#789351', roughness: 1, flatShading: true });

/** Pearly acrylic spheres on the plaza light standards. */
export const globe = () => standard({ color: '#fffaf0', emissive: '#a9a28d', roughness: 0.47 });
/** Aluminium flagstaffs on the south side of the pool. */
export const aluminium = () => standard({ color: '#dbd7cd', roughness: 0.54, metalness: 0.18 });

/** Coloured fabric at the pool, shaded on both faces as it billows. */
export const flagColors = ['#177e94', '#309fad', '#e6a344', '#c45539', '#f2d696'];
export const flagCloth = () => standard({ vertexColors: true, roughness: 0.92, side: THREE.DoubleSide });

/** Aeration where the jets hit, tapering into clear water around the edges. */
let froth;
export function aeration() {
  froth ??= canvasMap(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    fade.addColorStop(0, '#e8fffffb');
    fade.addColorStop(0.16, '#d1e3e5ce');
    fade.addColorStop(0.44, '#9bbfc868');
    fade.addColorStop(1, '#66959a00');
    g.fillStyle = fade;
    g.fillRect(0, 0, 128, 128);
    // Broken arcs of bubbles radiate away from the white centre.
    // Keep the outer margin transparent where neighbouring wakes meet.
    g.fillStyle = '#e8ffff';
    for (let i = 0; i < 320; i++) {
      const a = i * 2.4, t = ((i * 0.371) % 1) ** 1.5;
      const r = 5 + 51 * t + 3 * Math.sin(6 * a);
      g.globalAlpha = 0.81 * (1 - t);
      g.beginPath();
      g.ellipse(64 + r * Math.cos(a), 64 + r * Math.sin(a), 0.84, 1.21 + 0.74 * Math.cos(i), a, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    grain(g, 128, 128, 76);
  });
  return basic({ map: froth, depthWrite: false, transparent: true, opacity: 0.82 });
}

// Split-face granite in unequal courses on Epworth's nave and tower.
// Repeat widths close on a full stone at the seam. The same relief
// drives the colour and the shallow, recessed mortar joints.
let ashlar;
export function epworthStone() {
  if (!ashlar) {
    ashlar = canvasMap(768, 512, (g, w, h) => {
      g.fillStyle = FRONTAGE.roofs[1];
      g.fillRect(0, 0, w, h);
      let y = 0;
      for (const [row, height] of [44, 29, 50, 38, 35, 52, 33, 40, 48, 26, 43, 35, 39].entries()) {
        const count = 7 + row % 4;
        const joint = j => Math.round(w * j / count + 13 * Math.sin(j * 4 * Math.PI / count + row) + row * 31);
        for (let j = 0; j < count; j++) {
          const x = joint(j) % w, span = joint(j + 1) - joint(j);
          const grey = 191 + (row * 83 + j * 57 + j * row * 11) % 51;
          for (const u of [x, x - w]) {
            g.fillStyle = 'rgb(' + [grey, grey, grey].join(',') + ')';
            g.fillRect(u + 1, y + 1, span - 2, height - 3);
            g.fillStyle = 'rgba(255,255,255,0.6)';
            g.fillRect(u + 3, y + 2, span - 6, 2);
            g.fillStyle = 'rgba(36,42,53,0.22)';
            g.fillRect(u + 2, y + height - 4, span - 5, 2);
          }
        }
        y += height;
      }
      grain(g, w, h, 64);
    });
    ashlar.wrapS = ashlar.wrapT = THREE.RepeatWrapping;
  }
  return standard({ map: ashlar, vertexColors: true, bumpMap: ashlar, bumpScale: 0.058, roughness: 0.96 });
}

/** Granby running bond. Tint the brick per building, preserving one batch. */
let bond;
function brickMap() {
  if (!bond) {
    bond = canvasMap(512, 256, (g, w, h) => {
      g.fillStyle = '#b4aa9a';
      g.fillRect(0, 0, w, h);
      for (let row = 0; row < 12; row++) for (let col = -1; col < 8; col++) {
        const grey = 218 + (col * 27 + row * 19 + row * col * 17 + 32) % 38;
        g.fillStyle = 'rgb(' + [grey, grey, grey].join(',') + ')';
        g.fillRect(col * 64 + row % 2 * 32, row * h / 12, 62, h / 12 - 1.6);
      }
      grain(g, w, h, 19);
    });
    bond.wrapS = bond.wrapT = THREE.RepeatWrapping;
    bond.anisotropy = 8;
  }
  return bond;
}
export const granbyBrick = () => standard({ map: brickMap(), vertexColors: true, roughness: 0.94 });
// Match the massing depth bias so the brick skin never covers the
// window panels in long, oblique views down the street.
export const streetBrick = () => standard({ map: brickMap(), vertexColors: true, roughness: 0.94,
  polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
// Dressed courthouse limestone. Use a fine bed joint and quieter
// colour variation than the clay courses on the rest of the avenue.
let limestone;
export function courtLimestone() {
  if (!limestone) {
    limestone = canvasMap(1024, 512, (g, w, h) => {
      g.fillStyle = FRONTAGE.cornice;
      g.fillRect(0, 0, w, h);
      for (let row = 0; row < 8; row++) {
        for (let col = -1; col < 8; col++) {
          const x = col * 128 + (row % 2) * 64, y = row * 64;
          const tone = 238 + ((col + 8) * (row * 7 + 3) + row * 5) % 16;
          g.fillStyle = 'rgb(' + [tone, tone, tone].join(',') + ')';
          g.fillRect(x, y, 127, 63);
        }
      }
      grain(g, w, h, 14);
    });
    limestone.wrapS = limestone.wrapT = THREE.RepeatWrapping;
  }
  return standard({ map: limestone, vertexColors: true, roughness: 0.89,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
}

// Whitewash over the warehouse's red running bond. Let the clay show
// through in broad fields and on individual stretchers. Six by twelve
// repeats of the base bond keep the wash independent of the window grid.
let washedBond;
export function limewash() {
  if (!washedBond) {
    washedBond = canvasMap(1536, 1536, (g, w, h) => {
      let seed = 435;
      const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      g.fillStyle = FRONTAGE.masonry[1];
      g.fillRect(0, 0, w, h);
      g.fillStyle = FRONTAGE.paint[0];
      for (let row = 0; row < 144; row++) {
        const y = row * Math.PI / 72;
        for (let col = 0; col < 48; col++) {
          const x = col * Math.PI / 24;
          const field = 0.69 + 0.15 * Math.sin(x * 2 + y) + 0.11 * Math.cos(x - 3 * y) + 0.1 * Math.cos(5 * x + 7 * y);
          g.globalAlpha = Math.max(0, Math.min(1, field + (random() - 0.5) * 1.11));
          const u = (col - (row % 2) * 0.5) * 32, v = row * h / 144;
          g.fillRect(u, v, 32, h / 144 + 0.5);
          if (u < 0) g.fillRect(u + w, v, 32, h / 144 + 0.5);
        }
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'multiply';
      const bond = brickMap().image;
      for (let y = 0; y < h; y += 128) for (let x = 0; x < w; x += 256) g.drawImage(bond, x, y, 256, 128);
    });
    washedBond.wrapS = washedBond.wrapT = THREE.RepeatWrapping;
    washedBond.repeat.set(1 / 6, 1 / 12);
  }
  return standard({ map: washedBond, vertexColors: true, roughness: 0.94,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
}

/** Brick edging between the tree wells and Granby's concrete walks. */
export const granbyPavers = () => ground(FRONTAGE.brick[0], { map: brickMap() });

/** Shop windows. A warm ceiling, interior partitions and cool reflected
 * daylight sit behind the projecting door stiles and display frames. */
let display;
export function shopGlass(envMap = null) {
  if (!display) {
    display = canvasMap(512, 384, (g, w, h) => {
      const wash = g.createLinearGradient(0, 0, 0, h);
      for (const [t, color] of [[0, '#384653'], [0.22, '#b9876e'], [0.42, '#506473'], [0.84, '#26282b'], [1, '#607582']]) {
        wash.addColorStop(t, color);
      }
      g.fillStyle = wash;
      g.fillRect(0, 0, w, h);
      // A whole shop spans one repeat. Dark timber frames separate
      // the warm interior bays from the cool band of reflected sky.
      for (let i = 0; i < 6; i++) {
        const x = 31 + 90 * i;
        g.fillStyle = '#ffe8a6';
        g.fillRect(x - 16, 60, 33, 5);
        g.fillStyle = i % 3 ? '#cfab7b88' : '#384653';
        g.fillRect(x - 38, 109, 77, 146);
        g.fillStyle = '#26282b99';
        for (let j = 0; j < 3; j++) g.fillRect(x - 38, 148 + 38 * j, 77, 10);
        g.fillStyle = '#26282b';
        g.fillRect(x + 39, 105, 12, 149);
      }
      g.fillStyle = '#90acb744';
      g.beginPath();
      g.moveTo(0, 84); g.lineTo(w, 142); g.lineTo(w, 287); g.lineTo(0, 307); g.fill();
      grain(g, w, h, 6);
    });
  }
  return phong({ map: display, shininess: 44, specular: '#71848b', envMap, combine: THREE.MixOperation, reflectivity: 0.23 });
}
