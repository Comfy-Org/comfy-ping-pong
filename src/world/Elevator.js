import * as THREE from 'three';

/**
 * The elevator in the game room's east wall. F in front of it calls the car: the doors open, you
 * walk in and turn round, pick a floor (W/S) and press its button, the doors close and the music
 * plays while it rides; then the doors open on another world (the roof, Rooftop.js, or the lobby
 * and the street, Lobby.js) and you walk out. The same car (and its doors, frame and panels)
 * serves every world: they share the game's coordinates and only one of them is shown at a time,
 * so the ride needs no teleport.
 *
 *            x 7.5 7.7                9.9
 *   game room  │ ▒ │  car (2.2 × 2.2)  │   doors at z 0 … 1.1, in the wall's thickness
 */
export const WALL_X = 7.5;
const WALL_T = 0.2;
const DOOR = { z0: 0, z1: 1.1, h: 2.2 };
const CAR = { minX: WALL_X + WALL_T, maxX: WALL_X + WALL_T + 2.2, minZ: -0.55, maxZ: 1.65, h: 2.55 };
const MID_Z = (DOOR.z0 + DOOR.z1) / 2;
/** Where you stand to call it, and where you end up when you walk out. */
export const ELEVATOR_SPOT = { x: WALL_X - 0.75, z: MID_Z };
/** Space the camera may use inside the car and the doorway (added to each world's camRects). */
export const ELEVATOR_CAM_RECTS = [
  { minX: WALL_X - 0.4, maxX: CAR.minX + 0.1, minZ: DOOR.z0 + 0.05, maxZ: DOOR.z1 - 0.05, top: DOOR.h - 0.1 },
  { minX: CAR.minX, maxX: CAR.maxX - 0.08, minZ: CAR.minZ + 0.08, maxZ: CAR.maxZ - 0.08, top: CAR.h - 0.1 },
];

/** The panel's label for each world, its floor number, its name, and the panel from the top. */
const FLOORS = { roof: 'R', office: '17', lobby: '1' };
const LEVEL = { roof: 19, office: 17, lobby: 1 };
const NAMES = { roof: 'Roof', office: 'Office', lobby: 'Lobby' };
const ORDER = ['roof', 'office', 'lobby'];
/** Which button is lit when you step in, by where you are. */
const DEFAULT_TO = { office: 'roof', roof: 'office', lobby: 'office' };

export class Elevator {
  constructor(game, explore, worlds) {
    this.game = game;
    this.explore = explore;
    /** { office: {enter, leave}, roof: {ready(), enter, leave}, lobby: {ready(), enter, leave} } */
    this.worlds = worlds;
    this.world = 'office';
    this.group = new THREE.Group();
    this.group.name = 'elevator';
    this.doorT = 0; // 0 closed … 1 open
    this._doorWant = 0;
    this._tasks = [];
    this._busy = false;
    this._build();
    this._cutGameRoomWall();
    game.scene.add(this.group);
    // Choosing a floor in the car: W/S (or the arrows) move the lit button up and down the panel.
    window.addEventListener('keydown', (e) => {
      if (!this._onF || !this._choices) return;
      const d = ['KeyW', 'ArrowUp'].includes(e.code) ? -1 : ['KeyS', 'ArrowDown'].includes(e.code) ? 1 : 0;
      if (!d) return;
      const i = THREE.MathUtils.clamp(this._choice + d, 0, this._choices.length - 1);
      if (i === this._choice) return;
      this._buttonFor(this._choices[this._choice]).material.color.set('#4a4136');
      this._choice = i;
      this._pulse = this._buttonFor(this._choices[i]);
      this._prompt = this._choosePrompt();
      game.sfx._blip(900, 0.03, { type: 'square', gain: 0.02 });
    });
  }

  _buttonFor(world) {
    return this.buttons[FLOORS[world]];
  }

  _choosePrompt() {
    const to = this._choices[this._choice];
    const pick = this._choices.length > 1 ? '<kbd>W</kbd><kbd>S</kbd> Choose floor · ' : '';
    return `${pick}<kbd>F</kbd> Press ${FLOORS[to]} — ${NAMES[to]}`;
  }

  spot() {
    return { id: 'elevator', label: 'Call the elevator', x: ELEVATOR_SPOT.x, z: ELEVATOR_SPOT.z, r: 0.95, act: () => this.call() };
  }

  // ------------------------------------------------------------------ build

  _build() {
    const g = this.group;
    const steel = new THREE.MeshStandardMaterial({ color: '#b8bdc2', metalness: 0.75, roughness: 0.32 });
    const darkSteel = new THREE.MeshStandardMaterial({ color: '#5d6166', metalness: 0.7, roughness: 0.4 });
    const doorMat = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.85, roughness: 0.22, map: brushedTexture() });
    const wood = new THREE.MeshStandardMaterial({ color: '#6b4429', roughness: 0.5 });
    const carWall = new THREE.MeshStandardMaterial({ color: '#d9d4ca', metalness: 0.35, roughness: 0.38, map: brushedTexture() });
    const floorMat = new THREE.MeshStandardMaterial({ color: '#2b2a2c', roughness: 0.35, metalness: 0.1, map: terrazzoTexture() });
    const box = (w, h, d, mat, x, y, z, parent = g) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z);
      m.castShadow = m.receiveShadow = true;
      parent.add(m);
      return m;
    };
    const cx = (CAR.minX + CAR.maxX) / 2;
    const cz = (CAR.minZ + CAR.maxZ) / 2;
    const W = CAR.maxX - CAR.minX;
    const D = CAR.maxZ - CAR.minZ;
    // The car: floor, ceiling, three walls and the front returns either side of the doors.
    box(W, 0.02, D, floorMat, cx, -0.012, cz); // just proud of the floor outside, so they never fight
    box(W, 0.04, D, darkSteel, cx, CAR.h, cz);
    box(0.04, CAR.h, D, carWall, CAR.maxX + 0.02, 0, cz);
    box(W, CAR.h, 0.04, carWall, cx, 0, CAR.minZ - 0.02);
    box(W, CAR.h, 0.04, carWall, cx, 0, CAR.maxZ + 0.02);
    // Handrails on the three walls.
    box(0.05, 0.05, D - 0.3, wood, CAR.maxX - 0.06, 0.92, cz);
    box(W - 0.3, 0.05, 0.05, wood, cx, 0.92, CAR.minZ + 0.06);
    box(W - 0.3, 0.05, 0.05, wood, cx, 0.92, CAR.maxZ - 0.06);
    // A warm light panel in the ceiling, and the light itself.
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.5, D - 0.5), new THREE.MeshBasicMaterial({ color: '#fff1d6' }));
    panel.rotation.x = Math.PI / 2;
    panel.position.set(cx, CAR.h - 0.005, cz);
    g.add(panel);
    this.light = new THREE.PointLight('#ffe2b8', 2.2, 4.5, 1.6);
    this.light.position.set(cx, CAR.h - 0.3, cz);
    g.add(this.light);

    // Doors: two leaves in the wall's thickness that slide apart into it.
    const leafW = (DOOR.z1 - DOOR.z0) / 2;
    this.leaves = [-1, 1].map((s) => {
      const m = box(0.035, DOOR.h, leafW, doorMat, WALL_X + WALL_T / 2, 0, MID_Z + (s * leafW) / 2);
      m.userData.side = s;
      return m;
    });
    // The frame on the outside face, and a stainless sill.
    const fx = WALL_X - 0.015;
    box(0.03, DOOR.h + 0.08, 0.06, steel, fx, 0, DOOR.z0 - 0.03);
    box(0.03, DOOR.h + 0.08, 0.06, steel, fx, 0, DOOR.z1 + 0.03);
    box(0.03, 0.08, DOOR.z1 - DOOR.z0 + 0.12, steel, fx, DOOR.h, MID_Z);
    box(WALL_T + 0.08, 0.01, DOOR.z1 - DOOR.z0, steel, WALL_X + WALL_T / 2 - 0.04, 0, MID_Z);

    // Floor indicators, outside above the doors and inside over them.
    this.indicator = makeIndicator();
    for (const [x, ry] of [[WALL_X - 0.02, -Math.PI / 2], [CAR.minX + 0.01, Math.PI / 2]]) {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2), this.indicator.material);
      plate.position.set(x, DOOR.h + 0.28, MID_Z);
      plate.rotation.y = ry;
      g.add(plate);
    }
    // Call button outside, to the left of the doors.
    const plateMat = new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: 0.8, roughness: 0.3 });
    box(0.015, 0.26, 0.12, plateMat, WALL_X - 0.01, 0.97, DOOR.z0 - 0.3);
    this.callButton = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 20), new THREE.MeshBasicMaterial({ color: '#4a4136' }));
    this.callButton.rotation.z = Math.PI / 2;
    this.callButton.position.set(WALL_X - 0.025, 1.1, DOOR.z0 - 0.3);
    g.add(this.callButton);
    // The panel inside, on the front wall beside the doors.
    box(0.02, 0.6, 0.22, plateMat, CAR.minX + 0.01, 0.85, DOOR.z1 + 0.3);
    this.buttons = {};
    const labels = [['R', 1.32], ['18', 1.22], ['17', 1.12], ['1', 1.0]];
    for (const [label, y] of labels) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 20), new THREE.MeshBasicMaterial({ color: '#4a4136' }));
      b.rotation.z = Math.PI / 2;
      b.position.set(CAR.minX + 0.025, y, DOOR.z1 + 0.33);
      g.add(b);
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ map: labelTexture(label), transparent: true }));
      tag.position.set(CAR.minX + 0.022, y, DOOR.z1 + 0.25);
      tag.rotation.y = Math.PI / 2;
      g.add(tag);
      this.buttons[label] = b;
    }
    this.indicator.set(FLOORS.office, 0);
  }

  /**
   * The game room's walls are one mesh in the shell: drop its east wall (two triangles) and the
   * baseboard along it, and build them again around the elevator's doorway.
   */
  _cutGameRoomWall() {
    const scene = this.game.scene;
    const walls = scene.getObjectByName('walls_white');
    const base = scene.getObjectByName('baseboards');
    const parent = (this.officeWall = new THREE.Group());
    parent.name = 'elevator-wall';
    for (const mesh of [walls, base]) {
      if (!mesh?.geometry) continue;
      const geo = mesh.geometry;
      const pos = geo.attributes.position;
      const idx = geo.index ? Array.from(geo.index.array) : [...Array(pos.count).keys()];
      const keep = [];
      for (let i = 0; i < idx.length; i += 3) {
        const east = [0, 1, 2].every((k) => pos.getX(idx[i + k]) > WALL_X - 0.12);
        if (!east) keep.push(idx[i], idx[i + 1], idx[i + 2]);
      }
      const clone = geo.clone();
      clone.setIndex(keep);
      mesh.geometry = clone;
    }
    const wallMat = walls?.material ?? new THREE.MeshStandardMaterial({ color: '#f2f0eb' });
    const baseMat = base?.material ?? new THREE.MeshStandardMaterial({ color: '#e8e6e0' });
    const H = 3.2;
    const add = (w, h, d, mat, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y + h / 2, z);
      m.receiveShadow = true;
      parent.add(m);
    };
    const x = WALL_X + WALL_T / 2;
    add(WALL_T, H, DOOR.z0 + 6.5, wallMat, x, 0, (-6.5 + DOOR.z0) / 2);
    add(WALL_T, H, 6.5 - DOOR.z1, wallMat, x, 0, (DOOR.z1 + 6.5) / 2);
    add(WALL_T, H - DOOR.h, DOOR.z1 - DOOR.z0, wallMat, x, DOOR.h, MID_Z);
    add(0.02, 0.09, DOOR.z0 + 6.5, baseMat, WALL_X - 0.01, 0, (-6.5 + DOOR.z0) / 2);
    add(0.02, 0.09, 6.5 - DOOR.z1, baseMat, WALL_X - 0.01, 0, (DOOR.z1 + 6.5) / 2);
    scene.add(parent);
  }

  // ------------------------------------------------------------------ the ride

  async call() {
    if (this._busy) return;
    const g = this.game;
    const ex = this.explore;
    const me = g.players[g.localSide];
    const w = me.walk;
    if (!w) return;
    this._busy = true;
    this._camStarted = false;
    this._camTo = null;
    ex.cinematic = this;
    g.hud.setPrompt('');
    this._cam = { pos: g.camera.position.clone(), look: ex._camLook.clone(), fov: g.camera.fov };
    const from = this.world;
    // Start building the other worlds now, while the doors open and you walk in.
    const ready = {};
    for (const k of ORDER) if (k !== from && this.worlds[k]) ready[k] = this.worlds[k].ready?.();

    this._glow(this.callButton, true);
    g.sfx.ding(true);
    this._camGoal(new THREE.Vector3(WALL_X - 2.6, 1.75, MID_Z - 1.1), new THREE.Vector3(WALL_X + 1, 1.15, MID_Z), 1.6);
    await this._wait(0.35);
    g.sfx.doorSlide();
    this._doorWant = 1;
    await this._wait(1.1);
    this._glow(this.callButton, false);
    // In, to the middle of the car, then turn round.
    const inside = { x: (CAR.minX + CAR.maxX) / 2 + 0.15, z: MID_Z };
    await this._walkTo(w, ELEVATOR_SPOT.x, MID_Z, 1.2);
    this._camGoal(new THREE.Vector3(WALL_X - 1.6, 1.8, MID_Z - 0.2), new THREE.Vector3(CAR.maxX, 1.2, MID_Z), 1.2);
    await this._walkTo(w, inside.x, inside.z, 1.3);
    // Inside: from the back corner, over your shoulder at the doors.
    this._camCut(new THREE.Vector3(CAR.maxX - 0.18, 2.25, CAR.minZ + 0.2), new THREE.Vector3(WALL_X, 1.05, MID_Z + 0.25));
    await this._turnTo(w, -Math.PI / 2);

    // Your move: pick a floor and press its button.
    this._choices = ORDER.filter((k) => k !== from && this.worlds[k]);
    this._choice = Math.max(0, this._choices.indexOf(DEFAULT_TO[from]));
    this._pulse = this._buttonFor(this._choices[this._choice]);
    this._prompt = this._choosePrompt();
    g.hud.setPrompt(this._prompt);
    await new Promise((res) => (this._onF = res));
    this._onF = null;
    const to = this._choices[this._choice];
    this._choices = null;
    const up = LEVEL[to] > LEVEL[from];
    const target = FLOORS[to];
    g.hud.setPrompt('');
    this._pulse = null;
    this._glow(this.buttons[target], true);
    g.sfx._blip(1400, 0.06, { type: 'square', gain: 0.04 });
    await this._wait(0.6);
    g.sfx.doorSlide();
    this._doorWant = 0;
    await this._wait(1.15);

    // The ride.
    const stopMusic = g.sfx.elevatorMusic();
    g.sfx._blip(48, 1.4, { type: 'sine', gain: 0.12, slide: 1.3 }); // the motor taking the weight
    this._shake = 1;
    const dir = up ? 1 : -1;
    this.indicator.set(FLOORS[from], dir);
    await this._wait(0.6);
    // Swap the worlds behind the closed doors.
    this.worlds[from].leave();
    await ready[to];
    this.worlds[to].enter();
    this.world = to;
    // Count the floors going by: a short hop takes ~3 s, the whole building ~4.5 s.
    const passing = [];
    for (let f = LEVEL[from] + dir; f !== LEVEL[to]; f += dir) passing.push(f === 19 ? 'R' : String(f));
    const step = (3 + 0.08 * passing.length) / (passing.length + 1);
    for (const label of passing) {
      await this._wait(step);
      this.indicator.set(label, dir);
    }
    await this._wait(step);
    this.indicator.set(FLOORS[to], 0);
    this._shake = 0;
    this._glow(this.buttons[target], false);
    await this._wait(0.35);
    stopMusic();
    g.sfx.ding(up);
    await this._wait(0.5);
    g.sfx.doorSlide();
    this._doorWant = 1;
    await this._wait(1.2);
    // Out you go.
    this._camGoal(new THREE.Vector3(CAR.minX + 0.5, 1.7, MID_Z + 0.35), new THREE.Vector3(WALL_X - 6, 1.2, MID_Z - 1), 1.4);
    await this._walkTo(w, ELEVATOR_SPOT.x - 0.9, MID_Z, 1.3);
    // Hand the camera back, behind you.
    ex.yaw = Math.PI / 2;
    ex.pitch = 0.25;
    ex._camPos.copy(g.camera.position);
    ex._camLook.copy(this._look);
    ex.cinematic = null;
    this._busy = false;
    g.emit('elevator', { world: to });
    await this._wait(1.6);
    if (!this._busy) {
      g.sfx.doorSlide();
      this._doorWant = 0;
    }
  }

  /** F while riding. Returns true if it was used. */
  onF() {
    if (this._onF) {
      this._onF();
      return true;
    }
    return true; // nothing else to do mid-ride
  }

  // ------------------------------------------------------------------ per frame

  /** Every frame (doors and lights), whether or not you're riding. */
  tick(dt) {
    const k = Math.min(1, dt / 1.05);
    this.doorT = this._doorWant > this.doorT ? Math.min(this._doorWant, this.doorT + k) : Math.max(this._doorWant, this.doorT - k);
    const e = this.doorT * this.doorT * (3 - 2 * this.doorT);
    const leafW = (DOOR.z1 - DOOR.z0) / 2;
    for (const l of this.leaves) l.position.z = MID_Z + (l.userData.side * leafW) / 2 + l.userData.side * leafW * 0.98 * e;
    if (this._pulse) this._pulse.material.color.setHSL(0.1, 0.9, 0.35 + 0.25 * (0.5 + 0.5 * Math.sin(performance.now() / 160)));
    for (let i = this._tasks.length - 1; i >= 0; i--) if (this._tasks[i](dt)) this._tasks.splice(i, 1);
  }

  /** While riding: the explore loop hands over the walker and the camera. */
  update(dt) {
    const cam = this.game.camera;
    if (this._camTo) {
      const c = this._camTo;
      c.t = Math.min(1, c.t + dt / c.dur);
      const s = c.t * c.t * (3 - 2 * c.t);
      this._pos.lerpVectors(c.fromPos, c.pos, s);
      this._look.lerpVectors(c.fromLook, c.look, s);
    }
    cam.position.copy(this._pos);
    if (this._shake) {
      const t = performance.now() / 1000;
      cam.position.x += Math.sin(t * 31) * 0.004;
      cam.position.y += Math.sin(t * 23) * 0.006;
    }
    cam.lookAt(this._look);
    this.game.hud.setPrompt(this._onF ? this._prompt : '');
  }

  _camGoal(pos, look, dur) {
    const cam = this.game.camera;
    this._pos ??= cam.position.clone();
    this._look ??= this.explore._camLook.clone();
    if (!this._camTo && !this._camStarted) {
      this._pos.copy(cam.position);
      this._look.copy(this.explore._camLook);
    }
    this._camStarted = true;
    this._camTo = { fromPos: this._pos.clone(), fromLook: this._look.clone(), pos, look, dur, t: 0 };
  }

  _camCut(pos, look) {
    this._camTo = null;
    this._pos.copy(pos);
    this._look.copy(look);
  }

  _wait(s) {
    return new Promise((res) => {
      let t = 0;
      this._tasks.push((dt) => ((t += dt) >= s ? (res(), true) : false));
    });
  }

  /** Walk the local walker to (x, z) at a stroll. */
  _walkTo(w, x, z, speed = 1.3) {
    return new Promise((res) => {
      this._tasks.push((dt) => {
        const dx = x - w.pos.x;
        const dz = z - w.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.04) {
          w.speed *= 0.5;
          res();
          return true;
        }
        const want = Math.atan2(dx, dz);
        w.yaw += wrap(want - w.yaw) * Math.min(1, dt * 9);
        const v = Math.min(speed, d * 3);
        const step = Math.min(d, v * dt);
        w.pos.x += (dx / d) * step;
        w.pos.z += (dz / d) * step;
        w.speed += (v - w.speed) * Math.min(1, dt * 10);
        return false;
      });
    });
  }

  _turnTo(w, yaw) {
    return new Promise((res) => {
      this._tasks.push((dt) => {
        w.speed *= Math.max(0, 1 - dt * 10);
        const d = wrap(yaw - w.yaw);
        w.yaw += d * Math.min(1, dt * 6);
        if (Math.abs(d) < 0.03) {
          w.speed = 0;
          res();
          return true;
        }
        return false;
      });
    });
  }

  /** Called back to the match from another floor: home to the office, doors shut. */
  goHome() {
    if (this.world !== 'office') this.worlds[this.world]?.leave();
    this.world = 'office';
    this.indicator.set(FLOORS.office, 0);
  }

  _glow(button, on) {
    button.material.color.set(on ? '#ffb347' : '#4a4136');
  }
}

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// ------------------------------------------------------------------ textures

/** Amber LED floor indicator: set(label, dir) with dir 1 up, -1 down, 0 still. */
function makeIndicator() {
  const cv = document.createElement('canvas');
  cv.width = 256;
  cv.height = 112;
  const x = cv.getContext('2d');
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({ map: tex });
  return {
    material,
    set(label, dir) {
      x.fillStyle = '#120c08';
      x.fillRect(0, 0, 256, 112);
      x.fillStyle = '#ffae3d';
      x.shadowColor = '#ff8a00';
      x.shadowBlur = 14;
      x.font = 'bold 76px ui-monospace, Menlo, monospace';
      x.textAlign = 'center';
      x.textBaseline = 'middle';
      x.fillText(label, 150, 60);
      if (dir) {
        x.beginPath();
        const y = dir > 0 ? 30 : 82;
        x.moveTo(40, y);
        x.lineTo(70, dir > 0 ? 82 : 30);
        x.lineTo(10, dir > 0 ? 82 : 30);
        x.closePath();
        x.fill();
      }
      x.shadowBlur = 0;
      tex.needsUpdate = true;
    },
  };
}

function labelTexture(label) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  x.fillStyle = '#2b2b2b';
  x.font = 'bold 34px ui-sans-serif, Helvetica, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(label, 32, 34);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function brushedTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 128;
  const x = cv.getContext('2d');
  x.fillStyle = '#d6d8db';
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    const v = 190 + Math.random() * 50;
    x.fillStyle = `rgba(${v},${v},${v + 4},0.35)`;
    x.fillRect(0, Math.random() * 128, 128, 0.6 + Math.random());
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.rotation = Math.PI / 2;
  return t;
}

function terrazzoTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#3a383b';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) {
    const v = 90 + Math.random() * 140;
    x.fillStyle = `rgb(${v},${v * 0.97},${v * 0.92})`;
    x.beginPath();
    x.arc(Math.random() * 256, Math.random() * 256, 0.6 + Math.random() * 2.2, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}
