import * as THREE from 'three';
import { weatherNoise } from './WeatherNoise.js';
import { filmFragment, filmVertex, wetProfile } from './WetReflection.js';
import { quality } from '../../render/Quality.js';

// One dynamic copy per original material and effect, including all LODs.
// Keep the palette and the reflection probes read-only.
export function finish(base, key, uniforms, vertex, fragment, varyings = '', attributes = '') {
  const mat = base.clone();
  mat.customProgramCacheKey = () => key;
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = attributes + varyings + 'uniform vec2 breeze; uniform float drift;\n' + shader.vertexShader;
    shader.fragmentShader = varyings + 'uniform float wetness, night, drift;\n' + shader.fragmentShader;
    shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', vertex);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', fragment);
  };
  return mat;
}

// Small light bands on the moving surface make the waterline legible.
// Fade them out before they alias in distant views. No vertex waves:
// the exact height at the edge of each pier still follows the gauge.
export function riverFinish(base, uniforms) {
  const mat = finish(base, 'tidal-water', uniforms, `
    vRiver = position.xz;
    #include <project_vertex>`, `
    float distanceToEye = length(vViewPosition);
    float nearWater = 1. - smoothstep(14., 100., distanceToEye);
    vec2 p = vRiver;
    p.y += .17 * sin(p.x * 1.8 + p.y * .7 - drift * .45) + .08 * sin(p.x * 4. + drift * .7);
    float ripple = sin(p.y * 9. + p.x * 2. + drift + sin(p.x * 3. - drift))
                 + sin(p.y * 14. - p.x * 1.6 - drift * 1.4 + sin(p.y * 3. + p.x));
    #ifdef RIVER_CURRENT
    if (nearWater > 0. && channelDrift.y > .001) {
      float along = 0., side = 0., nearest = 1e9, start = 0.;
      for (int i=1; i<COURSE_SIZE; i++) {
        vec2 delta = course[i]-course[i-1];
        float span = length(delta);
        vec2 axis = delta/span, pos = vRiver-course[i-1];
        float station = clamp(dot(pos,axis),0.,span);
        float d = length(pos-axis*station);
        if (d < nearest) {
          nearest = d;
          along = start+station;
          side = dot(pos,vec2(-axis.y,axis.x));
        }
        start += span;
      }
      float local = sin(5.7*(along-channelDrift.x) + sin(side*2.3) + side*.8);
      float openWater = sin(dot(vRiver-currentShift,vec2(4.2,3.4)));
      ripple += .85*channelDrift.y * (1.-smoothstep(25.,60.,nearest)) *
        mix(local,openWater,smoothstep(12.,38.,nearest));
    }
    #endif
    float sky = 1. - smoothstep(.0, .65, abs(dot(normalize(vViewPosition), normal)));
    outgoingLight *= .54 + .31 * sky + .045 * ripple * nearWater;
    outgoingLight += mix(vec3(.18,.24,.29), vec3(.02,.03,.05), night)
      * (sky * .45 + smoothstep(1.4, 2., ripple) * nearWater * .32);
    #include <opaque_fragment>`, `varying vec2 vRiver;
    #ifdef RIVER_CURRENT
      uniform vec2 currentShift, channelDrift, course[COURSE_SIZE];
    #endif
    `);
  if (uniforms.course) Object.assign(mat.defines,{ RIVER_CURRENT:1, COURSE_SIZE:uniforms.course.value.length });
  return mat;
}

function foliage(base, uniforms) {
  return finish(base, 'street-wind', uniforms, `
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
  if (uniforms.silhouette) {
    return finish(base, 'wet-silhouette', uniforms, filmVertex, filmFragment,
      'varying vec3 vStreet; uniform sampler2D silhouette, filmGrain; uniform vec2 rainDrift; uniform vec3 reflectedSky; uniform float shower; uniform vec4 tremor;\n');
  }
  return finish(base, 'street-wet', uniforms, '#include <project_vertex>', `
    float grazing = pow(max(0., 1.0 - abs(dot(normalize(vViewPosition), normal))), 3.0);
    outgoingLight += wetness * grazing * mix(vec3(.105,.14,.17), vec3(.018,.029,.05), night);
    #include <opaque_fragment>`);
}

function glazing(base, uniforms, sites) {
  // Unlit panorama glass needs a vertical falloff to retain its
  // reflected highlights under the street lighting.
  const panorama = base.isMeshBasicMaterial;
  if (panorama && uniforms.silhouette) {
    // Keep the reflected skyline in the dark glass. Vary the warm wash
    // gradually along a frontage so it never cuts a pane into lit halves.
    return finish(base, sites ? 'pane-night' : 'reflected-night', uniforms, `
      ${sites ? 'vSite = (modelMatrix * vec4(paneSite.x,0.,paneSite.y,1.)).xz;' : ''}
      vPane = (modelMatrix * vec4(transformed, 1.)).xyz;
      #include <project_vertex>`, `
      float along = dot(vPane.xz, vec2(.93, .87));
      float bay = .5 + .5 * cos(along * .93 + 1.9 * sin(along * .29));
      float wash = .32 + .48 * bay + .2 * sin(along * .38);
      float floorLight = smoothstep(.0, 3.65, vPane.y);
      float upper = smoothstep(4.4, 4.9, vPane.y);
      float lamp = mix((.17 + .57 * floorLight) * (.19 + .81 * wash),
                       smoothstep(.52, .92, wash) * .63, upper);
      #ifdef LOCAL_POWER
      lamp *= powerAt(${sites ? 'vSite' : 'vPane.xz'});
      #endif
      vec3 warmth = mix(vec3(.90,.40,.106), vec3(.95,.68,.36), bay);
      vec3 glass = vec3(.009,.021,.046) + outgoingLight * (.41 + .31 * wetness);
      outgoingLight = mix(outgoingLight, glass + lamp * warmth, night);
      #include <opaque_fragment>`, 'varying vec3 vPane;\n' + (sites ?
        'varying vec2 vSite;\n' : ''), sites ? 'attribute vec2 paneSite;\n' : '');
  }
  return finish(base, panorama ? 'panorama-night' : 'street-night', uniforms, `
    vPane = (modelMatrix * vec4(position,1.)).xyz;
    #include <project_vertex>`, `
    // Stagger the lights between neighbouring storeys and bays.
    vec3 cell = floor(vPane / vec3(4.8, 3.55, 4.8));
    float seed = fract(dot(fract(cell * vec3(.193,.367,.293)), vec3(3.47,5.7,8.3)));
    float lit = vPane.y < 4.4 ? ${panorama ? '(.14 + .43 * smoothstep(.05, 3.4, vPane.y))' : '.46'} : smoothstep(.53, .75, seed);
    #ifdef LOCAL_POWER
    lit *= powerAt(vPane.xz);
    #endif
    outgoingLight = mix(outgoingLight, outgoingLight * .32 +
      mix(vec3(.016,.04,.076), vec3(.86,.46,.16), lit), night);
    #include <opaque_fragment>`, 'varying vec3 vPane;\n');
}

// Each pool uses the original instance position. One additive ground
// draw instead of a point light and a shadow camera per lantern.
function pools(street, sites, grade, power, lampPool) {
  const mat = lampPool().clone();
  power?.connect(mat,true);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(7.6, 7.6).rotateX(-Math.PI/2), mat, sites.length);
  mesh.name = 'Lantern pools';
  sites.forEach(({ x, z }, i) => mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, grade + 0.042, z)));
  street.group.add(mesh);
  return night => {
    mesh.visible = night > 0.01;
    mat.opacity = night * 0.32;
  };
}

// A depth-tested halo at the centre of each actual light. One billboard
// batch, no full-screen bloom. Thicker mist widens the near glow but also
// cuts off distant lamps at the scene fog limit.
export function lanternMist(street, centres, power, lampPool) {
  const mat = lampPool().clone();
  const haze = { value: 0 }, reach = { value: 0 };
  mat.fog = false;
  mat.customProgramCacheKey = () => 'lantern-mist';
  mat.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { haze, reach });
    shader.vertexShader = 'uniform float haze, reach; varying float scatter;\n' +
      shader.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = modelViewMatrix * instanceMatrix[3];
        float distanceToLamp = length(mvPosition.xyz);
        scatter = smoothstep(1., 4., distanceToLamp) *
                  (1. - smoothstep(.38 * reach, reach, distanceToLamp));
        mvPosition.xy += position.xy * (1.8 + 2.9 * haze);
        mvPosition.z += .27;
        gl_Position = projectionMatrix * mvPosition;`);
    shader.fragmentShader = 'varying float scatter;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        diffuseColor.a *= scatter * diffuseColor.a;
        #include <opaque_fragment>`);
  };
  power?.connect(mat,true);
  const mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(), mat, centres.length);
  const pose = new THREE.Matrix4();
  centres.forEach(([x,y,z], i) => mesh.setMatrixAt(i, pose.makeTranslation(x,y,z)));
  mesh.name = 'Lantern mist';
  street.group.add(mesh);
  return ({ night, rain, visibility }) => {
    mesh.visible = night > .01;
    haze.value = Math.max(Math.sqrt(rain), 1 - Math.min(1, visibility / 4800));
    reach.value = Math.min(125, street.game.scene.fog.far);
    mat.opacity = Math.sqrt(night) * (.42 + .36 * haze.value);
  };
}

function showers(street, inside, grade, rainLines) {
  const count = { low: 240, medium: 540, high: 1100 }[quality.name];
  const geo = new THREE.BufferGeometry(), mat = rainLines().clone();
  const points = new THREE.BufferAttribute(new Float32Array(6 * count), 3).setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', points);
  const lines = new THREE.LineSegments(geo, mat);
  lines.frustumCulled = false;
  lines.name = 'Passing rain';
  street.group.add(lines);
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
      if (y < grade || !inside(x,z) || !inside(u,v)) continue;
      points.setXYZ(n++, x, y, z);
      points.setXYZ(n++, u, y + 0.13 + rain * 0.18, v);
    }
    points.needsUpdate = true;
    geo.setDrawRange(0, n);
  };
}

export function environmentEffects(street, {
  inside, grade = 0, lamps, lampPool, rainLines, watchChunks = true, reflections, tremor, power, spill, sites = [], poolInside, river, crowns, glazing: isGlass, pavement: isWet,
}) {
  const uniforms = { night: { value: 0 }, wetness: { value: 0 }, drift: { value: 0 }, breeze: { value: new THREE.Vector2() } };
  // The projection is built only on a wet day. Update the same small
  // strip for every pavement material, including those in late chunks.
  let profile;
  if (reflections) {
    uniforms.rainDrift = { value: new THREE.Vector2() };
    uniforms.filmGrain = { value: weatherNoise() };
    uniforms.silhouette = { value: null };
    uniforms.reflectedSky = { value: new THREE.Color() };
    uniforms.shower = { value: 0 };
    // Hosts may still provide just a scalar shake amplitude.
    uniforms.tremor = tremor?.value?.isVector4 ? tremor : { value: new THREE.Vector4(1,0,0,0) };
  }
  const gust = new THREE.Vector2();
  const opal = lamps?.clone();
  if (opal) power?.connect(opal, true);
  const variants = new Map(), paving = new Map(), panes = new Map();
  const pose = new THREE.Matrix4();
  function apply(mesh) {
    const base = mesh.material;
    if (!base) return;
    if (base === lamps && mesh.isInstancedMesh) {
      mesh.material = opal;
      for (let i = 0; i < mesh.count; i++) {
        mesh.getMatrixAt(i, pose);
        const site = new THREE.Vector3().setFromMatrixPosition(pose).applyMatrix4(mesh.matrixWorld);
        if (poolInside(site)) sites.push(site);
      }
      return;
    }
    const make = crowns.has(base) ? foliage : isGlass(mesh) ? glazing : isWet(mesh) ? pavement : null;
    if (!make) return;
    const windows = make === glazing && spill && mesh.userData.windowSites;
    if (windows) {
      spill.attach(mesh,windows);
      delete mesh.userData.windowSites;
    }
    const cache = windows ? panes : variants;
    if (!cache.has(base)) {
      const material = make(base, uniforms, !!windows);
      if (make === pavement || make === glazing) power?.connect(material);
      cache.set(base,material);
    }
    mesh.material = cache.get(base);
    if (make === pavement) paving.set(base, mesh.material);
  }
  street.group.traverse(apply);
  // Each lazy chunk arrives as a complete subtree, including its LODs.
  if (watchChunks) street.group.addEventListener('childadded', ({ child }) => {
    if (child.userData.cityChunkRole) child.traverse(apply);
  });
  const light = pools(street, sites, grade, power, lampPool), rain = showers(street, inside, grade, rainLines);
  const level = river?.(street, uniforms);
  return (dt, state) => {
    const { night, wind, wetness } = state;
    uniforms.night.value = night;
    uniforms.wetness.value = wetness;
    uniforms.drift.value += dt;
    if (reflections && tremor && tremor !== uniforms.tremor) {
      uniforms.tremor.value.set(1,0,uniforms.drift.value,tremor.value);
    }
    gust.copy(wind);
    if (state.gust > 0 && wind.lengthSq() > 0) {
      // Irregular short pulses towards the reported gust speed.
      const t = uniforms.drift.value;
      const pulse = Math.max(0, .65 * Math.sin(t * .77) + .35 * Math.sin(t * 1.92)) ** 2;
      gust.multiplyScalar(1 + pulse * state.gust / wind.length());
    }
    if (reflections && wetness > .01) {
      profile ??= wetProfile(reflections, quality.name === 'low' ? 512 : 1024);
      profile.update(street.game.camera.position);
      uniforms.silhouette.value = profile.texture;
      uniforms.reflectedSky.value.copy(street.game.scene.fog.color).multiplyScalar(.75);
      uniforms.shower.value = state.rain;
      uniforms.rainDrift.value.addScaledVector(gust, .00032 * Math.min(.25, dt));
    }
    uniforms.breeze.value.copy(gust).multiplyScalar(0.009).clampLength(0, 0.43);
    for (const [base, mat] of paving) {
      mat.color.copy(base.color).multiplyScalar(1 - wetness * 0.52);
      mat.roughness = base.roughness * (1 - 0.79 * wetness);
    }
    if (opal) opal.emissiveIntensity = 0.17 + 2.1 * night;
    light(night);
    spill?.update(night,wetness);
    rain(dt, state.rain, gust);
    level?.(state.offset);
  };
}
