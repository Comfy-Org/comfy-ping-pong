import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { quality } from '../render/Quality.js';
import { solveLeg } from '../characters/Character.js';
import { SLANT } from '../characters/hands.js';
import { walkLimits } from './Explore.js';

/**
 * Scooters to ride, out on the street: green and white, dockless, a few of them parked on the
 * sidewalks (one by the building's doors, the rest along the waterfront toward the piers).
 *
 *   E (or its pill) near one → get on: you stand on the deck, hands on the bars
 *   the stick / WASD         → where to go: it turns that way, gently, and leans into it
 *   RUN (it says BOOST) / Shift → faster still
 *   B                        → the bell
 *   E again (or F)           → it brakes, you step off, and it stays where you stopped
 *
 * A ride is one of Explore's "cinematics" (what the elevator and the fire pit are): Explore hands
 * over the walker and the camera, and takes them back when you get off. Nothing about where you
 * can go is decided here. Every bit of the way is put to Explore's own collide(), as a step on
 * foot is, so a scooter stops wherever you would (and the pegs of EdgeHints show there as they do
 * on foot). The one thing it adds: it doesn't go indoors. At a door the pill says to get off.
 *
 * Cheap: every scooter is one instance of the same mesh (one draw call, and one more for the soft
 * patches under them), unlit by anything new, casting nothing. The rider is the character as
 * they stand, with the feet put on the deck and the hands on the grips afterwards (pose()).
 */

/** How fast (m/s; a sprint on foot is 5.2), and how quickly it gets there and stops (m/s²). */
const CRUISE = 7.2;
const BOOST = 12;
const ACCEL = 3.6;
const COAST = 3.2;
const BRAKE = 8;
/** How sharply it turns (rad/s): crawling, and flat out. */
const TURN_SLOW = 2.7;
const TURN_FAST = 1.15;
/** The furthest it goes between two looks at what's in the way (m): under a walker's own width, so nothing thin is stepped over. */
const STRIDE = 0.2;
/** How near a parked one you have to be to get on (m), and how long getting on and off take (s). */
const REACH = 1.35;
const ON = 0.45;
const OFF = 0.4;
/** A camera ceiling lower than this is a room (m): Explore's camRects have one for every room there is. */
const ROOF = 8;
/**
 * Places that are rooms whatever the camera's allowed over them (the restaurants along the water
 * and the Ferry Building's halls are open to it): told by what the street calls them.
 */
const INSIDE = /\b(lobby|lounge|bar|dining|restaurant|cafe|marketplace|vestibule|reception|waterbar|passage)\b/i;

/**
 * The scooter, in its own frame: +z ahead, +x to its left, the ground at y = 0. Its origin is
 * under the handlebar: that's the point Explore collides, so the front wheel stops short of a wall
 * with it. (The sizes are those of the two parked for good by the doors: see ParkedScooters.js.)
 */
const AXLE = { front: 0.2, rear: -0.684, r: 0.126 };
const DECK = { y: 0.156, z0: -0.63, z1: -0.04, w: 0.145 };
const BAR = { y: 1.171, z: -0.015, grip: 0.186 };
/** Where the rider is on it: the hips over z, each ankle, and how far the back foot is turned out (rad). */
const RIDER = { z: -0.385, crouch: 0.035, lean: 0.11, feet: { l: [0.036, -0.285, 0.12], r: [-0.034, -0.535, -0.5] } };
/** Leant on its stand, parked (rad: to its left, where the stand is). */
const STAND = -0.1;

const WHITE = '#ebebe5';
const GREEN = '#8dde56';
const DARK = '#363b3c';
const RUBBER = '#282a2a';
const ALLOY = '#b9bfc0';

/**
 * Where they're parked to begin with: x, z and which way they face. (Each is moved to the nearest
 * open ground if something has since been built on its spot.)
 */
const SPOTS = [
  [8.1, 12.1, -1.5], // by 201 Spear's doors, pointing along the sidewalk toward Howard St (the way to the water)
  [-183, -194.3, -1.9], // the waterfront promenade, where Howard St comes down to it
  [-438.5, -184.7, -1.85], // Harry Bridges Plaza, in front of the Ferry Building
  [-860.5, -320.1, -1.75], // Pier 7
  [-2450.1, -291.5, -1.2], // Pier 39's entrance
];

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const smoothstep = THREE.MathUtils.smoothstep;
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const _m = new THREE.Matrix4();
const _m2 = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _q2 = new THREE.Quaternion();
const _q3 = new THREE.Quaternion();
const _pq = new THREE.Quaternion();
const _v = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _x = new THREE.Vector3();
const _y = new THREE.Vector3();
const _z = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _one = new THREE.Vector3(1, 1, 1);
const _e = new THREE.Euler(0, 0, 0, 'YXZ');
const X = new THREE.Vector3(1, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

export class Scooters {
  constructor(game) {
    this.game = game;
    /** Each one: where it is (x, z: the point under its handlebar), which way it faces, and how it's tipped. */
    this.list = SPOTS.map(([x, z, yaw]) => ({ x, z, yaw, y: 0, pitch: 0, lean: STAND, rider: null, set: false }));
    /** Your ride, while you're on one (or getting on or off). */
    this.ride = null;
    /** The other player's, when they're on one: { side, i, k }. */
    this.theirs = null;
    /** The parked one you're near enough to get on, or -1. */
    this.near = -1;
    this._move = new THREE.Vector3();
    this._fitted = null;
    // "Ride scooter" goes beside whatever Explore is offering there already. Explore sets the
    // prompt afresh every frame, so it's added as that's said (said after, the line would be
    // written twice a frame for as long as you stood by one).
    this._offer = '';
    this._said = '';
    const say = game.hud.setPrompt.bind(game.hud);
    this._say = () => say(this._offer && this._said ? `${this._said} · ${this._offer}` : this._offer || this._said);
    game.hud.setPrompt = (html) => {
      this._said = html;
      this._say();
    };
    window.addEventListener('keydown', (e) => this._key(e));
    // (Explore's own zoom stops for anything scripted, and a ride is long.)
    game.renderer.domElement.addEventListener(
      'wheel',
      (e) => {
        const ex = this.game.explore;
        if (!this.ride || ex.cinematic !== this.ride.cine) return;
        ex.dist = clamp(ex.dist + e.deltaY * 0.003, 1.4, 6);
        e.preventDefault();
      },
      { passive: false }
    );
  }

  // ------------------------------------------------------------------ build

  /** The picture setting changed (render/Quality.js): rounder or plainer wheels and tubes. */
  refit() {
    if (!this.mesh || this._fitted === quality.name) return;
    const round = quality.name !== 'low';
    this._fitted = quality.name;
    this.mesh.geometry.dispose();
    this.mesh.geometry = shape(round);
  }

  _build(parent) {
    const n = this.list.length;
    this._fitted = quality.name;
    // One material, lit by the street's own sun and sky like everything else out there.
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.46, metalness: 0.1 });
    this.mesh = new THREE.InstancedMesh(shape(quality.name !== 'low'), material, n);
    this.mesh.name = 'scooters';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; // (they're a mile apart: there's no one ball round them all worth testing)
    // A soft dark patch under each, in place of a shadow.
    const under = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.patch = new THREE.InstancedMesh(patch(), under, n);
    this.patch.name = 'scooter patches';
    this.patch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.patch.frustumCulled = false;
    this.patch.renderOrder = 2;
    parent.add(this.mesh, this.patch);
  }

  /** Stands each scooter on open ground at its spot (or as near it as there is any), at the ground's height. */
  _settle() {
    const ex = this.game.explore;
    const me = this.game.players[this.game.localSide];
    const limits = walkLimits(ex, null);
    for (const s of this.list) {
      if (s.set) continue;
      s.set = true;
      const open = (x, z) => roomAt(limits, x, z, 0.3) && !this._indoors(x, z);
      if (!open(s.x, s.z)) {
        search: for (let d = 0.5; d <= 6; d += 0.5)
          for (let a = 0; a < 12; a++) {
            const x = s.x + Math.cos((a * Math.PI) / 6) * d;
            const z = s.z + Math.sin((a * Math.PI) / 6) * d;
            if (!open(x, z)) continue;
            s.x = x;
            s.z = z;
            break search;
          }
      }
      this._ground(s, me, 1);
    }
    this._dirty = true;
  }

  /** Ground height under the two wheels: how high it stands and how it's pitched. `a`: how much of the way to go (1: all of it). */
  _ground(s, who, a) {
    const at = who?.groundAt ?? (() => 0);
    const sin = Math.sin(s.yaw);
    const cos = Math.cos(s.yaw);
    const front = at(s.x + sin * AXLE.front, s.z + cos * AXLE.front);
    const rear = at(s.x + sin * AXLE.rear, s.z + cos * AXLE.rear);
    // (Its own height is taken under the handlebar, a little behind the front wheel.)
    const y = front - ((front - rear) * AXLE.front) / (AXLE.front - AXLE.rear);
    const pitch = Math.atan2(front - rear, AXLE.front - AXLE.rear);
    s.y += (y - s.y) * a;
    s.pitch += (clamp(pitch, -0.35, 0.35) - s.pitch) * a;
  }

  // ------------------------------------------------------------------- keys

  _key(e) {
    if (e.repeat || e.target instanceof HTMLInputElement) return;
    const ex = this.game.explore;
    if (!ex.active) return;
    if (e.code === 'KeyE') {
      if (this.ride) this.getOff();
      else if (this.near >= 0 && !ex.cinematic) this.getOn(this.near);
    } else if (e.code === 'KeyB' && this.ride) this.bell();
  }

  // ------------------------------------------------------------ on and off

  getOn(i) {
    const g = this.game;
    const ex = g.explore;
    const me = g.players[g.localSide];
    const w = me.walk;
    const s = this.list[i];
    if (this.ride || !s || s.rider || !w || ex.cinematic) return false;
    ex.putDrinkBack(); // (it takes both hands)
    const ride = (this.ride = {
      i,
      phase: 'on',
      t: 0,
      k: 0, // how much of the way onto it you are (the pose, and where you stand)
      v: 0,
      a: 0,
      turn: 0,
      nod: 0,
      from: { x: w.pos.x, z: w.pos.z, yaw: w.yaw },
      vel: new THREE.Vector3(),
      door: false,
      doorT: 0,
      probeT: 0,
      wallX: 0, // the way the last thing it ran against pushed back, and for how much longer that counts (s)
      wallZ: 0,
      wallT: 0,
    });
    s.rider = me;
    ride.cine = ex.cinematic = {
      ride: true, // (TouchControls keeps the stick, EdgeHints keeps its pegs, Warmup doesn't take it for a lull)
      allowLook: true,
      vel: ride.vel,
      update: (dt) => this._riding(dt),
      onF: () => this.getOff(),
    };
    this._chirp();
    g.emit('scooter', { on: true });
    return true;
  }

  /** Brakes to a stop and steps off. */
  getOff() {
    const ride = this.ride;
    if (ride?.phase === 'ride') ride.phase = 'stop';
  }

  /** The ride's over, wherever it had got to: something else has the walker now (back to the match, another floor). */
  _drop() {
    const ride = this.ride;
    if (!ride) return;
    const ex = this.game.explore;
    const me = this.game.players[this.game.localSide];
    this.list[ride.i].rider = null;
    if (ex.cinematic === ride.cine) ex.cinematic = null;
    this.ride = null;
    this._hum(null);
    me._hands?.set('l', 'curl');
    me._hands?.set('r', 'curl');
    this._dirty = true;
  }

  // -------------------------------------------------------------- the ride

  /** One frame of a ride: Explore calls it in place of walking (it's the cinematic's update). */
  _riding(dt) {
    const g = this.game;
    const ex = g.explore;
    const ride = this.ride;
    const me = g.players[g.localSide];
    const w = me.walk;
    if (!ride || !w) return;
    const s = this.list[ride.i];
    ride.t += dt;

    if (ride.phase === 'on') {
      // Stepping on: from where you stood to the scooter, turning to face the way it does.
      const k = (ride.k = smoothstep(ride.t / ON, 0, 1));
      w.pos.x = lerp(ride.from.x, s.x, k);
      w.pos.z = lerp(ride.from.z, s.z, k);
      w.yaw = ride.from.yaw + wrap(s.yaw - ride.from.yaw) * k;
      s.lean += (0 - s.lean) * ease(9, dt);
      if (ride.t >= ON) {
        ride.phase = 'ride';
        ride.k = 1;
      }
    } else if (ride.phase === 'off') {
      const k = smoothstep(ride.t / OFF, 0, 1);
      ride.k = 1 - k;
      w.pos.x = lerp(s.x, ride.to.x, k);
      w.pos.z = lerp(s.z, ride.to.z, k);
      s.lean += (STAND - s.lean) * ease(7, dt);
      if (ride.t >= OFF) {
        w.pos.x = ride.to.x;
        w.pos.z = ride.to.z;
        w.speed = 0;
        this._drop();
        this._updateCamera(dt, w, s, 0);
        return;
      }
    } else this._drive(dt, ride, s, w);

    // The body stands still on it: no steps, and it faces where the scooter does at once.
    w.speed = 0;
    if (ride.phase !== 'on') w.yaw = s.yaw;
    if (ride.k > 0.5) w._body = undefined;
    this._ground(s, me, ease(16, dt));
    this._hum(ride);
    ex._updateZone(w.pos);
    this._updateCamera(dt, w, s, ride.v);
    this._dirty = true;
  }

  _drive(dt, ride, s, w) {
    const ex = this.game.explore;
    const stopping = ride.phase === 'stop';
    // Where the stick (or the keys) points, as the camera sees the ground: that's where to go.
    ex.steer(this._move);
    const stick = this._move.length();
    let push = stopping ? 0 : Math.min(1, stick);
    const steering = !stopping && push > 0.05;
    // (Coasting, "where to" is the way it's going.)
    let tx = steering ? this._move.x / stick : Math.sin(s.yaw);
    let tz = steering ? this._move.z / stick : Math.cos(s.yaw);
    // Against a wall, where to is as much of that as runs along the wall: pushed at one on a
    // slant, it turns to follow it (as a walker slides along one). Square on there's no along.
    let turning = steering;
    if (ride.wallT > 0) {
      ride.wallT -= dt;
      const into = tx * ride.wallX + tz * ride.wallZ;
      const ax = tx - into * ride.wallX;
      const az = tz - into * ride.wallZ;
      const along = Math.hypot(ax, az);
      if (into < 0 && along > 0.15) {
        tx = ax / along;
        tz = az / along;
        push *= along;
        turning = true;
      }
    }
    const err = turning ? wrap(Math.atan2(tx, tz) - s.yaw) : 0;
    const boost = ex.stick.run === 2 || ex.keys.has('ShiftLeft') || ex.keys.has('ShiftRight');
    const top = boost ? BOOST : CRUISE;
    // Pointing back the way you came isn't reverse: it slows, comes round, and goes.
    const ahead = steering ? smoothstep(Math.cos(err), -0.25, 0.55) : 0;
    const want = top * push * ahead;

    // Speed: it builds and falls away without a jolt (the push itself eases in and out).
    const hard = stopping || (steering && ahead < 0.25);
    const most = want > ride.v ? ACCEL * (boost ? 1.3 : 1) : hard ? BRAKE : COAST;
    const pull = clamp((want - ride.v) / 0.45, -most, most);
    ride.a += (pull - ride.a) * ease(hard ? 14 : 7, dt);
    ride.v = Math.max(0, ride.v + ride.a * dt);
    if (want === 0 && ride.v < 0.12) ride.v = ride.a = 0;

    // Heading: round toward where you're pointing, wider the faster you're going. (Standing, it's walked round.)
    const most2 = lerp(TURN_SLOW, TURN_FAST, clamp(ride.v / BOOST, 0, 1));
    const grip = Math.max(clamp(ride.v / 1.2, 0, 1), 0.75 * (1 - clamp(ride.v / 1.5, 0, 1)));
    const rate = turning ? clamp(err * 3.2, -most2, most2) * grip : 0;
    ride.turn += (rate - ride.turn) * ease(8, dt);
    s.yaw = wrap(s.yaw + ride.turn * dt);
    const fx = Math.sin(s.yaw);
    const fz = Math.cos(s.yaw);

    // Along it, a little at a time, each bit past Explore's collide(): what stops a walker stops this.
    const far = ride.v * dt;
    const steps = Math.max(1, Math.ceil(far / STRIDE));
    const x0 = s.x;
    const z0 = s.z;
    const p = w.pos;
    p.x = s.x;
    p.z = s.z;
    let shut = false;
    // (Once even at a standstill, as a walker is: a door swinging open, or the other player, still moves you.)
    for (let n = 0; n < steps; n++) {
      const bx = p.x;
      const bz = p.z;
      p.x += (fx * far) / steps;
      p.z += (fz * far) / steps;
      ex.collide(p);
      if (this._indoors(p.x, p.z)) {
        // A doorway: scooters stay outside.
        p.x = bx;
        p.z = bz;
        shut = true;
        break;
      }
    }
    s.x = p.x;
    s.z = p.z;
    // Up against something: which way it pushed back is remembered for a moment (the steering
    // above runs along it), and what speed was going into it is given up over a moment, not all at
    // once, with a nod.
    const bx = s.x - (x0 + fx * far);
    const bz = s.z - (z0 + fz * far);
    const back = Math.hypot(bx, bz);
    if (shut) ride.wallT = 0; // (a doorway isn't a wall to run along: it just stops there)
    else if (back > 1e-5) {
      ride.wallX = bx / back;
      ride.wallZ = bz / back;
      ride.wallT = 0.25;
    }
    const got = dt > 0 ? Math.max(0, ((s.x - x0) * fx + (s.z - z0) * fz) / dt) : ride.v;
    if (got < ride.v * 0.9) {
      const lost = (ride.v - got) * ease(7, dt);
      ride.nod = Math.min(0.12, ride.nod + lost * 0.02);
      ride.a = Math.min(ride.a, (ACCEL * got) / ride.v);
      ride.v -= lost;
    }
    ride.nod *= 1 - ease(5, dt);
    ride.vel.set(fx * ride.v, 0, fz * ride.v);
    // Into the turn, more the faster (the way the character leans on foot: a left turn leans left).
    s.lean += (clamp(-ride.turn * ride.v * 0.03, -0.3, 0.3) - s.lean) * ease(6, dt);

    // Is that a door ahead? (Looked for a few times a second: the pill then says what to do about it.)
    if (shut) ride.doorT = 1.5;
    ride.doorT -= dt;
    ride.probeT -= dt;
    if (ride.probeT <= 0) {
      ride.probeT = 0.16;
      ride.door = false;
      // (Is there a room ahead at all is the cheap question; whether the way to it is open is asked only then.)
      let room = 0;
      for (let d = 0.3; d <= 2.41 && !room; d += 0.3) if (this._indoors(s.x + fx * d, s.z + fz * d)) room = d;
      if (room) {
        const limits = walkLimits(ex);
        ride.door = true;
        for (let d = 0.3; d < room - 0.01 && ride.door; d += 0.3) ride.door = roomAt(limits, s.x + fx * d, s.z + fz * d, 0);
      }
    }

    if (stopping && ride.v === 0) {
      ride.phase = 'off';
      ride.t = 0;
      ride.to = this._stepOff(s);
    }
  }

  /** Where to step off to: beside it, on whichever side there's room (else right where you are). */
  _stepOff(s) {
    const limits = walkLimits(this.game.explore);
    const fx = Math.sin(s.yaw);
    const fz = Math.cos(s.yaw);
    // (Left of the scooter is +x in its frame: (cos, −sin) on the ground.)
    for (const [side, back] of [[0.62, -0.3], [-0.62, -0.3], [0.62, 0.1], [-0.62, 0.1], [0, -1.1]]) {
      const x = s.x + fz * side + fx * back;
      const z = s.z - fx * side + fz * back;
      if (roomAt(limits, x, z, 0.02) && !this._indoors(x, z)) return { x, z };
    }
    return { x: s.x, z: s.z };
  }

  /** Under a roof? Explore's camera knows every room there is by its ceiling; the open-fronted ones go by name. */
  _indoors(x, z) {
    const ex = this.game.explore;
    if (this._lowOf !== ex.camRects) {
      this._lowOf = ex.camRects;
      this._low = ex.camRects.filter((r) => !r.closed && r.top < ROOF);
      this._named = new Map();
    }
    const within = (r) => x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ;
    if (this._low.some(within) && !ex.camRects.some((r) => !r.closed && r.top >= ROOF && within(r))) return true;
    const zone = ex.lobby?.zoneAt(x, z);
    if (!zone) return false;
    let inside = this._named.get(zone.id);
    if (inside === undefined) this._named.set(zone.id, (inside = INSIDE.test(`${zone.id.replace(/-/g, ' ')} ${zone.name}`)));
    return inside;
  }

  /** Behind you, a little further back the faster you go, and swinging round to follow unless you've just looked about yourself. */
  _updateCamera(dt, w, s, v) {
    const ex = this.game.explore;
    if (v > 0.4 && performance.now() - ex._lastLook > 1200) ex.yaw += wrap(s.yaw + Math.PI - ex.yaw) * Math.min(1, dt * (1.1 + 0.22 * v));
    const dist = ex.dist;
    ex.dist = dist + 0.9 * clamp(v / BOOST, 0, 1);
    ex._updateCamera(dt, w.pos, 1.45 + s.y + DECK.y * (this.ride?.k ?? 0));
    ex.dist = dist;
  }

  // ------------------------------------------------------------- per frame

  /** Per frame, after Explore's update: which one you could get on, and what the pills say. */
  update(dt) {
    const g = this.game;
    const ex = g.explore;
    const street = ex.lobby;
    if (!street) return this._offering('');
    const out = ex.world === 'lobby' && street.active;
    if (out && !this.mesh) this._build(street.group);
    // Whatever else took the walker (the match called you back, the world changed), the ride's over.
    if (this.ride && (ex.cinematic !== this.ride.cine || !ex.active || !out)) this._drop();
    if (!out) {
      this.near = -1;
      this._offering('');
      return;
    }
    this._settle();
    const me = g.players[g.localSide];
    const w = me.walk;
    const ride = this.ride;
    if (ride) {
      this.near = -1;
      this._offering('');
      const off = ride.door || ride.doorT > 0 ? 'Get off to go inside' : 'Get off';
      g.hud.setPrompt(ride.phase === 'ride' ? `<kbd>E</kbd> ${off} · <kbd>B</kbd> Bell` : '');
      return;
    }
    // On foot, with nothing else going on: the nearest parked one within reach.
    let near = -1;
    if (ex.active && w && !w.sit && !ex.cinematic && !ex.seats?.current && !ex.chess?.seated && !ex.hoops?.playing) {
      let best = REACH * REACH;
      this.list.forEach((s, i) => {
        if (s.rider) return;
        // (From the middle of its deck, not from its handlebar.)
        const dx = w.pos.x - (s.x + Math.sin(s.yaw) * RIDER.z);
        const dz = w.pos.z - (s.z + Math.cos(s.yaw) * RIDER.z);
        const d = dx * dx + dz * dz;
        if (d < best) (best = d), (near = i);
      });
    }
    this.near = near;
    this._offering(near >= 0 ? '<kbd>E</kbd> Ride scooter' : '');
  }

  /** What's offered beside the prompt (see the constructor): said, or taken back, at once. */
  _offering(html) {
    if (html === this._offer) return;
    this._offer = html;
    this._say();
  }

  /** Per frame, once the characters are posed: riders onto their scooters, and the scooters where they've got to. */
  pose(dt) {
    if (!this.mesh) return;
    const g = this.game;
    const ride = this.ride;
    if (ride) this._seat(g.players[g.localSide], this.list[ride.i], ride.k, ride.nod);
    const theirs = this.theirs;
    if (theirs) {
      const them = g.players[theirs.side];
      const s = this.list[theirs.i];
      const w = them.walk;
      if (!w || !them.root.visible) this._theirsOff();
      else {
        // It goes where they do (their walk is what the network sends), leaning as they turn.
        const turn = dt > 0 ? wrap(w.yaw - s.yaw) / dt : 0;
        const v = dt > 0 ? Math.hypot(w.pos.x - s.x, w.pos.z - s.z) / dt : 0;
        s.x = w.pos.x;
        s.z = w.pos.z;
        s.yaw = w.yaw;
        s.lean += (clamp(-turn * Math.min(v, BOOST) * 0.03, -0.3, 0.3) - s.lean) * ease(4, dt);
        this._ground(s, them, ease(16, dt));
        theirs.k = Math.min(1, theirs.k + dt / ON);
        this._seat(them, s, smoothstep(theirs.k, 0, 1), 0);
        this._dirty = true;
      }
    }
    if (!this._dirty) return;
    this._dirty = false;
    this.list.forEach((s, i) => {
      _m.compose(_v.set(s.x, s.y, s.z), frame(_q, s, i === ride?.i ? ride.nod : 0), _one);
      this.mesh.setMatrixAt(i, _m);
      // (The patch lies flat on the ground, under the deck.)
      _q2.setFromAxisAngle(UP, s.yaw);
      _m.compose(_v.set(s.x, s.y - s.pitch * 0.3 + 0.004, s.z), _q2, _one);
      this.patch.setMatrixAt(i, _m);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.patch.instanceMatrix.needsUpdate = true;
  }

  /**
   * Puts a character on a scooter: the body over the deck, leaning as the scooter does, a foot
   * ahead of the other on it, and a hand round each grip. `k` is how much of the way (getting on
   * and off run it from 0 to 1 and back): at 0 they're left exactly as they stand.
   */
  _seat(who, s, k, nod) {
    if (k <= 0 || !who.model || !who.walk) return;
    const size = who.def.height / 1.78;
    frame(_q, s, nod);
    _m.compose(_v.set(s.x, s.y, s.z), _q, _one);
    _fwd.set(0, 0, 1).applyQuaternion(_q);
    const root = who.root;

    // The body: over the deck, a little sunk onto bent knees.
    _v.set(0, DECK.y - RIDER.crouch * size, RIDER.z).applyMatrix4(_m);
    root.position.lerp(_v, k);
    root.quaternion.slerp(_q, k);
    root.updateMatrixWorld(true);
    _x.set(1, 0, 0).applyQuaternion(_q); // the scooter's left
    if (who.bones?.spine) turnBone(who.bones.spine, _x, RIDER.lean * k);

    // The feet: one ahead of the other on the deck, flat to it.
    const L = who.legs;
    if (L && who.feet?.l && who.feet.r) {
      const up = (who._ankleRestY ?? 0.09) - (who._soles?.l?.floor ?? 0);
      for (const key of ['l', 'r']) {
        const foot = who.feet[key];
        const [fx, fz, out] = RIDER.feet[key];
        _v.set(fx, DECK.y + up, fz).applyMatrix4(_m);
        foot.getWorldPosition(_v2).lerp(_v, k);
        _v3.copy(_fwd).addScaledVector(_x, key === 'l' ? 0.25 : -0.25); // the knee: ahead, and a little out
        solveLeg(key === 'l' ? L.lUp : L.rUp, key === 'l' ? L.lLow : L.rLow, foot, _v2, _v3);
        if (who.mocap) {
          _q2.copy(_q).multiply(_q3.setFromAxisAngle(UP, out)).multiply(who.mocap.restFoot(key, _q3));
          foot.parent.getWorldQuaternion(_pq).invert();
          foot.quaternion.slerp(_pq.multiply(_q2), k);
          if (who._toeRest && who.toes?.[key]) who.toes[key].quaternion.slerp(who._toeRest[key], k);
        }
        foot.updateMatrixWorld(true);
      }
    }

    // The hands: closed round the grips, palms down, elbows out and down.
    const b = who.bones;
    const hands = who._hands;
    if (b && hands?.l && hands.r) {
      for (const key of ['l', 'r']) {
        const side = key === 'l' ? 1 : -1;
        const H = hands[key];
        const [arm, fore, hand] = key === 'l' ? [b.leftArm, b.leftForeArm, b.leftHand] : [b.rightArm, b.rightForeArm, b.rightHand];
        // The hand's own frame for a thing held across the palm, and the same frame on the bar:
        // the handle along the bar (thumbs inward), the palm down onto it.
        _v.copy(H.thumb).multiplyScalar(Math.cos(SLANT)).addScaledVector(H.fingers, Math.sin(SLANT));
        axes(_m2, _v, H.palm);
        _q3.setFromRotationMatrix(_m2).invert();
        _v.set(-side, 0, 0).applyQuaternion(_q);
        _v2.set(0, -1, 0.2).applyQuaternion(_q);
        axes(_m2, _v, _v2);
        _q2.setFromRotationMatrix(_m2).multiply(_q3); // the hand, in the world
        // The wrist goes where that puts the middle of its grip on the bar's.
        hand.getWorldScale(_v3);
        _v.copy(H.handle).multiply(_v3).applyQuaternion(_q2);
        _v2.set(side * BAR.grip, BAR.y, BAR.z).applyMatrix4(_m).sub(_v);
        hand.getWorldPosition(_v3).lerp(_v2, k);
        _v.set(side * 0.6, -1, -0.3).applyQuaternion(_q);
        solveLeg(arm, fore, hand, _v3, _v);
        fore.getWorldQuaternion(_pq).invert();
        hand.quaternion.slerp(_pq.multiply(_q2), k);
        hand.updateMatrixWorld(true);
        hands.set(key, k > 0.5 ? 'grip' : 'curl', k > 0.5 ? smoothstep(k, 0.5, 1) : 1);
      }
    }
  }

  // -------------------------------------------------------------- the net

  /** What to tell the other player: which scooter you're on (1, 2, …), or nothing. */
  netState() {
    // (Not once you're stepping off it: theirs goes where you do, and it's staying put.)
    return this.ride && this.ride.phase !== 'off' ? this.ride.i + 1 : 0;
  }

  /** The other player (`side`) is on scooter `n` (as netState gives it), or on none. */
  applyRemote(side, n) {
    const i = (n | 0) - 1;
    if (this.theirs && (this.theirs.i !== i || this.theirs.side !== side)) this._theirsOff();
    const s = this.list[i];
    if (!s || this.theirs || s.rider) return;
    s.rider = this.game.players[side];
    this.theirs = { side, i, k: 0 };
  }

  _theirsOff() {
    const theirs = this.theirs;
    if (!theirs) return;
    const them = this.game.players[theirs.side];
    const s = this.list[theirs.i];
    s.rider = null;
    s.lean = STAND;
    them._hands?.set('l', 'curl');
    them._hands?.set('r', 'curl');
    this.theirs = null;
    this._dirty = true;
  }

  // ------------------------------------------------------------- the sound

  /** The motor: a low hum and a thin whine over it, both rising with the speed. Null stops it. Silent when sound effects are off. */
  _hum(ride) {
    const sfx = this.game.sfx;
    const ctx = sfx.ctx;
    let h = this._humming;
    if (!ride) {
      if (!h) return;
      const t = ctx.currentTime;
      h.gain.gain.cancelScheduledValues(t);
      h.gain.gain.setTargetAtTime(0.0001, t, 0.06);
      for (const o of h.all) o.stop(t + 0.5);
      this._humming = null;
      return;
    }
    if (!h) {
      if (!ctx || ctx.state !== 'running' || !sfx.master) return; // (no sound's started yet: look again next frame)
      const low = ctx.createOscillator();
      const high = ctx.createOscillator();
      low.type = 'triangle';
      high.type = 'sine';
      const soft = ctx.createBiquadFilter();
      soft.type = 'lowpass';
      soft.Q.value = 0.6;
      const thin = ctx.createGain();
      thin.gain.value = 0.22;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      low.connect(soft);
      high.connect(thin).connect(soft);
      soft.connect(gain).connect(sfx.master);
      low.start();
      high.start();
      h = this._humming = { low, high, soft, gain, all: [low, high], at: 0 };
    }
    // (Steered a dozen times a second: the ear can't tell, and it's not a thing to do every frame.)
    const t = ctx.currentTime;
    if (t < h.at) return;
    h.at = t + 0.08;
    const k = clamp(ride.v / BOOST, 0, 1);
    h.low.frequency.setTargetAtTime(74 + 120 * k, t, 0.1);
    h.high.frequency.setTargetAtTime(420 + 900 * k, t, 0.1);
    h.soft.frequency.setTargetAtTime(500 + 1500 * k, t, 0.1);
    h.gain.gain.setTargetAtTime(sfx.muted ? 0.0001 : 0.0001 + 0.075 * smoothstep(k, 0.01, 0.45), t, 0.1);
  }

  /** One struck note: a few partials that die away at their own rates. */
  _ping(freq, at, dur, gain) {
    const sfx = this.game.sfx;
    const ctx = sfx.ctx;
    if (!ctx || sfx.muted || ctx.state !== 'running' || !sfx.master) return;
    for (const [mult, level, len] of [[1, 1, 1], [2.76, 0.3, 0.45], [5.4, 0.12, 0.2]]) {
      const t = ctx.currentTime + at;
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = freq * mult;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(gain * level, t + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur * len);
      o.connect(g).connect(sfx.master);
      o.start(t);
      o.stop(t + dur * len + 0.05);
    }
  }

  /** The bell on the handlebar: ding-ding. */
  bell() {
    if (performance.now() - (this._rang ?? -1e9) < 350) return;
    this._rang = performance.now();
    this._ping(2217, 0, 1.1, 0.07);
    this._ping(2217, 0.17, 1.3, 0.06);
  }

  /** Getting on: the two rising notes a hire scooter wakes up with. */
  _chirp() {
    this._ping(880, 0, 0.22, 0.045);
    this._ping(1318.5, 0.11, 0.3, 0.045);
  }
}

// ------------------------------------------------------------------ helpers

/** A scooter's (or its rider's) turn in the world: which way it faces, how it's pitched by the ground and a bump, and its lean. */
function frame(out, s, nod = 0) {
  // (Pitch is nose up; a turn about +x takes the nose down. Lean as the character's own: about the way ahead.)
  return out.setFromEuler(_e.set(-s.pitch + nod, s.yaw, s.lean));
}

/** A rotation whose first axis is `a` and whose second is `p`, squared up against it. */
function axes(out, a, p) {
  _x.copy(a).normalize();
  _y.copy(p).addScaledVector(_x, -p.dot(_x)).normalize();
  _z.crossVectors(_x, _y);
  return out.makeBasis(_x, _y, _z);
}

/** Turns a bone about an axis given in the world, whatever its own frame. */
function turnBone(bone, axis, angle) {
  _q2.setFromAxisAngle(axis, angle);
  bone.getWorldQuaternion(_q3).premultiply(_q2);
  bone.parent.getWorldQuaternion(_pq).invert();
  bone.quaternion.copy(_pq.multiply(_q3));
  bone.updateMatrixWorld(true);
}

/**
 * Could a walker's centre be at (x, z), with `spare` metres to spare from anything solid? The
 * same two questions collide() asks (see walkLimits), without moving anybody.
 */
export function roomAt(limits, x, z, spare) {
  // (The street's floor is thousands of narrow strips side by side: the room is asked of the floor as a whole.)
  const floor = (px, pz) => limits.rects.some((r) => px >= r.minX && px <= r.maxX && pz >= r.minZ && pz <= r.maxZ);
  if (!floor(x, z)) return false;
  if (spare > 0 && !(floor(x + spare, z) && floor(x - spare, z) && floor(x, z + spare) && floor(x, z - spare))) return false;
  const keep = (limits.radius + spare) ** 2 - 1e-9;
  for (const c of limits.colliders) {
    const dx = x - clamp(x, c.minX, c.maxX);
    const dz = z - clamp(z, c.minZ, c.maxZ);
    if (dx * dx + dz * dz < keep) return false;
  }
  return true;
}

/** One scooter, all its parts in one piece, coloured by its corners. `round`: smoother wheels and tubes. */
function shape(round) {
  const parts = [];
  const sides = round ? 8 : 6;
  const add = (geometry, color) => {
    geometry.deleteAttribute('uv');
    const rgb = new THREE.Color(color);
    const colors = new Float32Array(geometry.attributes.position.count * 3);
    for (let i = 0; i < colors.length; i += 3) rgb.toArray(colors, i);
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    parts.push(geometry);
  };
  /** A tube from a to b ([x, y, z] each). */
  const tube = (a, b, radius, color, n = sides) => {
    const from = new THREE.Vector3(...a);
    const along = new THREE.Vector3(...b).sub(from);
    const g = new THREE.CylinderGeometry(radius, radius, along.length(), n);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, along.clone().normalize()));
    from.addScaledVector(along, 0.5);
    add(g.translate(from.x, from.y, from.z), color);
  };
  const box = (w, h, d, x, y, z, color, tilt = 0) => add(new THREE.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z), color);

  // Wheels: a tyre and a hub each.
  for (const z of [AXLE.front, AXLE.rear]) {
    add(new THREE.TorusGeometry(AXLE.r - 0.028, 0.028, round ? 7 : 5, round ? 20 : 12).rotateY(Math.PI / 2).translate(0, AXLE.r, z), RUBBER);
    add(new THREE.CylinderGeometry(0.086, 0.086, 0.058, round ? 14 : 8).rotateZ(Math.PI / 2).translate(0, AXLE.r, z), '#424747');
  }
  // The deck, its rubber mat, and the chassis turning up under the stem.
  const mid = (DECK.z0 + DECK.z1) / 2;
  const long = DECK.z1 - DECK.z0;
  box(DECK.w, 0.05, long, 0, DECK.y - 0.031, mid, WHITE);
  box(DECK.w - 0.012, 0.008, long - 0.07, 0, DECK.y - 0.003, mid - 0.01, DARK);
  tube([0, 0.125, DECK.z1 - 0.03], [0, 0.5, 0.135], 0.043, WHITE);
  tube([0, 0.3, 0.173], [0, 0.51, 0.143], 0.044, WHITE);
  for (const x of [-0.045, 0.045]) tube([x, AXLE.r, AXLE.front], [x * 0.93, 0.327, 0.154], 0.021, WHITE, 6);
  // The battery, low behind the stem.
  box(0.126, 0.215, 0.085, 0, 0.332, 0.045, '#bfc4c1', 0.27);
  // The stem, up and back to the bars, with its collar.
  tube([0, 0.51, 0.143], [0, BAR.y, BAR.z], 0.035, GREEN);
  tube([0, 0.586, 0.125], [0, 0.63, 0.114], 0.04, DARK);
  // The bars: a green middle, a rubber grip at each end, the display, the lamp and the bell.
  tube([-0.128, BAR.y, BAR.z], [0.128, BAR.y, BAR.z], 0.027, GREEN);
  for (const side of [-1, 1]) tube([side * 0.122, BAR.y, BAR.z], [side * 0.246, BAR.y - 0.005, BAR.z - 0.016], 0.0175, RUBBER);
  add(new THREE.SphereGeometry(1, round ? 10 : 6, round ? 6 : 4).scale(0.064, 0.016, 0.055).translate(0, BAR.y + 0.015, BAR.z - 0.004), DARK);
  tube([0, BAR.y - 0.014, BAR.z + 0.018], [0, BAR.y - 0.013, BAR.z + 0.05], 0.019, '#f2f4ea', 6);
  add(new THREE.SphereGeometry(0.021, round ? 8 : 6, round ? 5 : 4).translate(0.092, BAR.y + 0.03, BAR.z), ALLOY);
  // Over the back wheel: the guard, a green flash on each side, the tail lamp. And the stand.
  add(new THREE.TorusGeometry(AXLE.r + 0.03, 0.011, 4, round ? 8 : 5, 2.1).rotateY(-Math.PI / 2).scale(4.6, 1, 1).rotateX(-0.45).translate(0, AXLE.r, AXLE.rear), DARK);
  for (const x of [-0.058, 0.058]) box(0.006, 0.062, 0.15, x, 0.215, AXLE.rear - 0.01, '#8bc575');
  box(0.05, 0.034, 0.012, 0, 0.2, AXLE.rear - 0.142, '#9e3433');
  tube([0.04, 0.114, -0.09], [0.082, 0.012, -0.17], 0.007, DARK, 5);

  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  merged.computeBoundingSphere();
  return merged;
}

/** The soft patch under one: dark in the middle, nothing at its edge. */
function patch() {
  const n = 14;
  const positions = [0, 0, 0];
  const colors = [0.05, 0.05, 0.05, 0.46];
  const index = [];
  const mid = (AXLE.front + AXLE.rear) / 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    positions.push(Math.sin(a) * 0.23, 0, Math.cos(a) * 0.64);
    colors.push(0.05, 0.05, 0.05, 0);
    index.push(0, 1 + i, 1 + ((i + 1) % n));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  g.setIndex(index);
  g.translate(0, 0, mid);
  return g;
}
