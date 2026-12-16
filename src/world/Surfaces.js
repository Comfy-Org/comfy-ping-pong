import * as THREE from 'three';
import { BACK_BEND, dipFor } from '../characters/Drink.js';
import { KITCHEN, deskWing } from './OfficeWorkspace.js';

/**
 * Setting a drink down, and picking it up again.
 *
 * What a drink can stand on is declared here: the props in TABLES, and the parts of the floor's
 * own joinery in BUILT_IN. Each is a surface with its own state: the drinks standing on it,
 * whose they are and where. Where exactly on it a drink goes isn't declared but found: a point
 * in reach of your hand that's on top, level, and clear of whatever else is there (a monitor, a
 * keyboard, the coffee machine, another drink).
 *
 * Q puts down the drink in your hand, standing or sitting at a table, and picks up one of yours
 * that's in reach. A drink that's been put down keeps its sips. You can leave MAX of them about;
 * one more and the oldest is cleared away.
 *
 * Online, where yours stand goes out with your walking as a short list (netState), and the other
 * player's are stood where theirs says (applyRemote): a state and not an event, like the rest, so
 * a late joiner sees them too. You can't pick up theirs.
 */

/** The props a drink can stand on, by file. */
const TABLES = /^(cafe_table(?:_kitchen|_window|_corridor|_reception_walnut|_reception_tulip)?|booth_table|dining_table_wood(?:_kitchen|_conference)?|marble_coffee_table|standing_desk|kitchen_island)\.glb$/;
/**
 * And what's built into the floor (Floor.js), which has no prop to go by: where it is in the desk
 * wing's frame (m), and how high its top may be.
 */
const BUILT_IN = [{ name: 'kitchen worktop', from: { x: KITCHEN.maxX - 0.8, z: KITCHEN.minZ }, to: { x: KITCHEN.maxX, z: KITCHEN.minZ + 5.5 }, y: [0.8, 1] }];
/** How many of your drinks can be left about. */
const MAX = 4;
/** A top has to be this high to count (m): not the floor, not a shelf over your head. */
const TOP = [0.3, 1.25];
/** The level ground a drink needs round its middle (m), how level (m), and how near another's middle it can go. */
const FOOT = { r: 0.045, level: 0.004, apart: 0.1 };
/**
 * Where the hand tries: a grid of spots [ahead, to the right] of you (m), the ones nearest an
 * easy reach first.
 */
const EASY = [0.38, 0.18];
const TRIES = [];
for (let ahead = 0.24; ahead < 0.79; ahead += 0.06) for (let side = -0.3; side < 0.43; side += 0.08) TRIES.push([ahead, side]);
TRIES.sort((a, b) => Math.hypot(a[0] - EASY[0], a[1] - EASY[1]) - Math.hypot(b[0] - EASY[0], b[1] - EASY[1]));
/**
 * How far that is: the arm, nearly straight, from wherever bending toward it brings the shoulder
 * (as much as `most`, rad, on your feet, and `sat` in a chair). And how long the hand is given to
 * get there before the drink goes anyway, and to come back (s).
 */
const REACH = { arm: 0.97, most: 1.15, sat: 0.95, time: 0.75, after: 0.25 };
/** How long a drink takes to settle from the hand onto the spot (s). */
const SETTLES = 0.12;
const DOWN = new THREE.Vector3(0, -1, 0);

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _w = new THREE.Vector3();
const meshesOf = (obj) => {
  const out = [];
  obj.traverse((o) => o.isMesh && out.push(o));
  return out;
};

export class Surfaces {
  /** `skip`: tables that are taken up by something else (chess, cards), as [{ x, z }]. */
  constructor(game, explore, { skip = [] } = {}) {
    this.game = game;
    this.explore = explore;
    this.skip = skip;
    /** The surfaces: { name, box, meshes, near, y, drinks }. Made when first needed. */
    this.list = null;
    this.mine = []; // your drinks that are standing somewhere, oldest first
    this.theirs = []; // and the other player's
    this._theirs = ''; // their list as it last came
    this.hint = ''; // what Q would do now, for the prompt
    this.plan = null;
    this.act = null; // a hand on its way to put one down or pick one up
    this.cine = null;
    this._since = 1;
    this._shown = '';
    this.ray = new THREE.Raycaster();
  }

  get me() {
    const g = this.game;
    return g.players[g.localSide];
  }

  get them() {
    const g = this.game;
    return g.players[1 - g.localSide];
  }

  /** Where drinks come from, in the order the list sent online numbers them. */
  get sources() {
    const ex = this.explore;
    return [ex.fridge, ex.kitchenFridge, ex.coffee];
  }

  _build() {
    const arena = this.game.arena;
    const props = arena.props ?? [];
    const floor = arena.floor?.group;
    if (!props.length || !floor) return false;
    // Everything stood about goes in one group, which is only there to see on the office floor
    // (the street and the roof hide what's showing when you get there, not what turns up after).
    this.group = new THREE.Group();
    props[0].obj.parent.add(this.group);
    floor.updateWorldMatrix(true, true);
    const built = meshesOf(floor).map((mesh) => ({ mesh, box: new THREE.Box3().setFromObject(mesh) }));
    const stood = props.map((p) => ({ file: p.file, obj: p.obj, box: new THREE.Box3().setFromObject(p.obj) }));
    // What's over a surface and could be in a drink's way: the floor's own pieces to look for with
    // the surface itself (a keyboard, a sink), and the props standing on it to keep clear of.
    const over = (box, from) => new THREE.Box3(new THREE.Vector3(box.min.x, from, box.min.z), new THREE.Vector3(box.max.x, box.max.y + 0.4, box.max.z));
    this.list = [];
    for (const { file, obj, box } of stood) {
      if (!TABLES.test(file)) continue;
      const mid = box.getCenter(_v);
      if (this.skip.some((s) => Math.hypot(s.x - mid.x, s.z - mid.z) < 0.4)) continue;
      const space = over(box, box.max.y - 0.15);
      this.list.push({
        name: file,
        box,
        y: [Math.max(TOP[0], box.max.y - 0.15), box.max.y + 0.01],
        meshes: meshesOf(obj),
        near: built.filter((b) => b.box.intersectsBox(space)).map((b) => b.mesh),
        clutter: stood.filter((s) => s.obj !== obj && s.box.min.y > space.min.y && s.box.intersectsBox(space)).map((s) => s.box),
        drinks: [],
      });
    }
    for (const { name, from, to, y } of BUILT_IN) {
      const [a, b] = [deskWing.point(from), deskWing.point(to)];
      const box = new THREE.Box3().setFromPoints([new THREE.Vector3(a.x, y[0], a.z), new THREE.Vector3(b.x, y[1], b.z)]);
      const space = over(box, y[0]);
      this.list.push({
        name,
        box,
        y,
        meshes: built.filter((m) => m.box.intersectsBox(space)).map((m) => m.mesh),
        near: [],
        clutter: stood.filter((s) => s.box.min.y > y[0] - 0.02 && s.box.intersectsBox(space)).map((s) => s.box),
        drinks: [],
      });
    }
    for (const s of this.list) s.all = [...s.meshes, ...s.near];
    return true;
  }

  /** What isn't a prop but stands on a surface all the same (the coffee machine), to keep clear of. */
  _extras() {
    const obj = this.explore.coffee?.obj;
    if (!obj?.parent) return [];
    return [(this._machine ??= new THREE.Box3().setFromObject(obj))];
  }

  /** How high `surface` is at (x, z), if a drink could stand there: on top, level, and clear of what's on it. */
  _level(surface, x, z) {
    const { ray } = this;
    const from = surface.box.max.y + 0.4;
    ray.far = from - surface.y[0] + 0.05;
    const drop = (px, pz) => {
      ray.ray.origin.set(px, from, pz);
      ray.ray.direction.copy(DOWN);
      return ray.intersectObjects(surface.all, false)[0];
    };
    const hit = drop(x, z);
    if (!hit || !surface.meshes.includes(hit.object)) return null;
    const y = hit.point.y;
    if (y < surface.y[0] || y > surface.y[1] || y < TOP[0] || y > TOP[1]) return null;
    if (hit.face && _n.copy(hit.face.normal).transformDirection(hit.object.matrixWorld).y < 0.97) return null;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const side = drop(x + dx * FOOT.r, z + dz * FOOT.r);
      if (!side || Math.abs(side.point.y - y) > FOOT.level) return null;
    }
    const m = FOOT.r;
    for (const b of [...surface.clutter, ...this._extras()]) {
      if (x > b.min.x - m && x < b.max.x + m && z > b.min.z - m && z < b.max.z + m && b.max.y > y + 0.01 && b.min.y < y + 0.3) return null;
    }
    return y;
  }

  /** You, for reaching: where you are, which way you face, and your right shoulder and arm. */
  _body() {
    const me = this.me;
    const D = me.drink;
    const pos = me.root.getWorldPosition(new THREE.Vector3());
    const fwd = new THREE.Vector3(0, 0, 1).transformDirection(me.model.matrixWorld);
    fwd.y = 0;
    fwd.normalize();
    const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
    const shoulder = D.arm.arm.getWorldPosition(new THREE.Vector3());
    // Bending is at the spine, about the line across the body, and on your feet at the hips too.
    const spine = me.bones.spine.getWorldPosition(new THREE.Vector3());
    const seated = this._seated();
    const hips = me.legs ? me.legs.hips.getWorldPosition(new THREE.Vector3()) : spine;
    const most = seated ? REACH.sat : REACH.most;
    // What's held is in the hand, the fingers pointing ahead: that much further than the wrist.
    const hand = D.middle.length() * D.arm.scale;
    return { pos, fwd, right, shoulder, spine, hips, seated, across: right.clone().negate(), most, arm: (D.arm.upper + D.arm.lower) * REACH.arm, hand };
  }

  /** How far you'd bend to get your hand to `grip` (rad): the least that does it, or null if nothing does. */
  _bend(body, grip) {
    const wrist = _w.copy(grip).addScaledVector(body.fwd, -body.hand);
    for (let lean = 0; lean <= body.most + 1e-6; lean += 0.05) {
      if (this._shoulder(body, lean).distanceTo(wrist) <= body.arm) return lean ? lean + 0.03 : 0.04;
    }
    return null;
  }

  /** Where bending `lean` (rad) brings the shoulder. */
  _shoulder(body, lean) {
    // The back, then the hips, and on your feet the knees (see Drink.js).
    const back = Math.min(lean, BACK_BEND);
    const at = _v.copy(body.shoulder).sub(body.spine).applyAxisAngle(body.across, back).add(body.spine);
    at.sub(body.hips).applyAxisAngle(body.across, lean - back).add(body.hips);
    if (!body.seated) at.y -= dipFor(lean);
    return at;
  }

  /** The furthest the hand gets from where the shoulder is now, however you bend (m): a quick upper limit. */
  _span(body) {
    return body.arm + body.hand + this._shoulder(body, body.most).distanceTo(body.shoulder);
  }

  /** Somewhere in reach to stand a drink of `shape`: { surface, point, grip, lean }, or null. */
  _place(shape) {
    const body = this._body();
    const { pos, fwd, right } = body;
    const span = this._span(body);
    for (const surface of this.list) {
      const b = surface.box;
      if (pos.x < b.min.x - 0.75 || pos.x > b.max.x + 0.75 || pos.z < b.min.z - 0.75 || pos.z > b.max.z + 0.75) continue;
      for (const [ahead, side] of TRIES) {
        const x = pos.x + fwd.x * ahead + right.x * side;
        const z = pos.z + fwd.z * ahead + right.z * side;
        if (x < b.min.x || x > b.max.x || z < b.min.z || z > b.max.z) continue;
        // (The cheap questions first: is there a drink there already, is it anywhere near in reach.)
        if (surface.drinks.some((d) => Math.hypot(d.x - x, d.z - z) < FOOT.apart)) continue;
        if (_v.set(x, THREE.MathUtils.clamp(body.shoulder.y, surface.y[0], surface.y[1]), z).distanceTo(body.shoulder) > span) continue;
        const y = this._level(surface, x, z);
        if (y === null) continue;
        const grip = new THREE.Vector3(x, y + shape.heldAt, z);
        const lean = this._bend(body, grip);
        if (lean !== null) return { surface, point: new THREE.Vector3(x, y, z), grip, lean };
      }
    }
    return null;
  }

  /** The nearest of your drinks that's in reach and in front of you: { item, grip, lean }, or null. */
  _mine() {
    if (!this.mine.length) return null;
    const body = this._body();
    let best = null;
    for (const item of this.mine) {
      const grip = new THREE.Vector3(item.x, item.y + item.source.shape.heldAt, item.z);
      if ((item.x - body.pos.x) * body.fwd.x + (item.z - body.pos.z) * body.fwd.z < 0.05) continue;
      const lean = this._bend(body, grip);
      if (lean === null) continue;
      const far = grip.distanceTo(body.shoulder);
      if (!best || far < best.far) best = { item, grip, lean, far };
    }
    return best;
  }

  /** Sat down at a table or on a sofa (not on the way there, and not at a computer). */
  _seated() {
    const seats = this.explore.seats;
    return !!seats?.current && seats._sitting?.phase === 'sit' && !seats.current.monitor;
  }

  /** And all the way down: the body has stopped moving into the seat. */
  _settled() {
    const anim = this.me._seatAnim;
    return this._seated() && anim?.mode === 'sit' && anim.t >= anim.dur;
  }

  /** What Q would do just now: put down what you hold, pick up one of yours, or nothing. */
  _plan() {
    const ex = this.explore;
    const me = this.me;
    const D = me.drink;
    if (!ex.active || ex.world !== 'office' || !me.walk || !D || !me.model || ex.cinematic || D.sipping || D.to) return null;
    if (ex.chess?.seated || ex.hoops?.playing || (ex.seats?.current && !this._settled())) return null;
    const source = this.sources.find((s) => s?.held);
    if (source) {
      if (D.can !== source.given.get(me)) return null;
      const place = this._place(source.shape);
      return place && { down: true, source, ...place };
    }
    if (D.can) return null;
    const near = this._mine();
    return near && { down: false, source: near.item.source, ...near };
  }

  /** Q. */
  onKey() {
    if (this.act || !this.list) return;
    const plan = (this.plan = this._plan());
    if (!plan) return;
    const ex = this.explore;
    const me = this.me;
    const seated = this._seated();
    this.act = { ...plan, t: 0, done: false, seated };
    this.hint = '';
    if (!seated) {
      // Standing, you stay put while the hand's out.
      this.cine = ex.cinematic = { allowLook: true, update: (dt) => ex._updateCamera(dt, me.walk.pos) };
      this.game.hud.setPrompt('');
    }
  }

  /** The hand on its way, each frame. */
  _reach(dt) {
    const a = this.act;
    const ex = this.explore;
    const me = this.me;
    const D = me.drink;
    const end = () => {
      D?.reach(null);
      if (this.cine && ex.cinematic === this.cine) ex.cinematic = null;
      this.act = this.cine = null;
      this._since = 1;
    };
    // Something else took over (you stood up, the match called you back): leave it.
    if (!D || !me.walk || !ex.active || a.seated !== this._seated() || (!a.seated && ex.cinematic !== this.cine)) return end();
    a.t += dt;
    if (a.done) return a.t > REACH.after && end();
    if (a.down && !a.source.held) return end();
    a.source.still = 0;
    D.reach(a.grip, a.lean);
    if (!a.seated) me.lookAt(a.grip, 0.4);
    if (D.gap > 0.03 && a.t < REACH.time) return;
    if (a.down) this._setDown(a);
    else this._pickUp(a.item);
    D.reach(null);
    a.done = true;
    a.t = 0;
  }

  _setDown({ source, surface, point }) {
    const held = source.given.get(this.me);
    const from = held.getWorldPosition(new THREE.Vector3());
    const turn = new THREE.Euler().setFromQuaternion(held.getWorldQuaternion(new THREE.Quaternion()), 'YXZ').y;
    const sips = source.sips;
    const drink = source.setDown();
    if (!drink) return;
    const item = { source, drink, surface, x: point.x, y: point.y, z: point.z, sips, from, k: 0 };
    this._stand(item, turn);
    drink.position.copy(from);
    this.mine.push(item);
    if (this.mine.length > MAX) this._clear(this.mine[0], this.mine);
    this.game.sfx.setDown();
  }

  _pickUp(item) {
    if (!this.mine.includes(item) || item.source.held) return;
    this._forget(item, this.mine);
    item.source.pickUp(item.drink, item.sips);
  }

  /** Stand `item`'s drink in the room where it says, and on its surface's books. */
  _stand(item, turn = 0) {
    const { drink } = item;
    this.group.add(drink);
    drink.position.set(item.x, item.y, item.z);
    drink.rotation.set(0, turn, 0);
    drink.scale.setScalar(1);
    drink.visible = true;
    item.surface?.drinks.push(item);
  }

  /** Off the books (it's been picked up). */
  _forget(item, list) {
    list.splice(list.indexOf(item), 1);
    const on = item.surface?.drinks;
    if (on?.includes(item)) on.splice(on.indexOf(item), 1);
  }

  /** And gone altogether (cleared away). */
  _clear(item, list) {
    this._forget(item, list);
    item.drink.removeFromParent();
  }

  /** The surface with (x, y, z) on top of it, if there is one. */
  _under(x, y, z) {
    return this.list.find((s) => x >= s.box.min.x && x <= s.box.max.x && z >= s.box.min.z && z <= s.box.max.z && y >= s.y[0] - 0.02 && y <= s.y[1] + 0.02) ?? null;
  }

  /** Where your drinks stand, for the other player: [[source, x, y, z (mm), sips], …], or nothing. */
  netState() {
    if (!this.mine.length) return undefined;
    const sources = this.sources;
    const mm = (v) => Math.round(v * 1000);
    return this.mine.map((d) => [sources.indexOf(d.source), mm(d.x), mm(d.y), mm(d.z), d.sips]);
  }

  /** Where the other player's stand, as their game last said (their netState). */
  applyRemote(list) {
    const now = list ?? [];
    const text = JSON.stringify(now);
    if (text === this._theirs) return;
    // One fewer of a kind standing about: if there's one in their hand next, that's the one.
    // (Said here and now, so the fridge knows before it hears of the hand: _theirDrink.)
    const was = this._told ?? [];
    const count = (all, k) => all.filter((d) => d[0] === k).length;
    this.sources.forEach((source, k) => {
      if (source?.ok && count(now, k) < count(was, k)) source.theirs.loose = true;
    });
    this._told = now;
    this._theirs = text;
    this._news = now;
  }

  /** Their drinks, stood to match. */
  _them() {
    // Nobody else here (any more): nothing of theirs is.
    if (!this.game.net && this.theirs.length) {
      this._news = [];
      this._told = [];
      this._theirs = '';
    }
    const news = this._news;
    if (!news) return;
    this._news = null;
    const sources = this.sources;
    const was = this.theirs;
    const next = news.filter((d) => sources[d[0]]?.ok).map(([kind, x, y, z]) => ({ kind, source: sources[kind], x: x / 1000, y: y / 1000, z: z / 1000 }));
    const D = this.them.drink;
    for (const item of next) {
      const same = was.find((d) => d.kind === item.kind && d.x === item.x && d.y === item.y && d.z === item.z);
      if (same) {
        was.splice(was.indexOf(same), 1);
        Object.assign(item, { drink: same.drink, surface: same.surface });
        continue;
      }
      item.drink = item.source._copy();
      item.surface = this._under(item.x, item.y, item.z);
      this._stand(item);
      // Just put there: their hand's seen to leave it.
      if (D && this.them.walk) this.letGo = { at: new THREE.Vector3(item.x, item.y + item.source.shape.heldAt, item.z), t: 0.35 };
    }
    for (const gone of was) {
      const on = gone.surface?.drinks;
      if (on?.includes(gone)) on.splice(on.indexOf(gone), 1);
      gone.drink.removeFromParent();
    }
    this.theirs = next;
  }

  update(dt) {
    if (!this.list && !this._build()) return;
    const ex = this.explore;
    this.group.visible = ex.world === 'office';
    this._them();
    if (this.letGo) {
      const D = this.them?.drink;
      this.letGo.t -= dt;
      if (this.letGo.t > 0 && D && !D.can) D.reach(this.letGo.at, 0.15);
      else {
        D?.reach(null);
        this.letGo = null;
      }
    }
    // A drink just put down slides the last of the way from the hand.
    for (const item of this.mine) {
      if (item.k >= 1) continue;
      item.k = Math.min(1, item.k + dt / SETTLES);
      item.drink.position.set(item.x, item.y, item.z).lerp(item.from, 1 - item.k * item.k * (3 - 2 * item.k));
    }
    if (this.act) this._reach(dt);
    else if ((this._since += dt) > 0.12) {
      this._since = 0;
      const plan = (this.plan = this._plan());
      this.hint = plan ? `<kbd>Q</kbd> ${plan.down ? `Put the ${plan.source.noun} down` : `Pick up the ${plan.source.noun}`}` : '';
    }
    // Sitting down, the prompt is the seat's, and doesn't change by itself.
    if (this._seated() && ex.active) {
      if (this.hint !== this._shown) {
        this._shown = this.hint;
        this.game.hud.setPrompt(`<kbd>F</kbd> Stand up${this.hint ? ` · ${this.hint}` : ''}`);
      }
    } else this._shown = '';
  }
}
