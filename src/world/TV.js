import * as THREE from 'three';
import { quality } from '../render/Quality.js';

/**
 * The office wall TV plays purz.tv — the same channel and clips the site plays,
 * shuffled, back to back. Clips come through the dev server's /purz proxy
 * (see vite.config.js) so WebGL is allowed to use them as a texture.
 *
 *   T → TV sound on/off (volume follows how close the camera is to the TV)
 *   Y → next clip
 *
 * On a phone it's off until one of those is pressed (render/Quality.js): the clips are ten
 * megabytes apiece, which is a lot to pull down a thin connection behind everything else.
 */

const BASE = '/purz';
const CHANNEL = 'videos'; // purz.tv's default board ("Interdimensional Cable")

export class TV {
  constructor(game) {
    this.game = game;
    this.items = [];
    this.index = 0;
    this.soundOn = false;
    this.failures = 0;
    this.asleep = !quality.profile.tv;
    this.waking = false;
    this.video = Object.assign(document.createElement('video'), { muted: true, playsInline: true, preload: 'auto' });
    this.video.addEventListener('ended', () => this.next());
    this.video.addEventListener('error', () => this._onError());
    this.texture = new THREE.VideoTexture(this.video);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.ready = game.officeReady.then(() => this._mount()).then(() => this.asleep || this._load());
    this._bindKeys();
    setInterval(() => this.update(), 200);
  }

  /** Lay a 16:9 screen over the front of the wall_tv model. */
  _mount() {
    const prop = this.game.arena.props?.find((p) => p.file === 'wall_tv.glb');
    if (!prop) return console.warn('[tv] no wall_tv in the office layout');
    // Measured in the TV's own frame (its screen faces +Z there), so it can hang on any wall.
    const { obj } = prop;
    const turn = obj.quaternion.clone();
    obj.quaternion.identity();
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    obj.quaternion.copy(turn);
    obj.updateMatrixWorld(true);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    /** A point in that frame, where it is in the room. */
    const at = (x, y, z) => new THREE.Vector3(x, y, z).sub(obj.position).applyQuaternion(turn).add(obj.position);
    // Panel inside the bezel: as wide as fits, 16:9.
    let w = size.x * 0.9;
    let h = (w * 9) / 16;
    if (h > size.y * 0.86) {
      h = size.y * 0.86;
      w = (h * 16) / 9;
    }
    this.screen = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ color: 0x000000, toneMapped: false })
    );
    // Just proud of its front face.
    this.screen.position.copy(at(center.x, center.y + size.y * 0.02, box.max.z + 0.004));
    this.screen.quaternion.copy(turn);
    this.game.scene.add(this.screen);
    // A little light spill onto the room.
    this.glow = new THREE.PointLight(0x9fb7ff, 0, 3.5, 2);
    this.glow.position.copy(at(center.x, center.y, box.max.z + 0.6));
    this.game.scene.add(this.glow);
  }

  /** Switches it on, if it was left off for a phone. */
  wake() {
    if (!this.asleep) return;
    this.asleep = false;
    this.waking = true; // (its list of clips is on its way)
    return this.ready.then(() => this._load()).finally(() => (this.waking = false));
  }

  async _load() {
    if (!this.screen) return;
    try {
      const res = await fetch(`${BASE}/manifest.json`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(res.status);
      const m = await res.json();
      this.base = `${BASE}${(m.base || '/cdn').replace(/\/$/, '')}`;
      // Same mapping purz.tv uses: board tags → posts whose first media is a video.
      const boardOfTag = new Map();
      (m.tags || []).forEach((t, i) => t.f === 'board' && boardOfTag.set(i, t.s));
      const boards = new Map((m.boards || []).map((b) => [b.s, []]));
      for (const p of m.posts || []) {
        const media = p.m?.[0];
        if (media?.k !== 'v') continue;
        for (const g of p.g || []) {
          const b = boardOfTag.get(g);
          if (boards.has(b)) boards.get(b).push({ hash: media.f, title: p.t || '' });
        }
      }
      this.items = shuffle(boards.get(CHANNEL)?.length ? boards.get(CHANNEL) : [...boards.values()].find((l) => l.length) ?? []);
      if (!this.items.length) throw new Error('channel is empty');
      this.index = 0;
      this._play();
    } catch (e) {
      console.warn('[tv] purz.tv unavailable', e);
    }
  }

  _play() {
    const item = this.items[this.index];
    this.video.src = `${this.base}/m/${item.hash}/display.mp4`;
    this.video.play().catch(() => {}); // muted autoplay is allowed; sound waits for a key press
    this.screen.material.map = this.texture;
    this.screen.material.color.set(0xffffff);
    this.screen.material.needsUpdate = true;
    this.glow.intensity = 0.6;
  }

  next() {
    if (!this.items.length) return;
    this.index = (this.index + 1) % this.items.length;
    this._play();
  }

  _onError() {
    // A clip that won't load gets skipped; give up after a run of failures.
    if (++this.failures > 5) return console.warn('[tv] too many clip errors, stopping');
    this.next();
  }

  _bindKeys() {
    this.video.addEventListener('playing', () => (this.failures = 0));
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || !(this.items.length || this.asleep)) return;
      // The TV is on the office floor: elsewhere (the roof, the lobby) T and Y belong to that floor.
      if (this.game.explore?.active && this.game.explore.world !== 'office') return;
      if (this.asleep) {
        if (e.code !== 'KeyT' && e.code !== 'KeyY') return;
        this.wake();
        return this.game.hud.message('TV on', 'purz.tv', 1.2);
      }
      if (e.code === 'KeyT') {
        this.soundOn = !this.soundOn;
        this.video.muted = !this.soundOn;
        if (this.soundOn) this.video.play().catch(() => {});
        this.game.hud.message(this.soundOn ? 'TV sound on' : 'TV sound off', 'purz.tv', 1.2);
      } else if (e.code === 'KeyY') this.next();
    });
  }

  /** Per-frame: volume falls off with distance from the camera. */
  update() {
    if (!this.screen || !this.soundOn) return;
    const d = this.game.camera.position.distanceTo(this.screen.position);
    const duck = this.game.narrator?.speaking ? 0.3 : 1; // hush while the narrator talks
    this.video.volume = THREE.MathUtils.clamp(1.15 - d / 7, 0.08, 1) * 0.8 * duck;
  }
}

function shuffle(list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
