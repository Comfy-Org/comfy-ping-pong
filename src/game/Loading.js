import * as THREE from 'three';
import { stats as backstage } from '../render/Backstage.js';

/**
 * Gets the one place you chose to begin in ready, and nothing else (game/Places.js; the start
 * screen's count follows `fraction`: ui/Lobby.js).
 *
 *  - The office: its furniture, both players, and what's built from them.
 *  - Anywhere on the street: the street, your own character, and the one chair it borrows from the
 *    office. The office itself, and whoever waits at its table, are left for the elevator's first
 *    ride up (`office()`, from render/Backstage.js), behind its shut doors.
 *
 * In two stages, because an online game doesn't know which character is yours until the other
 * player's there:
 *
 *    prepare()  what the place is made of is here and built;
 *    arrive()   you're stood in it, its shaders and pictures are ready (so nothing stops dead the
 *               first time you turn to look at it), and a few frames of it have been drawn.
 *
 * All of it happens behind the game's curtain (Game.curtain): nothing's on screen but the count,
 * and nothing you press moves anything until the start screen lifts it. At home that's a few
 * seconds. Over a plane's Wi-Fi it's the difference between waiting once and stuttering for
 * minutes while forty models land around you.
 */
const FILES = { office: 48, lobby: 12 }; // about how many files three's loaders fetch for each, for a count that makes sense before the list is in
const STEPS = 66; // about how many breaths the street's builders take (Backstage: breathe). More than this, and the count waits at the end of its share for them

export class Loading {
  constructor(game) {
    this.game = game;
    /** You're in, and the curtain's up. */
    this.done = false;
    this.prepared = false;
    this.arrived = false;
    /** Began on the street, but it couldn't be put up: you're in the office instead. */
    this.fellBack = false;
    /** What holds you still until the curtain's up (Explore's `cinematic`). */
    this.hold = null;
    this._stage = 0; // 0 fetching and building · 1 getting it ready to draw · 2 the last frames
    this._loaded = 0;
    this._total = 0;
    this._best = 0;
    this._movedAt = performance.now();
    this._breaths = backstage.breaths;
    // (three's own loaders all report to this one manager.)
    const manager = THREE.DefaultLoadingManager;
    const before = manager.onProgress;
    manager.onProgress = (url, loaded, total) => {
      before?.(url, loaded, total);
      this._loaded = loaded;
      this._total = total;
      this._movedAt = performance.now();
    };
  }

  /** Stage one. (It doesn't matter yet which character is yours.) */
  prepare() {
    return (this._preparing ??= this._prepare());
  }

  /** Stage two: call it once it's settled who you are. Resolves when you could be let in. */
  arrive() {
    return (this._arriving ??= this.prepare().then(() => this._arrive()));
  }

  async _prepare() {
    const g = this.game;
    if (g.place.world === 'office') await this.office();
    // The street: its own files, the chair it borrows (world/Lobby.js: ready), and whoever's wanted from the start.
    else await Promise.allSettled([g.explore.lobby.ready(), ...g.players.map((p) => p.ready)]);
    this._movedAt = performance.now();
    this.prepared = true;
  }

  /**
   * The office: fetched, put up, and ready to draw. At the start, if you begin there; otherwise the
   * first time the elevator's on its way up to it. `officeFraction` says how far along it is.
   */
  async office() {
    const g = this.game;
    this._office ??= { loaded: this._loaded, total: this._total, in: false, done: false };
    await Promise.allSettled([g.loadOffice(), ...g.players.map((p) => p.ready)]);
    this._office.in = true;
    this._movedAt = performance.now();
    await g.warmup.settled(8000);
    this._office.done = true;
  }

  async _arrive() {
    const g = this.game;
    const ex = g.explore;
    const me = g.players[g.localSide];
    // Nothing moves until the curtain's up. The camera's put where it will be, though: what's drawn behind the
    // curtain is then the view you'll first see, and that's the one whose things are sent to the graphics card.
    const hold = (this.hold = { update: (dt) => me.walk && ex._updateCamera(dt, me.walk.pos, 1.45 + (ex.world === 'lobby' ? (me.walk._ground ?? 0) : 0)) });
    let street = g.place.world === 'lobby' && !!ex.lobby?._built;
    if (street) {
      ex.enter({ start: 'street' });
      street = await ex.startOnStreet(g.place.at);
      ex.cinematic = hold;
      if (street) {
        // Its shaders are made for its own lights, so not before it's the floor that's showing.
        this._stage = 1;
        await g.backstage.arrive('lobby');
        await g.warmup.settled(6000);
      }
    }
    if (!street) {
      // The office: where you chose to begin, or (as it's always been) where you are if the street couldn't be put up.
      if (g.place.world !== 'office') {
        // (A city with no office over its street has nowhere else to put you: the start screen says it went wrong.)
        if (!g.city.office) throw new Error(`${g.city.name} could not be put up`);
        this.fellBack = true;
        console.warn('[start] the street could not be put up: the office instead');
        await this.office();
      }
      if (!ex.active) ex.enter({ start: true });
      ex.cinematic = hold;
    }
    this._stage = 2;
    await g.primed(3);
    this.arrived = true;
  }

  /** Still waiting on the network (and not on this machine's own work)? */
  get fetching() {
    return this._stage === 0 && !this.prepared && !(backstage.breaths > this._breaths);
  }

  /** 0…1, never backwards. The files and the building are most of it; getting it ready to draw is the rest. */
  get fraction() {
    return (this._best = Math.max(this._best, Math.min(1, this._now())));
  }

  _now() {
    if (this.done || this.arrived) return 1;
    const g = this.game;
    if (g.place.world === 'office' || this.fellBack) return this._stage === 2 ? 0.98 : 0.97 * this.officeFraction;
    if (this._stage === 2) return 0.98;
    if (this._stage === 1) {
      // Arriving: its shaders are built in the background, then it's let through a few things at a time.
      const a = g.backstage._arrival;
      if (!a) return 0.96;
      const shaders = Math.min(1, (performance.now() - a.t0) / 4000);
      const through = a.total ? 1 - a.held.length / a.total : 0;
      return 0.72 + 0.24 * (a.phase === 'reveal' ? 0.45 + 0.55 * through : 0.45 * shaders);
    }
    const files = this.prepared ? 1 : Math.min(1, this._loaded / Math.max(this._total, FILES.lobby));
    const built = this.prepared ? 1 : Math.min(1, (backstage.breaths - this._breaths) / STEPS);
    return 0.2 * files + 0.52 * built;
  }

  /** How far along the office is, 0…1: its files, then putting it up, then getting it ready to draw. */
  get officeFraction() {
    const o = this._office;
    if (!o) return 0;
    if (o.done) return 1;
    if (o.in) return 0.94;
    return 0.9 * Math.min(1, (this._loaded - o.loaded) / Math.max(this._total - o.total, FILES.office));
  }

  /** How long since anything last came in (ms). A long time means the connection has stalled. */
  get quietFor() {
    return performance.now() - this._movedAt;
  }
}
