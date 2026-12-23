import { vehicleShadowTexture } from './VehicleShadow.js';
import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The cars on the street outside the lobby, modelled procedurally on everyday San Francisco
 * traffic: a mid-size and a compact sedan, an electric fastback, a hatchback, two sizes of SUV,
 * a high-roof delivery van and a 40-foot Muni-style bus.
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

// ------------------------------------------------------------------ the fleet

/**
 * Real-car proportions. L/W/H overall, wb wheelbase, fo front overhang, r tyre radius, tw tyre width,
 * clr sill height, nose/belt/deck heights, and the greenhouse's z stations (cowl, roof front/rear,
 * deck) as offsets from the front (+) and back (−) of the car.
 */
const KINDS = {
  // Toyota Camry-ish mid-size sedan.
  sedan: {
    L: 4.88, W: 1.84, H: 1.44, wb: 2.82, fo: 0.98, r: 0.34, tw: 0.23, clr: 0.2,
    nose: 0.74, belt: 0.98, deck: 1.0,
    cowl: 1.62, roofF: 2.44, roofR: 3.56, deckZ: 4.22, bpillar: 0.48,
    lights: 'sedan',
  },
  // Honda Civic-ish compact.
  compact: {
    L: 4.55, W: 1.8, H: 1.41, wb: 2.73, fo: 0.92, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.7, belt: 0.95, deck: 0.97,
    cowl: 1.52, roofF: 2.3, roofR: 3.4, deckZ: 4.02, bpillar: 0.47,
    lights: 'sedan',
  },
  // Tesla Model 3-ish electric fastback: short nose, long sloping roof.
  fastback: {
    L: 4.72, W: 1.85, H: 1.44, wb: 2.88, fo: 0.86, r: 0.35, tw: 0.24, clr: 0.18,
    nose: 0.66, belt: 0.94, deck: 0.98,
    cowl: 1.38, roofF: 2.2, roofR: 3.3, deckZ: 4.36, bpillar: 0.5,
    lights: 'slim',
  },
  // VW Golf-ish hatchback: chopped tail.
  hatch: {
    L: 4.28, W: 1.79, H: 1.46, wb: 2.63, fo: 0.88, r: 0.33, tw: 0.22, clr: 0.19,
    nose: 0.74, belt: 0.96, deck: 0.92,
    cowl: 1.5, roofF: 2.26, roofR: 3.86, deckZ: 4.18, bpillar: 0.52,
    lights: 'sedan', hatch: true,
  },
  // Toyota RAV4-ish compact SUV.
  suv: {
    L: 4.6, W: 1.86, H: 1.69, wb: 2.69, fo: 0.92, r: 0.37, tw: 0.24, clr: 0.3,
    nose: 0.98, belt: 1.12, deck: 1.06,
    cowl: 1.5, roofF: 2.2, roofR: 4.22, deckZ: 4.5, bpillar: 0.56,
    lights: 'suv', hatch: true,
  },
  // Short, upright car behind the Spear bicycle stand in IMG_0212.
  // Wheelbase, overhangs and roof height estimated against the bicycle wheels.
  curbWagon: {
    L:4.18,W:1.80,H:1.60,wb:2.55,fo:.82,r:.328,tw:.212,clr:.205,
    nose:.855,belt:1.005,deck:1.014,cowl:1.20,roofF:1.83,roofR:3.86,
    deckZ:4.07,bpillar:.53,lights:'pillar',hatch:true,
  },
  // Ford Explorer-ish mid-size SUV.
  suvL: {
    L: 5.05, W: 1.99, H: 1.78, wb: 3.02, fo: 0.92, r: 0.39, tw: 0.26, clr: 0.32,
    nose: 1.05, belt: 1.18, deck: 1.12,
    cowl: 1.56, roofF: 2.3, roofR: 4.66, deckZ: 4.94, bpillar: 0.6,
    lights: 'suv', hatch: true,
  },
  // Crew-cab pickup across Spear in IMG_0212. Dimensions are estimated.
  pickup: {
    L:5.62,W:2.02,H:1.88,wb:3.46,fo:.98,r:.39,tw:.265,clr:.35,
    nose:1.20,belt:1.29,deck:1.25,cowl:1.53,roofF:2.13,roofR:3.83,
    deckZ:3.99,bpillar:.52,lights:'truck',pickup:true,
  },
  // The short overhangs and cab-forward roof of the Jaguar I-PACE.
  waymo: {
    L: 4.68, W: 1.90, H: 1.56, wb: 2.99, fo: 0.83, r: 0.36, tw: 0.24, clr: 0.21,
    nose: 0.83, belt: 1.04, deck: 1.17, cowl: 1.25, roofF: 2.13, roofR: 3.63,
    deckZ: 4.38, bpillar: 0.49, lights: 'slim', hatch: true, autonomous: true,
  },
  // Mercedes Sprinter / Ford Transit-ish high-roof delivery van.
  van: {
    L: 5.93, W: 2.02, H: 2.72, wb: 3.66, fo: 1.0, r: 0.37, tw: 0.24, clr: 0.34,
    nose: 1.12, belt: 1.32, deck: 2.72,
    cowl: 0.86, roofF: 1.62, roofR: 1.62, deckZ: 2.05, bpillar: 0,
    lights: 'van', van: true,
  },
  // A 40-foot low-floor city bus in Muni's silver-and-red.
  bus: {
    L: 12.2, W: 2.59, H: 3.2, wb: 7.06, fo: 2.25, r: 0.5, tw: 0.3, clr: 0.3, belt: 1.2,
    lights: 'bus', bus: true,
  },
};

// The other white pickup in IMG_0212/0213 has a single row of seats and
// carries a pale load on a rack over its cab. It is a parked variant only.
KINDS.workPickup={...KINDS.pickup,roofR:3.01,deckZ:3.18,workRack:true};
/** Which kind each car index gets: mostly sedans and SUVs, with a van and a bus every so often. */
const SEQ = ['sedan', 'suv', 'compact', 'fastback', 'hatch', 'suvL', 'sedan', 'van', 'suv', 'compact', 'fastback', 'sedan', 'hatch', 'bus', 'suv', 'suvL'];

/** SF street paint: mostly white, silver, grey and black, with some colour. */
const PAINT = ['#eeeeea', '#b9bdc1', '#1b1d20', '#5e6368', '#1f3350', '#8e1c21', '#f4f4f0', '#2e4a3c', '#9aa3ab', '#33475f', '#6b1f2a', '#d8d2c4', '#2a2c30', '#3f6ea3'];

const BUS_SILVER = '#c9ccce';
const MUNI_RED = '#b3232b';
const VAN_WHITE = '#f1f1ee';

// ------------------------------------------------------------------ public API

let ready = null;
const geoCache = new Map();
const paintCache = new Map();
const streetFinishes = new WeakMap();
let mats = null;

/** Builds the shared materials and each kind's geometry. Resolves when cars can be made. */
export function loadCars() {
  return (ready ??= Promise.resolve().then(() => {
    mats = {
      glass: new THREE.MeshStandardMaterial({ color: '#25313b', roughness: 0.06, metalness: 0.7 }),
      cabinGlass: new THREE.MeshPhongMaterial({ color: '#52616a', transparent: true, opacity: 0.40, depthWrite: false }),
      trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 }),
      rackMetal: new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.44,
        emissive:'#191b1c',envMapIntensity:1.10}),
      lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
      wheel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45 }),
      shadow: new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.6, depthWrite: false }),
    };
    for (const k of Object.keys(KINDS)) geoFor(k);
  }));
}

/** The kinds `makeCar` can build, for callers that want to pick (`makeCar(i, { kind: 'bus' })`). */
export const CAR_KINDS = Object.keys(KINDS);

/**
 * Car number `i`: { obj, len, width, height, kind }. `obj` faces +Z with its wheels on y = 0, and
 * opts.driver seats a driver in the passenger vehicles.
 * Its wheels are child meshes (`userData.wheel`, `userData.radius`) that spin about local x.
 * `opts.kind` forces a kind; `opts.parked` never gives a bus; `opts.color` overrides the paint.
 */
export function makeCar(i, opts = {}) {
  if (!mats) throw new Error('makeCar() before loadCars() resolved');
  let kind = opts.kind ?? SEQ[((i % SEQ.length) + SEQ.length) % SEQ.length];
  if (opts.parked && kind === 'bus') kind = 'sedan';
  const k = KINDS[kind];
  const spearSedan = kind === 'sedan' && opts.parked && opts.spearSedan;
  const g = geoFor(kind, spearSedan);

  const color = opts.color ?? (k.autonomous ? '#fafaf7' : k.bus ? BUS_SILVER : k.van && i % 3 !== 0 ? VAN_WHITE : PAINT[(i * 5 + 3) % PAINT.length]);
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
  const glass = new THREE.Mesh(g.glass, k.bus ? (finishes?.busGlass ?? mats.glass) : (cabinGlass ?? mats.cabinGlass));
  const occupied = opts.driver && !k.bus && !k.autonomous;
  if (occupied && !g.occupiedTrim) g.occupiedTrim = merge([g.trim, driverGeometry(k)]);
  const trim = new THREE.Mesh(occupied ? g.occupiedTrim : g.trim, spearSedan ? finishes?.curbAlloy ?? mats.trim : mats.trim);
  trim.castShadow = true;
  trim.receiveShadow = true;
  const parkedLens=k.lights==='pillar' ? finishes?.parkedLens ?? mats.trim : mats.trim;
  const lights = new THREE.Mesh(g.lights, opts.parked && !opts.driver ? parkedLens : mats.lights);
  if (!g.shadowMaterial) {
    g.shadowMaterial = mats.shadow.clone();
    g.shadowMaterial.map = vehicleShadowTexture(k.W, k.L, k.W / 2 - k.tw / 2 - .04, axles(k));
    g.shadowMaterial.opacity = 0.81;
  }
  const blob = new THREE.Mesh(g.shadow, g.shadowMaterial);
  blob.renderOrder = -1;
  obj.add(blob, body, glass, trim, lights);

  if(g.handles){
    const handles=new THREE.Mesh(g.handles,finishes?.curbAlloy ?? mats.rackMetal);
    handles.name='Spear wagon door pulls';
    handles.castShadow=handles.receiveShadow=true;
    obj.add(handles);
  }
  if(g.registration){
    g.registrationMaterial ??= wagonRegistration();
    obj.add(new THREE.Mesh(g.registration,g.registrationMaterial));
  }
  if (g.stock) {
    const metal=finishes?.rackMetal ?? mats.rackMetal;
    const load=new THREE.Mesh(g.stock,metal);
    load.name='Spear work rack stock and tool chest';
    load.castShadow=load.receiveShadow=true;
    obj.add(load);
  }
  if (k.autonomous) addWaymoLettering(obj, k);
  for (const [x, z] of g.wheelAt) {
    const w = new THREE.Mesh(g.wheel, spearSedan ? finishes?.curbWheel ?? mats.wheel : mats.wheel);
    w.position.set(x, k.r, z);
    if (x < 0) w.scale.x = -1; // the rim face is modelled on +x; mirror it for the left side
    w.rotation.x = (i * 1.7 + x * 3 + z) % (Math.PI * 2); // so the spokes don't all line up
    w.castShadow = true;
    w.userData.wheel = true;
    w.userData.radius = k.r;
    obj.add(w);
  }
  return {
    obj, len: k.L, width: k.W, height: k.workRack ? WORK_RACK_TOP : k.H + (k.autonomous ? 0.62 : 0), kind,
    setBraking(active) {
      lights.geometry = active ? g.brakingLights : g.lights;
    },
  };
}

/** One set of paints and windows per street. All its cars share a curb-height reflection. */
export class VehicleFinishes {
  constructor(reflections, viewpoint) {
    this.envMap = reflections.environment(viewpoint);
    this.glass = reflections.clearGlass(viewpoint, {
      color: '#677479', reflectivity: 0.83, opacity: 0.49, side: THREE.FrontSide,
    });
    this.tintedGlass = reflections.clearGlass(viewpoint, {
      color: '#293545', reflectivity: 0.34, opacity: 0.86, side: THREE.FrontSide,
    });
    this.wagonGlass = reflections.clearGlass(viewpoint, {
      color: '#b2c0bd', reflectivity: .54, vertexColors: true, side: THREE.FrontSide,
    });
    const clearPane=this.wagonGlass.onBeforeCompile;
    this.wagonGlass.onBeforeCompile=(shader,renderer)=>{
      clearPane.call(this.wagonGlass,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace('#include <envmap_fragment>', `
        // Near normal incidence the seats show through. The street reflection
        // strengthens towards the ends of the car as the viewer walks past.
        float facing=clamp(abs(dot(normalize(vViewPosition),normal)),0.0,1.0);
        specularStrength *= .23+.77*pow(1.0-facing,2.0);
        #include <envmap_fragment>`);
    };
    this.wagonGlass.customProgramCacheKey=()=>'wagon-glass-angle';
    this.busGlass = reflections.glass(viewpoint, { color: '#26343d', reflectivity: 0.45 });
    this.parkedLens=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.23,
      metalness:.08,clearcoat:.9,clearcoatRoughness:.13,envMap:this.envMap});
    this.rackMetal=mats.rackMetal.clone();
    this.rackMetal.envMap=this.envMap;
    // The inset, rubber and bright casting share one mesh. Use the existing
    // vertex colours to keep reflections on the light metal and off the tyre.
    this.curbAlloy = this.rackMetal.clone();
    this.curbAlloy.emissive.setHex(0);
    this.curbAlloy.onBeforeCompile = shader => {
      shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
         float alloy = smoothstep(.035,.40,max(max(vColor.r,vColor.g),vColor.b));
         metalnessFactor = mix(.025,.65,alloy);
         roughnessFactor = mix(.85,.28,alloy);`);
    };
    // The wheel is silver-coated alloy with a clear finish. Its metal flakes
    // reflect the curb scene, while the pale coating also scatters daylight.
    this.curbWheel = new THREE.MeshPhysicalMaterial({vertexColors:true,envMap:this.envMap,
      envMapIntensity:1.65,clearcoat:.58,clearcoatRoughness:.21});
    this.curbWheel.onBeforeCompile = shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
        #include <metalnessmap_fragment>
        float coatMask=smoothstep(.15,.52,max(max(vColor.r,vColor.g),vColor.b));
        metalnessFactor=mix(.06,.32,coatMask);
        roughnessFactor=mix(.74,.29,coatMask);`).replace('#include <lights_physical_fragment>',`
        #include <lights_physical_fragment>
        material.clearcoat *= coatMask;`);
    };
    this.paints = new Map();
  }

  setEnvironment(texture) {
    this.envMap = texture;
    for (const material of [this.glass, this.tintedGlass, this.wagonGlass, this.busGlass, this.rackMetal, this.parkedLens, this.curbAlloy, this.curbWheel, ...this.paints.values()]) {
      material.envMap = texture;
      material.needsUpdate = true;
    }
  }
}

function finishesFor(reflections) {
  if (!streetFinishes.has(reflections)) streetFinishes.set(reflections, new VehicleFinishes(reflections, 'traffic'));
  return streetFinishes.get(reflections);
}

// The two handles sit just ahead of their own door edges. The fuel door
// in IMG_0212 is a useful independent landmark on the rear quarter panel.
const wagonDoors = {handles:[.27,-.74], handleHeight:.915, pillar:.09, rake:.30, rearDivider:-.96};

// Shade the shut lines directly on the curved paint. The pixel footprint
// softens a 3.5 mm gap into a partial pixel when viewed from across the sidewalk.
function vehiclePaint(color, envMap, k) {
  if (k.bus) return new THREE.MeshStandardMaterial({
    color, metalness: 0.4, roughness: 0.24, envMap: envMap ?? null, envMapIntensity: 0.85,
  });
  const material = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.26, metalness: 0.50, clearcoat: 1, clearcoatRoughness: 0.082,
    envMap: envMap ?? null, envMapIntensity: 1.55,
  });
  if(k.lights==='pillar')material.defines={...material.defines,SPEAR_FUEL_DOOR:1};
  const front = k.L / 2 - k.cowl - 0.08;
  const pillar = k===KINDS.curbWagon ? wagonDoors.pillar : k.workRack ? k.L/2-k.deckZ+.04 : k.van ? k.L / 2 - k.deckZ : (k.L - k.roofF - k.roofR) / 2 + 0.1;
  const rear = k.pickup ? k.L/2-k.deckZ+.04 : k.van ? pillar - 1.3 : axles(k)[1] + k.r + 0.12;
  material.onBeforeCompile = shader => {
    shader.uniforms.doorEdges = { value: new THREE.Vector3(rear, pillar, front) };
    shader.uniforms.doorWidth = { value: k.W / 2 };
    shader.uniforms.rearSweep = { value: k.van || k.workRack ? 0 : k===KINDS.curbWagon ? .115 : .28 };
    shader.uniforms.cargoTop = { value: k.van ? k.H - 0.20 : k.belt };
    shader.uniforms.doorHeights = { value: new THREE.Vector2(k.clr + 0.14, k.belt) };
    shader.vertexShader = 'varying vec3 panelPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n panelPosition = position;');
    shader.fragmentShader = `
      varying vec3 panelPosition;
      uniform vec3 doorEdges;
      uniform float doorWidth, rearSweep, cargoTop;
      uniform vec2 doorHeights;

      float doorGap(vec2 p, float lo, float hi) {
        // Rounded lower corners; the top ends at the window sill.
        float mid = 0.5 * (lo + hi);
        vec2 q = vec2(abs(p.x - mid) - (hi-lo)*0.5, doorHeights.x - p.y) + 0.045;
        float dist = length(max(q,0.0)) + min(max(q.x,q.y),0.0) - 0.045;
        float pixel = max(fwidth(dist),0.0001);
        float halfGap = 0.00175;
        return clamp((min(dist+pixel*0.5,halfGap)-max(dist-pixel*0.5,-halfGap))/pixel,0.0,1.0);
      }
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rise = smoothstep(doorHeights.x, doorHeights.y, panelPosition.y);
      float rear = doorEdges.x - rearSweep*rise;
      vec2 p = panelPosition.zy;
      float cab = doorGap(p,doorEdges.y,doorEdges.z) * (1.0-smoothstep(doorHeights.y-0.028,doorHeights.y,p.y));
      float back = doorGap(p,rear,doorEdges.y) * (1.0-smoothstep(cargoTop-0.028,cargoTop,p.y));
      float gap = max(cab,back) * smoothstep(0.82,0.91,abs(panelPosition.x)/doorWidth);
      #ifdef SPEAR_FUEL_DOOR
        float circle=abs(length(p-vec2(-1.19,.856))-.104);
        float aa=max(fwidth(circle),.0005);
        float fuel=clamp((.0018+.5*aa-circle)/aa,0.,1.);
        gap=max(gap,fuel*smoothstep(.84,.92,panelPosition.x/doorWidth));
      #endif
      outgoingLight *= 1.0 - 0.80*gap;
      #include <opaque_fragment>
    `);
    if(k!==KINDS.curbWagon)return;
    shader.uniforms.gripCenters={value:new THREE.Vector2(...wagonDoors.handles)};
    shader.uniforms.gripHeight={value:wagonDoors.handleHeight};
    shader.fragmentShader='uniform vec2 gripCenters; uniform float gripHeight;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Shallow oval stamping behind the lever. Its gradient tips both
        // paint and clearcoat reflections continuously into the pressed cup.
        vec2 delta=panelPosition.zy-vec2(gripCenters.x,gripHeight);
        if(abs(panelPosition.z-gripCenters.y)<abs(delta.x))delta.x=panelPosition.z-gripCenters.y;
        vec2 ellipse=delta/vec2(.079,.043);
        float bowl=max(0.0,1.0-dot(ellipse,ellipse));
        float recess=-.016*bowl*bowl*smoothstep(.86,.92,abs(panelPosition.x)/doorWidth);
        vec3 across=dFdx(-vViewPosition), down=dFdy(-vViewPosition);
        vec3 u=cross(down,normal), v=cross(normal,across);
        float area=dot(across,u);
        vec3 tilt=(dFdx(recess)*u+dFdy(recess)*v)*sign(area)/max(abs(area),1e-10);
        normal=normalize(normal-tilt);`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          clearcoatNormal=normalize(clearcoatNormal-tilt);
        #endif`);
  };
  return material;
}

// ------------------------------------------------------------------ building one kind

function geoFor(kind, spearSedan = false) {
  const key = spearSedan ? 'spear-curb-sedan' : kind;
  let g = geoCache.get(key);
  if (!g) {
    const k = KINDS[kind];
    g = k.bus ? buildBus(k) : buildCar(k, spearSedan);
    geoCache.set(key, g);
  }
  return g;
}

/** The front and rear axle z positions. */
function axles(k) {
  const zf = k.L / 2 - k.fo;
  return [zf, zf - k.wb];
}

/**
 * The sill line from back to front at height `clr`, with an arch cut over each axle.
 * Points are [z, y] and run rear → front.
 */
function sill(k, zs) {
  const pts = [];
  const R = k.r + 0.07;
  const s = Math.asin(Math.max(-1, (k.clr - k.r) / R));
  for (const za of [...zs].sort((a, b) => a - b)) {
    const n = 12;
    for (let j = 0; j <= n; j++) {
      const t = Math.PI - s - ((Math.PI - 2 * s) * j) / n;
      pts.push([za + R * Math.cos(t), k.r + R * Math.sin(t)]);
    }
  }
  return pts;
}

/** Extrudes a [z, y] profile (any winding) across x, centred, `w` wide, with rounded edges. */
function extrudeProfile(pts, w, bevel = 0.05) {
  const shape = new THREE.Shape(pts.map(([z, y]) => new THREE.Vector2(z, y)));
  const bt = Math.min(bevel, w / 4);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: w - 2 * bt,
    steps: 5,
    bevelEnabled: bevel > 0,
    bevelThickness: bt,
    bevelSize: bevel * 0.8,
    bevelOffset: -bevel * 0.8, // keep the outline where the profile says
    bevelSegments: 3,
    curveSegments: 6,
  });
  // Shape x → world z, extrusion → world x, centred on x = 0.
  geo.rotateY(-Math.PI / 2);
  geo.translate(w / 2 - bt, 0, 0);
  return geo;
}

/** Insets a convex [z, y] polygon by d (each edge moves inward, corners re-intersected). */
function inset(pts, d) {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [a, b] = [pts[i], pts[(i + 1) % n]];
    area += a[0] * b[1] - b[0] * a[1];
  }
  const sgn = area > 0 ? 1 : -1;
  const lines = pts.map((a, i) => {
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const l = Math.hypot(dx, dy) || 1;
    const nx = (-dy / l) * sgn, ny = (dx / l) * sgn; // inward normal
    return { p: [a[0] + nx * d, a[1] + ny * d], v: [dx, dy] };
  });
  return lines.map((L1, i) => {
    const L0 = lines[(i - 1 + n) % n];
    const cr = L0.v[0] * L1.v[1] - L0.v[1] * L1.v[0];
    if (Math.abs(cr) < 1e-9) return L1.p;
    const t = ((L1.p[0] - L0.p[0]) * L1.v[1] - (L1.p[1] - L0.p[1]) * L1.v[0]) / cr;
    return [L0.p[0] + L0.v[0] * t, L0.p[1] + L0.v[1] * t];
  });
}

/** Keeps the part of a convex [z, y] polygon on the `keep` side (−1 below, +1 above) of z = z0. */
function clipZ(pts, z0, keep) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    const ina = (a[0] - z0) * keep >= 0, inb = (b[0] - z0) * keep >= 0;
    if (ina) out.push(a);
    if (ina !== inb) {
      const t = (z0 - a[0]) / (b[0] - a[0]);
      out.push([z0, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** A flat side panel (a window) in the plane x = x0, from a [z, y] polygon, facing ±x. */
function sidePanel(pts, x0, facing) {
  const tris = THREE.ShapeUtils.triangulateShape(pts.map(([z, y]) => new THREE.Vector2(z, y)), []);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts.flatMap(([z, y]) => [x0, y, z]), 3));
  geo.setIndex(tris.flat());
  geo.computeVertexNormals();
  if (Math.sign(geo.attributes.normal.getX(0)) !== facing) flip(geo);
  return geo;
}

/** A quad across the car between two [z, y] points, inset `ix` from each side of width w. */
function crossQuad(a, b, w, ix, lift = 0.006) {
  const dz = b[0] - a[0], dy = b[1] - a[1];
  const l = Math.hypot(dz, dy);
  // Outward normal of the slope: forwards on the front half of the car, backwards on the rear.
  let nz = -dy / l, ny = dz / l;
  if (nz * (a[0] + b[0]) < 0) { nz = -nz; ny = -ny; }
  const x = w / 2 - ix;
  const o = [nz * lift, ny * lift];
  const v = [
    [-x, a[1] + o[1], a[0] + o[0]], [x, a[1] + o[1], a[0] + o[0]],
    [x, b[1] + o[1], b[0] + o[0]], [-x, b[1] + o[1], b[0] + o[0]],
  ];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3));
  geo.setIndex([0, 1, 2, 0, 2, 3]);
  geo.computeVertexNormals();
  const n = geo.attributes.normal;
  if (n.getY(0) * ny + n.getZ(0) * nz < 0) flip(geo);
  return geo;
}

function flip(geo) {
  const idx = geo.index;
  if (idx) {
    for (let i = 0; i < idx.count; i += 3) {
      const t = idx.getX(i + 1);
      idx.setX(i + 1, idx.getX(i + 2));
      idx.setX(i + 2, t);
    }
  } else {
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i += 3) {
      const t = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)];
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, ...t);
    }
  }
  geo.computeVertexNormals();
}

// The two lobby viewpoints show a dark rack, pale longitudinal stock and
// a cross-bed tool chest. Dimensions and the obscured tie points are estimates.
const WORK_RACK_TOP=2.17;
function workPickupRack(k) {
  const parts=[],stock=[], half=k.W*.43;
  const rail='#474c4c', edge='#9da4a4', aluminum='#c7cac7';
  const front=-.47,rear=-2.49,barY=2.035;
  const tube=(target,x,y,z,length,r,color)=>{
    const geo=new THREE.CylinderGeometry(r,r,length,10).rotateX(Math.PI/2).translate(x,y,z);
    target.push(tint(geo,color));
  };
  for(const side of [-1,1]){
    const x=side*half;
    for(const z of [rear,front]){
      parts.push(cbox(.15,.028,.21,x,k.deck+.026,z,rail));
      parts.push(cbox(.043,barY-k.deck,.048,x,(barY+k.deck)/2,z,rail));
      parts.push(cbox(.046,.28,.037,x,barY-.116,z+(z===rear?.087:-.087),edge,z===rear?.59:-.59));
    }
    parts.push(cbox(.049,.055,3.92,x,barY,-.70,rail));
    parts.push(cbox(.019,.013,3.89,x+side*.025,barY+.016,-.70,edge));
  }
  for(const z of [rear,front,1.12])parts.push(cbox(2*half+.09,.047,.047,0,barY+.016,z,rail));
  for(const [x,len,offset,r] of [[-.60,5.19,.004,.034],[-.50,4.68,-.13,.024],[.58,4.26,-.27,.025]]){
    tube(stock,x,2.10+r*.25,offset,len,r,'#e1e1dc');
    for(const z of [-1.82,.82])tube(parts,x,2.10+r*.25,z,.028,r+.003,rail);
    tube(stock,x,2.10+r*.25,offset+len/2-.005,.012,r*.80,'#858f92');
  }
  for(const x of [-half,half])for(const z of [rear,front])
    parts.push(cbox(.032,WORK_RACK_TOP-barY,.039,x,(WORK_RACK_TOP+barY)/2,z,edge));
  const toolZ=-.76;
  stock.push(cbox(k.W*.94,.247,.41,0,k.deck-.065,toolZ,'#8b9494'));
  stock.push(cbox(k.W*.96,.033,.447,0,k.deck+.076,toolZ,aluminum));
  parts.push(cbox(k.W*.94,.010,.017,0,k.deck+.054,toolZ+.212,rail));
  for(const x of [-.48,.48])parts.push(cbox(.098,.041,.016,x,k.deck+.005,toolZ+.214,'#596366'));
  // Low stamped tread catches light across the lid and top of the box face.
  for(let row=0;row<5;row++)for(let i=0;i<28;i++){
    const x=(i-13.5)*.064+(row%2)*.020;
    const ridge=new THREE.BoxGeometry(.004,.003,.031);
    ridge.rotateY((row%2?1:-1)*.69).translate(x,k.deck+.094,toolZ+(row-2)*.075);
    stock.push(tint(ridge,'#ccd2cf'));
  }
  return {frame:merge(parts),stock:merge(stock)};
}

/** A box with every vertex painted one colour (for the vertex-coloured trim and lights). */
function cbox(w, h, d, x, y, z, color, rx = 0) {
  const geo = new THREE.BoxGeometry(w, h, d, w > 0.4 ? 4 : 1);
  if (rx) geo.rotateX(rx);
  geo.translate(x, y, z);
  return tint(geo, color);
}

function tint(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}

/** Merge, dropping attributes some parts lack (ShapeGeometry and BoxGeometry both have uv/normal). */
function merge(list) {
  const keep = ['position', 'normal', 'color'];
  const clean = list.map((g) => {
    const gi = g.index ? g.toNonIndexed() : g;
    for (const name of Object.keys(gi.attributes)) if (!keep.includes(name)) gi.deleteAttribute(name);
    if (!gi.attributes.normal) gi.computeVertexNormals();
    return gi;
  });
  const hasColor = clean.some((g) => g.attributes.color);
  if (!hasColor) for (const g of clean) g.deleteAttribute('color');
  const out = mergeGeometries(clean, false);
  out.computeBoundingSphere();
  return out;
}

// Running and braking share one draw and the same shaped lamp surfaces. Only
// the color buffer differs, so queued cars can brake independently.
function lampGeometry(fixed, stops, k) {
  const lenses = merge(stops);
  const lights = deform(merge([...fixed, lenses]), k);
  const colors = lights.attributes.color.clone();
  const on = new THREE.Color('#ff4636');
  for (let i = colors.count - lenses.attributes.position.count; i < colors.count; i++) {
    colors.setXYZ(i, on.r, on.g, on.b);
  }
  const brakingLights = new THREE.BufferGeometry();
  brakingLights.setAttribute('position', lights.attributes.position);
  brakingLights.setAttribute('normal', lights.attributes.normal);
  brakingLights.setAttribute('color', colors);
  brakingLights.boundingSphere = lights.boundingSphere;
  return { lights, brakingLights };
}

// Lay narrow strips on the same curved surface as the windshield. Splitting
// across its crown keeps the wiper blades and heater wires against the glass.
function glassStrip(point, from, to, thickness, lift, color) {
  const vertices = [], indices = [];
  for (let i = 0; i <= 6; i++) {
    const [u, v] = lerp2(from, to, i / 6);
    for (const offset of [-thickness / 2, thickness / 2]) {
      const [x, y, z] = point(u, v + offset);
      vertices.push(x, y + 0.003, z + lift);
    }
    if (i > 0) {
      const n = i * 2;
      indices.push(n - 2, n, n - 1, n, n + 1, n - 1);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return tint(geometry, color);
}

/** Subdivides a polygon's edges so later bending (deform) has vertices to work with. */
function densify(pts, step = 0.22) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    out.push(a);
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step);
    for (let j = 1; j < n; j++) out.push(lerp2(a, b, j / n));
  }
  return out;
}

/**
 * Rounds a kind's flat-sided parts: the corners pull in towards the nose and tail (rounded in plan),
 * the sides tuck in at the sill and the shoulder, and the greenhouse leans in towards the roof.
 * Applied the same way to body, glass, trim and lights so everything stays on the skin.
 */
function deform(geo, k) {
  const p = geo.attributes.position;
  const half = k.L / 2;
  const normals = geo.attributes.normal;
  const normal = new THREE.Vector3();
  const rz = k.bus ? 0.45 : 0.8, pz = k.bus ? 0.05 : 0.12;
  const belt = k.belt, top = k.H;
  const axlesZ = k.van || k.bus ? null : axles(k);
  const stamp = new THREE.Vector3();
  const lean = k.bus ? 0.025 : k.van || k.lights==='pillar' ? 0.08 : 0.14;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), z = p.getZ(i);
    const e = Math.min(1, Math.max(0, (Math.abs(z) - (half - rz)) / rz));
    let s = 1 - pz * e * e;
    if (y > belt) s *= 1 - lean * Math.min(1, (y - belt) / (top - belt));
    else {
      const u = Math.min(1, Math.max(0, (y - k.clr) / (belt - k.clr)));
      s *= 1 - 0.04 * (2 * u - 1) ** 4;
    }
    let dy = 0, dz = 0;
    if (axlesZ) {
      panelStamp(stamp, y, z, k, axlesZ);
      s += stamp.x;
      dy = stamp.y;
      dz = stamp.z;
    }
    const x = p.getX(i), side = x / (k.W / 2);
    // A curved bumper sweeps back at the corners. Bend the lights and trim
    // with the same profile and rotate their surface normals for reflections.
    const sweep = k.bus ? 0 : 0.23 * Math.sign(z) * e * e;
    p.setXYZ(i, x * s, y, z - sweep * side * side);
    normal.fromBufferAttribute(normals, i);
    normal.x = (normal.x + normal.z * 2 * sweep * side / (k.W / 2)) / s;
    if (y > belt && y < top) normal.y += normal.x * x * lean / (top - belt);
    normal.y -= normal.x * x * dy;
    normal.z -= normal.x * x * dz;
    normal.normalize();
    normals.setXYZ(i, normal.x, normal.y, normal.z);
  }
  p.needsUpdate = true;
  geo.computeBoundingSphere();
  return geo;
}

/** Dark wheel-well liners: a half tube inside each arch, facing inwards. */
function archLiners(k, zs, w) {
  const R = k.r + 0.065;
  const s = Math.asin(Math.max(-1, (k.clr - k.r) / R));
  return zs.map((za) => {
    const g = new THREE.CylinderGeometry(R, R, w, 16, 1, true, s, Math.PI - 2 * s);
    g.rotateZ(Math.PI / 2);
    g.translate(0, k.r, za);
    flip(g);
    return tint(g, '#0b0b0c');
  });
}

/** The ground blob under a car, slightly larger than its footprint. */
function blobGeo(k) {
  const g = new THREE.PlaneGeometry(k.W + 0.7, k.L + 0.9);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0.012, 0);
  return g;
}

// The curbside sedan in IMG_0212 has nine narrow cast spokes. Cutting the
// openings from one face preserves the radiused web joining the rim and hub.
function curbWheelFace(ri, h) {
  const face=new THREE.Shape();
  const circle=(path,x,y,radius,count,dir)=>{
    path.moveTo(x+radius,y);
    for(let j=1;j<count;j++){
      const angle=dir*2*Math.PI*j/count;
      path.lineTo(x+radius*Math.cos(angle),y+radius*Math.sin(angle));
    }
    path.closePath();
  };
  circle(face,0,0,ri-.002,64,1);
  for(let i=0;i<9;i++){
    const angle=2*Math.PI*i/9,cos=Math.cos(angle),sin=Math.sin(angle);
    const turn=(x,y)=>[x*cos-y*sin,x*sin+y*cos];
    const hole=new THREE.Path(),outer=ri-.009;
    hole.moveTo(...turn(-.015,.074));
    hole.quadraticCurveTo(...turn(-.019,.074),...turn(-.023,.081));
    hole.lineTo(...turn(-.067,outer-.014));
    hole.quadraticCurveTo(...turn(-.070,outer-.009),...turn(-.062,outer-.008));
    hole.quadraticCurveTo(...turn(0,outer+.007),...turn(.062,outer-.008));
    hole.quadraticCurveTo(...turn(.070,outer-.009),...turn(.067,outer-.014));
    hole.lineTo(...turn(.023,.081));
    hole.quadraticCurveTo(...turn(.019,.074),...turn(.015,.074));
    hole.closePath();face.holes.push(hole);
  }
  const parts=[];
  for(let i=0;i<5;i++){
    const angle=2*Math.PI*i/5,x=.055*Math.sin(angle),z=.055*Math.cos(angle);
    const seat=new THREE.Path();
    circle(seat,x,-z,.0147,14,-1);
    face.holes.push(seat);
    const pocket=new THREE.CylinderGeometry(.015,.014,.006,18).translate(x,h*.61,z);
    parts.push(tint(pocket,'#343635'));
    const nut=new THREE.CylinderGeometry(.0087,.0095,.012,6).translate(x,h*.64,z);
    parts.push(tint(nut,'#c2c1b9'));
  }
  const casting=new THREE.ExtrudeGeometry(face,{depth:.011,bevelThickness:.002,
    bevelSize:.0018,bevelSegments:1,curveSegments:4,steps:1});
  const pos=casting.attributes.position;
  for(let i=0;i<pos.count;i++){
    const radius=Math.hypot(pos.getX(i),pos.getY(i));
    const shoulder=THREE.MathUtils.smoothstep(radius,.070,ri-.020);
    pos.setZ(i,pos.getZ(i)+.018*shoulder);
  }
  casting.computeVertexNormals();
  // The face rolls gently across each spoke. Smooth the face normals to
  // carry the window highlight along the cast edge without extra triangles.
  const normals=casting.attributes.normal,normal=new THREE.Vector3();
  const pitch=2*Math.PI/9;
  for(let i=0;i<pos.count;i++){
    if(normals.getZ(i)<.93)continue;
    const x=pos.getX(i),y=pos.getY(i),r=Math.hypot(x,y);
    if(r<.070 || r>ri-.008)continue;
    const angle=Math.atan2(y,x),mid=Math.round((angle-Math.PI/2)/pitch-.5)*pitch+pitch/2+Math.PI/2;
    const across=r*Math.sin(angle-mid);
    const width=.014+.006*(1-THREE.MathUtils.smoothstep(r,.08,ri));
    const slope=.25*THREE.MathUtils.clamp(across/width,-1,1);
    normal.set(-.10*x/r-slope*Math.sin(mid),-.10*y/r+slope*Math.cos(mid),1).normalize();
    normals.setXYZ(i,normal.x,normal.y,normal.z);
  }
  parts.push(tint(casting.rotateX(-Math.PI/2).translate(0,h*.63,0),'#e6e8e6'));
  const lip=new THREE.LatheGeometry([[ri-.006,h*.86],[ri-.004,h*.91],
    [ri+.001,h*.91],[ri+.004,h*.86],[ri+.003,h*.80]].map(([x,y])=>new THREE.Vector2(x,y)),64);
  parts.push(tint(lip,'#d2d1ca'));
  for(const [radius,y,height,color] of [[.038,h*.76,.006,'#545653'],[.035,h*.79,.006,'#c3c3bc']]){
    parts.push(tint(new THREE.CylinderGeometry(radius-.001,radius,height,32).translate(0,y,0),color));
  }
  // The cap has a small subdued diagonal mark; the brand isn't legible.
  for(const dz of [-.003,.003]){
    const mark=new THREE.BoxGeometry(.013,.0008,.003).rotateY(-.72);
    parts.push(tint(mark.translate(0,h*.79+.0036,dz),'#898b88'));
  }
  return parts;
}

// The wheel visible between the 201 Spear pulls has a near-black stamped
// centre. Vent count and dish depth are estimated from the unobstructed arc.
function pressedSteelFace(radius, halfWidth) {
  // Work in polar sections. Each pressed opening has its own turned-under
  // lip, so no triangle spans the dish or cuts across an adjacent vent.
  const positions=[],indices=[];
  const halfPitch=Math.PI/12, ventRadius=.704, radialSpan=.176;
  const faceHeight=r=>halfWidth*(.59+.32*(1-THREE.MathUtils.smoothstep(r,.32,.66))
    +.18*THREE.MathUtils.smoothstep(r,.78,.97));
  for(let vent=0;vent<12;vent++){
    const sector=2*halfPitch*vent,base=positions.length/3;
    for(let ring=0;ring<3;ring++)for(let i=0;i<16;i++){
      const a=i*Math.PI/8, u=Math.cos(a),v=Math.sin(a);
      const edge=Math.max(Math.abs(u),Math.abs(v));
      const phi=sector+(ring===2?halfPitch/edge:ring===1?.152:.137)*u;
      const r=ventRadius+(ring===2?radialSpan/edge:ring===1?.121:.105)*v;
      positions.push(radius*r*Math.cos(phi),faceHeight(r)-(ring===0?.004:0),radius*r*Math.sin(phi));
    }
    for(let j=0;j<2;j++)for(let i=0;i<16;i++){
      const a=base+16*j+i,b=base+16*j+(i+1)%16;
      indices.push(a,a+16,b+16,a,b+16,b);
    }
  }
  const pressing=new THREE.BufferGeometry();
  pressing.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  pressing.setIndex(indices);pressing.computeVertexNormals();
  const turn=(profile,color)=>tint(new THREE.LatheGeometry(profile.map(([r,h])=>
    new THREE.Vector2(radius*r,h)),96),color);
  const outer=ventRadius+radialSpan,inner=ventRadius-radialSpan;
  const rim=turn([[1.021,.72*halfWidth],[1.021,.82*halfWidth],[1.012,.88*halfWidth],
    [.98,.85*halfWidth],[.95,faceHeight(.95)],[outer-.002,faceHeight(outer)]],'#505253');
  const center=turn([[inner+.002,faceHeight(inner)],[.46,faceHeight(.46)],
    [.34,.92*halfWidth],[.27,.95*halfWidth],[0,.95*halfWidth]],'#454747');
  const parts=[tint(pressing,'#46484a'),rim,center];
  for(let i=0;i<5;i++){
    const angle=i*Math.PI*2/5;
    const lug=new THREE.CylinderGeometry(.009,.012,.014,6);
    parts.push(tint(lug.translate(.050*Math.cos(angle),halfWidth*.98,.050*Math.sin(angle)),'#656665'));
  }
  const hub=new THREE.LatheGeometry([[.036,.89],[.034,1.04],[.027,1.09],[0,1.09]]
    .map(([r,h])=>new THREE.Vector2(r,halfWidth*h)),20);
  parts.push(tint(hub,'#3f4141'));
  return parts;
}

/**
 * The wheel, axis along x with its rim face on +x: a lathed tyre with rounded sidewalls, a dark
 * rim well, a brake disc, cast spokes, a rim lip and a centre cap.
 */
function wheelGeo(r, tw, { insetRim=false, graphite=false, straightSpokes=false, steel=false }={}) {
  const ri = r * (straightSpokes ? .724 : .68), h = tw / 2;
  const parts = [];
  const shoulder = [
    [ri - 0.01, 0.80], [ri + 0.008, 0.86], [r*0.76, 0.98], [r*0.84, 1.02],
    [r*0.91, 0.97], [r*0.96, 0.86], [r*0.989, 0.68], [r, 0.43],
  ];
  const prof = (insetRim ? [...shoulder.map(([rad, width]) => [rad, -width*h]),
    ...shoulder.slice().reverse().map(([rad, width]) => [rad, width*h])] : [
    [ri - 0.01, -h * 0.8], [r * 0.86, -h], [r * 0.96, -h * 0.86], [r, -h * 0.45],
    [r, h * 0.45], [r * 0.96, h * 0.86], [r * 0.86, h], [ri - 0.01, h * 0.8],
  ]).map(([a, b]) => new THREE.Vector2(a, b));
  parts.push(tint(new THREE.LatheGeometry(prof, insetRim ? 48 : 28), '#151515'));
  const disc = (rad, y, col, seg = 12) => {
    const c = new THREE.CircleGeometry(rad, seg);
    c.rotateX(-Math.PI / 2);
    c.translate(0, y, 0);
    return tint(c, col);
  };
  parts.push(disc(ri, h * 0.1, '#1d1e20'));
  parts.push(disc(ri * 0.78, h * 0.25, steel ? '#212323' : straightSpokes ? '#444744' : '#6d7074', straightSpokes ? 32 : 12));
  parts.push(disc(ri * 0.3, h * 0.3, '#3b3d40', 10));
  if (straightSpokes) {
    for(const radius of [ri*.61,ri*.71]){
      const track=new THREE.RingGeometry(radius-.0012,radius+.0012,40);
      parts.push(tint(track.rotateX(-Math.PI/2).translate(0,h*.25+.0005,0),'#696b66'));
    }
    parts.push(...curbWheelFace(ri,h));
    for(const [radius,offset] of [[r*.80,h*.997],[r*.88,h*1.00]]){
      const bead=new THREE.TorusGeometry(radius,.0012,5,64).rotateX(Math.PI/2);
      // Offsetting the rim below also moves these sidewall ridges back.
      parts.push(tint(bead.translate(0,offset+.004,0),'#1c1c1b'));
    }
  } else if (steel) {
    parts.push(...pressedSteelFace(ri,h));
  } else {
    const ring = new THREE.RingGeometry(ri - 0.022, ri + 0.004, 28, 1);
    ring.rotateX(-Math.PI / 2);
    ring.translate(0, h * 0.82, 0);
    parts.push(tint(ring, graphite ? '#41454a' : '#c3c7cb'));
    const spokeCount = graphite ? 10 : 5;
    for (let spoke = 0; spoke < spokeCount; spoke++) {
      const angle = spoke * Math.PI * 2 / spokeCount;
      for (const side of [-1, 1]) {
        const branch = new THREE.BoxGeometry(r * (graphite ? 0.06 : 0.084), 0.024, ri * 0.84);
        branch.rotateY(side * 0.18).translate(side * ri * 0.11, h * 0.65, ri * 0.57);
        branch.rotateY(angle);
        parts.push(tint(branch, graphite ? '#383d42' : '#bec4c8'));
      }
      const bolt = new THREE.CylinderGeometry(0.012, 0.012, 0.013, 6);
      bolt.translate(0, h * 0.82, ri * 0.25).rotateY(angle);
      parts.push(tint(bolt, '#575c60'));
    }
    const cap = new THREE.CylinderGeometry(r * 0.14, r * 0.16, 0.04, 10);
    cap.translate(0, h * 0.68, 0);
    parts.push(tint(cap, graphite ? '#383b3f' : '#9a9ea3'));
  }
  if (insetRim) {
    // The curb alloy lip almost meets the sidewall. Deeper rims on the
    // other models sit farther back from the shoulder.
    const setback=straightSpokes ? .004 : .023;
    for (const rim of parts.slice(1)) rim.translate(0,-setback,0);
  }
  const g = merge(parts);
  g.rotateZ(-Math.PI / 2);
  return g;
}

// ------------------------------------------------------------------ cars, SUVs, the van

// A seated driver shares the opaque trim batch. Only occupied variants allocate
// this extra buffer, and all moving cars of a kind reuse it.
function driverGeometry(k) {
  const x = -k.W * (k.van ? 0.95 : 0.9) * 0.24;
  const cowl = k.L / 2 - k.cowl;
  const z = cowl - (k.van ? 0.78 : 0.93) + 0.13;
  const parts = [];
  const oval = (dx, dy, dz, px, py, pz, color) => {
    const shape = new THREE.SphereGeometry(1, 12, 8).scale(dx, dy, dz).translate(px, py, pz);
    parts.push(tint(shape, color));
  };
  oval(0.20, 0.23, 0.12, x, k.belt + 0.015, z, '#48576a');
  oval(0.094, 0.12, 0.098, x, k.belt + 0.27, z + 0.018, '#b38b71');
  oval(0.098, 0.077, 0.102, x, k.belt + 0.33, z + 0.008, '#383431');
  for (const side of [-1, 1]) {
    const hand = new THREE.Vector3(x + side * 0.12, k.belt + 0.105, cowl - 0.52);
    const sleeve = new THREE.Vector3(x + side * 0.17, k.belt + 0.09, z + 0.045);
    const axis = hand.clone().sub(sleeve);
    const arm = new THREE.CylinderGeometry(0.044, 0.06, axis.length(), 8);
    arm.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize()));
    const middle = sleeve.lerp(hand, 0.5);
    parts.push(tint(arm.translate(middle.x, middle.y, middle.z), '#48576a'));
    oval(0.041, 0.038, 0.045, hand.x, hand.y, hand.z, '#b38b71');
  }
  return deform(merge(parts), k);
}

// The wagon's plate sits low in the bumper in IMG_0212. The outer loop
// stitches to the existing rear stamping. Successive loops form the rolled
// paint lip, dark reveal and inset backing without a face across the opening.
function wagonPlatePocket(boundary, painted, trim, rear) {
  function loop(halfWidth, bottom, top, dz, taper) {
    const mid=(bottom+top)/2;
    return [[-halfWidth+taper,bottom],[-halfWidth,mid],[-halfWidth,top],
      [0,top],[halfWidth,top],[halfWidth,mid],[halfWidth-taper,bottom],[0,bottom]]
      .map(([x,y])=>[x,y,rear+dz]);
  }
  function rim(outer,inner) {
    const indices=[];
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length;
      indices.push(i,j,j+8,i,j+8,i+8);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([...outer,...inner].flat(),3));
    g.setIndex(indices);g.computeVertexNormals();return g;
  }
  const lip=loop(.405,.355,.601,-.008,.045);
  const opening=loop(.386,.364,.590,-.012,.039);
  const inside=loop(.341,.380,.561,.063,.032);
  painted.push(rim(boundary,lip),rim(lip,opening));
  trim.push(tint(rim(opening,inside),'#444a4c'));
  const back=sidePanel(inside.map(([x,y])=>[x,y]),-inside[0][2],1).rotateY(Math.PI/2);
  trim.push(tint(back,'#454a48'));
}

function wagonRegistration() {
  const face=document.createElement('canvas');face.width=384;face.height=192;
  const ctx=face.getContext('2d');
  ctx.fillStyle='#dce1db';ctx.fillRect(0,0,384,192);
  ctx.strokeStyle='#b1b6ae';ctx.lineWidth=4;ctx.strokeRect(8,7,368,178);
  ctx.fillStyle='#a55254';ctx.textAlign='center';ctx.font='italic 33px Georgia,serif';
  ctx.fillText('California',192,39);
  ctx.fillStyle='#28435d';ctx.font='bold 88px Helvetica, sans-serif';
  ctx.fillText('201 SFR',192,146,308);
  ctx.fillStyle='#bd9a69';ctx.fillRect(324,15,35,21);
  ctx.fillStyle='#a2b9bf';ctx.fillRect(23,15,31,21);
  for(const x of [61,323])for(const y of [21,170]){
    ctx.fillStyle='#a6aaa5';ctx.beginPath();ctx.arc(x,y,5,0,2*Math.PI);ctx.fill();
    ctx.fillStyle='#585d59';ctx.fillRect(x-3,y-1,6,2);
  }
  const map=new THREE.CanvasTexture(face);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,roughness:.53,metalness:.12});
}

// An arched pull bridges the finger cup, meeting the panel at both ends.
// Section widths, crown and stand-off are scaled to IMG_0212.
function wagonDoorHandle(k,side,z) {
  const points=[],faces=[],segments=12;
  const rings=[[-.095,-.005,.005,.009],[-.085,.006,.014,.014],
    [-.066,.023,.012,.016],[-.032,.030,.011,.016],[.031,.032,.011,.016],
    [.064,.026,.012,.016],[.084,.011,.014,.015],[.093,-.004,.006,.010]];
  for(const [dz,lift,thick,height] of rings) {
    for(let j=0;j<segments;j++){
      const a=j*2*Math.PI/segments;
      points.push(side*(k.W/2+lift+thick*Math.cos(a)),wagonDoors.handleHeight+height*Math.sin(a),z+dz);
      if(points.length>segments*3){
        const i=points.length/3-1,next=i-j+(j+1)%segments;
        faces.push(i-segments,next-segments,i,i,next-segments,next);
      }
    }
  }
  const grip=new THREE.BufferGeometry();
  grip.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  grip.setIndex(faces);grip.computeVertexNormals();
  if(side<0)flip(grip);
  return tint(grip,'#b7b0a4');
}

// Loft a continuous metal skin from bumper to bumper. The bottom edge rises
// over the wheels. Each section rolls from the side stamping into the hood or deck.
function passengerBody(k, trim) {
  const [front, rear] = axles(k);
  const half = k.L / 2;
  const cowl = half - k.cowl;
  const deck = half - k.deckZ;
  const deckLength = deck + half;
  const profile = new THREE.SplineCurve([
    [-half, k.deck - 0.14], [-half + deckLength*0.27, k.deck],
    [deck, k.deck + 0.008], [deck + 0.45, k.belt], [cowl, k.belt],
    [cowl + k.cowl*0.28, k.nose + (k.belt-k.nose)*0.67],
    [half - 0.33, k.nose+0.05], [half-0.13,k.nose+0.005], [half,k.nose-0.09],
  ].map(([z,y]) => new THREE.Vector2(z,y)));
  const points = [], indices = [];
  const sections = 120, columns = 19;
  for (let i = 0; i <= sections; i++) {
    const station = profile.getPointAt(i / sections), z=station.x;
    const top=k.pickup && z<deck ? k.deck : station.y;
    const dz = Math.min(Math.abs(z-front), Math.abs(z-rear));
    const arch = k.r + 0.05;
    const bottom = dz < arch ? k.r + Math.sqrt(arch*arch - dz*dz) : k.clr;
    const rise = top - bottom;
    const roll = Math.min(0.065, rise * 0.2);
    const corners = [[0.85,bottom], [0.955,bottom+0.025], [0.992,bottom+rise*0.21],
      [1,bottom+rise*0.5], [1,bottom+rise*0.75], [0.99,top-roll],
      [0.96,top-roll*0.48], [0.90,top-0.01], [0.65,top+0.01]];
    // Lower only the inner part of the pickup bed, preserving the rails and
    // a closed tailgate at the rear. The cab starts at the deck station.
    let centerY=top+.02;
    if(k.pickup && z<deck){
      const recess=THREE.MathUtils.smoothstep(z,-half+.10,-half+.19)
        *(1-THREE.MathUtils.smoothstep(z,deck-.14,deck-.045));
      const bedY=THREE.MathUtils.lerp(centerY,.81,recess);
      corners[7]=[.93,top-.004];
      corners[8]=[.86,bedY];
      centerY=bedY;
    }
    if (k === KINDS.curbWagon) {
      // Keep the outer sills at belt height, with a well between them
      // below the seats seen through the clear front panes in IMG_0212.
      const opening=THREE.MathUtils.smoothstep(z,deck+.08,deck+.22)
        *(1-THREE.MathUtils.smoothstep(z,cowl-.25,cowl-.09));
      corners[8]=[.85,THREE.MathUtils.lerp(corners[8][1],.42,opening)];
      centerY=THREE.MathUtils.lerp(centerY,.42,opening);
    }
    const ring = [...corners.map(([x,y])=>[-x,y]), [0,centerY], ...corners.slice().reverse()];
    for (const [x,y] of ring) points.push(x*k.W/2, y, z);
    if (i === 0) continue;
    for (let j = 0; j < columns-1; j++) {
      const a = (i-1)*columns+j, b = a+columns;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.Float32BufferAttribute(points,3));
  skin.setIndex(indices);
  skin.computeVertexNormals();
  // Grid the end faces too: their centers and corners lie at different depths
  // after the bumper sweep, so a single triangulated polygon cuts across the lamps.
  const caps = [];
  for (const i of [0, sections]) {
    const ring = j => new THREE.Vector3().fromArray(points, 3*(i*columns+j));
    const rows = [], faces = [];
    const edge = ring(6);
    const across = [6,7,8,9,10,11,12].map(j => ring(j).x / Math.abs(edge.x));
    for (let row = 0; row <= 6; row++) {
      const left = ring(row);
      for (const [j, u] of across.entries()) {
        const top = ring(6+j);
        rows.push(-left.x*u, left.y+(top.y-edge.y)*(row/6)**3, left.z);
        if (!i && k===KINDS.curbWagon && row>=3 && row<=4 && (j===3 || j===4)) continue;
        if (row && j) {
          const b = row*across.length+j, a = b-across.length;
          faces.push(a-1,a,b,a-1,b,b-1);
        }
      }
    }
    if (!i && k===KINDS.curbWagon) {
      const boundary=[[2,2],[3,2],[4,2],[4,3],[4,4],[3,4],[2,4],[2,3]].map(([row,col])=>{
        const at=3*(row*across.length+col);return rows.slice(at,at+3);
      });
      wagonPlatePocket(boundary,caps,trim,-half);
    }
    const cap = new THREE.BufferGeometry();
    cap.setAttribute('position', new THREE.Float32BufferAttribute(rows,3));
    cap.setIndex(faces);
    cap.computeVertexNormals();
    if (!i) flip(cap);
    const normals = cap.attributes.normal;
    for (let j = 0; j < normals.count; j++) {
      const u = across[j % across.length];
      const v = Math.floor(j / across.length) / 6;
      const n = new THREE.Vector3(u**5 * 0.88, 0.75*v**4 - 0.28*(1-v)**4, i ? 1 : -1).normalize();
      normals.setXYZ(j,n.x,n.y,n.z);
    }
    caps.push(cap);
  }
  return merge([skin,...caps]);
}

// Die-stamped doors tuck under their shoulder, with extra fullness at each wheel.
// The derivatives keep reflected mullions continuous across the panel.
function panelStamp(out, y, z, k, [front, rear]) {
  const height = k.belt - k.clr;
  const h = (y - k.clr) / height;
  const bell = t => Math.exp(-t*t);
  const shoulder = 0.041 * bell((h - 0.78) / 0.21);
  const lower = -0.025 * bell((h - 0.28) / 0.28);
  const arch = 0.042 * bell((h - 0.62) / 0.44);
  const frontFlare = arch * bell((z - front) / 0.50);
  const rearFlare = arch * bell((z - rear) / 0.50);
  const flares = frontFlare + rearFlare;
  out.set(shoulder + lower + flares,
    -2 / height * (shoulder*(h-0.78)/0.21**2 + lower*(h-0.28)/0.28**2 + flares*(h-0.62)/0.44**2),
    -2 / 0.50**2 * (frontFlare*(z-front) + rearFlare*(z-rear)));
}

function buildCar(k, spearSedan = false) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;
  const z = (off) => F - off; // stations are measured back from the nose
  const cowl = z(k.cowl), deckZ = z(k.deckZ);
  const ev = k.lights === 'slim';

  const trim = [];
  // Cargo vans carry a full-height metal box behind the cab.
  const lower = k.van ? extrudeProfile(densify([
    [B+0.06,k.clr+0.12], [B+0.2,k.clr], ...sill(k,[zr,zf]), [F-0.2,k.clr],
    [F,k.clr+0.16], [F+0.02,k.nose-0.2], [F-0.08,k.nose-0.02], [F-0.3,k.nose+0.03],
    [cowl,k.belt], [deckZ,k.belt], [deckZ-0.02,H-0.04], [B+0.08,H], [B,H-0.12], [B,k.clr+0.3],
  ]), W, 0.1) : passengerBody(k,trim);
  const body = [lower];
  const glass = [];
  const lights = [];
  const stops = [];

  // Greenhouse: cowl → up the windshield → roof → down the back glass to the deck.
  const gw = W * (k.van ? 0.95 : 0.9);
  let gh;
  if (k.van) {
    gh = [[deckZ, k.belt], [cowl, k.belt], [z(k.roofF), H - 0.05], [deckZ, H - 0.05]];
  } else {
    const roofF = z(k.roofF), roofR = z(k.roofR);
    gh = [[deckZ,k.belt], [cowl,k.belt], [roofF+0.16,H-0.12], [roofF+0.04,H-0.051],
        [roofF-0.16,H-0.014], [(roofF+roofR)/2,H], [roofR+0.16,H-0.018],
        [roofR-0.018,H-0.057], [roofR-0.15,H-0.13]];
  }
  const sideX = gw / 2;
  const bz = k===KINDS.curbWagon ? wagonDoors.pillar : k.van ? deckZ : (z(k.roofF) + z(k.roofR)) / 2 + 0.1;
  const sideOutline=gh.slice(), seal=inset(gh,.045);
  if(k===KINDS.curbWagon){
    // The fixed light narrows towards the belt. Match its radiused corner
    // independently of the outer roof and the back window.
    seal[0][0]=-1.064;
    seal[6]=[-1.30,1.535];seal[7]=[-1.383,1.522];seal[8]=[-1.423,1.491];
    const edge=[[-1.428,1.459],[-1.420,1.425],[-1.226,1.124],[-1.172,1.078],[-1.126,1.059]];
    for(const [i,point] of edge.entries()){
      const t=(i+1)/(edge.length+1);
      sideOutline.push(gh[0].map((value,j)=>THREE.MathUtils.lerp(gh.at(-1)[j],value,t)));
      seal.push(point);
    }
  }
  const win=k===KINDS.curbWagon ? inset(seal,.016) : inset(gh,.065);
  for (const side of [-1, 1]) {
    const panel = (points, lift) => sidePanel(points, side * (sideX + lift), side);
    for (let i = 0; i < sideOutline.length; i++) {
      const j = (i + 1) % sideOutline.length;
      body.push(panel([sideOutline[i], sideOutline[j], seal[j], seal[i]], 0));
      trim.push(tint(panel([seal[i], seal[j], win[j], win[i]], 0.002), '#24282b'));
    }
    if (!k.van) {
      const lower = seal.map(([zz, y]) => [zz, y - 0.014]);
      // Narrow brightwork follows the sill under both side windows.
      trim.push(tint(panel([seal[0],seal[1],lower[1],lower[0]], 0.004), '#b4bcba'));
    }
    if (k.van || k.workRack) glass.push(panel(win, 0));
    else if(k===KINDS.curbWagon){
      // The B-pillar leans back; a second narrow fixed light is visible
      // between the upright window seal and the painted rear pillar.
      const unshear=outline=>outline.map(([z,y])=>[z-wagonDoors.rake*(y-k.belt),y]);
      const window=win.map(([z,y])=>[z+wagonDoors.rake*(y-k.belt),y]);
      glass.push(panel(unshear(clipZ(window,bz+.048,1)),0));
      const back=unshear(clipZ(window,bz-.048,-1)), divider=wagonDoors.rearDivider;
      glass.push(panel(clipZ(back,divider+.016,1),0),panel(clipZ(back,divider-.016,-1),0));
      const pillar=unshear(clipZ(clipZ(window,bz-.048,1),bz+.048,-1));
      const post=clipZ(clipZ(back,divider-.016,1),divider+.016,-1);
      trim.push(tint(panel(pillar,.002),'#282b2e'),tint(panel(post,.003),'#282927'));
      // Looking through the near window, the far-side door posts and
      // quarter-panel lining still obscure the street behind the cabin.
      const lining=(outline,color)=>tint(sidePanel(outline,side*(sideX-.019),-side),color);
      trim.push(lining(pillar,'#555552'),lining(post,'#373a39'));
      for(let i=0;i<sideOutline.length;i++){
        const j=(i+1)%sideOutline.length;
        trim.push(lining([sideOutline[i],sideOutline[j],win[j],win[i]],'#51514c'));
      }
    }else {
      for (const [offset, direction] of [[0.048, 1], [-0.048, -1]]) {
        glass.push(panel(clipZ(win, bz + offset, direction), 0));
      }
      trim.push(tint(panel(clipZ(clipZ(win, bz - 0.048, 1), bz + 0.048, -1), 0.002), '#26282b'));
    }
  }
  // Shape the roof and windscreens over the same crowned cross-sections.
  // The perimeter is painted metal, leaving actual openings into the cabin.
  for (let edge = 1; edge < gh.length; edge++) {
    const a = gh[edge], b = gh[(edge + 1) % gh.length];
    const glazed = edge === 1 || (!k.van && edge === gh.length - 1);
    const point = (u, v) => {
      const [z, y] = lerp2(a, b, v);
      const crown = 0.055 * (1 - u*u) * Math.max(0, (y - k.belt) / (H - k.belt));
      return [u * sideX, y + crown, z];
    };
    if (edge === 1) {
      for (const anchor of [-0.53, 0.31]) {
        trim.push(glassStrip(point, [anchor - 0.19, 0.075], [anchor + 0.09, 0.16], 0.028, 0.016, '#35393a'));
        trim.push(glassStrip(point, [anchor - 0.22, 0.13], [anchor + 0.42, 0.19], 0.029, 0.021, '#202324'));
      }
    } else if (glazed) {
      for (let row = 0; row < 6; row++) {
        const v = 0.22 + row * 0.105;
        trim.push(glassStrip(point, [-0.83, v], [0.83, v], 0.005, -0.009, '#67564e'));
      }
      if (k.hatch) {
        trim.push(glassStrip(point, [-0.08, 0.89], [0.28, 0.77], 0.032, -0.024, '#373a3c'));
        trim.push(glassStrip(point, [0.01, 0.80], [0.64, 0.73], 0.038, -0.027, '#232627'));
      }
      // Just inside the upper edge of the rear glass, including fastbacks.
      const [x, y, zz] = point(0, 0.09);
      stops.push(cbox(0.35, 0.032, 0.026, x, y, zz - 0.012, '#641723'));
    }
    const cuts = [-1, -0.89, -0.45, 0, 0.45, 0.89, 1];
    for (let i = 1; i < cuts.length; i++) {
      const left = cuts[i-1], right = cuts[i];
      const bands = glazed ? [0, 0.06, 0.93, 1] : [0, 1];
      for (let j = 1; j < bands.length; j++) {
        const low = bands[j-1], high = bands[j];
        const surface = new THREE.BufferGeometry();
        const corners = [point(left,low), point(right,low), point(right,high), point(left,high)];
        surface.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(),3));
        surface.setIndex([0,1,2,0,2,3]);
        surface.computeVertexNormals();
        (glazed && j === 2 && left > -1 && right < 1 ? glass : body).push(surface);
      }
    }
  }
  const dashboard = k.belt + 0.025;
  trim.push(cbox(gw * 0.92, 0.10, 0.32, 0, dashboard, cowl - 0.20, '#363b3d'));
  for (const xx of [-0.27, 0.29]) trim.push(cbox(0.51, 0.018, 0.028, xx, k.belt + 0.065, cowl - 0.065, '#171a1c'));
  const frontSeatZ = cowl - (k.van ? 0.78 : 0.93);
  if (k === KINDS.curbWagon) {
    // IMG_0212 shows the back of a mirror and a small hanging silhouette.
    // Shape and depth of its unseen face are estimated.
    const mirrorZ=cowl-.56, mirrorY=H-.158;
    trim.push(cbox(.026,.071,.034,0,mirrorY+.049,mirrorZ+.018,'#27292a',.36));
    const housing=new RoundedBoxGeometry(.237,.075,.043,2,.017);
    housing.rotateY(-.13).translate(0,mirrorY,mirrorZ);
    trim.push(tint(housing,'#252a2b'));
    trim.push(cbox(.002,.044,.002,-.014,mirrorY-.055,mirrorZ,'#333432'));
    const pendant=new THREE.Shape();
    pendant.moveTo(-.014,0);pendant.lineTo(.011,0);pendant.lineTo(.018,-.020);
    pendant.lineTo(.010,-.024);pendant.lineTo(.016,-.035);pendant.lineTo(.004,-.041);
    pendant.lineTo(.005,-.051);pendant.lineTo(-.006,-.051);pendant.lineTo(-.006,-.042);
    pendant.lineTo(-.017,-.038);pendant.lineTo(-.011,-.026);pendant.lineTo(-.018,-.019);
    pendant.closePath();
    const tag=new THREE.ExtrudeGeometry(pendant,{depth:.003,bevelEnabled:false});
    tag.rotateY(-.43).translate(-.014,mirrorY-.077,mirrorZ);
    trim.push(tint(tag,'#343336'));
    const slip=cbox(.14,.002,.09,.21,dashboard+.052,cowl-.19,'#dfddcd');
    trim.push(slip,cbox(.068,.075,.002,-.32,dashboard+.087,cowl-.13,'#c1cbb9',-.21));

    const wellLength=cowl-deckZ-.34, wellZ=(cowl+deckZ)/2-.02;
    trim.push(cbox(gw*.96,.058,wellLength,0,.45,wellZ,'#424240'));
    for(const side of [-1,1]){
      trim.push(cbox(.065,.52,wellLength,side*gw*.478,.73,wellZ,'#444648'));
      trim.push(cbox(.108,.065,wellLength,side*gw*.464,k.belt-.010,wellZ,'#36393a'));
    }
    const seat=(w,h,d,r,x,y,z,angle,color)=>{
      const shape=new RoundedBoxGeometry(w,h,d,2,r);
      shape.rotateX(angle).translate(x,y,z);trim.push(tint(shape,color));
    };
    for(const seatZ of [frontSeatZ,deckZ+.61])for(const x of [-gw*.24,gw*.24]){
      seat(.46,.13,.44,.057,x,.61,seatZ+.16,-.06,'#545657');
      seat(.438,.506,.134,.061,x,.891,seatZ,-.14,'#505354');
      seat(.321,.323,.027,.013,x,.902,seatZ+.070,-.14,'#5d6060');
      for(const offset of [-.056,.056])
        trim.push(cbox(.011,.063,.012,x+offset,1.155,seatZ-.043,'#888d8b'));
      seat(.223,.142,.129,.049,x,1.243,seatZ-.055,-.10,'#494c4d');
    }
  } else {
    for (const seatZ of k.van || k.workRack ? [frontSeatZ] : [frontSeatZ, deckZ + 0.61]) {
      for (const xx of [-gw * 0.24, gw * 0.24]) {
        const back = new THREE.SphereGeometry(1, 12, 8).scale(0.236, 0.30, 0.092);
        back.rotateX(-0.12).translate(xx, k.belt - 0.10, seatZ);
        trim.push(tint(back, '#4e5152'));
        const headrest = new THREE.SphereGeometry(1, 12, 8).scale(0.122, 0.094, 0.072);
        headrest.translate(xx, k.belt + 0.225, seatZ - 0.052);
        trim.push(tint(headrest, '#43474a'));
      }
    }
  }
  const steering = new THREE.TorusGeometry(0.15, 0.018, 6, 18);
  steering.rotateX(0.42).translate(-gw * 0.24, k.belt + 0.09, cowl - 0.51);
  trim.push(tint(steering, '#24282a'));
  // The central hood stamping rises toward the cowl, catching a narrow highlight
  // along each shoulder. Its perimeter tapers into the existing hood profile.
  if (k.van) {
    const hood = new THREE.PlaneGeometry(1, 1, 8, 5);
    const verts = hood.attributes.position;
    for (let i = 0; i < verts.count; i++) {
      const across = verts.getX(i) * 2, along = verts.getY(i) + 0.5;
      const zz = THREE.MathUtils.lerp(F - 0.31, cowl + 0.01, along);
      const top = THREE.MathUtils.lerp(k.nose + 0.03, k.belt, along);
      const shoulder = Math.min(1, (1 - Math.abs(across)) * 8);
      verts.setXYZ(i, across * W * (0.28 + 0.11 * along),
        top + 0.004 + shoulder * 0.034 * Math.sin(Math.PI * along), zz);
    }
    hood.computeVertexNormals();
    body.push(hood);
  }

  // Mirrors in body colour on dark stalks.
  for (const s of [-1, 1]) {
    const housing = new THREE.SphereGeometry(1, 12, 8).scale(0.126, 0.071, 0.096);
    body.push(housing.translate(s * (W / 2 + 0.1), k.belt + 0.1, cowl - 0.16));
    trim.push(cbox(0.12, 0.05, 0.06, s * (W / 2 + 0.02), k.belt + 0.06, cowl - 0.13, '#141516'));
    const mirror = new THREE.CircleGeometry(1, 14).scale(0.094, 0.054, 1).rotateY(Math.PI);
    trim.push(tint(mirror.translate(s * (W / 2 + 0.1), k.belt + 0.1, cowl - 0.235), '#889aa3'));
  }

  const dark = '#141516', plate = '#ecebe4', chrome = '#b8bcc0', seam = '#0e0f10';

  // Underbody and wheel wells, so you never see daylight under the car.
  const inner = W / 2 - k.tw - 0.09;
  trim.push(cbox(inner * 2, Math.max(0.08, k.clr - 0.06), L - 0.5, 0, (k.clr + 0.12) / 2 + 0.02, 0, '#0d0d0e'));
  trim.push(...archLiners(k, [zf, zr], W - 0.12));
  if(spearSedan){
    // Close the inner cheek behind each tyre. In the door photograph the
    // street is visible beneath the car, but the wheel wells stay dark.
    const radius=k.r+.073, start=Math.asin((k.clr-k.r)/radius);
    for(const axle of [zf,zr]){
      const outline=[];
      for(let j=0;j<=24;j++){
        const a=start+j*(Math.PI-2*start)/24;
        outline.push([axle+radius*Math.cos(a),k.r+radius*Math.sin(a)]);
      }
      for(const side of [-1,1])trim.push(tint(sidePanel(outline,side*(W/2-k.tw-.08),side),'#171818'));
    }
  }
  trim.push(cbox(W * 0.86, 0.04, 0.6, 0, k.clr + 0.02, F - 0.45, '#0d0d0e')); // front splash shield

  // Grille: frame, slats, a lower intake and a generic badge. EVs get a smooth nose instead.
  const gy = k.nose - 0.27;
  if (k.autonomous) addIPaceFascia(k, trim, lights);
  else if (!ev) {
    trim.push(cbox(W * 0.48, 0.17, 0.05, 0, gy, F - 0.005, dark));
    for (let j = -1; j <= 1; j++) trim.push(cbox(W * 0.46, 0.014, 0.02, 0, gy + j * 0.05, F + 0.02, '#2c2e31'));
    trim.push(cbox(W * 0.5, 0.012, 0.02, 0, gy + 0.09, F + 0.005, chrome));
  }
  trim.push(cbox(W * 0.6, 0.11, 0.06, 0, k.clr + 0.11, F - 0.02, dark));
  for (let j = 0; j < 2; j++) trim.push(cbox(W * 0.58, 0.012, 0.02, 0, k.clr + 0.08 + j * 0.05, F + 0.012, '#2c2e31'));
  trim.push(badge(0, ev && !k.autonomous ? k.nose - 0.12 : gy, F + 0.03, 1, chrome));
  trim.push(badge(0, k.van ? 1.45 : k.deck - 0.2, B - 0.012, -1, chrome));

  // Bumper lips, plates with a dark legend, exhaust.
  if(k===KINDS.curbWagon){
    // A moulded lower valance rolls under the bumper below the plate.
    // Follow the rear sweep in small sections so neither corner clips the skin.
    const points=[],faces=[],sections=28;
    for(const [halfWidth,height,dz] of [[.83,.004,.004],[.87,.033,-.015],
      [.92,.096,-.024],[.92,.114,-.014],[.915,.121,-.003]]){
      for(let j=0;j<=sections;j++){
        const u=2*j/sections-1;
        points.push(u*halfWidth*W/2,k.clr+height+.023*u*u,B+dz);
        const i=points.length/3-1;
        if(j && i>sections){const a=i-sections-2;faces.push(a,i-1,i,a,i,a+1);}
      }
    }
    const valance=new THREE.BufferGeometry();
    valance.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    valance.setIndex(faces);valance.computeVertexNormals();trim.push(tint(valance,'#4c5050'));
  }else{
    trim.push(cbox(W * 0.86, 0.08, 0.06, 0, k.clr + 0.08, B + 0.04, dark));
  }
  for (const [y, zz, f] of [[k.clr + (k.autonomous ? 0.10 : 0.27), F + (k.autonomous ? 0.05 : 0.012), 1], [k.van ? 0.75 : k.deck - 0.36, B - (k.hatch ? 0.036 : 0.012), -1]]) {
    if(k===KINDS.curbWagon && f<0)continue;
    trim.push(cbox(0.31, 0.155, 0.015, 0, y, zz, plate));
    trim.push(cbox(0.105, 0.008, 0.003, 0, y + 0.052, zz + f * 0.010, '#9f4241'));
    // Small stamped characters share the trim batch. Read them from outside either bumper.
    const glyphs = ['abdeg', 'bc', 'abcdfg', 'abcdg', 'abefg', 'bcefg'];
    for (const [letter, segments] of glyphs.entries()) {
      const cx = f * (letter - 2.5) * 0.039;
      for (const [mark, dx, dy, horizontal] of [
        ['a',0,0.029,true], ['b',0.012,0.015,false], ['c',0.012,-0.015,false],
        ['d',0,-0.029,true], ['e',-0.012,-0.015,false], ['f',-0.012,0.015,false], ['g',0,0,true],
      ]) {
        if (segments.includes(mark)) trim.push(cbox(horizontal ? 0.025 : 0.005,
          horizontal ? 0.005 : 0.026, 0.003, cx + f * dx, y + dy - 0.011, zz + f * 0.010, '#25354d'));
      }
    }
  }
  if (!ev && k!==KINDS.curbWagon) {
    const ex = new THREE.CylinderGeometry(0.035, 0.035, 0.12, 10).rotateX(Math.PI / 2).translate(-W * 0.3, k.clr + 0.05, B + 0.02);
    trim.push(tint(ex, '#8d9196'));
  }

  if (spearSedan) {
    // The photographed front wing has a tapered two-bar vent and a small
    // pale side repeater. Both follow the deformation of the sheet metal.
    const ventZ = zf - .35, ventY = k.belt - .16;
    for (const side of [-1,1]) {
      const face = (outline, lift, shade) => tint(sidePanel(
        outline.map(([dz,dy]) => [ventZ+dz,ventY+dy]), side*(W/2+lift), side), shade);
      trim.push(face([[-.125,.029],[.134,.035],[.089,-.032],[-.101,-.027]], .007, chrome));
      trim.push(face([[-.108,.017],[.110,.022],[.079,-.019],[-.092,-.017]], .009, '#42494a'));
      trim.push(face([[-.099,.001],[.095,.006],[.087,-.003],[-.095,-.009]], .011, chrome));
      trim.push(face([[-.071,-.12],[-.041,-.129],[.004,-.12],[-.001,-.102],[-.056,-.105]],
        .009,'#c6c8c1'));
    }
  }
  // Handles follow the two door openings shaded by vehiclePaint.
  for (const s of [-1, 1]) {
    if(k===KINDS.curbWagon)continue;
    const handles = k.workRack ? [deckZ+.22] : k.van ? [cowl - 0.55] : [bz + 0.22, bz - 0.75];
    for (const dz of handles) trim.push(cbox(k.autonomous ? 0.012 : 0.025, k.autonomous ? 0.024 : 0.035, 0.18, s * (W / 2 + 0.008), k.belt - 0.09, dz, k.autonomous ? '#c3c2bd' : chrome));
  }
  if (k.lights === 'suv' || k.van) {
    // Black arch cladding and side sills, the SUV/van tell.
    for (const s of [-1, 1]) {
      trim.push(cbox(0.03, 0.13, k.wb - 2 * k.r - 0.25, s * (W / 2 + 0.005), k.clr + 0.07, (zf + zr) / 2, dark));
    }
  }
  if (k.lights === 'suv') {
    const rf = z(k.roofF), rr = z(k.roofR);
    for (const s of [-1, 1]) trim.push(cbox(0.05, 0.05, (rf - rr) * 0.9, s * gw * 0.36, H + 0.03, (rf + rr) / 2, dark));
  }
  if (k.van) {
    for (const s of [-1, 1]) {
      trim.push(cbox(0.012, 0.04, 1.1, s * (W / 2 + 0.006), k.belt + 0.25, deckZ - 1.95, seam)); // sliding-door rail
    }
    trim.push(cbox(0.02, H - k.clr - 0.4, 0.02, 0, (H + k.clr) / 2 + 0.05, B - 0.012, seam));
  }

  // Head-light clusters: dark housing, two projector lenses, an LED running-light strip, indicator.
  const hy = k.nose - (k.van ? 0.12 : 0.18);
  for (const s of [-1, 1]) {
    if (k.autonomous) continue; // I-PACE lamps follow the grille and wings.
    const hx = s * (W / 2 - (ev ? 0.3 : 0.28));
    if (!k.van) {
      const lens = [[-0.21,-0.015],[-0.15,-0.063],[0.16,-0.046],[0.195,0.052],[0.125,0.063],[-0.21,0.034]];
      trim.push(tint(sidePanel(lens.map(([x,y])=>[-hx-s*x,hy+y]), F+0.027, 1).rotateY(-Math.PI/2), '#57626a'));
    } else trim.push(cbox(ev ? 0.46 : 0.4, ev ? 0.1 : 0.15, 0.05, hx, hy, F + 0.016, '#333d45'));
    for (const j of [-1, 1]) {
      const bezel = new THREE.CylinderGeometry(0.051, 0.057, 0.019, 14).rotateX(Math.PI / 2);
      bezel.translate(hx + j * 0.08 * s, hy, F + 0.045);
      trim.push(tint(bezel, '#acb8bf'));
      const lens = new THREE.CylinderGeometry(0.029, 0.036, 0.02, 12).rotateX(Math.PI / 2).translate(hx + j * 0.08 * s, hy + (ev ? 0 : 0.01), F + 0.058);
      lights.push(tint(lens, '#d4dce0'));
    }
    lights.push(cbox(ev ? 0.42 : 0.36, 0.018, 0.02, hx, hy + (ev ? 0.04 : 0.065), F + 0.048, '#e8f1ff'));
    lights.push(cbox(0.08, 0.035, 0.03, s * (W / 2 - 0.08), hy - 0.07, F + 0.025, '#ff9b2e'));
  }

  // Rear-facing stamps use the same bumper sweep as their surrounding sheet metal.
  const rearPanel = (outline, zz, color) =>
    tint(sidePanel(outline, -zz, 1).rotateY(Math.PI / 2), color);
  if (k.hatch) {
    const rr = z(k.roofR);
    const lip = [[rr + 0.08, H - 0.02], [rr + 0.06, H + 0.036],
      [rr - 0.13, H + 0.025], [rr - 0.15, H - 0.003]];
    body.push(extrudeProfile(lip, gw * 0.93, 0.018));
    if(k===KINDS.curbWagon){
      // A fine shadow traces the rounded hatch corners above the bumper.
      // Fold the single ribbon through the corners so the join has no overlap.
      const half = W * .32, floor = .635, radius = .065, gap = .0038;
      const path = [[-half, k.deck-.16, 1, 0]];
      for (const side of [-1, 1]) {
        for (let j=0; j<=6; j++) {
          const angle = (side<0 ? Math.PI : -Math.PI/2) + j*Math.PI/12;
          const dx=Math.cos(angle), dy=Math.sin(angle);
          path.push([side*(half-radius)+radius*dx, floor+radius+radius*dy, -dx, -dy]);
        }
        // The bottom edge must follow the bumper sweep through the centre.
        if (side<0) for (let j=1; j<12; j++) path.push([(half-radius)*(j/6-1),floor,0,1]);
      }
      path.push([half, k.deck-.16, -1, 0]);
      const vertices=[], faces=[];
      for (const [x,y,nx,ny] of path) {
        const i=vertices.length/3;
        vertices.push(x,y,B-.013, x+gap*nx,y+gap*ny,B-.013);
        if (i) faces.push(i-2,i-1,i, i,i-1,i+1);
      }
      const ribbon = new THREE.BufferGeometry();
      ribbon.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
      ribbon.setIndex(faces);
      ribbon.computeVertexNormals();
      trim.push(tint(ribbon, '#666561'));
      trim.push(cbox(.316,.160,.007,0,.475,B+.052,'#383d3d'));
      trim.push(cbox(.215,.016,.037,0,.575,B+.014,'#353a3a'));
    }else{
      const floor = k.clr + 0.22, top = k.deck - 0.16, half = W * 0.32;
      for (const side of [-1, 1]) {
        const path = [[half, top], [half * 0.99, floor + 0.085], [half * 0.89, floor],
          [half * 0.89 - 0.005, floor + 0.011], [half * 0.99 - 0.011, floor + 0.089], [half - 0.011, top]];
        trim.push(rearPanel(path.map(([x,y]) => [side*x,y]), B - 0.014, '#363a3c'));
      }
      trim.push(cbox(half * 1.78, 0.012, 0.01, 0, floor + 0.005, B - 0.016, '#363a3c'));
      const py = k.deck - 0.36;
      trim.push(rearPanel([[-0.255,py+0.096], [0.255,py+0.096], [0.209,py-0.098],
        [-0.209,py-0.098]], B - 0.019, '#5b6061'));
      trim.push(cbox(0.21, 0.022, 0.045, 0, py + 0.11, B - 0.025, '#343739'));
    }
  }
  if(k.pickup){
    const lo=B+.20,hi=deckZ-.15,mid=(lo+hi)/2,len=hi-lo;
    // Black bed liner, stamped floor ribs and the wheel tubs inside the box.
    trim.push(cbox(W*.85,.02,len,0,.820,mid,'#3d4040'));
    for(let i=-6;i<=6;i++)trim.push(cbox(.027,.018,len-.07,i*.127,.838,mid,'#515352'));
    trim.push(cbox(W*.85,.38,.035,0,1.017,lo+.018,'#484b49'));
    trim.push(cbox(W*.85,.38,.035,0,1.017,hi-.018,'#484b49'));
    for(const side of [-1,1]){
      trim.push(cbox(.027,.38,len,side*W*.423,1.017,mid,'#484b49'));
      const tub=new THREE.SphereGeometry(1,16,8,0,2*Math.PI,0,Math.PI/2);
      tub.scale(.17,.21,.53).translate(side*W*.425,.828,zr);
      trim.push(tint(tub,'#454746'));
      trim.push(cbox(.095,.018,len+.075,side*.945*W/2,k.deck+.005,mid,'#393d3c'));
      trim.push(cbox(.018,.37,.024,side*W*.39,k.deck-.224,B-.008,'#656864'));
      trim.push(cbox(.033,.20,k.wb-.72,side*(W/2+.012),k.clr+.11,(zf+zr)/2,'#343638'));
      // Dark moulded flares follow the cutout at both axles.
      for(const axle of [zf,zr]){
        const outer=[],inner=[];
        for(let j=0;j<=18;j++){
          const theta=-.08+(Math.PI+.16)*j/18, c=Math.cos(theta),s=Math.sin(theta);
          outer.push([axle+Math.sign(c)*Math.abs(c)**.74*(k.r+.112),
            Math.max(k.clr,k.r+Math.sign(s)*Math.abs(s)**.74*(k.r+.13))]);
          inner.push([axle+c*(k.r+.063),Math.max(k.clr,k.r+s*(k.r+.063))]);
        }
        const flare=sidePanel([...outer,...inner.reverse()],side*(W/2+.021),side);
        trim.push(tint(flare,'#383a3a'));
      }
    }
    // Rear step bumper, inset tread and the narrow gap under the tailgate.
    trim.push(cbox(W*.92,.13,.13,0,k.clr+.078,B-.055,'#a8aaaa'));
    trim.push(cbox(W*.80,.022,.13,0,k.clr+.147,B-.068,'#323535'));
    trim.push(cbox(W*.71,.013,.010,0,.68,B-.018,'#535653'));
    trim.push(cbox(.23,.065,.021,0,k.deck-.099,B-.012,'#383b3a'));
  }
  // Tail-light clusters: red outer, brighter inner bar, white reverse lamp, side markers.
  const tail = '#a8101a', tailHi = '#821a25', rev = '#d6d6d6';
  const ty = k.van ? 1.1 : k.deck - 0.1;
  const th = k.van ? 0.55 : 0.12;
  for (const s of [-1, 1]) {
    const tx = s * (W / 2 - (ev ? 0.3 : 0.22));
    if (k.lights==='pillar') {
      // Red lens wraps from the side stamping onto the sloped hatch edge.
      // Stay on the same undeformed corner as the glass, then bend all the
      // lamp parts with the surrounding body in the regular finishing pass.
      const top=gh.at(-1), bottom=gh[0];
      const corner=(v)=>lerp2(bottom,top,v);
      // Cross sections carry the face around the corner without a painted
      // strip between side and back. Small ribs sit under the clear lens.
      const points=[],indices=[],colors=[],tintColor=new THREE.Color();
      const rows=44,columns=40;
      const reflector=new THREE.Color('#cb3435'),redCup=new THREE.Color('#70101b');
      const clearCup=new THREE.Color('#c9d2d2');
      for(let i=0;i<=rows;i++){
        const v=i/rows, [zz,y]=corner(.014+.97*v);
        const crown=Math.sin(Math.PI*v)**.51;
        const depth=.052+.118*crown,width=.044+.104*crown;
        for(let j=0;j<=columns;j++){
          const u=j/columns;
          let x,dz;
          if(u<.4){
            x=sideX+.008+.025*u/.4;
            dz=THREE.MathUtils.lerp(depth,.027,u/.4);
          }else if(u<=.7){
            const a=(u-.4)*Math.PI/.6;
            x=sideX-.024+.057*Math.cos(a);
            dz=.027-.057*Math.sin(a);
          }else{
            const t=(u-.7)/.3;
            x=sideX-THREE.MathUtils.lerp(.024,width,t);
            dz=-.030+.020*t;
          }
          // Two scalloped red reflector cups and a narrow clear insert. The
          // pressed facets change direction where the two chambers meet.
          const upper=v>.49,centerY=upper ? .73 : .265;
          const bowl=Math.hypot((u-.49)*1.93,(v-centerY)*(upper?3.75:4.30));
          const flute=.5+.5*Math.cos(30*u+(upper?7:-5)*(v-centerY)+1.9*bowl);
          const rim=Math.min(u,1-u,1.6*v,1.6*(1-v));
          // Rounded corners on the fluted reverse lens, with narrow chrome
          // shoulders visible through the red cover at the hatch corner.
          const rx=Math.abs(u-.781)-.044,ry=Math.abs(v-.513)-.127;
          const clearEdge=Math.hypot(Math.max(rx,0),Math.max(ry,0))+Math.min(Math.max(rx,ry),0)-.024;
          const bulge=.006*Math.sin(Math.PI*u)*crown+.002*flute*Math.max(0,1-bowl);
          x+=bulge*Math.cos(u*Math.PI/2);
          dz-=bulge*Math.sin(u*Math.PI/2);
          points.push(s*x,y+.055*(1-(x/sideX)**2)*v,zz+dz);
          tintColor.copy(redCup).lerp(reflector,.20+.68*flute*Math.max(0,1-Math.abs(bowl-.60)));
          if(Math.abs(v-.49)<.014)tintColor.multiplyScalar(.74);
          const clearMix=1-THREE.MathUtils.smoothstep(clearEdge,-.008,.015);
          clearCup.setRGB(.41+.30*flute,.44+.32*flute,.44+.34*flute);
          tintColor.lerp(clearCup,clearMix);
          if(rim<.026)tintColor.set(rim<.008?'#b2aea2':'#442d32');
          colors.push(tintColor.r,tintColor.g,tintColor.b);
          if(i && j){
            const n=i*(columns+1)+j,above=n-columns-1;
            indices.push(above-1,above,n-1,above,n,n-1);
          }
        }
      }
      const lamp=new THREE.BufferGeometry();
      lamp.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      lamp.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      lamp.setIndex(indices);lamp.computeVertexNormals();
      if(s<0)flip(lamp);
      stops.push(lamp);
      continue;
    }
    if (k.pickup) {
      // The upright lens wraps onto the end of the bedside. Its reverse
      // and brake inserts fit within the same narrow housing.
      const lx=s*(W/2-.105),cy=k.deck-.204;
      trim.push(cbox(.163,.309,.036,lx,cy,B-.019,'#513c3c'));
      lights.push(cbox(.139,.284,.027,lx,cy,B-.043,tail));
      lights.push(cbox(.113,.039,.010,lx,cy-.049,B-.061,rev));
      stops.push(cbox(.116,.037,.010,lx,cy+.076,B-.061,tailHi));
      trim.push(tint(sidePanel([[B+.034,cy-.134],[B+.16,cy-.092],
        [B+.18,cy+.104],[B+.045,cy+.135]],s*(W/2+.022),s),'#922d33'));
      continue;
    }
    if (k.van) lights.push(cbox(0.36, th, 0.04, tx, ty, B + 0.01, tail));
    else {
      const hw = ev ? 0.25 : 0.19;
      const lens = [[-hw, 0.036], [hw - 0.015, 0.078], [hw, 0.058],
        [hw - 0.016, -0.065], [-hw + 0.044, -0.049]];
      lights.push(rearPanel(lens.map(([x,y]) => [tx + s*x, ty+y]), B - 0.008, tail));
    }
    if (!k.van) {
      // The rear lenses turn the corner onto the quarter panel.
      const side = s * (W / 2 + 0.005);
      trim.push(tint(sidePanel([[B+0.09,ty-0.025],[B+0.32,ty],[B+0.49,ty+0.087],[B+0.11,ty+0.069]],side,s), '#842f39'));
      lights.push(tint(sidePanel([[B+0.12,ty+0.025],[B+0.30,ty+0.037],[B+0.42,ty+0.074],[B+0.12,ty+0.05]],side+s*0.004,s), '#db4650'));
    }
    stops.push(cbox(ev ? 0.44 : 0.28, 0.045, 0.02, tx, ty + th * 0.18, B - 0.015, tailHi));
    lights.push(cbox(0.1, k.van ? 0.12 : 0.04, 0.02, tx - s * (ev ? 0.12 : 0.08), ty - th * 0.3, B - 0.015, rev));
    lights.push(cbox(0.06, th, k.van ? 0.06 : 0.18, s * (W / 2 - 0.07), ty, B + (k.van ? 0.03 : 0.2), tail));
    lights.push(cbox(0.02, 0.035, 0.07, s * (W / 2 + 0.002), k.clr + 0.3, F - 0.35, '#ff9b2e'));
  }
  if (ev && !k.autonomous) lights.push(cbox(W * 0.5, 0.025, 0.03, 0, k.deck - 0.08, B + 0.02, tail)); // full-width light bar
  if (k.van) stops.push(cbox(0.3, 0.04, 0.03, 0, H - 0.1, B - 0.01, tailHi)); // third brake light

  const parts = { body: merge(body), glass: merge(glass), trim: merge(trim) };
  if (k === KINDS.curbWagon) {
    // Each pane ends at the pillar. Encode its tint and transmission in
    // vertex RGBA so both panes retain the shared grazing-angle reflection.
    const position=parts.glass.attributes.position;
    const paneTint=new THREE.Float32BufferAttribute(new Float32Array(position.count*4),4);
    for (let i=0;i<position.count;i++) {
      if (position.getZ(i)+wagonDoors.rake*(position.getY(i)-k.belt)>bz) paneTint.setXYZW(i,.84,.96,1,.28);
      else paneTint.setXYZW(i,.20,.26,.29,.62);
    }
    parts.glass.setAttribute('color',paneTint);
  }
  for (const key in parts) deform(parts[key], k);
  const wheelAt=[-1,1].flatMap(side=>[zf,zr].map(z=>[side*(W/2-k.tw/2-.04),z]));
  if(spearSedan){
    // The stationary caliper is visible beyond the openings. It belongs
    // to the axle, so spinning the wheel never rotates it with the spokes.
    const calipers=[];
    for(const [x,z] of wheelAt){
      const side=Math.sign(x);
      const caliper=new THREE.Shape();
      caliper.moveTo(-.068,-.021);caliper.quadraticCurveTo(-.084,.030,-.053,.054);
      caliper.lineTo(.045,.046);caliper.quadraticCurveTo(.069,.036,.069,.006);
      caliper.lineTo(.050,-.021);caliper.lineTo(.012,-.012);caliper.closePath();
      const casting=new THREE.ExtrudeGeometry(caliper,{depth:.026,bevelSize:.005,
        bevelThickness:.003,bevelSegments:2,steps:1,curveSegments:5});
      casting.rotateZ(.90).rotateY(side*Math.PI/2);
      calipers.push(tint(casting.translate(x+side*.013,k.r+.055,z+.140),'#898880'));
    }
    parts.trim=merge([parts.trim,...calipers]);
  }
  if(k===KINDS.curbWagon){
    const handles=[-1,1].flatMap(side=>wagonDoors.handles.map(z=>wagonDoorHandle(k,side,z)));
    parts.handles=deform(merge(handles),k);
    const plate=new THREE.PlaneGeometry(.303,.149,4,1);
    plate.rotateY(Math.PI).translate(0,.475,B+.046);
    parts.registration=deform(plate,k);
  }
  if (k.autonomous) parts.trim = merge([parts.trim, waymoSensors(k)]);
  if (k.workRack) {
    const rack=workPickupRack(k);
    parts.trim=merge([parts.trim,rack.frame]);
    parts.stock=rack.stock;
  }
  return {
    ...parts,
    ...lampGeometry(lights, stops, k),
    shadow: blobGeo(k),
    wheel: wheelGeo(k.r,k.tw,{insetRim:true,graphite:k.autonomous || k.pickup,
      straightSpokes:spearSedan,steel:k===KINDS.curbWagon}),
    wheelAt,
  };
}

// Skin details are formed in the same coordinate system as the body and bent
// with it, so the rocker and lamps follow the curvature into the wheel arches.
function addIPaceFascia(k, trim, lights) {
  const nose = k.L / 2;
  const tessellator = new TessellateModifier(0.10, 8);
  const front = (outline, offset, color) => {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    // Interior vertices follow the bumper sweep as well as the perimeter.
    const surface = tessellator.modify(new THREE.ShapeGeometry(shape));
    return tint(surface.translate(0, 0, nose + offset), color);
  };
  const grille = [[-.43,.68],[-.39,.72],[.39,.72],[.43,.68],[.39,.48],
    [.32,.43],[-.32,.43],[-.39,.48]];
  trim.push(front(grille, .012, '#43474b'));
  trim.push(front(grille.map(([x,y]) => [x*.96,.57+(y-.57)*.91]), .019, '#101316'));
  // Broken rows catch light in the recessed grille mesh.
  for (let row = 0; row < 6; row++) {
    for (let col = -6; col <= 6; col++) {
      const x = col*.054 + (row%2)*.025, y = .46+row*.044;
      trim.push(front([[x-.018,y+.009],[x,y],[x+.018,y+.009],[x,y+.005]], .023, '#54595b'));
    }
  }
  for (const side of [-1, 1]) {
    const mirror = points => points.map(([x,y]) => [side*x,y]);
    trim.push(front(mirror([[.455,.695],[.74,.71],[.86,.764],[.80,.675],[.66,.642],[.50,.65]]), .021, '#252e35'));
    lights.push(front(mirror([[.48,.678],[.67,.674],[.82,.732],[.78,.699],[.67,.656],[.50,.66]]), .030, '#e2edf2'));
    trim.push(front(mirror([[.68,.59],[.79,.61],[.75,.40],[.69,.37]]), .021, '#181d21'));
    trim.push(tint(sidePanel([[1.90,.69],[2.27,.70],[2.31,.76],[2.12,.78],[1.85,.77]],
      side*(k.W/2+.006),side), '#31393e'));
    const rocker = [[-1.10,.36],[-.78,.47],[-.32,.46],[.73,.36],[1.03,.35],[1.03,.32],[-1.10,.30]];
    trim.push(tint(sidePanel(rocker,side*(k.W/2+.010),side), '#272b2e'));
  }
}

// Rack, roof cameras, lidar and corner modules are static pieces of the same
// trim mesh. The dark gap under the carrier is visible at street level.
function waymoSensors(k) {
  const parts = [];
  const white = '#eef0ee', black = '#171d23', optical = '#25394b';
  const box = (w,h,d,r,x,y,z,color) => {
    const shell = new RoundedBoxGeometry(w,h,d,2,r);
    parts.push(tint(shell.translate(x,y,z), color));
  };
  const drum = (x,y,z,base,top,h,color) => {
    parts.push(tint(new THREE.CylinderGeometry(top,base,h,40).translate(x,y+h/2,z),color));
  };
  const roof = k.H, center = -.16;
  const carrier = (width,length,y,height,color) => {
    // A broad oval in plan with a short bevel at each lip.
    const outline = new THREE.Shape();
    outline.absellipse(0,0,width/2,length/2,0,Math.PI*2,false,0);
    const shell = new THREE.ExtrudeGeometry(outline,{depth:height,bevelEnabled:true,
      bevelSegments:3,bevelSize:.018,bevelThickness:.015,curveSegments:32});
    shell.rotateX(-Math.PI/2).translate(0,roof+y,center);
    parts.push(tint(shell,color));
  };
  for (const x of [-.49,.49]) for (const z of [-.67,.32]) {
    box(.105,.15,.20,.042,x,roof+.068,z,black);
  }
  carrier(1.33,1.56,.13,.057,black);
  carrier(1.35,1.59,.197,.072,black);
  carrier(1.36,1.60,.279,.025,white);
  for (const angle of [-2.65,-1.70,-.57,0,.57,1.70,2.65,Math.PI]) {
    const cam = new RoundedBoxGeometry(.14,.06,.024,2,.01);
    cam.rotateY(angle).translate(.685*Math.sin(angle),roof+.238,center+.80*Math.cos(angle));
    parts.push(tint(cam,optical));
  }
  drum(0,roof+.30,center,.386,.345,.072,'#292e35');
  drum(0,roof+.372,center,.345,.34,.019,'#4686af');
  drum(0,roof+.391,center,.335,.267,.083,black);
  drum(0,roof+.474,center,.135,.12,.132,'#141a20');
  drum(0,roof+.606,center,.127,.12,.014,'#5f666c');
  for (const side of [-1,1]) {
    const x=side*(k.W/2+.012);
    box(.20,.153,.27,.055,x,k.belt+.028,1.43,black);
    box(.274,.247,.446,.085,x,k.belt+.177,1.46,white);
    box(.045,.171,.344,.056,x+side*.13,k.belt+.172,1.46,black);
    box(.197,.153,.033,.016,x,k.belt+.176,1.675,black);
    box(.071,.069,.020,.010,x+side*.035,k.belt+.176,1.695,optical);
    box(.044,.089,.12,.032,x+side*.145,k.belt+.176,1.53,optical);
    box(.226,.176,.33,.064,side*(k.W/2-.015),k.deck-.17,-1.98,black);
    box(.236,.075,.33,.036,side*(k.W/2-.015),k.deck-.065,-1.98,white);
  }
  return merge(parts);
}

function addWaymoLettering(obj, k) {
  if (!mats.waymoLettering) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 96;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#364047';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '600 70px sans-serif';
    Array.from('WAYMO').forEach((letter,i) => ctx.fillText(letter,100+i*78,49));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    mats.waymoLettering = new THREE.MeshBasicMaterial({map, transparent:true, depthWrite:false});
  }
  for (const side of [-1, 1]) {
    const panel = new THREE.PlaneGeometry(.53,.10,8,3);
    panel.rotateY(side*Math.PI/2).translate(side*(k.W/2+.006),.61,-.77);
    obj.add(new THREE.Mesh(deform(panel,k),mats.waymoLettering));
  }
}

/** A small oval chrome badge facing +z (f = 1) or −z (f = −1). */
function badge(x, y, z, f, color) {
  const g = new THREE.CylinderGeometry(0.055, 0.055, 0.015, 14).rotateX((f * Math.PI) / 2);
  g.scale(1, 0.62, 1);
  g.translate(x, y, z);
  return tint(g, color);
}

function lerp2(a, b, t) {
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// ------------------------------------------------------------------ the bus

function buildBus(k) {
  const { L, W, H } = k;
  const [zf, zr] = axles(k);
  const F = L / 2, B = -L / 2;

  const lower = [
    [B + 0.05, k.clr + 0.1],
    [B + 0.25, k.clr],
    ...sill(k, [zr, zf]),
    [F - 0.15, k.clr],
    [F, k.clr + 0.15],
    [F + 0.03, 1.1],
    [F - 0.02, H - 0.55], // the windshield, raked back a touch
    [F - 0.15, H - 0.05],
    [F - 0.4, H],
    [B + 0.3, H],
    [B + 0.05, H - 0.08],
    [B, H - 0.4],
  ];
  const body = [extrudeProfile(densify(lower, 0.4), W, 0.12)];
  // Roof pods: the hybrid batteries and the A/C.
  body.push(new THREE.BoxGeometry(W * 0.7, 0.32, 3.4).translate(0, H + 0.16, -1.2));
  body.push(new THREE.BoxGeometry(W * 0.62, 0.26, 1.8).translate(0, H + 0.13, F - 3.0));

  const glass = [];
  const trim = [];
  const lights = [];
  const stops = [];
  const red = MUNI_RED, dark = '#17181a', seam = '#0e0f10';

  // The window band in a black surround, front door to the engine bay, broken by posts.
  const y0 = 1.3, y1 = H - 0.35;
  const front = F - 0.25;
  const rearEnd = B + 1.7;
  const x = W / 2;
  const posts = [];
  for (let zz = front - 1.35; zz > rearEnd + 0.3; zz -= 1.42) posts.push(zz);
  const edges = [front, ...posts, rearEnd];
  // Doors on the kerb side (+x): the front door ahead of the first post, a rear door mid-bus.
  const rearDoor = [zr + k.r + 1.55, zr + k.r + 0.35];
  for (const s of [-1, 1]) {
    trim.push(tint(sidePanel([[rearEnd - 0.04, y0 - 0.04], [front + 0.04, y0 - 0.04], [front + 0.04, y1 + 0.05], [rearEnd - 0.04, y1 + 0.05]], s * (x + 0.003), s), seam));
    for (let i = 0; i < edges.length - 1; i++) {
      const z1 = edges[i] - 0.05, z0 = edges[i + 1] + 0.05;
      glass.push(sidePanel([[z0, y0], [z1, y0], [z1, y1], [z0, y1]], s * (x + 0.006), s));
    }
  }
  for (const [z1, z0] of [[front, front - 1.2], rearDoor]) {
    // Door: black frame, two glazed leaves split down the middle, a red kick panel.
    trim.push(tint(sidePanel([[z0 - 0.05, k.clr + 0.1], [z1 + 0.05, k.clr + 0.1], [z1 + 0.05, y1 + 0.05], [z0 - 0.05, y1 + 0.05]], x + 0.017, 1), seam));
    const mid = (z0 + z1) / 2;
    for (const [a, b] of [[z0, mid - 0.02], [mid + 0.02, z1]]) {
      glass.push(sidePanel([[a + 0.04, k.clr + 0.45], [b - 0.04, k.clr + 0.45], [b - 0.04, y1 - 0.02], [a + 0.04, y1 - 0.02]], x + 0.021, 1));
      trim.push(cbox(0.006, 0.3, b - a - 0.08, x + 0.021, k.clr + 0.28, (a + b) / 2, red));
    }
  }
  // Wipers, windshield, front and side destination signs, route number at the back.
  glass.push(crossQuad([F + 0.03, 1.2], [F - 0.02, H - 0.6], W, 0.12, 0.012));
  for (const xx of [-0.55, 0.55]) trim.push(cbox(0.9, 0.025, 0.03, xx, 1.25, F + 0.05, dark, 0));
  trim.push(cbox(W * 0.82, 0.3, 0.03, 0, H - 0.32, F - 0.07, '#0b0b0c'));
  lights.push(cbox(W * 0.76, 0.2, 0.02, 0, H - 0.32, F - 0.05, '#ffb128'));
  trim.push(cbox(0.012, 0.26, 1.2, x + 0.01, y1 - 0.2, front - 1.95, '#0b0b0c'));
  lights.push(cbox(0.01, 0.18, 1.1, x + 0.018, y1 - 0.2, front - 1.95, '#ffb128'));
  trim.push(cbox(0.5, 0.26, 0.02, 0, H - 0.4, B - 0.01, '#0b0b0c'));
  lights.push(cbox(0.42, 0.18, 0.01, 0, H - 0.4, B - 0.022, '#ffb128'));

  // Muni red: a band under the windows and the skirt; mirrors on stalks; wheel wells.
  for (const s of [-1, 1]) {
    trim.push(cbox(0.012, 0.32, L - 0.6, s * (W / 2 + 0.008), y0 - 0.22, 0, red));
    trim.push(cbox(0.012, 0.18, L - 0.8, s * (W / 2 + 0.008), k.clr + 0.12, 0, dark));
    trim.push(cbox(0.24, 0.05, 0.05, s * (W / 2 + 0.06), H - 0.45, F - 0.05, dark));
    trim.push(cbox(0.04, 0.3, 0.05, s * (W / 2 + 0.17), H - 0.6, F - 0.05, dark));
    trim.push(cbox(0.1, 0.36, 0.18, s * (W / 2 + 0.2), H - 0.8, F - 0.02, dark));
  }
  trim.push(...archLiners(k, [zf, zr], W - 0.16));
  trim.push(cbox(W - 2 * k.tw - 0.3, 0.2, L - 1.2, 0, k.clr / 2 + 0.06, 0, '#0d0d0e'));
  trim.push(cbox(W - 0.2, 0.32, 0.03, 0, 0.62, F + 0.02, red));
  trim.push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, F, dark));
  trim.push(cbox(W * 0.9, 0.18, 0.08, 0, k.clr + 0.12, B, dark));
  trim.push(cbox(W * 0.8, 0.9, 0.02, 0, 1.25, B - 0.012, '#4a4d51')); // engine grille
  for (let j = 0; j < 6; j++) trim.push(cbox(W * 0.78, 0.02, 0.02, 0, 0.88 + j * 0.15, B - 0.025, '#2b2d30'));
  trim.push(cbox(0.31, 0.155, 0.015, 0, 0.45, B - 0.012, '#ecebe4'));

  // Folded bike rack on the nose: two trays and the arm.
  const bx = F + 0.16;
  for (const yy of [0.52, 0.72]) trim.push(cbox(1.5, 0.04, 0.05, 0, yy, bx, '#2b2d30'));
  for (const xx of [-0.7, 0.7]) trim.push(cbox(0.04, 0.5, 0.05, xx, 0.62, bx - 0.02, '#2b2d30'));
  trim.push(cbox(0.06, 0.55, 0.06, 0, 0.75, bx + 0.04, '#3a3c3f'));

  // Head and tail lights.
  for (const s of [-1, 1]) {
    trim.push(cbox(0.46, 0.22, 0.04, s * (W / 2 - 0.34), 0.55, F + 0.015, '#0f1215'));
    lights.push(cbox(0.16, 0.12, 0.03, s * (W / 2 - 0.42), 0.55, F + 0.035, '#fffaf0'));
    lights.push(cbox(0.16, 0.12, 0.03, s * (W / 2 - 0.24), 0.55, F + 0.035, '#fffaf0'));
    lights.push(cbox(0.12, 0.08, 0.04, s * (W / 2 - 0.1), 0.75, F + 0.03, '#ff9b2e'));
    lights.push(cbox(0.2, 0.42, 0.04, s * (W / 2 - 0.18), 0.9, B - 0.01, '#a8101a'));
    stops.push(cbox(0.16, 0.12, 0.02, s * (W / 2 - 0.18), 1.2, B - 0.025, '#821a25'));
  }

  const parts = { body: merge(body), glass: merge(glass), trim: merge(trim) };
  for (const key in parts) deform(parts[key], k);
  return {
    ...parts,
    ...lampGeometry(lights, stops, k),
    shadow: blobGeo(k),
    wheel: wheelGeo(k.r, k.tw),
    wheelAt: [-1, 1].flatMap((s) => [zf, zr].map((zz) => [s * (W / 2 - k.tw / 2 - 0.08), zz])),
  };
}
