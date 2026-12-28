/**
 * A pack, put to work in the game: the walker's whereabouts go to the Engine, what it finds comes
 * back as a toast (Hud.js), a sound and whatever else the entry asks for (effects.js), and the
 * spots where F does something are lent to Explore for as long as they're live.
 *
 * It asks the game what any street answers, and nothing of a city by name:
 *
 *   game.explore            is somebody walking (`active`), in which world (`world`: a pack is for
 *                           the street, 'lobby'), and is something scripted going on (`cinematic`)?
 *   explore.spots           the list F chooses from (world/Explore.js: _updateSpots, _onF). A world
 *                           puts up a fresh list each time it's entered, so ours are put into
 *                           whichever list is the street's just now, and taken out of it again.
 *   explore.zone            the id of the zone the walker's in (the street's own zoneAt)
 *   explore.lobby.chunks    the street's CityChunks, if it has them: get(id) says whether a piece
 *                           of the city is built yet (cities/shared/CityChunks.js)
 *   game.players[…].walk    where the walker is, and how fast
 *   game.camera             which way the eye is turned (a trigger's `facing`: schema.js)
 *
 * None of it happens on the stream (mode.js: onAir), behind the curtain, off the street, or while
 * a picture's being taken; and none of it starts until the game's own welcome has had its say.
 *
 * Something that's been found can be gone back to: the list has a control for it (Hud.js), which
 * asks revisit(id). The tracker then shows the way there, as it does for a mission's next step,
 * until the walker arrives, and says the find over again when it does. Nothing is put in the
 * scene for it.
 *
 * A mission can be followed from the list before any of it is done (follow): the tracker keeps
 * to it, and points the way to where it begins.
 *
 * And the list can be asked for somewhere new (seek): the tracker shows the way to the nearest
 * place that isn't found yet, without its name, until it's found. Only a place: where an Easter
 * egg is, is never said.
 *
 * A race that can be run again (schema.js: `again`) is, from its first step, once it's found. A
 * better time is made as much of as finding it was; a slower one is only said.
 *
 * A mission that was waiting on something has its turn when that's found, and a toast says so.
 *
 * A place found that makes it half of them, or all but one, has a toast after its own to say so
 * (Engine.js: 'milestone').
 *
 * An Easter egg that has a clue gives it when the walker first comes near (Engine.js: 'clue'): a
 * toast and a small sound, and the list has it from then on.
 *
 * What's found is also said on the game's own bus, for anything else that cares to listen:
 * game.on('missionFound', ({ id, kind, city, tally }) => …), 'missionStep', 'missionAgain'
 * ({ id, city, took, best, better }) for a race that's run again, 'missionOpen' ({ id, city,
 * after }) for a mission whose turn has come, and 'missionsComplete' ({ id, city, tally }) when
 * the last thing in the pack is found (`id`: which it was).
 */
import { Engine } from './Engine.js';
import { onAir, pictured } from './mode.js';
import { EFFECTS, USUAL } from './effects.js';
import { localStore } from './store.js';

/** How often the walker's whereabouts are put to the pack (s). At a sprint that's a third of a metre. */
const EVERY = 1 / 15;
/** Nothing's asked, and nothing's shown, for this long after you're first let into the street (s). */
const GRACE = 6;

export class Missions {
  /**
   * `pack`: a pack as schema.js: definePack leaves it. `Hud`: the class that shows it (Hud.js), or
   * null for none. `effects`: a city's own, by name, beside the built-in ones. `store`: where
   * what's found is kept. `env`: the page (the checks pass their own).
   */
  constructor(game, pack, { Hud = null, effects = {}, store = localStore(pack.city), grace = GRACE, env = globalThis } = {}) {
    this.game = game;
    this.pack = pack;
    this.env = env;
    this.Hud = Hud;
    this.hud = null;
    this.grace = grace;
    this.effects = { ...EFFECTS, ...effects };
    for (const e of pack.entries) for (const name of e.effect ?? []) if (!this.effects[name]) throw new Error(`[missions] "${e.id}" asks for an effect there isn't: "${name}"`);
    this.engine = new Engine(pack, { store });
    /** Is it running: somebody's walking the street, and it's not the stream? */
    this.live = false;
    /** The walker's doing something an entry asked for (effects.js: a dance), until it's over or they walk on. */
    this.emoting = null;
    this._since = 0;
    this._owed = 0;
    this._host = null;
    this._mine = [];
    this._rev = -1;
    /** What the tracker last showed of the Engine, and how long the walker's been off the street since it was last on it (s). */
    this._shown = -1;
    this._off = 0;
    this._begun = false;
    /** What the walker's being shown the way back to (an entry's id), or null. */
    this.revisiting = null;
    /** …or the place that isn't found yet that they're being shown the way to (its id), or null. One or the other. */
    this.seeking = null;
    this._at = { x: 0, z: 0, speed: 0, zone: '', lookX: 0, lookZ: 0, built: (id) => this._built(id) };

    this.engine.on('found', ({ entry, tally, took }) => {
      // (The place the walker was being shown the way to: it's found, and that's the end of that.)
      if (this.seeking === entry.id) this.seek(false);
      this._run(entry);
      this.hud?.found(entry, tally, this.engine.current(), took);
      game.emit?.('missionFound', { id: entry.id, kind: entry.kind, city: pack.city, tally });
    });
    this.engine.on('again', ({ entry, took, best, was, better }) => {
      if (better) this._run(entry);
      else game.sfx?.ready?.();
      this.hud?.again?.(entry, { took, best, was, better }, this.engine.current());
      game.emit?.('missionAgain', { id: entry.id, city: pack.city, took, best, better });
    });
    this.engine.on('step', ({ entry, done, total, step, gap }) => {
      game.sfx?.ready?.();
      // (The line stays with the mission that's followed, if that's another: the toast says whose step it was. And for a
      // race that's being run again, how it stands to its best run there.)
      this.hud?.step(entry, done, total, step, this.engine.current(), gap);
      game.emit?.('missionStep', { id: entry.id, city: pack.city, done, total });
    });
    this.engine.on('lapse', ({ entry }) => this.hud?.lapse(entry, this.engine.current()));
    // Half the places found, or all but one: said after the find that made it so.
    this.engine.on('milestone', (m) => this.hud?.milestone?.(m));
    // An Easter egg that's been come near, and has a clue to give: once.
    this.engine.on('clue', ({ entry }) => {
      game.sfx?.ready?.();
      this.hud?.clue?.(entry);
    });
    // Missions whose turn has come, now that what they waited on is found: said together, after the find itself.
    this.engine.on('open', ({ entries, by }) => {
      this.hud?.opened?.(entries);
      for (const entry of entries) game.emit?.('missionOpen', { id: entry.id, city: pack.city, after: by.id });
    });
    // The last thing in the pack, found: said after everything else that find had to say.
    this.engine.on('complete', ({ tally, by }) => {
      this.hud?.complete?.(tally);
      game.emit?.('missionsComplete', { id: by.id, city: pack.city, tally });
    });
    this.engine.on('reset', ({ tally }) => {
      // (Nothing's gone back to that isn't found any more.)
      if (this.revisiting && !this.engine.has(this.revisiting)) this.revisit(null);
      // (…and nowhere's made for that can't be any more: its turn may have gone with what was forgotten.)
      if (this.seeking && !this.engine.place(this.seeking)) this.seek(false);
      this.hud?.forget?.();
      this.hud?.tally(tally, this.engine.current());
    });
  }

  /** Each frame (the game's 'tick'). */
  update(dt) {
    if (this.gone) return;
    const g = this.game;
    const ex = g.explore;
    this._emote(dt);
    const me = g.players?.[g.localSide];
    const w = me?.walk;
    // A public interior is off the street: its own doors are the only things F does in there.
    const inside = !!ex?.interiors?.state?.inside;
    const walking = !onAir(g, this.env) && !g.curtain && !!ex?.active && ex.world === this.pack.world && !ex.cinematic && !!w && !inside;
    if (!walking) return void this._away(dt);
    if ((this._since += dt) < this.grace) return;
    // Back on the street: a race's clock ran on while the walker was off it.
    if (this._off > 0) this.engine.pass(this._off);
    this._off = 0;
    this._begun = true;
    this.live = true;
    const hud = this._hud();
    hud?.show(!pictured(this.env));
    hud?.update(dt);
    this._owed += dt;
    if (this._owed >= EVERY) {
      const at = this._at;
      at.x = w.pos.x;
      at.z = w.pos.z;
      at.speed = w.speed ?? 0;
      at.zone = ex.zone ?? '';
      this._look(at);
      this.engine.update(this._owed, at);
      this._owed = 0;
      // Which mission is under way can change with nothing said (a race given up at its first step): the tracker follows.
      if (hud && this._shown !== this.engine.rev) {
        this._shown = this.engine.rev;
        hud.tally(this.engine.tally(), this.engine.current());
      }
      // Somewhere to go back to: the way there, until the walker's in the place; and then it's said over again.
      let back = this.revisiting ? this._toward(this.engine.back(this.revisiting, at), at, false) : null;
      if (back?.here) {
        const { entry } = this.engine.byId.get(this.revisiting);
        this.revisit(null);
        this.game.sfx?.ready?.();
        hud?.recall?.(entry);
        back = null;
      }
      // Or somewhere that isn't found yet: the way there, as to a mission's step (a view's place says where to look).
      if (this.seeking) {
        back = this._toward(this.engine.place(this.seeking, at), at);
        if (!back) this.seek(false);
        // (A view's place is found by standing in it and looking, for a moment: how long that moment has to go.)
        else if (back.here) back.wait = this.engine.wait(this.seeking);
      }
      hud?.way?.(this._way(at), back);
      // …and which of its steps that is, by name.
      hud?.next?.(this.engine.next(at));
    }
    this._offer(ex);
  }

  /** Nobody's walking the street (or it's the stream): nothing's shown, and no spot of ours is anywhere. */
  _away(dt = 0) {
    // (Only once it's been going: nothing's on a clock before that. And no more than an hour of it is worth counting.)
    if (this._begun) this._off = Math.min(3600, this._off + dt);
    if (!this.live && !this._host) return;
    this.live = false;
    this.hud?.show(false);
    this._withdraw();
  }

  _hud() {
    if (this.hud || !this.Hud) return this.hud;
    this.hud = new this.Hud(this.game.hud.el, { title: this.pack.title, done: this.pack.done, rows: () => this.engine.journal(), clock: () => this.engine.clock(), pace: () => this.engine.pace(), revisit: (id) => this.revisit(id), follow: (id) => this.follow(id), seek: (on) => this.seek(on), env: this.env, game: this.game });
    this.hud.tally(this.engine.tally(), this.engine.current());
    return this.hud;
  }

  /**
   * Show the way back to something that's been found (its id), or stop showing it (null). Only
   * what's found and has one place to be can be gone back to: true if the way is being shown.
   * It's let go of when the walker gets there.
   */
  revisit(id = null) {
    const entry = id && this.engine.back(id, this._at) ? this.engine.byId.get(id).entry : null;
    // (Asked for somewhere to go back to, the walker's no longer after somewhere new. Asked to stop, that's left be.)
    if (!entry && this.seeking) return false;
    this.seeking = null;
    this.revisiting = entry ? entry.id : null;
    this.hud?.pin?.(entry ? { id: entry.id, kind: entry.kind, title: entry.title } : null);
    return !!entry;
  }

  /**
   * Show the way to the nearest place that isn't found yet, or stop showing it (false). The
   * tracker's line is then that place's, with no name to it ("Somewhere new", and its hint if
   * the pack gave it one), the way there and how far. It's the place that was nearest when it
   * was asked for, and stays that one until it's found: true if there was one to show the way
   * to. Only a place (Engine.nearest). It isn't kept between visits.
   */
  seek(on = true) {
    const to = on ? this.engine.nearest(this._at) : null;
    // (Asked to stop with nothing sought, whatever's being gone back to is left be.)
    if (!to && !this.seeking) return false;
    this.revisiting = null;
    this.seeking = to ? to.id : null;
    const entry = to ? this.engine.byId.get(to.id).entry : null;
    // (Its name isn't given: it hasn't been found. Its hint is what the list says of it already.)
    this.hud?.pin?.(entry ? { id: entry.id, kind: entry.kind, note: entry.hint, seek: true } : null);
    return !!to;
  }

  /**
   * Keep to one mission from here on (its id), or to none (null): the tracker's line is that
   * mission's, with the way to its next step, before any of it is done; and it stays with it
   * while other missions get further (Engine.follow). Only a mission that isn't done, and whose
   * turn has come: true if it's the one that's kept to. It's kept between visits, as its id (store.js).
   */
  follow(id = null) {
    const on = this.engine.follow(id);
    // (Whatever was being gone back to, or made for, is let go of: the walker's asked for something else.)
    if (on && this.revisiting) this.revisit(null);
    if (on && this.seeking) this.seek(false);
    this._shown = this.engine.rev;
    this.hud?.tally(this.engine.tally(), this.engine.current());
    return on;
  }

  /**
   * Which way the mission under way goes next, as the tracker shows it: how far it is to the edge
   * of the place (`metres`), and how far round from where the eye is turned it lies (`turn`:
   * radians, to the right; null if there's no saying). In the place, with the step still to do,
   * it's `here`; and if the place is a view, the way is to what's looked at from it (`look`).
   * And if the step is one that has to be held, and is being, it's how long that has to go (`wait`: s).
   */
  _way(at) {
    const way = this._toward(this.engine.way(at), at);
    // (In the place, with the step's clock running: how long it has still to be held.)
    if (way?.here) way.wait = this.engine.wait();
    return way;
  }

  /** The same of any place (`to`: { id, x, z, r, facing }, or null). `views`: is a view's place somewhere to look from, or only somewhere to be? */
  _toward(to, at, views = true) {
    if (!to) return null;
    const d = Math.hypot(to.x - at.x, to.z - at.z);
    const here = d <= to.r;
    const look = views && here && !!to.facing;
    const dx = (look ? to.facing[0] : to.x) - at.x;
    const dz = (look ? to.facing[1] : to.z) - at.z;
    // (To the right of the way the eye is turned (x, z) is (-z, x): the camera's own +x.)
    const seen = (at.lookX !== 0 || at.lookZ !== 0) && (!here || look);
    return { id: to.id, metres: Math.max(0, d - to.r), here, look, turn: seen ? Math.atan2(dz * at.lookX - dx * at.lookZ, dx * at.lookX + dz * at.lookZ) : null };
  }

  /**
   * Which way the eye is turned, on the ground: the game's camera, which looks down its own -z
   * (the third column of its matrix, as it was last drawn). Straight up or down is no way at all.
   */
  _look(at) {
    const m = this.game.camera?.matrixWorld?.elements;
    const x = m ? -m[8] : 0;
    const z = m ? -m[10] : 0;
    const l = Math.hypot(x, z);
    at.lookX = l > 0.05 ? x / l : 0;
    at.lookZ = l > 0.05 ? z / l : 0;
  }

  /** Is that piece of the city up? (A street with no chunks has everything up.) */
  _built(id) {
    const chunks = this.game.explore?.lobby?.chunks;
    return typeof chunks?.get === 'function' ? !!chunks.get(id) : true;
  }

  // ------------------------------------------------------------------ F

  /** Our spots, in the street's list of them: put in again whenever that's a new list, or which of ours are live has changed. */
  _offer(ex) {
    if (!Array.isArray(ex.spots) || (ex.spots === this._host && this.engine.rev === this._rev)) return;
    this._withdraw();
    this._rev = this.engine.rev;
    this._host = ex.spots;
    this._mine = this.engine.spots().map((s) => ({ id: `find:${s.key}`, find: s.id, label: s.label, x: s.x, z: s.z, r: s.r, act: () => this.engine.press(s.key) }));
    this._host.push(...this._mine);
  }

  _withdraw() {
    const host = this._host;
    if (!host) return;
    const mine = new Set(this._mine);
    for (let i = host.length - 1; i >= 0 && mine.size; i--) if (mine.has(host[i])) host.splice(i, 1);
    this._host = null;
    this._mine = [];
    this._rev = -1;
  }

  // ------------------------------------------------------------------ what a find does

  _run(entry) {
    const g = this.game;
    const me = g.players?.[g.localSide];
    for (const name of entry.effect ?? USUAL[entry.kind] ?? []) {
      try {
        this.effects[name]?.({ game: g, entry, me, missions: this });
      } catch (e) {
        console.warn(`[missions] the effect "${name}" didn't come off:`, e);
      }
    }
  }

  /** A clip an effect set going is stopped when it's had its time, when the walker walks on, or when something else takes them. */
  _emote(dt) {
    const e = this.emoting;
    if (!e) return;
    const ex = this.game.explore;
    const speed = e.who.walk?.speed ?? 0;
    e.left -= dt;
    // (F is often pressed still coming to a stop: it's walking on only once they've stood.)
    if (speed < 0.3) e.stood = true;
    const on = e.left > 0 && !(e.stood && speed > 0.6) && e.who._emote === e.action && !!ex?.active && !ex.cinematic && !!e.who.walk && !e.who.walk.sit;
    if (on) return;
    if (e.who._emote === e.action) e.who.stopEmote?.();
    this.emoting = null;
  }

  // ------------------------------------------------------------------ from the console, and for the checks

  /** Forget everything that's been found here (or only the entries named). */
  reset(ids = null) {
    this.engine.reset(ids);
  }

  get state() {
    return {
      city: this.pack.city,
      live: this.live,
      onAir: onAir(this.game, this.env),
      tally: this.engine.tally(),
      // (Is everything in the pack found?)
      complete: this.engine.complete,
      current: this.engine.current(),
      following: this.engine.chosen,
      sequel: this.engine.sequel,
      revisiting: this.revisiting,
      seeking: this.seeking,
      clues: Object.keys(this.engine.clues),
      spots: this._mine.map((s) => ({ id: s.find, label: s.label, x: s.x, z: s.z, r: s.r })),
      hud: this.hud?.state ?? null,
    };
  }

  /** Takes it all away again: the spots, and what's on the screen. */
  destroy() {
    this._withdraw();
    if (this.emoting?.who._emote === this.emoting?.action) this.emoting?.who.stopEmote?.();
    this.emoting = null;
    this.hud?.destroy();
    this.hud = null;
    this.live = false;
    this.gone = true;
  }
}
