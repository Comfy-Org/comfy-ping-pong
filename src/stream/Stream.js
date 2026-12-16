import './stream.css';
import { Nav, Follower, wrap } from './Nav.js';
import { TOUR, placeOf, ROOMS } from './Tour.js';
import { Overlay } from './Overlay.js';

/**
 * Stream mode (?stream=1): the game plays itself, for a screen nobody's holding. Your character
 * walks the tour in stream/Tour.js round and round, from the office down and out along the water
 * to Pier 39 and back, while a camera follows unhurriedly and stops to look about; now and then
 * there's a game of bocce on the courts or of ping pong upstairs, the computer against itself.
 *
 * It plays the game the way a player does, and no other way. The walker is moved by Explore from
 * the same stick a thumb pushes (so it's stopped by every wall and edge a player is), the camera is
 * Explore's own with someone else turning it, the elevator is called and its button pressed, and
 * the games are the games. So there's nothing of the world in here, and whatever is built on the
 * street next is walked past the next time round.
 *
 * It has to run for days with nobody watching it, so everything that waits has a time limit, and
 * there's always a next thing to do:
 *
 *   stopped by something → the way is found again from where the walker is; twice
 *   still stopped, or no way there → a cut to black, and the walker's put at the stop it was going to
 *   a stop that goes wrong some other way → on to the next one
 *   the elevator, or the picture itself, stops → the page starts again (it comes back to the stream)
 *
 * Nothing here listens to anyone: keys, the mouse and fingers are all turned away while it runs.
 * And nothing's asked of anywhere but this site's own files (boot.js leaves the office TV and the
 * elevator's video out).
 */

/** How fast the walker goes at each pace (m/s; world/Explore.js). */
const SPEED = [1.5, 3.3, 5.2];
/** No further along its way for this long (s), and the walker's stuck. */
const STUCK = 5;
/** This far off the way (m), and it's lost it. */
const STRAY = 5;
/** How long the way-finding may take of each frame (ms). */
const BUDGET = 3;
/** The elevator hasn't got there in this long (s): the page starts again. (The first ride up fetches the office.) */
const RIDE = 240;
/** Nothing's got any further in this long (ms), or there's been no picture for this long: the page starts again. */
const IDLE = 8 * 60e3;
const FROZEN = 45e3;

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** The camera for a pause, [how far back, how far up (rad)]: facing something, or looking round. */
const shot = (indoors, look) => (look ? [(indoors ? 2.8 : 4.6) + 0.5, 0.08] : [indoors ? 2.8 : 4.6, indoors ? 0.26 : 0.14]);

/** Something a cut to the next stop won't mend. */
class Fatal extends Error {}

export class Stream {
  /**
   * `brisk`: for looking it over, and for the checks: the walker sprints, stops are short, and the
   * games are a few points. `from`: the stop to begin at (an id in stream/Tour.js).
   */
  constructor(game, { brisk = false, from = '' } = {}) {
    this.game = game;
    this.brisk = brisk;
    this.overlay = new Overlay({ brisk });
    /** What it's doing: 'starting', 'routing', 'walking', 'lingering', 'riding', 'bocce', 'pingpong', 'cut'. */
    this.state = 'starting';
    this.stop = null;
    this.index = Math.max(0, TOUR.findIndex((s) => s.id === from));
    this.lap = 0;
    /** For the checks, and anyone looking from the console. */
    this.stats = { stops: 0, walked: 0, reroutes: 0, cuts: 0, short: 0, rides: 0, bocce: 0, pingpong: 0, errors: [], log: [] };
    this._from = from && TOUR.some((s) => s.id === from);
    this._tasks = [];
    this._navs = {};
    this._driving = null;
    this._cam = { mode: 'follow', t: Math.random() * 100, heading: null, checked: 0, indoors: false };
    this._whereIn = 0;
    this._beat = performance.now();
    this._moved = performance.now();

    document.body.classList.add('stream');
    game.edgeHints.on = false; // (the pegs at the floor's edge are for whoever's walking)
    game.on('tick', (dt) => this.update(dt));
    game.on('gameOver', () => (this._matchOver = true));
    this._deafen();
    // The picture's stopped, or nothing's got anywhere for a long time: start the page again.
    this._alive = setInterval(() => {
      const now = performance.now();
      if (document.visibilityState !== 'visible' || game.curtain) return void (this._beat = this._moved = now);
      if (now - this._beat > FROZEN) this._restart('the picture stopped');
      else if (now - this._moved > IDLE) this._restart(`nothing's got any further in ${Math.round(IDLE / 60e3)} minutes (${this.state} at ${this.stop?.id})`);
    }, 5000);
    game.renderer.domElement.addEventListener('webglcontextlost', () => this._restart('the graphics card dropped the picture'));
    window.addEventListener('error', (e) => this._note(`error: ${e.message}`));
    window.addEventListener('unhandledrejection', (e) => this._note(`rejection: ${e.reason?.message ?? e.reason}`));
  }

  /** The curtain's up: off it goes, for good. */
  begin() {
    if (this._running) return;
    this._running = true;
    this._run();
  }

  // ------------------------------------------------------------------ nobody's playing

  /** Keys, the mouse and fingers don't reach the game. (The stream's own presses of the elevator's buttons do.) */
  _deafen() {
    this._mine = new WeakSet();
    const shield = document.createElement('div');
    shield.className = 'stream-shield';
    document.body.appendChild(shield);
    const stop = (e) => {
      if (this._mine.has(e)) return;
      e.stopImmediatePropagation();
      // (The browser's own keys are left to it: reload, full screen, the developer tools.)
      const browsers = e instanceof KeyboardEvent && (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key));
      if (e.cancelable && !browsers && e.type !== 'pointerdown' && e.type !== 'mousedown') e.preventDefault();
    };
    for (const type of ['keydown', 'keyup', 'keypress', 'wheel', 'pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'contextmenu', 'click'])
      window.addEventListener(type, stop, { capture: true, passive: false });
  }

  /** A key, as if pressed. */
  _press(code) {
    for (const type of ['keydown', 'keyup']) {
      const e = new KeyboardEvent(type, { code, key: code.replace('Key', '').toLowerCase(), bubbles: true });
      this._mine.add(e);
      window.dispatchEvent(e);
    }
  }

  // ------------------------------------------------------------------ per frame

  /** Each frame, before Explore moves anyone (Game: 'tick'). */
  update(dt) {
    this._beat = performance.now();
    if (this.game.curtain) return;
    for (let i = this._tasks.length - 1; i >= 0; i--) if (this._tasks[i](dt)) this._tasks.splice(i, 1);
    this._drive(dt);
    this._camera(dt);
    if (this.state !== 'starting' && this.state !== 'cut') this._where(dt); // (not while the walker's being put somewhere)
    this.overlay.update();
  }

  /** Resolves with what `test(dt, t)` returns once that's something; with false after `limit` seconds. In the game's own time. */
  _until(test, limit = Infinity) {
    return new Promise((done, fail) => {
      let t = 0;
      this._tasks.push((dt) => {
        t += dt;
        let out;
        try {
          out = test(dt, t);
        } catch (e) {
          fail(e);
          return true;
        }
        if (!out && t < limit) return false;
        done(out || false);
        return true;
      });
    });
  }

  _wait(seconds) {
    return this._until((dt, t) => t >= seconds);
  }

  _walker() {
    const g = this.game;
    return g.players[g.localSide].walk ?? null;
  }

  // ------------------------------------------------------------------ the tour

  async _run() {
    let first = this._from;
    for (;;) {
      const stop = TOUR[this.index];
      this.stop = stop;
      try {
        await this._visit(stop, first);
        this.stats.stops++;
      } catch (e) {
        this._note(`${stop.id}: ${e?.message ?? e}`);
        if (e instanceof Fatal) return this._restart(e.message);
        // Whatever it was, the walker's to be on its feet and free before the next stop.
        if (!(await this._settle())) return this._restart(`couldn't go on after ${stop.id}`);
      }
      first = false;
      this._onward();
      this.index = (this.index + 1) % TOUR.length;
      if (this.index === 0) this.lap++;
    }
  }

  /** Something's got further: a step along the way, a ball thrown, a point played. (What the page being stuck is measured from.) */
  _onward() {
    this._moved = performance.now();
  }

  /** To a stop, and what's done there. `cut`: begin there (no walking to it). */
  async _visit(stop, cut = false) {
    const ex = this.game.explore;
    if (cut || ex.world !== stop.world) await this._cut(stop, cut ? 'beginning here' : `it's on another floor`);
    else {
      const out = await this._walk(this._spot(stop), { fine: !!stop.fine, pace: this.brisk ? 2 : (stop.pace ?? 0) });
      if (out !== 'there') await this._cut(stop, out);
    }
    if (stop.act) await this[`_${stop.act}`](stop);
    if (stop.linger) await this._linger(stop.linger * (this.brisk ? 0.2 : 1), stop.look);
  }

  /** Where a stop is: [x, z] on its floor. */
  _spot(stop) {
    const g = this.game;
    const ex = g.explore;
    if (stop.at === 'elevator') {
      const s = ex.elevator.spot(ex.world);
      return [s.x, s.z];
    }
    if (stop.at === 'table') {
      const s = ex.tableSpot(g.localSide);
      return [s.x, s.z];
    }
    if (stop.at === 'bocce') {
      const s = g.bocce.courts?.[this._court()]?.spot;
      return s ? [s.x, s.z] : [-346.4, -121.8];
    }
    return stop.at;
  }

  /** Something went wrong mid-stop: is the walker standing, free, with nothing else holding it? Waits a little for that. */
  async _settle() {
    const g = this.game;
    const ex = g.explore;
    this._driving = null;
    this._stickOff();
    this._cam.mode = 'follow';
    this.overlay.note('');
    try {
      if (g.bocce.play) {
        g.bocce.leave();
        if (!(await this._until(() => !g.bocce.play, 12))) g.bocce._drop();
      }
      g.bocce.auto = false;
      if (g.demo) g.setDemo(false);
      if (!ex.active) ex.enter();
      return !!(await this._until(() => ex.active && !ex.cinematic && !!this._walker(), 20));
    } catch (e) {
      this._note(`settling: ${e?.message ?? e}`);
      return false;
    }
  }

  // ------------------------------------------------------------------ walking

  _nav(fine) {
    const ex = this.game.explore;
    // (201 Spear's glass doors part for anyone who walks up to them: they're not in the way.)
    const through = (box) => box.name === 'door';
    // Spear and Howard have traffic on them, and can be walked on: it keeps to their sidewalks, and crosses straight over.
    // (Nowhere else is a roadway floor at all.)
    const me = this.game.players[this.game.localSide];
    const dear = (x, z) => ex.world === 'lobby' && x > -60 && z > -110 && ex.lobby.groundAt(x, z, me) < -0.1;
    return (this._navs[fine ? 'fine' : 'wide'] ??= fine ? new Nav(ex, { cell: 0.4, room: 0.1, wide: 0.4, through, dear }) : new Nav(ex, { through, dear }));
  }

  /**
   * Walks to [x, z]: finds the way (a little a frame), then follows it. Resolves 'there'; or
   * 'noway', 'stuck', 'strayed', 'slow' if it didn't get there after trying again; or 'skip'.
   */
  async _walk(to, { fine = false, pace = 0 } = {}) {
    let out = 'noway';
    for (let attempt = 0; attempt < 3; attempt++) {
      const w = this._walker();
      if (!w) return 'lost';
      this.state = 'routing';
      const job = this._nav(fine).route([w.pos.x, w.pos.z], to);
      await this._until(() => job.run(BUDGET), 40);
      if (!job.path) return 'noway';
      if (job.short > 1) this.stats.short++;
      this.state = 'walking';
      out = await this._follow(new Follower(job.path), pace);
      if (out === 'there' || out === 'skip') {
        this.stats.walked += job.length;
        return out;
      }
      this.stats.reroutes++;
      this._note(`${this.stop?.id}: ${out}, finding the way again`);
    }
    return out;
  }

  _follow(path, pace) {
    const d = (this._driving = { path, pace, best: 0, since: 0, t: 0, out: '', limit: (path.len / SPEED[pace]) * 2.5 + 30 });
    return this._until(() => d.out).then((out) => {
      if (this._driving === d) this._driving = null;
      this._stickOff();
      return out;
    });
  }

  _stickOff() {
    const stick = this.game.explore.stick;
    stick.x = stick.y = 0;
    stick.run = 0;
  }

  /** The stick, pushed along the way being followed. */
  _drive(dt) {
    const d = this._driving;
    if (!d || d.out) return;
    const ex = this.game.explore;
    const w = this._walker();
    // (Something else has the walker for the moment. Not for ever.)
    if (!w || !ex.active || ex.cinematic) {
      if ((d.held = (d.held ?? 0) + dt) > 60) d.out = 'held';
      return this._stickOff();
    }
    d.t += dt;
    const s = d.path.step(w.pos.x, w.pos.z, w.speed ?? 0);
    if (s.left <= 0.5) return void (d.out = 'there');
    if (s.off > STRAY) return void (d.out = 'strayed');
    if (d.t > d.limit) return void (d.out = 'slow');
    if (d.path.s > d.best + 0.4) {
      d.best = d.path.s;
      d.since = 0;
      this._onward();
    } else if ((d.since += dt) > STUCK) return void (d.out = 'stuck');
    // As Explore reads it: x to the camera's right, y ahead of it.
    const fx = -Math.sin(ex.yaw);
    const fz = -Math.cos(ex.yaw);
    ex.stick.y = s.dx * fx + s.dz * fz;
    ex.stick.x = s.dx * -fz + s.dz * fx;
    ex.stick.run = s.left < 2.5 ? 0 : d.pace; // (a walk, the last few steps)
  }

  // ------------------------------------------------------------------ the camera

  /** Stops, and has a look about: round at where it is, or toward `look` ([x, z]). */
  async _linger(seconds, look = null) {
    const ex = this.game.explore;
    const c = this._cam;
    this.state = 'lingering';
    const w = this._walker();
    const either = Math.random() < 0.5 ? -1 : 1;
    const dur = Math.max(1, seconds);
    const [dist, pitch] = shot(c.indoors, look);
    if (look) {
      // Behind the walker as they face it, or as near to that as there's room for.
      const behind = Math.atan2(look[0] - w.pos.x, look[1] - w.pos.z) + Math.PI;
      Object.assign(c, { mode: 'look', look, lt: 0, dur, sweep: either * 0.7, round: this._roomiest(behind, 0.35, dist, pitch) });
    } else {
      // Round from where it is, the way there's more to see before something's in the way.
      const from = ex.yaw + this._roomiest(ex.yaw, 0, dist, pitch);
      const far = Math.min(2.6, 0.24 * seconds + 0.6);
      const [left, right] = [-1, 1].map((way) => this._reach(from, way, far, dist, pitch));
      const way = Math.abs(left - right) < 0.3 ? either : left > right ? -1 : 1;
      Object.assign(c, { mode: 'look', look, lt: 0, dur, from, sweep: way * Math.max(0.4, way < 0 ? left : right) });
    }
    await this._wait(seconds);
    c.mode = 'follow';
  }

  /**
   * How much of its length the camera gets `yaw` round the walker (1 = all of it). Explore keeps
   * its camera to the camera's own space and pulls it in to stay there: at the end of a pier,
   * "behind you" can be out over the water, and the camera ends up against your collar.
   */
  _room(yaw, dist, pitch) {
    const ex = this.game.explore;
    const w = this._walker();
    if (!w || !ex._clearTo) return 1;
    const y = ex._camLook?.y ?? 1.45;
    const back = dist * Math.cos(pitch);
    const from = { x: w.pos.x, y, z: w.pos.z };
    const to = { x: from.x + Math.sin(yaw) * back, y: Math.max(0.35, y + Math.sin(pitch) * dist), z: from.z + Math.cos(yaw) * back };
    return Math.min(1, ex._clearTo(from, to) / dist);
  }

  /** How far round from `yaw` (rad) the camera should go for room, drifting `span` either side: no way, if it has room there. */
  _roomiest(yaw, span, dist, pitch) {
    let best = 0;
    let most = -Infinity;
    for (const o of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
      const room = Math.min(...[-span, 0, span].map((s) => this._room(yaw + o + s, dist, pitch)));
      if (o === 0 && room > 0.85) return 0;
      const worth = room - 0.2 * Math.abs(o); // (a little squeezed and behind beats roomy and side-on)
      if (worth > most) [most, best] = [worth, o];
    }
    return best;
  }

  /** How far round from `yaw` the camera can go `way` (-1 or 1) before it's squeezed, up to `far` rad. */
  _reach(yaw, way, far, dist, pitch) {
    let a = 0;
    while (a + 0.2 <= far + 1e-6 && this._room(yaw + way * (a + 0.2), dist, pitch) > 0.55) a += 0.2;
    return a;
  }

  /** Explore's own follow camera, with someone unhurried turning it. */
  _camera(dt) {
    const g = this.game;
    const ex = g.explore;
    const w = this._walker();
    if (!w || !ex.active || ex.cinematic) return; // (the elevator's, or a game's)
    ex._lastLook = performance.now(); // it's being turned: Explore doesn't swing it in behind
    const c = this._cam;
    c.t += dt;
    if ((c.checked -= dt) <= 0) {
      c.checked = 0.5;
      c.indoors = ex.world !== 'lobby' || !!g.scooters?._indoors?.(w.pos.x, w.pos.z);
    }
    const v = ex._vel;
    if (v && v.lengthSq() > 0.16) c.heading = Math.atan2(v.x, v.z);
    c.heading ??= w.yaw;
    let yaw;
    let pitch;
    let dist = c.indoors ? 2.8 : 4.6;
    let rate = 0.9;
    if (c.mode === 'look') {
      c.lt += dt;
      const k = smooth(c.lt / c.dur);
      [dist, pitch] = shot(c.indoors, c.look);
      if (c.look) {
        // Turning to face it, the camera coming round behind and drifting across.
        const to = Math.atan2(c.look[0] - w.pos.x, c.look[1] - w.pos.z);
        w.yaw += wrap(to - w.yaw) * ease(2.2, dt);
        yaw = to + Math.PI + c.round + c.sweep * (k - 0.5);
      } else yaw = c.from + c.sweep * k;
      rate = 1.4;
    } else {
      // Behind the walker, swinging slowly from one shoulder to the other.
      yaw = c.heading + Math.PI + 0.5 * Math.sin(c.t * 0.11) + 0.18 * Math.sin(c.t * 0.29 + 1.3);
      pitch = (c.indoors ? 0.3 : 0.2) + 0.05 * Math.sin(c.t * 0.07 + 0.6);
      dist += (c.indoors ? 0.2 : 0.7) * Math.sin(c.t * 0.05 + 2) + (ex.stick.run ? 0.5 : 0);
    }
    ex.yaw += wrap(yaw - ex.yaw) * ease(rate, dt);
    ex.pitch += (pitch - ex.pitch) * ease(0.8, dt);
    ex.dist += (dist - ex.dist) * ease(0.6, dt);
  }

  /** Where the walker is, for the words on the screen. */
  _where(dt) {
    if ((this._whereIn -= dt) > 0) return;
    this._whereIn = 0.4;
    const g = this.game;
    const ex = g.explore;
    const pos = this._walker()?.pos ?? g.players[g.localSide].root.position;
    let name = '';
    let zone = '';
    if (ex.world === 'lobby') {
      const z = ex.lobby?.zoneAt?.(pos.x, pos.z);
      zone = z?.id ?? '';
      name = z?.name ?? '';
    } else if (ex.world === 'office') {
      zone = ex.active ? (ex.zone ?? '') : 'game';
      name = `${ROOMS[zone] ?? '201 Spear'}, 17th floor`;
    } else name = 'The roof, 201 Spear';
    // (Riding between floors, it's the elevator wherever the car's shown.)
    if (ex.cinematic === ex.elevator && ex.elevator) name = '201 Spear, the elevator';
    this.overlay.setPlace(name, placeOf(ex.world, zone, pos.x));
    this.where = { world: ex.world, zone, name, x: +pos.x.toFixed(2), z: +pos.z.toFixed(2) };
  }

  // ------------------------------------------------------------------ the elevator

  _up() {
    return this._ride('office');
  }
  _down() {
    return this._ride('lobby');
  }

  /** Calls the elevator, presses the floor's button, and waits to be let out there. */
  async _ride(to) {
    const g = this.game;
    const ex = g.explore;
    const el = ex.elevator;
    if (!el || ex.world === to) return;
    if (el._busy && !(await this._until(() => !el._busy, 30))) throw new Fatal('the elevator is busy');
    this.state = 'riding';
    this._stickOff();
    this._onward();
    el.call(); // (its own script from here: in you go, a floor's asked for, the ride, out you come)
    // In the car, the panel waits for a floor: down or up it to ours, and press.
    if (!(await this._until(() => !!(el._onF && el._choices), 40))) throw new Fatal(`the elevator never asked for a floor`);
    await this._wait(this.brisk ? 0.3 : 1.4);
    const want = el._choices.indexOf(to);
    if (want < 0) throw new Fatal(`the elevator doesn't go to ${to}`);
    for (let n = 0; n < 4 && el._choice !== want; n++) {
      this._press(el._choice < want ? 'KeyS' : 'KeyW');
      await this._wait(0.45);
    }
    if (el._choice !== want) el._choice = want;
    el.onF();
    // (The first time up, the office is fetched and put together behind the doors: it says how far along it is.)
    const tell = () => this.overlay.note(to === 'office' && !g.officeIn && el._busy ? `Setting up the office, ${Math.round((g.loading?.officeFraction ?? 0) * 100)}%` : '');
    const there = await this._until(() => (tell(), ex.world === to && !el._busy && ex.cinematic !== el), RIDE);
    this.overlay.note('');
    if (!there) throw new Fatal(`the elevator didn't get to ${to}`);
    this.stats.rides++;
  }

  // ------------------------------------------------------------------ the games

  /** Which court, this time round. */
  _court() {
    const n = this.game.bocce.courts?.length ?? 1;
    return this.lap % n;
  }

  /** A game of bocce, the computer throwing for both: a couple of frames most times round, a whole game every third. */
  async _bocce() {
    const g = this.game;
    const ex = g.explore;
    const b = g.bocce;
    if (ex.world !== 'lobby' || !b.courts?.length || !ex.active || ex.cinematic) return;
    b.auto = true;
    if (!b.start(this._court())) return void (b.auto = false);
    this.state = 'bocce';
    // (The board says who's throwing, not "You".)
    const mine = b.panel?.querySelector('.you .nm');
    if (mine) mine.textContent = g.players[g.localSide].def.name;
    const frames = this.brisk ? 1 : this.lap % 3 === 2 ? 99 : 2;
    const limit = this.brisk ? 200 : frames > 2 ? 960 : 480;
    let was = '';
    try {
      await this._until((dt, t) => {
        const p = b.play;
        const now = p && `${p.frame} ${p.phase} ${p.balls.length}`;
        if (now !== was) this._onward();
        was = now;
        return !p || p.phase === 'over' || (p.phase === 'frameEnd' && p.frame >= frames && p.t > 2.4) || t > limit;
      });
      if (b.play?.phase === 'over') await this._wait(this.brisk ? 1 : 5);
      this.stats.bocce++;
    } finally {
      if (b.play) {
        b.leave();
        if (!(await this._until(() => !b.play, 12))) b._drop();
      }
      b.auto = false;
    }
  }

  /** Ping pong at the office table, the computer on both sides: every other time round, a whole game (or six minutes of one). */
  async _pingpong() {
    const g = this.game;
    const ex = g.explore;
    if (ex.world !== 'office' || !g.officeIn || !ex.active || ex.cinematic || (this.lap % 2 === 1 && !this.brisk)) return;
    // (Whoever's across the table was left for later when the game began on the street: they're here once the office is.)
    await this._until(() => g.players.every((p) => p.model || !p.def.model), 10);
    this.state = 'pingpong';
    const to = this.brisk ? 2 : 99;
    const limit = this.brisk ? 60 : 360;
    let was = -1;
    this._matchOver = false;
    g.setDemo(true);
    ex.exit(); // back to the table: the match is on
    g.resetMatch();
    try {
      await this._until((dt, t) => {
        const points = g.match.score[0] + g.match.score[1];
        if (points !== was) this._onward();
        was = points;
        return this._matchOver || Math.max(...g.match.score) >= to || t > limit;
      });
      // (Not in the middle of a point.)
      await this._until(() => g.phase === 'pointOver' || g.phase === 'serveReady' || g.phase === 'gameOver', 10);
      await this._wait(this.brisk ? 0.4 : this._matchOver ? 6 : 2.5);
      this.stats.pingpong++;
    } finally {
      g.setDemo(false);
      if (!ex.active) ex.enter();
    }
    await this._until(() => ex.active && !!this._walker(), 5);
  }

  // ------------------------------------------------------------------ when it goes wrong

  /** A cut to black, and the walker's put at a stop: when it can't be walked to, or the tour begins there. */
  async _cut(stop, why) {
    const g = this.game;
    const ex = g.explore;
    const el = ex.elevator;
    this.state = 'cut';
    this.stats.cuts++;
    this._note(`${stop.id}: a cut there (${why})`);
    this._stickOff();
    await this.overlay.fade(true);
    try {
      if (ex.world !== stop.world) {
        if (!el || el._busy) throw new Fatal(`the elevator's busy, and ${stop.id} is on another floor`);
        await el.startOn(stop.world);
        if (ex.world !== stop.world) throw new Fatal(`couldn't get to the ${stop.world}`);
        // (A floor that hasn't been seen yet is got ready first; the office is fetched, if it never has been.)
        if (stop.world === 'office' && !g.officeIn) this.overlay.note('Setting up the office');
        await g.backstage.arrive(stop.world);
        this.overlay.note('');
      }
      const w = this._walker();
      if (!w) throw new Fatal('nobody to put there');
      // The nearest place to it that can be stood on.
      const nav = this._nav(true);
      const [x, z] = this._spot(stop);
      const cell = nav.snap([x, z], 30);
      const at = nav.stand(x, z) ? [x, z] : cell ? [cell[0] * nav.C, cell[1] * nav.C] : null;
      if (!at) throw new Error(`nowhere to stand at ${stop.id}`);
      w.pos.x = at[0];
      w.pos.z = at[1];
      w.speed = 0;
      w._body = undefined;
      ex._vel?.set(0, 0, 0);
      // The camera's behind the walker already, not on its way over from wherever it was.
      const lift = ex.world === 'lobby' ? (ex.lobby?.groundAt?.(at[0], at[1]) ?? 0) : 0;
      const back = ex.dist * Math.cos(ex.pitch);
      ex.yaw = w.yaw + Math.PI;
      ex._camLook.set(at[0], 1.45 + lift, at[1]);
      ex._camPos.set(at[0] + Math.sin(ex.yaw) * back, 1.45 + lift + Math.sin(ex.pitch) * ex.dist, at[1] + Math.cos(ex.yaw) * back);
      this._cam.heading = w.yaw;
      await this._wait(0.5);
    } finally {
      this.overlay.note('');
      await this.overlay.fade(false);
    }
  }

  _note(text) {
    const line = `${new Date().toISOString().slice(11, 19)} ${text}`;
    (/^(error|rejection)/.test(text) ? this.stats.errors : this.stats.log).push(line);
    for (const list of [this.stats.errors, this.stats.log]) if (list.length > 200) list.splice(0, list.length - 200);
    console.info('[stream]', text);
  }

  /**
   * The page starts again, and comes back to the stream (the address still says ?stream=1). If it's
   * had to several times in a few minutes, it waits a while first, rather than go round and round.
   */
  _restart(why) {
    if (this._restarting) return;
    this._restarting = true;
    this._note(`starting again: ${why}`);
    let wait = 2500;
    try {
      const KEY = 'stream-restarts';
      const times = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((t) => Date.now() - t < 10 * 60e3);
      times.push(Date.now());
      sessionStorage.setItem(KEY, JSON.stringify(times));
      sessionStorage.setItem('stream-restarted', why);
      if (times.length > 4) wait = 5 * 60e3;
    } catch {}
    this.overlay.fade(true);
    setTimeout(() => location.reload(), wait);
  }

  // ------------------------------------------------------------------ for the checks

  /** Ends the walk that's under way as if this had happened to it: 'stuck', 'strayed', 'slow', or 'skip' (a cut to where it was going). */
  poke(out) {
    if (!this._driving) return false;
    this._driving.out = out;
    return true;
  }
}
