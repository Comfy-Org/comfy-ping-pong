import * as THREE from 'three';
import { vehicleShadowTexture } from './VehicleShadow.js';
import { BUS_SILVER, KINDS, PAINT, SEQ, VAN_WHITE, WORK_RACK_TOP, axles } from './Kinds.js';
import { VehicleFinishes, ensureMaterials, finishesFor, mats, vehiclePaint } from './Finishes.js';
import { buildCar } from './geometry/Car.js';
import { buildBus } from './geometry/Bus.js';

/**
 * Shared procedural street vehicles. Models are built on demand and reused
 * across scenes. The base moving fleet uses sedan, suv, van and bus.
 *
 * Passenger bodies use lofted cross-sections in metres. Vans and buses use extruded profiles. Wheel arches are cut into the sill. A narrower greenhouse sits on the beltline, and the
 * glass is set into it with painted pillars around it.
 *
 * The flat extrusions are then bent (deform) so the corners round off in plan, the sides tuck in
 * at sill and shoulder, and the greenhouse leans in. Detail (seams, grilles, light clusters,
 * wipers, wheel wells, an underbody) is merged by material into vertex-coloured meshes.
 *
 * Every car is 9 draw calls: contact shadow, body, glass, trim, lights and 4 wheels. Geometry is
 * built once per kind and paint once per colour, so 25 cars share a handful of buffers.
 *
 *   await loadCars();
 *   const { obj, len } = makeCar(i); // faces +Z, sits on y = 0
 *   obj.traverse((o) => o.userData.wheel && (o.rotation.x += dist / o.userData.radius));
 */

// ------------------------------------------------------------------ public API

const geoCache = new Map();
const paintCache = new Map();
const streetFinishes = new WeakMap();

/** Prepare shared materials. Geometry stays lazy so each city pays only for the models it uses. */
export async function loadCars() {
  ensureMaterials();
}

/** The kinds `makeCar` can build, for callers that want to pick (`makeCar(i, { kind: 'bus' })`). */
export const CAR_KINDS = Object.keys(KINDS);

/**
 * Car number `i`: { obj, len, width, height, kind }. `obj` faces +Z with its wheels on y = 0.
 * Its wheels are child meshes (`userData.wheel`, `userData.radius`) that spin about local x.
 * `opts.kind` forces a kind; `opts.parked` never gives a bus; `opts.color` overrides the paint.
 */
export function makeCar(i, opts = {}) {
  ensureMaterials();
  let kind = opts.kind ?? SEQ[((i % SEQ.length) + SEQ.length) % SEQ.length];
  if (opts.parked && kind === 'bus') kind = 'sedan';
  const k = KINDS[kind];
  const curbSedan = kind === 'sedan' && opts.parked && opts.curbSedan;
  const g = geoFor(kind, curbSedan);

  const color = opts.color ?? (k.autonomous ? '#fafaf7' : k.bus ? BUS_SILVER : k.van && i % 3 !== 0 ? VAN_WHITE : PAINT[((i * 5 + 3) % PAINT.length + PAINT.length) % PAINT.length]);
  const obj = new THREE.Group();
  obj.name = `car:${kind}`;

  const finishes = opts.finishes ?? (opts.reflections ? finishesFor(opts.reflections) : null);
  const cache = finishes?.paints ?? paintCache;
  const key = kind + ':' + color;
  if (!cache.has(key)) cache.set(key, vehiclePaint(color, finishes?.envMap, k));
  const body = new THREE.Mesh(g.body, cache.get(key));
  body.castShadow = true;
  body.receiveShadow = true;
  const cabinGlass = kind === 'curbWagon' ? finishes?.wagonGlass
    : (k.autonomous || k.pickup) ? finishes?.tintedGlass : finishes?.glass;
  const glazing = k.bus ? finishes?.busGlass : cabinGlass;
  const glass = new THREE.Mesh(g.glass, glazing ?? (opts.parked ? mats.cabinGlass : mats.glass));
  const trim = new THREE.Mesh(g.trim, curbSedan ? finishes?.curbAlloy ?? mats.trim : mats.trim);
  trim.castShadow = true;
  trim.receiveShadow = true;
  const parkedLens=k.lights==='pillar' ? finishes?.parkedLens ?? mats.trim : mats.trim;
  const lights = new THREE.Mesh(g.lights, opts.parked ? parkedLens : mats.lights);
  if (!g.shadowMaterial) {
    g.shadowMaterial = mats.shadow.clone();
    g.shadowMaterial.map = vehicleShadowTexture(k.W, k.L, k.W / 2 - k.tw / 2 - .04, axles(k));
    g.shadowMaterial.opacity = 0.81;
  }
  const blob = new THREE.Mesh(g.shadow, g.shadowMaterial);
  blob.renderOrder = -1;
  obj.add(blob, body, glass, trim, lights);
  body.name = 'paint';
  lights.name = 'lamps';

  if(g.handles){
    const handles=new THREE.Mesh(g.handles,finishes?.curbAlloy ?? mats.rackMetal);
    handles.name='Wagon door pulls';
    handles.castShadow=handles.receiveShadow=true;
    obj.add(handles);
  }
  if(g.registration){
    g.registrationMaterial ??= new THREE.MeshStandardMaterial({ color: '#dce1db', roughness: .53, metalness: .12 });
    obj.add(new THREE.Mesh(g.registration,g.registrationMaterial));
  }
  if (g.stock) {
    const metal=finishes?.rackMetal ?? mats.rackMetal;
    const load=new THREE.Mesh(g.stock,metal);
    load.name='Work rack stock and tool chest';
    load.castShadow=load.receiveShadow=true;
    obj.add(load);
  }
  const wheels = [];
  for (const [x, z] of g.wheelAt) {
    const w = new THREE.Mesh(g.wheel, curbSedan ? finishes?.curbWheel ?? mats.wheel : mats.wheel);
    w.position.set(x, k.r, z);
    if (x < 0) w.scale.x = -1; // the rim face is modelled on +x; mirror it for the left side
    w.rotation.x = (i * 1.7 + x * 3 + z) % (Math.PI * 2); // so the spokes don't all line up
    w.castShadow = true;
    w.userData.wheel = true;
    w.userData.radius = k.r;
    wheels.push(w);
    obj.add(w);
  }
  return {
    obj, wheels, wheelbase: k.wb, len: k.L, width: k.W, height: k.workRack ? WORK_RACK_TOP : k.H + (k.autonomous ? 0.62 : 0), kind,
    setBraking(active) {
      lights.geometry = active ? g.brakingLights : g.lights;
    },
  };
}

export { VehicleFinishes };

// ------------------------------------------------------------------ building one kind

function geoFor(kind, curbSedan = false) {
  const key = curbSedan ? 'curb-sedan' : kind;
  let g = geoCache.get(key);
  if (!g) {
    const k = KINDS[kind];
    g = k.bus ? buildBus(k) : buildCar(k, curbSedan);
    geoCache.set(key, g);
  }
  return g;
}
