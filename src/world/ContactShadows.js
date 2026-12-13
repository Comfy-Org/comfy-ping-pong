import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

/**
 * The soft shadows where things meet the floor: under a chair's feet, along the foot of a wall,
 * the shade under a table. The lights don't give these (only a few of them cast shadows at all,
 * and none of them stands for the light that's bounced round the room), and without them the
 * furniture looks set on top of the floor rather than standing on it.
 *
 * They're worked out once, when the office has loaded, and cost nothing after that but a
 * see-through sheet over the floor. The office is looked at from underneath: the nearer something
 * comes to the floor, the darker it leaves the floor below it. That picture, blurred a little for
 * what's right on the floor and a lot for what's above it, is the shadow.
 *
 * What gets moved about (a chair that's pulled out to sit on, a door) isn't in the sheet: each
 * kind has a small shadow of its own, which goes where it goes. People have none: the lights do
 * theirs.
 */
const CELL = 0.02; // metres of floor to a texel
const FLOOR = 0.03; // the floor and what lies flat on it (carpet, a mat) reach this high, and cast nothing
const BELOW = 0.05; // …and this far down
const REACH = 1.2; // what's higher than this above the floor leaves no shade on it
const TOP = 8; // how far up to look (to see that a wall is a wall, to its top)
const LIFT = 0.012; // the shadows lie this far above the floor, clear of the carpet
const TIGHT = { height: 0.2, blur: 0.035, dark: 0.62 }; // what's within `height` of the floor: a close, dark shadow
const BROAD = { blur: 0.2, dark: 0.42 }; // everything up to REACH: a wide, faint one
const COARSE = 4; // the broad shadow is worked out at this many times CELL
const MARGIN = 0.45; // a moving thing's shadow reaches this far beyond it
const TINT = '#120d09';
const LAYER = 31; // what's being drawn from below is on this layer meanwhile (nothing else uses it)

const VERTEX = /* glsl */ `
  #include <common>
  varying float vHeight;
  void main() {
    #include <begin_vertex>
    #include <project_vertex>
    vec4 world = vec4(transformed, 1.0);
    #ifdef USE_INSTANCING
      world = instanceMatrix * world;
    #endif
    vHeight = (modelMatrix * world).y;
  }`;

/**
 * How near the floor each thing is, seen from under it: red for the tight shadow, green for the
 * broad one. With `inside`, something whose inside shows (it goes down through where the view
 * starts) is standing on the floor: that's for models whose faces can be trusted to face out.
 */
const heightsMaterial = (inside) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  defines: inside ? { INSIDE: 1 } : {},
  uniforms: { tight: { value: TIGHT.height }, reach: { value: REACH } },
  vertexShader: VERTEX,
  fragmentShader: /* glsl */ `
    uniform float tight;
    uniform float reach;
    varying float vHeight;
    void main() {
      vec2 near = vec2(1.0 - smoothstep(0.0, tight, vHeight), 1.0 - smoothstep(0.1, reach, vHeight));
      #ifdef INSIDE
        if (!gl_FrontFacing) near = vec2(1.0);
      #endif
      gl_FragColor = vec4(near, 0.0, 1.0);
    }`,
});
const HEIGHTS = heightsMaterial(false);
const INSIDES = heightsMaterial(true);

/** Whatever's drawn, in one colour, over what's there already. */
const plainMaterial = (r, g, b) => new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  depthTest: false,
  depthWrite: false,
  vertexShader: VERTEX,
  fragmentShader: `void main() { gl_FragColor = vec4(${r}.0, ${g}.0, ${b}.0, 1.0); }`,
});
const THERE = plainMaterial(1, 1, 1); // where there's floor at all
const TOUCHING = plainMaterial(1, 1, 0); // what's on the floor: as near it as can be

const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }`;

/** Blurs along one direction (`step` is one texel that way, `sigma` the spread in texels). */
const blurMaterial = () => new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: { map: { value: null }, step: { value: new THREE.Vector2() }, sigma: { value: 1 } },
  vertexShader: QUAD_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D map;
    uniform vec2 step;
    uniform float sigma;
    varying vec2 vUv;
    void main() {
      vec4 sum = vec4(0.0);
      float total = 0.0;
      for (int i = -9; i <= 9; i++) {
        float w = exp(-float(i * i) / (2.0 * sigma * sigma));
        sum += texture2D(map, vUv + step * float(i)) * w;
        total += w;
      }
      gl_FragColor = sum / total;
    }`,
});

/**
 * The two blurred pictures into one: how dark the floor is at each point (0 to 1), in red.
 * `floor` keeps it to where there is floor; `fade` takes it to nothing at the picture's edge
 * (a moving thing's shadow is a small picture, and must not end in a line).
 */
const mixMaterial = () => new THREE.ShaderMaterial({
  depthTest: false,
  depthWrite: false,
  uniforms: {
    tight: { value: null },
    broad: { value: null },
    floor: { value: null },
    dark: { value: new THREE.Vector2(TIGHT.dark, BROAD.dark) },
    fade: { value: 0 },
  },
  vertexShader: QUAD_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D tight;
    uniform sampler2D broad;
    uniform sampler2D floor;
    uniform vec2 dark;
    uniform float fade;
    varying vec2 vUv;
    void main() {
      float shade = 1.0 - (1.0 - dark.x * texture2D(tight, vUv).r) * (1.0 - dark.y * texture2D(broad, vUv).g);
      shade *= texture2D(floor, vUv).r;
      vec2 edge = min(vUv, 1.0 - vUv);
      if (fade > 0.0) shade *= smoothstep(0.0, fade, min(edge.x, edge.y));
      gl_FragColor = vec4(shade, 0.0, 0.0, 1.0);
    }`,
});

/** Draws a shadow picture on the floor, as dark as the picture says. */
const shadowMaterial = (map) => new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  fog: true,
  uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), map: { value: map }, tint: { value: new THREE.Color(TINT) } },
  vertexShader: /* glsl */ `
    #include <common>
    #include <fog_pars_vertex>
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 mvPosition = vec4(position, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: /* glsl */ `
    #include <common>
    #include <fog_pars_fragment>
    uniform sampler2D map;
    uniform vec3 tint;
    varying vec2 vUv;
    void main() {
      gl_FragColor = vec4(tint, texture2D(map, vUv).r);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
});

/**
 * A flat rectangle on the floor, `halfX` by `halfZ` either side of where it's put, that shows
 * the whole of a picture taken from under it (see `Baker.shade`).
 */
function floorQuad(halfX, halfZ) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute([-halfX, 0, -halfZ, halfX, 0, -halfZ, halfX, 0, halfZ, -halfX, 0, halfZ], 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  geometry.setIndex([0, 2, 1, 0, 3, 2]);
  return geometry;
}

/** Every mesh in `root`, but for what's in (or under) `skip`. */
const meshesOf = (root, skip) => {
  const found = [];
  const walk = (o) => {
    if (skip?.has(o)) return;
    if (o.isMesh) found.push(o);
    for (const child of o.children) walk(child);
  };
  walk(root);
  return found;
};

/** Does it stand up off the floor (rather than lie on it, as carpet does)? */
const box = new THREE.Box3();
const rises = (mesh) => {
  const part = mesh.isInstancedMesh ? mesh : mesh.geometry;
  part.boundingBox ?? part.computeBoundingBox();
  return box.copy(part.boundingBox).applyMatrix4(mesh.matrixWorld).max.y > FLOOR;
};

/** Does the drawing from below, and the blurring. One per bake; `dispose()` when it's done. */
class Baker {
  constructor(renderer, scene) {
    this.renderer = renderer;
    this.scene = scene;
    this.quad = new FullScreenQuad();
    this.blur = blurMaterial();
    this.mix = mixMaterial();
    this.white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    this.white.needsUpdate = true;
    this.camera = new THREE.OrthographicCamera();
    this.camera.matrixAutoUpdate = false;
    this.camera.matrixWorldAutoUpdate = false;
    this.camera.layers.set(LAYER);
    this.spent = [];
    /** Meshes whose faces all look outwards, though their material is two-sided. */
    this.sound = new Set();
  }

  target(w, h, options) {
    const t = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, ...options });
    this.spent.push(t);
    return t;
  }

  /** The view from under the floor at `frame` (a place and a heading), from `from` to `to` above it. */
  _look(frame, halfX, halfZ, from, to, material, target) {
    const { camera, renderer, scene } = this;
    Object.assign(camera, { left: -halfX, right: halfX, top: halfZ, bottom: -halfZ, near: 1 + from, far: 1 + to });
    camera.updateProjectionMatrix();
    // Looking up, with z up the picture and x across it: the picture's corners are the floor's.
    const up = new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)).setPosition(0, -1, 0);
    camera.matrixWorld.multiplyMatrices(frame, up);
    camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
    scene.overrideMaterial = material;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
  }

  _pass(material, to) {
    this.quad.material = material;
    this.renderer.setRenderTarget(to);
    this.quad.render(this.renderer);
  }

  _blurred(from, via, to, sigma) {
    const { blur } = this;
    blur.uniforms.sigma.value = sigma;
    blur.uniforms.map.value = from.texture;
    blur.uniforms.step.value.set(1 / from.width, 0);
    this._pass(blur, via);
    blur.uniforms.map.value = via.texture;
    blur.uniforms.step.value.set(0, 1 / via.height);
    this._pass(blur, to);
  }

  /**
   * The shadow that `meshes` leave on the floor round `frame`: a texture, darkness in red.
   * `floored` keeps it to where they include some floor; `fade` softens the picture's edge.
   */
  shade(meshes, frame, halfX, halfZ, { floored = false, fade = 0 } = {}) {
    const most = Math.min(this.renderer.capabilities.maxTextureSize, 4096);
    const cell = Math.max(CELL, (2 * halfX) / most, (2 * halfZ) / most);
    const [w, h] = [Math.ceil((2 * halfX) / cell), Math.ceil((2 * halfZ) / cell)];
    const [lw, lh] = [Math.ceil(w / COARSE), Math.ceil(h / COARSE)];
    const heights = this.target(w, h, { depthBuffer: true });
    const [a, b] = [this.target(w, h), this.target(w, h)];
    const [c, d] = [this.target(lw, lh), this.target(lw, lh)];
    const result = new THREE.WebGLRenderTarget(w, h, { depthBuffer: false, format: THREE.RedFormat, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    result.texture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    const look = (some, ...view) => {
      for (const mesh of some) mesh.layers.enable(LAYER);
      this._look(frame, halfX, halfZ, ...view);
      for (const mesh of some) mesh.layers.disable(LAYER);
    };
    let floor = null;
    if (floored) {
      floor = this.target(w, h);
      look(meshes, -BELOW, FLOOR, THERE, floor);
    }
    // From just above the floor upwards. Where the inside of something shows, it's standing on
    // the floor: if its faces can be trusted to look outwards, that is. A generated model has
    // some turned the wrong way (its material is two-sided for that), and gets no such trust…
    const loose = (mesh) => !this.sound.has(mesh) && [].concat(mesh.material).some((m) => m.side === THREE.DoubleSide);
    look(meshes.filter((mesh) => !loose(mesh)), FLOOR, TOP, INSIDES, heights);
    this.renderer.autoClear = false;
    look(meshes.filter(loose), FLOOR, TOP, HEIGHTS, heights);
    // …but whatever has some of itself down at the floor, and isn't just lying on it, stands there.
    look(meshes.filter(rises), -BELOW, FLOOR, TOUCHING, heights);
    this.renderer.autoClear = true;

    this._blurred(heights, a, b, TIGHT.blur / cell);
    // (Blurred a little at full size first, the picture shrinks cleanly for the broad shadow.)
    this._blurred(heights, a, heights, COARSE / 2);
    this.blur.uniforms.sigma.value = 0.01;
    this.blur.uniforms.map.value = heights.texture;
    this.blur.uniforms.step.value.set(0, 0);
    this._pass(this.blur, c);
    this._blurred(c, d, c, BROAD.blur / (cell * COARSE));

    const { uniforms } = this.mix;
    uniforms.tight.value = b.texture;
    uniforms.broad.value = c.texture;
    uniforms.floor.value = floor?.texture ?? this.white;
    uniforms.fade.value = fade;
    this._pass(this.mix, result);
    return result.texture;
  }

  dispose() {
    for (const t of this.spent) t.dispose();
    this.quad.dispose();
    this.blur.dispose();
    this.mix.dispose();
    this.white.dispose();
  }
}

/** Where something is on the floor and which way it's turned: all of its place that its shadow follows. */
function footing(obj, into) {
  const m = obj.matrixWorld.elements;
  return into.makeRotationY(Math.atan2(m[8], m[10])).setPosition(m[12], 0, m[14]);
}

export class ContactShadows {
  /**
   * @param bounds   the floor: { minX, maxX, minZ, maxZ }
   * @param standing what stays where it is (walls and floor included), each with everything in it
   * @param sound    those of them that were built in code, not loaded: all their faces look
   *                 outwards, as a generated model's may not (see `Baker.shade`)
   * @param moving   what doesn't, in or apart from those: [{ obj, kind }], with one `kind` for
   *                 all that are alike (the same model: they share a shadow)
   */
  constructor(renderer, scene, { bounds, standing, sound = [], moving = [] }) {
    this.group = new THREE.Group();
    this.group.name = 'contact-shadows';
    this.movers = [];

    const movers = new Set(moving.map((m) => m.obj));
    const was = {
      target: renderer.getRenderTarget(),
      background: scene.background,
      override: scene.overrideMaterial,
      shadows: renderer.shadowMap.autoUpdate,
      autoClear: renderer.autoClear,
      clear: renderer.getClearColor(new THREE.Color()),
      alpha: renderer.getClearAlpha(),
    };
    const baker = new Baker(renderer, scene);
    for (const root of sound) for (const mesh of meshesOf(root)) baker.sound.add(mesh);
    try {
      scene.updateMatrixWorld();
      scene.background = null;
      renderer.shadowMap.autoUpdate = false; // (the lights' own shadows don't come into it)
      renderer.autoClear = true;
      renderer.setClearColor(0x000000, 1);

      // Everything that stays put: one sheet over the whole floor.
      const [halfX, halfZ] = [(bounds.maxX - bounds.minX) / 2, (bounds.maxZ - bounds.minZ) / 2];
      const middle = new THREE.Matrix4().makeTranslation((bounds.minX + bounds.maxX) / 2, 0, (bounds.minZ + bounds.maxZ) / 2);
      const still = standing.flatMap((root) => meshesOf(root, movers));
      const sheet = new THREE.Mesh(floorQuad(halfX, halfZ), shadowMaterial(baker.shade(still, middle, halfX, halfZ, { floored: true })));
      sheet.matrix.copy(middle).setPosition(middle.elements[12], LIFT, middle.elements[14]);
      this._lay(sheet);

      // What moves: a shadow for each kind, drawn wherever one of that kind is.
      const kinds = new Map();
      for (const { obj, kind } of moving) {
        const s = new THREE.Vector3().setFromMatrixScale(obj.matrixWorld);
        const key = `${kind}|${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)}`;
        if (!kinds.has(key)) kinds.set(key, []);
        kinds.get(key).push(obj);
      }
      const frame = new THREE.Matrix4();
      const reach = new THREE.Box3();
      for (const objs of kinds.values()) {
        const meshes = meshesOf(objs[0]);
        if (!meshes.length) continue;
        // How far the first of them reaches from where it stands, in its own frame.
        const inverse = footing(objs[0], frame).clone().invert();
        reach.makeEmpty();
        for (const mesh of meshes) {
          mesh.geometry.boundingBox ?? mesh.geometry.computeBoundingBox();
          reach.union(mesh.geometry.boundingBox.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, mesh.matrixWorld)));
        }
        const half = Math.max(-reach.min.x, reach.max.x, -reach.min.z, reach.max.z) + MARGIN;
        const map = baker.shade(meshes, frame, half, half, { fade: 0.1 });
        const shadows = new THREE.InstancedMesh(floorQuad(half, half), shadowMaterial(map), objs.length);
        this._lay(shadows);
        this.movers.push({ shadows, objs, seen: objs.map(() => null) });
      }
    } finally {
      baker.dispose();
      scene.background = was.background;
      scene.overrideMaterial = was.override;
      renderer.shadowMap.autoUpdate = was.shadows;
      renderer.autoClear = was.autoClear;
      renderer.setClearColor(was.clear, was.alpha);
      renderer.setRenderTarget(was.target);
    }
    this.update();
    scene.add(this.group);
  }

  _lay(mesh) {
    mesh.matrixAutoUpdate = false;
    mesh.frustumCulled = false; // (it's all over the floor)
    mesh.renderOrder = -1; // before the glass: it's seen through that
    this.group.add(mesh);
  }

  /** Every frame: the shadows of what's moved go with it. */
  update() {
    const at = new THREE.Matrix4();
    for (const { shadows, objs, seen } of this.movers) {
      let moved = false;
      objs.forEach((obj, i) => {
        const { position: p, quaternion: q } = obj;
        const now = seen[i];
        if (now && now[0] === p.x && now[1] === p.z && now[2] === q.y && now[3] === q.w) return;
        seen[i] = [p.x, p.z, q.y, q.w];
        obj.updateWorldMatrix(true, false);
        footing(obj, at).elements[13] = LIFT;
        shadows.setMatrixAt(i, at);
        moved = true;
      });
      if (moved) shadows.instanceMatrix.needsUpdate = true;
    }
  }
}
