import * as THREE from 'three';
import { TABLE } from '../config.js';
import { buildCardTable } from './Props.js';
import { ChessTable } from '../chess/ChessTable.js';
import { zoneAt } from './Floor.js';
import { Seats } from './Seats.js';
import { Basketball } from './Basketball.js';
import { Pet } from './Pet.js';
import { CoffeeMachine } from './CoffeeMachine.js';
import { Surfaces } from './Surfaces.js';
import { Fridge, FRIDGES } from './Fridge.js';
import { Elevator, ELEVATOR_SPOT } from './Elevator.js';
import { Rooftop } from './Rooftop.js';
import { Lobby } from './Lobby.js';
import { liftHall } from './OfficeWorkspace.js';
import { openInteriors } from '../cities/shared/interiors/open.js';

/**
 * Free-roam ("explore") mode: walk your avatar around the office.
 *
 *   F at the table  → walk away (the match pauses; a live point is replayed)
 *   WASD / arrows   → walk, relative to the camera · Shift → jog · double-tap Shift and hold → sprint
 *   drag mouse      → orbit camera · wheel → zoom
 *   F near a spot   → interact (ping pong = back to the match)
 *
 * On a touch screen the same things come from src/ui/TouchControls.js: a thumb stick (`stick`),
 * a drag to look (`look()`), a pinch for the wheel, and a button for each key.
 *
 * Collision is 2D: a circle for the walker against axis-aligned boxes for the
 * furniture (taken from the office GLBs once they load) and the room walls.
 */

/** The game room (walls at x -4.2 … 3.2, z -6.6 … 6). Used when the rest of the floor isn't built. */
export const ROOM = { minX: -3.6, maxX: 2.95, minZ: -6.35, maxZ: 5.75, ceiling: 2.85 };
const RADIUS = 0.26;
/**
 * Where a street-level start puts you unless it's told otherwise (startOnStreet; the places to
 * choose from are in game/Places.js): the Spear St sidewalk in front of the building's doors,
 * facing them. In the street's own frame (Lobby.js: DOORS, FRONT_Z).
 */
const STREET_START = { x: 5.6, z: 12.3, yaw: Math.PI };
/** Other characters' footprint (shoulders are wider than the walker's feet circle, but this feels fair). */
const BODY_RADIUS = 0.24;
/** How far off a doorway's clear width you can be and still slip round its edge (m). */
const CORNER = 0.2;
/** The furthest a walker moves between collision checks (m). */
const STRIDE = 0.1;
const WALK = 1.5;
const JOG = 3.3;
const SPRINT = 5.2;
/** How soon after one press of Shift the next makes it a double tap (ms). */
const DOUBLE_TAP = 350;

/** Furniture that blocks walking (wall art, lights and signs don't). */
const SOLID =
  /cafe_table|cafe_chair|coat_rack|sofa|lounge_chair|ladder_shelf|pingpong_table|booth_bench_grey|booth_table|green_booth|standing_desk|walking_pad|office_chair_mesh|foosball_table|drinks_fridge|fridge_steel|arcade_basketball|rolling_whiteboard|marble_coffee_table|tv_rolling_stand|potted_tree|kids_bookshelf|beanbag|dining_table_wood|dining_chair_black|kitchen_island|floor_lamp_paper|coffee_bar|high_top_table|printer_bench|shop_stool/;

export class Explore {
  constructor(game) {
    this.game = game;
    this.active = false;
    this.keys = new Set();
    /**
     * The touch stick (ui/TouchControls.js): x to your right and y ahead, −1…1 each, and how hard
     * it's pushed: 0 walk, 1 jog, 2 sprint.
     */
    this.stick = { x: 0, y: 0, run: 0 };
    this.colliders = [
      // Ping-pong table (procedural fallback; replaced by the GLB's box when it loads).
      { minX: -TABLE.width / 2, maxX: TABLE.width / 2, minZ: -TABLE.length / 2, maxZ: TABLE.length / 2, name: 'pingpong' },
    ];
    this.spots = [];
    // Where the walker's centre may be, and the camera (rest of the floor adds to these).
    this.rects = [{ minX: ROOM.minX + RADIUS, maxX: ROOM.maxX - RADIUS, minZ: ROOM.minZ + RADIUS, maxZ: ROOM.maxZ - RADIUS }];
    this.camRects = [{ minX: ROOM.minX + 0.1, maxX: ROOM.maxX - 0.1, minZ: ROOM.minZ - 0.15, maxZ: ROOM.maxZ + 0.15, top: ROOM.ceiling - 0.1 }];
    this.zone = null;
    this.visited = new Set();
    this.yaw = 0; // camera orbit around the player
    this.pitch = 0.32;
    this.dist = 3.2;
    this._camPos = new THREE.Vector3();
    this._camLook = new THREE.Vector3();
    this._move = new THREE.Vector3();
    this._dragging = false;
    this._nearSpot = null;
    /** Which world you're in ('office', 'roof' or 'lobby'); the elevator swaps them. */
    this.world = 'office';
    /** Something scripted (the elevator ride, the telescope) that has the walker and camera. */
    this.cinematic = null;

    game.officeReady.then(() => this._buildWorld());
    // Beginning somewhere else, the office isn't fetched until the elevator's first ride up to it (Game.loadOffice):
    // the other floors and the elevator between them are here from the start, without it.
    if (game.place && game.place.world !== 'office') this._buildFloors();
    this._bindInput(game.renderer.domElement);
  }

  // ----------------------------------------------------------------- world

  _buildWorld() {
    const props = this.game.arena.props ?? [];
    const box = new THREE.Box3();
    const tables = [];
    for (const { file, obj } of props) {
      if (!SOLID.test(file)) continue;
      obj.updateMatrixWorld(true);
      box.setFromObject(obj);
      const c = { minX: box.min.x, maxX: box.max.x, minZ: box.min.z, maxZ: box.max.z, top: box.max.y, name: file.replace('.glb', ''), obj };
      if (file === 'pingpong_table.glb') this.colliders[0] = { ...c, name: 'pingpong' };
      else this.colliders.push(c);
      // Only the game room's café tables host chess and cards.
      if (file === 'cafe_table.glb' && c.minZ > ROOM.minZ - 0.3) tables.push({ x: (c.minX + c.maxX) / 2, z: (c.minZ + c.maxZ) / 2, top: c.top });
    }

    const floor = this.game.arena.floor;
    if (floor) {
      this.colliders.push(...floor.colliders);
      this.rects = floor.rects;
      this.camRects = floor.camRects;
      this.camBlocks = floor.camBlocks;
    }

    // Activity spots. Ping pong is live; the café tables get chess and cards (coming next).
    const scene = this.game.scene;
    // The two café tables in the game room's south-west corner: the nearer the table is chess.
    const back = tables.sort((a, b) => a.z - b.z);
    if (back[0]) {
      const t = back[0];
      // The two chairs facing this table, with their seat height (raycast down onto the seat).
      const ray = new THREE.Raycaster();
      const chairs = props
        .filter((p) => p.file === 'cafe_chair.glb')
        .map((p) => ({ obj: p.obj, x: p.obj.position.x, z: p.obj.position.z }))
        .sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z))
        .slice(0, 2)
        .map((c) => {
          ray.set(new THREE.Vector3(c.x, 2, c.z), new THREE.Vector3(0, -1, 0));
          const hit = ray.intersectObject(c.obj, true)[0];
          return { x: c.x, z: c.z, seatY: hit ? hit.point.y : 0.42 };
        });
      if (chairs.length === 2) {
        this.chess = new ChessTable(this.game, this, { x: t.x, z: t.z, top: t.top }, chairs);
        this.spots.push({ id: 'chess', label: 'Play chess', x: t.x, z: t.z, r: 1.3 });
      }
    }
    if (back[1]) {
      const set = buildCardTable();
      set.position.set(back[1].x, back[1].top, back[1].z);
      scene.add(set);
      this.spots.push({ id: 'cards', label: 'Cards', x: back[1].x, z: back[1].z, r: 1.3, soon: true });
    }
    // The arcade basketball machine.
    const arcade = props.find((p) => p.file === 'arcade_basketball.glb');
    if (arcade) {
      this.hoops = new Basketball(this.game, this, arcade.obj);
      this.spots.push(this.hoops.spot());
    }
    // Glary, the duck plush, comes to life as the office pet.
    const plush = props.find((p) => p.file === 'duck_plush.glb');
    if (plush) {
      this.pet = new Pet(this.game, this, plush.obj);
      this.spots.push(this.pet.spot);
    }
    // The fridges, the drinks one in the game room and the kitchen's: open one and take a drink.
    for (const [file, as] of [['drinks_fridge.glb', 'fridge'], ['fridge_steel.glb', 'kitchenFridge']]) {
      const placed = props.find((p) => p.file === file);
      if (!placed) continue;
      this[as] = new Fridge(this.game, this, placed.obj, FRIDGES[file]);
      if (this[as].ok) this.spots.push(this[as].spot());
    }
    // The coffee machine in the kitchen (it adds its own spot once it's loaded and stood there).
    this.coffee = new CoffeeMachine(this.game, this);
    // The tables a drink can be stood on (not the two that are for chess and cards).
    this.surfaces = new Surfaces(this.game, this, { skip: back.slice(0, 2) });
    // Every chair, stool, sofa, booth and beanbag (the chess chairs belong to chess).
    this.seats = new Seats(this.game, this, props, this.chess?.seats ?? []);
    this.spots.push(...this.seats.spots());
    // The elevator in the lift lobby, and where it goes: up to the roof, or down to
    // the lobby and out onto the street.
    if (this.elevator) {
      // It was put up before the office was (you began on the street, and this is the first ride up, behind the
      // car's doors): the wall round its doorway is cut again, out of the office's own.
      this.elevator.officeWall.removeFromParent();
      this.elevator._cutGameRoomWall();
      liftHall.place(this.elevator.officeWall);
    } else this._buildFloors();
    this.spots.push(this.elevator.spot('office'));
    this.camRects = [...this.camRects, ...this.elevator.officeCamRects];
  }

  /** The roof, the street, and the elevator that goes between them and the office. (None of them is built until it's wanted.) */
  _buildFloors() {
    openInteriors(this.game, this); // the public rooms off the street, for a city that has any (cities/shared/interiors)
    // A city that brings its own scene puts up its own street, and what stands in for the elevator (cities/index.js).
    if (this.game.cityWorld?.floors) return void this.game.cityWorld.floors(this.game, this);
    this.rooftop = new Rooftop(this.game, this);
    this.lobby = new Lobby(this.game, this);
    // (The office is the scene itself: nothing to swap. Called for before it's in, its files are sent for, to be put up behind the car's doors.)
    const office = { ready: () => void this.game.prefetchOffice?.(true), enter() {}, leave() {} };
    this.elevator = new Elevator(this.game, this, { office, roof: this.rooftop, lobby: this.lobby });
  }

  /** The place you stand to play, for each side. */
  tableSpot(side) {
    const p = this.game.players[side];
    return { x: p.paddle.position.x, z: p.hitPlaneZ - p.facing * 0.3 };
  }

  // ------------------------------------------------------------------ input

  _bindInput(dom) {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      this.keys.add(e.code);
      if (e.code.startsWith('Shift') && !e.repeat) {
        this._sprint = e.timeStamp - this._shiftAt < DOUBLE_TAP;
        this._shiftAt = e.timeStamp;
      }
      if (e.code === 'KeyF') e.repeat || this._onF(); // (holding it down isn't pressing it again)
      else if (e.code === 'KeyQ') e.repeat || this.surfaces?.onKey();
      // A spot's second action (e.g. the fire pit: F warms your hands, T touches the fire).
      else if (this.active && !this.cinematic && e.code === this._nearSpot?.alt?.code) {
        this.putDrinkBack();
        this._nearSpot.alt.act();
      }
      if (this.active && e.code.startsWith('Arrow')) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => this.keys.clear());
    // Open-world camera: click once and the mouse steers the camera (pointer lock; Esc frees
    // the cursor). Dragging still works when the cursor is free.
    this._dom = dom;
    this._lastLook = -Infinity;
    dom.addEventListener('pointerdown', (e) => {
      // (Fingers are TouchControls' to sort out: one may be walking while another looks, and
      // there's no pointer to lock.)
      if (e.pointerType === 'touch' || !this._canLook()) return;
      if (document.pointerLockElement !== dom && e.button === 0) dom.requestPointerLock?.()?.catch?.(() => {});
      this._dragging = true;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    });
    window.addEventListener('pointerup', () => (this._dragging = false));
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || !this._canLook()) return;
      let dx;
      let dy;
      if (document.pointerLockElement === dom) [dx, dy] = [e.movementX * 0.42, e.movementY * 0.42];
      else if (this._dragging) [dx, dy] = [e.clientX - this._lastX, e.clientY - this._lastY];
      else return;
      this.look(dx, dy);
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    });
    dom.addEventListener(
      'wheel',
      (e) => {
        if (!this.active || this.chess?.seated || this.hoops?.playing || this.cinematic) return;
        this.dist = THREE.MathUtils.clamp(this.dist + e.deltaY * 0.003, 1.4, 6);
        e.preventDefault();
      },
      { passive: false }
    );
  }

  /** Turn the camera by a drag of (dx, dy) pixels: the mouse's, or a finger's (TouchControls). */
  look(dx, dy) {
    if (!this._canLook()) return;
    this.yaw -= dx * 0.006;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.004, -0.15, 1.1);
    this._lastLook = performance.now();
  }

  /** Mouse steers the camera: exploring, not at the chess board, the arcade or the computer. */
  _canLook() {
    if (this.cinematic) return this.active && !!this.cinematic.allowLook;
    return this.active && !this.chess?.seated && !this.hoops?.playing && !this.seats?.terminal.open;
  }

  _onF() {
    const g = this.game;
    if (!this.active) {
      if (g.canWalkAway()) this.enter();
      return;
    }
    if (this.cinematic) return this.cinematic.onF?.();
    if (this.chess?.seated) return this.chess.stand();
    if (this.seats?.current) return this.seats.stand();
    if (this.hoops?.playing) return this.hoops.stand();
    const spot = this._nearSpot;
    if (!spot) return;
    // Unless it's a seat, it takes both hands: a drink you're carrying goes back.
    if (spot.id !== 'seat') this.putDrinkBack(spot.id);
    if (spot.id === 'pingpong') this.exit();
    else if (spot.id === 'chess' && this.chess) this.chess.sit();
    else if (spot.id === 'hoops' && this.hoops) this.hoops.sit();
    else if (spot.id === 'seat') this.seats.sit(spot.seat);
    else if (spot.id === 'pet') this.pet.pat();
    else if (spot.act) spot.act();
    else {
      if (spot.locked) g.hud.message('Locked', 'Nice try', 1.5);
      else if (!g.narrator?.on) g.hud.message(spot.label, spot.soon ? 'Coming soon — we’re building this next' : '', 1.8);
      g.emit('spot', { id: spot.id });
    }
  }

  // ---------------------------------------------------------------- enter/exit

  /** `start`: the game opens in the office (not a walk-away from a match). */
  /** `start`: the game's just begun (true, or 'street' to begin down there: see startOnStreet). */
  enter({ start = false } = {}) {
    const g = this.game;
    const me = g.players[g.localSide];
    this.active = true;
    // Camera starts where the match camera was looking from: behind the player.
    this.yaw = me.facing < 0 ? 0 : Math.PI;
    this.pitch = 0.32;
    this._camPos.copy(g.camera.position);
    this._camLook.copy(g._lookAt);
    me.startWalking();
    me.setOpacity(1);
    me.label.visible = false;
    g.renderer.domElement.style.cursor = 'grab';
    g.hud.setMode('explore');
    g.onWalkAway();
    g.emit(start === 'street' ? 'streetStart' : start ? 'officeStart' : 'walkAway');
  }

  /**
   * Begin at street level instead of on the 17th floor: at `at` ({ x, z, yaw }, one of the places
   * in game/Places.js), or on the Spear St sidewalk facing the building's doors. Call it straight
   * after enter(). Resolves true once you're there, and false if the street couldn't be put up
   * (you're in the office, as usual).
   */
  async startOnStreet(at = STREET_START) {
    const me = this.game.players[this.game.localSide];
    // Nothing moves while the street's built.
    const hold = (this.cinematic = { update() {} });
    let there = false;
    try {
      there = await this.elevator.startOn('lobby');
    } catch (e) {
      console.warn('street start', e);
    }
    if (this.cinematic === hold) this.cinematic = null;
    const w = me.walk;
    if (!there || !w || !this.active || this.world !== 'lobby') return false;
    // There, if that's still open ground you can stand on; else where the elevator lets you out.
    const { x, z } = at;
    const clear = this.rects.some((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) && !this.colliders.some((c) => x > c.minX - 0.4 && x < c.maxX + 0.4 && z > c.minZ - 0.4 && z < c.maxZ + 0.4);
    if (!clear) at = { x: ELEVATOR_SPOT.x - 0.9, z: ELEVATOR_SPOT.z, yaw: -Math.PI / 2 };
    w.pos.x = at.x;
    w.pos.z = at.z;
    w.yaw = at.yaw;
    w._body = undefined;
    // The camera's behind you already, not on its way down from the 17th floor. (A place can say how far it looks down: `pitch`.)
    this.yaw = at.yaw + Math.PI;
    this.pitch = at.pitch ?? 0.25;
    const back = this.dist * Math.cos(this.pitch);
    const eye = 1.45 + (this.lobby.groundAt?.(at.x, at.z) ?? 0); // (the ground isn't level out here)
    this._camLook.set(at.x, eye, at.z);
    this._camPos.set(at.x + Math.sin(this.yaw) * back, eye + Math.sin(this.pitch) * this.dist, at.z + Math.cos(this.yaw) * back);
    return true;
  }

  /**
   * A drink you're carrying goes back where it came from. (Not at the spot with the id `at`, if
   * it's the one it came from: what F does there is its own business.)
   */
  putDrinkBack(at) {
    for (const from of [this.fridge, this.kitchenFridge, this.coffee]) if (from?.held && from.spot().id !== at) from.putBack();
  }

  exit() {
    const g = this.game;
    const me = g.players[g.localSide];
    // Called back to the match from somewhere else: come home first.
    if (this.world !== 'office') this.elevator.goHome();
    this.cinematic = null;
    this.putDrinkBack();
    this.active = false;
    this.seats?.reset();
    this.chess?.onMatchResume();
    me.stopWalking();
    g.renderer.domElement.style.cursor = '';
    g._applyViewpoint();
    g.hud.setPrompt('');
    g.hud.setMode('match');
    g.onWalkBack();
    g.emit('walkBack');
  }

  // ----------------------------------------------------------------- update

  /**
   * Which way the keys (or the touch stick) point, on the floor, as the camera looks at it.
   * Returns how far forward that is: 1 ahead, -1 back, 0 neither (the stick: anything between).
   */
  steer(out) {
    const k = this.keys;
    const s = this.stick;
    const f = THREE.MathUtils.clamp((k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) + s.y, -1, 1);
    const r = THREE.MathUtils.clamp((k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0) + s.x, -1, 1);
    // Camera looks along -(sin yaw, cos yaw) toward the player… forward = away from camera.
    const fx = -Math.sin(this.yaw);
    const fz = -Math.cos(this.yaw);
    out.set(fx * f - fz * r, 0, fz * f + fx * r);
    return f;
  }

  update(dt) {
    this.chess?.update(dt);
    // The chess board, the arcade and the computer need a free cursor.
    if (this._dom && document.pointerLockElement === this._dom && !this._canLook()) document.exitPointerLock();
    this.hoops?.update(dt);
    this.seats?.tick(dt);
    this._leanSeatedHeads(dt);
    this.pet?.update(dt);
    // Doors swing for everyone walking (you can be stopped by one; the other player only pushes).
    const walkers = this.game.players
      .filter((p) => p.walk && !p.walk.sit)
      .map((p) => ({ pos: p.walk.pos, push: p.side === this.game.localSide }));
    this.game.arena.floor?.updateDoors(dt, walkers);
    const office = this.world === 'office';
    this.game.arena.floor?.update(office && this.active && !this.chess?.seated && !this.seats?.terminal.open ? this.game.players[this.game.localSide].walk?.pos : null);
    this.elevator?.tick(dt);
    this.rooftop?.update(dt);
    this.lobby?.update(dt);
    this.fridge?.update(dt);
    this.kitchenFridge?.update(dt);
    this.coffee?.update(dt);
    this.surfaces?.update(dt);
    if (!this.active) return;
    const g = this.game;
    const me = g.players[g.localSide];
    const w = me.walk;
    if (this.cinematic) {
      this._nearSpot = null;
      // It may leave you somewhere else: the follow camera sizes up the walls afresh.
      this._close = undefined;
      this._over = 0;
      this._coast(dt, w);
      this.cinematic.update(dt);
      return;
    }
    if (this.chess?.seated) {
      this._nearSpot = null;
      this.chess.updateCamera(dt);
      return;
    }
    if (this.seats?.current) {
      this._nearSpot = null;
      this.seats.update(dt);
      return;
    }
    if (this.hoops?.playing) {
      this._nearSpot = null;
      this.hoops.updateCamera(dt);
      return;
    }

    // Input → desired direction, relative to the camera's yaw.
    const k = this.keys;
    this.steer(this._move);
    const moving = this._move.lengthSq() > 0;
    const shift = k.has('ShiftLeft') || k.has('ShiftRight');
    // Shift decides the pace, or else how far the touch stick's pushed (and its run button).
    const pace = shift ? (this._sprint ? 2 : 1) : this.stick.run;
    let speed = moving ? [WALK, JOG, SPRINT][pace] : 0;
    if (moving) {
      this._move.normalize();
      // Input moves the root target (walk.yaw points at it); the body turns toward it itself
      // (Character._solveRoot), stepping round on the spot for a big turn.
      w.yaw = Math.atan2(this._move.x, this._move.z);
      // Travel follows the body round, so a change of direction is a curve, not a crab. Facing
      // well away from where you're heading, slow right down (a reversal turns, then goes).
      const body = w._body ?? w.yaw;
      const align = Math.cos(wrapAngle(w.yaw - body));
      const going = THREE.MathUtils.clamp((w.speed ?? 0) / WALK, 0, 1);
      speed *= THREE.MathUtils.smoothstep(align, THREE.MathUtils.lerp(0.35, -0.6, going), 0.92);
      this._move.multiplyScalar(0.4).add(_bodyFwd.set(Math.sin(body), 0, Math.cos(body)).multiplyScalar(0.6));
      if (this._move.lengthSq() > 1e-4) this._move.normalize();
    }
    // Momentum: velocity eases toward where you're steering (~0.3 s to get going, a little
    // quicker to stop; a sprint takes longer, both ways). Changing direction goes through it too,
    // so a reversal slows, turns, goes.
    this._vel ??= new THREE.Vector3();
    const want = this._move.clone().multiplyScalar(speed);
    const fast = THREE.MathUtils.clamp(((speed > 0 ? speed : this._vel.length()) - JOG) / (SPRINT - JOG), 0, 1);
    const rate = speed > 0 ? 5.8 - 2.4 * fast : 7.5 - 2 * fast;
    // How far that carries you this frame, eased all the way through it (not at the end speed
    // throughout), so you stop in the same distance however slow the frame.
    const a = ease(rate, dt);
    const step = this._vel.clone().sub(want).multiplyScalar(a / rate).addScaledVector(want, dt);
    this._vel.lerp(want, a);
    if (this._vel.lengthSq() < 1e-4 && !moving) this._vel.set(0, 0, 0);
    const before = { x: w.pos.x, z: w.pos.z };
    // Like most open-world games: walking forward, the camera swings in behind you unless
    // you've just moved it yourself.
    if (moving && performance.now() - this._lastLook > 1200) {
      const off = wrapAngle(w.yaw + Math.PI - this.yaw);
      // Only heading forward (W, or W with A or D). Sideways is a strafe, and the camera stays
      // put; the touch stick can point anywhere between, so it shades from one to the other.
      const ahead = THREE.MathUtils.smoothstep(Math.cos(off), 0.15, 0.65);
      this.yaw += off * ahead * Math.min(1, dt * 1.6 * (w.speed / WALK));
    }
    this._carry(w.pos, step);
    // The legs follow how fast you actually moved (pushing into a wall slows them down).
    const moved = Math.hypot(w.pos.x - before.x, w.pos.z - before.z) / Math.max(dt, 1e-3);
    w.speed += (moved - w.speed) * ease(13.4, dt);
    if (this._hitWall) this._vel.multiplyScalar(Math.max(0, 1 - dt * 6));
    // Pushing into a wall for a moment counts as a bump (the narrator keeps score).
    this._wallPush = moving && this._hitWall ? (this._wallPush ?? 0) + dt : 0;
    if (this._wallPush > 0.6 && !this._bumped) g.emit('bumpWall');
    this._bumped = this._wallPush > 0.6;

    this._updateZone(w.pos);
    this._updateSpots(w.pos);
    const lift = this.world === 'lobby' ? (w._ground ?? 0) : 0;
    this._updateCamera(dt, w.pos, 1.45 + lift);
  }

  /** Moves the walker by `step`, in short steps so that a slow frame can't carry you right through a wall. */
  _carry(pos, step) {
    const steps = Math.max(1, Math.ceil(step.length() / STRIDE));
    let hit = false;
    for (let i = 0; i < steps; i++) {
      pos.x += step.x / steps;
      pos.z += step.z / steps;
      this.collide(pos);
      hit ||= this._hitWall;
    }
    this._hitWall = hit;
  }

  /** Something took over while you were on the move (the elevator, say): slow to a stop, rather than run on the spot. */
  _coast(dt, w) {
    if (!this._vel?.lengthSq()) return;
    const a = ease(8, dt);
    this._carry(w.pos, this._vel.clone().multiplyScalar(a / 8));
    this._vel.multiplyScalar(1 - a);
    if (this._vel.lengthSq() < 4e-4) this._vel.set(0, 0, 0);
    w.speed = this._vel.length();
  }

  /**
   * Seated people can't step away, so when big heads would overlap (two people side by side
   * on a sofa), each seated one leans their upper body away until the heads just touch. A small
   * feedback loop on `headLean` (radians, + = toward their own left) that Character applies to
   * the spine; it eases back upright once there's room.
   */
  _leanSeatedHeads(dt) {
    const ps = this.game.players;
    for (const p of ps) {
      const a = p._seatAnim;
      const settled = a?.mode === 'sit' && a.t >= a.dur; // the lean only applies once seated
      if (!p.walk?.sit || !settled || !p.headSphere) {
        if (p.headLean) p.headLean *= Math.max(0, 1 - dt * 6);
        continue;
      }
      const r = p.headSphere(_head);
      if (!r) continue;
      // The seated person's left, flat.
      const lx = Math.cos(p.walk.sit.yaw ?? p.walk.yaw);
      const lz = -Math.sin(p.walk.sit.yaw ?? p.walk.yaw);
      let push = 0; // metres to move the head sideways (+ = left)
      for (const o of ps) {
        if (o === p || !o.headSphere) continue;
        const ro = o.headSphere(_otherHead);
        if (!ro) continue;
        const need = r + ro + 0.02;
        const dx = _head.x - _otherHead.x;
        const dy = _head.y - _otherHead.y;
        const dz = _head.z - _otherHead.z;
        const d = Math.hypot(dx, dy, dz);
        if (d >= need) continue;
        // Away from them along our sideways axis (both lean when both are seated, so share it).
        const side = dx * lx + dz * lz;
        const dir = Math.abs(side) > 1e-3 ? Math.sign(side) : p.side === 0 ? 1 : -1;
        push += dir * (need - d) * (o.walk?.sit ? 0.5 : 1);
      }
      // Head height over the hips sets how much angle a sideways move takes.
      const h = Math.max(0.3, _head.y - (p.walk.sit.y ?? 0.45));
      const lean = p.headLean ?? 0;
      const want = push !== 0 ? lean + push / h : lean * Math.max(0, 1 - dt * 1.5);
      p.headLean = THREE.MathUtils.clamp(lean + (want - lean) * Math.min(1, dt * 10), -0.6, 0.6);
    }
  }

  /**
   * Heads are spheres (they get much wider than the body in big head mode): if ours would
   * overlap someone else's, step back horizontally until they just touch. Walls get the same
   * treatment, so a big head doesn't poke through them either. `p` is where the body is going;
   * the head keeps its current offset from the body.
   */
  _collideHeads(p, self, colliders = this.colliders) {
    if (!self?.headSphere) return;
    const body = self.walk?.pos ?? self.root.position;
    const r = self.headSphere(_head);
    if (!r) return;
    const ox = _head.x - body.x;
    const oz = _head.z - body.z;
    for (const other of this.game.players) {
      if (other === self || !other.headSphere) continue;
      const ro = other.headSphere(_otherHead);
      if (!ro) continue;
      const min = r + ro;
      const dy = _head.y - _otherHead.y;
      if (Math.abs(dy) >= min) continue;
      const flat = Math.sqrt(min * min - dy * dy); // horizontal gap at which the spheres touch
      const hx = p.x + ox - _otherHead.x;
      const hz = p.z + oz - _otherHead.z;
      const d2 = hx * hx + hz * hz;
      if (d2 >= flat * flat) continue;
      const d = Math.sqrt(d2);
      const nx = d > 1e-6 ? hx / d : 1;
      const nz = d > 1e-6 ? hz / d : 0;
      p.x += nx * (flat - d);
      p.z += nz * (flat - d);
    }
    // Walls: only matters once the head sticks out past the body's own radius.
    const reach = r + Math.hypot(ox, oz);
    if (reach <= RADIUS) return;
    for (const c of colliders) {
      if (c.name !== 'wall') continue;
      const hx = p.x + ox;
      const hz = p.z + oz;
      const cx = THREE.MathUtils.clamp(hx, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(hz, c.minZ, c.maxZ);
      const dx = hx - cx;
      const dz = hz - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= r * r || d2 < 1e-8) continue; // centre inside a wall: leave it to the body pass
      const d = Math.sqrt(d2);
      p.x += (dx / d) * (r - d);
      p.z += (dz / d) * (r - d);
    }
  }

  /** Push a point out of furniture and keep it in the room. */
  collide(p, self = this.game.players[this.game.localSide]) {
    const walkway = this.world === 'lobby' ? this.lobby?.frontage?.ground.raisedWalk : null;
    const upper = walkway?.at(self, p.x, p.z);
    const colliders = upper?.colliders ?? this.colliders;
    const rects = upper?.rects ?? this.rects;
    // Other characters are circles too: walking into someone stops you (and they shove you if they walk into you).
    for (const other of this.game.players) {
      if (other === self || !other.root.visible) continue;
      const o = other.walk?.pos ?? other.root.position;
      if (walkway && Boolean(upper) !== Boolean(walkway.at(other, o.x, o.z))) continue;
      const dx = p.x - o.x;
      const dz = p.z - o.z;
      const min = RADIUS + BODY_RADIUS;
      const d2 = dx * dx + dz * dz;
      if (d2 >= min * min) continue;
      const d = Math.sqrt(d2);
      if (d > 1e-6) {
        p.x = o.x + (dx / d) * min;
        p.z = o.z + (dz / d) * min;
      } else p.x = o.x + min;
    }
    this._collideHeads(p, self, colliders);
    for (const c of colliders) {
      const cx = THREE.MathUtils.clamp(p.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(p.z, c.minZ, c.maxZ);
      const dx = p.x - cx;
      const dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= RADIUS * RADIUS) continue;
      if (d2 > 1e-8) {
        const d = Math.sqrt(d2);
        p.x = cx + (dx / d) * RADIUS;
        p.z = cz + (dz / d) * RADIUS;
      } else {
        // Center is inside the box: leave by the nearest face.
        const out = [p.x - c.minX, c.maxX - p.x, p.z - c.minZ, c.maxZ - p.z];
        const i = out.indexOf(Math.min(...out));
        if (i === 0) p.x = c.minX - RADIUS;
        else if (i === 1) p.x = c.maxX + RADIUS;
        else if (i === 2) p.z = c.minZ - RADIUS;
        else p.z = c.maxZ + RADIUS;
      }
    }
    // Stay inside the walkable rectangles (rooms and doorways): if outside all of them,
    // step back to the nearest point of the nearest one.
    const bx = p.x;
    const bz = p.z;
    if (!rects.some((r) => p.x >= r.minX && p.x <= r.maxX && p.z >= r.minZ && p.z <= r.maxZ)) {
      let best = null;
      let bestD = Infinity;
      for (const r of rects) {
        const x = THREE.MathUtils.clamp(bx, r.minX, r.maxX);
        const z = THREE.MathUtils.clamp(bz, r.minZ, r.maxZ);
        const d = (x - bx) ** 2 + (z - bz) ** 2;
        if (d < bestD) (bestD = d), (best = { x, z });
      }
      p.x = best.x;
      p.z = best.z;
      this._roundCorner(p, bx - p.x, bz - p.z, rects);
    }
    if (self === this.game.players[this.game.localSide]) this._hitWall = bx !== p.x || bz !== p.z;
  }

  /**
   * Stopped by a wall right next to a doorway: slip round its edge instead of standing against it.
   * (ox, oz) is how far into the wall you were heading.
   */
  _roundCorner(p, ox, oz, rects = this.rects) {
    const far = Math.hypot(ox, oz);
    if (far < 1e-5) return;
    const tx = -oz / far, tz = ox / far; // along the wall
    for (let d = 0.04; d <= CORNER; d += 0.04)
      for (const s of [1, -1]) {
        const x = p.x + tx * s * d, z = p.z + tz * s * d;
        // Open floor a little past the wall there (not just another corner of this room).
        if (!rects.some((r) => x + (ox / far) * 0.2 >= r.minX && x + (ox / far) * 0.2 <= r.maxX && z + (oz / far) * 0.2 >= r.minZ && z + (oz / far) * 0.2 <= r.maxZ)) continue;
        const go = Math.min(d, far * (1.2 - d / CORNER)); // quicker the nearer you are, like sliding round a post
        p.x += tx * s * go;
        p.z += tz * s * go;
        return;
      }
  }

  /** Which part of the office you're in: its name shows briefly as you walk in (GTA-style). */
  _updateZone(pos) {
    const z = (this.zoneAt ?? zoneAt)(pos.x, pos.z);
    if (!z || z.id === this.zone) return;
    const initial = this.zone === null; // where you start doesn't get announced
    const first = !this.visited.has(z.id);
    this.zone = z.id;
    this.visited.add(z.id);
    if (initial) return;
    this.game.hud.message(z.name, '', 1.4);
    this.game.emit('zoneEnter', { id: z.id, first });
  }

  _updateSpots(pos) {
    const g = this.game;
    const home = this.tableSpot(g.localSide);
    const all = this.world === 'office' ? [{ id: 'pingpong', label: 'Play ping pong', x: home.x, z: home.z, r: 1.2 }, ...this.spots] : this.spots;
    let best = null;
    let bestD = Infinity;
    for (const s of all) {
      const d = Math.hypot(pos.x - s.x, pos.z - s.z);
      if (d < s.r && d < bestD) {
        best = s;
        bestD = d;
      }
    }
    this._nearSpot = best;
    const alt = best?.alt ? ` · <kbd>${best.alt.code.replace('Key', '')}</kbd> ${best.alt.label}` : '';
    const f = best ? `<kbd>F</kbd> ${best.label}${best.soon ? ' <em>soon</em>' : ''}${alt}` : '';
    // And what Q would do, if there's a drink to put down or pick up here.
    const q = this.surfaces?.hint;
    g.hud.setPrompt(f && q ? `${f} · ${q}` : f || q || '');
  }

  _updateCamera(dt, pos, lookY = 1.45) {
    const cam = this.game.camera;
    const look = new THREE.Vector3(pos.x, lookY, pos.z);
    const cp = Math.cos(this.pitch);
    const want = new THREE.Vector3(
      pos.x + Math.sin(this.yaw) * this.dist * cp,
      Math.max(0.35, lookY + Math.sin(this.pitch) * this.dist),
      pos.z + Math.cos(this.yaw) * this.dist * cp
    );
    // Keep a clear line from the player to the camera: walk out along the view ray and stop in
    // front of the first wall (or ceiling). Checking only the end point let the camera sit on the
    // far side of a wall, e.g. still in the game room while you walked out through the doorway.
    const a = Math.min(1, dt * 8);
    this._closeIn(look, want, dt);
    this._clampToView(look, want);
    this._camPos.lerp(want, a);
    // The eased position can lag behind a wall too: pull it in at once (it eases back out).
    this._clampToView(look, this._camPos);
    this._camLook.lerp(look, a);
    cam.position.copy(this._camPos);
    // Squeezed up against you (your back to a wall): over your head instead of into your shirt.
    const near = 1 - THREE.MathUtils.smoothstep(this._camPos.distanceTo(look), 0.35, 1.2);
    this._over = THREE.MathUtils.lerp(this._over ?? near, near, ease(10, dt));
    if (this._over > 0.001) {
      const { x, z } = this._camPos;
      const top = Math.max(0, ...this.camRects.filter((r) => !r.closed && x > r.minX && x < r.maxX && z > r.minZ && z < r.maxZ).map((r) => r.top));
      cam.position.y += Math.max(0, Math.min(0.8 * this._over, top - 0.05 - cam.position.y));
      look.copy(this._camLook);
      look.x -= Math.sin(this.yaw) * 0.65 * this._over;
      look.z -= Math.cos(this.yaw) * 0.65 * this._over;
      cam.lookAt(look);
    } else cam.lookAt(this._camLook);
  }
}

const _ray = new THREE.Vector3();
const _bodyFwd = new THREE.Vector3();
const _probe = new THREE.Vector3();
const _feel = new THREE.Vector3();
const _head = new THREE.Vector3();
const _otherHead = new THREE.Vector3();

/** Feelers either side of the camera: how far round (rad), and how much they matter (1 = as much as a wall in the way). */
const FEELERS = [[0.22, 0.75], [0.45, 0.5], [0.75, 0.25]];

/**
 * With a wall edge coming up beside the line to the camera (rounding a corner, going through a
 * doorway), brings `want` closer ahead of time, so that the camera has less far to jump once
 * the wall is between you.
 */
Explore.prototype._closeIn = function (from, want, dt) {
  _ray.subVectors(want, from);
  const { x, y, z } = _ray;
  const full = _ray.length();
  let near = full;
  for (const [turn, weight] of FEELERS)
    for (const t of [turn, -turn]) {
      _feel.set(from.x + x * Math.cos(t) + z * Math.sin(t), from.y + y, from.z + z * Math.cos(t) - x * Math.sin(t));
      near = Math.min(near, full + (this._clearTo(from, _feel) - full) * weight);
    }
  const ratio = near / full;
  this._close = THREE.MathUtils.lerp(this._close ?? ratio, ratio, ease(ratio < (this._close ?? 1) ? 9 : 3, dt));
  want.copy(from).addScaledVector(_ray.set(x, y, z), this._close);
};

/** Moves `p` toward `from` so the segment between them stays inside the camera's space. */
Explore.prototype._clampToView = function (from, p) {
  const clear = this._clearTo(from, p);
  _ray.subVectors(p, from);
  const len = _ray.length();
  if (clear < len) p.copy(from).addScaledVector(_ray, clear / len);
};

/** How far you can see from `from` toward `p` (the whole way if nothing's between them). */
Explore.prototype._clearTo = function (from, p) {
  const within = (v, r) => v.x > r.minX && v.x < r.maxX && v.z > r.minZ && v.z < r.maxZ;
  const upper = this.world === 'lobby' && this.lobby?.frontage?.ground.raisedWalk;
  const inside = (v) => (!upper || !upper.blocksCamera(v.x,v.y,v.z)) && this.camRects.some((r) => !r.closed && within(v, r) && v.y < r.top) && !this.camBlocks?.some((r) => within(v, r));
  _ray.subVectors(p, from);
  const len = _ray.length();
  if (len < 1e-4) return len;
  const STEP = 0.06; // well under the 0.4 m gap a wall leaves between the camera rects
  let clear = len;
  // Standing in a gap between two of the camera's spaces (a doorway, say): that isn't a wall in the way.
  let gap = inside(from) ? 0 : 0.6;
  for (let d = STEP; d < len + STEP; d += STEP) {
    _probe.copy(from).addScaledVector(_ray, Math.min(d, len) / len);
    const open = inside(_probe);
    if (open) gap = 0;
    else if (d > gap) {
      clear = Math.max(0.25, d - STEP - 0.12); // stop a little short so the near plane doesn't clip it
      break;
    }
  }
  return clear;
};

/** How much of the way to go this frame, easing at `rate` per second: the same at any frame rate. */
const ease = (rate, dt) => 1 - Math.exp(-rate * dt);

function wrapAngle(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

/**
 * What stops a walker, as collide() goes by it: the boxes it's pushed out of, the rectangles its
 * centre keeps to, and how wide it is. For whatever has to agree with collide() about where the
 * floor ends (world/EdgeHints.js draws it). It only reads: it's collide() that takes you up onto
 * the raised walkway and down off it.
 */
export function walkLimits(explore, self = explore.game.players[explore.game.localSide]) {
  const walkway = explore.world === 'lobby' ? explore.lobby?.frontage?.ground.raisedWalk : null;
  const upper = walkway?.walkers.has(self) ? walkway : null;
  return { colliders: upper?.colliders ?? explore.colliders, rects: upper?.rects ?? explore.rects, radius: RADIUS };
}
