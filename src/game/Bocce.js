import * as THREE from 'three';
import '../ui/bocce.css';
import { quality } from '../render/Quality.js';
import { solveLeg } from '../characters/Character.js';
import { walkLimits } from '../world/Explore.js';
import { roomAt } from '../world/Scooter.js';
import { courts as OUTLINES } from '../world/MarketApproach.js';
import { BALL, JACK, RELEASE, STEP, PALLINO, LEVELS, Court, Plan, makeBall, launch, step, speedFor, standing, nextThrow, pallinoThrow, unsteady, random } from './BoccePhysics.js';

/**
 * Bocce, on the two courts by One Market (world/MarketApproach.js lays them out, with
 * world/BocceTerrace.js round them): you against the computer, four balls each, first to seven.
 *
 *   F (or its pill) at the end of a court → play
 *   point (the mouse, A / D, or a finger slid sideways) → which way to throw
 *   hold (the button, Space, or the finger)             → a ring runs out along that line, and back
 *   let go                                              → the ball's thrown to stop where the ring was
 *   F                                                   → leave: you're walking again, where you stood
 *
 * The frame's first throw is the pallino, the small pale ball. After that whoever isn't closest to
 * it throws, until they are or have none left; then the closest side scores a point for each ball
 * nearer than the other's best, and throws the next pallino.
 *
 * How the balls move, who's closest and what the computer throws are in BoccePhysics.js, which
 * knows nothing about the picture. This is the rest: the balls and the ring (three draw calls for
 * both courts, lit by the street's own sun, casting nothing), the camera, the thrower, the score.
 * A game is one of Explore's "cinematics", as a scooter ride is: Explore hands over the walker and
 * the camera and takes them back afterwards.
 */

/** First to this many points, with this many balls a side. */
const TO = 7;
const EACH = 4;
/** Where you stand, from the face of the board you throw over (m, behind it), and where the ball leaves your hand from there. */
const STAND = -0.5;
const HAND = { fwd: 0.78, side: -0.2 };
/** Where the computer's leave from: [along, across]. */
const THEIRS = [0.3, 0];
/** How fast the ring runs (m/s), how long a press has to last to be a throw (s), and how long the swing takes (s; the ball goes at LET_GO of it). */
const SWEEP = 4.8;
const HOLD = 0.2;
const SWING = 0.36;
const LET_GO = 0.72;
/** How far either side of straight you can throw (rad), and how far a finger's slide turns it (rad a pixel). */
const AIM = 0.5;
const SLIDE = 0.0016;
/** How far before and past the pallino the ring runs (m). */
const LEAD = 7;
/** Near enough the end of a court to be offered a game (m). */
const REACH = 2.2;

const COLORS = { jack: '#ffd21f', you: '#2b6fd6', them: '#d23c2e' };
const NAMES = ['You', 'Computer'];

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
const _s = new THREE.Vector3();
const _c = new THREE.Color();
const _ray = new THREE.Raycaster();
const _ndc = new THREE.Vector2();
const UP = new THREE.Vector3(0, 1, 0);
const NO_TURN = new THREE.Quaternion();

export class Bocce {
  constructor(game) {
    this.game = game;
    /** The courts, once the street's there: { court, y, spot, stand, rack }. */
    this.courts = null;
    /** The game in progress, if you're in one. */
    this.play = null;
    /** How many you've finished, and won (for the checks, and the narrator if he ever cares). */
    this.games = 0;
    this.won = 0;
    this.rng = random((Date.now() & 0xffffff) + 1);
    /** The computer throws yours as well as its own (stream/Stream.js: nobody's playing). */
    this.auto = false;
    this._events = [];
    this._hold = null;
    this._shown = '';
    this._buildPanel();
    this._bind(game.renderer.domElement);
  }

  // ------------------------------------------------------------------ build

  /** The picture setting changed (render/Quality.js): rounder or plainer balls. */
  refit() {
    if (!this.mesh || this._fitted === quality.name) return;
    this._fitted = quality.name;
    this.mesh.geometry.dispose();
    this.mesh.geometry = sphere(quality.name !== 'low');
  }

  _build(street) {
    const ex = this.game.explore;
    const me = this.game.players[this.game.localSide];
    const limits = walkLimits(ex, null);
    this.courts = [];
    for (const outline of OUTLINES) {
      // Thrown from whichever end there's somewhere to stand.
      let court = null;
      for (const end of [0, 1]) {
        const c = new Court(outline, end);
        const [x, z] = c.world(STAND - 0.4, 0);
        if (c.length > PALLINO.near + PALLINO.far + 2 && roomAt(limits, x, z, 0.05)) court = court ?? c;
      }
      if (!court) continue;
      const i = this.courts.length;
      const [x, z] = court.world(STAND, 0);
      const [sx, sz] = court.world(STAND - 0.3, 0);
      const [mx, mz] = court.world(court.length / 2, 0);
      const [lo, hi] = court.span(BALL.r + 0.04, 0.2);
      // Waiting along the board you throw over: yours on your left, theirs on your right, the pallino by yours.
      const rack = [court.world(JACK.r + 0.04, hi - EACH * 0.13 - 0.05)];
      for (let k = 0; k < EACH; k++) rack.push(court.world(BALL.r + 0.04, hi - k * 0.13));
      for (let k = 0; k < EACH; k++) rack.push(court.world(BALL.r + 0.04, lo + k * 0.13));
      this.courts.push({
        i,
        court,
        y: street.groundAt(mx, mz, me),
        stand: { x, z },
        rack,
        spot: { id: 'bocce', label: 'Play bocce', x: sx, z: sz, r: REACH, act: () => this.start(i) },
      });
    }
    const n = Math.max(1, this.courts.length * (1 + 2 * EACH));
    this._fitted = quality.name;
    // Every ball on both courts is one mesh: the street's sun and sky light it like everything else out there.
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.05 });
    this.mesh = new THREE.InstancedMesh(sphere(quality.name !== 'low'), material, n);
    this.mesh.name = 'bocce balls';
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;
    // A soft dark patch under each, in place of a shadow.
    const under = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.patch = new THREE.InstancedMesh(disc(), under, n);
    this.patch.name = 'bocce ball patches';
    this.patch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.patch.frustumCulled = false;
    this.patch.renderOrder = 2;
    for (const c of this.courts)
      for (let k = 0; k < 1 + 2 * EACH; k++) this.mesh.setColorAt(c.i * (1 + 2 * EACH) + k, _c.set(k === 0 ? COLORS.jack : k <= EACH ? COLORS.you : COLORS.them));
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    // The line you're throwing along and the ring at the end of it (and, when a frame's scored, a ring round each ball that counted).
    this.guide = new Guide();
    street.group.add(this.mesh, this.patch, this.guide.mesh);
    this._dirty = true;
  }

  _buildPanel() {
    const el = (this.panel = document.createElement('div'));
    el.className = 'bocce';
    el.hidden = true;
    const pips = '<i></i>'.repeat(EACH);
    el.innerHTML = `<div class="bc-board">
        <div class="bc-side you"><span class="nm">${NAMES[0]}</span><span class="bc-pips">${pips}</span><b class="sc">0</b></div>
        <span class="bc-mid">first to ${TO}</span>
        <div class="bc-side them"><b class="sc">0</b><span class="bc-pips">${pips}</span><span class="nm">${NAMES[1]}</span></div>
      </div>
      <div class="bc-turn"></div><div class="bc-hint"></div>`;
    this.game.hud.el.appendChild(el);
  }

  // ------------------------------------------------------------------ input

  _bind(dom) {
    this.dom = dom;
    dom.addEventListener('pointerdown', (e) => {
      const p = this.play;
      if (!p || e.button > 0) return;
      if (p.phase === 'over' || p.phase === 'frameEnd') return this._next(p);
      if (p.phase !== 'aim' || this._hold) return;
      if (e.pointerType !== 'touch') this._point(p, e);
      if (this._press(p)) this._hold = { id: e.pointerId, touch: e.pointerType === 'touch', x: e.clientX };
    });
    window.addEventListener('pointermove', (e) => {
      const p = this.play;
      if (!p || (p.phase !== 'aim' && p.phase !== 'charge') || p.turn !== 0) return;
      const h = this._hold;
      if (e.pointerType !== 'touch') this._point(p, e);
      else if (h?.touch && h.id === e.pointerId) {
        // A finger turns it from where it was: a slide to the right throws further right.
        p.aim.a = clamp(p.aim.a - (e.clientX - h.x) * SLIDE, -AIM, AIM);
        h.x = e.clientX;
      }
    });
    const up = (e) => {
      if (this._hold?.id !== e.pointerId) return;
      this._hold = null;
      if (this.play) this._release(this.play, e.type === 'pointercancel');
    };
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (e) => {
      const p = this.play;
      if (!p || e.code !== 'Space' || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      if (e.repeat) return;
      if (p.phase === 'over' || p.phase === 'frameEnd') return this._next(p);
      if (p.phase === 'aim' && !this._hold && this._press(p)) this._hold = { id: 'key' };
    });
    window.addEventListener('keyup', (e) => {
      if (e.code !== 'Space' || this._hold?.id !== 'key') return;
      this._hold = null;
      if (this.play) this._release(this.play);
    });
    window.addEventListener('blur', () => {
      this._hold = null;
      if (this.play) this._release(this.play, true);
    });
  }

  /** The mouse points at the court: throw along the line to there. */
  _point(p, e) {
    const r = this.dom.getBoundingClientRect();
    _ray.setFromCamera(_ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.game.camera);
    const { origin, direction } = _ray.ray;
    if (direction.y > -1e-3) return;
    const k = (p.c.y - origin.y) / direction.y;
    const [s, t] = p.c.court.local(origin.x + direction.x * k, origin.z + direction.z * k);
    // (Where it leaves the hand turns with the throw: twice round settles it.)
    let a = p.aim.a;
    for (let n = 0; n < 2; n++) {
      const [fs, ft] = from(0, a);
      if (s - fs < 0.5) return;
      a = clamp(Math.atan2(t - ft, s - fs), -AIM, AIM);
    }
    p.aim.a = a;
  }

  /** The hold begins. */
  _press(p) {
    if (p.phase !== 'aim') return false;
    p.phase = 'charge';
    p.t = 0;
    p.ring = { at: performance.now(), d: this._range(p)[0] };
    return true;
  }

  /** The hold ends: thrown to where the ring had got to, unless it was only a tap (or the finger was taken away). */
  _release(p, lost = false) {
    if (p.phase !== 'charge') return;
    const d = this._ringAt(p, performance.now());
    if (lost || p.t < HOLD || d === null) {
      p.phase = 'aim';
      p.t = 0;
      return;
    }
    p.shot = { a: p.aim.a, d };
    p.phase = 'swing';
    p.t = 0;
    p.cut = true;
  }

  /** How near and how far the ring runs for this throw (m from the hand). */
  _range(p) {
    const L = p.c.court.length;
    if (p.what === 'pallino') return [PALLINO.near, L - PALLINO.far];
    const [js, jt] = p.c.court.local(p.jack.x, p.jack.z);
    const [fs, ft] = from(p.turn, p.aim.a);
    const dj = Math.hypot(js - fs, jt - ft);
    const far = L - 0.3 - fs;
    return [clamp(dj - LEAD, 2, far - 4), Math.min(far, dj + LEAD)];
  }

  /** Where the ring is at `now` (m from the hand): out and back between the two, from a moment after the press. Null before it's set off. */
  _ringAt(p, now) {
    const t = (now - p.ring.at) / 1000 - HOLD;
    if (t < 0) return null;
    const [lo, hi] = this._range(p);
    const span = Math.max(0.01, hi - lo);
    const k = ((t * SWEEP) / span) % 2;
    return lo + span * (k < 1 ? k : 2 - k);
  }

  // ----------------------------------------------------------- in and out

  /** Start a game on court `i`. */
  start(i) {
    const g = this.game;
    const ex = g.explore;
    const me = g.players[g.localSide];
    const w = me.walk;
    const c = this.courts?.[i];
    if (this.play || !c || !w || ex.cinematic || !ex.active) return false;
    const balls = [makeBall(-1, 0)];
    for (const side of [0, 1]) for (let k = 0; k < EACH; k++) balls.push(makeBall(side, balls.length));
    const p = (this.play = {
      c,
      balls,
      jack: balls[0],
      turns: balls.map(() => new THREE.Quaternion()),
      from: { x: w.pos.x, z: w.pos.z, yaw: w.yaw, cam: ex.yaw, pitch: ex.pitch },
      phase: 'enter',
      t: 0,
      score: [0, 0],
      frame: 0,
      left: [EACH, EACH],
      first: 0,
      turn: 0,
      last: 0,
      what: 'pallino',
      aim: { a: 0 },
      ring: null,
      shot: null,
      st: standing([], null),
      lunge: 0,
      arm: 0,
      armK: 0,
      blend: 1,
      hand: new THREE.Vector3(),
      focus: new THREE.Vector3(),
      cam: { pos: g.camera.position.clone(), look: ex._camLook.clone() },
      cut: false,
      acc: 0,
      throws: 0,
    });
    p.cine = ex.cinematic = { play: true, bocce: true, update: (dt) => this._playing(dt), onF: () => this.leave() };
    this._hold = null;
    this.panel.hidden = false;
    this.dom.style.cursor = 'crosshair';
    g.hud.el.classList.add('seated');
    g.hud.message('');
    g.emit('bocce', { start: true });
    return true;
  }

  /** Leave the game: back to where you stood, walking. */
  leave() {
    const p = this.play;
    if (!p || p.phase === 'leave') return;
    p.phase = 'leave';
    p.t = 0;
    this._hold = null;
    this._tidy(p);
  }

  /** The balls back where they wait, and nothing of the game left on screen. */
  _tidy(p) {
    for (const b of p.balls) Object.assign(b, { live: false, moving: false, y: 0, vx: 0, vz: 0, vy: 0 });
    for (const q of p.turns) q.identity();
    this.guide.draw([]);
    this.panel.hidden = true;
    this._shown = '';
    this.game.hud.el.classList.remove('seated');
    this._dirty = true;
  }

  /** The game's over, wherever it had got to: something else has the walker now, or you've walked back. */
  _drop() {
    const p = this.play;
    if (!p) return;
    const ex = this.game.explore;
    const me = this.game.players[this.game.localSide];
    if (p.phase !== 'leave') this._tidy(p);
    if (ex.cinematic === p.cine) ex.cinematic = null;
    this.play = null;
    this._hold = null;
    me._hands?.set('r', 'curl');
    this.dom.style.cursor = ex.active ? 'grab' : '';
    this.game.hud.setPrompt('');
    this.game.emit('bocce', { start: false });
  }

  // ---------------------------------------------------------------- the game

  /** A new frame: everything back in hand, and the pallino to whoever's it is. */
  _frame(p) {
    for (const b of p.balls) Object.assign(b, { live: false, moving: false, y: 0, vx: 0, vz: 0, vy: 0 });
    p.frame++;
    p.left = [EACH, EACH];
    p.what = 'pallino';
    p.st = standing([], null);
    this._turn(p, p.first);
  }

  _turn(p, side) {
    p.turn = side;
    p.plan = null;
    p.shot = null;
    p.ringD = null;
    p.phase = side === 0 ? 'aim' : 'think';
    p.t = 0;
    // (You begin pointed at the pallino: it's what you're most likely after.)
    if (side === 0 && p.jack.live) {
      const [js, jt] = p.c.court.local(p.jack.x, p.jack.z);
      let a = 0;
      for (let n = 0; n < 2; n++) {
        const [fs, ft] = from(0, a);
        a = clamp(Math.atan2(jt - ft, js - fs), -AIM, AIM);
      }
      p.aim.a = a;
    } else if (side === 0) p.aim.a = 0;
  }

  /** The ball leaves the hand. */
  _launch(p) {
    const court = p.c.court;
    const side = p.turn;
    const pallino = p.what === 'pallino';
    const ball = pallino ? p.jack : p.balls.find((b) => b.side === side && !b.live);
    const [fs, ft] = from(side, p.shot.a);
    const { a, d } = pallino ? this._legal(p, p.shot.a, p.shot.d) : p.shot;
    if (!pallino) p.left[side]--;
    const [x, z] = court.world(fs, ft);
    launch(ball, x, z, court.yaw + a, speedFor(d, pallino ? JACK : BALL));
    p.thrown = ball;
    p.last = side;
    p.throws++;
    p.phase = 'roll';
    p.t = 0;
    p.acc = 0;
    p.blend = side === 0 ? 0 : 1;
    p.ringD = null;
    this._whoosh();
  }

  /** Wherever the pallino's sent, it's to lie where a frame can be played round it: the throw that does that (the ring shows it). */
  _legal(p, a, d) {
    const court = p.c.court;
    const [fs, ft] = from(p.turn, a);
    const s = clamp(fs + Math.cos(a) * d, PALLINO.near, court.length - PALLINO.far);
    const [lo, hi] = court.span(s, PALLINO.side);
    const t = clamp(ft + Math.sin(a) * d, lo, hi);
    return { a: Math.atan2(t - ft, s - fs), d: Math.hypot(s - fs, t - ft) };
  }

  /** Everything's stopped: whose throw now? */
  _after(p) {
    if (p.what === 'pallino') {
      p.what = 'ball';
      return this._turn(p, p.turn);
    }
    p.st = standing(p.balls, p.jack);
    const next = nextThrow(p.st, p.left, p.last);
    if (next >= 0) return this._turn(p, next);
    // The frame's done.
    const { lead, points } = p.st;
    if (lead >= 0) p.score[lead] += points;
    p.phase = 'frameEnd';
    p.t = 0;
    p.said = lead < 0 ? 'No score' : lead === 0 ? `You score ${points}` : `The computer scores ${points}`;
    if (Math.max(...p.score) >= TO) {
      const won = p.score[0] > p.score[1];
      this.games++;
      if (won) this.won++;
      p.said = won ? 'You win!' : 'The computer wins';
      this.game.sfx.ding?.(won);
      this.game.emit('bocce', { over: true, won });
      p.phase = 'over';
    } else this.game.sfx.point?.(lead === 0);
  }

  /** A tap, a click or Space between frames (and when the game's over): on with it. */
  _next(p) {
    if (p.phase === 'frameEnd' && p.t > 0.7) p.t = 99;
    else if (p.phase === 'over' && p.t > 1) {
      p.score = [0, 0];
      p.frame = 0;
      p.first = 0;
      this._frame(p);
    }
  }

  /** One frame of a game: Explore calls it in place of walking (it's the cinematic's update). */
  _playing(dt) {
    const g = this.game;
    const ex = g.explore;
    const p = this.play;
    const w = g.players[g.localSide].walk;
    if (!p || !w) return;
    const court = p.c.court;
    p.t += dt;
    w.speed = 0;
    let lunge = 0;
    let arm = 0;
    let holding = false;

    if (p.phase === 'enter') {
      if (this._walk(w, p.c.stand, dt)) this._frame(p);
    } else if (p.phase === 'leave') {
      if (this._walk(w, p.from, dt)) {
        w.yaw = p.from.yaw;
        ex.yaw = p.from.cam;
        ex.pitch = p.from.pitch;
        this._camera(p, dt);
        // (Explore's own camera takes it up from where this one is.)
        ex._camPos.copy(p.cam.pos);
        ex._camLook.copy(p.cam.look);
        return this._drop();
      }
    } else if (p.phase === 'aim' || p.phase === 'charge') {
      if (this.auto && p.turn === 0) this._autoThrow(p, dt);
      // A / D or the arrows turn it too: gently at first, for the fine work.
      const k = ex.keys;
      const turn = (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) - (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0);
      p.keyT = turn ? (p.keyT ?? 0) + dt : 0;
      if (turn) p.aim.a = clamp(p.aim.a + turn * dt * lerp(0.07, 0.45, smoothstep(p.keyT, 0.15, 0.9)), -AIM, AIM);
      holding = true;
      lunge = p.phase === 'charge' ? 0.55 : 0.12;
      arm = p.phase === 'charge' ? -1 : 0;
      p.ringD = p.phase === 'charge' ? this._ringAt(p, performance.now()) : null;
    } else if (p.phase === 'swing') {
      const k = p.t / SWING;
      holding = true;
      lunge = lerp(0.55, 1, smoothstep(k, 0, LET_GO));
      arm = lerp(-1, 1, smoothstep(k, 0, LET_GO));
      if (k >= LET_GO) this._launch(p);
    } else if (p.phase === 'think') {
      // The computer makes up its mind a little a frame (it tries its throws out: BoccePhysics.Plan).
      const level = LEVELS[g.difficulty] ?? LEVELS.medium;
      if (!p.plan) p.plan = p.what === 'pallino' ? { best: pallinoThrow(court, THEIRS, this.rng), run: () => true, pallino: true } : new Plan(court, p.balls, p.jack, 1, THEIRS, level);
      if (p.plan.run(1.5) && p.t > 0.9) {
        p.shot = p.plan.pallino ? p.plan.best : unsteady(p.plan.best, level, this.rng);
        p.shot.a = clamp(p.shot.a, -AIM, AIM);
        p.aim.a = p.shot.a;
        p.phase = 'show';
        p.t = 0;
      }
    } else if (p.phase === 'show') {
      // Where it's sending it: its ring runs out to the place, so you see what's coming.
      const k = smoothstep(p.t, 0, 0.8);
      p.ringD = lerp(Math.max(1, p.shot.d - 6), p.shot.d, k * (2 - k));
      if (p.t > 1) {
        p.cut = true;
        this._launch(p);
      }
    } else if (p.phase === 'roll') {
      p.acc += dt;
      let moving = true;
      let n = 0;
      while (p.acc >= STEP && n++ < 12) {
        moving = step(court, p.balls, this._events);
        p.acc -= STEP;
      }
      if (n > 12) p.acc = 0;
      this._hear();
      p.blend = Math.min(1, p.blend + dt / 0.09);
      // (The arm follows through, and you stand up again.)
      lunge = lerp(1, 0, smoothstep(p.t, 0.1, 0.7));
      arm = lerp(1, 1.6, smoothstep(p.t, 0, 0.18));
      holding = p.last === 0 && p.t < 0.5;
      if (!moving && p.t > 0.3) {
        p.phase = 'settle';
        p.t = 0;
      }
    } else if (p.phase === 'settle') {
      if (p.t > 0.75) this._after(p);
    } else if (p.phase === 'frameEnd') {
      if (p.t > 3.2) {
        if (p.st.lead >= 0) p.first = p.st.lead;
        this._frame(p);
      }
    }

    // The thrower: facing the way the throw's going, down into it and up again.
    if (p.phase !== 'enter' && p.phase !== 'leave') {
      w.pos.x = p.c.stand.x;
      w.pos.z = p.c.stand.z;
      w.yaw = court.yaw + (p.turn === 0 ? p.aim.a * 0.6 : 0);
    }
    const mine = p.turn === 0 && holding;
    p.lunge += ((mine ? lunge : 0) - p.lunge) * ease(p.phase === 'swing' ? 30 : 7, dt);
    p.arm = p.phase === 'swing' || (p.phase === 'roll' && p.last === 0) ? arm : p.arm + ((mine ? arm : 0) - p.arm) * ease(6, dt);
    p.armK += ((mine ? 1 : 0) - p.armK) * ease(mine ? 12 : 4, dt);
    this._camera(p, dt);
    this._panelFor(p);
    this.guide.draw(this._marks(p));
  }

  /**
   * With `auto` on (stream/Stream.js: nobody's playing), your throws are chosen as the computer chooses its
   * own and made the way a hand makes them: turned to, held while the ring runs out, and let go as it gets there.
   */
  _autoThrow(p, dt) {
    const court = p.c.court;
    const level = LEVELS[this.game.difficulty] ?? LEVELS.medium;
    if (!p.plan) {
      const hand = from(0, 0);
      p.plan = p.what === 'pallino' ? { best: pallinoThrow(court, hand, this.rng), run: () => true, pallino: true } : new Plan(court, p.balls, p.jack, 0, hand, level);
      p.plan.hand = hand;
    }
    const plan = p.plan;
    if (p.phase === 'aim') {
      if (!plan.run(1.5) || p.t < 1.2) return;
      if (!plan.throw) {
        const best = plan.pallino ? plan.best : unsteady(plan.best, level, this.rng);
        // Where that would stop, as thrown from a hand that turns with the throw.
        const s = plan.hand[0] + Math.cos(best.a) * best.d;
        const t = plan.hand[1] + Math.sin(best.a) * best.d;
        let a = best.a;
        let d = best.d;
        for (let n = 0; n < 2; n++) {
          const [fs, ft] = from(0, a);
          a = clamp(Math.atan2(t - ft, s - fs), -AIM, AIM);
          d = Math.hypot(s - fs, t - ft);
        }
        plan.throw = { a, d };
      }
      const turn = plan.throw.a - p.aim.a;
      p.aim.a += clamp(turn, -dt * 0.4, dt * 0.4);
      if (Math.abs(turn) < 0.003) this._press(p);
    } else if (plan.throw) {
      const [lo, hi] = this._range(p);
      const d = clamp(plan.throw.d, lo + 0.05, hi - 0.05);
      const ring = this._ringAt(p, performance.now());
      if (p.t >= HOLD && ring !== null && Math.abs(ring - d) <= SWEEP * dt * 0.6 + 0.04) {
        p.shot = { a: p.aim.a, d: ring };
        p.phase = 'swing';
        p.t = 0;
        p.cut = true;
      }
    }
  }

  /** Walks you to (x, z): true once you're there. (It's a couple of steps over open grass.) */
  _walk(w, to, dt) {
    const dx = to.x - w.pos.x;
    const dz = to.z - w.pos.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) {
      w.pos.x = to.x;
      w.pos.z = to.z;
      w.speed = 0;
      return true;
    }
    const v = clamp(d * 4, 0.5, 1.5);
    const far = Math.min(d, v * dt);
    w.pos.x += (dx / d) * far;
    w.pos.z += (dz / d) * far;
    w.yaw = Math.atan2(dx, dz);
    w.speed = v;
    return false;
  }

  /** What's drawn on the court just now: the line of the throw and its ring, a fine ring round the pallino, and one round each ball that scored. */
  _marks(p) {
    const ph = p.phase;
    const list = ph === 'aim' || ph === 'charge' || ph === 'show' ? this._aimGuide(p, p.ringD ?? null) : [];
    const y = p.c.y;
    if (ph === 'frameEnd' || ph === 'over') for (const b of p.st.scoring) list.push({ ring: true, x: b.x, z: b.z, y, r: BALL.r + 0.05, w: 0.03, color: p.st.lead === 0 ? '#9cc3ff' : '#ff9d92', alpha: 0.95 });
    if (p.jack.live && !p.jack.moving && ph !== 'leave') list.push({ ring: true, x: p.jack.x, z: p.jack.z, y, r: JACK.r + 0.07, w: 0.018, color: '#ffffff', alpha: 0.85 });
    return list;
  }

  /** The line of the throw, as far as the first board in its way, and the ring where it would stop (`d` metres on; null: no ring yet). */
  _aimGuide(p, d) {
    const court = p.c.court;
    const pallino = p.what === 'pallino';
    const [fs, ft] = from(p.turn, p.aim.a);
    // (The pallino's ring is where it will really lie: _legal.)
    let a = p.aim.a;
    if (pallino && d !== null) ({ a, d } = this._legal(p, a, d));
    let most = 60;
    const [x0, z0] = court.world(fs, ft);
    const yaw = court.yaw + a;
    const dx = Math.sin(yaw);
    const dz = Math.cos(yaw);
    for (const w of court.walls) {
      const into = w.nx * dx + w.nz * dz;
      if (into < -1e-6) most = Math.min(most, (w.d + BALL.r - w.nx * x0 - w.nz * z0) / into);
    }
    const mine = p.turn === 0;
    const end = pallino ? Math.min(most, this._range(p)[1]) : most;
    const list = [{ x: x0, z: z0, x1: x0 + dx * end, z1: z0 + dz * end, y: p.c.y, w: 0.03, color: mine ? '#dbe8ff' : '#ffd9d3', alpha: 0.5 }];
    if (d !== null) {
      const at = Math.min(d, most);
      const x = x0 + dx * at;
      const z = z0 + dz * at;
      // (Seen from the far end of the court it's drawn bigger, to be seen at all.)
      const big = clamp(this.game.camera.position.distanceTo(_v.set(x, p.c.y, z)) / 7, 1, 3.5);
      // (Stopped by a board before it gets there: the ring's on the board, and thinner.)
      list.push({ ring: true, x, z, y: p.c.y, r: (pallino ? 0.16 : BALL.r + 0.05) * big, w: (d > most ? 0.02 : 0.04) * big, color: '#ffffff', alpha: 0.95 });
      p.ringAt = [x, z];
    } else p.ringAt = null;
    return list;
  }

  // -------------------------------------------------------------- the camera

  _camera(p, dt) {
    const g = this.game;
    const cam = g.camera;
    const court = p.c.court;
    const [ux, uz] = court.u;
    const y = p.c.y;
    const want = _v;
    const look = _v2;
    const ph = p.phase;
    // The head of the game: the pallino, and whatever's lying round it.
    const jack = p.jack;
    const [hx, hz] = jack.live ? [jack.x, jack.z] : court.world(court.length * 0.5, 0);
    p.focus.lerp(_v3.set(hx, y, hz), p.focus.lengthSq() ? ease(4, dt) : 1);
    const half = Math.atan(Math.tan((cam.fov * Math.PI) / 360) * Math.min(1, cam.aspect));
    const far = Math.max(4.4, 2.1 / Math.tan(half));
    // (Looking a little short of it: the ring has to be seen coming. And on a phone, where the aim is slid and not
    // pointed, across with the line of the throw: under a mouse the view has to keep still.)
    const head = () => {
      let across = 0;
      if (p.turn === 0 && (ph === 'aim' || ph === 'charge') && document.body.classList.contains('touch')) {
        const [js, jt] = court.local(p.focus.x, p.focus.z);
        const [fs, ft] = from(0, p.aim.a);
        across = clamp((ft + Math.tan(p.aim.a) * (js - fs) - jt) * 0.6, -1.4, 1.4);
      }
      const fx = p.focus.x + court.v[0] * across;
      const fz = p.focus.z + court.v[1] * across;
      look.set(fx - ux * far * 0.36, y, fz - uz * far * 0.36);
      want.set(fx - ux * far * 1.25, y + far * 0.67, fz - uz * far * 1.25);
    };
    const wide = () => {
      const { x, z } = p.c.stand;
      const side = cam.aspect < 1 ? 0.35 : 0.9;
      want.set(x - ux * 3.3 + court.v[0] * side, y + 2.25, z - uz * 3.3 + court.v[1] * side);
      look.set(x + ux * 8, y + 0.4, z + uz * 8);
    };
    let rate = 3.2;
    if (ph === 'enter' || ph === 'leave') {
      wide();
      rate = 4;
    } else if (p.what === 'pallino' && ph !== 'roll' && ph !== 'settle') wide();
    else if (ph === 'swing') {
      // Behind you for the throw itself.
      const { x, z } = p.c.stand;
      want.set(x - ux * 2.7 + court.v[0] * 0.5, y + 1.95, z - uz * 2.7 + court.v[1] * 0.5);
      look.set(x + ux * 5, y + 0.3, z + uz * 5);
    } else if (ph === 'roll' && p.thrown) {
      // After the ball down the court, and up over the head of the game as it gets there.
      const b = p.thrown;
      const left = (p.focus.x - b.x) * ux + (p.focus.z - b.z) * uz;
      const k = 1 - (p.what === 'pallino' ? smoothstep(Math.hypot(b.vx, b.vz), 0.3, 1.6) : smoothstep(left, 2.2, 7));
      head();
      const hx2 = want.x;
      const hy2 = want.y;
      const hz2 = want.z;
      _s.copy(look);
      want.set(b.x - ux * 3.1, y + 1.7, b.z - uz * 3.1).lerp(_v3.set(hx2, hy2, hz2), k);
      look.set(b.x + ux * 2.4, y + 0.2, b.z + uz * 2.4).lerp(_s, k);
      rate = 4.2;
    } else head();
    if (p.cut) {
      // (A new shot, not a move: from behind the thrower as the ball goes.)
      p.cut = false;
      const [fs] = from(p.turn, 0);
      const [x, z] = p.turn === 0 ? [p.c.stand.x - ux * 2.7 + court.v[0] * 0.5, p.c.stand.z - uz * 2.7 + court.v[1] * 0.5] : court.world(fs - 0.25, 0);
      p.cam.pos.set(x, y + (p.turn === 0 ? 1.95 : 1.7), z);
      p.cam.look.set(x + ux * 6, y + 0.3, z + uz * 6);
    } else {
      p.cam.pos.lerp(want, ease(rate, dt));
      p.cam.look.lerp(look, ease(rate * 1.15, dt));
    }
    cam.position.copy(p.cam.pos);
    cam.lookAt(p.cam.look);
  }

  // -------------------------------------------------------------- the score

  _panelFor(p) {
    const touch = document.body.classList.contains('touch');
    const ph = p.phase;
    const closest = p.st.lead < 0 ? '' : p.st.lead === 0 ? 'You’re closest. ' : 'The computer’s closest. ';
    let turn = '';
    let hint = '';
    if (ph === 'aim' || ph === 'charge' || ph === 'swing') {
      const what = p.what === 'pallino' ? 'the pallino' : 'the ball';
      turn = p.what === 'pallino' ? 'Throw the pallino' : 'Your throw';
      hint = closest + (touch ? `Hold and slide to aim. Let go when the ring is where you want ${what} to stop.` : `Aim with the mouse or A / D. Hold the button or Space, and let go when the ring is where you want ${what} to stop.`);
    } else if (ph === 'think' || ph === 'show') {
      turn = p.what === 'pallino' ? 'The computer throws the pallino' : 'The computer’s throw';
      hint = closest;
    } else if (ph === 'roll' || ph === 'settle') turn = p.last === 0 ? (p.what === 'pallino' ? 'The pallino' : 'Your ball') : p.what === 'pallino' ? 'The computer’s pallino' : 'The computer’s ball';
    else if (ph === 'frameEnd' || ph === 'over') {
      turn = p.said;
      hint = `${touch ? 'Tap' : 'Space'} ${ph === 'over' ? 'to play again' : 'for the next frame'}`;
    }
    const theirs = ph === 'think' || ph === 'show' || ((ph === 'roll' || ph === 'settle') && p.last === 1);
    const shown = `${p.score}|${p.left}|${turn}|${hint}|${theirs}`;
    if (shown === this._shown) return;
    this._shown = shown;
    const $ = (s) => this.panel.querySelector(s);
    [['.you', 0], ['.them', 1]].forEach(([cls, side]) => {
      const el = $(cls);
      el.querySelector('.sc').textContent = p.score[side];
      el.classList.toggle('on', ph !== 'over' && ph !== 'frameEnd' && (side === 1) === theirs);
      [...el.querySelectorAll('.bc-pips i')].forEach((pip, k) => pip.classList.toggle('on', (side === 0 ? k : EACH - 1 - k) < p.left[side]));
    });
    $('.bc-turn').textContent = turn;
    $('.bc-hint').textContent = hint.trim();
    this.panel.classList.toggle('result', ph === 'frameEnd' || ph === 'over');
  }

  /** What the keys do just now (a phone makes its pills from this: ui/TouchControls.js). */
  _prompt(p) {
    if (p.phase === 'leave' || p.phase === 'enter') return '';
    return p.phase === 'over' ? '<kbd>Space</kbd> Play again · <kbd>F</kbd> Leave' : '<kbd>F</kbd> Leave';
  }

  // -------------------------------------------------------------- per frame

  /** Per frame, after Explore's update: the courts are offered, and a game that's lost its walker is put away. */
  update() {
    const g = this.game;
    const ex = g.explore;
    const street = ex.lobby;
    if (!street) return;
    const out = ex.world === 'lobby' && street.active;
    if (out && !this.mesh) this._build(street);
    const p = this.play;
    if (p && (ex.cinematic !== p.cine || !ex.active || !out)) this._drop();
    if (!out || !this.courts) return;
    // The street makes its list of things to do afresh each time you arrive: the courts go on the end of it.
    if (this._offered !== ex.spots) {
      this._offered = ex.spots;
      for (const c of this.courts) ex.spots.push(c.spot);
    }
    if (this.play) g.hud.setPrompt(this._prompt(this.play));
  }

  /** Per frame, once the characters are posed: the thrower down into the throw, and the balls where they've got to. */
  pose() {
    if (!this.mesh) return;
    const p = this.play;
    if (p) this._thrower(p);
    if (!p && !this._dirty) return;
    this._dirty = false;
    const each = 1 + 2 * EACH;
    for (const c of this.courts) {
      const live = p?.c === c ? p : null;
      for (let k = 0; k < each; k++) {
        const b = live?.balls[k];
        const r = k === 0 ? JACK.r : BALL.r;
        let [x, z] = c.rack[k];
        let y = c.y + r;
        let turn = NO_TURN;
        if (b?.live) {
          x = b.x;
          z = b.z;
          y += b.y;
          turn = live.turns[k];
          if (b.moving) {
            // It rolls: turned by as far as it's come.
            const far = b.spin - (b.spun ?? 0);
            const v = Math.hypot(b.vx, b.vz);
            if (far > 0 && v > 1e-4) turn.premultiply(_q.setFromAxisAngle(_x.set(b.vz / v, 0, -b.vx / v), far / r));
          }
          b.spun = b.spin;
          // (For a moment after it's let go it's still coming out of the hand.)
          if (b === live.thrown && live.blend < 1) {
            x = lerp(live.hand.x, x, live.blend);
            y = lerp(live.hand.y, y, live.blend);
            z = lerp(live.hand.z, z, live.blend);
          }
        } else if (live && live.turn === 0 && live.armK > 0.5 && (live.phase === 'aim' || live.phase === 'charge' || live.phase === 'swing') && b === this._inHand(live)) {
          x = live.hand.x;
          y = live.hand.y;
          z = live.hand.z;
        }
        const i = c.i * each + k;
        _m.compose(_v.set(x, y, z), turn, _s.setScalar(r));
        this.mesh.setMatrixAt(i, _m);
        // (The patch stays on the ground, and spreads as the ball rises.)
        _m.compose(_v.set(x, c.y + 0.004, z), NO_TURN, _s.setScalar(r * (1 + (y - c.y - r) * 2.5)));
        this.patch.setMatrixAt(i, _m);
      }
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    this.patch.instanceMatrix.needsUpdate = true;
  }

  /** The ball you're about to throw. */
  _inHand(p) {
    return p.what === 'pallino' ? p.jack : p.balls.find((b) => b.side === 0 && !b.live);
  }

  /**
   * Puts the thrower into the throw: knees bent and a step forward, leaning over, the ball in an
   * open hand that swings back and then through to where it's let go. At rest they're left
   * exactly as they stand.
   */
  _thrower(p) {
    const who = this.game.players[this.game.localSide];
    const b = who.bones;
    const hands = who._hands;
    const k = p.lunge;
    if (!who.model || !who.walk || !b || !hands?.r || (k < 0.002 && p.armK < 0.002)) return;
    const court = p.c.court;
    const size = who.def.height / 1.78;
    const root = who.root;
    const yaw = court.yaw + p.aim.a;
    const fwd = _z.set(Math.sin(yaw), 0, Math.cos(yaw));
    const left = _y.set(Math.cos(yaw), 0, -Math.sin(yaw));
    const ground = who.groundAt?.(p.c.stand.x, p.c.stand.z) ?? 0;

    // The feet stay where they are (the front one steps on a little) while the hips come down and forward.
    const L = who.legs;
    const feet = L && who.feet?.l && who.feet.r ? ['l', 'r'].map((key) => ({ key, foot: who.feet[key], at: who.feet[key].getWorldPosition(new THREE.Vector3()), turn: who.feet[key].getWorldQuaternion(new THREE.Quaternion()) })) : [];
    root.position.y -= 0.3 * size * k;
    root.position.addScaledVector(fwd, 0.2 * size * k);
    root.updateMatrixWorld(true);
    for (const f of feet) {
      f.at.addScaledVector(fwd, (f.key === 'l' ? 0.34 : -0.1) * size * k);
      _v3.copy(fwd).addScaledVector(left, f.key === 'l' ? 0.2 : -0.2);
      solveLeg(f.key === 'l' ? L.lUp : L.rUp, f.key === 'l' ? L.lLow : L.rLow, f.foot, f.at, _v3);
      f.foot.parent.getWorldQuaternion(_pq).invert();
      f.foot.quaternion.copy(_pq.multiply(f.turn));
      f.foot.updateMatrixWorld(true);
    }
    if (b.spine) turnBone(b.spine, left, 0.62 * k);
    if (who.head) turnBone(who.head, left, -0.4 * k);

    // The ball's path, in the frame of the throw: carried, swung back, let go, and on up after it.
    const at = (side, up, ahead, scale) => _v.set(p.c.stand.x, 0, p.c.stand.z).addScaledVector(left, side * scale).addScaledVector(fwd, ahead * scale).setY(up);
    const carry = at(-0.27, ground + 0.86 * size, 0.14, size).clone();
    const back = at(-0.28, ground + 0.66 * size, -0.36, size).clone();
    const go = at(HAND.side, p.c.y + BALL.r + RELEASE.y, HAND.fwd, 1).clone();
    const on = at(-0.16, ground + 1.02 * size, 0.8, size).clone();
    const u = p.arm;
    let target;
    if (u >= 1) target = go.lerp(on, smoothstep(u, 1, 1.6));
    else if (p.phase === 'swing') {
      // (Through the bottom of the swing, not straight across it: back, down, forward.)
      const s = (u + 1) / 2;
      target = back.lerp(go, smoothstep(s, 0, 1));
      target.y -= Math.sin(Math.PI * s) * 0.08 * size * (1 - s);
    } else target = u < 0 ? carry.lerp(back, smoothstep(-u, 0, 1)) : carry.lerp(go, u);

    // The hand: fingers along the arm, the palm turned the way the swing's going, the ball lying in it.
    const H = hands.r;
    b.rightArm.getWorldPosition(_v2);
    const along = _v3.subVectors(target, _v2);
    const df = along.dot(fwd);
    const du = along.y;
    const n = Math.hypot(df, du) || 1;
    const fingers = new THREE.Vector3().addScaledVector(fwd, df / n).addScaledVector(UP, du / n);
    const palm = new THREE.Vector3().addScaledVector(fwd, -du / n).addScaledVector(UP, df / n);
    axes(_m2, H.fingers, H.palm);
    _q3.setFromRotationMatrix(_m2).invert();
    axes(_m2, fingers, palm);
    _q2.setFromRotationMatrix(_m2).multiply(_q3); // the hand, in the world
    b.rightHand.getWorldScale(_s);
    const r = this._inHand(p) === p.jack ? JACK.r : BALL.r;
    const inPalm = _v.copy(H.cup).multiply(_s).applyQuaternion(_q2).addScaledVector(palm, r * 0.85);
    const wrist = target.clone().sub(inPalm);
    b.rightHand.getWorldPosition(_v2).lerp(wrist, p.armK);
    solveLeg(b.rightArm, b.rightForeArm, b.rightHand, _v2, _v3.copy(fwd).multiplyScalar(-1).addScaledVector(left, -0.5).addScaledVector(UP, -0.2));
    b.rightForeArm.getWorldQuaternion(_pq).invert();
    b.rightHand.quaternion.slerp(_pq.multiply(_q2), p.armK);
    b.rightHand.updateMatrixWorld(true);
    hands.set('r', p.armK > 0.5 && (p.phase === 'aim' || p.phase === 'charge' || p.phase === 'swing') ? 'hold' : 'curl', p.armK > 0.5 ? 0.6 : 1);
    // Where the ball actually is: in the hand, wherever the arm managed to put it.
    b.rightHand.getWorldPosition(p.hand).add(inPalm);
  }

  // -------------------------------------------------------------- the sound

  /** What the last steps of the physics sounded like (silent when sound effects are off: Sfx does that). */
  _hear() {
    const sfx = this.game.sfx;
    let n = 0;
    for (const e of this._events) {
      if (n++ >= 3) break;
      const k = clamp(e.speed / 5, 0.08, 1);
      if (e.type === 'clack') {
        const small = e.ball.side < 0 || e.other.side < 0;
        sfx._blip?.(small ? 2100 : 1500, 0.045, { type: 'triangle', gain: 0.05 + 0.22 * k, slide: 0.82 });
        sfx._noise?.(0.03, { gain: 0.04 + 0.1 * k, freq: 3200, q: 1.4 });
      } else if (e.type === 'board') {
        sfx._blip?.(190, 0.1, { type: 'triangle', gain: 0.06 + 0.2 * k, slide: 0.6 });
        sfx._noise?.(0.05, { gain: 0.03 + 0.08 * k, freq: 900, q: 1 });
      } else {
        sfx._blip?.(96, 0.13, { gain: 0.06 + 0.2 * k, slide: 0.5 });
        sfx._noise?.(0.09, { gain: 0.03 + 0.09 * k, freq: 520, q: 0.7 });
      }
    }
    this._events.length = 0;
  }

  _whoosh() {
    this.game.sfx._noise?.(0.16, { gain: 0.03, freq: 700, q: 0.5 });
  }
}

// ------------------------------------------------------------------ helpers

/** Where a throw leaves the hand, on the court: [along, across]. Yours turns with the throw; the computer's doesn't. */
function from(side, a) {
  if (side !== 0) return THEIRS;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  return [STAND + HAND.fwd * cos - HAND.side * sin, HAND.fwd * sin + HAND.side * cos];
}

/** A rotation whose first axis is `a` and whose second is `p`, squared up against it. */
function axes(out, a, p) {
  const x = _x.copy(a).normalize();
  const y = new THREE.Vector3().copy(p).addScaledVector(x, -p.dot(x)).normalize();
  return out.makeBasis(x, y, new THREE.Vector3().crossVectors(x, y));
}

/** Turns a bone about an axis given in the world, whatever its own frame. */
function turnBone(bone, axis, angle) {
  _q.setFromAxisAngle(axis, angle);
  bone.getWorldQuaternion(_q3).premultiply(_q);
  bone.parent.getWorldQuaternion(_pq).invert();
  bone.quaternion.copy(_pq.multiply(_q3));
  bone.updateMatrixWorld(true);
}

/** A ball, a metre across (each is scaled to its size): pale, with the two scored lines round it that show it rolling. */
function sphere(round) {
  const g = new THREE.SphereGeometry(1, round ? 20 : 12, round ? 14 : 8);
  const p = g.attributes.position;
  const colors = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const line = Math.abs(p.getY(i)) < 0.05 || Math.abs(p.getX(i)) < 0.05 ? 0.55 : 1;
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = line;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

/** A soft round patch, a ball's width and a bit across, lying on the ground. */
function disc() {
  const n = 12;
  const positions = [0, 0, 0];
  const colors = [0.04, 0.04, 0.04, 0.5];
  const index = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    positions.push(Math.sin(a) * 1.7, 0, Math.cos(a) * 1.7);
    colors.push(0.04, 0.04, 0.04, 0);
    index.push(0, 1 + i, 1 + ((i + 1) % n));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
  g.setIndex(index);
  return g;
}

/** Flat marks on a court: a line, and rings. One mesh, redrawn only when what it shows changes. */
class Guide {
  constructor() {
    this.SEG = 28;
    this.MOST = 5; // rings
    const verts = 4 + this.MOST * this.SEG * 2;
    this.position = new THREE.BufferAttribute(new Float32Array(verts * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.color = new THREE.BufferAttribute(new Float32Array(verts * 4), 4).setUsage(THREE.DynamicDrawUsage);
    const index = [0, 1, 2, 2, 1, 3];
    for (let r = 0; r < this.MOST; r++)
      for (let i = 0; i < this.SEG; i++) {
        const a = 4 + (r * this.SEG + i) * 2;
        const b = 4 + (r * this.SEG + ((i + 1) % this.SEG)) * 2;
        index.push(a, a + 1, b, b, a + 1, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', this.position);
    g.setAttribute('color', this.color);
    g.setIndex(index);
    g.setDrawRange(0, 0);
    const material = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: THREE.DoubleSide, fog: false });
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = 'bocce guide';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
    this._key = '';
  }

  /** `list`: { x, z, x1, z1, y, w, color, alpha } for the line (first, if any), { ring, x, z, y, r, w, color, alpha } for each ring. */
  draw(list) {
    const key = list.map((o) => `${o.ring ? 'r' : 'l'}${o.x.toFixed(3)},${o.z.toFixed(3)},${(o.x1 ?? o.r).toFixed(3)},${(o.z1 ?? o.w).toFixed(3)},${o.color}`).join('|');
    if (key === this._key) return;
    this._key = key;
    const P = this.position.array;
    const C = this.color.array;
    const put = (i, x, y, z, c, alpha) => {
      P[i * 3] = x;
      P[i * 3 + 1] = y;
      P[i * 3 + 2] = z;
      C[i * 4] = c.r;
      C[i * 4 + 1] = c.g;
      C[i * 4 + 2] = c.b;
      C[i * 4 + 3] = alpha;
    };
    const line = list.find((o) => !o.ring);
    if (line) {
      _c.set(line.color);
      const dx = line.x1 - line.x;
      const dz = line.z1 - line.z;
      const len = Math.hypot(dx, dz) || 1;
      const sx = (dz / len) * line.w * 0.5;
      const sz = (-dx / len) * line.w * 0.5;
      const y = line.y + 0.008;
      put(0, line.x + sx, y, line.z + sz, _c, line.alpha * 0.35);
      put(1, line.x - sx, y, line.z - sz, _c, line.alpha * 0.35);
      put(2, line.x1 + sx, y, line.z1 + sz, _c, line.alpha);
      put(3, line.x1 - sx, y, line.z1 - sz, _c, line.alpha);
    } else for (let i = 0; i < 4; i++) put(i, 0, -50, 0, _c, 0);
    const rings = list.filter((o) => o.ring).slice(0, this.MOST);
    rings.forEach((o, r) => {
      _c.set(o.color);
      for (let i = 0; i < this.SEG; i++) {
        const a = (i / this.SEG) * Math.PI * 2;
        const v = 4 + (r * this.SEG + i) * 2;
        put(v, o.x + Math.sin(a) * o.r, o.y + 0.009, o.z + Math.cos(a) * o.r, _c, o.alpha);
        put(v + 1, o.x + Math.sin(a) * (o.r + o.w), o.y + 0.009, o.z + Math.cos(a) * (o.r + o.w), _c, o.alpha);
      }
    });
    this.position.needsUpdate = true;
    this.color.needsUpdate = true;
    // (The line's two triangles are first; with no line they're there but have no size.)
    this.mesh.geometry.setDrawRange(0, list.length ? 6 + rings.length * this.SEG * 6 : 0);
  }
}
