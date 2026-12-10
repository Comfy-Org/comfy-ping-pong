import * as THREE from 'three';

/**
 * Glary, the office pet: the duck plush from its table, on two stubby legs (the plush is
 * modelled sitting with its legs out in front; those are cut off and the walking legs come
 * out where they were). It waddles around
 * the office on its own (wanders, naps, chases its tail, follows people), reacts to players
 * (turns to look, perks up, gets startled if you jog into it) and likes being patted (F).
 *
 * Online, side 0 runs the pet and sends its state; the other side eases toward it.
 */

const R = 0.2; // footprint radius
const SCALE = 0.8; // of the plush as it sits on the table
const LEG = 0.17; // leg length below the body (before SCALE)
/**
 * The plush's own (sitting) legs, in its mesh's units: each grows up and forward out of the
 * bottom front of the body, |x| 0.17–0.62, below y −0.45 and in front of z ≈ 0.29–0.37.
 */
const SIT_LEG = { x0: 0.17, x1: 0.62, top: -0.45 };
const inSitLeg = (x, y, z) => {
  const ax = Math.abs(x);
  const front = 0.37 - 0.08 * THREE.MathUtils.smoothstep(-y, 0.75, 0.95); // lower down, they join further back
  return ax > SIT_LEG.x0 && ax < SIT_LEG.x1 && y < SIT_LEG.top && z > front;
};
const WALK = 0.55;
const TROT = 1.35;
const TURN = 5;

/** Fur and beak colours, picked off the plush. */
const FUR = 0x5b3a22;
const FEET = 0xe07a2c;

const STATES = ['perch', 'hop', 'idle', 'wander', 'follow', 'sleep', 'spin', 'excited', 'flee'];

export class Pet {
  constructor(game, explore, prop) {
    this.game = game;
    this.explore = explore;
    this.name = 'Glary';

    // Take the plush off its table and build the pet around it.
    prop.updateMatrixWorld(true);
    const start = prop.getWorldPosition(new THREE.Vector3());
    this.root = new THREE.Group();
    this.root.name = 'pet';
    this.body = new THREE.Group(); // rolls and bobs; the legs hang from it
    this.root.add(this.body);
    prop.parent?.remove(prop);
    prop.position.set(0, LEG, 0);
    prop.rotation.set(0, 0, 0); // the plush faces +Z
    this.plush = prop;
    this.body.add(prop);
    const hips = this._cutSittingLegs(); // where they joined: the walking legs come out there
    this._buildLegs(hips);
    this.root.scale.setScalar(SCALE);
    game.scene.add(this.root);

    this.pos = new THREE.Vector3(start.x, start.y, start.z);
    this.perchY = start.y;
    this.yaw = Math.random() * Math.PI * 2;
    this.speed = 0;
    this.phase = 0;
    this.state = 'perch';
    this.t = 0; // time in the current state
    this.dur = 0;
    this.target = null; // { x, z } to waddle to
    this.friend = null; // the player it's following
    this.lookAt = null; // a point to face while standing
    this.lift = 0; // height above the floor (hops)
    this.squash = 0;
    this._hop = null;
    this._zzz = this._makeZzz();
    this._hearts = [];
    this._sendT = 0;

    // Explore's F prompt follows the pet around.
    this.spot = { id: 'pet', label: `Pat ${this.name}`, x: start.x, z: start.z, r: 0.95 };
    this._place(0);
  }

  // ---------------------------------------------------------------- model

  /**
   * Cut the plush's sitting legs (pointing forward) out of its mesh and close each opening with
   * a fan of triangles. Returns where each opening is, in the body's frame ([left, right], or
   * null if the plush has no such legs).
   */
  _cutSittingLegs() {
    let mesh = null;
    this.plush.traverse((o) => {
      if (!mesh && o.isMesh && o.geometry.index) mesh = o;
    });
    if (!mesh) return null;
    const src = mesh.geometry;
    const pos = src.attributes.position;
    const old = src.index.array;
    // Vertices are split along UV seams: weld by position for the topology.
    const key = new Map();
    const weld = new Int32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
      if (!key.has(k)) key.set(k, i);
      weld[i] = key.get(k);
    }
    const keep = [];
    let cut = 0;
    for (let t = 0; t < old.length; t += 3) {
      let cx = 0, cy = 0, cz = 0;
      for (let k = 0; k < 3; k++) (cx += pos.getX(old[t + k])), (cy += pos.getY(old[t + k])), (cz += pos.getZ(old[t + k]));
      if (inSitLeg(cx / 3, cy / 3, cz / 3)) cut++;
      else keep.push(old[t], old[t + 1], old[t + 2]);
    }
    if (!cut) return null;
    // Open edges near the cut: used by one remaining triangle only (welded).
    const count = new Map();
    const ek = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
    for (let t = 0; t < keep.length; t += 3) {
      for (let k = 0; k < 3; k++) {
        const e = ek(weld[keep[t + k]], weld[keep[t + (k + 1) % 3]]);
        count.set(e, (count.get(e) ?? 0) + 1);
      }
    }
    const near = (i) => Math.abs(pos.getX(i)) > SIT_LEG.x0 - 0.06 && Math.abs(pos.getX(i)) < SIT_LEG.x1 + 0.06 && pos.getY(i) < SIT_LEG.top + 0.06;
    const open = []; // [a, b] in the remaining triangle's winding
    for (let t = 0; t < keep.length; t += 3) {
      for (let k = 0; k < 3; k++) {
        const a = keep[t + k], b = keep[t + (k + 1) % 3];
        if (count.get(ek(weld[a], weld[b])) === 1 && near(a) && near(b)) open.push([a, b]);
      }
    }
    // One cap per side: a fan from the opening's centre, wound against the edges so it faces out.
    const n = pos.count;
    const caps = [-1, 1].map((sx) => open.filter(([a]) => Math.sign(pos.getX(a)) === sx));
    const centres = caps.map((edges) => {
      const c = { p: new THREE.Vector3(), nrm: new THREE.Vector3(), uv: new THREE.Vector2(), m: 0 };
      for (const [a] of edges) {
        c.p.add(new THREE.Vector3().fromBufferAttribute(pos, a));
        if (src.attributes.normal) c.nrm.add(new THREE.Vector3().fromBufferAttribute(src.attributes.normal, a));
        if (src.attributes.uv) c.uv.add(new THREE.Vector2().fromBufferAttribute(src.attributes.uv, a));
        c.m++;
      }
      if (c.m) c.p.divideScalar(c.m), c.uv.divideScalar(c.m), c.nrm.normalize();
      return c;
    });
    const geo = new THREE.BufferGeometry();
    for (const name of Object.keys(src.attributes)) {
      const at = src.attributes[name];
      const arr = new Float32Array((n + 2) * at.itemSize); // getX & co. return de-normalized values
      const get = ['getX', 'getY', 'getZ', 'getW'];
      // Copy per component: glTF attributes may be interleaved (at.array is the shared buffer).
      for (let i = 0; i < n; i++) for (let k = 0; k < at.itemSize; k++) arr[i * at.itemSize + k] = at[get[k]](i);
      centres.forEach((c, j) => {
        const o = (n + j) * at.itemSize;
        if (name === 'position') c.p.toArray(arr, o);
        else if (name === 'normal') c.nrm.toArray(arr, o);
        else if (name === 'uv') c.uv.toArray(arr, o);
        else if (caps[j].length) for (let k = 0; k < at.itemSize; k++) arr[o + k] = at[get[k]](caps[j][0][0]);
      });
      geo.setAttribute(name, new THREE.BufferAttribute(arr, at.itemSize));
    }
    const tris = keep.slice();
    caps.forEach((edges, j) => edges.forEach(([a, b]) => tris.push(b, a, n + j)));
    geo.setIndex(tris);
    // The caps' UVs would smear the texture across the opening: plain fur instead.
    geo.addGroup(0, keep.length, 0);
    geo.addGroup(keep.length, tris.length - keep.length, 1);
    mesh.geometry = geo; // the original stays with the loader's cache
    mesh.material = [mesh.material, new THREE.MeshStandardMaterial({ color: FUR, roughness: 0.95 })];
    // Opening centres → body frame (the plush sits at y = LEG in the body).
    mesh.updateMatrix();
    return centres.map((c) => (c.m ? c.p.clone().applyMatrix4(mesh.matrix).add(new THREE.Vector3(0, LEG, 0)) : null));
  }

  _buildLegs(hips) {
    const fur = new THREE.MeshStandardMaterial({ color: FUR, roughness: 0.95 });
    const feet = new THREE.MeshStandardMaterial({ color: FEET, roughness: 0.6 });
    this._hipZ = hips?.[0] && hips?.[1] ? (hips[0].z + hips[1].z) / 2 : 0.02;
    this.legs = [-1, 1].map((sx, i) => {
      const hip = new THREE.Group();
      // Where the plush's own legs were (a little in from the edge of the opening).
      hip.position.set(hips?.[i] ? hips[i].x * 0.8 : sx * 0.1, LEG + 0.04, this._hipZ);
      const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, LEG - 0.03, 4, 10), fur);
      leg.position.y = -LEG / 2 - 0.02;
      leg.castShadow = true;
      hip.add(leg);
      // A webbed duck foot: a flattened rounded fan, toes forward.
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 8), feet);
      foot.scale.set(1.1, 0.3, 1.5);
      foot.position.set(0, -LEG - 0.03, 0.045);
      foot.castShadow = true;
      hip.add(foot);
      this.body.add(hip);
      return hip;
    });
  }

  _makeZzz() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = '#fff';
    x.strokeStyle = 'rgba(0,0,0,0.5)';
    x.lineWidth = 4;
    x.font = 'bold 44px system-ui, sans-serif';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.strokeText('z', 32, 34);
    x.fillText('z', 32, 34);
    const tex = new THREE.CanvasTexture(c);
    const sprites = [0, 1, 2].map(() => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
      s.visible = false;
      this.game.scene.add(s);
      return s;
    });
    return sprites;
  }

  _heart() {
    if (!this._heartTex) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      x.fillStyle = '#ff4d6d';
      x.beginPath();
      x.moveTo(32, 54);
      x.bezierCurveTo(4, 34, 8, 8, 32, 20);
      x.bezierCurveTo(56, 8, 60, 34, 32, 54);
      x.fill();
      this._heartTex = new THREE.CanvasTexture(c);
    }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: this._heartTex, transparent: true, depthWrite: false }));
    s.scale.setScalar(0.14);
    s.position.set(this.pos.x + (Math.random() - 0.5) * 0.2, this.pos.y + 0.62, this.pos.z + (Math.random() - 0.5) * 0.2);
    this.game.scene.add(s);
    this._hearts.push({ s, t: 0, vx: (Math.random() - 0.5) * 0.25 });
  }

  // ---------------------------------------------------------------- world

  /** The players that are around (walking or at the table). */
  _people() {
    return this.game.players
      .filter((p) => p.root.visible || p.walk)
      .map((p) => ({ p, pos: p.walk?.pos ?? p.root.position, speed: p.walk?.speed ?? 0 }));
  }

  _free(x, z) {
    const ex = this.explore;
    if (!(ex.rects ?? []).some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ)) return false;
    return !ex.colliders.some((c) => x > c.minX - R && x < c.maxX + R && z > c.minZ - R && z < c.maxZ + R);
  }

  /** A free floor spot `min`–`max` metres away (toward `bias` if given). */
  _pickSpot(min, max, bias = null) {
    for (let i = 0; i < 24; i++) {
      let a = Math.random() * Math.PI * 2;
      if (bias) a = Math.atan2(bias.x - this.pos.x, bias.z - this.pos.z) + (Math.random() - 0.5) * 1.6;
      const d = min + Math.random() * (max - min);
      const x = this.pos.x + Math.sin(a) * d;
      const z = this.pos.z + Math.cos(a) * d;
      if (this._free(x, z)) return { x, z };
    }
    return null;
  }

  /** Keep out of furniture and walls, and get nudged aside by people. */
  _collide() {
    const p = this.pos;
    for (const { pos: o } of this._people()) {
      const dx = p.x - o.x;
      const dz = p.z - o.z;
      const min = R + 0.26;
      const d = Math.hypot(dx, dz);
      if (d < min && d > 1e-4) {
        p.x = o.x + (dx / d) * min;
        p.z = o.z + (dz / d) * min;
      }
    }
    for (const c of this.explore.colliders) {
      const cx = THREE.MathUtils.clamp(p.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(p.z, c.minZ, c.maxZ);
      const dx = p.x - cx;
      const dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= R * R) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        p.x = cx + (dx / d) * R;
        p.z = cz + (dz / d) * R;
      } else {
        const out = [p.x - c.minX, c.maxX - p.x, p.z - c.minZ, c.maxZ - p.z];
        const i = out.indexOf(Math.min(...out));
        if (i === 0) p.x = c.minX - R;
        else if (i === 1) p.x = c.maxX + R;
        else if (i === 2) p.z = c.minZ - R;
        else p.z = c.maxZ + R;
      }
    }
    const rects = this.explore.rects ?? [];
    if (rects.length && !rects.some((r) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ)) {
      let best = null;
      let bd = Infinity;
      for (const r of rects) {
        const x = THREE.MathUtils.clamp(p.x, r.minX, r.maxX);
        const z = THREE.MathUtils.clamp(p.z, r.minZ, r.maxZ);
        const d = (x - p.x) ** 2 + (z - p.z) ** 2;
        if (d < bd) (bd = d), (best = { x, z });
      }
      p.x = best.x;
      p.z = best.z;
    }
  }

  // ---------------------------------------------------------------- brain

  _go(state, dur = 0) {
    this.state = state;
    this.t = 0;
    this.dur = dur;
    if (state !== 'follow') this.friend = null;
    if (state !== 'wander' && state !== 'flee') this.target = null;
    this._event(state);
  }

  /** Something worth a sound on both ends. */
  _event(name) {
    const sfx = this.game.sfx;
    const near = this._listenGain();
    if (name === 'excited' || name === 'pat') sfx?.squeak?.(near, 1.15);
    else if (name === 'flee' || name === 'wake') sfx?.squeak?.(near, 1.4);
    else if (name === 'hop') sfx?.squeak?.(near * 0.6, 0.9);
    if (this.game.net && this._authority()) this._pendingEv = name;
  }

  _listenGain() {
    const me = this.game.players[this.game.localSide];
    const o = me.walk?.pos ?? this.game.camera.position;
    return THREE.MathUtils.clamp(1.2 - Math.hypot(o.x - this.pos.x, o.z - this.pos.z) / 8, 0, 1);
  }

  _authority() {
    return !this.game.net || this.game.localSide === 0;
  }

  /** Choose what to do next after a bit of standing around. */
  _decide(people) {
    const near = people.filter((q) => Math.hypot(q.pos.x - this.pos.x, q.pos.z - this.pos.z) < 6);
    const r = Math.random();
    if (near.length && r < 0.3) {
      this.friend = near[Math.floor(Math.random() * near.length)].p;
      return this._go('follow', 10 + Math.random() * 12);
    }
    if (!near.length && r < 0.25) return this._go('sleep', 12 + Math.random() * 15);
    if (r < 0.38) return this._go('spin', 1.6);
    const spot = this._pickSpot(1.2, 4);
    if (spot) {
      this._go('wander', 12);
      this.target = spot;
      return;
    }
    this._go('idle', 2 + Math.random() * 3);
  }

  _think(dt) {
    const people = this._people();
    let closest = null;
    let cd = Infinity;
    for (const q of people) {
      const d = Math.hypot(q.pos.x - this.pos.x, q.pos.z - this.pos.z);
      if (d < cd) (cd = d), (closest = q);
    }
    this.t += dt;
    this.lookAt = null;
    let want = 0; // speed to waddle at
    const s = this.state;

    if (s === 'perch') {
      if (closest) this.lookAt = closest.pos;
      // Someone came over (or it got bored): hop down to the floor beside them.
      if ((closest && cd < 2.4) || this.t > 40 + Math.random() * 20) {
        const spot = this._pickSpot(0.6, 1.5, closest?.pos) ?? this._pickSpot(0.5, 1.6);
        if (spot) this._startHop(spot, 0, 'excited');
      }
    } else if (s === 'hop') {
      // _updateHop moves it.
    } else if (s === 'idle') {
      if (closest && cd < 3) this.lookAt = closest.pos;
      if (this.t > this.dur) this._decide(people);
    } else if (s === 'wander' || s === 'flee') {
      const d = Math.hypot(this.target.x - this.pos.x, this.target.z - this.pos.z);
      want = s === 'flee' ? TROT : WALK;
      this._steer(this.target, dt);
      if (d < 0.15 || this.t > this.dur) this._go('idle', 1.5 + Math.random() * 3);
    } else if (s === 'follow') {
      const f = this.friend;
      const fp = f?.walk?.pos ?? f?.root.position;
      if (!fp || this.t > this.dur) {
        this._go('idle', 2);
      } else {
        const d = Math.hypot(fp.x - this.pos.x, fp.z - this.pos.z);
        // Trail a little behind and to the side; trot to catch up.
        if (d > 1.0) {
          want = d > 2.4 ? TROT : WALK * 1.2;
          this._steer(fp, dt);
        } else this.lookAt = fp;
      }
    } else if (s === 'sleep') {
      if (closest && cd < 1.1) {
        this._go('excited', 1.6);
        this._event('wake');
      } else if (this.t > this.dur) this._go('idle', 2);
    } else if (s === 'spin') {
      this.yaw += dt * 8;
      if (this.t > this.dur) this._go('idle', 1.5);
    } else if (s === 'excited') {
      if (closest) this.lookAt = closest.pos;
      if (this.t > this.dur) {
        if (closest && cd < 4) {
          this.friend = closest.p;
          this._go('follow', 8 + Math.random() * 8);
        } else this._go('idle', 2);
      }
    }

    // Reactions that interrupt whatever it's doing (not while asleep or mid-air).
    if (closest && s !== 'perch' && s !== 'hop' && s !== 'sleep' && s !== 'flee') {
      if (cd < 0.75 && closest.speed > 2.4) {
        // Jogged right into it: squeak and scurry off.
        const away = { x: this.pos.x * 2 - closest.pos.x, z: this.pos.z * 2 - closest.pos.z };
        const spot = this._pickSpot(1, 1.8, away);
        if (spot) {
          this._go('flee', 3);
          this.target = spot;
        }
      } else if (cd < 1.6 && (s === 'idle' || s === 'wander') && !this._noticed) {
        // Someone walked up: turn to them, and sometimes tag along.
        this._noticed = true;
        if (Math.random() < 0.45) {
          this.friend = closest.p;
          this._go('follow', 8 + Math.random() * 10);
        } else this._go('idle', 2.5);
      }
    }
    if (!closest || cd > 2.5) this._noticed = false;

    if (this.lookAt) {
      const a = Math.atan2(this.lookAt.x - this.pos.x, this.lookAt.z - this.pos.z);
      this.yaw += wrap(a - this.yaw) * Math.min(1, dt * 3);
    }
    this.speed += (want - this.speed) * Math.min(1, dt * 5);
    if (this.state !== 'hop' && this.state !== 'perch') {
      this.pos.x += Math.sin(this.yaw) * this.speed * dt;
      this.pos.z += Math.cos(this.yaw) * this.speed * dt;
      this._collide();
    }
  }

  _steer(p, dt) {
    const a = Math.atan2(p.x - this.pos.x, p.z - this.pos.z);
    this.yaw += wrap(a - this.yaw) * Math.min(1, dt * TURN);
  }

  _startHop(to, toY, then) {
    this._hop = { from: this.pos.clone(), to: new THREE.Vector3(to.x, toY, to.z), t: 0, dur: 0.75, then };
    this.yaw = Math.atan2(to.x - this.pos.x, to.z - this.pos.z);
    this._go('hop');
    this._event('hop');
  }

  _updateHop(dt) {
    const h = this._hop;
    if (!h) return;
    h.t += dt;
    const u = Math.min(1, h.t / h.dur);
    this.pos.lerpVectors(h.from, h.to, u);
    this.pos.y += Math.sin(Math.PI * u) * 0.45;
    if (u >= 1) {
      this.pos.y = h.to.y;
      this._hop = null;
      this.squash = 1;
      this._go(h.then, 1.6);
    }
  }

  /** F near the pet. Works on either end; the authority hears about it. */
  pat(fromNet = false) {
    for (let i = 0; i < 4; i++) setTimeout(() => this._heart(), i * 120);
    this.game.sfx?.squeak?.(this._listenGain(), 1.2);
    this._wiggle = 1.2;
    if (!fromNet && this.game.net) this.game.net.send({ t: 'petpat', side: this.game.localSide });
    if (this._authority() && this.state !== 'perch' && this.state !== 'hop') {
      this.friend = this.game.players[fromNet ? 1 - this.game.localSide : this.game.localSide];
      this._go('follow', 15);
    }
  }

  // ---------------------------------------------------------------- per frame

  update(dt) {
    dt = Math.min(dt, 0.05);
    this._bindNet();
    const prev = { x: this.pos.x, z: this.pos.z };
    if (this._authority()) {
      if (this.state === 'hop') this._updateHop(dt);
      else this._think(dt);
      this._send(dt);
    } else this._follow(dt);
    // Waddle speed from how far it actually moved (same on both ends).
    const moved = Math.hypot(this.pos.x - prev.x, this.pos.z - prev.z) / Math.max(dt, 1e-3);
    this._moveSpeed = (this._moveSpeed ?? 0) + (Math.min(moved, 2) - (this._moveSpeed ?? 0)) * Math.min(1, dt * 10);
    this._place(dt);
    this.spot.x = this.pos.x;
    this.spot.z = this.pos.z;
  }

  /** Pose: waddle (rock side to side, legs stepping), bob, sleep, squash on landing. */
  _place(dt) {
    const v = this._moveSpeed ?? 0;
    const moving = THREE.MathUtils.clamp(v / WALK, 0, 1.4);
    // Short legs take quick steps.
    this.phase += dt * (3 + v * 9);
    const ph = this.phase;
    const asleep = this.state === 'sleep' ? Math.min(1, this.t * 1.5) : 0;
    this.squash = Math.max(0, this.squash - dt * 4);
    this._wiggle = Math.max(0, (this._wiggle ?? 0) - dt);
    const wig = Math.sin((this._wiggle ?? 0) * 30) * 0.12 * Math.min(1, this._wiggle ?? 0);
    const excited = this.state === 'excited' ? Math.abs(Math.sin(this.t * 9)) * 0.08 : 0;

    this.root.position.set(this.pos.x, this.pos.y + this.lift + excited, this.pos.z);
    this.root.rotation.y = this.yaw;
    // The waddle: the body rolls over the planted foot, yaws a touch and bobs twice per cycle.
    const roll = Math.sin(ph) * 0.16 * moving + wig;
    this.body.rotation.set(0.05 * moving, Math.sin(ph) * 0.08 * moving, roll);
    const breathe = 1 + Math.sin(performance.now() / (asleep ? 900 : 500)) * (asleep ? 0.03 : 0.012);
    const sq = this.squash * 0.18;
    this.body.scale.set(1 + sq, (1 - sq) * breathe, 1 + sq);
    // Asleep: legs fold and it settles down onto its bottom.
    this.body.position.y = Math.abs(Math.cos(ph)) * 0.025 * moving - asleep * (LEG - 0.01);
    this.legs.forEach((hip, i) => {
      const s = i === 0 ? 1 : -1;
      hip.rotation.x = Math.sin(ph) * 0.55 * moving * s;
      hip.position.y = LEG + 0.04 + Math.max(0, Math.sin(ph) * s) * 0.035 * moving;
      hip.scale.y = 1 - asleep * 0.85;
    });

    // Zzz while asleep.
    this._zzz.forEach((z, i) => {
      z.visible = asleep > 0.5;
      if (!z.visible) return;
      const u = ((performance.now() / 1000) * 0.5 + i / 3) % 1;
      z.position.set(this.pos.x + 0.12 + u * 0.15, this.pos.y + 0.58 + u * 0.4, this.pos.z);
      z.scale.setScalar(0.08 + u * 0.08);
      z.material.opacity = Math.sin(Math.PI * u);
    });
    // Hearts float up and fade.
    this._hearts = this._hearts.filter((h) => {
      h.t += dt;
      h.s.position.y += dt * 0.5;
      h.s.position.x += h.vx * dt;
      h.s.material.opacity = 1 - h.t / 1.4;
      if (h.t < 1.4) return true;
      this.game.scene.remove(h.s);
      h.s.material.dispose(); // the shared heart texture stays
      return false;
    });
  }

  // ---------------------------------------------------------------- online

  _bindNet() {
    const net = this.game.net;
    if (!net || net === this._net) return;
    this._net = net;
    net.on('pet', (m) => {
      if (this._authority()) return;
      this._remote = m;
      if (m.ev) this._event(m.ev);
    });
    net.on('petpat', () => this.pat(true));
  }

  _send(dt) {
    const net = this.game.net;
    if (!net) return;
    this._sendT -= dt;
    if (this._sendT > 0 && !this._pendingEv) return;
    this._sendT = 0.1;
    const r = (v) => +v.toFixed(3);
    net.send({ t: 'pet', x: r(this.pos.x), y: r(this.pos.y), z: r(this.pos.z), yaw: r(this.yaw), s: STATES.indexOf(this.state), st: r(this.t), ...(this._pendingEv && { ev: this._pendingEv }) });
    this._pendingEv = null;
  }

  _follow(dt) {
    const m = this._remote;
    if (!m) return;
    const a = Math.min(1, dt * 10);
    this.pos.x += (m.x - this.pos.x) * a;
    this.pos.y += (m.y - this.pos.y) * a;
    this.pos.z += (m.z - this.pos.z) * a;
    this.yaw += wrap(m.yaw - this.yaw) * a;
    const state = STATES[m.s] ?? 'idle';
    if (state !== this.state) {
      if (state === 'hop') this.squash = 0;
      if (this.state === 'hop') this.squash = 1;
      this.state = state;
    }
    this.t = m.st;
  }
}

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}
