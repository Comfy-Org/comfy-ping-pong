import * as THREE from 'three';
import { CAN } from '../characters/Drink.js';

/**
 * The drinks fridge in the game room: walk up, open it, take a can, and drink it as you go.
 *
 * The prop (tools/assets/office/build_drinks_fridge.mjs) has two pieces that move: `door`, which
 * turns about its hinge, and `drink`, the can that's taken. The door shuts itself, as they do on
 * shop fridges. Once it's in hand the can goes where you go: you sip whenever you stand about,
 * and it's finished after a few. You can sit down with it; doing anything else that needs your
 * hands puts it back.
 *
 * Online, the other player sees it too: what you're doing here goes out with your walking as one
 * small number (netState), and their game opens the door, moves your hand and gives you a can to
 * match. A can in a hand is a copy; the one on the shelf is hidden while any are out.
 */
/**
 * Where you stand, in the fridge's frame (m: +x its right as you face it, +z out from its middle):
 * by the handle to open it, back out of the door's way as it swings, in to take the can, and clear
 * of the door to let it shut.
 */
const STAND = { open: [0.34, 0.66], clear: [0.4, 0.84], take: [0.22, 0.56], away: [0.3, 0.98] };
/** The door: how far it opens (rad), how long that takes and shutting does (s), and how far the hand goes with it. */
const DOOR = { open: 1.75, opens: 1.5, shuts: 1.4, letGo: 0.3 };
/** The bar handle on the door, from the hinge (m), and how high it's taken hold of. */
const HANDLE = { x: 0.575, z: 0.045, y: 1.16 };
/** Bending in to reach (rad): a little for the handle, more for the shelf. */
const LEAN = { handle: 0.1, shelf: 0.3 };
/** Sips to a can, and how long you stand about between them (s). */
const SIPS = 3;
const BETWEEN = 5;
const LINES = ['Ice cold.', 'On the house.', 'Hydration: handled.', 'Perk of the job.'];

const _v = new THREE.Vector3();

export class Fridge {
  /** `obj` is the placed drinks_fridge.glb. */
  constructor(game, explore, obj) {
    this.game = game;
    this.explore = explore;
    this.obj = obj;
    this.door = obj.getObjectByName('door');
    this.can = obj.getObjectByName('drink');
    this.ok = !!(this.door && this.can);
    if (!this.ok) return;
    obj.updateWorldMatrix(true, true);
    const out = this._point(0, 0, 1).sub(this._point(0, 0, 0));
    this.face = Math.atan2(-out.x, -out.z); // the heading that looks at the door
    this.angle = 0; // how far open the door is (rad)
    this.mine = 0; // how far you want it open
    this.reaching = 0; // what your hand is on: 0 nothing, 1 the handle, 2 the can on the shelf
    this.held = false; // a can is in your hand
    this.out = 0; // how many cans are in hands
    // The other player, as their game last described them, and what's been done about it here.
    this.theirs = { code: 0, door: 0, reach: 0, held: false, sips: 0 };
    this.sips = 0;
    this.still = 0;
    this.n = 0;
    this._spot = this._makeSpot();
  }

  /** A point in the fridge's frame, in the world. */
  _point(x, y, z) {
    return this.obj.localToWorld(new THREE.Vector3(x, y, z));
  }

  _makeSpot() {
    const at = this._point(STAND.away[0], 0, STAND.away[1] - 0.1);
    const self = this;
    return {
      id: 'fridge',
      x: at.x,
      z: at.z,
      r: 0.95,
      get label() {
        return self.held ? 'Put the drink back' : 'Grab a drink';
      },
      act: () => (this.held ? this.putBack() : this.open()),
    };
  }

  spot() {
    return this._spot;
  }

  get me() {
    const g = this.game;
    return g.players[g.localSide];
  }

  /** The middle of the door's handle where it's held, wherever the door is (world). */
  _handle() {
    return this.door.localToWorld(new THREE.Vector3(HANDLE.x, HANDLE.y, HANDLE.z));
  }

  /** Where the can on the shelf is taken hold of (world). */
  _shelf() {
    const at = this.can.getWorldPosition(new THREE.Vector3());
    at.y += CAN.heldAt;
    return at;
  }

  /** A can into a player's hand, off the shelf. */
  _give(player) {
    const can = this.can.clone();
    can.visible = true;
    player.drink.take(can);
    this.out++;
    this.can.visible = false;
  }

  /** And out of it again: the shelf is full once they're all back. */
  _takeBack(player) {
    player.drink?.release();
    this.out = Math.max(0, this.out - 1);
    this.can.visible = this.out === 0;
  }

  /** Walk up, open the door, take the can, step away. */
  open() {
    const g = this.game;
    const ex = this.explore;
    const me = this.me;
    const w = me.walk;
    const D = me.drink;
    if (!this.ok || !w || !D || ex.cinematic || this.held || D.can) return;
    const at = (key) => this._point(STAND[key][0], 0, STAND[key][1]);
    const stand = { open: at('open'), clear: at('clear'), take: at('take'), away: at('away') };
    const shelf = this._shelf();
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
            this._give(me);
            D.reach(null);
            this.reaching = 0;
            this.held = true;
            this.sips = 0;
            this.still = 0;
            next('away');
          }
        } else {
          const left = moveToward(dt, stand.away, 0.85);
          // Clear of the door: it swings shut behind you.
          if (left < 0.22) this.mine = 0;
          if (left < 0.02 || t > 2.5) {
            this.mine = 0;
            ex.cinematic = null;
            g.sfx.canOpen();
            g.hud.message('Drinks fridge', LINES[this.n++ % LINES.length], 2);
            g.emit('drink');
            this._sip();
          }
        }
        ex._updateCamera(dt, w.pos);
      },
    };
    this.cine = ex.cinematic = cine;
  }

  _sip() {
    if (this.me.drink?.sip()) this.sips++;
    this.still = 0;
  }

  /** Your can goes back on its shelf (from wherever: the fridge is never short of one). */
  putBack() {
    if (!this.held) return;
    this.held = false;
    this._takeBack(this.me);
  }

  /** What the other player needs to see of you here, packed into a number (0: nothing going on). */
  netState() {
    if (!this.ok) return 0;
    return (this.mine ? 1 : 0) | (this.reaching << 1) | (this.held ? 8 | (this.sips << 4) : 0);
  }

  /** What the other player's game says of them (their netState). */
  applyRemote(code) {
    if (this.ok) this.theirs.code = code;
  }

  /** The other player at the fridge: their hand, their can and their sips, to match what they sent. */
  _them() {
    const g = this.game;
    const T = this.theirs;
    const them = g.players[1 - g.localSide];
    const D = them?.drink;
    if (!D) return;
    // (Gone back to the table, or gone altogether: nothing.)
    const code = g.net && them.walk ? T.code : 0;
    const reach = (code >> 1) & 3;
    const held = !!(code & 8);
    T.door = code & 1 ? DOOR.open : 0;
    if (reach === 1) D.reach(this._handle(), LEAN.handle);
    else if (reach === 2) D.reach(this._shelf(), LEAN.shelf);
    else if (T.reach) D.reach(null);
    T.reach = reach;
    if (held && !T.held) {
      this._give(them);
      T.sips = 0;
    } else if (!held && T.held) this._takeBack(them);
    T.held = held;
    if (held && code >> 4 > T.sips) {
      D.sip();
      T.sips = code >> 4;
    }
  }

  update(dt) {
    if (!this.ok) return;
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
      if (opening ? was === 0 : this.angle === 0) this.game.sfx.fridge(opening, this._distance());
    }
    if (!this.held) return;
    const me = this.me;
    const D = me.drink;
    // Something else took it out of the hand.
    if (!D?.can) return this.putBack();
    // Back at the table, or wherever a drink can't come: it's put back.
    if (!ex.active || !me.walk) return this.putBack();
    if (ex.cinematic || D.sipping) return;
    if (this.sips >= SIPS) {
      this.putBack();
      this.game.hud.message('Drinks fridge', 'Finished. That hit the spot.', 1.8);
      return;
    }
    this.still = me.walk.speed < 0.25 ? this.still + dt : 0;
    if (this.still > BETWEEN) this._sip();
  }

  /** How far the player is from the fridge (m). */
  _distance() {
    const p = this.me.walk?.pos;
    if (!p) return 0;
    this.obj.getWorldPosition(_v);
    return Math.hypot(p.x - _v.x, p.z - _v.z);
  }
}
