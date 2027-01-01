import { Color, Mesh } from 'three';
import { basic } from '../../world/Materials.js';
import { approach, clamp, fresh } from './EnvironmentData.js';
import { skyBand } from './SkyBand.js';
import { canvasMap } from './StreetTextures.js';
import { weatherNoise } from './WeatherNoise.js';

// Modify the private animated copy only. Use the original panorama as
// the relief under the snow, retaining its ravines, transparency and tint.
export function summitLayer(mesh, band, peak) {
  const slope = a => Math.tan(a * Math.PI / 180);
  const low = slope(band.bottom), span = slope(band.top) - low;
  const u = {
    cap: { value: 0 }, snow: { value: 0 }, line: { value: .86 },
    mist: { value: new Color() }, grain: { value: weatherNoise() },
  };
  mesh.material.customProgramCacheKey = () => 'summit-' + [low, span, peak].join('-');
  mesh.material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = 'uniform float cap, snow, line; uniform vec3 mist; uniform sampler2D grain;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        if (snow + cap > .001) {
          float height = (vMapUv.y * ${span} + (${low})) / ${slope(peak)};
          vec2 p = vMapUv * vec2(5.7, .87);
          float folds = texture2D(grain, p).r - .5;
          float drift = texture2D(grain, p * vec2(.34, .7)).r - .5;
          float dust = smoothstep(line - .07, line + .07, height + folds*.43 + drift*.22);
          vec3 relief = mix(vec3(.29,.40,.54), vec3(.98,.99,1.), smoothstep(.045,.29,sampledDiffuseColor.g + folds*.19));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuse * relief, snow * dust);
          float bank = smoothstep(.9 - .62*cap, 1.26 - .58*cap, height + drift*.39 + folds*.12);
          diffuseColor.rgb = mix(diffuseColor.rgb, mist, bank * cap);
          diffuseColor.a *= 1. - .96 * bank * cap;
        }`);
  };
  return (data, now, dt, fog) => {
    const valid = data?.forecast && !data.stale && fresh(data.fetchedAt, now, 180) &&
      [data.fog, data.snow, data.line].every(Number.isFinite);
    u.cap.value = approach(u.cap.value, valid ? clamp(data.fog) : 0, dt, 8);
    u.snow.value = approach(u.snow.value, valid ? clamp(data.snow) : 0, dt, 18);
    u.line.value = approach(u.line.value, valid ? clamp(data.line, .59, .94) : .86, dt, 18);
    u.mist.value.copy(fog);
  };
}

// No track, ground or collision. One shallow angular strip passes behind
// the existing roofline once, then drops out of rendering altogether.
export function passingTrain(sky, toward, { bearing, roof }, camera) {
  const map = canvasMap(1040, 80, g => {
    g.translate(8, 0);
    for (let i = 0; i < 6; i++) {
      const x = 3 + i * 170;
      g.fillStyle = '#435766';
      g.fillRect(x + 7, 60, 151, 9);
      g.fillStyle = '#7c929e';
      g.fillRect(x + 26, 10, 94, 6);
      g.fillStyle = '#e0e8e9';
      g.beginPath();
      g.roundRect(x, 15, 167, 47, [i ? 6 : 22, i === 5 ? 22 : 6, 4, 4]);
      g.fill();
      g.fillStyle = '#334959';
      g.fillRect(x + 5, 25, 157, 21);
      for (let j = 0; j < 8; j++) {
        g.fillStyle = '#92b2b9';
        g.fillRect(x + 10 + j * 19, 28, 14, 13);
        if (j === 1 || j === 5) {
          g.fillStyle = '#69828c';
          g.fillRect(x + 8 + j * 19, 22, 3, 39);
        }
      }
      g.fillStyle = '#758891';
      g.fillRect(x, 54, 167, 5);
      g.fillStyle = '#fff5cb';
      if (!i || i === 5) g.fillRect(x + (i ? 159 : 1), 48, 7, 6);
    }
  });
  const mat = basic({ map, fog: false, transparent: true, depthWrite: false }).clone();
  const train = new Mesh(skyBand(toward, bearing, {
    left: -12, right: 12, bottom: 0, top: 1, radius: 1500,
  }), mat);
  train.name = 'Distant train';
  train.renderOrder = -97;
  train.frustumCulled = false;
  const strip = train.geometry;
  const vertices = strip.getAttribute('position');
  // Intersect each bearing in the strip with the existing roof edge.
  // Only expose cars where that edge masks their undercarriage. There
  // is no rail geometry and no elevated train floating across open sky.
  const { a, b, top } = roof;
  const ex = b[0] - a[0], ez = b[1] - a[1];
  function align() {
    const { x, y, z } = camera.position;
    const u = a[0] - x, v = a[1] - z;
    let first = -1, last = -1;
    for (let i = 0; i <= 24; i++) {
      const dx = vertices.getX(2*i) / 1500, dz = vertices.getZ(2*i) / 1500;
      const cross = dx * ez - dz * ex;
      const distance = (u * ez - v * ex) / cross;
      const along = (u * dz - v * dx) / cross;
      if (!(along >= 0 && along <= 1 && distance > 55 && distance < 330)) continue;
      if (first < 0) first = i;
      last = i;
      const base = 1500 * (top - y) / distance;
      vertices.setY(2*i, base - 6.2);
      vertices.setY(2*i + 1, base + 15.8);
    }
    if (first < 0 || last <= first) return false;
    vertices.needsUpdate = true;
    strip.setDrawRange(first * 6, (last - first) * 6);
    return true;
  }
  map.repeat.x = 2.4;
  train.visible = false;
  sky.add(train);
  let began = -Infinity, sign = 1;
  return {
    show(event, now) {
      began = now;
      sign = event.direction === 'north' ? 1 : -1;
    },
    update(now, night, visibility) {
      const t = (now - began) / 11500;
      train.visible = t >= 0 && t < 1 && align();
      if (!train.visible) return;
      map.offset.x = -.7 + sign * (t - .5) * 3.5;
      mat.color.setScalar(1 - night * .68);
      mat.opacity = .88 * clamp(Math.min(t, 1 - t) * 5) * clamp(visibility / 3500);
    },
  };
}
