import * as THREE from 'three';
import { standard, basic } from '../../../world/Materials.js';

/**
 * What public interiors are finished in, each surface named once, for any city's lobby to ask for
 * by name. Every one is a shared material from world/Materials.js (read its header: what's shared is
 * read-only, and never disposed of), so two lobbies carpeted alike are one material between them.
 *
 * Where a surface is already in a city's palette its exact numbers are used here, and it's then
 * the very same object: `brass()` is Norfolk's satinMetal(), `walnut()` its walnut(), `stone()` its
 * concreteDeep(). A colour one step off would be a second material for the same stuff.
 *
 * There's no lamp in an interior (a light more or less changes every shader in the scene: the
 * frame it came on would stall). What's lit from within glows a little of itself instead, as the
 * walnut behind Chrysler Hall's glass already does, and the sun through the windows does the rest.
 *
 * Pictures are drawn here, on a canvas, and nowhere else: no photographs, nothing fetched.
 */

function canvasMap(w, h, draw) {
  if (typeof document === 'undefined') return null; // (a check from the command line: the numbers are all it wants)
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d'), w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return map;
}

/** Fine noise over what's drawn, the same every time. */
function grain(g, w, h, amplitude, seed = 2025) {
  const pixels = g.getImageData(0, 0, w, h);
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const v = amplitude * (seed / 4294967296 - 0.5);
    for (let j = 0; j < 3; j++) pixels.data[i + j] += v;
  }
  g.putImageData(pixels, 0, 0);
}

/** How many metres one repeat of a floor's picture covers (kit.js lays the floor's UVs in metres by it). */
export const CARPET_TILE = 1.2;
export const TERRAZZO_TILE = 2.4;

/**
 * Theatre carpet: a deep red field with a small lattice woven into it, a shade apart, and a gold
 * knot where the lines cross. One repeat is 1.2 m.
 */
let weave;
export function carpet() {
  weave ??= canvasMap(256, 256, (g, w, h) => {
    g.fillStyle = '#7b2330';
    g.fillRect(0, 0, w, h);
    g.lineWidth = 5;
    g.strokeStyle = '#8f2c3a';
    for (let i = -1; i <= 2; i++) {
      g.beginPath();
      g.moveTo(i * w, 0);
      g.lineTo((i + 1) * w, h);
      g.moveTo((i + 1) * w, 0);
      g.lineTo(i * w, h);
      g.stroke();
    }
    g.lineWidth = 2;
    g.strokeStyle = '#64182a';
    g.strokeRect(w / 4, h / 4, w / 2, h / 2);
    g.fillStyle = '#c9a25a';
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h], [w / 2, h / 2]]) {
      g.beginPath();
      g.arc(x, y, 7, 0, Math.PI * 2);
      g.fill();
    }
    grain(g, w, h, 22);
  });
  return standard({ map: weave, roughness: 1, emissive: '#2a0b10' });
}

/** The plain band a carpet is bordered with. */
export const carpetBorder = () => standard({ color: '#4d1420', roughness: 1, emissive: '#1b0609' });

/**
 * Poured terrazzo in warm cream, with a brass strip let in every 1.2 m both ways. One repeat is 2.4 m.
 */
let chips;
export function terrazzo() {
  chips ??= canvasMap(512, 512, (g, w, h) => {
    g.fillStyle = '#d8d0c1';
    g.fillRect(0, 0, w, h);
    let seed = 77;
    const next = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
    for (let i = 0; i < 1500; i++) {
      g.fillStyle = ['#bfb5a3', '#e9e3d6', '#a89c8a', '#c9b79c', '#8e867b'][Math.floor(next() * 5)];
      const r = 1 + next() * 3.2;
      g.beginPath();
      g.ellipse(next() * w, next() * h, r, r * (0.5 + next() * 0.5), next() * Math.PI, 0, Math.PI * 2);
      g.fill();
    }
    grain(g, w, h, 14, 409);
    g.fillStyle = '#b39a66';
    for (const t of [0, 0.5]) {
      g.fillRect(t * w - 1.5, 0, 3, h);
      g.fillRect(0, t * h - 1.5, w, 3);
    }
    g.fillRect(w - 1.5, 0, 1.5, h);
    g.fillRect(0, h - 1.5, w, 1.5);
  });
  return standard({ map: chips, roughness: 0.62, emissive: '#2b2823' });
}

/** Painted plaster: ceilings, soffits and the walls that close a lobby off from the rest of its building. */
export const plaster = () => standard({ color: '#efe7d8', roughness: 0.95, emissive: '#3a342b' });
/** Oiled walnut joinery: bench plinths, desks, panelling. (Norfolk's walnut(), to the number.) */
export const walnut = () => standard({ color: '#874f38', roughness: 0.75, emissive: '#482517' });
/** Darker leaves for doors that stay shut. */
export const doorLeaf = () => standard({ color: '#4a2c20', roughness: 0.62, emissive: '#170d09' });
/** Satin brass: rails, door pulls, the posts of a rope line. (Norfolk's satinMetal().) */
export const brass = () => standard({ color: '#ceb993', roughness: 0.36, metalness: 0.24 });
/** Bronze sections round a door. (Norfolk's bronze().) */
export const bronze = () => standard({ color: '#8a7152', roughness: 0.46, metalness: 0.25 });
/** Dark painted metal: balustrades and handrails. (Norfolk's galleryMetal(), which Chrysler Hall's own stair rails are.) */
export const ironwork = () => standard({ color: '#26323c', roughness: 0.46, metalness: 0.25 });
/** Bench cushions, in dark green velvet. */
export const upholstery = () => standard({ color: '#31503f', roughness: 0.92, emissive: '#0c1710' });
/** The rope of a rope line. */
export const velvet = () => standard({ color: '#8c1f2b', roughness: 0.95, emissive: '#22080b' });
/** Cast stone planters and plinths. (Norfolk's concreteDeep().) */
export const stone = () => standard({ color: '#cfc9bb', roughness: 0.9 });
/** A honed top on a counter or a planter's rim. (Norfolk's coping().) */
export const honed = () => standard({ color: '#f1ede3', roughness: 0.8 });
/** Soil, in a planter. */
export const soil = () => standard({ color: '#3c3128', roughness: 1 });
/** Clipped evergreen planting. (Norfolk's planting().) */
export const foliage = () => standard({ color: '#607747', roughness: 1 });
/** A lamp's face: downlights, a light slot over a door. Unlit, so it's as bright in shade as in sun. (Norfolk's foyerLight().) */
export const lamp = () => basic({ color: '#ffe8a6' });
