import * as THREE from 'three';
import { KINDS, axles, wagonDoors } from './Kinds.js';

/** What the vehicles are finished in: the materials every car shares, and a street's own paints and glass. */

export let mats = null;

export function ensureMaterials() {
  if (mats) return;
  mats = {
    glass: new THREE.MeshStandardMaterial({ color: '#405464', emissive: '#17252f', roughness: .18, metalness: .32 }),
    cabinGlass: new THREE.MeshPhongMaterial({ color: '#52616a', transparent: true, opacity: 0.40, depthWrite: false }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 }),
    rackMetal: new THREE.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.44,
      emissive:'#191b1c',envMapIntensity:1.10}),
    lights: new THREE.MeshBasicMaterial({ vertexColors: true }),
    wheel: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.45 }),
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

const streetFinishes = new WeakMap();

export function finishesFor(reflections) {
  if (!streetFinishes.has(reflections)) streetFinishes.set(reflections, new VehicleFinishes(reflections, 'traffic'));
  return streetFinishes.get(reflections);
}

// Shade the shut lines directly on the curved paint. The pixel footprint
// softens a 3.5 mm gap into a partial pixel when viewed from across the sidewalk.
export function vehiclePaint(color, envMap, k) {
  if (k.bus) return new THREE.MeshStandardMaterial({
    color, metalness: envMap ? .4 : .14, roughness: 0.24, envMap: envMap ?? null, envMapIntensity: 0.85,
  });
  const material = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.26, metalness: envMap ? .50 : .18, clearcoat: 1, clearcoatRoughness: 0.082,
    envMap: envMap ?? null, envMapIntensity: 1.55,
  });
  if(k.lights==='pillar')material.defines={...material.defines,WAGON_FUEL_DOOR:1};
  const front = k.L / 2 - k.cowl - 0.08;
  const pillar = k===KINDS.curbWagon ? wagonDoors.pillar : k.workRack ? k.L/2-k.deckZ+.04 : k.van ? k.L / 2 - k.deckZ : (k.L - k.roofF - k.roofR) / 2 + 0.1;
  // (A two-door has no shut line behind its one door.)
  const rear = k.pickup ? k.L/2-k.deckZ+.04 : k.van ? pillar - 1.3 : k.doors === 2 ? pillar : axles(k)[1] + k.r + 0.12;
  material.onBeforeCompile = shader => {
    shader.uniforms.doorEdges = { value: new THREE.Vector3(rear, pillar, front) };
    shader.uniforms.doorWidth = { value: k.W / 2 };
    shader.uniforms.rearSweep = { value: k.van || k.workRack || k.doors === 2 ? 0 : k===KINDS.curbWagon ? .115 : .28 };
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
      #ifdef WAGON_FUEL_DOOR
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
