import * as THREE from 'three';

/** Static street panoramas in game coordinates, sampled with the live view direction.
 * Register named viewpoints once per scene. Every glass material at a viewpoint
 * shares its environment texture, including transparent canopies. */
export class StreetReflections {
  constructor(street, project, viewpoints, { isBrick = () => false } = {}) {
    this.viewpoints = viewpoints;
    this.maps = new Map();
    this.buildings = (street?.buildings ?? []).map((b) => {
      const ring = b.p.map(project);
      const brick = isBrick(b);
      const edges = ring.slice(1).map(([bx, bz], i) => {
        const [x, z] = ring[i];
        return { x, z, dx: bx - x, dz: bz - z, height: b.h, base: b.m ?? 0, brick, id: b.id };
      });
      return { id: b.id, edges };
    });
  }

  environment(name) {
    if (!Object.hasOwn(this.viewpoints, name)) throw new Error('Unknown street reflection viewpoint: ' + name);
    if (!this.maps.has(name)) {
      const { position, exclude = [] } = this.viewpoints[name];
      this.maps.set(name, panorama(this.buildings, position, new Set(exclude)));
    }
    return this.maps.get(name);
  }

  glass(name, options = {}) {
    return StreetReflections.tintedGlass(this.environment(name), options);
  }

  /** Share the same glass finish with a panorama captured from the built scene. */
  static tintedGlass(environment, options = {}) {
    return new THREE.MeshPhongMaterial({
      color: '#2c373d',
      combine: THREE.MixOperation,
      reflectivity: 0.49,
      specular: '#45545a',
      shininess: 78,
      ...options,
      envMap: environment,
    });
  }

  /** The Spear display reflects a row of nearby trees. Reproject the exterior
   * rays at the curb so their forks move from pane to pane on the sidewalk. */
  displayGlass(name,panorama,capture,treeLineZ,opacity){
    const pane=this.clearGlass(name,{color:'#abb5ae',reflectivity:.94,opacity,backOpacityScale:.24});
    pane.envMap=panorama;
    const glass=pane.onBeforeCompile;
    pane.onBeforeCompile=function(shader,renderer){
      glass.call(this,shader,renderer);
      shader.uniforms.streetImage={value:panorama};
      shader.uniforms.streetCapture={value:capture};
      shader.uniforms.treeLineZ={value:treeLineZ};
      shader.vertexShader='varying vec3 displayPoint;\n'+shader.vertexShader.replace(
        '#include <project_vertex>','#include <project_vertex>\ndisplayPoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 displayPoint; uniform sampler2D streetImage; uniform vec3 streetCapture; uniform float treeLineZ;\n'
        +shader.fragmentShader.replace('#include <opaque_fragment>',`
          if(gl_FrontFacing){
            vec3 ray=reflect(normalize(displayPoint-cameraPosition),vec3(0.,0.,1.));
            float travel=(treeLineZ-displayPoint.z)/max(.025,ray.z);
            vec3 dir=normalize(displayPoint+ray*travel-streetCapture);
            vec2 uv=vec2(.5+atan(dir.z,dir.x)/(2.*PI),.5+asin(clamp(dir.y,-1.,1.))/PI);
            outgoingLight=texture2D(streetImage,uv).rgb;
          }
          #include <opaque_fragment>`);
    };
    pane.customProgramCacheKey=()=>'Spear display glazing';
    return pane;
  }

  /** Clear architectural glass reflects more strongly when seen along its surface. */
  clearGlass(name, { backOpacityScale = 1, ...options } = {}) {
    const material = this.glass(name, {
      transparent: true, depthWrite: false, side: THREE.DoubleSide, ...options,
    });
    material.forceSinglePass = true;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uBackOpacityScale = { value: backOpacityScale };
      shader.fragmentShader = 'uniform float uBackOpacityScale;\n' + shader.fragmentShader.replace('#include <opaque_fragment>', `
        // Looking out of a shaded room, the bright street dominates the reflection.
        if (!gl_FrontFacing) diffuseColor.a *= uBackOpacityScale;
        float grazing = 1.0 - abs(dot(normalize(vViewPosition), normal));
        diffuseColor.a += (1.0 - diffuseColor.a) * pow(clamp(grazing, 0.0, 1.0), 4.0);
        #include <opaque_fragment>
      `);
    };
    return material;
  }
}

function panorama(buildings, position, ignore) {
  const W = 1024,
    H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  for (const [at, color] of [
    [0, '#86a7c7'],
    [0.46, '#d4e1e9'],
    [0.51, '#b7b7af'],
    [0.65, '#727776'],
    [1, '#4b5151'],
  ])
    sky.addColorStop(at, color);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const edges = buildings
    .filter((b) => !ignore.has(b.id))
    .flatMap((b) =>
      b.edges.map((e) => ({
        ...e,
        x: e.x - position.x,
        z: e.z - position.z,
      })),
    );
  for (let col = 0; col < W; col++) {
    const angle = ((col + 0.5) / W - 0.5) * Math.PI * 2,
      rx = Math.cos(angle),
      rz = Math.sin(angle);
    const hits = [];
    for (const e of edges) {
      const det = rx * e.dz - rz * e.dx;
      if (Math.abs(det) < 0.001) continue;
      const d = (e.x * e.dz - e.z * e.dx) / det,
        s = (e.x * rz - e.z * rx) / det;
      if (d > 2 && d < 180 && s >= 0 && s < 1) hits.push({ e, d, u: s * Math.hypot(e.dx, e.dz) });
    }
    hits.sort((a, b) => b.d - a.d);
    for (const { e, d, u } of hits) {
      const yAt = (y) => H * (0.5 - Math.atan2(y - position.y, d) / Math.PI);
      const top = yAt(e.height),
        foot = yAt(e.base);
      ctx.fillStyle = e.brick ? '#786054' : ['#879597', '#9a9c98', '#83919d'][e.id % 3];
      ctx.fillRect(col, top, 1, foot - top);
      if (u % 3.45 < 0.48) continue;
      ctx.fillStyle = e.brick ? '#454d50' : '#55636c';
      for (let floor = e.base + 0.85; floor < e.height - 1; floor += 3.8) {
        const head = yAt(Math.min(floor + 2.55, e.height - 0.35));
        ctx.fillRect(col, head, 1, Math.max(0.35, yAt(floor) - head));
      }
    }
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.mapping = THREE.EquirectangularReflectionMapping;
  return map;
}
