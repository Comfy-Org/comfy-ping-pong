import * as THREE from 'three';

/**
 * One material for each surface, however many things are made of it.
 *
 * The world is built from thousands of small parts, and a part that constructs its own material gets
 * its own even when the part beside it is made of the very same stuff. Ask here instead, and every
 * caller that gives the same parameters is handed the same THREE material:
 *
 *   import { standard, basic } from './Materials.js';
 *   const grille = standard({ color: '#2d3034', roughness: 0.8 });
 *
 * The parameters are the ones the THREE constructor takes, and what comes back looks exactly as
 * the material that constructor makes from them. Nothing is rounded and nothing is matched "nearly":
 * two calls share only when every parameter comes to the same thing. ('#fff', 0xffffff and 'white'
 * are one colour; a parameter given its default is the same as leaving it out; a texture is the same
 * only when it's the same Texture object.)
 *
 * WHAT'S SHARED IS READ-ONLY. Everyone else who asked for this surface is drawn with the same object.
 *  - Never set anything on it afterwards: color, map, opacity, emissive, envMap, userData, name,
 *    onBeforeCompile, needsUpdate.
 *  - Never dispose() of it. It lives as long as the page.
 *  - A part whose material changes while the game runs (a lamp that comes on at night, a button that
 *    lights, anything that fades), or that's given its picture after it's made, or that a surface
 *    batch reads tiling from in userData, doesn't belong here. Construct that one yourself, or take
 *    `.clone()` of a shared one and change the clone.
 * In the dev server a shared material that's been written to is named in the console the next time
 * anyone asks for it, and changed() lists them all.
 *
 * LIKE WITH LIKE. three builds a material's shader for the kind of mesh that wears it, and has to
 * look the shader up again each time one material goes from one kind of mesh to another within a
 * frame. A plain Mesh, an InstancedMesh (with a colour per instance, or without), a SkinnedMesh, and
 * geometry whose vertex colours carry alpha are all different kinds. So say what it's for, as the
 * second argument, whenever the mesh isn't a plain one, and that use gets a material of its own:
 *
 *   const leaves = basic({ side: THREE.DoubleSide }, 'instanced');
 *
 * PARTS THAT PASS THROUGH ONE ANOTHER. three draws solid things in order of material first, and
 * only then nearest first. Meshes with a material each are drawn in the order the materials were
 * made; give them one material between them and they're drawn nearest first instead, and where two
 * surfaces meet at exactly the same depth the one drawn later wins. That moved a few pixels in the
 * lift court's planting (three instanced meshes of leaves, stems and grasses growing through each
 * other), so it was left as it was. Things that merely stand beside each other aren't affected; for
 * anything tangled together, compare pictures before and after.
 *
 * LEFT OUT ON PURPOSE: see-through glass (a MeshPhysicalMaterial with transmission). render/Quality.js
 * turns transmission on and off one world at a time, so a pane in the office and a pane on the street
 * mustn't be the same object.
 */

/** Material class → { blank: an untouched one (for its defaults), made: Map of key → material }. */
const kinds = new Map();
/** Shared material → what it was like when it was made (see print). */
const prints = new Map();
/** Things that only match themselves (textures, mostly) → a number to key them by. */
const numbers = new WeakMap();
let numbered = 0;
/** The ones already complained about in the console. */
const told = new WeakSet();
const colour = new THREE.Color();
let asked = 0;

/** A value as text, such that two values are the same to a material exactly when the text is. */
function word(value, like = value) {
  if (value === null || value === undefined) return 'none';
  if (like?.isColor) return `rgb(${colour.set(value).toArray().join(',')})`; // (as the constructor reads it)
  if (typeof value !== 'object' && typeof value !== 'function') return `${typeof value}:${value}`;
  if (value.isVector2 || value.isVector3 || value.isEuler) return `(${value.toArray().join(',')})`;
  if (!numbers.has(value)) numbers.set(value, numbered++);
  return `#${numbers.get(value)}`;
}

/** What three keeps on a material for itself: no part of how it looks. */
const BOOKKEEPING = new Set(['uuid', 'version', '_listeners']);

/** Everything a material is set to, as text: taken when it's made, and compared by changed(). */
function print(material) {
  let text = '';
  for (const name of Object.keys(material)) {
    if (BOOKKEEPING.has(name)) continue;
    const value = material[name];
    text += `${name}=${name === 'userData' ? plain(value) : word(value)};`;
  }
  return text;
}

function plain(data) {
  try {
    return JSON.stringify(data);
  } catch {
    return '?';
  }
}

/**
 * The one material of this class with these parameters, made the first time it's asked for.
 *
 * @param Type a THREE material class
 * @param parameters what its constructor takes
 * @param use what kind of mesh wears it, when that isn't a plain Mesh ('instanced', 'vertex alpha'…):
 *   each use has its own material (see LIKE WITH LIKE above)
 */
export function shared(Type, parameters = {}, use = '') {
  let kind = kinds.get(Type);
  if (!kind) kinds.set(Type, (kind = { blank: new Type(), made: new Map() }));
  let key = use;
  for (const name of Object.keys(parameters).sort()) {
    const value = parameters[name];
    if (value === undefined) continue; // (the constructor passes over these too)
    const usual = kind.blank[name];
    const said = word(value, usual);
    if (name in kind.blank && said === word(usual)) continue; // its default: as good as not said
    key += `|${name}=${said}`;
  }
  asked++;
  let material = kind.made.get(key);
  if (!material) {
    material = new Type(parameters);
    kind.made.set(key, material);
    prints.set(material, print(material));
  } else if (import.meta.env?.DEV && !told.has(material) && print(material) !== prints.get(material)) {
    told.add(material);
    console.warn(`Materials: a shared ${material.type} (${key}) has been changed since it was made. Shared materials are read-only: see world/Materials.js.`, material);
  }
  return material;
}

export const standard = (parameters, use) => shared(THREE.MeshStandardMaterial, parameters, use);
export const basic = (parameters, use) => shared(THREE.MeshBasicMaterial, parameters, use);
export const lambert = (parameters, use) => shared(THREE.MeshLambertMaterial, parameters, use);
export const phong = (parameters, use) => shared(THREE.MeshPhongMaterial, parameters, use);

/** The shared materials that aren't as they were made: there should be none. */
export function changed() {
  return [...prints].filter(([material, was]) => print(material) !== was).map(([material]) => material);
}

/** How many shared materials there are, and how many times one was asked for. */
export function tally() {
  return { made: prints.size, asked };
}

// ---------------------------------------------------------------- surfaces that turn up all over
// Add one here when the same surface is wanted in a second file. Name it for what it is, say what
// it's for, and keep the numbers of the place it came from.

/**
 * Tints baked into the vertices, unlit, seen from both sides: the lenses of a pendant lamp, the lit
 * well of a drinks dispenser. For a plain Mesh whose vertex colours are RGB.
 */
export const bakedTint = () => basic({ vertexColors: true, side: THREE.DoubleSide });

/**
 * The soft dark patch on the ground under something standing on it (CycleGeometry's contactPatches).
 * The vertex colours carry the darkness in their alpha, fading to nothing at the rim.
 */
export const groundShade = () => basic({ vertexColors: true, transparent: true, depthWrite: false }, 'vertex alpha');
