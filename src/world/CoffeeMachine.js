import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DrinkSource } from './DrinkSource.js';
import { KITCHEN, deskWing } from './OfficeWorkspace.js';

/**
 * The coffee machine on the kitchen worktop: walk up, press the button, wait while it grinds and
 * pours, and take the cup away to drink.
 *
 * The prop (tools/assets/office/build_coffee_machine.mjs) has four pieces the game finds by name:
 * `cup`, which is filled and taken; `coffee`, the top of the coffee in it; `button`; and `spout`,
 * where the coffee comes out. There's always a cup under the spout: taking one leaves an empty
 * one behind. Once it's in hand the cup is drunk like any drink (see DrinkSource).
 *
 * Online, the other player sees it too, the way they see the fridge: one small number
 * (netState) says what you're doing here, and their game presses, pours and hands you a cup to
 * match.
 */
/**
 * Where it stands on the worktop Floor.js builds along the kitchen's far wall: how far along the
 * cabinets (m, from their start, past the snack jars), how far out from the wall its middle is,
 * and how high the worktop is if nothing's found under it.
 */
const PLACE = { along: 4.15, out: 0.39, top: 0.875 };
/** How the cup is held and drunk from (see CAN in Drink.js). */
const CUP = { height: 0.092, rim: 0.0365, heldAt: 0.05 };
/** Inside the cup (m): how wide it is at its floor and at its lip, and how far up it's filled. */
const INSIDE = { foot: 0.0255, lip: 0.0355, height: 0.085, fill: 0.066 };
/**
 * Where you stand, in the machine's frame (m: +z out from it, +x your right as you face it):
 * up against the worktop to use it, and a step back to drink. `across` puts your right shoulder
 * in front of the cup.
 */
const STAND = { across: -0.15, use: 0.55, away: 0.9 };
/** A cup of coffee (s): the grinder, then the pour. */
const BREW = { grind: 1.1, pour: 2.9 };
/** Bending in to reach (rad): a little for the button, more for the cup. */
const LEAN = { button: 0.1, cup: 0.45 };
const LINES = ['Fresh off the bean.', 'Careful, it’s hot.', 'Fuel for the next game.', 'The good stuff.'];

export class CoffeeMachine extends DrinkSource {
  constructor(game, explore) {
    super(game, explore, { title: 'Coffee machine', done: 'Finished. Back to work.', noun: 'coffee', shape: CUP });
    this.reaching = 0; // what your hand is on: 0 nothing, 1 the button, 2 the cup
    this.brew = -1; // how far into making a cup (s), or -1
    this.level = 0; // how full the cup under the spout is (0..1)
    this.pressed = 0; // how far in the button is (0..1)
    this.mine = false; // you've a cup on the go
    this.theirs.brew = false;
    this.n = 0;
    this._spot = this._makeSpot();
    this.ready = new GLTFLoader().loadAsync('/assets/office/coffee_machine.glb').then(
      (gltf) => (this.obj = gltf.scene),
      (e) => console.warn('[coffee machine] failed to load', e)
    );
  }

  /** Stand it on the worktop, once the model and the kitchen are both there. */
  _place() {
    const { arena } = this.game;
    const obj = this.obj;
    const parent = arena.props?.[0]?.obj.parent;
    const floor = arena.floor?.group;
    if (!obj || !floor || !parent) return;
    const at = deskWing.point({ x: KITCHEN.maxX - PLACE.out, z: KITCHEN.minZ + PLACE.along });
    const wall = deskWing.point({ x: KITCHEN.maxX, z: KITCHEN.minZ + PLACE.along });
    // On whatever's under it.
    floor.updateWorldMatrix(true, true);
    const ray = new THREE.Raycaster(new THREE.Vector3(at.x, PLACE.top + 0.4, at.z), new THREE.Vector3(0, -1, 0), 0, 0.9);
    const top = ray.intersectObject(floor, true)[0]?.point.y ?? PLACE.top;
    obj.position.set(at.x, top, at.z);
    obj.rotation.y = Math.atan2(at.x - wall.x, at.z - wall.z); // its back to the wall
    obj.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = !o.material.transparent;
      o.receiveShadow = true;
    });
    parent.add(obj);
    obj.updateWorldMatrix(true, true);

    this.item = obj.getObjectByName('cup');
    this.coffee = obj.getObjectByName('coffee');
    this.button = obj.getObjectByName('button');
    this.spout = obj.getObjectByName('spout');
    if (!this.item || !this.coffee || !this.button || !this.spout) return (this.obj = null);
    // The coffee belongs in the cup: it goes where the cup goes.
    this.item.attach(this.coffee);
    this.floor = this.coffee.position.y;
    this.out0 = this.button.position.z;
    // What pours: two thin streams from the spout to the coffee.
    this.stream = new THREE.Group();
    const pour = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 1, 6).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#2a1408', roughness: 0.25 }));
    for (const x of [-0.011, 0.011]) this.stream.add(pour.clone()).children.at(-1).position.x = x;
    this.stream.position.copy(this.spout.position);
    this.stream.visible = false;
    obj.add(this.stream);
    this._fill(0);

    const out = this._point(0, 0, 1).sub(this._point(0, 0, 0));
    this.face = Math.atan2(-out.x, -out.z); // the heading that looks at it
    const x = this.item.position.x + STAND.across;
    this.stand = { use: this._point(x, 0, STAND.use).setY(0), away: this._point(x, 0, STAND.away).setY(0) };
    Object.assign(this._spot, { x: this.stand.away.x, z: this.stand.away.z });
    this.ok = true;
    this.explore.spots.push(this._spot);
  }

  /** A point in the machine's frame, in the world. */
  _point(x, y, z) {
    return this.obj.localToWorld(new THREE.Vector3(x, y, z));
  }

  _makeSpot() {
    const self = this;
    return {
      id: 'coffee',
      x: 0,
      z: 0,
      r: 0.9,
      get label() {
        return self.held ? 'Put the cup down' : 'Make a coffee';
      },
      act: () => (this.held ? this.putBack() : this.make()),
    };
  }

  spot() {
    return this._spot;
  }

  /** The cup under the spout, filled this much of the way (0..1). */
  _fill(level) {
    this.level = level;
    const y = level * INSIDE.fill;
    const wide = 1 + ((INSIDE.lip - INSIDE.foot) / INSIDE.foot) * (y / INSIDE.height);
    this.coffee.position.y = this.floor + y;
    this.coffee.scale.set(wide, 1, wide);
    this.coffee.visible = level > 0;
  }

  /** The cup that's taken is a full one, whatever the one under the spout had got to. */
  _give(player) {
    super._give(player);
  }

  /** A cup that's been taken is a full one, however full the one under the spout is. */
  _copy() {
    const level = this.level;
    this._fill(1);
    const cup = super._copy();
    this._fill(level);
    return cup;
  }

  /** A cup was taken: the one left under the spout is empty. */
  _changed(taken) {
    if (!taken) return;
    this.brew = -1;
    this.stream.visible = false;
    this._fill(0);
  }

  /** Where the button is pressed (world). */
  _press() {
    return this.button.getWorldPosition(new THREE.Vector3());
  }

  /** Walk up, press the button, wait for the cup, take it, step back. */
  make() {
    const g = this.game;
    const ex = this.explore;
    const me = this.me;
    const w = me.walk;
    const D = me.drink;
    if (!this.ok || !w || !D || ex.cinematic || this.held || D.can || this.brew >= 0) return;
    const { use, away } = this.stand;
    const cup = this._grip();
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
          const left = moveToward(dt, use, 1.15);
          const off = this.face - (w._body ?? this.face);
          const turned = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.12;
          if ((left < 0.02 && turned && w.speed < 0.2) || t > 3.5) next('press');
        } else if (phase === 'press') {
          moveToward(dt, use, 0.6);
          D.reach(this._press(), LEAN.button);
          this.reaching = 1;
          me.lookAt(D.at, 0.4);
          if (D.gap < 0.035 || t > 0.7) {
            this.mine = true;
            next('wait');
          }
        } else if (phase === 'wait') {
          // The hand comes back while it grinds and pours.
          moveToward(dt, use, 0.6);
          if (t > 0.25) {
            D.reach(null);
            this.reaching = 0;
          }
          me.lookAt(cup, 0.4);
          if (t > 0.5 && this.brew < 0) next('take');
        } else if (phase === 'take') {
          moveToward(dt, use, 0.6);
          D.reach(cup, LEAN.cup);
          this.reaching = 2;
          me.lookAt(cup, 0.4);
          if (D.gap < 0.05 || t > 0.8) {
            this._took();
            D.reach(null);
            this.reaching = 0;
            this.mine = false;
            next('away');
          }
        } else if (moveToward(dt, away, 0.7) < 0.02 || t > 2.5) {
          ex.cinematic = null;
          g.hud.message(this.title, LINES[this.n++ % LINES.length], 2);
          g.emit('drink');
          this._sip();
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

  /** The other player at the machine: their hand, their cup and their sips, to match what they sent. */
  _them() {
    const T = this.theirs;
    const D = this.them?.drink;
    if (!D) return;
    const code = this._theirCode();
    const reach = (code >> 1) & 3;
    T.brew = !!(code & 1);
    if (reach === 1) D.reach(this._press(), LEAN.button);
    else if (reach === 2) D.reach(this._grip(), LEAN.cup);
    else if (T.reach) D.reach(null);
    T.reach = reach;
    this._theirDrink(!!(code & 8), code >> 4);
  }

  update(dt) {
    if (!this.ok) {
      if (this.obj && !this.obj.parent) this._place();
      return;
    }
    const ex = this.explore;
    if (!(ex.cinematic === this.cine && !!this.cine)) {
      // Called away halfway through: the arm comes back, and the cup's left where it is.
      this.reaching = 0;
      this.mine = false;
      if (this.cine) {
        this.cine = null;
        this.me.drink?.reach(null);
      }
    }
    this._them();
    // Whoever pressed it, it makes a cup; one already made is left to be taken.
    const wanted = this.mine || this.theirs.brew;
    if (wanted && !this.asked && this.brew < 0 && this.level < 1) {
      this.brew = 0;
      this.game.sfx.coffee(BREW, this._distance(this.obj));
    }
    this.asked = wanted;
    const pressing = this.reaching === 1 || this.theirs.reach === 1 || (this.brew >= 0 && this.brew < 0.25);
    this.pressed += ((pressing && wanted ? 1 : 0) - this.pressed) * Math.min(1, dt * 18);
    this.button.position.z = this.out0 - 0.004 * this.pressed;
    if (this.brew >= 0) {
      this.brew += dt;
      const poured = THREE.MathUtils.clamp((this.brew - BREW.grind) / BREW.pour, 0, 1);
      this._fill(poured);
      this.stream.visible = poured > 0 && poured < 1;
      // (From the spout down to the top of the coffee.)
      this.stream.scale.y = Math.max(0.001, this.spout.position.y - (this.item.position.y + this.coffee.position.y));
      if (poured >= 1) this.brew = -1;
    }
    this._drinking(dt);
  }
}
