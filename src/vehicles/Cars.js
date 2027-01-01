import * as THREE from 'three';
import { vehicleShadowTexture } from './VehicleShadow.js';
import { ARCH_ROOM, BUS_SILVER, KINDS, PAINT, SEQ, VAN_WHITE, WORK_RACK_TOP, axles } from './Kinds.js';
import { VehicleFinishes, ensureMaterials, finishesFor, mats, tyreTurning, vehiclePaint } from './Finishes.js';
import { DETAIL, VehicleDetail, standsOff } from './VehicleLOD.js';
import { OVERSHOOT, rideOf } from './Ride.js';
import { LIT } from './geometry/Lamps.js';
import { buildCar } from './geometry/Car.js';
import { buildBus } from './geometry/Bus.js';
import { buildBoxTruck } from './geometry/BoxTruck.js';
import { atLevel, merge } from './geometry/Parts.js';
import { LINING } from './geometry/Arches.js';

/**
 * Shared procedural street vehicles. Models are built on demand and reused across scenes and
 * cities: the driving is in Traffic.js and Lane.js, the kinds in Kinds.js, the shapes in geometry/.
 *
 * Passenger bodies are lofted cross-sections in metres; vans, buses and the box truck are extruded
 * profiles. Wheel arches are cut into the sill. A narrower greenhouse sits on the beltline, its
 * glass set back in rubber-lined openings between painted pillars. The flat extrusions are then
 * bent (deform) so the corners round off in plan, the sides tuck in at sill and shoulder, and the
 * greenhouse leans in. Detail (lamp clusters, grilles, wipers, wheel wells, an underbody and what
 * hangs from it, and a cabin under the glass: a sunk floor, rows of seats, a dashboard and a wheel)
 * is merged by material into vertex-coloured meshes. Door shut lines and the filler flap are drawn
 * by the paint (Finishes.js) and cost no geometry; nor do a tyre's tread and what is moulded into
 * its wall, which its rubber draws, and blurs while the wheel is going round.
 *
 * A vehicle in traffic has a driver: a plain figure with no face, one of a few (geometry/
 * Occupant.js), drawn with the trim, so it is no draw of its own, and seen where the street's
 * glass is clear. A parked one is empty, and so are one that drives itself and a bus, whose glass
 * is dark.
 *
 * The wheels and the shadow under them are the vehicle's own children and stay on the road.
 * Everything else is in one group that rides on them (`sprung`), so that a body can dip its nose
 * as it brakes and lean in a bend (Ride.js), close to, where it is seen to.
 *
 * Close to, a car is nine draw calls: contact shadow, body, glass, trim, lamps and four wheels.
 * Further off it is five (a bus seven: its nose display is two of its own there), and far away
 * two (VehicleLOD.js). Geometry is built once per kind and paint once per colour, so a street of
 * cars shares a handful of buffers.
 *
 * Nothing on any vehicle is lettered or badged: plates and destination displays are blank.
 *
 *   await loadCars();
 *   const { obj, len } = makeCar(i); // faces +Z, sits on y = 0
 *   obj.traverse((o) => o.userData.wheel && (o.rotation.x += dist / o.userData.radius));
 */

// ------------------------------------------------------------------ public API

const geoCache = new Map();
const paintCache = new Map();

/** Prepare shared materials. Geometry stays lazy so each city pays only for the models it uses. */
export async function loadCars() {
  ensureMaterials();
}

/** The kinds `makeCar` can build, for callers that want to pick (`makeCar(i, { kind: 'bus' })`). */
export const CAR_KINDS = Object.keys(KINDS);

/**
 * Car number `i`: { obj, wheels, wheelbase, len, width, height, kind, detail, driver, ride, setBraking,
 * setIndicator, lean }.
 * `obj` faces +Z with its wheels on y = 0. Its wheels are child meshes (`userData.wheel`,
 * `userData.radius`) that spin about local x.
 *
 *   opts.kind     forces a kind (one of CAR_KINDS)
 *   opts.parked   never gives a bus, the lamps are unlit and nobody is in it
 *   opts.boarding working doors and kneeling suspension on a bus at close range
 *   opts.driver   false for nobody at the wheel, or a number to say which figure (by `i` otherwise)
 *   opts.color    overrides the paint
 *   opts.finishes a street's own paints and glass (or opts.reflections, to make them)
 *   opts.kerb     'right' for a street that drives on the right: the driver sits on the left and
 *                 a bus's doors open to the right. (The models are made the other way round, and
 *                 are mirrored; there is no lettering on them to come out backwards.)
 *
 * `setBraking(on)` lights the brake lamps. `setIndicator(turn, lit)` lights the flashers on the
 * side the vehicle is turning to (+1 towards its local +x as it stands in the world, −1 the other
 * way, 0 neither); `lit` is the flash itself, for the caller to blink. `detail.hold(n)` keeps it at
 * one level of detail.
 *
 * `lean(pitch, roll)` tips the body on its springs, in radians, about the middle of its wheelbase
 * at the height of its axles: its nose down by `pitch`, and the side towards its local +x as it
 * stands in the world up by `roll`. The wheels don't move. `ride` is how its kind rides, for
 * whatever is driving it to work those out from (Ride.js); traffic does.
 */
export function makeCar(i, opts = {}) {
  ensureMaterials();
  let kind = opts.kind ?? SEQ[((i % SEQ.length) + SEQ.length) % SEQ.length];
  if (opts.parked && kind === 'bus') kind = 'sedan';
  const k = KINDS[kind];
  const curbSedan = kind === 'sedan' && opts.parked && opts.curbSedan;
  const busTrim = k.bus ? opts.busTrim : undefined;
  const g = geoFor(kind, curbSedan, busTrim, k.bus && opts.boarding);
  // Who is at the wheel: nobody in a parked car, in one that has no seat to be seen in (a bus's
  // glass is dark), or where the caller says so.
  const looks = g.cabin.looks;
  const driver = opts.parked || opts.driver === false || !looks ? null : ((Math.trunc(opts.driver ?? i) % looks) + looks) % looks;

  const color = opts.color ?? (k.autonomous ? '#fafaf7' : k.bus ? BUS_SILVER : (k.van || k.box) && i % 3 !== 0 ? VAN_WHITE : PAINT[((i * 5 + 3) % PAINT.length + PAINT.length) % PAINT.length]);
  const obj = new VehicleDetail();
  obj.name = `car:${kind}`;
  const mirrored = opts.kerb === 'right';
  if (mirrored) obj.scale.x = -1;

  const finishes = opts.finishes ?? (opts.reflections ? finishesFor(opts.reflections) : null);
  const cache = finishes?.paints ?? paintCache;
  const key = kind + ':' + color;
  if (!cache.has(key)) cache.set(key, vehiclePaint(color, finishes?.envMap, k));
  const paint = cache.get(key);
  const cabinGlass = kind === 'curbWagon' ? finishes?.wagonGlass
    : (k.autonomous || k.pickup) ? finishes?.tintedGlass : finishes?.glass;
  const glazing = (k.bus ? finishes?.busGlass : cabinGlass) ?? (opts.parked ? mats.cabinGlass : mats.glass);
  const trimMetal = curbSedan ? finishes?.curbAlloy ?? mats.trim : mats.trim;
  const parkedLens=k.lights==='pillar' ? finishes?.parkedLens ?? mats.lensOff : mats.lensOff;
  const lens = opts.parked ? parkedLens : mats.lights;
  const solid = (geometry, material) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };

  const body = solid(g.body, paint);
  const glass = new THREE.Mesh(g.glass, glazing);
  const trim = solid(g.cabin.with(driver), trimMetal);
  const lights = new THREE.Mesh(g.lights, lens);
  if (!g.shadowMaterial) {
    g.shadowMaterial = mats.shadow.clone();
    g.shadowMaterial.map = vehicleShadowTexture(k.W, k.L, k.W / 2 - k.tw / 2 - .04, axles(k));
    g.shadowMaterial.opacity = 0.81;
  }
  const blob = new THREE.Mesh(g.shadow, g.shadowMaterial);
  blob.renderOrder = -1;
  // What rides on the springs, apart from what stays on the road.
  const sprung = new THREE.Group();
  sprung.name = 'sprung';
  obj.add(blob, sprung);
  const coach = g.leaves ? new THREE.Group() : sprung;
  coach.add(body, glass, trim, lights);
  let setBoarding, openDoors = 0;
  if (g.leaves) {
    sprung.add(coach);
    const doors = g.leaves.map(({ x, z, geometry }) => {
      const mesh = solid(geometry, trimMetal);
      mesh.name = 'boarding door';
      mesh.position.set(x, 0, z);
      coach.add(mesh);
      obj.only(0, mesh);
      return mesh;
    });
    // Lower the kerb edge five centimetres within the wheel-arch
    // clearance. The tyres and the two distant levels stay on the road.
    setBoarding = (phase, pads) => {
      const ease = t => t * t * (3 - 2 * t);
      const kneel = ease(Math.min(1, phase * 3));
      coach.position.y = -.025 * kneel;
      coach.rotation.z = -.019 * kneel;
      const angle = ease(Math.max(0, (phase - .25) / .75)) * 1.48;
      let mask = 0;
      doors.forEach((leaf, i) => {
        const entrance = i >> 1;
        const enabled = !pads || pads[entrance];
        leaf.rotation.y = enabled ? -g.leaves[i].sign * angle : 0;
        if (enabled && phase > .15) mask |= 1 << entrance;
      });
      if (mask !== openDoors) {
        openDoors = mask;
        relight();
      }
    };
  }
  obj.only(0, body, glass, trim, lights);
  body.name = 'paint';
  glass.name = 'glass';
  trim.name = 'trim';
  lights.name = 'lamps';

  if(g.handles){
    const handles=new THREE.Mesh(g.handles,finishes?.curbAlloy ?? mats.rackMetal);
    handles.name='Wagon door pulls';
    handles.castShadow=handles.receiveShadow=true;
    sprung.add(handles);
    obj.only(0, handles);
  }
  if(g.registration){
    g.registrationMaterial ??= new THREE.MeshStandardMaterial({ color: '#dce1db', roughness: .53, metalness: .12 });
    const plate = new THREE.Mesh(g.registration,g.registrationMaterial);
    sprung.add(plate);
    obj.only(0, plate);
  }
  if (g.stock) {
    const metal=finishes?.rackMetal ?? mats.rackMetal;
    const load=new THREE.Mesh(g.stock,metal);
    load.name='Work rack stock and tool chest';
    load.castShadow=load.receiveShadow=true;
    sprung.add(load);
    obj.only(0, load);
  }
  const wheels = [];
  for (const [x, z, dual] of g.wheelAt) {
    const wheel = dual ? g.wheelDual : g.wheel;
    // (A wheel says which of itself is rubber, and has a tread drawn on it. The kerb sedan's alloy has a finish of its own where a street gives one.)
    const tread = wheel.attributes.tyre ? mats.wheelTread : mats.wheel;
    const w = new THREE.Mesh(wheel, curbSedan ? finishes?.curbWheel ?? tread : tread);
    w.position.set(x, k.r, z);
    if (x < 0) w.scale.x = -1; // the rim face is modelled on +x; mirror it for the left side
    w.rotation.x = (i * 1.7 + x * 3 + z) % (Math.PI * 2); // so the spokes don't all line up
    w.castShadow = true;
    w.userData.wheel = true;
    w.userData.radius = k.r;
    // (A tyre with a tread is a blur while it is going round.)
    if (w.material === mats.wheelTread) w.onBeforeRender = tyreTurning;
    wheels.push(w);
    obj.add(w);
    obj.only(0, w);
  }

  // The middle distance: the same paint, glass and lamps on lighter geometry, the wheels in the trim.
  const mid = { body: solid(g.mid.body, paint), glass: new THREE.Mesh(g.mid.glass, glazing), trim: solid(g.mid.cabin.with(driver), mats.trim), lights: new THREE.Mesh(g.mid.lights, lens) };
  mid.body.name = 'paint:mid';
  mid.glass.name = 'glass:mid';
  mid.trim.name = 'trim:mid';
  mid.lights.name = 'lamps:mid';
  sprung.add(mid.body, mid.glass, mid.trim, mid.lights);
  obj.only(1, mid.body, mid.glass, mid.trim, mid.lights);
  // And what stands off the body by the distance it is seen from (a bus's nose display): a mesh each, in the trim's
  // metal or the lamps' light.
  for (const part of g.mid.standing ?? []) {
    const mesh = standsOff(part.of === 'lamps' ? new THREE.Mesh(part.geometry, lens) : solid(part.geometry, mats.trim), part);
    mesh.name = `${part.name}:mid`;
    sprung.add(mesh);
    obj.only(1, mesh);
  }
  // Far away: one mesh in this car's colour.
  const shell = hullFor(g.geometryKey, g.far, color);
  const far = solid(shell.running, opts.parked ? mats.hullParked : mats.hull);
  far.name = 'hull';
  sprung.add(far);
  obj.only(2, far);

  let braking = false, turn = 0, pitch = 0, roll = 0;
  const pivot = g.pivot;
  const relight = () => {
    lights.geometry = g.lampState(braking, turn, openDoors);
    mid.lights.geometry = g.mid.lampState(braking, turn);
    far.geometry = braking ? shell.braking : shell.running;
  };
  return {
    obj, wheels, wheelbase: k.wb, len: k.L, width: k.W, height: k.workRack ? WORK_RACK_TOP : k.H + (k.autonomous ? 0.62 : 0), kind,
    detail: obj,
    driver,
    ride: g.ride,
    setBoarding,
    lean(nose = 0, side = 0) {
      // Further off, the wheels are in the body's own meshes, and it stands level on them.
      if (obj.level !== 0) nose = side = 0;
      // (A mirrored car's +x side is on the world's other side.)
      else if (mirrored) side = -side;
      if (nose === pitch && side === roll) return;
      pitch = nose;
      roll = side;
      sprung.rotation.set(pitch, 0, roll);
      sprung.position.copy(pivot).applyEuler(sprung.rotation).negate().add(pivot);
    },
    setBraking(active) {
      if (braking === !!active) return;
      braking = !!active;
      relight();
    },
    setIndicator(direction = 0, lit = true) {
      // (A mirrored car's +x lamps are on the world's other side.)
      const side = lit ? Math.sign(direction) * (mirrored ? -1 : 1) : 0;
      if (side === turn) return;
      turn = side;
      relight();
    },
  };
}

export { VehicleFinishes };

// ------------------------------------------------------------------ building one kind

function geoFor(kind, curbSedan = false, busTrim, boarding = false) {
  const key = (curbSedan ? 'curb-sedan' : busTrim ? kind + ':' + busTrim : kind) + (boarding ? ':boarding' : '');
  let g = geoCache.get(key);
  if (!g) {
    const k = KINDS[kind];
    const build = (level) => atLevel(level, () => (k.bus ? buildBus(k, level, busTrim, boarding) : k.box ? buildBoxTruck(k, level) : buildCar(k, curbSedan, level)));
    g = build(0);
    g.geometryKey = key;
    g.mid = build(1);
    g.far = build(2).hull;
    g.cabin = occupied(g.trim, g.figures);
    g.mid.cabin = occupied(g.mid.trim, g.mid.figures);
    const stations = g.wheelAt.map(([, z]) => z);
    g.pivot = new THREE.Vector3(0, k.r, (Math.max(...stations) + Math.min(...stations)) / 2);
    g.ride = roomToRide(k, g);
    geoCache.set(key, g);
  }
  return g;
}

/**
 * A kind's trim with any one of its figures in it, or none, without a second mesh and without a
 * second copy of the trim: the trim's corners and every figure's are in one set of buffers, and
 * each choice is a geometry that shares them and has its own list of which to draw. `with(n)`
 * gives the trim and figure n, `with(null)` the trim alone; `looks` is how many figures there are.
 */
function occupied(trim, figures) {
  if (!figures?.length) return { looks: 0, with: () => trim };
  const all = merge([trim, ...figures]);
  const own = trim.attributes.position.count;
  const starts = [own];
  for (const figure of figures) starts.push(starts.at(-1) + figure.attributes.position.count);
  const Index = all.attributes.position.count > 65535 ? Uint32Array : Uint16Array;
  const made = new Map();
  return {
    looks: figures.length,
    with(n) {
      const key = n ?? -1;
      if (!made.has(key)) {
        const [from, to] = n == null ? [own, own] : [starts[n], starts[n + 1]];
        const index = new Index(own + to - from);
        for (let i = 0; i < own; i++) index[i] = i;
        for (let i = from; i < to; i++) index[own + i - from] = i;
        const geometry = new THREE.BufferGeometry();
        for (const name in all.attributes) geometry.setAttribute(name, all.attributes[name]);
        geometry.setIndex(new THREE.BufferAttribute(index, 1));
        geometry.boundingSphere = all.boundingSphere;
        made.set(key, geometry);
      }
      return made.get(key);
    },
  };
}

/**
 * How this kind rides (Ride.js), with its reach cut down to the room its own arches leave.
 * Over the top of a tyre an arch's lining is ARCH_ROOM away, and the usual reach is inside that.
 * But a lofted body's arch has a lip a little nearer than its lining, and a short car's rounded
 * corners bring both in closer still ahead of a wheel and behind it. So every corner of an arch
 * that stands close round a tyre (the paint in the tyre's own width, and the lining, which
 * crosses it from one end to the other) is tried at the most the body would lean, each way, and
 * the reach comes down until all of them are clear. (What is nearer than a thumb's width as built
 * is left out: that is in the wheel already, behind the tyre, and nothing here changes it.)
 */
function roomToRide(k, g) {
  const ride = rideOf(k);
  const CLEAR = 0.003, TOUCHING = 0.015;
  const close = [];
  const lining = new THREE.Color(LINING), tone = g.trim.attributes.color;
  const lined = (i) => Math.abs(tone.getX(i) - lining.r) < 1e-4 && Math.abs(tone.getY(i) - lining.g) < 1e-4 && Math.abs(tone.getZ(i) - lining.b) < 1e-4;
  g.wheel.computeBoundingBox();
  g.wheelDual?.computeBoundingBox();
  for (const geometry of [g.body, g.trim]) {
    const at = geometry.attributes.position;
    for (const [x, z, dual] of g.wheelAt) {
      const side = Math.sign(x), inner = Math.abs(x) + (dual ? g.wheelDual : g.wheel).boundingBox.min.x, outer = Math.abs(x) + k.tw / 2;
      for (let i = 0; i < at.count; i++) {
        const across = at.getX(i) * side, inTrim = geometry === g.trim;
        if (inTrim ? across < 0 || !lined(i) : across < inner || across > outer) continue;
        const off = Math.hypot(at.getY(i) - k.r, at.getZ(i) - z) - k.r;
        if (off < TOUCHING || off > ARCH_ROOM + CLEAR) continue;
        const p = new THREE.Vector3().fromBufferAttribute(at, i);
        // (The lining's corners are at its ends; over the tyre it is where they are, and the tyre's outer edge moves most.)
        if (inTrim) p.x = side * outer;
        close.push({ z, p: p.sub(g.pivot) });
      }
    }
  }
  const tip = new THREE.Euler(), p = new THREE.Vector3();
  const clearance = () => {
    const pitch = ride.reach[0] * (1 + OVERSHOOT) / (ride.base / 2), roll = ride.reach[1] * (1 + OVERSHOOT) / (ride.track / 2);
    let least = Infinity;
    for (const [nose, lift] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      tip.set(nose * pitch, 0, lift * roll);
      for (const one of close) {
        p.copy(one.p).applyEuler(tip).add(g.pivot);
        least = Math.min(least, Math.hypot(p.y - k.r, p.z - one.z) - k.r);
      }
    }
    return least;
  };
  for (let tries = 0; tries < 40 && clearance() < CLEAR; tries++) ride.reach = ride.reach.map((travel) => travel * 0.95);
  return ride;
}

const hullCache = new Map();
const SKY = new THREE.Color('#b9c4cf');

/** The far hull of one kind in one colour: the shared positions with this car's paint filled in, brakes off and on. */
function hullFor(key, base, color) {
  const id = key + ':' + color;
  let pair = hullCache.get(id);
  if (!pair) {
    // (Near to, the lacquer carries a little of the sky. Far off that is part of the colour.)
    const paint = new THREE.Color(color).lerp(SKY, 0.1);
    const colors = base.attributes.color.clone();
    for (let i = 0; i < base.userData.painted; i++) colors.setXYZ(i, paint.r, paint.g, paint.b);
    const lit = colors.clone();
    const [from, to] = base.userData.stops;
    for (let i = from; i < to; i++) lit.setXYZ(i, LIT.stop.r, LIT.stop.g, LIT.stop.b);
    const dressed = (attribute) => {
      const geometry = new THREE.BufferGeometry();
      for (const name of ['position', 'normal', 'glow']) geometry.setAttribute(name, base.attributes[name]);
      geometry.setIndex(base.index);
      geometry.setAttribute('color', attribute);
      geometry.boundingSphere = base.boundingSphere;
      return geometry;
    };
    pair = { running: dressed(colors), braking: dressed(lit) };
    hullCache.set(id, pair);
  }
  return pair;
}

export { DETAIL as VEHICLE_DETAIL };
