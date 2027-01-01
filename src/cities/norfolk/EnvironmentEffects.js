import * as THREE from 'three';
import { quality } from '../../render/Quality.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { CORE, WALK, edgeFrame } from './frame.js';
import { shore, pier } from './WaterfrontFloor.js';
import { asphalt, avenueLeaf, avenueLeafTips, avenuePaving, concreteDeep, granbyPavers,
  lampGlass, lampPool, leaf, promenadeBrick, rainLines, sidewalk } from './materials.js';

// One dynamic copy per original material and effect, including all LODs.
// Keep the palette and the reflection probes read-only.
function finish(base, key, uniforms, vertex, fragment, varyings = '') {
  const mat = base.clone();
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = varyings + 'uniform vec2 breeze; uniform float drift;\n' + shader.vertexShader;
    shader.fragmentShader = varyings + 'uniform float wetness, night, drift;\n' + shader.fragmentShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', vertex);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', fragment);
  };
  return mat;
}

function foliage(base, uniforms) {
  return finish(base, 'norfolk-wind', uniforms, `
    #include <project_vertex>
    #ifdef USE_INSTANCING
      float phase = dot(instanceMatrix[3].xz, vec2(.126, .095));
      float gust = .65 + .31 * sin(phase + drift * 1.8) + .13 * sin(phase * 2. + drift * 3.7);
      float weight = smoothstep(.1, 4., (instanceMatrix * vec4(transformed, 1.)).y);
      mvPosition.xyz += mat3(viewMatrix) * vec3(breeze.x, 0., breeze.y) * gust * weight;
      gl_Position = projectionMatrix * mvPosition;
    #endif`, '#include <opaque_fragment>');
}

// A little sky reflection at grazing angles keeps wet blacktop legible
// even under a completely overcast sky with no direct highlight.
function pavement(base, uniforms) {
  return finish(base, 'norfolk-wet', uniforms, '#include <project_vertex>', `
    float grazing = pow(max(0., 1.0 - abs(dot(normalize(vViewPosition), normal))), 3.0);
    outgoingLight += wetness * grazing * mix(vec3(.105,.14,.17), vec3(.018,.029,.05), night);
    #include <opaque_fragment>`);
}

function glazing(base, uniforms) {
  return finish(base, 'norfolk-night', uniforms, `
    vPane = position;
    #include <project_vertex>`, `
    // Stagger the lights between neighbouring storeys and bays.
    vec3 cell = floor(vPane / vec3(4.8, 3.55, 4.8));
    float seed = fract(dot(fract(cell * vec3(.193,.367,.293)), vec3(3.47,5.7,8.3)));
    float lit = vPane.y < 4.4 ? .46 : smoothstep(.53, .75, seed);
    outgoingLight = mix(outgoingLight, outgoingLight * .32 +
      mix(vec3(.016,.04,.076), vec3(.86,.46,.16), lit), night);
    #include <opaque_fragment>`, 'varying vec3 vPane;\n');
}

// Small light bands on the moving surface make the waterline legible.
// Fade them out before they alias in distant views. No vertex waves:
// the exact height at the edge of each pier still follows the gauge.
function riverFinish(base, uniforms) {
  return finish(base, 'norfolk-river', uniforms, `
    vRiver = position.xz;
    #include <project_vertex>`, `
    float distanceToEye = length(vViewPosition);
    float nearWater = 1. - smoothstep(14., 100., distanceToEye);
    vec2 p = vRiver;
    p.y += .17 * sin(p.x * 1.8 + p.y * .7 - drift * .45) + .08 * sin(p.x * 4. + drift * .7);
    float ripple = sin(p.y * 9. + p.x * 2. + drift + sin(p.x * 3. - drift))
                 + sin(p.y * 14. - p.x * 1.6 - drift * 1.4 + sin(p.y * 3. + p.x));
    float sky = 1. - smoothstep(.0, .65, abs(dot(normalize(vViewPosition), normal)));
    outgoingLight *= .54 + .31 * sky + .045 * ripple * nearWater;
    outgoingLight += mix(vec3(.18,.24,.29), vec3(.02,.03,.05), night)
      * (sky * .45 + smoothstep(1.4, 2., ripple) * nearWater * .32);
    #include <opaque_fragment>`, 'varying vec2 vRiver;\n');
}

// Cover the exposed edge below grade when the tide recedes. Do not
// move the painted inlet, the decks, the boarding floor or the pool.
function river(street, uniforms) {
  const mesh = street.chunks.get('map-water').group;
  mesh.material = riverFinish(mesh.material, uniforms);
  const pos = mesh.geometry.attributes.position;
  const tidal = [];
  for (let i = 0; i < pos.count; i++) {
    if (pos.getZ(i) > CORE.maxZ || pos.getX(i) < CORE.minX) tidal.push(i);
  }
  const walls = [];
  const side = ([x,z], [u,v]) => walls.push(x,0,z, x,-0.23,z, u,0,v, u,0,v, x,-0.23,z, u,-0.23,v);
  for (const run of [shore.slice(5,24), shore.slice(37,73)]) {
    for (let i = 1; i < run.length; i++) side(run[i - 1], run[i]);
  }
  for (let i = 1; i < pier.pts.length; i++) {
    const { point, length } = edgeFrame(pier.pts[i - 1], pier.pts[i]);
    for (const d of [-pier.width / 2, pier.width / 2]) side(point(0, d), point(length, d));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(walls, 3));
  geometry.computeVertexNormals();
  const mat = concreteDeep().clone();
  mat.side = THREE.DoubleSide;
  mat.color.multiplyScalar(0.34);
  const skirt = new THREE.Mesh(geometry, mat);
  skirt.name = 'Quay below the coping';
  skirt.position.y = STREET;
  street.group.add(skirt);
  let previous = 0;
  return offset => {
    if (Math.abs(offset - previous) < 0.00005) return;
    for (const i of tidal) pos.setY(i, offset);
    pos.needsUpdate = true;
    previous = offset;
  };
}

// Each pool uses the original instance position. One additive ground
// draw instead of a point light and a shadow camera per lantern.
function pools(street, sites) {
  const mat = lampPool().clone();
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(7.6, 7.6).rotateX(-Math.PI/2), mat, sites.length);
  mesh.name = 'Lantern pools';
  sites.forEach(({ x, z }, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, STREET + 0.042, z)));
  street.group.add(mesh);
  return night => {
    mesh.visible = night > 0.01;
    mat.opacity = night * 0.32;
  };
}

function showers(street) {
  const count = { low: 240, medium: 540, high: 1100 }[quality.name];
  const geo = new THREE.BufferGeometry(), mat = rainLines().clone();
  const points = new THREE.BufferAttribute(new Float32Array(6 * count), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', points);
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.name = 'Passing rain';
  street.group.add(lines);
  // Index the narrow waterfront floor by row once, outside the frame loop.
  const rows = new Map();
  for (const rect of street.rects.slice(1)) {
    for (let z = Math.floor(rect.minZ); z < rect.maxZ; z++) {
      if (!rows.has(z)) rows.set(z, []);
      rows.get(z).push(rect);
    }
  }
  const inside = (x, z) => (x >= CORE.minX && x <= CORE.maxX && z >= CORE.minZ && z <= CORE.maxZ) ||
    rows.get(Math.floor(z))?.some(b => x >= b.minX && x <= b.maxX && z >= b.minZ && z <= b.maxZ);
  const wrap = a => a - 24 * Math.floor(a / 24);
  let fall = 0, dx = 0, dz = 0;
  return (dt, rain, wind) => {
    lines.visible = rain > 0.012;
    if (!lines.visible) return;
    mat.opacity = 0.21 + rain * 0.29;
    const cam = street.game.camera.position;
    fall = wrap(fall + dt * (9 + rain * 7));
    dx = wrap(dx + dt * wind.x * 0.16);
    dz = wrap(dz + dt * wind.y * 0.16);
    let n = 0;
    for (let i = 0; i < count * Math.sqrt(rain); i++) {
      const x = wrap(i * 13.593 + dx - cam.x) + cam.x - 12;
      const z = wrap(i * 8.1247 + dz - cam.z) + cam.z - 12;
      const y = wrap(i * 17.901 - fall - cam.y) + cam.y - 6;
      const u = x - wind.x * 0.003, v = z - wind.y * 0.003;
      if (y < STREET || !inside(x,z) || !inside(u,v)) continue;
      points.setXYZ(n++, x, y, z);
      points.setXYZ(n++, u, y + 0.13 + rain * 0.18, v);
    }
    points.needsUpdate = true;
    geo.setDrawRange(0, n);
  };
}

export function environmentEffects(street) {
  const uniforms = { night: { value: 0 }, wetness: { value: 0 }, drift: { value: 0 }, breeze: { value: new THREE.Vector2() } };
  const wet = new Set([asphalt(), sidewalk(), avenuePaving(), promenadeBrick(), granbyPavers()]);
  const crowns = new Set([leaf(), avenueLeaf(), avenueLeafTips()]);
  const lamps = lampGlass(), opal = lamps.clone(), sites = [];
  const variants = new Map(), paving = new Map();
  const pose = new THREE.Matrix4();
  street.group.traverse(mesh => {
    const base = mesh.material;
    if (!base) return;
    if (base === lamps && mesh.isInstancedMesh) {
      mesh.material = opal;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, pose);
        const site = new THREE.Vector3().setFromMatrixPosition(pose).applyMatrix4(mesh.matrixWorld);
        if (site.x >= WALK.minX + 3.8 && site.x <= WALK.maxX - 3.8 &&
            site.z >= WALK.minZ + 3.8 && site.z <= WALK.maxZ - 3.8) sites.push(site);
      }
      return;
    }
    const make = crowns.has(base) ? foliage : mesh === street._towerGlass || mesh === street._shopGlass ? glazing :
      ['streets', 'crossings', 'Lane lines'].includes(mesh.name) || wet.has(base) ? pavement : null;
    if (!make) return;
    if (!variants.has(base)) variants.set(base, make(base, uniforms));
    mesh.material = variants.get(base);
    if (make === pavement) paving.set(base, mesh.material);
  });
  const light = pools(street, sites), rain = showers(street), level = river(street, uniforms);
  return (dt, state) => {
    const { night, wind, wetness } = state;
    uniforms.night.value = night;
    uniforms.wetness.value = wetness;
    uniforms.drift.value += dt;
    uniforms.breeze.value.copy(wind).multiplyScalar(0.009).clampLength(0, 0.43);
    for (const [base, mat] of paving) {
      mat.color.copy(base.color).multiplyScalar(1 - wetness * 0.52);
      mat.roughness = base.roughness * (1 - 0.79 * wetness);
    }
    opal.emissiveIntensity = 0.17 + 2.1 * night;
    light(night);
    rain(dt, state.rain, wind);
    level(state.offset);
  };
}
