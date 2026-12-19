import * as THREE from 'three';
import { CAN } from '../characters/Drink.js';
import { DrinkSource } from './DrinkSource.js';

/**
 * A fridge you can open: walk up, open the door, take a drink, and drink it as you go. There are
 * two, the glass-door drinks fridge in the game room and the steel one in the kitchen (FRIDGES).
 *
 * Each prop (tools/assets/office/build_drinks_fridge.mjs, build_fridge_steel.mjs) has two pieces
 * that move: `door`, which turns about its hinge, and `drink`, the can or bottle that's taken. A
 * bottle has its `cap` as a third, which stays on while it's on the shelf.
 * The door shuts itself behind you. Once it's in hand the drink is drunk like any other (see
 * DrinkSource).
 *
 * Online, the other player sees it too: what you're doing here goes out with your walking as one
 * small number (netState), and their game opens the door, moves your hand and gives you a drink
 * to match. A drink in a hand is a copy; the one on the shelf is hidden while any are out.
 */
/**
 * A half-litre bottle of water with its cap off, described as a can is (see CAN): as wide as one
 * at its label, which is where it's held.
 */
const BOTTLE = { height: 0.2, rim: 0.011, heldAt: 0.092 };
/**
 * What's different about each, by the prop's file.
 *
 * `take` and `back` are what F is labelled, `noun` what the drink's called, `lines` what's said as you walk off with one, and
 * `opened` the sound of opening it (in Sfx).
 * `stand` is where you stand, in the fridge's frame (m: +x its right as you face it, +z out from
 * its middle): by the handle to open it, back out of the door's way as it swings, in to take the
 * drink, and clear of the door to let it shut.
 * `door` is how far it opens (rad), how long that takes and shutting does (s), and how far the
 * hand goes with it. `handle` is where the bar handle is taken hold of, from the hinge (m).
 * `lean` is the bending in to reach (rad): a little for the handle, more for the shelf.
 */
export const FRIDGES = {
  'drinks_fridge.glb': {
    id: 'fridge',
    title: 'Drinks fridge',
    take: 'Grab a drink',
    noun: 'can',
    back: 'Put the drink back',
    done: 'Finished. That hit the spot.',
    lines: ['Ice cold.', 'On the house.', 'Hydration: handled.', 'Perk of the job.'],
    shape: CAN,
    opened: 'canOpen',
    stand: { open: [0.34, 0.66], clear: [0.4, 0.84], take: [0.22, 0.56], away: [0.3, 0.98] },
    door: { open: 1.75, opens: 1.5, shuts: 1.4, letGo: 0.3 },
    handle: { x: 0.575, z: 0.045, y: 1.16 },
    lean: { handle: 0.1, shelf: 0.3 },
  },
  // The left-hand of its two doors is the one that opens: the water is on that side.
  'fridge_steel.glb': {
    id: 'kitchen-fridge',
    title: 'Kitchen fridge',
    take: 'Grab a water',
    noun: 'water',
    back: 'Put the water back',
    done: 'Finished. Refreshed.',
    lines: ['Still, not sparkling.', 'Eight glasses a day.', 'Nobody labelled it. Fair game.', 'Cold and free.'],
    shape: BOTTLE,
    opened: 'capOff',
    stand: { open: [0.06, 0.76], clear: [0.14, 0.95], take: [-0.11, 0.6], away: [0.08, 1.1] },
    door: { open: 1.75, opens: 1.5, shuts: 1.4, letGo: 0.3 },
    handle: { x: 0.408, z: 0.0375, y: 1.16 },
    lean: { handle: 0.1, shelf: 0.34 },
  },
};

export class Fridge extends DrinkSource {
  /** `obj` is the placed prop, and `kind` what FRIDGES says of it. */
  constructor(game, explore, obj, kind) {
    super(game, explore, kind);
    this.kind = kind;
    this.obj = obj;
    this.door = obj.getObjectByName('door');
    this.item = obj.getObjectByName('drink');
    this.ok = !!(this.door && this.item);
    if (!this.ok) return;
    const cap = obj.getObjectByName('cap');
    if (cap) this.item.attach(cap);
    obj.updateWorldMatrix(true, true);
    const out = this._point(0, 0, 1).sub(this._point(0, 0, 0));
    this.face = Math.atan2(-out.x, -out.z); // the heading that looks at the door
    this.angle = 0; // how far open the door is (rad)
    this.mine = 0; // how far you want it open
    this.reaching = 0; // what your hand is on: 0 nothing, 1 the handle, 2 the drink on the shelf
    this.theirs.door = 0;
    this.n = 0;
    this._spot = this._makeSpot();
  }

  /** A point in the fridge's frame, in the world. */
  _point(x, y, z) {
    return this.obj.localToWorld(new THREE.Vector3(x, y, z));
  }

  _makeSpot() {
    const { stand, id, take, back } = this.kind;
    const at = this._point(stand.away[0], 0, stand.away[1] - 0.1);
    const self = this;
    return {
      id,
      x: at.x,
      z: at.z,
      r: 0.95,
      get label() {
        return self.held ? back : take;
      },
      act: () => (this.held ? this.putBack() : this.open()),
    };
  }

  spot() {
    return this._spot;
  }

  /** The middle of the door's handle where it's held, wherever the door is (world). */
  _handle() {
    const { x, y, z } = this.kind.handle;
    return this.door.localToWorld(new THREE.Vector3(x, y, z));
  }

  /** Once it's been taken, a bottle's cap is off. */
  _copy() {
    const drink = super._copy();
    const cap = drink.getObjectByName('cap');
    if (cap) cap.visible = false;
    return drink;
  }

  /** The one on the shelf is gone while any are out: the shelf is full once they're all back. */
  _changed() {
    this.item.visible = this.out === 0;
  }

  /** Walk up, open the door, take the drink, step away. */
  open() {
    const { stand: STAND, door: DOOR, lean: LEAN, lines: LINES } = this.kind;
    const g = this.game;
    const ex = this.explore;
    const me = this.me;
    const w = me.walk;
    const D = me.drink;
    if (!this.ok || !w || !D || ex.cinematic || this.held || D.can) return;
    const at = (key) => this._point(STAND[key][0], 0, STAND[key][1]);
    const stand = { open: at('open'), clear: at('clear'), take: at('take'), away: at('away') };
    const shelf = this._grip();
    ex._vel?.set(0, 0, 0);
    g.hud.setPrompt('');
    let phase = 'approach';
    let t = 0;
    const next = (to) => ((phase = to), (t = 0));
    const moveToward = (dt, p, maxSpeed) => {
      const dx = p.x - w.pos.x;
      const dz = p.z - w.pos.z;
      const d = Math.hypot(dx, dz);
      const step = Math.min(d, maxSpeed * dt);
      if (d > 1e-4) {
        w.pos.x += (dx / d) * step;
        w.pos.z += (dz / d) * step;
      }
      w.speed += (step / Math.max(dt, 1e-3) - w.speed) * Math.min(1, dt * 12);
      return d - step;
    };
    const cine = {
      allowLook: true,
      update: (dt) => {
        t += dt;
        w.yaw = this.face;
        if (phase === 'approach') {
          const left = moveToward(dt, stand.open, 1.15);
          const off = this.face - (w._body ?? this.face);
          const turned = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.12;
          if ((left < 0.02 && turned && w.speed < 0.2) || t > 3.5) next('handle');
        } else if (phase === 'handle') {
          moveToward(dt, stand.open, 0.6);
          D.reach(this._handle(), LEAN.handle);
          this.reaching = 1;
          me.lookAt(D.at, 0.4);
          if (D.gap < 0.04 || t > 0.6) {
            next('open');
            this.mine = DOOR.open;
          }
        } else if (phase === 'open') {
          // A step back as it comes, out of its way. The hand goes with the handle for the first
          // part of the swing, then lets it go.
          moveToward(dt, stand.clear, 0.55);
          this.reaching = this.angle < DOOR.letGo ? 1 : 0;
          D.reach(this.reaching ? this._handle() : null, LEAN.handle);
          me.lookAt(shelf, 0.4);
          if (this.angle > DOOR.open - 0.15) next('step');
        } else if (phase === 'step') {
          D.reach(null);
          me.lookAt(shelf, 0.4);
          if (moveToward(dt, stand.take, 0.8) < 0.02) next('take');
        } else if (phase === 'take') {
          moveToward(dt, w.pos, 0);
          D.reach(shelf, LEAN.shelf);
          this.reaching = 2;
          me.lookAt(shelf, 0.4);
          if (D.gap < 0.025 || t > 0.7) {
            this._took();
            D.reach(null);
            this.reaching = 0;
            next('away');
          }
        } else {
          const left = moveToward(dt, stand.away, 0.85);
          // Clear of the door: it swings shut behind you.
          if (left < 0.22) this.mine = 0;
          if (left < 0.02 || t > 2.5) {
            this.mine = 0;
            ex.cinematic = null;
            g.sfx[this.kind.opened]();
            g.hud.message(this.title, LINES[this.n++ % LINES.length], 2);
            g.emit('drink');
            this._sip();
          }
        }
        ex._updateCamera(dt, w.pos);
      },
    };
    this.cine = ex.cinematic = cine;
  }

  /** What the other player needs to see of you here, packed into a number (0: nothing going on). */
  netState() {
    if (!this.ok) return 0;
    return (this.mine ? 1 : 0) | (this.reaching << 1) | (this.held ? 8 | (this.sips << 4) : 0);
  }

  /** The other player at the fridge: their hand, their drink and their sips, to match what they sent. */
  _them() {
    const { door: DOOR, lean: LEAN } = this.kind;
    const T = this.theirs;
    const D = this.them?.drink;
    if (!D) return;
    const code = this._theirCode();
    const reach = (code >> 1) & 3;
    T.door = code & 1 ? DOOR.open : 0;
    if (reach === 1) D.reach(this._handle(), LEAN.handle);
    else if (reach === 2) D.reach(this._grip(), LEAN.shelf);
    else if (T.reach) D.reach(null);
    T.reach = reach;
    this._theirDrink(!!(code & 8), code >> 4);
  }

  update(dt) {
    if (!this.ok) return;
    const DOOR = this.kind.door;
    const ex = this.explore;
    const mine = ex.cinematic === this.cine && !!this.cine;
    if (!mine) {
      // Called away halfway through: the door shuts, the arm comes back.
      this.mine = this.reaching = 0;
      if (this.cine) {
        this.cine = null;
        this.me.drink?.reach(null);
      }
    }
    this._them();
    const want = Math.max(this.mine, this.theirs.door);
    if (this.angle !== want) {
      const opening = want > this.angle;
      const was = this.angle;
      // Eased at both ends on the way open; shutting, it gathers speed and lands.
      const rate = DOOR.open / (opening ? DOOR.opens : DOOR.shuts);
      const k = THREE.MathUtils.clamp(this.angle / DOOR.open, 0, 1);
      const speed = rate * (opening ? 0.35 + 2.2 * Math.sin(Math.PI * k) : 0.3 + 1.6 * (1 - k));
      this.angle = opening ? Math.min(want, was + speed * dt) : Math.max(want, was - speed * dt);
      this.door.rotation.y = -this.angle;
      if (opening ? was === 0 : this.angle === 0) this.game.sfx.fridge(opening, this._distance(this.obj));
    }
    this._drinking(dt);
  }
}
