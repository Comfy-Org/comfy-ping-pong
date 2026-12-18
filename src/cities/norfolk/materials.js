import * as THREE from 'three';
import { standard, shared } from '../../world/Materials.js';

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
/** A wall of glass behind the concrete, as plain dark glazing: nothing's seen through it yet. */
export const glazing = () => standard({ color: '#46586a', roughness: 0.3, metalness: 0.1 });
/** The dome's own skin, a shade off the concrete that carries it. */
export const domeSkin = () => standard({ color: '#f1ede3', roughness: 0.8 });

// What grows.
export const bark = () => standard({ color: '#6d5a48', roughness: 0.95 }, 'instanced');
export const leaf = () => standard({ color: '#6f9460', roughness: 0.95, flatShading: true }, 'instanced');
