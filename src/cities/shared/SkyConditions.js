import { Color, Float32BufferAttribute, Mesh } from 'three';
import { basic } from '../../world/Materials.js';
import { approach, clamp, fresh } from './EnvironmentData.js';
import { skyBand } from './SkyBand.js';
import { canvasMap } from './StreetTextures.js';
import { weatherNoise } from './WeatherNoise.js';

// Modify the private animated copy only. Use the original panorama as
// the relief under the snow, retaining its ravines, transparency and tint.
export function summitLayer(mesh, band, peak, profile = []) {
  const slope = a => Math.tan(a * Math.PI / 180);
  const low = slope(band.bottom), span = slope(band.top) - low;
  // A normalized crest height on each existing sky strip vertex lets
  // wisps spill over the outline without another draw or panorama.
  const uv = mesh.geometry.getAttribute('uv');
  const crest = new Float32Array(uv.count);
  for (let i=0;i<uv.count;i++) {
    const angle = band.left + uv.getX(i)*(band.right-band.left);
    const j = profile.findIndex(([a]) => a>=angle);
    if (j<=0) continue;
    const [a,h] = profile[j-1], [b,k] = profile[j];
    crest[i] = slope(h+(k-h)*(angle-a)/(b-a))/slope(peak);
  }
  mesh.geometry.setAttribute('crest',new Float32BufferAttribute(crest,1));
  const u = {
    cap: { value: 0 }, snow: { value: 0 }, line: { value: .86 },
    cloudFloor: { value: 1 }, travel: { value: 0 },
    mist: { value: new Color() }, grain: { value: weatherNoise() },
  };
  mesh.material.customProgramCacheKey = () => 'summit-' + [low, span, peak].join('-');
  mesh.material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    if (!shader.vertexShader) return;
    shader.vertexShader = 'attribute float crest; varying float skyline;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n skyline = crest;');
    shader.fragmentShader = `
      uniform float cap, snow, line, cloudFloor, travel;
      uniform vec3 mist;
      uniform sampler2D grain;
      varying float skyline;
    ` + shader.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      if (snow + cap > .001) {
        float height = (vMapUv.y * ${span} + (${low})) / ${slope(peak)};
        vec2 p = vMapUv * vec2(5.7, .87);
        float folds = texture2D(grain,p).r - .5;
        // Fixed snow on the sunlit faces, flecks left in shaded gullies.
        float rock = smoothstep(.045,.29,sampledDiffuseColor.g + folds*.19);
        float drifts = texture2D(grain,p*vec2(1.65,.44)).r - .5;
        float dust = smoothstep(line-.09,line+.06,height+folds*.32+drifts*.2+.06*rock);
        vec3 relief = mix(vec3(.31,.43,.61),vec3(.98,.99,1.),rock);
        diffuseColor.rgb = mix(diffuseColor.rgb,diffuse*relief,snow*dust);

        // Two wind-driven layers straddle the ridgeline. Keep transparency
        // at the edges of the band and let the lower foothills show through.
        vec2 advect = vec2(travel,0.);
        float bank = texture2D(grain,p*vec2(.41,1.13)+advect).r-.5;
        float wisp = texture2D(grain,p*vec2(.97,2.4)+advect*2.37).r-.5;
        float h = height + bank*.38 + wisp*.15;
        float cover = cap*smoothstep(cloudFloor-.18,cloudFloor+.13,h);
        float spill = 1.-smoothstep(.015,.19,height-skyline-bank*.18);
        float edge = smoothstep(.0,.12,1.-vMapUv.y);
        float veil = cover*spill*edge*smoothstep(.12,.38,skyline);
        vec3 vapour = mist*(.97 + .25*bank + .09*wisp);
        diffuseColor.rgb = mix(diffuseColor.rgb,vapour,cover);
        float plume = opacity*veil*(1.-sampledDiffuseColor.a);
        diffuseColor.rgb = mix(diffuseColor.rgb,vapour,1.-sampledDiffuseColor.a);
        diffuseColor.a = diffuseColor.a*(1.-.35*cover)+plume*.73;
      }`);
  };
  return (data, now, dt, fog) => {
    const valid = data?.forecast && !data.stale && fresh(data.fetchedAt, now, 180) &&
      [data.fog, data.snow, data.line].every(Number.isFinite);
    const floor = Number.isFinite(data?.floor) ? data.floor : 1-.59*(data?.fog ?? 0);
    u.cap.value = approach(u.cap.value, valid ? clamp(data.fog) : 0, dt, 8);
    u.cloudFloor.value = approach(u.cloudFloor.value, valid ? clamp(floor,.4,1) : 1, dt, 8);
    u.snow.value = approach(u.snow.value, valid ? clamp(data.snow) : 0, dt, 18);
    u.line.value = approach(u.line.value, valid ? clamp(data.line, .59, .94) : .86, dt, 18);
    if (valid && Number.isFinite(data.wind) && Number.isFinite(data.direction) && Number.isFinite(mesh.userData.azimuth)) {
      const cross = Math.sin((data.direction-mesh.userData.azimuth)*Math.PI/180);
      u.travel.value += cross*clamp(data.wind,0,120)*Math.min(.25,dt)/36000;
    }
    u.mist.value.copy(fog);
  };
}

// Draw at most once per change of consist or light. Use the same atlas
// for both directions. The leading cab and the last marker swap ends.
function paintTrain(canvas, cars, sign, night) {
  const g = canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  g.save();
  g.scale(canvas.width/(cars*164+16),1);
  g.translate(8,0);
  for (let i=0;i<cars;i++) {
    const x=i*164, left=i===0, right=i===cars-1;
    const shell = g.createLinearGradient(0,14,0,61);
    shell.addColorStop(0,'#ffffff');
    shell.addColorStop(.5,'#e0e8e9');
    shell.addColorStop(1,'#8b9fa6');
    g.fillStyle='#334959';
    g.fillRect(x+7,57,146,11);
    if (!right) g.fillRect(x+159,24,6,31);
    g.fillStyle='#7c929e';
    g.fillRect(x+25,11,111,6);
    g.fillRect(x+52,7,56,5);
    g.fillStyle=shell;
    g.beginPath();
    g.roundRect(x,15,160,47,[left?21:5,right?21:5,4,4]);
    g.fill();
    g.fillStyle='#283a47';
    g.fillRect(x+5,24,150,22);
    for (let j=0;j<8;j++) {
      const door=j===1 || j===6;
      const a=x+9+j*18;
      if (door) {
        g.fillStyle='#69828c';
        g.fillRect(a-1,20,18,40);
      }
      const cab=(left && j===0)||(right && j===7);
      g.fillStyle=cab ? '#183041' : night ? (j%3?'#ffefbb':'#efcd94') : '#96bac9';
      g.fillRect(a,27,15,15);
      if (door) {
        g.fillStyle='#435766';
        g.fillRect(a+7,22,1,37);
      }
    }
    if (left || right) {
      for (const side of [-1,1]) {
        if (side<0 ? !left : !right) continue;
        g.fillStyle=side===sign ? '#c05a43' : '#fff5cb';
        g.fillRect(x+(side<0?1:152),48,7,6);
      }
    }
  }
  g.restore();
}

// A shallow angular strip passes behind the existing roofline once.
export function passingTrain(sky, toward, { bearing, roof }, camera) {
  const map = canvasMap(2048,80,()=>{});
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
      vertices.setY(2*i + 1, base + 17.8);
    }
    if (first < 0 || last <= first) return false;
    vertices.needsUpdate = true;
    strip.setDrawRange(first * 6, (last - first) * 6);
    return true;
  }
  train.visible = false;
  sky.add(train);
  let began = -Infinity, sign = 1, cars, painted;
  return {
    show(event, now) {
      began = now;
      sign = event.direction === 'north' ? 1 : -1;
      cars = Number.isInteger(event.length) && event.length > 0 ? Math.min(16,event.length) : 6;
      // A longer consist takes up more of the strip, not smaller windows.
      map.repeat.x = 14.4/cars;
    },
    update(now, night, visibility) {
      const t = (now - began) / 11500;
      train.visible = t >= 0 && t < 1 && align();
      if (!train.visible) return;
      const key = sign*cars + (night>.45 ? 40 : 0);
      if (painted !== key) {
        paintTrain(map.image,cars,sign,night>.45);
        map.needsUpdate = true;
        painted = key;
      }
      const width = map.repeat.x;
      map.offset.x = .5*(1-width) + sign*(t-.5)*(width+1);
      mat.color.setScalar(1 - night * .62);
      mat.opacity = .88 * clamp(Math.min(t, 1 - t) * 5) * clamp(visibility / 3500);
    },
  };
}
