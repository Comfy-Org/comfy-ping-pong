import { defineInteriors, within } from './define.js';
import { Streamed } from './Streamed.js';
import { Markers } from './Portal.js';
import { Fade } from './Fade.js';

/**
 * A city's public interiors: the lobbies and concourses you can walk into off its street.
 *
 * One of these stands beside a street (the game's 'lobby' world: world/Lobby.js in San Francisco,
 * cities/norfolk/Ground.js in Norfolk, whatever a later city puts up) and is given the city's list
 * (define.js). For each interior on it:
 *
 *   outside   a mark on the ground at each of its doors, and F there to go in
 *   near      its geometry is fetched and built as you come up to any of its doors, and let go
 *             when you've walked away from all of them (Streamed.js, on ../CityChunks.js)
 *   inside    the walker, the camera and the edge pegs keep to the interior's own walls and floor
 *             in place of the street's; F at a door to go back out
 *
 * It asks nothing of the street but what every street already has (world/Explore.js swaps the same
 * lists when a street comes in): `group`, `spots`, `active` and `groundAt`. And it changes nothing
 * of the street's: going in keeps what Explore was walking by and puts the interior's in its place,
 * and going out puts it back.
 *
 * What an interior's build() hands back (in the street's own frame: an interior stands where its
 * building does, so what's through its windows is the street itself):
 *
 *   group        its meshes
 *   rects        where a walker's centre may be        ┐
 *   colliders    what a walker's pushed out of         │ as world/Explore.js has them
 *   camRects     where the camera may be, with `top`   │
 *   camBlocks    what the camera's kept out of         ┘
 *   floor        how high its floor is, or groundAt(x, z) where it isn't level
 *   surfaceAt?   what's underfoot at (x, z): 'carpet', 'wood' or 'concrete' (audio/Sfx.js)
 *   spots?       things to do in it ({ id, label, x, z, r, act })
 *   canLeave?(position)   false where F at a door isn't to take you out: on a landing over one (storeys.js)
 *   update?(dt, manager, position)   each frame you're in it or near it, with where you are
 *                (and the manager for what else it can say: `sight()`, where the camera's looking from)
 *   enter?(manager, position) leave?() dispose?()
 *
 * The lists are read once, as you go in, and Explore then walks by those very arrays: a room with a
 * great many walls can keep `camBlocks` to the few near you by changing that array in place, in its
 * update() (the camera asks every one of them many times a frame). A room on more than one storey
 * does the same with all four, and its floor's height, as you go up and down its stairs, and with
 * a box in `camBlocks` keeps the camera off the treads behind you (storeys.js).
 *
 * The frame's own clock drives it (game.on('tick')), so the street needn't call it.
 *
 * Said as it happens, for whatever's listening (game.on): 'interiorEnter' and 'interiorLeave', with
 * { id, portal }; and Explore's own 'zoneEnter' with the interior's zone, as for any place walked into.
 *
 * Not done yet: it's the walker at this keyboard that goes in. Someone else in the room who goes in
 * is drawn where they are, but at the street's height and not the interior's floor (Norfolk, the
 * first city with an interior, is walked alone).
 */

/** How long the picture takes to go dark at a door, and to come back (s). */
const OUT = 0.22;
const IN = 0.3;
/** Out of the interior's floor by more than this, you've been put somewhere else (a cut, a fixed view): you've left (m). */
const STRAY = 2.5;
const EYE = 1.45;

export class Interiors {
  /**
   * @param game     the game (its players, its clock, its HUD)
   * @param explore  world/Explore.js: what walks
   * @param street   the street these interiors open off
   * @param list     the city's interiors (define.js)
   * @param options  { fade }: what to dim the picture with (Fade.js unless it says)
   */
  constructor(game, explore, street, list = [], { fade = new Fade() } = {}) {
    this.game = game;
    this.explore = explore;
    this.street = street;
    this.defs = defineInteriors(list);
    this.fade = fade;
    /** The interior you're in: { def, portal, result, was, ground }. Null on the street. */
    this.current = null;
    /** Going through a door. */
    this.busy = false;
    this._dip = null;
    this._streams = new Map();
    this._spots = [];
    this._marks = new Map();
    this.markers = new Markers(street.group);
    const context = { game, explore, street };
    for (const def of this.defs) {
      this._streams.set(def.id, new Streamed(street.group, def, context, (d, result) => this._changed(d, result)));
      for (const portal of def.portals) {
        const spot = { id: `interior:${def.id}:${portal.id}`, label: portal.label, x: portal.at.x, z: portal.at.z, r: portal.r, act: () => void this.enter(def.id, portal.id) };
        this._spots.push(spot);
        if (!portal.marker) continue;
        const { x, z } = portal.mark ?? portal.at;
        const out = this.markers.add({ x, z, yaw: portal.at.yaw }, portal.mark?.y ?? street.groundAt?.(x, z) ?? 0, 'out', def.id);
        this._marks.set(`${def.id}:${portal.id}`, { out, in: null });
      }
    }
    // The street hands its spots to Explore each time it comes in. If it's in already, Explore has its copy.
    street.spots?.push(...this._spots);
    if (street.active && explore.spots !== street.spots) explore.spots?.push(...this._spots);
    this._tick = (dt) => this.update(dt);
    game.on?.('tick', this._tick);
  }

  // ------------------------------------------------------------------ what's where

  def(id) {
    return this.defs.find((d) => d.id === id) ?? null;
  }

  /** An interior's geometry, if it's built: what its build() gave back. */
  get(id) {
    return this._streams.get(id)?.result ?? null;
  }

  /** For the checks, and anyone looking from the console. */
  get state() {
    const w = this._walker();
    return {
      inside: this.current?.def.id ?? null,
      busy: this.busy,
      fade: this.fade.level,
      interiors: this.defs.map((d) => {
        const s = this._streams.get(d.id);
        return { id: d.id, name: d.name, kind: d.kind, loaded: s.loaded, loads: s.loads, unloads: s.unloads, distance: w ? s.distance(w.pos) : null, portals: d.portals.map((p) => p.id) };
      }),
    };
  }

  _walker() {
    const g = this.game;
    return g.players?.[g.localSide]?.walk ?? null;
  }

  /**
   * The camera's line, as world/Explore.js is about to draw it: from your eyes ({ x, y, z }), the
   * way to the camera ({ dx, dy, dz }, a length of 1) and how far off it rides (`far`). For a room
   * that keeps the camera off a floor Explore knows nothing of: the treads of a stair behind you
   * (storeys.js). The one object each time: read it, don't keep it.
   */
  sight() {
    const ex = this.explore;
    const w = this._walker();
    if (!w || !Number.isFinite(ex.yaw) || !Number.isFinite(ex.pitch) || !(ex.dist > 0)) return null;
    const flat = Math.cos(ex.pitch);
    return Object.assign((this._sight ??= {}), {
      x: w.pos.x,
      y: EYE + (w._ground ?? 0),
      z: w.pos.z,
      dx: Math.sin(ex.yaw) * flat,
      dy: Math.sin(ex.pitch),
      dz: Math.cos(ex.yaw) * flat,
      far: ex.dist,
    });
  }

  _changed(def, result) {
    // The ground's height under a door may be the interior's own (a floor above the street).
    for (const portal of def.portals) {
      const marks = this._marks.get(`${def.id}:${portal.id}`);
      if (!marks) continue;
      if (marks.in) this.markers.remove(marks.in);
      marks.in = null;
      if (!result) continue;
      const { x, z, yaw } = portal.inside;
      marks.in = this.markers.add({ x, z, yaw: yaw + Math.PI }, groundOf(result)(x, z), 'in', def.id);
    }
    // Its shaders are started now, a few a frame, and not all at once on the frame you first look in (render/Warmup.js).
    if (result) this.game.warmup?.rescan();
  }

  // ------------------------------------------------------------------ per frame

  update(dt) {
    if (this._gone) return;
    const ex = this.explore;
    const street = this.street;
    if (!street.active || ex.world !== 'lobby') {
      // The street's been taken down round you (called back to the match): it's put Explore's lists back itself.
      if (this.current || this._dip) this._dropped();
      return;
    }
    const w = this._walker();
    if (!w) return;
    if (this._dip) this._fade(dt);
    else if (this.current && !within(this.current.result.rects, w.pos, STRAY)) this._restore();
    const here = this.current?.def;
    for (const s of this._streams.values()) {
      s.update(w.pos, dt, s.def === here || s.def === this._wanted);
      // Round a door you're near, and the one you're in.
      if (s.loaded && (s.def === here || s.distance(w.pos) < s.def.loadWithin * 2)) s.result.update?.(dt, this, w.pos);
    }
    // Explore's things to do are by where you are on the plan. Over a door isn't at it.
    if (this.current) {
      const out = this.current.result.canLeave?.(w.pos) ?? true;
      for (const e of this.current.exits) e.r = out ? e.reach : 0;
    }
    this.markers.update(dt, w.pos, here?.id ?? null, !!ex.cinematic?.photo);
  }

  // ------------------------------------------------------------------ through a door

  /**
   * Go into an interior by one of its doors (the first, unless it says). Resolves true once
   * you're standing in it. It's fetched first if it isn't there yet: the picture stays dark until it is.
   */
  async enter(id, portalId) {
    const def = this.def(id);
    const portal = def?.portals.find((p) => p.id === portalId) ?? def?.portals[0];
    const ex = this.explore;
    if (!portal || this.busy || this.current || !this.street.active || ex.world !== 'lobby' || ex.cinematic || !this._walker()) return false;
    this.busy = true;
    this._wanted = def;
    try {
      await this._through(async (mine) => {
        const result = await this._streams.get(def.id).preload();
        if (!result) throw new Error(`Interior ${def.id} isn't there`);
        if (mine()) this._swapIn(def, portal, result);
      });
      return this.current?.def === def;
    } catch (e) {
      console.error(`Interior ${def.id}`, e);
      this.game.hud?.message('The doors are shut', 'Try them again in a moment', 2);
      return false;
    } finally {
      this._wanted = null;
      this.busy = false;
    }
  }

  /** Back out to the street, by the door you came in at or the one it names. Resolves true once you're out. */
  async leave(portalId) {
    const now = this.current;
    if (!now || this.busy || this.explore.cinematic) return false;
    const portal = now.def.portals.find((p) => p.id === portalId) ?? now.portal;
    this.busy = true;
    try {
      await this._through((mine) => mine() && this._restore(portal));
      return !this.current;
    } finally {
      this.busy = false;
    }
  }

  /**
   * The picture goes dark, `change` is made behind it (and waited for), and it comes back. Nothing
   * moves meanwhile: it's held as a cinematic, as the elevator's ride is (world/Explore.js).
   * `change` is handed `mine()`: whether the walker's still ours to move. If something else has
   * taken it meanwhile (a fixed view, a cut), the door isn't gone through, and the picture's given back.
   */
  _through(change) {
    return new Promise((resolve, reject) => {
      const ex = this.explore;
      const hold = {
        interior: true,
        update: (dt) => {
          const w = this._walker();
          if (w) ex._updateCamera?.(dt, w.pos, EYE + (w._ground ?? 0));
        },
      };
      ex.cinematic = hold;
      this.game.hud?.setPrompt('');
      this._dip = { hold, phase: 'out', level: this.fade.level, change, resolve, reject, error: null };
    });
  }

  _fade(dt) {
    const dip = this._dip;
    const ex = this.explore;
    const mine = () => ex.cinematic === dip.hold;
    if (dip.phase === 'out') {
      if (mine()) {
        dip.level += dt / OUT;
        this.fade.set(dip.level);
        if (dip.level < 1) return;
        dip.phase = 'wait';
        Promise.resolve()
          .then(() => dip.change(mine))
          .catch((e) => (dip.error = e))
          .then(() => (dip.phase = 'in'));
        return;
      }
      dip.phase = 'in';
    }
    if (dip.phase === 'in') {
      dip.level = mine() ? dip.level - dt / IN : 0;
      this.fade.set(dip.level);
      if (dip.level > 0) return;
      this._dip = null;
      this.fade.set(0);
      if (mine()) ex.cinematic = null;
      if (dip.error) dip.reject(dip.error);
      else dip.resolve();
    }
  }

  // ------------------------------------------------------------------ in and out

  _swapIn(def, portal, result) {
    // (Before anything of Explore's is touched: a room with no floor to keep to would leave you with none.)
    if (!Array.isArray(result.rects) || !result.rects.length) throw new Error(`Interior ${def.id}: build() gave no rects to walk in`);
    const g = this.game;
    const ex = this.explore;
    const me = g.players[g.localSide];
    const ground = groundOf(result);
    const was = {
      colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats,
      zoneAt: ex.zoneAt, surfaceAt: ex.surfaceAt, groundAt: me.groundAt,
      /** What was on the list of things to do. */
      doing: [...ex.spots],
    };
    const exits = def.portals.map((p) => ({ id: `leave:${def.id}:${p.id}`, label: p.leave, x: p.inside.x, z: p.inside.z, r: p.r, reach: p.r, act: () => void this.leave(p.id) }));
    Object.assign(ex, {
      colliders: result.colliders ?? [],
      rects: result.rects,
      camRects: result.camRects ?? result.rects.map((r) => ({ ...r, top: 3 })),
      camBlocks: result.camBlocks ?? [],
      seats: result.seats ?? null,
    });
    // The things to do are changed on the list Explore has, and not by giving it another: there are
    // those that add to whatever list it holds each time it's a new one (game/Bocce.js, its courts).
    ex.spots.splice(0, Infinity, ...exits, ...(result.spots ?? []));
    const zone = result.zone ?? def.zone;
    ex.zoneAt = () => zone;
    ex.surfaceAt = result.surfaceAt ?? (() => result.surface ?? 'concrete');
    me.groundAt = ground;
    this.current = { def, portal, result, was, ground, exits };
    this._stand(portal.arrive, ground);
    result.enter?.(this, this._walker().pos);
    g.emit?.('interiorEnter', { id: def.id, portal: portal.id });
  }

  /** Explore walks by the street's lists again. With a portal, you're stood outside it, facing away from the door. */
  _restore(portal = null) {
    const now = this.current;
    if (!now) return;
    const g = this.game;
    const ex = this.explore;
    const me = g.players[g.localSide];
    const { was } = now;
    was.spots.splice(0, Infinity, ...was.doing);
    Object.assign(ex, { colliders: was.colliders, rects: was.rects, camRects: was.camRects, camBlocks: was.camBlocks, spots: was.spots, seats: was.seats });
    ex.zoneAt = was.zoneAt;
    ex.surfaceAt = was.surfaceAt;
    if (me.groundAt === now.ground) me.groundAt = was.groundAt;
    this.current = null;
    now.result.leave?.(this);
    if (portal) this._stand({ ...portal.at, yaw: portal.at.yaw + Math.PI }, was.groundAt);
    g.emit?.('interiorLeave', { id: now.def.id, portal: portal?.id ?? null });
  }

  /** The street went while you were inside. Its own leave() has put Explore back as it found it: only what's ours is undone. */
  _dropped() {
    const dip = this._dip;
    this._dip = null;
    this.fade.set(0);
    if (dip) {
      // (Nothing went wrong: the door just wasn't gone through. enter() and leave() answer false.)
      if (this.explore.cinematic === dip.hold) this.explore.cinematic = null;
      dip.resolve();
    }
    const now = this.current;
    if (!now) return;
    const me = this.game.players[this.game.localSide];
    now.was.spots.splice(0, Infinity, ...now.was.doing);
    if (me.groundAt === now.ground) me.groundAt = () => 0;
    this.current = null;
    now.result.leave?.(this);
    this.game.emit?.('interiorLeave', { id: now.def.id, portal: null });
  }

  /** Stand the walker at a place, still, with the camera already behind it (as world/Explore.js: startOnStreet). */
  _stand(at, ground) {
    const ex = this.explore;
    const w = this._walker();
    const y = ground?.(at.x, at.z) ?? 0;
    w.pos.x = at.x;
    w.pos.z = at.z;
    w.yaw = at.yaw;
    w._body = undefined;
    w.speed = 0;
    w._ground = y;
    ex._vel?.set(0, 0, 0);
    ex.yaw = at.yaw + Math.PI;
    if (Number.isFinite(at.pitch)) ex.pitch = at.pitch;
    const back = ex.dist * Math.cos(ex.pitch);
    ex._camLook?.set(at.x, EYE + y, at.z);
    ex._camPos?.set(at.x + Math.sin(ex.yaw) * back, EYE + y + Math.sin(ex.pitch) * ex.dist, at.z + Math.cos(ex.yaw) * back);
    ex._close = undefined;
    ex._over = 0;
  }

  /** The street's gone for good: the marks, the spots and whatever's built go with it. */
  dispose() {
    if (this.current) this._restore();
    this._dropped();
    this._gone = true;
    for (const s of this._streams.values()) s.dispose();
    this.markers.dispose();
    this.fade.dispose();
    for (const list of [this.street.spots, this.explore.spots]) {
      if (!list) continue;
      for (const spot of this._spots) {
        const i = list.indexOf(spot);
        if (i >= 0) list.splice(i, 1);
      }
    }
  }
}

/** An interior's floor as a function of where you are, whichever way it was given. */
function groundOf(result) {
  if (typeof result.groundAt === 'function') return result.groundAt;
  const floor = result.floor ?? 0;
  return () => floor;
}
