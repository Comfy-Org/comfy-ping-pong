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
    canvas.getContext('2d').fillRect(0,0,w,h);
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
  let previous = '', last, hasAreas, hasPoints;
  function update(data,now) {
    const active = data && !data.stale && data.status !== 'offline';
    const areaLive = active && fresh(data.areasAt ?? data.fetchedAt,now,45);
    const pointLive = active && fresh(data.pointsAt ?? data.fetchedAt,now,45);
    if (last === data && hasAreas === areaLive && hasPoints === pointLive) return;
    last = data; hasAreas = areaLive; hasPoints = pointLive;
    const point = xy => Array.isArray(xy) && xy.length === 2 && xy.every(Number.isFinite);
    const area = rings => Array.isArray(rings) && rings.every(r => Array.isArray(r) && r.length >= 3 && r.every(point));
    const areas = areaLive &&
      Array.isArray(data.areas) && data.areas.every(area) ? data.areas : [];
    const points = pointLive &&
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
      // Points have no reported footprint. Feather only the last few
      // metres, bounded by the survey, without erasing any known polygon.
      const edge = g.createRadialGradient(x,z,41,x,z,48);
      edge.addColorStop(0,'white');
      edge.addColorStop(1,'rgba(255,255,255,0)');
      g.fillStyle = edge;
      g.fillRect(x-48,z-48,96,96);
    }
    g.restore();
    next.needsUpdate = true;
    fade.value=0;
  }

  // Only animated copies opt in. Pools and halos use the lamp's centre,
  // never the outer edge of its transparent billboard.
  function connect(mat, lamp = false) {
    const compile=mat.onBeforeCompile, key=mat.customProgramCacheKey();
    const centered = lamp === 'center';
    mat.customProgramCacheKey = () => key + (centered ? '-center-power' : lamp ? '-lamp-power' : '-power');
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
          if (any(lessThan(p,vec2(0.))) || any(greaterThan(p,vec2(1.)))) return 1.;
          return 1. - mix(texture2D(outageStart,p).r,texture2D(outageEnd,p).r,outageFade);
        }\n` + shader.fragmentShader;
      if (!lamp) return;
      const varying = 'varying vec2 lampSite;\n';
      const attribute = centered ? 'attribute vec2 lampCenter;\n' : '';
      shader.vertexShader = varying + attribute +
        shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          lampSite = (modelMatrix * instanceMatrix[3]).xz;
        #else
          lampSite = ${centered ? 'lampCenter' : '(modelMatrix * vec4(position,1.)).xz'};
        #endif`);
      if (mat.isMeshStandardMaterial) {
        shader.fragmentShader = varying + shader.fragmentShader.replace('#include <emissivemap_fragment>', `
          #include <emissivemap_fragment>
          totalEmissiveRadiance *= powerAt(lampSite);`);
        return;
      }
      shader.fragmentShader = varying + shader.fragmentShader.replace('#include <opaque_fragment>', `
        diffuseColor.a *= powerAt(lampSite);
        #include <opaque_fragment>`);
    };
  }
  return { connect, update, frame(dt) { fade.value=approach(fade.value,1,dt,1.4); },
    dispose() { old.dispose(); next.dispose(); }, resume() { old.needsUpdate=next.needsUpdate=true; } };
}
