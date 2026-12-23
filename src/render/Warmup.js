import * as THREE from 'three';

/**
 * Gets shaders built and pictures onto the graphics card before they're first looked at.
 *
 * three.js does both the first time a thing is drawn: the frame you turn to face it. A desktop
 * doesn't feel that. A phone stops dead for it, and a few steps into a room is exactly when a lot
 * of things are seen for the first time. So a little of that work is done every frame, for
 * everything in the world that's showing, whether or not the camera is pointing at it yet.
 *
 * A shader is started here and finished by the browser in the background: by the time the thing
 * comes into view it's ready. Shaders are small, so that's done for the whole world. Pictures
 * aren't (the street's come to 300 MB), so only those on things near you are sent ahead; the
 * rest go when they're first seen, as they always did.
 */
const SCAN_MS = 2500; // how often to look for things that are new (worlds are built as you get to them)
const NEAR = 60; // metres
const _v = new THREE.Vector3();

/** Is a picture ready to be sent to the card? (One that hasn't arrived yet is looked at again later.) */
function sendable(t) {
  if (!t?.isTexture || t.isVideoTexture || t.isRenderTargetTexture || t.isDepthTexture || t.version === 0) return false;
  const i = t.image;
  if (!i) return false;
  if (typeof HTMLImageElement !== 'undefined' && i instanceof HTMLImageElement) return i.complete && i.naturalWidth > 0;
  return true;
}

export class Warmup {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
    this.off = false;
    this.hurry = false; // a menu or a card is over the game: it may take longer over each frame
    this._meshes = []; // waiting for their shaders
    this._textures = []; // waiting to be sent
    this._seen = new WeakSet(); // meshes whose shaders are dealt with
    this._listed = new WeakSet(); // meshes whose pictures are
    this._started = new Set(); // material + the kind of thing it's on
    this._linking = new Set(); // materials whose shaders the browser is still building
    this._sent = new WeakSet();
    this._read = new WeakSet(); // materials whose pictures have been listed
    this._shape = new WeakMap(); // geometry → which attributes it has (they change the shader)
    this._lights = '';
    this._scanAt = 0;
    this._waiting = [];
    // renderer.compile() walks what it's given: this hands it just the next few meshes.
    this._batch = { list: [], traverseVisible() {}, traverse(fn) { for (const o of this.list) fn(o); } };
  }

  /** Anything left to do? */
  get pending() {
    return this._meshes.length + this._textures.length + this._linking.size;
  }

  /** Look again now (a world has just been put up). */
  rescan() {
    this._scanAt = 0;
  }

  /** Every shader is to be built again (the quality setting changed what they're made of). */
  reset() {
    this._seen = new WeakSet();
    this._started.clear();
    this._linking.clear();
    this._meshes.length = 0;
    this._lights = '';
    this.rescan();
  }

  /** Resolves once everything that's showing is ready, or after `maxMs` at the most. */
  settled(maxMs = 8000) {
    if (this.off) return Promise.resolve();
    this.rescan();
    return new Promise((resolve) => {
      const entry = { resolve, scans: 0 };
      this._waiting.push(entry);
      setTimeout(() => this._release(entry), maxMs);
    });
  }

  _release(entry) {
    const at = this._waiting.indexOf(entry);
    if (at < 0) return;
    this._waiting.splice(at, 1);
    entry.resolve();
  }

  /** Per frame, before rendering. `ms`: how long it may take (more while a menu is up). */
  update(ms = 3) {
    if (this.off) return;
    const now = performance.now();
    if (now >= this._scanAt) {
      this._scanAt = now + SCAN_MS;
      this._scan();
      for (const w of this._waiting) w.scans++;
    }
    const until = now + ms;
    const batch = ms > 4 ? 6 : 1; // (one go costs at least a walk over the scene's lights)
    try {
      while (this._meshes.length && performance.now() < until) {
        this._batch.list = this._meshes.splice(-batch);
        for (const m of this.renderer.compile(this._batch, this.camera, this.scene)) this._linking.add(m);
      }
      while (this._textures.length && performance.now() < until) this.renderer.initTexture(this._textures.pop());
      // Which of the shaders started earlier has the browser finished? (Asking doesn't wait for it.)
      if (!this._meshes.length)
        for (const m of this._linking) {
          const program = this.renderer.properties.get(m).currentProgram;
          if (!program || program.isReady()) this._linking.delete(m);
        }
    } catch (e) {
      // (An extra, not something the game needs: things are then prepared as they're seen, as before.)
      console.warn('[warmup] off', e);
      this.off = true;
      this._meshes.length = this._textures.length = 0;
      this._linking.clear();
    }
    this._batch.list = [];
    if (!this.pending || this.off) for (const w of [...this._waiting]) (w.scans > 0 || this.off) && this._release(w);
  }

  _scan() {
    // Every lit shader is built for the number of lights there are: when that changes, they all are again.
    const kinds = {};
    const found = [];
    this.scene.traverseVisible((o) => {
      if (o.isLight) {
        const kind = o.castShadow ? `${o.type}+shadow` : o.type;
        kinds[kind] = (kinds[kind] ?? 0) + 1;
      } else if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) found.push(o);
    });
    const lights = Object.keys(kinds).sort().map((k) => `${k}:${kinds[k]}`).join(' ');
    if (lights !== this._lights) {
      this._lights = lights;
      this._seen = new WeakSet();
      this._started.clear();
      this._meshes.length = 0;
    }
    const eye = this.camera.position;
    for (const o of found) {
      const materials = Array.isArray(o.material) ? o.material : [o.material];
      if (!this._seen.has(o)) {
        this._seen.add(o);
        let fresh = false;
        for (const m of materials) {
          if (!m) continue;
          const key = `${m.id}:${o.isSkinnedMesh ? 's' : ''}${o.isInstancedMesh ? 'i' : ''}${o.isBatchedMesh ? 'b' : ''}${o.receiveShadow ? 'r' : ''}:${this._shapeOf(o.geometry)}`;
          if (!this._started.has(key)) {
            this._started.add(key);
            fresh = true;
          }
        }
        if (fresh) this._meshes.push(o);
      }
      if (!this._listed.has(o) && this._near(o, eye)) {
        this._listed.add(o);
        for (const m of materials) if (m && !this._read.has(m)) this._list(m);
      }
    }
  }

  /** Within NEAR of the camera? (A thing with no size worked out yet counts as near.) */
  _near(o, eye) {
    const ball = o.geometry?.boundingSphere;
    if (!ball || o.isInstancedMesh || o.isSkinnedMesh || o.isBatchedMesh) return true;
    return _v.copy(ball.center).applyMatrix4(o.matrixWorld).distanceTo(eye) - ball.radius * o.matrixWorld.getMaxScaleOnAxis() < NEAR;
  }

  _shapeOf(geometry) {
    if (!geometry?.attributes) return '';
    let shape = this._shape.get(geometry);
    if (shape === undefined) {
      shape = Object.keys(geometry.attributes).join(',') + (Object.keys(geometry.morphAttributes ?? {}).length ? '+m' : '');
      this._shape.set(geometry, shape);
    }
    return shape;
  }

  /** Queues a material's pictures. (It's read again later if one of them hasn't arrived.) */
  _list(material) {
    let all = true;
    const take = (t) => {
      if (!t?.isTexture || this._sent.has(t)) return;
      if (t.isVideoTexture || t.isRenderTargetTexture || t.isDepthTexture) return;
      if (!sendable(t)) return (all = false);
      this._sent.add(t);
      // (Already on the card: it's been drawn.)
      if (this.renderer.properties.get(t).__webglTexture === undefined) this._textures.push(t);
    };
    for (const k in material) take(material[k]);
    for (const k in material.uniforms ?? {}) take(material.uniforms[k]?.value);
    if (all) this._read.add(material);
  }
}
