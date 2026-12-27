import * as THREE from 'three';
import { KINDS, ROUNDING, backDoors, doorFoot, doorHandles, doorLines, doorTop, flapHalf, fuelDoor, lidLines, roofLines, seamLines, slideTrack, tumblehome, wagonDoors } from './Kinds.js';
import { lampSpans } from './geometry/Lamps.js';
import { TYRE } from './geometry/Wheels.js';

/** What the vehicles are finished in: the materials every car shares, and a street's own paints and glass. */

export let mats = null;

export function ensureMaterials() {
  if (mats) return;
  mats = {
    glass: new THREE.MeshStandardMaterial({ color: '#405464', emissive: '#17252f', roughness: .18, metalness: .32 }),
    cabinGlass: new THREE.MeshPhongMaterial({ color: '#52616a', transparent: true, opacity: 0.40, depthWrite: false }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 }),
    // A parked car's lamps, unlit: lenses of every colour with the gloss the trim's metal has.
    lensOff: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 }),
    rackMetal: new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.44,
      emissive:'#191b1c',envMapIntensity:1.10}),
    lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
    wheel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45 }),
    // The same for a wheel that says which of itself is rubber (`tyre`), so that its tread and
    // its wall can be drawn on it; and that again, for one that is going round (tyreTurning).
    wheelTread: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45 }),
    wheelTurning: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45 }),
    shadow: new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.6, depthWrite: false }),
    // A whole vehicle far away: paint, glass, tyres and lamps in its vertex colours. The lamps
    // (`glow`) give their own light, as the near ones do.
    hull: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 }),
    // The same for a parked one, whose lamps are off.
    hullParked: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0 }),
  };
  mats.hull.onBeforeCompile = (shader) => {
    shader.vertexShader = 'attribute float glow;\nvarying float vGlow;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vGlow = glow;');
    shader.fragmentShader = 'varying float vGlow;\n' + shader.fragmentShader.replace(
      '#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vGlow;');
  };
  mats.hull.customProgramCacheKey = () => 'vehicle-hull';
  // Trim is rubber, moulded plastic, upholstery and whoever is driving as well as bright metal,
  // all in one mesh. The dark of it is matt: a wheel well, a seat or a scuttle in full sun mustn't
  // shine like chrome. So is anything strongly coloured: that is paint, cloth or a hand, and the
  // metal is all greys.
  mats.trim.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      float most = max(max(vColor.r, vColor.g), vColor.b), least = min(min(vColor.r, vColor.g), vColor.b);
      float bright = smoothstep(0.1, 0.3, most) * (1.0 - smoothstep(0.08, 0.16, most - least));
      roughnessFactor = mix(0.94, roughnessFactor, bright);
      metalnessFactor *= bright;`);
  };
  mats.trim.customProgramCacheKey = () => 'vehicle-trim';
  mats.wheelTread.onBeforeCompile = rubber(0);
  mats.wheelTurning.onBeforeCompile = rubber(1);
  mats.wheelTread.customProgramCacheKey = mats.wheelTurning.customProgramCacheKey = () => 'vehicle-tyre';
}

// A wheel is its tyre and its rim in one mesh, and a shared wheel's tyre says which of it it is
// (`tyre`, from geometry/Wheels.js: its radius, its rim's, half its width and where its middle is
// along the axle; noughts on the metal). Where it is rubber it is matt and no metal, as a tyre is
// in the middle distance, and what is moulded into it (TYRE) is drawn on it: the tread's cuts and
// grooves in their own shade, and the ribs and rings of the wall as they tip the light. A cut
// narrower than a pixel is that share of the pixel, and from further off than one cut can be
// told from the next the rubber is the even tone they come to. None of it is a triangle. (A wheel
// that doesn't say is drawn in `mats.wheel`, which is as it was: none of the fleet's is, now.)
//
// `turning` is for a wheel that is going round: what goes round with it is the blur it would be,
// which is that same even tone, and what runs round it (the grooves, the wall's rings) is as it
// was. The two are one program.
const glsl = (n) => (Number.isInteger(n) ? `${n}.0` : `${n}`);
const rubber = (turning) => (shader) => {
  const T = Object.fromEntries(Object.entries(TYRE).map(([name, v]) => [name, Array.isArray(v) ? v.map(glsl) : glsl(v)]));
  const outerAt = `(${T.outer[0]} + ${T.outer[1]}) * 0.5`, outerHalf = `(${T.outer[1]} - ${T.outer[0]}) * 0.5`;
  shader.uniforms.tyreTurning = { value: turning };
  shader.vertexShader = 'attribute vec4 tyre;\nvarying vec4 vTyre;\nvarying vec3 vWheel;\n' + shader.vertexShader.replace(
    '#include <begin_vertex>', '#include <begin_vertex>\n vTyre = tyre; vWheel = position;');
  shader.fragmentShader = `
      varying vec4 vTyre;
      varying vec3 vWheel;
      uniform float tyreTurning;

      // How much of this pixel is in a cut, of cuts that repeat round the wheel: \`at\` counts them
      // and is whole on the middle of one, \`share\` is how much of the way to the next a cut is
      // across, and \`px\` how much of it a pixel is.
      float tyreCuts(float at, float share, float px) {
        float d = abs(fract(at + 0.5) - 0.5);
        float one = clamp((min(d + px*0.5, share*0.5) - max(d - px*0.5, -share*0.5)) / max(px, 1e-5), 0.0, 1.0);
        return mix(one, share, max(smoothstep(0.12, 0.4, px), tyreTurning));
      }

      // One groove, or one band: \`d\` from its middle, and a pixel, in the same measure.
      float tyreBand(float d, float halfWidth, float px) {
        return clamp((min(d + px*0.5, halfWidth) - max(d - px*0.5, -halfWidth)) / max(px, 1e-6), 0.0, 1.0);
      }
    ` + shader.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      // (Off the rubber nothing below is used: the metal is drawn as it was, to the last bit.)
      bool rubber = vTyre.x > 0.01;
      float tyreR = max(vTyre.x, 0.05), tyreH = max(vTyre.z, 0.01);
      float tyreRad = length(vWheel.yz);
      // Across the tread: 0 on its middle, 1 at the tyre's edge.
      float tyreX = (vWheel.x - vTyre.w) / tyreH, tyreA = abs(tyreX);
      float pxX = fwidth(vWheel.x) / tyreH, pxRad = fwidth(tyreRad);
      // Round the wheel. (The angle has a seam in it; how fast it turns from pixel to pixel has none.)
      float tyreTurn = tyreRad > 1e-4 ? atan(vWheel.z, vWheel.y) / 6.2831853 : 0.0;
      vec2 turning = vec2(vWheel.y*dFdx(vWheel.z) - vWheel.z*dFdx(vWheel.y), vWheel.y*dFdy(vWheel.z) - vWheel.z*dFdy(vWheel.y)) / max(tyreRad*tyreRad, 1e-5);
      float pxTurn = (abs(turning.x) + abs(turning.y)) / 6.2831853;
      // How near: 1 where a pixel is 3 mm of the tyre or less, 0 where it is a centimetre.
      float tyreNear = 1.0 - smoothstep(0.003, 0.010, min(length(dFdx(vWheel)), length(dFdy(vWheel))));
      // The tread and its shoulders, as against the walls.
      float crown = smoothstep(0.925, 0.94, tyreRad / tyreR);
      // The cuts across: they lean back towards the edges, and one side's are between the other's.
      float cutAt = tyreTurn * ${T.blocks} + ${T.lean} * tyreA + 0.5 * step(0.0, tyreX);
      float pxCut = pxTurn * ${T.blocks} + ${T.lean} * pxX;
      float onShoulder = smoothstep(-0.5, 0.5, (tyreA - ${T.outer[1]}) / max(pxX, 1e-5)) * crown;
      float shoulderCut = tyreCuts(cutAt, ${T.cut}, pxCut) * onShoulder;
      float onRibs = (step(${T.groove[1]}, tyreA) * step(tyreA, ${T.outer[0]}) + step(tyreA, ${T.groove[0]})) * crown;
      float sipe = tyreCuts(cutAt + 0.5, ${T.sipe}, pxCut) * onRibs;
      // The grooves round it: the two in the mesh are in their own shade, the deeper the darker.
      float outerGroove = tyreBand(tyreA - ${outerAt}, ${outerHalf}, pxX) * crown;
      float cutGroove = clamp(1.0 - abs(tyreA - (${T.groove[0]} + ${T.groove[1]}) * 0.5) / ((${T.groove[1]} - ${T.groove[0]}) * 0.5), 0.0, 1.0) * crown;
      float treadCut = max(max(shoulderCut, outerGroove), sipe);
      // The wall, from the rim's edge (0) to the shoulder (1).
      float wallFoot = vTyre.y + 0.008, wallTall = max(0.95 * tyreR - wallFoot, 0.01);
      float wallAt = (tyreRad - wallFoot) / wallTall, pxWall = pxRad / wallTall;
      float wall = (1.0 - crown) * step(0.0, wallAt);
      float ribbed = tyreBand(wallAt - (${T.ribbed[0]} + ${T.ribbed[1]}) * 0.5, (${T.ribbed[1]} - ${T.ribbed[0]}) * 0.5, pxWall) * wall;
      float between = tyreCuts(tyreTurn * ${T.ribs}, 0.5, pxTurn * ${T.ribs}) * ribbed;
      // Rubber is dark grey, not black: the tread scuffed by the road, the wall less so. (From
      // further off it is the tone a tyre is in the middle distance.)
      if (rubber) diffuseColor.rgb *= mix(1.0, mix(2.3, 3.0, crown) * (1.0 - 0.2 * ribbed), tyreNear);`)
    .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      if (rubber) {
        roughnessFactor = mix(0.78, 0.95, max(crown, ribbed));
        metalnessFactor = 0.0;
      }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      // How far in or out the rubber is here, metres: what is moulded on it tips the light. (A
      // slope is taken over two pixels at the least, or it is a different slope in each.)
      float slope = max(2.0 * pxWall, 0.045);
      float guard = smoothstep(${T.guard[0]}, ${T.guard[0]} + slope, wallAt) * (1.0 - smoothstep(${T.guard[1]} - slope, ${T.guard[1]}, wallAt));
      float ringWide = max(0.0014, 2.0 * pxRad);
      float ring = max(1.0 - smoothstep(0.25 * ringWide, ringWide, abs(wallAt - ${T.rings[0]}) * wallTall), 1.0 - smoothstep(0.25 * ringWide, ringWide, abs(wallAt - ${T.rings[1]}) * wallTall))
        * (0.0014 / ringWide) * (1.0 - smoothstep(1.0, 3.0, pxRad / 0.0014));
      float cutDeep = max(tyreCuts(cutAt, ${T.cut}, max(2.0 * pxCut, 0.05)) * onShoulder * (1.0 - tyreTurning), tyreBand(tyreA - ${outerAt}, ${outerHalf}, max(2.0 * pxX, 0.02)) * crown);
      float recess = rubber ? wall * (0.0022 * guard + 0.0011 * ring) - 0.0007 * between * (1.0 - tyreTurning) - 0.005 * cutDeep : 0.0;${TILT}
      float steep = length(tilt);
      if (rubber && steep > 0.0) normal = normalize(normal - tilt * min(1.0, 0.7 / steep));`)
    .replace('#include <opaque_fragment>', `if (rubber) outgoingLight *= 1.0 - max(0.8 * treadCut, max(0.7 * cutGroove, 0.3 * between));
      #include <opaque_fragment>`);
};

// A tyre that is going round is a blur: its cuts go by too fast to be seen, and drawn sharp they
// would stand still, or run backwards, as spokes do on film. A wheel has turned too far between
// two pictures for its cuts when it has turned `blur` (radians: the cuts are 2π / TYRE.blocks
// apart, and half that is the most that can be followed); it is sharp again under `sharp`, or
// when it has been still for `rest` (ms: one picture may be drawn more than once).
export const TURNING = { blur: 0.03, sharp: 0.018, rest: 120 };
const turned = new WeakMap();

/**
 * A wheel's own `onBeforeRender`: it is drawn in `mats.wheelTurning` while it is going round and
 * in `mats.wheelTread` when it is not, whoever turns it and however (its `rotation.x` is all this reads).
 */
export function tyreTurning() {
  const now = performance.now(), angle = this.rotation.x;
  let was = turned.get(this);
  if (!was) turned.set(this, was = { angle, at: now, step: 0 });
  if (angle !== was.angle) Object.assign(was, { step: Math.abs(angle - was.angle), angle, at: now });
  else if (now - was.at > TURNING.rest) was.step = 0;
  const blurred = this.material === mats.wheelTurning;
  const blur = was.step > (blurred ? TURNING.sharp : TURNING.blur);
  if (blur !== blurred) this.material = blur ? mats.wheelTurning : mats.wheelTread;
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
      // Its tyre is rubber like any other. That goes in first, so that what the coating is
      // given below is given before it, and the rubber has the last word on the rubber.
      rubber(0)(shader);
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

const streetFinishes = new WeakMap();

export function finishesFor(reflections) {
  if (!streetFinishes.has(reflections)) streetFinishes.set(reflections, new VehicleFinishes(reflections, 'traffic'));
  return streetFinishes.get(reflections);
}

// Shade the shut lines directly on the curved paint. The pixel footprint
// softens a 3.5 mm gap into a partial pixel when viewed from across the sidewalk.
// The doors and the filler flap are on the flat of a side, and are laid out where they are.
// The bonnet and a saloon's boot lid cross the rounded ends of the body (lidLines, in
// Kinds.js), so the paint first finds where it was before the ends were rounded, and their
// edges are straight lines there. So are the seams along a flank (seamLines): each bumper's
// upper edge, from its wheel opening round the corner to its lamp, to the boot lid, or right
// across the tail under a van's doors, and the top of the sill from one wheel opening to the
// other; and the joints of the roof with the sides (roofLines), a channel along each edge of
// it. Behind the pull of each door a hollow is pressed into it for the fingers (doorHandles),
// and behind a door that slides is the slot its arm runs back along (slideTrack). A van's back
// doors are a pair on its tail (backDoors): each one's hung edge and its top, and the line they
// shut on down the middle. None of it is a triangle.

// How a hollow tips what the paint reflects. From `recess`, which is how far in the paint is
// here (metres, negative inwards), this leaves `tilt`: the slope of it, as it is seen.
const TILT = `
        vec3 across=dFdx(-vViewPosition), down=dFdy(-vViewPosition);
        vec3 u=cross(down,normal), v=cross(normal,across);
        float area=dot(across,u);
        vec3 tilt=(dFdx(recess)*u+dFdy(recess)*v)*sign(area)/max(abs(area),1e-10);`;

export function vehiclePaint(color, envMap, k) {
  if (k.bus) return new THREE.MeshStandardMaterial({
    color, metalness: envMap ? .4 : .14, roughness: 0.24, envMap: envMap ?? null, envMapIntensity: 0.85,
  });
  const material = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.26, metalness: envMap ? .50 : .18, clearcoat: 1, clearcoatRoughness: 0.082,
    envMap: envMap ?? null, envMapIntensity: 1.55,
  });
  // (The box truck's cab doors are drawn on it: nothing here to shade.)
  if (k.box) return material;
  if(k.lights==='pillar')material.defines={...material.defines,WAGON_FUEL_DOOR:1};
  const { front, pillar, rear, sweep } = doorLines(k);
  const flap = fuelDoor(k);
  const lids = lidLines(k);
  const seams = seamLines(k, lampSpans(k));
  const roof = roofLines(k);
  const pulls = doorHandles(k);
  const track = slideTrack(k);
  const pair = backDoors(k);
  material.onBeforeCompile = shader => {
    shader.uniforms.doorEdges = { value: new THREE.Vector3(rear, pillar, front) };
    shader.uniforms.doorWidth = { value: k.W / 2 };
    shader.uniforms.rearSweep = { value: sweep };
    shader.uniforms.cargoTop = { value: doorTop(k) };
    shader.uniforms.doorHeights = { value: new THREE.Vector2(doorFoot(k), k.belt) };
    // The filler flap, on one side: where its middle is, and half its width and height (none: no flap).
    shader.uniforms.fuelFlap = { value: flap ? new THREE.Vector4(flap[0], flap[1], ...flapHalf(k)) : new THREE.Vector4(0, 0, 0, 0) };
    // Where the ends of the body begin to round and for how far, and half its width; then by how much.
    shader.uniforms.panelEnds = { value: new THREE.Vector3(k.L / 2 - ROUNDING.reach, ROUNDING.reach, k.W / 2) };
    shader.uniforms.panelRounding = { value: new THREE.Vector2(ROUNDING.tuck, ROUNDING.sweep) };
    // The bonnet: half its width, its leading edge, the foot of the screen, the lowest it is (no width: none).
    shader.uniforms.lidNose = { value: lids ? new THREE.Vector4(lids.bonnet.half, lids.bonnet.lead, lids.bonnet.cowl, lids.bonnet.floor) : new THREE.Vector4(0, 0, 0, 0) };
    // The boot lid: half its width, its lower edge, the highest it stands, how far forward it runs (likewise).
    shader.uniforms.lidTail = { value: lids?.tail ? new THREE.Vector4(lids.tail.half, lids.tail.low, lids.tail.high, lids.tail.reach) : new THREE.Vector4(0, 0, 0, 0) };
    // The bumpers' upper edges on a flank, each from (z, y) at its wheel opening to (z, y) at its corner, and how
    // far out from the middle each stops once round it; and the top of the sill, from z to z at height y. (All
    // noughts: none.)
    shader.uniforms.seamNose = { value: new THREE.Vector4(...(seams?.nose ?? [0, 0, 0, 0])) };
    shader.uniforms.seamTail = { value: new THREE.Vector4(...(seams?.tail ?? [0, 0, 0, 0])) };
    shader.uniforms.seamEnds = { value: new THREE.Vector2(...(seams?.ends ?? [0, 0])) };
    shader.uniforms.seamSill = { value: new THREE.Vector3(...(seams?.sill ?? [0, 0, 0])) };
    // The roof's joints with the sides: how far out each is before the greenhouse leans in, from where to where
    // along the car, and nothing lower than this (noughts: none); then the height of the roof, and the lean.
    shader.uniforms.roofSeam = { value: roof ? new THREE.Vector4(roof.out, roof.from, roof.to, roof.floor) : new THREE.Vector4(0, 0, 0, 0) };
    shader.uniforms.roofLean = { value: new THREE.Vector2(k.H, tumblehome(k)) };
    // The track of a door that slides: its front end and its rear end along the car, how high it is, and
    // half its own height (noughts: none).
    shader.uniforms.slideTrack = { value: track ? new THREE.Vector4(track.from, track.to, track.y, track.half) : new THREE.Vector4(0, 0, 0, 0) };
    // A van's back doors: how far out each is hung, their foot and their top (noughts: none).
    shader.uniforms.backDoors = { value: pair ? new THREE.Vector3(pair.half, pair.foot, pair.top) : new THREE.Vector3(0, 0, 0) };
    shader.vertexShader = 'varying vec3 panelPosition;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n panelPosition = position;');
    shader.fragmentShader = `
      varying vec3 panelPosition;
      uniform vec3 doorEdges;
      uniform float doorWidth, rearSweep, cargoTop;
      uniform vec2 doorHeights;
      uniform vec4 fuelFlap;
      uniform vec3 panelEnds;
      uniform vec2 panelRounding;
      uniform vec4 lidNose, lidTail, seamNose, seamTail, roofSeam, slideTrack;
      uniform vec3 seamSill, backDoors;
      uniform vec2 seamEnds, roofLean;

      // A gap 3.5 mm wide where dist is nought: how much of this pixel it takes up.
      float shutLine(float dist) {
        float pixel = max(fwidth(dist),0.0001);
        float halfGap = 0.00175;
        return clamp((min(dist+pixel*0.5,halfGap)-max(dist-pixel*0.5,-halfGap))/pixel,0.0,1.0);
      }

      // A channel 8 mm wide, likewise: a joint that is sealed, where a shut line is a gap.
      float channel(float dist) {
        float pixel = max(fwidth(dist),0.0001);
        return clamp((min(dist+pixel*0.5,0.004)-max(dist-pixel*0.5,-0.004))/pixel,0.0,1.0);
      }

      // A slot as wide as it is given, likewise: how much of this pixel is inside it.
      float slot(float dist, float halfWidth) {
        float pixel = max(fwidth(dist),0.0001);
        return clamp((min(dist+pixel*0.5,halfWidth)-max(dist-pixel*0.5,-halfWidth))/pixel,0.0,1.0);
      }

      float doorGap(vec2 p, float lo, float hi) {
        // Rounded lower corners; the top ends at the window sill.
        float mid = 0.5 * (lo + hi);
        vec2 q = vec2(abs(p.x - mid) - (hi-lo)*0.5, doorHeights.x - p.y) + 0.045;
        return shutLine(length(max(q,0.0)) + min(max(q.x,q.y),0.0) - 0.045);
      }

      // A door that is one panel from its sill to its top (cargoTop), as a van's load door
      // is: closed over its top as well, and as round there as at its foot.
      float panelGap(vec2 p, float lo, float hi) {
        vec2 q = abs(p - 0.5 * vec2(lo + hi, doorHeights.x + cargoTop)) - 0.5 * vec2(hi - lo, cargoTop - doorHeights.x) + 0.045;
        return shutLine(length(max(q,0.0)) + min(max(q.x,q.y),0.0) - 0.045);
      }

      // Where across the body and along it this was before its ends were rounded: drawn in
      // at the sides, swept back at the corners. How near the end it was (e, 0 to 1) is what
      // has to be found: the further out and the nearer the end, the further back it was
      // swept. Three of Newton's steps from where it stands now are within a millimetre.
      vec2 unrounded(vec3 at) {
        float along = abs(at.z) - panelEnds.x;
        float swept = panelRounding.y * at.x*at.x / (panelEnds.z*panelEnds.z);
        float e = clamp(along / panelEnds.y, 0.0, 1.0);
        for (int i = 0; i < 3; i++) {
          float tuck = 1.0 - panelRounding.x*e*e;
          float back = e*e / (tuck*tuck), rate = 2.0*e / (tuck*tuck) + 4.0*panelRounding.x*e*e*e / (tuck*tuck*tuck);
          e = clamp(e - (panelEnds.y*e - swept*back - along) / (panelEnds.y - swept*rate), 0.0, 1.0);
        }
        float tuck = 1.0 - panelRounding.x*e*e;
        return vec2(at.x / tuck, at.z + sign(at.z) * swept*e*e / (tuck*tuck));
      }

      // A seam straight along a flank from s.xy to s.zw (each z, y), and on round the corner
      // it ends at, level across the nose or the tail, as far in as 'stop' is out from the
      // middle of the car ('across' is how far out this is).
      float flankSeam(vec2 at, vec4 s, float across, float stop) {
        vec2 run = s.zw - s.xy, to = at - s.xy;
        float len = length(run), along = dot(to, run) / len;
        return shutLine((to.x*run.y - to.y*run.x) / len) * step(0.0, along) * step(along, len + 0.05) * smoothstep(-0.004, 0.004, across - stop);
      }
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rise = smoothstep(doorHeights.x, doorHeights.y, panelPosition.y);
      float rear = doorEdges.x - rearSweep*rise;
      vec2 p = panelPosition.zy;
      float cab = doorGap(p,doorEdges.y,doorEdges.z) * (1.0-smoothstep(doorHeights.y-0.028,doorHeights.y,p.y));
      float back = cargoTop > doorHeights.y ? panelGap(p,rear,doorEdges.y) : doorGap(p,rear,doorEdges.y) * (1.0-smoothstep(cargoTop-0.028,cargoTop,p.y));
      float gap = max(cab,back) * smoothstep(0.82,0.91,abs(panelPosition.x)/doorWidth);
      #ifdef WAGON_FUEL_DOOR
        float circle=abs(length(p-vec2(-1.19,.856))-.104);
        float aa=max(fwidth(circle),.0005);
        float fuel=clamp((.0018+.5*aa-circle)/aa,0.,1.);
        gap=max(gap,fuel*smoothstep(.84,.92,panelPosition.x/doorWidth));
      #endif
      if (fuelFlap.z > 0.0) {
        // A square with round corners, its shut line as fine as a door's.
        vec2 q = abs(p - fuelFlap.xy) - fuelFlap.zw + 0.024;
        float edge = abs(length(max(q,0.0)) + min(max(q.x,q.y),0.0) - 0.024);
        float aa = max(fwidth(edge),0.0005);
        float flap = clamp((0.0016+0.5*aa-edge)/aa,0.0,1.0);
        gap = max(gap, flap*smoothstep(0.84,0.92,panelPosition.x/doorWidth));
      }
      if (slideTrack.w > 0.0) {
        // Round-ended, and level along the flat of the side. It is in its own shadow whatever
        // the colour of the paint, all but its lower lip, which the sky still reaches.
        float middle = 0.5 * (slideTrack.x + slideTrack.y), reach = 0.5 * (slideTrack.x - slideTrack.y) - slideTrack.w;
        vec2 off = vec2(max(abs(p.x - middle) - reach, 0.0), p.y - slideTrack.z);
        float lip = smoothstep(0.3, 1.0, -off.y / slideTrack.w);
        outgoingLight *= 1.0 - mix(0.94, 0.62, lip) * slot(length(off), slideTrack.w) * smoothstep(0.84,0.92,abs(panelPosition.x)/doorWidth);
      }
      if (lidNose.x > 0.0) {
        vec2 lid = unrounded(panelPosition);
        // The bonnet, from above: closed across the nose, open at the foot of the screen.
        vec2 q = vec2(abs(lid.x) - lidNose.x, lid.y - lidNose.y) + 0.06;
        float edge = length(max(q,0.0)) + min(max(q.x,q.y),0.0) - 0.06;
        gap = max(gap, shutLine(edge) * step(lidNose.z, lid.y) * step(lidNose.w, panelPosition.y));
        if (lidTail.x > 0.0) {
          // The boot lid, from behind: closed along its lower edge, open upwards, so its
          // sides run on over the edge of the tail and along the deck to the rear screen.
          q = vec2(abs(lid.x) - lidTail.x, lidTail.y - panelPosition.y) + 0.045;
          edge = length(max(q,0.0)) + min(max(q.x,q.y),0.0) - 0.045;
          gap = max(gap, shutLine(edge) * step(lid.y, lidTail.w) * step(panelPosition.y, lidTail.z));
        }
        // The flanks. (The sill's seam only on what faces out sideways, as the doors are.)
        vec2 flank = vec2(lid.y, panelPosition.y);
        if (seamNose.z != 0.0) gap = max(gap, flankSeam(flank, seamNose, abs(lid.x), seamEnds.x));
        if (seamTail.z != 0.0) gap = max(gap, flankSeam(flank, seamTail, abs(lid.x), seamEnds.y));
        if (seamSill.x != seamSill.y) gap = max(gap, shutLine(flank.y - seamSill.z) * step(seamSill.x, flank.x) * step(flank.x, seamSill.y) * smoothstep(0.82,0.91,abs(lid.x)/panelEnds.z));
        // The roof: its edges are where the greenhouse was that far out before it leaned in.
        if (roofSeam.x > 0.0) {
          float lean = 1.0 - roofLean.y * clamp((panelPosition.y - doorHeights.y) / (roofLean.x - doorHeights.y), 0.0, 1.0);
          gap = max(gap, channel(abs(lid.x) / lean - roofSeam.x) * step(roofSeam.y, panelPosition.z) * step(panelPosition.z, roofSeam.z) * step(roofSeam.w, panelPosition.y));
        }
      }
      if (backDoors.x > 0.0) {
        // A van's back doors, from behind: a pair, open downwards (they shut on the bumper,
        // whose seam is their foot), round at their upper corners, and shut on each other down
        // the middle. The tail is the very end of the body: all of the rounding has drawn it in,
        // and above the sills the sides lean in as well, so that each hung edge leans with the
        // side it is beside. Only on the tail, which is swept back by how far out this is.
        float lean = 1.0 - roofLean.y * clamp((panelPosition.y - doorHeights.y) / (roofLean.x - doorHeights.y), 0.0, 1.0);
        float aside = panelPosition.x / ((1.0 - panelRounding.x) * lean);
        float tail = panelRounding.y * aside*aside / (panelEnds.z*panelEnds.z) - panelEnds.x - panelEnds.y;
        vec2 q = vec2(abs(aside) - backDoors.x, panelPosition.y - backDoors.z) + 0.045;
        float edge = length(max(q,0.0)) + min(max(q.x,q.y),0.0) - 0.045;
        float pair = max(shutLine(edge), shutLine(aside) * step(panelPosition.y, backDoors.z));
        gap = max(gap, pair * step(backDoors.y, panelPosition.y) * step(panelPosition.z, tail + 0.05));
      }
      outgoingLight *= 1.0 - 0.80*gap;
      #include <opaque_fragment>
    `);
    // (Two programs, which the define above tells apart: the curb wagon's levers and the
    // hollows behind them are its own, and every other kind's pulls are doorHandles'.)
    if (k !== KINDS.curbWagon) {
      // The hollows behind the pulls: where along the car each is (the same twice: one), how high their
      // middles are, how deep they are; then half as long and half as high as one is.
      shader.uniforms.handleCups = { value: new THREE.Vector4(pulls.at[0], pulls.at[pulls.at.length - 1], pulls.cup.y, pulls.cup.depth) };
      shader.uniforms.cupSize = { value: new THREE.Vector2(...pulls.cup.half) };
      shader.fragmentShader = 'uniform vec4 handleCups; uniform vec2 cupSize;\n' + shader.fragmentShader
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        // Round-ended, and pressed: it leaves the door without an edge, is steepest half way
        // in and level along its middle. On the flat of the side only; and from further off
        // than its pull can be made out, it is not there either.
        vec2 cupAt = vec2(panelPosition.z - handleCups.x, panelPosition.y - handleCups.z);
        if (abs(panelPosition.z - handleCups.y) < abs(cupAt.x)) cupAt.x = panelPosition.z - handleCups.y;
        float hollow = 1.0 - min(length(vec2(max(abs(cupAt.x) - (cupSize.x - cupSize.y), 0.0), cupAt.y)) / cupSize.y, 1.0);
        float coarse = max(fwidth(panelPosition.z) / cupSize.x, fwidth(panelPosition.y) / cupSize.y);
        hollow *= hollow * (3.0 - 2.0*hollow) * smoothstep(0.86, 0.92, abs(panelPosition.x) / doorWidth) * (1.0 - smoothstep(0.2, 0.5, coarse));
        float recess = -handleCups.w * hollow;${TILT}
        if (dot(tilt, tilt) > 0.0) normal = normalize(normal - tilt);`)
        .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          if (dot(tilt, tilt) > 0.0) clearcoatNormal = normalize(clearcoatNormal - tilt);
        #endif`)
        // And it is in its own shade, the more the deeper.
        .replace('outgoingLight *= 1.0 - 0.80*gap;', 'outgoingLight *= (1.0 - 0.80*gap) * (1.0 - 0.3*hollow);');
      return;
    }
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
        float recess=-.016*bowl*bowl*smoothstep(.86,.92,abs(panelPosition.x)/doorWidth);${TILT}
        normal=normalize(normal-tilt);`)
      .replace('#include <clearcoat_normal_fragment_maps>', `#include <clearcoat_normal_fragment_maps>
        #ifdef USE_CLEARCOAT
          clearcoatNormal=normalize(clearcoatNormal-tilt);
        #endif`);
  };
  return material;
}
