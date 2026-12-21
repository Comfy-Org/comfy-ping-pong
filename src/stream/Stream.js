import './stream.css';
import { Nav, Follower, wrap } from './Nav.js';
import { TOUR, HOME, Explorer, heat, placeOf } from './Tour.js';
import { city } from '../cities/index.js';
import { Overlay } from './Overlay.js';
import { Minimap } from './Minimap.js';
import { loadChart } from './MapData.js';
import { Whereabouts } from './Places.js';
import { Music } from './Music.js';
import { EMOTES, EMOTE, emoteOf } from './Emotes.js';
import { Daylight } from './Daylight.js';

/** How far off the camera is while the walker does what chat told it to (m): near enough to see it done. */
const EMOTE_SHOT = { indoors: 2.6, outdoors: 3.3 };
/** Where it isn't done (world/Lobby.js: the zones): indoors where the walk sets out. It's done a few steps on, out in the street. */
const EMOTE_NOT_IN = new Set(['lobby', 'cafe']);

/**
 * Stream mode (?stream=1): the game plays itself, for a screen nobody's holding. Your character
 * wanders the street (stream/Tour.js: its places, and the explorer that chooses among them): from
 * the building's lobby out along the water as far as Pier 39, to wherever's worth going next, never
 * the same way twice, and soonest to whatever's just been built. A camera follows unhurriedly and
 * stops to look about; at the courts there's a game of bocce, the computer against itself. Beside the walk, and every few
 * minutes over it, is what's recently been built (stream/Overlay.js); in its corner is a map of
 * where the walker has got to (stream/Minimap.js), and along its top a line that says what this is.
 *
 * It's for anybody to watch, so it doesn't say which building the walk begins in, and shows
 * nothing of upstairs (stream/Discreet.js).
 *
 * It plays the game the way a player does, and no other way. The walker is moved by Explore from
 * the same stick a thumb pushes (so it's stopped by every wall and edge a player is), the camera is
 * Explore's own with someone else turning it, and the game of bocce is the game. So there's
 * nothing of the world in here, and whatever is built on the street next is walked past the next
 * time round. It keeps to the street: it doesn't take the elevator, so the office is never fetched.
 *
 * It has to run for days with nobody watching it, so everything that waits has a time limit, and
 * there's always a next thing to do:
 *
 *   stopped by something → the way is found again from where the walker is; twice
 *   still stopped, or no way there → a cut to black, and the walker's put at the stop it was going to
 *   a stop that goes wrong some other way → on to the next one
 *   the picture itself stops, or nothing gets any further → the page is loaded again
 *
 * A page that's loaded again carries on from the stop the walk had got to, not from the lobby: the
 * stop is kept in localStorage as the walker reaches it, with where it was heading and where it's
 * been lately (so it doesn't go straight back there). That's also how a new build of the game
 * is picked up: the page asks now and then whether the game being served is still the one it's
 * running, and if it isn't, loads the new one when the walker next reaches a stop.
 *
 * Nothing here listens to anyone: keys, the mouse and fingers are all turned away while it runs.
 * And nothing's asked of anywhere but this site's own files (boot.js leaves the office TV and the
 * elevator's video out).
 *
 * But for one thing, host mode: H (or &host=1 in the address, or Start on a gamepad) stops the
 * tour where it is and gives the walker to whoever's at the keyboard or the gamepad, and H again
 * (or Esc, or nobody touching anything for five minutes) hands it back: the tour carries on from
 * the stop nearest to where the walker was left. Only walking and looking: nothing can be
 * pressed, so there's still no way upstairs.
 *
 *   keys      W A S D to walk, Shift to run, the arrows (or Q and E) to look
 *   gamepad   left stick to walk, right stick to look, A or the right trigger to run
 *
 * And for one thing chat can do: "!dance" (stream/Emotes.js). The chat service says when (one for
 * the whole chat every so often), and then the walker stops where it is, turns to the camera,
 * dances for a few seconds with a line over the walk that says chat did it, and walks on: the way
 * it was following is kept, and nothing of the tour is skipped. If it can't just then (the game of
 * bocce has the walker, "Recently changed" or the update screen has the screen, the host is
 * driving, the walk's still indoors where it sets out) it does when it can, if that's soon; if
 * not, it's let go. &emote=dance in the address
 * does one every so often with no chat, to look at.
 */

/** How fast the walker goes at each pace (m/s; world/Explore.js). */
const SPEED = [1.5, 3.3, 5.2];
/** No further along its way for this long (s), and the walker's stuck. */
const STUCK = 5;
/** This far off the way (m), and it's lost it. */
const STRAY = 5;
/** How long the way-finding may take of each frame (ms). */
const BUDGET = 3;
/** Nothing's got any further in this long (ms), or there's been no picture for this long: the page is loaded again. */
const IDLE = 8 * 60e3;
const FROZEN = 45e3;
/** "Recently changed" has the whole screen this long after the walk begins (s), and then this long after each time it has. (At the next stop after that.) */
const SHOW_FIRST = 100;
const SHOW_EVERY = 180;
/** The lens for the walk when it has two thirds of the screen (degrees, top to bottom; the game's own is 50). */
const WIDER = 60;
/** How often the page asks whether a new build of the game is being served (s). */
const ASK = 60;
/** Where the roadway that can be walked on is: Spear and Howard, by the building. (Nowhere else is a roadway floor at all.) */
const ROADS = { minX: -60, maxX: 300, minZ: -110, maxZ: 60 };
/** How long finding the way round for the map may take of each frame (ms): it's found ahead of the walker, a leg at a time. */
const AHEAD = 1.2;
/** Where the walk has got to, kept for a page that's loaded again (localStorage), and how long that's good for (ms). */
const KEPT = city.id === 'sf' ? 'stream-walk' : `stream-walk:${city.id}`; // (each city's walk is picked up where that city's had got to)
const KEEP = 30 * 60e3;

const ease = (rate, dt) => 1 - Math.exp(-rate * dt);
const smooth = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
/** The camera for a pause, [how far back, how far up (rad)]: facing something, or looking round. */
const shot = (indoors, look) => (look ? [(indoors ? 2.8 : 4.6) + 0.5, 0.08] : [indoors ? 2.8 : 4.6, indoors ? 0.26 : 0.14]);

/** Host mode with nobody at the controls for this long (s), and the tour has the walker back. */
const HOST_IDLE = 5 * 60;
/** Stops near enough to the nearest (m) are as good as it: the tour carries on from whichever of them it was nearest to getting to. */
const NEARBY = 12;

/** Something a cut to the next stop won't mend. */
class Fatal extends Error {}
/** Not something gone wrong: the host has asked for the walker, and what the tour was doing is dropped. */
class Hosted extends Error {}

/** Which build of the game a page is: the scripts it starts from (their names change with every build). Of the page itself, or of its HTML. */
function entry(page) {
  const doc = typeof page === 'string' ? new DOMParser().parseFromString(page, 'text/html') : page;
  return [...doc.querySelectorAll('script[type=module][src]')].map((s) => s.getAttribute('src')).filter((src) => src && !src.includes('/@vite/')).join(' ');
}

/** The stop the walk had got to when this page was last open, if that was a little while ago: { stop, lap }. */
function recall() {
  try {
    const k = JSON.parse(localStorage.getItem(KEPT) || 'null');
    const age = Date.now() - k?.time;
    if (!k || typeof k.stop !== 'string' || !(age < KEEP) || age < -60e3) return null;
    const count = (v) => (Number.isFinite(v) ? Math.max(0, Math.round(v)) : 0);
    return { stop: k.stop, lap: count(k.lap), games: count(k.games), walk: k.walk && typeof k.walk === 'object' ? k.walk : null };
  } catch {
    return null;
  }
}

export class Stream {
  /**
   * `brisk`: for looking it over, and for the checks: the walker sprints, stops are short, the game
   * of bocce is one frame, and everything on the screen changes sooner. `from`: the stop to begin at
   * (an id in stream/Tour.js); without it, the stop the walk had got to if the page has just been
   * loaded again, and the lobby if not. `seed` (or ?seed= in the address): where the walk goes is the
   * same every time for the same seed; without one it's different every time.
   */
  constructor(game, { brisk = false, from = '', host = false, seed = null } = {}) {
    this.game = game;
    this.brisk = brisk;
    /**
     * Host mode. `wanted`: it's been asked for (the tour gives way as soon as it can). `on`: the
     * host has the walker. `idle`: how long (s) with nothing touched before the tour takes it back.
     * `from`, `resumed`: the stop the tour was at, and the one it carried on from afterwards.
     */
    this.host = { wanted: !!host, on: false, idle: HOST_IDLE, last: 0, times: 0, from: '', resumed: '' };
    this._keys = new Set();
    this._padStart = false;
    /**
     * What chat's made the avatar do (stream/Emotes.js). `on`: it's doing it; `phase`: 'turning' (coming
     * round to the camera) or 'dancing'. `waiting`: one that's been asked for and can't be done yet.
     * `times`: how many it's done; `dropped`: how many it couldn't do in time. `last`: the last one's id.
     */
    this.emote = { on: false, cmd: '', id: '', phase: '', t: 0, hold: 0, side: 1, waiting: null, times: 0, dropped: 0, last: '' };
    this.overlay = new Overlay({ brisk, layout: () => game._resize(), act: (action) => this.act(action) });
    this.overlay.game = game; // (the live scene, for the world stats: stream/Overlay.js)
    this.daylight = null;
    /**
     * What a city that isn't San Francisco says of itself for the walk (cities/index.js: world().stream): which
     * way is north, its shapes for the map, where its roadway is, its words for where a point is. Null in San Francisco.
     */
    const own = (this.city = game.cityWorld?.stream ?? null);
    this.map = new Minimap(this.overlay, { explore: game.explore, stops: TOUR, north: own?.north, road: { ...(own?.roads ?? ROADS), is: (x, z) => this._roadway(x, z) } });
    // The city under the map's ground: the bay and the buildings' footprints, from the files the street's laid out from. (Without them the map is the ground alone.)
    (own?.chart ?? loadChart)().then((city) => this.map.chart(city), () => {});
    /** Where the walker is, in words, in the walk's other bottom corner. */
    this.place = new Whereabouts(this.overlay, { stops: TOUR, say: own?.whereabouts ? (x, z) => own.whereabouts(game.explore.lobby, x, z) : null });
    /** Music under the walk: quiet, quieter while the host has the walker or is talking. (?music=0 for none, ?mic=1 if the microphone's live from the start.) */
    const said = new URLSearchParams(location.search);
    this.music = new Music(this.overlay, { on: said.get('music') !== '0', mic: said.get('mic') === '1' });
    /** &emote=dance: the walker does it every so often with no chat, to be looked at. (`at`: when the next is, ms.) */
    this._preview = { emote: emoteOf(said.get('emote')), at: Infinity, n: 0 };
    this._at = { x: 0, z: 0, yaw: 0, index: 0, leg: '', ahead: [], spot: (i) => this._spot(TOUR[i]) };
    this._placed = false;
    this._planning = null;
    /** What it's doing: 'starting', 'routing', 'walking', 'lingering', 'bocce', 'showing' (what's recently changed has the screen), 'cut'. */
    this.state = 'starting';
    this.stop = null;
    const kept = from ? null : recall();
    const begin = placeOf(from || kept?.stop);
    /** Where the walk goes next (stream/Tour.js): the place it's heading for, the places on the way, where it's been lately. */
    this.walk = new Explorer({ seed: seed ?? said.get('seed'), at: begin || HOME, memory: kept && begin ? kept.walk : null });
    /** The stretch it's on (Explorer.hop): which place, and whether that's where it's going or only on the way. */
    this.hop = this.walk.hop;
    this.index = TOUR.findIndex((s) => s.id === this.walk.at);
    /** How many times it's been back to the lobby, and how many games of bocce it's played. */
    this.lap = kept && begin ? kept.lap : 0;
    this.games = kept && begin ? kept.games : 0;
    /** The stop it's carrying on from, if the page was loaded again part way round ('' if it began where it was told to, or in the lobby). */
    this.resumed = kept && begin ? begin : '';
    /** For the checks, and anyone looking from the console. */
    this.stats = { stops: 0, walked: 0, reroutes: 0, cuts: 0, short: 0, bocce: 0, shows: 0, planned: 0, errors: [], log: [] };
    /** The build of the game this page is, the one being served, and whether that's a new one waiting for the next stop. */
    this.build = { mine: entry(document), served: '', seen: 0, waiting: false };
    this._tasks = [];
    this._navs = {};
    this._driving = null;
    this._cam = { mode: 'follow', t: Math.random() * 100, heading: null, checked: 0, indoors: false };
    this._whereIn = 0;
    this._beat = performance.now();
    this._moved = performance.now();
    this._showAt = performance.now() + SHOW_FIRST * (brisk ? 0.1 : 1) * 1000;

    document.body.classList.add('stream');
    // Whenever the game fits its picture to the room it has, the stream sees to the lens.
    const fit = game._resize.bind(game);
    game._resize = () => {
      fit();
      this._lens();
    };
    game.edgeHints.on = false; // (the pegs at the floor's edge are for whoever's walking)
    game.on('tick', (dt) => this.update(dt));
    this._deafen();
    // What there is to show beside the walk is asked for now, so the picture's the size it'll stay before the curtain's up.
    this.overlay.fade(true, true);
    this.overlay.refresh();
    // The picture's stopped, or nothing's got anywhere for a long time: load the page again.
    this._alive = setInterval(() => {
      const now = performance.now();
      if (document.visibilityState !== 'visible' || game.curtain) return void (this._beat = this._moved = now);
      if (now - this._beat > FROZEN) this._restart('the picture stopped');
      else if (now - this._moved > IDLE) this._restart(`nothing's got any further in ${Math.round(IDLE / 60e3)} minutes (${this.state} at ${this.stop?.id})`);
    }, 5000);
    this._asking = setInterval(() => this.checkBuild(), ASK * (brisk ? 0.05 : 1) * 1000);
    game.renderer.domElement.addEventListener('webglcontextlost', () => this._restart('the graphics card dropped the picture'));
    window.addEventListener('error', (e) => this._note(`error: ${e.message}`));
    window.addEventListener('unhandledrejection', (e) => this._note(`rejection: ${e.reason?.message ?? e.reason}`));
  }

  /**
   * The game draws itself in what the panel beside the walk leaves of the screen. That's a squarer
   * picture than the one it was framed for, so it's given a wider lens to see as much to either side.
   */
  _lens() {
    const cam = this.game.camera;
    if (cam.aspect < 1 || cam.aspect >= 1.5 || cam.fov === WIDER) return;
    cam.fov = WIDER;
    cam.updateProjectionMatrix();
  }

  /** The curtain's up: off it goes, for good. */
  begin() {
    if (this._running) return;
    this._running = true;
    this._showAt = performance.now() + SHOW_FIRST * (this.brisk ? 0.1 : 1) * 1000;
    this._preview.at = performance.now() + 3000;
    this._run();
  }

  // ------------------------------------------------------------------ nobody's playing

  /** Keys, the mouse and fingers don't reach the game. */
  _deafen() {
    const shield = document.createElement('div');
    shield.className = 'stream-shield';
    document.body.appendChild(shield);
    const stop = (e) => {
      // (But for H, M and T, and in host mode the keys that walk: see _key.)
      if (e instanceof KeyboardEvent) this._key(e);
      // (A page that's been touched may play its music, if the browser was keeping it silent till then.)
      if (e.type === 'keydown' || e.type === 'pointerdown' || e.type === 'mousedown' || e.type === 'touchstart') this.music?.poke();
      e.stopImmediatePropagation();
      // (The browser's own keys are left to it: reload, full screen, the developer tools.)
      const browsers = e instanceof KeyboardEvent && (e.metaKey || e.ctrlKey || e.altKey || /^F\d+$/.test(e.key));
      if (e.cancelable && !browsers && e.type !== 'pointerdown' && e.type !== 'mousedown') e.preventDefault();
    };
    for (const type of ['keydown', 'keyup', 'keypress', 'wheel', 'pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'contextmenu', 'click'])
      window.addEventListener(type, stop, { capture: true, passive: false });
    window.addEventListener('blur', () => this._keys.clear());
  }

  // ------------------------------------------------------------------ host mode

  /** Host mode on, or off; or the other of what it is. */
  hostToggle(on = !this.host.wanted) {
    if (this.host.wanted === !!on) return;
    this.host.wanted = !!on;
    this._note(on ? 'host mode asked for' : 'host mode: handing back');
  }

  /** A key. H is host mode on and off. In host mode, which keys are down is kept, for _steer; Esc hands back. Nothing else is listened to. */
  _key(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.type === 'keyup') return void this._keys.delete(e.code);
    if (e.type !== 'keydown') return;
    if (e.code === 'KeyH') return void (e.repeat || this.hostToggle());
    // M: the music off, or on again. T: the host is talking (the music's turned down), or has stopped.
    if (e.code === 'KeyM') return void (e.repeat || this.music.mute());
    if (e.code === 'KeyT') return void (e.repeat || this.music.talk());
    if (!this.host.on) return;
    if (e.code === 'Escape') return void this.hostToggle(false);
    this._keys.add(e.code);
    this.host.last = performance.now();
  }

  /** A gamepad, if there's one plugged in and awake. */
  _gamepad() {
    try {
      for (const p of navigator.getGamepads?.() ?? []) if (p?.connected && p.axes.length >= 2) return p;
    } catch {}
    return null;
  }

  /** If the host has asked for the walker, what the tour's doing stops here. */
  _free() {
    if (this.host.wanted) throw new Hosted();
  }

  /** The host has the walker, until they hand it back (or leave it alone too long). Then the tour's next stop is the nearest. */
  async _hosting() {
    const h = this.host;
    this.state = 'host';
    this._driving = null;
    this._stickOff();
    this._cam.mode = 'follow';
    this._keys.clear();
    Object.assign(h, { on: true, last: performance.now(), times: h.times + 1, from: this.stop?.id ?? '', resumed: '' });
    this.overlay.hosting(true);
    this._note(`host mode: the host has the walker (the tour was at ${h.from})`);
    try {
      await this._until(() => !h.wanted);
    } finally {
      h.on = h.wanted = false;
      this._keys.clear();
      this._stickOff();
      this.overlay.hosting(false);
    }
    this.index = this._nearest();
    h.resumed = TOUR[this.index].id;
    this.hop = this.walk.from(h.resumed);
    this._note(`host mode over: the tour carries on from ${h.resumed}`);
    this._onward();
  }

  /**
   * The stop nearest the walker. Of the stops about as near as the nearest, it's the one the walk
   * was heading for, or the first of those on its way there, if any of them is.
   */
  _nearest() {
    const w = this._walker();
    if (!w) return this.index;
    const far = TOUR.map((stop) => {
      const [x, z] = this._spot(stop);
      return Math.hypot(x - w.pos.x, z - w.pos.z);
    });
    const least = Math.min(...far);
    const way = [TOUR[this.index].id, ...this.walk.path];
    let best = far.indexOf(least);
    let off = Infinity;
    for (let i = 0; i < TOUR.length; i++) {
      if (far[i] > least + NEARBY) continue;
      const k = way.indexOf(TOUR[i].id);
      if (k >= 0 && k < off) [best, off] = [i, k];
    }
    return best;
  }

  /** In host mode, each frame: the keys that are down and the gamepad's sticks, as the same stick the tour pushes, and the camera turned. */
  _steer(dt) {
    const ex = this.game.explore;
    const h = this.host;
    const k = this._keys;
    // (There's no way off the street from here. If the walker were ever off it all the same, nothing of that is shown: black, and the page starts over.)
    if (ex.world !== 'lobby') {
      this.overlay.fade(true, true);
      h.wanted = false;
      return this._restart(`the walker's off the street (${ex.world})`);
    }
    this._onward();
    const w = this._walker();
    if (!w || !ex.active || ex.cinematic) return this._stickOff();
    const down = (...codes) => (codes.some((c) => k.has(c)) ? 1 : 0);
    let x = down('KeyD') - down('KeyA');
    let y = down('KeyW') - down('KeyS');
    let turn = down('ArrowRight', 'KeyE') - down('ArrowLeft', 'KeyQ');
    let tilt = down('ArrowUp') - down('ArrowDown');
    let pace = down('ShiftLeft', 'ShiftRight') ? 2 : 1;
    const pad = this._gamepad();
    if (pad) {
      const dead = (v) => (Math.abs(v ?? 0) < 0.18 ? 0 : v);
      const px = dead(pad.axes[0]);
      const py = -dead(pad.axes[1]);
      if (!x && !y && (px || py)) {
        x = px;
        y = py;
        pace = Math.hypot(px, py) < 0.55 ? 0 : 1; // (a little way over is a stroll)
      }
      turn ||= dead(pad.axes[2]);
      tilt ||= -dead(pad.axes[3]);
      if (pad.buttons[0]?.pressed || pad.buttons[7]?.value > 0.5) pace = 2;
    }
    const push = Math.hypot(x, y);
    ex.stick.x = push > 1 ? x / push : x;
    ex.stick.y = push > 1 ? y / push : y;
    ex.stick.run = push ? pace : 0;
    if (turn || tilt) {
      ex.yaw -= turn * 1.9 * dt;
      ex.pitch = Math.min(0.95, Math.max(-0.1, ex.pitch - tilt * 0.9 * dt));
      ex._lastLook = performance.now(); // (the camera stays where it's been turned to, for a moment)
    }
    this._inside(dt);
    ex.dist += ((this._cam.indoors ? 2.8 : 4.6) - ex.dist) * ease(0.6, dt);
    if (push || turn || tilt) h.last = performance.now();
    // Nobody's touched anything in a long while: the tour has it back.
    else if (performance.now() - h.last > h.idle * 1000) this.hostToggle(false);
  }

  /** Is the walker indoors? (Looked at twice a second: the camera keeps closer in there.) */
  _inside(dt) {
    const c = this._cam;
    if ((c.checked -= dt) > 0) return;
    const g = this.game;
    const w = this._walker();
    c.checked = 0.5;
    c.indoors = !!(w && g.scooters?._indoors?.(w.pos.x, w.pos.z));
  }

  // ------------------------------------------------------------------ per frame

  /** Each frame, before Explore moves anyone (Game: 'tick'). */
  update(dt) {
    this._beat = performance.now();
    if (this.game.curtain) return;
    // (Start on a gamepad is H.)
    const start = !!this._gamepad()?.buttons[9]?.pressed;
    if (start && !this._padStart) this.hostToggle();
    this._padStart = start;
    for (let i = this._tasks.length - 1; i >= 0; i--) if (this._tasks[i](dt)) this._tasks.splice(i, 1);
    this._emoting();
    if (this.host.on) this._steer(dt);
    else if (this.emote.on) this._emoteHold(dt); // (the walk waits where it is: the way it was following is kept)
    else {
      this._drive(dt);
      this._camera(dt);
    }
    if (this.state !== 'starting' && this.state !== 'cut') this._where(dt); // (not while the walker's being put somewhere)
    this.music.update(dt, this.host.on);
    this._chart();
    this.overlay.update();
    // The time of day, going round (stream/Daylight.js), once the city's ground is there.
    // (Another city's scene is its street, explore.lobby: game.cityWorld is only the module that built it.)
    const ground = game.explore?.lobby?.sun ? game.explore.lobby : game.cityWorld;
    if (!this.daylight && ground?.sun) this.daylight = new Daylight(ground, game.scene);
    this.daylight?.update();
  }

  /**
   * Resolves with what `test(dt, t)` returns once that's something; with false after `limit` seconds.
   * In the game's own time. `giving`: it gives way to the host (rejects with Hosted when host mode is asked for).
   */
  _until(test, limit = Infinity, giving = false) {
    return new Promise((done, fail) => {
      let t = 0;
      this._tasks.push((dt) => {
        if (giving && this.host.wanted) {
          fail(new Hosted());
          return true;
        }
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

  // ------------------------------------------------------------------ what chat can make the avatar do: "!dance"

  /**
   * Chat's made the avatar do something (the overlay says so, from the chat service's file), or the
   * address asks for it: { id, cmd, until } (`until`: when chat can do another, on the page's clock,
   * s; 0 if that isn't known). It's done as soon as it can be. One at a time: with
   * one going, or one waiting, another isn't kept (the service doesn't send them that close).
   */
  act(action) {
    const e = this.emote;
    if (!EMOTES[action?.cmd] || e.on || e.waiting) return false;
    e.waiting = { id: String(action.id ?? ''), cmd: action.cmd, until: Number(action.until) || 0, asked: performance.now() };
    return true;
  }

  /** Can the walker do it now? On its feet on the street, in the picture, with nothing else having it or the screen. */
  _emoteFree() {
    const g = this.game;
    const ex = g.explore;
    if (!this._running || g.curtain || this.host.on || this.host.wanted || !ex.active || ex.cinematic || ex.world !== 'lobby') return false;
    if (this.state !== 'walking' && this.state !== 'lingering' && this.state !== 'routing') return false;
    // (Nor while something's over the walk: what's recently changed, a cut to black, the update screen.)
    if (this.overlay.state.show || this.overlay.black.classList.contains('on') || window.brb?.state?.on) return false;
    // (Out on the street and the waterfront, where the camera can come round to the walker: not in the building the walk sets out from.)
    if (EMOTE_NOT_IN.has(this.where?.zone)) return false;
    const p = g.players[g.localSide];
    return !!p.walk && !p._seatAnim && !!p.clips;
  }

  /** Each frame: one that's waiting is begun when it can be, or let go if that's taken too long; and &emote=… asks for the next. */
  _emoting() {
    const e = this.emote;
    const v = this._preview;
    const now = performance.now();
    if (v.emote && !e.on && !e.waiting && now >= v.at) this.act({ id: `preview-${++v.n}`, cmd: v.emote.cmd });
    const w = e.waiting;
    if (!w || e.on) return;
    if (now - w.asked > EMOTE.wait * 1000) {
      e.waiting = null;
      e.dropped++;
      v.at = now + 2000;
      return void this._note(`!${w.cmd}: not done (the walker wasn't free in time: ${this.state})`);
    }
    if (!this._emoteFree()) return;
    e.waiting = null;
    this._emote(w);
  }

  /**
   * The walker does it: stops, comes round to the camera, and the clip has the body for a few
   * seconds (characters/Character.js: emote), with the overlay's line up meanwhile. Then it's the
   * walk's again. It ends early if something else needs the walker (the host, a cut to another stop).
   */
  async _emote({ id, cmd, until }) {
    const e = this.emote;
    const emote = EMOTES[cmd];
    const g = this.game;
    const ex = g.explore;
    const p = g.players[g.localSide];
    const quick = this.brisk ? 0.4 : 1;
    // (The camera's about where it is, and stays there: the walker turns to it, a little to one side so it's seen three-quarters on.)
    Object.assign(e, { on: true, cmd, id, phase: 'turning', t: 0, hold: this._emoteView(ex.yaw), side: Math.random() < 0.5 ? -1 : 1 });
    this._stickOff();
    this.overlay.shout(cmd, { until });
    this._note(`!${cmd}: the walker stops to do it (${this.state} at ${this.stop?.id})`);
    // (It's the walk's own time that it has: not once bocce has the walker, "Recently changed" the screen, or the walk's cut to somewhere else.)
    const still = () => !this.host.on && !this.host.wanted && (this.state === 'walking' || this.state === 'lingering' || this.state === 'routing') && ex.active && !ex.cinematic && !!p.walk;
    try {
      // Round to the camera, and to a stop.
      await this._until((dt, t) => !still() || (t >= EMOTE.turn * quick && (p.walk?.speed ?? 0) < 0.4 && Math.abs(wrap(p.walk.yaw - (p.walk._body ?? p.walk.yaw))) < 0.5), 2.5);
      if (!still()) return;
      if (!p.emote(emote.clip, { loop: true, walk: true })) throw new Error(`there's no clip "${emote.clip}"`);
      e.phase = 'dancing';
      const mine = p._emote;
      await this._until((dt, t) => !still() || p._emote !== mine || t >= emote.seconds * quick, emote.seconds * quick + 2);
      if (p._emote === mine) p.stopEmote();
    } catch (err) {
      this._note(`!${cmd}: ${err?.message ?? err}`);
    } finally {
      this.overlay.hush();
      Object.assign(e, { on: false, phase: '', times: e.times + 1, last: id });
      this._preview.at = performance.now() + EMOTE.again * (this.brisk ? 0.3 : 1) * 1000;
      this._onward();
    }
  }

  /**
   * Where the camera looks from while the walker does it (the direction from the walker to it, rad):
   * where it is now, if there's nothing in between; if there is (a column, a kiosk, the corner of a
   * wall), the nearest way round from there that's clear. Where it is, if nowhere is.
   */
  _emoteView(yaw) {
    const ex = this.game.explore;
    const w = this._walker();
    if (!w) return yaw;
    const far = (this._cam.indoors ? EMOTE_SHOT.indoors : EMOTE_SHOT.outdoors) + 0.3;
    const in2 = (x, z, r, pad = 0) => x > r.minX - pad && x < r.maxX + pad && z > r.minZ - pad && z < r.maxZ + pad;
    const clear = (a) => {
      const [cx, cz] = [w.pos.x + Math.sin(a) * far, w.pos.z + Math.cos(a) * far];
      // (Somewhere the camera may be: Explore pulls it in from anywhere else.)
      if (!ex.camRects.some((r) => !r.closed && in2(cx, cz, r)) || ex.camBlocks?.some((r) => in2(cx, cz, r))) return false;
      // And nothing as tall as the walker's middle on the line between them (a few points along it are enough).
      for (let k = 1; k <= 8; k++) {
        const [x, z] = [w.pos.x + (cx - w.pos.x) * (k / 8), w.pos.z + (cz - w.pos.z) * (k / 8)];
        if (ex.colliders.some((c) => (c.top ?? Infinity) > 0.9 && in2(x, z, c, 0.12))) return false;
      }
      return true;
    };
    for (const turn of [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8]) if (clear(yaw + turn)) return yaw + turn;
    return yaw;
  }

  /** While it lasts, each frame: the stick's let go, the walker faces the camera, and the camera comes in a little and holds. */
  _emoteHold(dt) {
    const e = this.emote;
    const ex = this.game.explore;
    const w = this._walker();
    const c = this._cam;
    this._stickOff();
    if (!w || !ex.active || ex.cinematic) return;
    e.t += dt;
    c.t += dt;
    this._inside(dt);
    ex._lastLook = performance.now(); // (it's being held: Explore doesn't swing it in behind)
    w.yaw += wrap(e.hold + e.side * 0.35 - w.yaw) * ease(6, dt);
    ex.yaw += wrap(e.hold + e.side * 0.1 * Math.sin(e.t * 0.6) - ex.yaw) * ease(2, dt);
    ex.pitch += ((c.indoors ? 0.2 : 0.1) - ex.pitch) * ease(1.6, dt);
    ex.dist += ((c.indoors ? EMOTE_SHOT.indoors : EMOTE_SHOT.outdoors) - ex.dist) * ease(1.6, dt);
  }

  _walker() {
    const g = this.game;
    return g.players[g.localSide].walk ?? null;
  }

  // ------------------------------------------------------------------ the tour

  async _run() {
    // It begins with a cut to where it begins: the lobby, or the stop it had got to.
    let first = true;
    for (;;) {
      const stop = TOUR[this.index];
      this.stop = stop;
      try {
        await this._visit(stop, first);
        this.stats.stops++;
      } catch (e) {
        if (e instanceof Hosted) {
          // The host's turn. Afterwards the tour goes to the stop nearest where the walker was left (this.index), on foot.
          first = false;
          try {
            if (!(await this._settle())) throw new Error("the walker wasn't free");
            await this._hosting();
          } catch (err) {
            this.host.wanted = this.host.on = false;
            this.overlay.hosting(false);
            this._note(`host mode: ${err?.message ?? err}`);
            if (!(await this._settle())) return this._restart(`couldn't go on after host mode`);
          }
          continue;
        }
        this._note(`${stop.id}: ${e?.message ?? e}`);
        if (e instanceof Fatal) return this._restart(e.message);
        // Whatever it was, the walker's to be on its feet and free before the next stop.
        if (!(await this._settle())) return this._restart(`couldn't go on after ${stop.id}`);
      }
      first = false;
      this._onward();
      this._next();
    }
  }

  /**
   * On to the next place: the next on the way to where the walk is going; or, if this is where it
   * was going, somewhere new (stream/Tour.js chooses: by what's worth seeing, where it's been
   * lately, and what's just been built).
   */
  _next() {
    const w = this.walk;
    if (!w.ahead) w.heat = heat(this._built());
    const was = w.dest;
    this.hop = w.step();
    this.index = TOUR.findIndex((s) => s.id === this.hop.id);
    if (w.dest !== was) this._note(`next: ${TOUR.find((s) => s.id === w.dest)?.name ?? w.dest} (${w.dest}), ${Math.round(w.total)} m by ${w.path.length + 1} place${w.path.length ? 's' : ''}`);
  }

  /**
   * What's been built lately and what's being built now, as lines for the explorer (Tour.js, heat):
   * "Recently changed", what chat's vote had built, and what "Building now" says. The walk leans
   * toward wherever they name.
   */
  _built() {
    const o = this.overlay;
    const lines = o.entries.map((e) => ({ text: e.text, time: e.time }));
    for (const b of o.chat?.ideas?.built ?? []) if (typeof b?.title === 'string') lines.push({ text: b.title, time: b.at });
    const now = o.state.sidebar?.building?.title;
    if (now) lines.push({ text: now });
    return lines;
  }

  /** Something's got further: a step along the way, a ball thrown. (What the page being stuck is measured from.) */
  _onward() {
    this._moved = performance.now();
  }

  /** To a stop, and what's done there. `cut`: begin there (no walking to it). */
  async _visit(stop, cut = false) {
    // (The stretch as it was when the walk set out on it: the host may have had the walker since.)
    const hop = this.hop;
    if (cut) await this._cut(stop, this.resumed ? 'carrying on from here' : 'beginning here');
    else {
      const out = await this._walk(this._spot(stop), { fine: !!stop.fine, pace: this.brisk ? 2 : hop.pace });
      if (out !== 'there') await this._cut(stop, out);
      if (hop.arrive && stop.id === HOME) this.lap++;
    }
    // Between one thing and the next: the stop's kept, a new build of the game is loaded if there is one,
    // and what's recently changed has the screen if it's time.
    this._remember();
    this._free();
    if (!cut && this.build.waiting) await this._renew();
    await this._show();
    this._free();
    // What's done here is done when it's where the walk was going: passing by, it's a moment's pause at most.
    if (stop.act && hop.arrive) await this[`_${stop.act}`](stop);
    this._free();
    const stay = hop.arrive ? (stop.linger ?? 0) : hop.pause ? (stop.linger ?? 0) * 0.4 : 0;
    if (stay) await this._linger(stay * (this.brisk ? 0.2 : 1), stop.look);
  }

  /** Where a stop is: [x, z]. */
  _spot(stop) {
    if (stop.at === 'bocce') {
      const s = this.game.bocce.courts?.[this._court()]?.spot;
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
    try {
      if (g.bocce.play) {
        g.bocce.leave();
        if (!(await this._until(() => !g.bocce.play, 12))) g.bocce._drop();
      }
      g.bocce.auto = false;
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
    // (The building's glass doors part for anyone who walks up to them: they're not in the way.)
    const through = (box) => box.name === 'door';
    // Spear and Howard have traffic on them, and can be walked on: it keeps to their sidewalks, and crosses straight over.
    const dear = (x, z) => this._roadway(x, z);
    return (this._navs[fine ? 'fine' : 'wide'] ??= fine ? new Nav(ex, { cell: 0.4, room: 0.1, wide: 0.4, through, dear }) : new Nav(ex, { through, dear }));
  }

  /** Roadway that can be walked on: the ground there is a curb lower than the sidewalk. */
  _roadway(x, z) {
    const g = this.game;
    const ex = g.explore;
    // (Another city's ground says for itself what's roadway: its streets needn't be a kerb lower.)
    if (this.city) return ex.world === 'lobby' && !!this.city.road(ex.lobby, x, z);
    return ex.world === 'lobby' && x > ROADS.minX && z > ROADS.minZ && ex.lobby.groundAt(x, z, g.players[g.localSide]) < -0.1;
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
      await this._until(() => job.run(BUDGET), 40, true);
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
    return this._until(() => d.out, Infinity, true).finally(() => {
      if (this._driving === d) this._driving = null;
      this._stickOff();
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
    try {
      await this._until((dt, t) => t >= seconds, Infinity, true);
    } finally {
      c.mode = 'follow';
    }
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
    if (!w || !ex.active || ex.cinematic) return; // (the game of bocce has it)
    ex._lastLook = performance.now(); // it's being turned: Explore doesn't swing it in behind
    const c = this._cam;
    c.t += dt;
    this._inside(dt);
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

  /** Where the walker is, by the street's own names for its ground. (For the checks, and the log.) */
  _where(dt) {
    if ((this._whereIn -= dt) > 0) return;
    this._whereIn = 0.4;
    const g = this.game;
    const ex = g.explore;
    const pos = this._walker()?.pos ?? g.players[g.localSide].root.position;
    const z = ex.world === 'lobby' ? ex.lobby?.zoneAt?.(pos.x, pos.z) : null;
    this.where = { world: ex.world, zone: z?.id ?? '', name: z?.name ?? '', x: +pos.x.toFixed(2), z: +pos.z.toFixed(2) };
  }

  // ------------------------------------------------------------------ the map in the corner

  /** The map: where the walker is and which way it's facing. (Left as it was while "Recently changed" has the screen: it's put away then.) */
  _chart() {
    const ex = this.game.explore;
    const w = this._walker();
    const at = this._at;
    if (w) {
      at.x = w.pos.x;
      at.z = w.pos.z;
      at.yaw = w.yaw;
      this._placed = true;
    }
    at.index = this.index;
    this._legs();
    if (this.overlay.state.show) return;
    const shown = this._placed && ex.world === 'lobby' && this.state !== 'starting';
    this.map.update(at, shown);
    this.place.update(at, shown && this.state !== 'cut', this.where?.zone ?? '', performance.now() / 1000);
    this._plan();
  }

  /**
   * The stretches from here to where the walk is going, for the map: the one it's on, then each
   * after it, as [from, to] place ids under a name of their own ("pier-5>embarcadero"). Worked out
   * again only when the walk has moved on or changed its mind.
   */
  _legs() {
    const w = this.walk;
    const at = this._at;
    if (this._legsOf === this.hop && this._legsBy === w.path && this._legsN === w.path.length) return;
    [this._legsOf, this._legsBy, this._legsN] = [this.hop, w.path, w.path.length];
    const ids = [this.hop.from, this.hop.id, ...w.path];
    const legs = [];
    for (let i = 1; i < ids.length; i++) if (ids[i - 1] && ids[i]) legs.push({ key: `${ids[i - 1]}>${ids[i]}`, from: ids[i - 1], to: ids[i] });
    this._ahead = legs;
    at.leg = this.hop.from ? `${this.hop.from}>${this.hop.id}` : '';
    at.ahead = legs.map((l) => l.key);
  }

  /**
   * The way to where the walk is going, for the map's line: found ahead of the walker a stretch at
   * a time, beginning with the one it's on, by the same route finder from each place to the next. A
   * little a frame, and only while the walker's walking or stood looking. A stretch that's been
   * found is kept: the next time that way, it's there already. One there's no way along (the walk
   * will cut to its stop) is a straight line.
   */
  _plan() {
    if (this.state !== 'walking' && this.state !== 'lingering') return;
    let p = this._planning;
    if (!p) {
      for (const leg of this._ahead ?? []) {
        const stop = TOUR.find((s) => s.id === leg.to);
        const from = this._spot(TOUR.find((s) => s.id === leg.from));
        const to = this._spot(stop);
        if (this.map.has(leg.key, from, to)) continue;
        try {
          p = this._planning = { key: leg.key, from, to, job: this._nav(!!stop.fine).route(from, to) };
        } catch {
          this.map.way(leg.key, from, to, [from, to]);
        }
        if (p) break;
      }
      if (!p) return;
    }
    try {
      if (!p.job.run(AHEAD)) return;
    } catch {
      p.job = { path: null };
    }
    this.map.way(p.key, p.from, p.to, p.job.path?.length > 1 ? p.job.path : [p.from, p.to]);
    this.stats.planned++;
    this._planning = null;
  }

  // ------------------------------------------------------------------ what's recently changed

  /**
   * "Recently changed" has the whole screen for half a minute (Overlay.show), if it's time: every few
   * minutes, and soon after a build that's newer than any shown comes in. The walker waits where it is.
   */
  async _show() {
    const o = this.overlay;
    const now = performance.now();
    const every = SHOW_EVERY * (this.brisk ? 0.1 : 1) * 1000;
    // (Not while chat's voting: the count is in the panel, and the panel's under this. Nor while the walker's dancing for chat, or about to.)
    if (!o.entries.length || o.voting || this.emote.on || this.emote.waiting || (now < this._showAt && !(o.fresh && now > this._showAt - every * 0.8))) return;
    this.state = 'showing';
    this._stickOff();
    // (However it goes, the walk has the screen back in a minute and a half; at once, if the host wants the walker, or
    // if chat's vote comes into its last minutes meanwhile: its card is in the panel, and the panel's under this.)
    let over = false;
    const out = await Promise.race([o.show(), this._wait(90).then(() => 'late'), this._until(() => over || this.host.wanted || o.voting).then(() => (over ? '' : this.host.wanted ? 'host' : 'vote'))]);
    over = true;
    if (out === 'late' || out === 'host' || out === 'vote') await o.cancel();
    this._showAt = performance.now() + every;
    if (out === true) this.stats.shows++;
    this._onward();
  }

  // ------------------------------------------------------------------ the game of bocce

  /** Which court, this time. */
  _court() {
    const n = this.game.bocce.courts?.length ?? 1;
    return this.games % n;
  }

  /** A game of bocce, the computer throwing for both: a couple of frames most times, a whole game every third. */
  async _bocce() {
    const g = this.game;
    const ex = g.explore;
    const b = g.bocce;
    if (!b.courts?.length || !ex.active || ex.cinematic) return;
    b.auto = true;
    if (!b.start(this._court())) return void (b.auto = false);
    this.state = 'bocce';
    // (The board says who's throwing, not "You".)
    const mine = b.panel?.querySelector('.you .nm');
    if (mine) mine.textContent = g.players[g.localSide].def.name;
    const frames = this.brisk ? 1 : this.games % 3 === 2 ? 99 : 2;
    const limit = this.brisk ? 200 : frames > 2 ? 960 : 480;
    let was = '';
    try {
      await this._until((dt, t) => {
        const p = b.play;
        const now = p && `${p.frame} ${p.phase} ${p.balls.length}`;
        if (now !== was) this._onward();
        was = now;
        return !p || p.phase === 'over' || (p.phase === 'frameEnd' && p.frame >= frames && p.t > 2.4) || t > limit || this.host.wanted;
      });
      if (b.play?.phase === 'over' && !this.host.wanted) await this._wait(this.brisk ? 1 : 5);
      this.stats.bocce++;
      // (The other court next time, and every third game a whole one: kept, so a page that's loaded again doesn't begin the count over.)
      this.games++;
      this._remember();
    } finally {
      if (b.play) {
        b.leave();
        if (!(await this._until(() => !b.play, 12))) b._drop();
      }
      b.auto = false;
    }
  }

  // ------------------------------------------------------------------ when it goes wrong

  /** A cut to black, and the walker's put at a stop: when it can't be walked to, or the walk begins there. */
  async _cut(stop, why) {
    const ex = this.game.explore;
    this.state = 'cut';
    this.stats.cuts++;
    this._note(`${stop.id}: a cut there (${why})`);
    this._stickOff();
    await this.overlay.fade(true, this.overlay.black.classList.contains('whole'));
    try {
      if (ex.world !== 'lobby') throw new Fatal(`the walker's off the street (${ex.world})`);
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
      const lift = ex.lobby?.groundAt?.(at[0], at[1]) ?? 0;
      const back = ex.dist * Math.cos(ex.pitch);
      ex.yaw = w.yaw + Math.PI;
      ex._camLook.set(at[0], 1.45 + lift, at[1]);
      ex._camPos.set(at[0] + Math.sin(ex.yaw) * back, 1.45 + lift + Math.sin(ex.pitch) * ex.dist, at[1] + Math.cos(ex.yaw) * back);
      this._cam.heading = w.yaw;
      await this._wait(0.5);
    } finally {
      await this.overlay.fade(false);
    }
  }

  // ------------------------------------------------------------------ the page, loaded again

  /** The stop the walk's at is kept, with where it's heading and where it's been lately: a page that's loaded again carries on from it. */
  _remember() {
    try {
      localStorage.setItem(KEPT, JSON.stringify({ stop: TOUR[this.index].id, lap: this.lap, games: this.games, time: Date.now(), walk: this.walk.save() }));
    } catch {}
  }

  /**
   * Is the game that's being served still the one this page is? Its scripts have other names once
   * it's been built again. A new one waits for the walker's next stop (`build.waiting`), once it's
   * been seen twice running and its script is there to be had: not a build that's half written.
   */
  async checkBuild() {
    const b = this.build;
    try {
      const res = await fetch(location.pathname, { cache: 'no-store' });
      if (!res.ok) return b.waiting;
      const served = entry(await res.text());
      if (!served || !b.mine || served === b.mine) {
        Object.assign(b, { served, seen: 0, waiting: false });
        return false;
      }
      b.seen = served === b.served ? b.seen + 1 : 1;
      b.served = served;
      if (b.seen >= 2 && !b.waiting && (await fetch(served.split(' ')[0], { method: 'HEAD', cache: 'no-store' })).ok) {
        b.waiting = true;
        this._note(`a new build of the game is being served: it's loaded at the next stop`);
      }
    } catch {}
    return b.waiting;
  }

  /**
   * The new build is loaded, here at a stop: the page comes back to this stop (it's been kept).
   * If the new build's gone again, or the site isn't answering just now, the walk goes on and it's
   * tried at the next stop.
   */
  async _renew() {
    if (!(await this.checkBuild())) return;
    this._note(`${this.stop.id}: loading the new build, to carry on from here`);
    this.state = 'cut';
    this._stickOff();
    await this.overlay.fade(true, true);
    if (await this._answers()) {
      this._restarting = true;
      location.reload();
      await new Promise(() => {}); // (nothing more from this page)
    }
    await this.overlay.fade(false);
  }

  /** Is the site answering? (A page that's asked for while it's down is a page that never comes back.) */
  _answers() {
    return fetch(location.pathname, { cache: 'no-store' }).then((r) => r.ok, () => false);
  }

  /** Loads the page again in `wait` ms, or as soon after that as the site answers. */
  _again(wait) {
    const go = async () => {
      if (await this._answers()) location.reload();
      else setTimeout(go, 15000);
    };
    setTimeout(go, wait);
  }

  _note(text) {
    const line = `${new Date().toISOString().slice(11, 19)} ${text}`;
    (/^(error|rejection)/.test(text) ? this.stats.errors : this.stats.log).push(line);
    for (const list of [this.stats.errors, this.stats.log]) if (list.length > 200) list.splice(0, list.length - 200);
    console.info('[stream]', text);
  }

  /**
   * The page is loaded again, and comes back to the stream (the address still says ?stream=1) at the
   * stop after this one: whatever stopped it here isn't walked into again. If it's had to several
   * times in a few minutes, it waits a while first, rather than go round and round.
   */
  _restart(why) {
    if (this._restarting) return;
    this._restarting = true;
    this._note(`loading the page again: ${why}`);
    let wait = 2500;
    try {
      const KEY = 'stream-restarts';
      const times = JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((t) => Date.now() - t < 10 * 60e3);
      times.push(Date.now());
      sessionStorage.setItem(KEY, JSON.stringify(times));
      sessionStorage.setItem('stream-restarted', why);
      if (times.length > 4) wait = 5 * 60e3;
    } catch {}
    // (Carrying on from the place after this one: not straight back into whatever went wrong here.)
    if (this.stop) {
      try {
        this._next();
        this._remember();
      } catch {}
    }
    this.overlay.fade(true, true);
    this._again(wait);
  }

  // ------------------------------------------------------------------ for the checks

  /** Ends the walk that's under way as if this had happened to it: 'stuck', 'strayed', 'slow', or 'skip' (a cut to where it was going). */
  poke(out) {
    if (!this._driving) return false;
    this._driving.out = out;
    return true;
  }
}
