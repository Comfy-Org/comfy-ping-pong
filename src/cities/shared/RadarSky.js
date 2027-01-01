import { DataTexture, LinearFilter, RepeatWrapping, Vector2 } from 'three';
import { clamp } from './EnvironmentData.js';
import { bearings, beamEcho, projectEcho, size } from './Radar.js';

const crownScale = 1.32;

// One polar texture for cloud shadows, the sky and distant silhouettes.
// Four channels hold two successive scans, including their rain curtains.
export function radarSky(toward) {
  const pixels = new Uint8Array(bearings*size*4);
  const texture = new DataTexture(pixels,bearings,size);
  texture.minFilter = texture.magFilter = LinearFilter;
  texture.wrapS = RepeatWrapping;
  texture.needsUpdate = true;
  function axis(angle) {
    const [x,,z] = toward(angle);
    return new Vector2(x,z);
  }
  const east = axis(90), north = axis(0);
  const uniforms = {
    uEcho:{value:texture}, uEchoBlend:{value:1}, uCeiling:{value:1.8},
    uEast:{value:east}, uNorth:{value:north},
  };
  let scan, origin, duration=0, elapsed=0;
  function sample(data, offset) {
    if (!offset && !origin) return;
    const moved = offset && origin && Math.hypot(offset[0]-origin[0],offset[1]-origin[1]);
    const key = offset && [data.sourceAt,data.fetchedAt,data.count].join('/');
    const changed = !offset || !origin || scan !== key;
    if (!changed && moved < .04) return;
    projectEcho(pixels,offset && data.grid,offset,uniforms.uEchoBlend.value);
    texture.needsUpdate = true;
    scan = key;
    origin = offset;
    duration = changed ? 8 : 2;
    elapsed = 0;
    uniforms.uEchoBlend.value = 0;
  }
  function advance(weather, dt) {
    if (elapsed < duration) {
      elapsed += dt;
      uniforms.uEchoBlend.value = Math.min(1,elapsed/duration);
    }
    uniforms.uCeiling.value = clamp((weather.cloudBase ?? 1800)/1000,.35,6);
  }
  function shadow(ray, weather, dt) {
    advance(weather, dt);
    const ceiling = uniforms.uCeiling.value;
    if (ray.y <= .008 || (!origin && uniforms.uEchoBlend.value === 1)) return 0;
    const angle = Math.atan2(ray.x*east.x+ray.z*east.y,ray.x*north.x+ray.z*north.y);
    const distance = ceiling*Math.hypot(ray.x,ray.z)/ray.y;
    const strength = scale => beamEcho(pixels,angle,distance*scale,uniforms.uEchoBlend.value);
    return Math.max(strength(1),.8*strength(crownScale));
  }
  return { uniforms, sample, advance, shadow, texture };
}

export const radarProjection = `
  uniform sampler2D uEcho;
  uniform vec2 uEast, uNorth;
  uniform float uEchoBlend, uCeiling;
  vec2 radarUV(vec3 d, float limit) {
    float east = dot(d.xz,uEast), north = dot(d.xz,uNorth);
    float bearing = length(d.xz) < .00001 ? 0. : atan(east,north)/6.2831853;
    float km = min(limit,uCeiling*length(d.xz)/max(.001,d.y));
    return vec2(bearing+.5/${bearings}.,(.5+km*2.)/${size}.);
  }
  vec2 radarColumn(vec2 uv) {
    vec4 echoes = texture2D(uEcho,uv);
    return mix(echoes.rg,echoes.ba,uEchoBlend);
  }
  float radarCrown(vec2 uv) {
    float centre = .5/${size}.;
    return radarColumn(vec2(uv.x,(uv.y-centre)*${crownScale}+centre)).r;
  }`;

// Preserve the summit's existing snow and cap fog. Only rain on the
// observer's side of the ridge can come between the viewer and the peaks.
export function veilBackdrop(material, uniforms, distanceKm) {
  const compile = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key+'-valley';
  material.onBeforeCompile = (shader,renderer) => {
    compile.call(material,shader,renderer);
    Object.assign(shader.uniforms,uniforms,{ ridgeRange:{value:distanceKm} });
    // The summit also exposes its uniforms to fragment-only probes.
    if (!shader.vertexShader) return;
    shader.vertexShader = 'varying vec3 sightline;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      sightline = position;`);
    shader.fragmentShader = radarProjection + `
      uniform float uSmoke, uAir, ridgeRange;
      varying vec3 sightline;
    ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
      vec3 ray = normalize(sightline);
      float rainVeil = radarColumn(radarUV(ray,ridgeRange)).g;
      float valley = 1. - smoothstep(.005,.115,ray.y);
      diffuseColor.a *= (1.-.86*rainVeil)*(1.-valley*(.28*uAir+.48*uSmoke));
      #include <opaque_fragment>`);
  };
}
