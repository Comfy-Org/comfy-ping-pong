import * as THREE from 'three';

/** ↑ ↑ ↓ ↓ ← → ← → B A (by physical key, so it works on any layout). */
const SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'KeyB', 'KeyA'];

/** Calls `onCode` every time the Konami code is typed. Ignores typing in text fields. */
export function listenForKonami(onCode) {
  let i = 0;
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.repeat) return;
    if (e.code === SEQUENCE[i]) i++;
    else i = e.code === SEQUENCE[0] ? 1 : 0;
    if (i === SEQUENCE.length) {
      i = 0;
      onCode();
    }
  });
}

const COLORS = [0xff4d6d, 0xffd23f, 0x3ec1d3, 0x7bd389, 0xb388eb, 0xff8c42, 0xffffff];
const MAX = 400;
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();

/** A burst of paper confetti that flutters down and fades out. */
export class Confetti {
  constructor(scene) {
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(0.035, 0.055),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, toneMapped: false }),
      MAX,
    );
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.mesh.visible = false;
    scene.add(this.mesh);
    this.parts = [];
    const c = new THREE.Color();
    for (let k = 0; k < MAX; k++) this.mesh.setColorAt(k, c.setHex(COLORS[k % COLORS.length]));
  }

  /** Throw `n` pieces up and out from `at`. */
  burst(at, n = 260) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2;
      const out = 1 + Math.random() * 2.6;
      this.parts.push({
        pos: at.clone(),
        vel: new THREE.Vector3(Math.cos(a) * out, 2.5 + Math.random() * 3.5, Math.sin(a) * out),
        rot: new THREE.Vector3(Math.random() * 6, Math.random() * 6, Math.random() * 6),
        spin: new THREE.Vector3(Math.random() * 12 - 6, Math.random() * 12 - 6, Math.random() * 12 - 6),
        life: 3 + Math.random() * 1.5,
      });
    }
    if (this.parts.length > MAX) this.parts.splice(0, this.parts.length - MAX);
  }

  update(dt) {
    const parts = this.parts;
    for (let k = parts.length - 1; k >= 0; k--) {
      const p = parts[k];
      p.life -= dt;
      if (p.life <= 0 || p.pos.y < 0.01) {
        parts.splice(k, 1);
        continue;
      }
      // Paper: gravity, heavy air drag, and a little side-to-side flutter.
      p.vel.y -= 9.8 * dt;
      p.vel.multiplyScalar(Math.exp(-3.2 * dt));
      p.vel.x += Math.sin(p.life * 7 + k) * 0.6 * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.rot.addScaledVector(p.spin, dt);
    }
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      _q.setFromEuler(_e.set(p.rot.x, p.rot.y, p.rot.z));
      _m.compose(p.pos, _q, _s.setScalar(Math.min(1, p.life * 2)));
      this.mesh.setMatrixAt(k, _m);
    }
    this.mesh.count = parts.length;
    this.mesh.visible = parts.length > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
