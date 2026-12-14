import * as THREE from 'three';

/** Sips to a drink, and how long you stand about between them (s). */
const SIPS = 3;
const BETWEEN = 5;

const _v = new THREE.Vector3();

/**
 * Somewhere a drink comes from, and the drink once it's out: the fridge and its cans, the coffee
 * machine and its cups. However it's got, after that it's the same. It goes where you go: you sip
 * whenever you stand or sit about, and it's finished after a few. You can sit down with it; doing
 * anything else that needs your hands puts it back.
 *
 * A drink in a hand is a copy of the one that waits to be taken (`item`). Online the other player
 * has one too when their game says so (see _theirDrink).
 */
export class DrinkSource {
  /**
   * `title` heads its messages, `done` is what's said when the drink is finished, and `shape`
   * is how the drink is held and drunk from (see CAN in Drink.js).
   */
  constructor(game, explore, { title, done, shape }) {
    this.game = game;
    this.explore = explore;
    this.title = title;
    this.done = done;
    this.shape = shape;
    this.ok = false;
    /** The drink where it waits to be taken: an Object3D with its origin under its middle. */
    this.item = null;
    this.held = false; // one is in your hand
    this.out = 0; // how many are in hands
    this.given = new Map(); // whose hand → the drink in it
    this.sips = 0;
    this.still = 0;
    // The other player, as their game last described them, and what's been done about it here.
    this.theirs = { code: 0, reach: 0, held: false, sips: 0 };
  }

  get me() {
    const g = this.game;
    return g.players[g.localSide];
  }

  get them() {
    const g = this.game;
    return g.players[1 - g.localSide];
  }

  /** Where the waiting drink is taken hold of (world). */
  _grip() {
    const at = this.item.getWorldPosition(new THREE.Vector3());
    at.y += this.shape.heldAt;
    return at;
  }

  /** One into a player's hand. */
  _give(player) {
    const drink = this.item.clone();
    drink.visible = true;
    player.drink.take(drink, this.shape);
    this.given.set(player, drink);
    this.out++;
    this._changed(true);
  }

  /** And out of it again. */
  _takeBack(player) {
    const drink = this.given.get(player);
    if (!drink) return;
    this.given.delete(player);
    // (Unless there's something else in that hand by now.)
    if (player.drink?.can === drink) player.drink.release();
    this.out--;
    this._changed(false);
  }

  /** One was `taken`, or came back: `out` are in hands now. */
  _changed(taken) {}

  /** It's in your hand: the drinking starts. */
  _took() {
    this._give(this.me);
    this.held = true;
    this.sips = 0;
    this.still = 0;
  }

  _sip() {
    if (this.me.drink?.sip()) this.sips++;
    this.still = 0;
  }

  /** Your drink goes back where it came from (from wherever you are: there's always another). */
  putBack() {
    if (!this.held) return;
    this.held = false;
    this._takeBack(this.me);
  }

  /** The drink in your hand, each frame: a sip whenever you've stood about, and gone after a few. */
  _drinking(dt) {
    if (!this.held) return;
    const ex = this.explore;
    const me = this.me;
    const D = me.drink;
    // Something else took it out of the hand; or back at the table, where a drink can't come.
    if (!D?.can || D.can !== this.given.get(me) || !ex.active || !me.walk) return this.putBack();
    if (ex.cinematic || D.sipping) return;
    if (this.sips >= SIPS) {
      this.putBack();
      this.game.hud.message(this.title, this.done, 1.8);
      return;
    }
    this.still = me.walk.speed < 0.25 ? this.still + dt : 0;
    if (this.still > BETWEEN) this._sip();
  }

  /** What the other player's game says of them here (their netState). */
  applyRemote(code) {
    if (this.ok) this.theirs.code = code;
  }

  /** That, if they're here to be seen. (Gone back to the table, or gone altogether: nothing.) */
  _theirCode() {
    return this.game.net && this.them?.walk ? this.theirs.code : 0;
  }

  /** The other player's drink, to match their game: in their hand or not, and how many sips in. */
  _theirDrink(held, sips) {
    const T = this.theirs;
    const them = this.them;
    if (held && !T.held) {
      this._give(them);
      T.sips = 0;
    } else if (!held && T.held) this._takeBack(them);
    T.held = held;
    if (held && sips > T.sips) {
      them.drink.sip();
      T.sips = sips;
    }
  }

  /** How far the player is from `obj` (m), for how loud it sounds. */
  _distance(obj) {
    const p = this.me.walk?.pos;
    if (!p) return 0;
    obj.getWorldPosition(_v);
    return Math.hypot(p.x - _v.x, p.z - _v.z);
  }
}
