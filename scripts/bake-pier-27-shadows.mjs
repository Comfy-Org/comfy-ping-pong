// In the Vite dev game, start on the street, then run:
// await (await import('/scripts/bake-pier-27-shadows.mjs')).bakePier27Shadows(window.game)
// Pass true as the second argument to bake the berth instead of the plaza.
// Convert the downloaded PNG to the same basename in textures/ with cwebp -lossless.
import * as THREE from 'three';
import {cruisePlazaSun,berthSun} from '../src/world/CruiseTerminalPlaza.js';

export async function renderPier27SunMask(game, berth=false) {
  const sun=berth ? berthSun : cruisePlazaSun;
  const lobby = game.explore.lobby;
  await lobby.ready();
  lobby.group.updateWorldMatrix(true, true);
  const [width, height] = sun.size.map(metres => metres * 24);
  const region = new THREE.Box3();
  const [u, v] = [sun.axisU, sun.axisV].map(axis => new THREE.Vector2(...axis).normalize());
  for (const y of [-1, 44]) for (const along of [0, sun.size[0]]) for (const across of [0, sun.size[1]]) {
    const du = along - (y - sun.referenceHeight) * sun.throwPerMetre[0];
    const dv = across - (y - sun.referenceHeight) * sun.throwPerMetre[1];
    region.expandByPoint(new THREE.Vector3(sun.origin[0]+u.x*du+v.x*dv, y, sun.origin[1]+u.y*du+v.y*dv));
  }

  const material = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      origin: {value: new THREE.Vector2(...sun.origin)}, axisU: {value: u}, axisV: {value: v},
      size: {value: new THREE.Vector2(...sun.size)}, slope: {value: new THREE.Vector2(...sun.throwPerMetre)},
      deck: {value: sun.referenceHeight}, cutoffs: {value: new THREE.Vector3(...sun.casterCutoffs)},
    },
    vertexShader: `
      uniform vec2 origin, axisU, axisV, size, slope;
      uniform float deck;
      varying float elevation;
      void main() {
        vec4 local = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          local = instanceMatrix * local;
        #endif
        vec4 world = modelMatrix * local;
        elevation = world.y;
        vec2 ground = world.xz - origin;
        vec2 uv = (vec2(dot(ground, axisU), dot(ground, axisV)) + slope * (elevation-deck)) / size;
        gl_Position = vec4(2.0*uv-1.0, -elevation/50.0, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 cutoffs;
      varying float elevation;
      void main() { gl_FragColor = vec4(step(cutoffs, vec3(elevation)), 1.0); }`,
  });

  const scene = new THREE.Scene(), bounds = new THREE.Box3();
  function collect(object) {
    if (object === lobby._skyMesh) return;
    if (object.isLOD) {
      if (object.levels.length) collect(object.levels[0].object);
      return;
    }
    if (object.isMesh && object.geometry.attributes.position && !object.material.transparent && !object.material.isShaderMaterial) {
      const source = object.isInstancedMesh ? object : object.geometry;
      if (!source.boundingBox) source.computeBoundingBox();
      if (bounds.copy(source.boundingBox).applyMatrix4(object.matrixWorld).intersectsBox(region)) {
        const mesh = object.isInstancedMesh ? new THREE.InstancedMesh(object.geometry, material, 0) : new THREE.Mesh(object.geometry, material);
        if (object.isInstancedMesh) {
          mesh.instanceMatrix = object.instanceMatrix;
          mesh.count = object.count;
        }
        mesh.frustumCulled = false;
        mesh.matrixAutoUpdate = false;
        mesh.matrix.copy(object.matrixWorld);
        scene.add(mesh);
      }
    }
    object.children.forEach(collect);
  }
  collect(lobby.group);

  const renderer = game.renderer;
  const previousTarget = renderer.getRenderTarget();
  const clearColor = renderer.getClearColor(new THREE.Color()), clearAlpha = renderer.getClearAlpha();
  const target = new THREE.WebGLRenderTarget(width, height);
  const pixels = new Uint8Array(width*height*4);
  try {
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(scene, new THREE.Camera());
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
  } finally {
    renderer.setRenderTarget(previousTarget);
    renderer.setClearColor(clearColor, clearAlpha);
    target.dispose();
    material.dispose();
  }

  const raw = document.createElement('canvas');
  raw.width = width; raw.height = height;
  const ctx = raw.getContext('2d'), image = ctx.createImageData(width, height);
  for (let y=0; y<height; y++) {
    image.data.set(pixels.subarray(y*width*4,(y+1)*width*4),(height-1-y)*width*4);
  }
  ctx.putImageData(image, 0, 0);
  const output = document.createElement('canvas');
  output.width = width/2; output.height = height/2;
  const filter = output.getContext('2d');
  filter.imageSmoothingQuality = 'high';
  filter.drawImage(raw, 0, 0, output.width, output.height);
  return new Promise(resolve => output.toBlob(resolve));
}

export async function bakePier27Shadows(game, berth=false) {
  const blob = await renderPier27SunMask(game,berth);
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = berth ? 'pier-27-berth.png' : 'pier-27-sunmask.png';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
