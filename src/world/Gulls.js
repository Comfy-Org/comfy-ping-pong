import * as THREE from 'three';

/**
 * Seagulls. Some perch on the railing (they look about, hop, shuffle), the rest wheel overhead.
 * Walk up to a perched one and it takes off with a cry; flying ones drift back down to an empty
 * perch after a while.
 */
export class Gulls {
  constructor(game, parent, perches, { count = 9, center = new THREE.Vector3(), radius = 22 } = {}) {
    this.game = game;
    this.perches = perches.map((p) => ({ pos: p.pos.clone(), yaw: p.yaw, taken: null }));
    this.center = center;
    this.radius = radius;
    this.list = [];
    const mats = {
      white: new THREE.MeshStandardMaterial({ color: '#f4f4f0', roughness: 0.8 }),
      grey: new THREE.MeshStandardMaterial({ color: '#9aa3ab', roughness: 0.8 }),
      black: new THREE.MeshStandardMaterial({ color: '#1d1d1f', roughness: 0.6 }),
      beak: new THREE.MeshStandardMaterial({ color: '#f2b233', roughness: 0.5 }),
      leg: new THREE.MeshStandardMaterial({ color: '#e7a35f', roughness: 0.7 }),
    };
    for (let i = 0; i < count; i++) {
      const b = makeGull(mats);
      parent.add(b.root);
      const gull = { ...b, vel: new THREE.Vector3(), state: 'fly', t: Math.random() * 10, perch: null, flap: Math.random() * 6, timer: 4 + Math.random() * 20 };
      gull.root.position.set(center.x + (Math.random() - 0.5) * radius, 8 + Math.random() * 8, center.z + (Math.random() - 0.5) * radius);
      gull.angle = Math.random() * Math.PI * 2;
      gull.orbitR = radius * (0.6 + Math.random() * 0.7);
      gull.orbitH = 7 + Math.random() * 9;
      gull.dir = Math.random() < 0.5 ? 1 : -1;
      // About half start perched.
      if (i % 2 === 0) this._perch(gull, true);
      this.list.push(gull);
    }
    this._cryT = 3;
  }

  _perch(g, instant = false) {
    const free = this.perches.filter((p) => !p.taken);
    if (!free.length) return false;
    const p = free[Math.floor(Math.random() * free.length)];
    p.taken = g;
    g.perch = p;
    g.state = instant ? 'perched' : 'land';
    g.t = 0;
    if (instant) {
      g.root.position.copy(p.pos);
      g.root.rotation.set(0, p.yaw, 0);
    } else g.from = g.root.position.clone();
    g.timer = 8 + Math.random() * 10;
    return true;
  }

  _takeOff(g, from) {
    if (g.perch) g.perch.taken = null;
    g.perch = null;
    g.state = 'fly';
    g.t = 0;
    g.timer = 14 + Math.random() * 18;
    const away = g.root.position.clone().sub(from ?? this.center).setY(0).normalize();
    g.vel.set(away.x * 5, 4.5, away.z * 5);
    g.angle = Math.atan2(g.root.position.z - this.center.z, g.root.position.x - this.center.x);
  }

  /** Everyone up at once (a loud bang, say). */
  scare(from) {
    for (const g of this.list) if (g.state !== 'fly') this._takeOff(g, from);
    this.game.sfx.gull(0.8);
    setTimeout(() => this.game.sfx.gull(0.6), 260);
  }

  update(dt, playerPos, listener) {
    for (const g of this.list) {
      g.t += dt;
      const p = g.root.position;
      if (g.state === 'perched') {
        g.flap = 0;
        setWings(g, 0.05, true);
        // Look about.
        g.look = g.look ?? 0;
        if (Math.random() < dt * 0.8) g.lookTo = (Math.random() - 0.5) * 1.6;
        g.look += ((g.lookTo ?? 0) - g.look) * Math.min(1, dt * 8);
        g.head.rotation.y = g.look;
        // A little hop now and then.
        p.y = g.perch.pos.y + Math.max(0, Math.sin(g.t * 9) * 0.06 * (Math.sin(g.t * 0.7) > 0.95 ? 1 : 0));
        const scared = playerPos && Math.hypot(playerPos.x - p.x, playerPos.z - p.z) < 2.2;
        g.timer -= dt;
        if (scared || g.timer < 0) {
          this._takeOff(g, scared ? playerPos : null);
          if (scared) this.game.sfx.gull(0.9);
        }
        continue;
      }
      if (g.state === 'land') {
        const k = Math.min(1, g.t / 2.2);
        const s = k * k * (3 - 2 * k);
        p.lerpVectors(g.from, g.perch.pos, s);
        p.y += Math.sin(k * Math.PI) * 1.2;
        const dx = g.perch.pos.x - g.from.x;
        const dz = g.perch.pos.z - g.from.z;
        g.root.rotation.y = k < 0.85 ? Math.atan2(dx, dz) : THREE.MathUtils.lerp(Math.atan2(dx, dz), g.perch.yaw, (k - 0.85) / 0.15);
        g.flap += dt * (k > 0.7 ? 22 : 10);
        setWings(g, Math.sin(g.flap) * (k > 0.7 ? 0.9 : 0.6));
        if (k >= 1) {
          g.state = 'perched';
          g.t = 0;
          g.root.rotation.set(0, g.perch.yaw, 0);
        }
        continue;
      }
      // Flying: wheel round the roof on a slow orbit, gliding with the odd burst of flaps.
      g.angle += (g.dir * dt * 2.2) / g.orbitR;
      const tx = this.center.x + Math.cos(g.angle) * g.orbitR;
      const tz = this.center.z + Math.sin(g.angle) * g.orbitR;
      const ty = g.orbitH + Math.sin(g.t * 0.4 + g.orbitR) * 1.5;
      _want.set(tx - p.x, ty - p.y, tz - p.z);
      const d = _want.length();
      _want.normalize().multiplyScalar(Math.min(7, 2 + d));
      g.vel.lerp(_want, Math.min(1, dt * 1.2));
      p.addScaledVector(g.vel, dt);
      const h = Math.atan2(g.vel.x, g.vel.z);
      const turn = wrap(h - g.root.rotation.y);
      g.root.rotation.y += turn * Math.min(1, dt * 3);
      g.root.rotation.z = THREE.MathUtils.clamp(-turn * 2.5, -0.6, 0.6);
      g.root.rotation.x = THREE.MathUtils.clamp(-g.vel.y * 0.08, -0.4, 0.4);
      const flapping = g.vel.y > 0.4 || Math.sin(g.t * 0.6 + g.orbitR) > 0.55;
      if (flapping) g.flap += dt * 14;
      setWings(g, flapping ? Math.sin(g.flap) * 0.8 : 0.12);
      g.timer -= dt;
      if (g.timer < 0 && !this._perch(g)) g.timer = 5;
    }
    // Cries now and then, louder when a gull is close.
    this._cryT -= dt;
    if (this._cryT < 0) {
      this._cryT = 2.5 + Math.random() * 6;
      const g = this.list[Math.floor(Math.random() * this.list.length)];
      const d = listener ? g.root.position.distanceTo(listener) : 15;
      this.game.sfx.gull(Math.min(1, 6 / Math.max(3, d)));
    }
  }
}

const _want = new THREE.Vector3();

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

function setWings(g, a, folded = false) {
  g.wings[0].rotation.z = folded ? 1.25 : a;
  g.wings[1].rotation.z = folded ? -1.25 : -a;
  g.wings[0].scale.x = g.wings[1].scale.x = folded ? 0.55 : 1;
}

/** One gull, about 45 cm long, facing +Z. */
function makeGull(m) {
  const root = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.1, 16, 12), m.white);
  body.scale.set(0.85, 0.8, 2);
  body.position.y = 0.16;
  body.castShadow = true;
  root.add(body);
  const back = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.45), m.grey);
  back.scale.set(0.88, 0.8, 1.7);
  back.position.set(0, 0.17, -0.02);
  root.add(back);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.14, 4), m.black);
  tail.rotation.x = -Math.PI / 2 - 0.15;
  tail.scale.set(1, 1, 0.35);
  tail.position.set(0, 0.17, -0.25);
  root.add(tail);
  const head = new THREE.Group();
  head.position.set(0, 0.25, 0.17);
  root.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 14, 10), m.white));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.08, 8), m.beak);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.01, 0.08);
  head.add(beak);
  for (const s of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.009, 6, 6), m.black);
    eye.position.set(s * 0.04, 0.015, 0.035);
    head.add(eye);
  }
  for (const s of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 5), m.leg);
    leg.position.set(s * 0.03, 0.045, 0.01);
    root.add(leg);
  }
  // Wings hinge at the shoulders and spread sideways.
  const wings = [1, -1].map((s) => {
    const pivot = new THREE.Group();
    pivot.position.set(s * 0.07, 0.2, 0.03);
    root.add(pivot);
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.15), m.grey);
    w.position.x = s * 0.21;
    w.castShadow = true;
    pivot.add(w);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.013, 0.11), m.black);
    tip.position.x = s * 0.44;
    pivot.add(tip);
    return pivot;
  });
  return { root, head, wings };
}
