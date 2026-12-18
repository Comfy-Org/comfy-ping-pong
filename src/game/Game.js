import * as THREE from 'three';
import { PHYSICS, PLAY, SPIN, SUPER } from '../config.js';
import { buildArena } from '../entities/Arena.js';
import { loadOffice, fetchLayout } from '../entities/Office.js';
import { Ball } from '../entities/Ball.js';
import { Character } from '../characters/Character.js';
import { ROSTER } from '../characters/roster.js';
import { HumanController } from '../controllers/HumanController.js';
import { AIController } from '../controllers/AIController.js';
import { RemoteController } from '../controllers/RemoteController.js';
import { stepBall, predictInterception, spinFor, HALF_W } from '../physics/ballPhysics.js';
import { solveShot, solveServe } from '../physics/trajectory.js';
import { Match } from './Match.js';
import { HUD } from '../ui/HUD.js';
import { RoomTone } from '../audio/RoomTone.js';
import { Sfx } from '../audio/Sfx.js';
import { Explore } from '../world/Explore.js';
import { ZONES, zoneAt } from '../world/Floor.js';
import { ContactShadows } from '../world/ContactShadows.js';
import { listenForKonami, Confetti } from './Konami.js';
import { DebugView } from '../dev/DebugView.js';
import { DynamicResolution } from '../render/DynamicResolution.js';
import { quality, tune, fitTextures, fitQueued } from '../render/Quality.js';
import { Warmup } from '../render/Warmup.js';
import { Loading } from './Loading.js';
import { EdgeHints } from '../world/EdgeHints.js';
import { Scooters } from '../world/Scooter.js';
import { Bocce } from './Bocce.js';
import { Backstage } from '../render/Backstage.js';
import { PLACES } from './Places.js';
import { city } from '../cities/index.js';

/** Split a spin vector into topspin (+) / backspin (−) and sidespin, relative to travel. */
function spinParts(vel, spin) {
  const h = Math.hypot(vel.x, vel.z) || 1;
  return { top: (spin.x * vel.z - spin.z * vel.x) / h, side: spin.y };
}

/**
 * Phases:
 *  serveReady → (toss) → toss → (auto contact) → serve → (lands on receiver) → rally
 *  any live phase → (rule broken) → pointOver → serveReady | gameOver
 */
export class Game {
  /**
   * `start`: where you begin (game/Places.js). It's all that's fetched and built at first: the office if you
   * begin in it, and otherwise the street, with the office left until the elevator first takes you up to it.
   * `side`: which of the two characters is yours. `online`: someone else will be the other one.
   * `world`: the city's scene, where that isn't the game's own (cities/index.js: Norfolk's; San Francisco has none).
   */
  constructor(container, { characters = [ROSTER.matt, ROSTER.deep], difficulty = 'medium', side = 0, start = 'office', online = false, world = null } = {}) {
    this.container = container;
    /** The city this page is (cities/index.js), and its scene if it brought one. */
    this.city = city;
    this.cityWorld = world;
    /** Where you chose to begin: a place id, and the place (game/Places.js). */
    this.startAt = start in PLACES ? start : city.start;
    this.place = PLACES[this.startAt];
    /**
     * Down until the place you chose is ready and you're standing in it (ui/Lobby.js lifts it: begin()).
     * Behind it nothing's drawn to the screen, nothing's played, and no key does anything.
     */
    this.curtain = true;
    // (A phone draws a lighter picture than a desk: render/Quality.js.)
    this.renderer = new THREE.WebGLRenderer({ antialias: quality.profile.antialias });
    this.resolution = new DynamicResolution(this.renderer, quality.profile); // sets the pixel ratio
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(50, 1, 0.05, 450); // far: the view out of the windows reaches ~400 m
    this.camera.position.set(0, 2.25, 3.45);
    this._lookAt = new THREE.Vector3(0, 0.78, -0.35);

    this.arena = buildArena(this.scene);
    // The floor, table and net that buildArena makes are stand-ins, for an office whose models can't be had.
    // They used to be what you saw first, until the models landed on top of them (the old ping-pong room, for
    // a moment at every start). Now they're out of sight unless they're needed (_standIns).
    for (const part of Object.values(this.arena.parts)) for (const mesh of part) mesh.visible = false;
    /** Resolves once the office is in: at the start if you begin there, or when it's first asked for (loadOffice). */
    this.officeReady = new Promise((arrived) => (this._officeArrived = arrived));
    this.officeReady.then(() => this._officeIn());
    if (this.place.world === 'office') this.loadOffice();
    else this._roomLights = []; // (the street's lights and glass are fitted to the picture setting without waiting for the office's)
    this.warmup = new Warmup(this.renderer, this.scene, this.camera);
    this.warmup.hurry = true; // (the start screen's card is up: it may take longer over each frame)
    this.backstage = new Backstage(this); // the street and the roof, got ready a little a frame
    // (On a phone, whatever's added has its pictures sized before it's first drawn.)
    this.scene.addEventListener('childadded', (e) => quality.name !== 'high' && fitTextures(e.child));
    this.ball = new Ball(this.scene);
    // (Beginning on the street by yourself, the one who waits at the table upstairs isn't fetched until the office is.)
    const later = this.place.world !== 'office' && !online;
    this.players = characters.map((def, i) => new Character(later && i !== side ? { ...def, model: null } : def, i));
    // Footsteps: the floor under each step decides the sound.
    // A step on the other side of the game room's walls from the camera sounds muffled.
    for (const p of this.players) {
      p.game = this; // the face looks at the ball, the camera and the other player
      p.onStep = (pos, speed) => {
        if (p !== this.players[this.localSide] && !p.root.visible) return; // on another floor (yours is only hidden over the chess board)
        const cam = this.camera.position;
        const ex = this.explore;
        // Up on the roof (another world in the same coordinates) there are no walls to muffle.
        const inRoom = (x, z) => ex?.world === 'office' && zoneAt(x, z)?.id === 'game';
        const surface = ex?.surfaceAt?.(pos.x, pos.z) ?? surfaceAt(pos.x, pos.z);
        this.sfx.step(pos, speed, surface, inRoom(pos.x, pos.z) !== inRoom(cam.x, cam.z));
      };
    }
    this.players.forEach((p) => p.addTo(this.scene));

    this.difficulty = difficulty;
    this.human = new HumanController(0, this.camera, this.renderer.domElement);
    this.controllers = [this.human, new AIController(1, difficulty)];
    this.demo = false;
    this.net = null; // NetSession when playing online
    this.localSide = 0; // which side this client controls (and views from)
    this._netSendT = 0;

    this.match = new Match(0);
    /** Super meters, 0..1 per side; armed = next hit is a smash. */
    this.meters = [0, 0];
    this.armed = [false, false];
    this._slowmo = 0;
    this._shake = 0;
    this._shakeOffset = new THREE.Vector3();
    this.hud = new HUD(container, characters.map((c) => c.name), { office: city.office });
    this.sfx = new Sfx();
    this.roomTone = new RoomTone(this.sfx);

    // Aim-assist ring: shows where the incoming ball will cross your hit plane.
    this.assist = true;
    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.06, 0.08, 32),
      new THREE.MeshBasicMaterial({ color: 0x7cf7c5, transparent: true, opacity: 0.8, depthTest: false })
    );
    this.marker.renderOrder = 10;
    this.marker.visible = false;
    this.scene.add(this.marker);
    this._assistRecalc = 0;

    this.events = [];
    this._timers = [];
    this.accumulator = 0;
    this.clock = new THREE.Clock();
    this.listeners = {}; // simple event bus for future hooks (camera shakes, replays, etc.)

    /** Players who have walked away from the table (the match pauses while anyone is away). */
    this.away = [false, false];
    this.explore = new Explore(this);
    this.edgeHints = new EdgeHints(this); // where you can't walk, shown at your feet
    this.scooters = new Scooters(this); // parked out on the street, to ride
    this.bocce = new Bocce(this); // the two courts by One Market, to play on

    if (side !== this.localSide) this.setLocalSide(side);
    this._applyViewpoint();
    this._bindKeys();
    this.bigHeads = false;
    this.confetti = new Confetti(this.scene);
    this.debug = new DebugView(this); // ` or ?debug
    listenForKonami(() => {
      this.setBigHeads(!this.bigHeads);
      this.net?.send({ t: 'bighead', on: this.bigHeads });
    });
    window.addEventListener('resize', () => this._resize());
    this._resize();
    this.loading = new Loading(this); // what the menu waits for before it lets you in
  }

  on(name, fn) {
    (this.listeners[name] ??= []).push(fn);
  }
  emit(name, data) {
    this.listeners[name]?.forEach((fn) => fn(data));
  }

  // ------------------------------------------------------------------ flow

  start() {
    this.resetMatch();
    this.renderer.setAnimationLoop(() => this._frame());
  }

  /**
   * Fetches the office and puts it up, once. That's at the start if you begin in it; otherwise the first time
   * the elevator takes you up (render/Backstage.js: arrive), with the doors shut on it until it's there.
   * Resolves when it's all in: the furniture, what's built from it (Explore), and both players.
   */
  loadOffice() {
    this._office ??= loadOffice(this.scene, this.arena).then((results) => {
      this._standIns();
      this._officeArrived(results);
      // (Once everything that was waiting on the office has had its turn.)
      return this.officeReady.then(() => this._everyone());
    });
    return this._office;
  }

  /**
   * Some of the street's and the roof's furniture is the office's own: copies of what stands upstairs (the chair
   * at the lobby's desk, the roof's sofa and trees). Where the office isn't in, the few models asked for are
   * fetched by themselves, made up exactly as the office would have them (the same loader, given just their
   * lines of its layout), and kept out of the scene to be copied from: `arena.lent`, file → what `arena.props`
   * would hold. Resolves when they're there; with the office itself, if that's in or on its way.
   */
  borrow(files) {
    if (this._office) return this._office.catch(() => {});
    const lent = (this.arena.lent ??= new Map());
    const wanted = files.filter((file) => !lent.has(file));
    for (const file of wanted) lent.set(file, null); // (asked for)
    if (wanted.length)
      this._lending = Promise.all([this._lending, fetchLayout()])
        .then(([, layout]) => {
          const lines = wanted.map((file) => layout.find((item) => item.file === file)).filter(Boolean);
          const shelf = { parts: {}, hemi: new THREE.HemisphereLight(), sun: new THREE.DirectionalLight() };
          return loadOffice(new THREE.Group(), shelf, lines).then(() => {
            for (const prop of shelf.props ?? []) lent.get(prop.file) ?? lent.set(prop.file, prop);
          });
        })
        .catch((e) => console.warn('[office] could not borrow', wanted, e));
    return this._lending ?? Promise.resolve();
  }

  /**
   * Having begun on the street, the office's files are fetched ahead of the elevator's first ride up: only fetched,
   * to wait in the browser's cache, so that the ride has the office to put together but not to download. Quietly,
   * one at a time, once you're near the building (render/Backstage.js, and not where the browser's saving data);
   * `now`: the elevator's been called, so several at once.
   */
  async prefetchOffice(now = false) {
    if (this._office || !this.city.office) return; // (or there's no office over this city's street)
    const ahead = (this._ahead ??= { lanes: 0, list: fetchLayout().then((layout) => {
      const urls = [...new Set(layout.map((item) => `/assets/office/${item.file}`))];
      for (const p of this.players) if (!p.model && !p.def.model && ROSTER[p.def.id]?.model) urls.push(ROSTER[p.def.id].model);
      return urls;
    }) });
    const urls = await ahead.list.catch(() => []);
    const lane = async () => {
      while (urls.length && !this._office) { // (once it's wanted for real, the loader takes it from here)
        await fetch(urls.shift(), now ? undefined : { priority: 'low' }).then((res) => res.arrayBuffer()).catch(() => {});
        this.prefetched = (this.prefetched ?? 0) + 1;
      }
    };
    for (const want = now ? 4 : 1; ahead.lanes < want; ahead.lanes++) lane();
  }

  /** A stand-in is shown only where the model it stands in for didn't arrive. */
  _standIns() {
    const got = new Set((this.arena.props ?? []).map((p) => p.file));
    for (const [file, part] of [['room_shell.glb', 'floor'], ['pingpong_table.glb', 'table'], ['pingpong_net.glb', 'net']])
      if (!got.has(file)) for (const mesh of this.arena.parts[part]) mesh.visible = true;
  }

  /** Whoever's model was left for later (see the constructor) is fetched now. */
  _everyone() {
    return Promise.all(
      this.players.map((p) => {
        const url = ROSTER[p.def.id]?.model;
        if (url && !p.def.model && !p._asked) {
          p._asked = true;
          p.ready = p.loadModel(url).catch((e) => console.warn(`[${p.def.name}] model failed to load, keeping placeholder`, e));
        }
        return p.ready;
      })
    );
  }

  /**
   * Draws `frames` pictures behind the curtain, and resolves when they're done: the first sends what's in view
   * to the graphics card and takes as long as that takes, so that the first one you see doesn't have to.
   */
  primed(frames = 3) {
    return new Promise((done) => {
      this._prime = frames;
      this._primed = done;
    });
  }

  /** The place you chose is ready and you're in it: the curtain goes up. */
  begin() {
    this.curtain = false;
    this._prime = 0;
    this.warmup.hurry = false;
    this.loading.done = true;
    if (this.explore.cinematic === this.loading.hold) this.explore.cinematic = null;
    this.clock.getDelta(); // (the first frame you see isn't the length of the wait)
    this._updateStatus();
  }

  resetMatch() {
    this._timers.length = 0;
    this.match.reset();
    this.meters = [0, 0];
    this.armed = [false, false];
    this.startPoint();
    this.hud.message('First to 11', 'Click or press Space to serve', 2.5);
  }

  startPoint() {
    this.phase = 'serveReady';
    this.rally = { lastHitter: -1, bounces: [0, 0], hitCount: this.rally ? this.rally.hitCount + 1 : 0, time: 0, touchedNet: false };
    this.ball.held = true;
    this.ball.vel.set(0, 0, 0);
    this.ball.spin.set(0, 0, 0);
    this.ball.superFlight = false;
    if (this.match.winner === null) for (const p of this.players) if (p._emote?.loop === THREE.LoopRepeat) p.stopEmote();
    this.hud.setScore(this.match.score, this.match.server);
    this._updateMeters();
    this._updateStatus();
    this.emit('pointStart', { server: this.match.server });
  }

  /** Server throws the ball up; contact happens automatically on the way down. */
  toss(side, remote = null) {
    if (this.phase !== 'serveReady' || this.match.server !== side) return;
    const paddle = this.players[side].paddle;
    const x = remote ? remote.x : paddle.position.x;
    this._tossY = remote ? remote.y : Math.max(paddle.position.y + 0.12, 1.02);
    this.phase = 'toss';
    this.ball.held = false;
    this.ball.pos.set(x, this._tossY, this.players[side].hitPlaneZ);
    this.ball.vel.set(0, PLAY.tossSpeed, 0);
    this.ball.spin.set(0, 0, 0);
    this.hud.message('');
    if (this.net && !remote) this.net.send({ t: 'toss', side, x, y: this._tossY });
  }

  _serveContact(side) {
    const serve = this.controllers[side].chooseServe(this);
    const spinFn = (v) => spinFor(v, serve.top ?? 0, serve.side ?? 0);
    const sol = solveServe(this.ball.pos, serve.target, spinFn);
    if (!sol) {
      // Unsolvable (contact too low) — re-toss rather than punish.
      this.startPoint();
      return;
    }
    this.ball.vel.copy(sol.vel);
    this.ball.spin.copy(spinFn(sol.vel)).multiplyScalar(sol.spinScale);
    this.rally.shotSpin = spinParts(this.ball.vel, this.ball.spin);
    this.phase = 'serve';
    this._registerHit(side, 0.4);
    this._sendHit(side);
  }

  _hit(side) {
    const shot = this.controllers[side].chooseShot(this);
    const ball = this.ball;
    ball.pos.z = this.players[side].hitPlaneZ;

    // The spin the opponent put on it (not what the bounce added — every ball rolls a little).
    const { top: inTop, side: inSide } = this.rally.shotSpin ?? { top: 0, side: 0 };

    const smash = this.armed[side];
    let { target, speed } = shot;
    let top = shot.top ?? 0;
    let sideSpin = shot.side ?? 0;
    if (smash) {
      this.armed[side] = false;
      this.meters[side] = 0;
      speed = SUPER.smashSpeed;
      top = SUPER.smashTopspin;
      sideSpin *= 0.3;
      target = target.clone();
      target.z = Math.sign(target.z) * 1.15;
      target.x = THREE.MathUtils.clamp(target.x * 1.2, -HALF_W + 0.1, HALF_W - 0.1);
    }
    const spinFn = (v) => spinFor(v, top, sideSpin);
    const sol = solveShot(ball.pos, target, speed, spinFn);
    ball.vel.copy(sol.vel);
    ball.spin.copy(spinFn(ball.vel)).multiplyScalar(sol.spinScale);
    this.rally.shotSpin = spinParts(ball.vel, ball.spin);

    // Uncontrolled incoming spin throws the return off: topspin kicks it up/long,
    // backspin drags it down into the net, sidespin pushes it sideways. Smashes overpower it.
    if (!smash) {
      const miss = 1 - THREE.MathUtils.clamp(shot.control ?? SPIN.passiveControl, 0, 1);
      ball.vel.y += SPIN.incomingError * (inTop / SPIN.max) * miss;
      ball.vel.x += SPIN.incomingError * 0.5 * (inSide / SPIN.max) * miss * Math.sign(ball.vel.z);
    }
    ball.superFlight = smash;

    this._registerHit(side, Math.min(1, speed / 9), true);
    if (smash) this._smashFx(side);
    else this._spinCallout();
    this._sendHit(side);
  }

  _smashFx(side) {
    this._slowmo = SUPER.slowmoTime;
    this._shake = 0.06;
    this.sfx.smash(this.ball.pos);
    this.hud.flash('SUPER SMASH!', 'super');
    this.emit('super', { side });
  }

  _spinCallout() {
    const kind = this.ball.spinKind();
    const w = this.ball.spin.length();
    if (kind === 'plain' || w < 80) return;
    this.hud.flash({ top: 'TOPSPIN', back: 'BACKSPIN', side: 'SIDESPIN' }[kind], kind);
  }

  armSuper(side) {
    if (this.meters[side] < 1 || this.armed[side] || !this.isLive() && this.phase !== 'serveReady') return;
    this.armed[side] = true;
    this.sfx.ready();
    this._updateMeters();
  }

  _gainMeter(side, amount) {
    if (this.armed[side]) return;
    const was = this.meters[side];
    this.meters[side] = Math.min(1, was + amount);
    if (was < 1 && this.meters[side] >= 1 && side === this.localSide && this.controllers[side].isHuman) {
      this.sfx.ready();
    }
    this._updateMeters();
  }

  _updateMeters() {
    const local = this.localSide;
    const human = this.controllers[local].isHuman;
    this.hud.setMeters(this.meters, this.armed, human ? local : -1);
  }

  // ------------------------------------------------------------- walking away

  get paused() {
    return this.curtain || this.away[0] || this.away[1];
  }

  canWalkAway() {
    return !this.curtain && !this.demo && this.controllers[this.localSide].isHuman;
  }

  /** Called by Explore when the local player leaves the table. */
  onWalkAway() {
    this._setAway(this.localSide, true);
    this.net?.send({ t: 'away', on: true });
  }

  /** Called by Explore when the local player is back at the table. */
  onWalkBack() {
    Object.assign(this.human, { wantsServe: false, wantsSuper: false, pressed: false });
    this.net?.send({ t: 'away', on: false });
    // Offline with an opponent still out in the office (they left mid-game): the computer
    // brings them back to the table with us.
    const remote = 1 - this.localSide;
    if (!this.net && this.away[remote]) {
      this.away[remote] = false;
      this.players[remote].stopWalking();
    }
    this._setAway(this.localSide, false);
  }

  /** You only see the other player when you're on the same floor (the lobby, the office and the roof share coordinates). */
  _showOpponent() {
    const p = this.players[1 - this.localSide];
    if (!p.walk) this._theirWorld = 'office'; // at the table
    const here = (this._theirWorld ?? 'office') === this.explore.world;
    p.root.visible = here;
    // The paddle is its own scene child: at the table it would float on the other floors. (Walking
    // or sitting, the character keeps it put away itself.)
    if (!p.walk) p.paddle.group.visible = here;
    // So is the placeholder's stick arm, shown only while the model hasn't loaded.
    p.arm.visible = here && !p.model;
  }

  _setAway(side, on) {
    if (this.away[side] === on) return;
    this.away[side] = on;
    const name = this.players[side].def.name;
    if (on) {
      if (side !== this.localSide) this.players[side].startWalking();
      // A point in progress is replayed when play resumes.
      if (this.phase !== 'gameOver' && this.phase !== 'pointOver') this.startPoint();
      const you = side === this.localSide;
      this.hud.message(you ? 'Match paused' : `${name} walked away`, you ? 'Walk back to the table and press F to play' : 'Match paused until they come back', 3);
    } else {
      if (side !== this.localSide) this.players[side].stopWalking();
      if (!this.paused && this.phase !== 'gameOver') {
        this.startPoint();
        this.hud.message(side === this.localSide ? 'Back to it' : `${name} is back`, '', 1.5);
      } else if (this.paused) {
        const other = this.players[this.away[0] ? 0 : 1].def.name;
        this.hud.message(`Waiting for ${other}`, 'Match paused until they come back', 3);
      }
    }
    this._updateStatus();
  }

  // ----------------------------------------------------------------- network
  //
  // Ball flight is deterministic, so a hit only ships the ball state. Each flight
  // is judged by the player it is flying TOWARD (they see their own hit/miss with
  // zero lag); they broadcast the outcome, and the other client defers to it.

  _sendHit(side) {
    this.net?.send({
      t: 'hit',
      side,
      phase: this.phase,
      hitCount: this.rally.hitCount,
      pos: this.ball.pos.toArray(),
      vel: this.ball.vel.toArray(),
      spin: this.ball.spin.toArray(),
      super: this.ball.superFlight,
      meters: this.meters,
    });
  }

  /** Is this client the judge of the current flight? Always true offline. */
  isAuthority() {
    return !this.net || 1 - this.rally.lastHitter === this.localSide;
  }

  goOnline(net, localSide) {
    this.net = net;
    this.localSide = localSide;
    this.demo = false;
    const remote = 1 - localSide;
    this.human.side = localSide;
    this.controllers[localSide] = this.human;
    this.controllers[remote] = new RemoteController(remote);
    this._everyone(); // (they may come down to the street: their model's wanted now)
    this._applyViewpoint();

    net.on('paddle', (m) => this.controllers[remote].receive?.(m));
    net.on('toss', (m) => {
      if (this.phase !== 'serveReady') this.startPoint(); // our pause ran a little long
      this.toss(m.side, m);
    });
    net.on('hit', (m) => this._applyRemoteHit(m));
    net.on('point', (m) => this._awardPoint(m.winner, m.reason, m));
    net.on('start', () => this.resetMatch());
    net.on('restart', () => this.resetMatch());
    net.on('rtt', () => this._updateStatus());
    net.on('walk', (m) => {
      this.players[remote].setWalkTarget(m.x, m.z, m.yaw, m.s);
      this._theirWorld = m.w ?? 'office';
      // On a scooter (they're only out on the street, and only seen from there).
      this.scooters.applyRemote(remote, this._theirWorld === 'lobby' && this.explore.world === 'lobby' ? m.rd : 0);
      // On another floor, their chairs aren't ours.
      if (this._theirWorld !== this.explore.world) {
        this.explore.chess?.applyRemoteSit(remote, false);
        this.explore.seats?.dropRemote(); // a chair they'd pulled out here goes back
        this.explore.fridge?.applyRemote(0);
        this.explore.kitchenFridge?.applyRemote(0);
        this.explore.coffee?.applyRemote(0);
        // (What they've stood on our tables is still there.)
        this.explore.surfaces?.applyRemote(m.pd);
        return this.explore.seats?.applyRemoteSit(remote, null);
      }
      this.explore.seats?.applyRemotePull(m.pull);
      this.explore.fridge?.applyRemote(m.dr ?? 0);
      this.explore.kitchenFridge?.applyRemote(m.kf ?? 0);
      this.explore.coffee?.applyRemote(m.cf ?? 0);
      this.explore.surfaces?.applyRemote(m.pd);
      // A chair or sofa comes with its seat; a bare sit flag is the chess table.
      if (m.seat) return this.explore.seats?.applyRemoteSit(remote, m.seat);
      this.explore.seats?.applyRemoteSit(remote, null);
      this.explore.chess?.applyRemoteSit(remote, !!m.sit);
    });
    net.on('chess', (m) => this.explore.chess?.receive(m));
    net.on('away', (m) => this._setAway(remote, m.on));
    net.on('bighead', (m) => this.setBigHeads(!!m.on, true));
    net.on('peer-left', () => this._peerLeft());
    // A reload can replace their connection without a 'peer-left' first.
    net.on('peer-joined', () => this.net === net && this._welcomeBack());
    net.on('close', () => this.net && this.goOffline('Connection lost'));
    this._updateStatus();
  }

  /** Drop back to single player; the AI takes over the opponent's side. */
  /**
   * The opponent dropped (closed the tab, reloaded, lost Wi-Fi). Play on against the computer,
   * but stay in the room: if they come back (or reload), pick the online game up again.
   */
  _peerLeft() {
    const net = this.net;
    this.goOffline('Opponent left', { keepRoom: true });
    net.handlers = {}; // the online-game handlers go until they're back
    net.on('peer-joined', () => {
      this.goOnline(net, this.localSide);
      this._welcomeBack();
    });
    net.on('close', () => this.hud.message('Connection lost', '', 2.5));
  }

  /** The opponent (re)joined mid-session: they arrive as a fresh client waiting for 'start' (see Lobby.connect). */
  _welcomeBack() {
    this.explore.chess?.onOpponentBack(); // the computer stops walking their character for them
    this.net.send({ t: 'start' });
    this.resetMatch();
    this.net.send({ t: 'away', on: !!this.away[this.localSide] });
    this.hud.message(`${this.players[1 - this.localSide].def.name} is back`, '', 2);
  }

  goOffline(reason = '', { keepRoom = false } = {}) {
    const net = this.net;
    this.net = null;
    if (!keepRoom) net?.close();
    const remote = 1 - this.localSide;
    this.controllers[remote] = new AIController(remote, this.difficulty);
    this.explore?.seats?.dropRemote();
    if (this.away[remote]) {
      if (this.away[this.localSide]) {
        // We're off in the office (hoops, chess, a computer...): leave all of that alone. Their
        // character just stops where it was, and the computer takes their side at the table
        // when we walk back to it (see onWalkBack).
        const w = this.players[remote].walk;
        if (w) Object.assign(w, { target: null, speed: 0 });
        this.explore.chess?.onOpponentLeft();
      } else this._setAway(remote, false);
    }
    if (reason) this.hud.message(reason, 'The computer will play their side', 2.5);
    this._updateStatus();
  }

  _applyRemoteHit(m) {
    if (this.phase === 'gameOver') return;
    this.ball.held = false;
    this.ball.pos.fromArray(m.pos);
    this.ball.vel.fromArray(m.vel);
    this.ball.spin.fromArray(m.spin ?? [0, 0, 0]);
    this.ball.superFlight = !!m.super;
    this.rally.shotSpin = spinParts(this.ball.vel, this.ball.spin);
    this.phase = m.phase;
    this.rally.hitCount = m.hitCount - 1;
    this._registerHit(m.side, Math.min(1, this.ball.vel.length() / 9), m.phase === 'rally');
    // The hitter's meters are the truth for their side.
    if (m.meters) {
      this.meters[m.side] = m.meters[m.side];
      this.armed[m.side] = false;
      this._updateMeters();
    }
    if (m.super) this._smashFx(m.side);
    else this._spinCallout();
    // The packet is ~half an RTT old: fast-forward so both views line up.
    const lead = Math.min(this.net.rtt / 2, 0.15) * PHYSICS.timeScale;
    for (let t = 0; t < lead; t += PHYSICS.step) this._physicsStep(PHYSICS.step);
  }

  _applyViewpoint() {
    const s = this.localSide;
    const sign = s === 0 ? 1 : -1;
    this.camera.position.set(0, 2.25, 3.45 * sign);
    this._lookAt.set(0, 0.78, -0.35 * sign);
    this.players.forEach((p, i) => {
      p.setOpacity(i === s ? 0.18 : 1); // near-camera player shouldn't block the table
      p.label.visible = i !== s; // the scoreboard already says who you are
    });
  }

  _registerHit(side, power, isReturn = false) {
    if (isReturn) {
      const extra = this.rally.hitCount > 6 ? SUPER.perLongRallyHit : 0;
      const gained = (this.rally.gained ??= [0, 0]);
      const add = Math.min(SUPER.perReturn + extra, SUPER.maxPerRally - gained[side]);
      if (!this.ball.superFlight && add > 0) {
        gained[side] += add;
        this._gainMeter(side, add);
      }
    }
    this.rally.lastHitter = side;
    this.rally.bounces = [0, 0];
    this.rally.hitCount++;
    this.rally.time = 0;
    this.rally.touchedNet = false;
    this.players[side].swing(power);
    this.sfx.hit(power, this.ball.pos);
    this.emit('hit', { side, power });
  }

  _awardPoint(winner, reason, remote = null) {
    if (this.phase === 'pointOver' || this.phase === 'gameOver') return;
    if (remote) {
      this.match.score = [...remote.score];
      this.match.winner = remote.matchWinner;
    } else {
      if (!this.isAuthority()) return; // the other client judges this flight
      this.match.award(winner);
      this.net?.send({ t: 'point', winner, reason, score: this.match.score, matchWinner: this.match.winner });
    }
    this.phase = 'pointOver';
    this.armed = [false, false];
    this._gainMeter(winner, SUPER.onPointWon);
    this._gainMeter(1 - winner, SUPER.onPointLost);
    this.ball.superFlight = false;
    if (this.match.winner !== null) this.players[winner].celebrateWin();
    else this.players[winner].celebrate();
    this.players[1 - winner].sulk();
    this.sfx.point(winner === this.localSide || this.controllers[winner].isHuman);
    this.hud.setScore(this.match.score, this.match.server);
    const name = this.players[winner].def.name;
    this.emit('point', { winner, reason, score: [...this.match.score] });

    if (this.match.winner !== null) {
      this.hud.message(`${name} wins!`, `${this.match.score[0]} – ${this.match.score[1]} · press R for a rematch`);
      this._after(PLAY.pointPause, () => (this.phase = "gameOver"));
      this.emit('gameOver', { winner });
      return;
    }
    this.hud.message(`Point ${name}`, reason, PLAY.pointPause);
    this._after(PLAY.pointPause, () => this.startPoint());
  }

  /** Game-time timer (pauses with the sim, deterministic under fast-forward). */
  _after(seconds, fn) {
    this._timers.push({ t: seconds, fn });
  }

  _tickTimers(dt) {
    for (const timer of [...this._timers]) {
      timer.t -= dt;
      if (timer.t <= 0) {
        this._timers.splice(this._timers.indexOf(timer), 1);
        timer.fn();
      }
    }
  }

  // ----------------------------------------------------------------- rules

  isLive() {
    return this.phase === 'serve' || this.phase === 'rally';
  }

  /** True when `side` is the one who must return the ball in flight. */
  isIncoming(side) {
    return this.isLive() && this.rally.lastHitter !== side;
  }

  canHit(side) {
    return this.phase === 'rally' && this.rally.lastHitter !== side && this.rally.bounces[side] >= 1;
  }

  _onBallEvent(e) {
    const at = this.ball.pos;
    if (e.type === 'table') this.sfx.bounce(e.speed, at);
    else if (e.type === 'net') this.sfx.net(at);
    else if (e.type === 'floor') this.sfx.floor(e.speed, at);
    if (!this.isLive()) return;

    const h = this.rally.lastHitter;
    const o = 1 - h;
    const b = this.rally.bounces;
    const netNote = this.rally.touchedNet ? 'Into the net' : null;

    if (e.type === 'net') {
      this.rally.touchedNet = true;
      return;
    }

    if (this.phase === 'serve') {
      if (e.type === 'floor') return this._awardPoint(o, netNote ?? 'Service fault');
      if (e.side === h) {
        if (b[h] >= 1) return this._awardPoint(o, netNote ?? 'Service fault');
        b[h] = 1;
      } else {
        if (b[h] === 0) return this._awardPoint(o, 'Serve must bounce on your side first');
        b[o] = 1;
        this.phase = 'rally';
      }
      return;
    }

    // rally
    if (e.type === 'floor') {
      return b[o] >= 1 ? this._awardPoint(h, 'Missed return') : this._awardPoint(o, netNote ?? 'Out');
    }
    if (e.side === h) {
      return b[o] >= 1 ? this._awardPoint(h, 'Missed return') : this._awardPoint(o, netNote ?? 'Bounced on own side');
    }
    b[o]++;
    if (b[o] >= 2) this._awardPoint(h, 'Double bounce');
  }

  // --------------------------------------------------------------- physics

  _physicsStep(dt) {
    const ball = this.ball;
    if (ball.held) {
      const p = this.players[this.match.server].paddle.position;
      ball.pos.set(p.x, p.y + 0.13, p.z);
      return;
    }
    const prevZ = ball.pos.z;
    this.events.length = 0;
    stepBall(ball.pos, ball.vel, ball.spin, dt, this.events);
    for (const e of this.events) this._onBallEvent(e);

    const ownsServe = !this.net || this.match.server === this.localSide;
    if (this.phase === 'toss' && ownsServe && ball.vel.y < 0 && ball.pos.y <= this._tossY) {
      this._serveContact(this.match.server);
      return;
    }

    for (const side of [0, 1]) {
      if (!this.canHit(side) || (this.net && side !== this.localSide)) continue;
      const pz = this.players[side].hitPlaneZ;
      const crossed = side === 0 ? prevZ < pz && ball.pos.z >= pz : prevZ > pz && ball.pos.z <= pz;
      if (!crossed) continue;
      const paddle = this.players[side].paddle.position;
      const reach = ball.superFlight ? SUPER.receiverReach : PLAY.reach;
      if (Math.hypot(ball.pos.x - paddle.x, ball.pos.y - paddle.y) <= reach) this._hit(side);
    }

    if (this.isLive()) {
      this.rally.time += dt;
      if (this.rally.time > PLAY.rallyTimeout) this._onBallEvent({ type: 'floor' });
    }
  }

  // ----------------------------------------------------------------- frame

  _frame() {
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const paused = this.paused;
    if (!paused) {
      this._tickTimers(dt);
      for (const c of this.controllers) c.update(dt, this);
    }
    this.emit('tick', dt); // (before anyone's moved: stream/Stream.js pushes the stick from here)
    this.explore.update(dt);
    // (San Francisco's, both: a city says whether they're on its street. cities/index.js)
    if (this.city.rides) this.scooters.update(dt);
    if (this.city.bocce) this.bocce.update(dt);
    this.edgeHints.update(dt);
    this._showOpponent();

    // Hit-stop on a smash: the sim crawls for a moment (real time, not game time).
    let scale = 1;
    if (this._slowmo > 0) {
      this._slowmo -= dt;
      scale = SUPER.slowmoScale;
    }
    this.accumulator += paused ? 0 : dt * PHYSICS.timeScale * scale;
    let steps = 0;
    while (this.accumulator >= PHYSICS.step && steps++ < PHYSICS.maxStepsPerFrame) {
      this._physicsStep(PHYSICS.step);
      this.accumulator -= PHYSICS.step;
    }
    if (steps >= PHYSICS.maxStepsPerFrame) this.accumulator = 0;

    if (this.net) {
      this._netSendT -= dt;
      const w = this.players[this.localSide].walk;
      if (this._netSendT <= 0 && w) {
        this._netSendT = 1 / 20;
        const seat = this.explore.seats?.netSeat();
        const pull = this.explore.seats?.netPull();
        const dr = this.explore.fridge?.netState();
        const kf = this.explore.kitchenFridge?.netState();
        const cf = this.explore.coffee?.netState();
        const pd = this.explore.surfaces?.netState();
        const world = this.explore.world;
        const rd = this.scooters.netState();
        this.net.send({ t: 'walk', ...(world !== 'office' && { w: world }), x: +w.pos.x.toFixed(3), z: +w.pos.z.toFixed(3), yaw: +w.yaw.toFixed(3), s: +w.speed.toFixed(2), sit: w.sit ? 1 : 0, ...(seat && { seat }), ...(pull && { pull }), ...(dr && { dr }), ...(kf && { kf }), ...(cf && { cf }), ...(pd && { pd }), ...(rd && { rd }) });
      } else if (this._netSendT <= 0) {
        this._netSendT = 1 / 30;
        const p = this.players[this.localSide].paddle.position;
        this.net.send({
          t: 'paddle',
          x: +p.x.toFixed(4),
          y: +p.y.toFixed(4),
          z: +p.z.toFixed(4),
          p: this.human.pressed,
          a: this.armed[this.localSide],
        });
      }
    }

    if (this.net) {
      const r = this.controllers[1 - this.localSide];
      if (r.isRemote && r.armed !== undefined && r.armed !== this.armed[r.side] && this.meters[r.side] >= 1) {
        this.armed[r.side] = r.armed;
        this._updateMeters();
      }
    }
    this._cuePlayers();
    for (const p of this.players) p.update(dt);
    this.scooters.pose(dt); // (once they're posed: a rider's feet go on the deck, hands on the bars)
    this.bocce.pose(dt); // (and a bocce player's arm through the throw)
    this.ball.update(dt);
    this.confetti.update(dt);
    if (this.explore.active) this.marker.visible = false;
    else {
      this._updateAssist(dt);
      this._updateCamera(dt);
    }
    this.hud.update(dt);
    this.camera.updateMatrixWorld();
    this.sfx.setListener(this.camera);
    // The office's background sound, for the room you're in (at the table: the game room).
    const { world, active, zone } = this.explore;
    this.roomTone.update(world === 'office' ? (active && zone) || 'game' : null, this.arena.props);
    this._fitQuality();
    this._shadowNearYou();
    if (this.explore.world === 'office') this.arena.lightBudget?.update(this.camera, dt);
    if (this.contactShadows === undefined && this.arena.floor && this.explore.seats && this.explore.world === 'office') this._bakeContactShadows();
    this.contactShadows?.update();
    // Shaders and pictures for what you haven't looked at yet: a little a frame, more behind a menu or a ride
    // (and those frames, slow because of it, say nothing about what resolution the picture can be drawn at).
    const behind = this.curtain || this.warmup.hurry || !this.explore.active || (!!this.explore.cinematic && !this.explore.cinematic.ride && !this.explore.cinematic.play);
    if (!this.curtain && !(behind && this.warmup.pending)) this.resolution.update();
    this.warmup.update(this.curtain ? 24 : behind ? 12 : 3);
    this.backstage.update(dt);
    if (this.curtain) {
      // Behind the curtain nothing's drawn to the screen (it would only be thrown away, and take the time the
      // loading wants), but for the few pictures asked for at the end (primed).
      if (this._prime > 0 && !this.backstage.hold) {
        this.renderer.render(this.scene, this.camera);
        if (--this._prime === 0) this._primed?.();
      }
    }
    // (For a moment as the elevator changes floors the picture's left as it is: Backstage.arrive.)
    else if (!this.backstage.hold) this.renderer.render(this.scene, this.camera);
    this.debug.update(dt);
  }

  /**
   * The soft shadows where everything in the office meets the floor: worked out once, when it has
   * all loaded and is showing (see ContactShadows). Null if that failed: without them the office
   * only looks a little flatter.
   */
  _bakeContactShadows() {
    const { arena, scene, explore } = this;
    const edge = (side, pick) => pick(...ZONES.map((zone) => zone[side]));
    const bounds = { minX: edge('minX', Math.min) - 0.5, maxX: edge('maxX', Math.max) + 0.5, minZ: edge('minZ', Math.min) - 0.5, maxZ: edge('maxZ', Math.max) + 0.5 };
    const built = [arena.floor.group, scene.getObjectByName('elevator-wall')].filter(Boolean);
    const standing = [...arena.props.map((p) => p.obj), ...built];
    // What gets moved: the chairs you pull out to sit on, and the front doors' two leaves.
    const chairs = new Map([...explore.seats.list, ...explore.seats.chess].filter((seat) => seat.movable).map((seat) => [seat.obj, seat.file]));
    const moving = [...chairs].map(([obj, kind]) => ({ obj, kind }));
    arena.floor.group.traverse((o) => /hinge/i.test(o.name) && moving.push({ obj: o, kind: o.uuid }));
    try {
      this.contactShadows = new ContactShadows(this.renderer, scene, { bounds, standing, sound: built, moving });
    } catch (e) {
      console.warn('[office] no contact shadows', e);
      this.contactShadows = null;
    }
  }

  /** Tells each player at the table what's going on, for how they hold and swing the racket. */
  _cuePlayers() {
    const { ball, phase } = this;
    for (const p of this.players) {
      const serving = this.match.server === p.side && this.match.winner === null;
      const toss = serving && phase === 'toss';
      // Seconds until they hit it: the ball coming back down from the toss, or reaching their end.
      let hitIn = Infinity;
      if (toss) hitIn = (ball.vel.y + PLAY.tossSpeed) / PHYSICS.gravity;
      else if (this.isLive() && ball.vel.z * p.facing < -0.5) hitIn = (ball.pos.z - p.hitPlaneZ) / -ball.vel.z;
      if (!(hitIn >= 0)) hitIn = Infinity; // (past them already)
      // Where the ball will be then, if it's in the air all the way there.
      const meets = hitIn < 0.5 ? (p.meets ??= new THREE.Vector3()).copy(ball.pos).addScaledVector(ball.vel, hitIn) : null;
      if (meets) meets.y -= 0.5 * PHYSICS.gravity * hitIn * hitIn;
      p.cue = { meets, hitIn: hitIn / PHYSICS.timeScale, toss, serving: serving && phase === 'serveReady', ball: serving ? ball.pos : null, paused: this.paused };
    }
  }

  _updateAssist(dt) {
    const side = this.localSide;
    const show = this.assist && this.controllers[side].isHuman && this.isIncoming(side);
    if (!show) {
      this.marker.visible = false;
      return;
    }
    this._assistRecalc -= dt;
    if (this._assistRecalc <= 0) {
      this._assistRecalc = 0.05;
      const me = this.players[side];
      const pred = predictInterception(this.ball.pos, this.ball.vel, this.ball.spin, me.hitPlaneZ, side, this.rally.bounces[side] === 0);
      this.marker.visible = !!pred;
      if (pred) this.marker.position.copy(pred.point);
    }
  }

  _updateCamera(dt) {
    const px = this.players[this.localSide].paddle.position.x;
    this.camera.position.x += (px * 0.25 - this.camera.position.x) * Math.min(1, dt * 3);
    this.camera.lookAt(this._lookAt);
    if (this._shake > 0.001) {
      this._shake *= Math.exp(-dt * 7);
      const a = this._shake;
      this.camera.position.sub(this._shakeOffset);
      this._shakeOffset.set((Math.random() - 0.5) * a, (Math.random() - 0.5) * a, 0);
      this.camera.position.add(this._shakeOffset);
    } else if (this._shakeOffset.lengthSq()) {
      this.camera.position.sub(this._shakeOffset);
      this._shakeOffset.set(0, 0, 0);
    }
  }

  _resize() {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.resolution.refresh();
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    // Keep the whole table in view on narrow (portrait) screens.
    this.camera.fov = w / h < 1 ? 70 : 50;
    this.camera.updateProjectionMatrix();
  }

  // -------------------------------------------------------------- quality

  /** The office has arrived: from here its lights and glass can be fitted to the quality setting. */
  _officeIn() {
    this.officeIn = true;
    // The game room's shadow lights, the one that matters most first: the brightest, nearest the table.
    const far = (l) => l.position.x ** 2 + l.position.z ** 2;
    this._roomLights = [...(this.arena.roomShadowLights ?? [])].sort((a, b) => b.intensity - a.intensity || far(a) - far(b));
    this._fitQuality(true);
  }

  /**
   * 'low', 'auto' or 'high' (render/Quality.js). Takes effect at once, except edge smoothing,
   * which the picture is made with or without: that follows the setting from the next load.
   */
  setQuality(setting) {
    quality.set(setting);
    this.resolution.configure(quality.profile);
    this._fitQuality(true);
    this.edgeHints.refit();
    this.scooters.refit();
    this.bocce.refit();
    if (quality.profile.tv) this.tv?.wake();
  }

  /**
   * Per frame. Does nothing at all at full quality that's never been changed (a desktop); else
   * fits the lights and the glass when the setting changes, when you arrive in another world,
   * and now and then for whatever's been built since.
   */
  _fitQuality(now = false) {
    if (!this._roomLights) return; // (the office's own lights aren't in yet)
    const name = quality.name;
    if (name === 'high' && this._fitted === undefined) return;
    const world = this.explore?.world;
    const t = performance.now();
    if (!now && name === this._fitted && world === this._fittedWorld && t < this._fitAt) {
      if (this._fitMore) this._fitMore = fitQueued(1); // (pictures the last look left for later: one a frame)
      return;
    }
    const changed = name !== this._fitted;
    // (Pictures are all resized at once when it's asked for, or the setting or the floor has changed. What's
    // turned up since is done one a frame: the street's, arriving while you're in the office, don't stop one.)
    const all = now || changed || world !== this._fittedWorld;
    this._fitted = name;
    this._fittedWorld = world;
    this._fitAt = t + 5000;
    const touched = tune(this.scene, this._roomLights, all ? Infinity : 0);
    this._fitMore = fitQueued(all ? Infinity : 0);
    if (changed) this.arena.lightBudget?.configure(quality.profile.lights);
    if (changed || touched) this.warmup.reset();
  }

  /**
   * Where only one of the game room's ceiling lights may cast shadows (a phone), it's the one
   * nearest you, so your own shadow is always under your feet. Swapping which one it is costs
   * nothing: the number of lights of each kind stays the same.
   */
  _shadowNearYou() {
    const lights = this._roomLights;
    if (this._fitted === undefined || quality.profile.roomShadows !== 1 || !(lights?.length > 1) || this.explore.world !== 'office') return;
    const at = this.players[this.localSide].root.position;
    const far = (l) => Math.hypot(l.position.x - at.x, l.position.z - at.z);
    let best = lights[0];
    let d = far(best) - 1; // (the one that has it keeps it until another is a good metre nearer)
    for (const l of lights) if (far(l) < d) [best, d] = [l, far(l)];
    if (best === lights[0]) return;
    const was = lights[0];
    lights.splice(lights.indexOf(best), 1);
    lights.unshift(best);
    was.castShadow = false;
    best.castShadow = true;
    best.shadow.autoUpdate = was.shadow.autoUpdate;
    best.shadow.needsUpdate = true;
    this.arena.lightBudget?.configure(quality.profile.lights);
  }

  // ------------------------------------------------------------- settings

  setDifficulty(name) {
    this.difficulty = name;
    for (const c of this.controllers) if (!c.isHuman) c.setDifficulty(name);
    this._updateStatus();
  }

  /** Offline: play as the character on `side` (the AI takes the other one). */
  setLocalSide(side) {
    if (this.net || side === this.localSide) return;
    this.localSide = side;
    this.human.side = side;
    this.controllers[side] = this.demo ? new AIController(side, this.difficulty) : this.human;
    this.controllers[1 - side] = new AIController(1 - side, this.difficulty);
    this._applyViewpoint();
    this._updateStatus();
  }

  setDemo(on) {
    if (this.net) return;
    this.demo = on;
    const s = this.localSide;
    this.controllers[s] = on ? new AIController(s, this.difficulty) : this.human;
    this._updateStatus();
  }

  _updateStatus() {
    if (this.net) {
      const ms = this.net.rtt ? ` · ${Math.round(this.net.rtt * 1000)} ms` : '';
      this.hud.setStatus(`Online · you are ${this.players[this.localSide].def.name}${ms}${this.paused ? ' · paused' : ''}`);
      return;
    }
    const d = this.controllers[1 - this.localSide].cfg?.label ?? this.difficulty;
    this.hud.setStatus(`${this.paused ? 'Exploring · ' : ''}${d}${this.demo ? ' · AI vs AI' : ''}${this.assist ? '' : ' · assist off'}${this.sfx.muted ? ' · muted' : ''}`);
  }

  /** Konami code: everyone gets a giant head (and confetti). Typing it again puts them back. */
  setBigHeads(on, fromPeer = false) {
    if (on === this.bigHeads) return;
    this.bigHeads = on;
    for (const p of this.players) p.headScale = on ? 2.4 : 1;
    this.sfx.fanfare(on);
    this.hud.message(on ? 'BIG HEAD MODE' : 'Heads back to normal', on ? (fromPeer ? 'Your opponent found the secret' : '↑↑↓↓←→←→BA again to undo') : '', 2.2);
    if (on) {
      // Pop it in front of the camera so you always see it.
      const at = new THREE.Vector3(0, -0.4, -2.2).applyQuaternion(this.camera.quaternion).add(this.camera.position);
      at.y = Math.max(at.y, 1.2);
      this.confetti.burst(at);
    }
  }

  _bindKeys() {
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || this.curtain) return;
      const k = e.key.toLowerCase();
      if (this.net && '123p'.includes(k)) return; // no AI settings online
      if (k === '1') this.setDifficulty('easy');
      else if (k === '2') this.setDifficulty('medium');
      else if (k === '3') this.setDifficulty('hard');
      else if (k === 'p') this.setDemo(!this.demo);
      else if (k === 'g') {
        this.assist = !this.assist;
        this._updateStatus();
      } else if (k === 'm') {
        this.sfx.muted = !this.sfx.muted;
        this._updateStatus();
      } else if (k === 'r') {
        // Restarting is a table action: out exploring (the elevator, the office) R does nothing,
        // rather than wiping the paused match's score.
        if (this.away[this.localSide]) return;
        this.net?.send({ t: 'restart' });
        this.resetMatch();
      }
    });
  }
}

/** What the floor is made of at (x, z): wood, concrete (the kitchen, the lift lobby's stone) or carpet. */
function surfaceAt(x, z) {
  return zoneAt(x, z)?.surface ?? 'carpet';
}
