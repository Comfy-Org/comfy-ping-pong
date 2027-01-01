import { CanvasTexture, LinearFilter, Vector4 } from 'three';
import { boxOf } from './Polygon.js';
import { approach, fresh } from './EnvironmentData.js';

// One texel per two metres. Rasterize only on an actual change of extent.
// Each layer expires independently, even when the watcher has stopped.
export function powerMask(boundary) {
  const { minX,minZ,maxX,maxZ } = boxOf(boundary);
  const w = Math.ceil((maxX-minX)/2), h = Math.ceil((maxZ-minZ)/2);
  const mask = () => {
    const canvas = document.createElement('canvas');
    canvas.width=w; canvas.height=h;
    const texture = new CanvasTexture(canvas);
    texture.flipY=false;
    texture.generateMipmaps=false;
    texture.minFilter=LinearFilter;
    return texture;
  };
  const old = mask(), next = mask();
  const fade = { value: 1 }, uniforms = {
    outageStart:{value:old}, outageEnd:{value:next}, outageFade:fade,
    district:{value:new Vector4(minX,minZ,2*w,2*h)},
  };
  let previous = '';
  function update(data,now) {
    const active = data && !data.stale && data.status !== 'offline';
    const point = xy => Array.isArray(xy) && xy.length === 2 && xy.every(Number.isFinite);
    const area = rings => Array.isArray(rings) && rings.every(r => Array.isArray(r) && r.length >= 3 && r.every(point));
    const areas = active && fresh(data.areasAt ?? data.fetchedAt,now,45) &&
      Array.isArray(data.areas) && data.areas.every(area) ? data.areas : [];
    const points = active && fresh(data.pointsAt ?? data.fetchedAt,now,45) &&
      Array.isArray(data.points) && data.points.every(point) ? data.points : [];
    const key = JSON.stringify([areas,points]);
    if (previous === key) return;
    previous = key;
    const prior = old.image.getContext('2d');
    prior.globalAlpha = fade.value;
    prior.drawImage(next.image,0,0);
    old.needsUpdate = true;
    const g = next.image.getContext('2d');
    g.fillStyle = 'black';
    g.fillRect(0,0,w,h);
    g.save();
    g.setTransform(.5,0,0,.5,-minX*.5,-minZ*.5);
    const ring = path => {
      path.forEach(([x,z],i) => i ? g.lineTo(x,z) : g.moveTo(x,z));
      g.closePath();
    };
    g.beginPath(); ring(boundary); g.clip();
    g.fillStyle='white';
    for (const area of areas) {
      g.beginPath();
      for (const path of area) ring(path);
      g.fill('evenodd');
    }
    for (const [x,z] of points) {
      g.beginPath(); g.arc(x,z,48,0,2*Math.PI); g.fill();
    }
    g.restore();
    next.needsUpdate = true;
    fade.value=0;
  }

  // Only animated copies opt in. Pools and halos use the lamp's centre,
  // never the outer edge of its transparent billboard.
  function connect(mat, lamp = false) {
    const compile=mat.onBeforeCompile, key=mat.customProgramCacheKey();
    mat.customProgramCacheKey = () => key + (lamp ? '-lamp-power' : '-power');
    mat.onBeforeCompile = (shader, renderer) => {
      compile.call(mat,shader,renderer);
      Object.assign(shader.uniforms,uniforms);
      shader.fragmentShader = `
        #define LOCAL_POWER
        uniform sampler2D outageStart, outageEnd;
        uniform vec4 district;
        uniform float outageFade;
        float powerAt(vec2 xz) {
          vec2 p = (xz-district.xy)/district.zw;
          return 1. - mix(texture2D(outageStart,p).r,texture2D(outageEnd,p).r,outageFade);
        }\n` + shader.fragmentShader;
      if (!lamp) return;
      const varying = 'varying vec2 lampSite;\n';
      shader.vertexShader = varying + shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          lampSite = (modelMatrix * instanceMatrix[3]).xz;
        #else
          lampSite = (modelMatrix * vec4(position,1.)).xz;
        #endif`);
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <opaque_fragment>', `
        diffuseColor.a *= powerAt(lampSite);
        #include <opaque_fragment>`);
    };
  }
  return { connect, update, frame(dt) { fade.value=approach(fade.value,1,dt,1.4); },
    dispose() { old.dispose(); next.dispose(); }, resume() { old.needsUpdate=next.needsUpdate=true; } };
}
