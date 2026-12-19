import * as THREE from 'three';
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
 * The ground is painted, not stacked. Everything flat lies at y = 0 and is drawn before anything
 * else, the land first and each layer over the one before (Ground.js gives them their order), with
 * the depth test passed whatever's there already. So a street doesn't flicker against the land it's
 * on from a kilometre up, as two sheets a centimetre apart would, and what stands on the ground is
 * still drawn in front of it.
 */
const ground = (color, more = {}) => standard({ color, roughness: 1, depthFunc: THREE.AlwaysDepth, ...more });

/** The land where the map says nothing in particular: the blocks between the streets. */
export const land = () => ground('#cfcabf');
export const asphalt = () => ground('#4b4e53');
/** The pale line of kerb down each side of a street. */
export const kerb = () => ground('#bdb8ac');
/** Car parks: asphalt that's had less traffic. */
export const lot = () => ground('#73767a');
export const sidewalk = () => ground('#dbd7cd');
/** The bars of a crossing. */
export const paint = () => ground('#efeee8');
export const lawn = () => ground('#93a777');
export const park = () => ground('#85a06b');
export const water = () => ground('#6c9cc0', { roughness: 0.35 });

/**
 * Scope Plaza's paving: pale concrete laid in big squares, a darker joint between them. The picture
 * is drawn here, once, a square to a tile; Ground.js maps it by the metre.
 */
export const PAVER = 3.6;
let paving = null;
export function plaza() {
  if (!paving) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const g = canvas.getContext('2d');
    g.fillStyle = '#ebe6d9';
    g.fillRect(0, 0, size, size);
    // (A little unevenness slab to slab, the same every time: no two pours are one colour.)
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        const shade = ((i * 7 + j * 13) % 5) - 2;
        g.fillStyle = shade < 0 ? `rgba(60, 52, 40, ${-shade * 0.018})` : `rgba(255, 255, 255, ${shade * 0.03})`;
        g.fillRect((i * size) / 4, (j * size) / 4, size / 4, size / 4);
      }
    g.fillStyle = '#b3ad9f';
    for (let i = 0; i < 4; i++) {
      g.fillRect((i * size) / 4 - 1, 0, 2, size);
      g.fillRect(0, (i * size) / 4 - 1, size, 2);
    }
    paving = new THREE.CanvasTexture(canvas);
    paving.wrapS = paving.wrapT = THREE.RepeatWrapping;
    paving.colorSpace = THREE.SRGBColorSpace;
    paving.anisotropy = 8;
  }
  return ground('#ffffff', { map: paving });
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
export const concrete = () => standard({ color: '#e9e4d8', roughness: 0.86 });
/** Concrete in shade: the underside of the dome's rim, the reveal behind a colonnade. */
export const concreteDeep = () => standard({ color: '#cfc9bb', roughness: 0.9 });
/** The dome's own skin, a shade off the concrete that carries it. */
export const domeSkin = () => standard({ color: '#f1ede3', roughness: 0.8 });

// What grows.
export const bark = () => standard({ color: '#6d5a48', roughness: 0.95 }, 'instanced');
export const leaf = () => standard({ color: '#6f9460', roughness: 0.95, flatShading: true, vertexColors: true }, 'instanced');

/** Recesses between the roof slabs, dark granite at the waterline and the feet of piers. */
export const granite = () => standard({ color: '#555657', roughness: 0.78 });
/** Bronze anodized sections around the glazing and entrance doors. */
export const bronze = () => standard({ color: '#736355', roughness: 0.46, metalness: 0.25 });
/** The warm light behind the foyer's transoms. */
export const foyerLight = () => basic({ color: '#ffdfa1' });
/** The narrow standing seams on the shell. */
export const seam = () => standard({ color: '#d8d2c5', roughness: 0.77 });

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

// One repeat behind the mullions. A cooler upper floor, warm light at the
// gallery edge and a dark ceiling just below the concrete overhang.
let windowMap;
export function glazing(hall, envMap = null) {
  if (!windowMap) {
    const map = canvasMap(512, 512, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h);
      for (const [t, color] of [[0, '#233341'], [0.22, '#50718a'], [0.48, '#8bb1bf'], [0.59, '#425967'], [0.62, '#24323e'], [0.9, '#567381'], [1, '#263b47']]) sky.addColorStop(t, color);
      g.fillStyle = sky;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        g.fillStyle = i % 3 ? '#aacfd51a' : '#11223333';
        g.fillRect(i * 64, 0, 64, h);
      }
      g.fillStyle = '#26333d';
      g.fillRect(0, 291, w, 23);
      g.fillStyle = '#eac590';
      g.fillRect(0, 314, w, 5);
    });
    map.wrapS = THREE.RepeatWrapping;
    windowMap = map;
  }
  const map = windowMap;
  // Behind the Hall glass is a full-height foyer, lit by pendant clusters.
  if (hall) return phong({ map, transparent: true, opacity: 0.39, depthWrite: false, specular: '#26323c', envMap, combine: THREE.MixOperation, reflectivity: 0.51 });
  return phong({ map, emissiveMap: map, emissive: '#999999', specular: '#26323c', envMap, combine: THREE.MixOperation, reflectivity: 0.24 });
}

/** Spaced capitals on the Hall fascia and over Scope's entrances. */
const signs = new Map();
export function lettering(text) {
  if (!signs.has(text)) {
    const vertical = text === 'GRANBY';
    const map = canvasMap(vertical ? 160 : text.length * 112, vertical ? text.length * 144 : 160, (g, w, h) => {
      g.font = 'bold 122px sans-serif';
      g.textAlign = 'center';
      g.fillStyle = text === 'CHRYSLER HALL' ? '#373938' : '#ffefd2';
      [...text].forEach((c, i) => g.fillText(c, vertical ? w / 2 : (i + 0.5) * w / text.length, vertical ? 144 * i + 115 : h * 0.78));
    });
    signs.set(text, map);
  }
  return basic({ map: signs.get(text), alphaTest: 0.4 });
}

/** Dark aggregate bands set flush into the plaza paving. */
export const inlay = () => ground('#a99d8d');
/** The low evergreen beds under the plaza trees. */
export const planting = () => standard({ color: '#607747', roughness: 1 });
/** Aerated water at the jets and where the streams land. */
export const foam = () => standard({ color: '#d5f6fa', emissive: '#74939b', roughness: 0.24 });
/** Windblown drops over the pool. */
export const spray = () => shared(THREE.PointsMaterial, { color: '#efffff', size: 0.105, opacity: 0.82, transparent: true, depthWrite: false }, 'points');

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
  return phong({ color: '#248f9b', specular: '#acd9dc', shininess: 95, normalMap: waves, normalScale: new THREE.Vector2(0.18, 0.18), envMap, combine: THREE.MixOperation, reflectivity: 0.42 });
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
  // Granby storefront fascias and the projecting theatre marquee.
  awnings: ['#8d4141', '#296561', '#3c4f61', '#ac6339'],
  masonry: ['#a06451', '#b9876e', '#83564a', '#dab992', '#c8bba8'],
  brick: ['#b7876b', '#c29881', '#a77b67'],
};

/** Centre lines and the left edge of each divided carriageway. */
export const yellow = () => ground('#eab852');
/** Weathered paint in the surface lots. */
export const parkingStripe = () => ground('#c4c2bc');

/** The warm wall of the auditorium seen through the foyer. */
export const walnut = () => standard({ color: '#874f38', roughness: 0.75, emissive: '#482517' });
/** The dark membrane inside the parapets of the hall. */
export const roofDeck = () => standard({ color: FRONTAGE.roofs[0], roughness: 0.92 });

/** Terracotta strips crossing the paving between the hall and pool. */
export const brickBand = () => ground(FRONTAGE.brick[1]);
/** A shallow ring of white water spreading from the falling jets. */
export const ripples = () => basic({ color: '#d5f6fa', transparent: true, opacity: 0.4, depthWrite: false }, 'instanced');
/** Small-leaved shrubs above the trimmed hedges. */
export const hedge = () => standard({ color: '#789351', roughness: 1, flatShading: true });
