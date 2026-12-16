import { liftHall } from './OfficeWorkspace.js';
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { CSS3DObject, CSS3DRenderer } from 'three/addons/renderers/CSS3DRenderer.js';
import { LIFT } from './Floor.js';

/**
 * The elevator in the game room's east wall. F in front of it calls the car: the doors open, you
 * walk in and turn round, pick a floor (W/S) and press its button, the doors close and the music
 * plays while it rides; then the doors open on another world (the roof, Rooftop.js, or the lobby
 * and the street, Lobby.js) and you walk out. The same car (and its doors, frame and panels)
 * serves every world. The 17th-floor lift hall has a rotated landing, so a closed-door
 * floor change preserves the positions of the walker and camera relative to the car.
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
/**
 * Space the camera may use inside the car and the doorway (added to each world's camRects).
 * `closed` ones don't count: the doorway is only open to it during a ride (see tick), or it would
 * follow you through shut doors and look at their inside.
 */
export const ELEVATOR_CAM_RECTS = [
  { minX: WALL_X - 0.4, maxX: CAR.minX + 0.1, minZ: DOOR.z0 + 0.05, maxZ: DOOR.z1 - 0.05, top: DOOR.h - 0.1 },
  { minX: CAR.minX, maxX: CAR.maxX - 0.08, minZ: CAR.minZ + 0.08, maxZ: CAR.maxZ - 0.08, top: CAR.h - 0.1 },
];

/** The panel's label for each world, its floor number, its name, and the panel from the top. */
const FLOORS = { roof: 'R', office: '17', lobby: '1' };
const LEVEL = { roof: 19, office: 17, lobby: 1 };
const NAMES = { roof: 'Roof', office: 'Office', lobby: 'Lobby' };
const ORDER = ['roof', 'office', 'lobby'];
/** The car's TV takes turns, a ride each: official videos, from the bit everyone knows. */
const TV_ROTATION = [
  { id: 'dQw4w9WgXcQ', start: 43 }, // Rick Astley, "Never Gonna Give You Up": the first chorus
  { id: 'XqZsoesa55w', start: 6 }, // Pinkfong, "Baby Shark Dance": straight into the song
];
/** Background, not a blast: the TV sits under the ride's own sounds. */
const TV_VOLUME = 30;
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
    liftHall.place(this.officeWall);
    this._placeCar();
    this.officeCamRects = ELEVATOR_CAM_RECTS.map(liftHall.bounds);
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

  _placeCar() {
    this.group.position.set(0, 0, 0);
    this.group.rotation.y = 0;
    if (this.world === 'office') liftHall.place(this.group);
    const landingFinish = this.worlds[this.world]?.landingDoorMaterial ?? this.carDoorMaterial;
    const inLobby=this.world==='lobby';
    for (const leaf of this.leaves) {
      leaf.material=landingFinish;
      leaf.scale.z=inLobby ? 1-.003/((DOOR.z1-DOOR.z0)/2) : 1;
    }
    // At street level IMG_0215 shows limestone up to the closed leaves.
    // Keep the car-side edge fixed while shortening the exposed steel track.
    const sillWidth=inLobby ? .112 : WALL_T+.08;
    this.sill.scale.x=sillWidth/(WALL_T+.08);
    this.sill.position.x=WALL_X+WALL_T-sillWidth/2;
    if (this._video) this._alignScreen(this._video.obj);
  }

  _alignScreen(obj) {
    this.news.getWorldPosition(obj.position);
    this.news.getWorldQuaternion(obj.quaternion);
    obj.translateZ(0.002);
  }

  _worldPoint(pos) {
    if (this.world === 'office') Object.assign(pos, liftHall.point(pos));
    return pos;
  }

  spot(world = this.world) {
    const point = world === 'office' ? liftHall.point(ELEVATOR_SPOT) : ELEVATOR_SPOT;
    return { id: 'elevator', label: 'Call the elevator', ...point, r: 0.95, act: () => this.call() };
  }

  // ------------------------------------------------------------------ build

  _build() {
    const g = this.group;
    const steel = new THREE.MeshStandardMaterial({ color: '#b8bdc2', metalness: 0.75, roughness: 0.32 });
    const doorMat = this.carDoorMaterial = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.85, roughness: 0.22, map: brushedTexture() });
    // As in the real cars: brushed stainless all round, round rails on standoffs, a grey ceiling
    // ringed with LED strips, the same pale limestone as the lobby underfoot.
    const carWall = new THREE.MeshStandardMaterial({ color: '#cfd1d4', metalness: 0.5, roughness: 0.3, map: brushedTexture() });
    const rail = new THREE.MeshStandardMaterial({ color: '#dfe2e5', metalness: 0.9, roughness: 0.2 });
    const seam = new THREE.MeshStandardMaterial({ color: '#2a2b2d', roughness: 0.6 });
    const floorMat = new THREE.MeshStandardMaterial({ roughness: 0.4, map: stoneTexture() });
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
    // One flat taupe ceiling panel, no fixture in it: the light is the LED ring round its edge.
    box(W, 0.04, D, new THREE.MeshStandardMaterial({ color: '#57524c', roughness: 0.85 }), cx, CAR.h, cz);
    box(0.04, CAR.h, D, carWall, CAR.maxX + 0.02, 0, cz);
    box(W, CAR.h, 0.04, carWall, cx, 0, CAR.minZ - 0.02);
    box(W, CAR.h, 0.04, carWall, cx, 0, CAR.maxZ + 0.02);
    // The front returns either side of the doors and the header over them, inside.
    const rx = CAR.minX + 0.012;
    box(0.024, CAR.h, DOOR.z0 - CAR.minZ, carWall, rx, 0, (CAR.minZ + DOOR.z0) / 2);
    box(0.024, CAR.h, CAR.maxZ - DOOR.z1, carWall, rx, 0, (DOOR.z1 + CAR.maxZ) / 2);
    box(0.024, CAR.h - DOOR.h, DOOR.z1 - DOOR.z0, carWall, rx, DOOR.h, MID_Z);
    // Panel seams: the walls are tall sheets with a joint low down and two up the back.
    for (const y of [0.1, 2.0]) {
      box(0.006, 0.008, D, seam, CAR.maxX - 0.001, y, cz);
      for (const z of [CAR.minZ + 0.001, CAR.maxZ - 0.001]) box(W, 0.008, 0.006, seam, cx, y, z);
    }
    for (const dz of [-0.36, 0.36]) box(0.006, CAR.h, 0.008, seam, CAR.maxX - 0.001, 0, cz + dz);
    for (const z of [CAR.minZ + 0.001, CAR.maxZ - 0.001]) box(0.008, CAR.h, 0.006, seam, cx + 0.2, 0, z);
    // Round stainless rails on standoffs, along the three walls.
    const tube = (len, x, z, alongZ) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, len, 14), rail);
      t.rotation[alongZ ? 'x' : 'z'] = Math.PI / 2;
      t.position.set(x, 0.92, z);
      g.add(t);
      for (const s of [-1, 1]) {
        const o = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.07, 8), rail);
        o.rotation[alongZ ? 'z' : 'x'] = Math.PI / 2;
        const k = s * (len / 2 - 0.12);
        o.position.set(alongZ ? x + 0.035 : x + k, 0.92, alongZ ? z + k : z + (z < cz ? -0.035 : 0.035));
        g.add(o);
      }
    };
    tube(D - 0.4, CAR.maxX - 0.075, cz, true);
    tube(W - 0.5, cx + 0.1, CAR.minZ + 0.075, false);
    tube(W - 0.5, cx + 0.1, CAR.maxZ - 0.075, false);
    // Black grab strips on the returns, either side of the doorway.
    for (const z of [DOOR.z0 - 0.06, DOOR.z1 + 0.06]) box(0.03, 1.1, 0.035, seam, CAR.minX + 0.03, 0.75, z);
    // The light is a ring: one unbroken cool-white LED line in a black reveal where the ceiling
    // meets the walls, all the way round (over the doors too). It washes the top of the steel walls
    // in soft fans and leaves the ceiling itself dark, as in the real car.
    const led = new THREE.MeshBasicMaterial({ color: '#f6f9ff', toneMapped: false });
    const reveal = new THREE.MeshBasicMaterial({ color: '#0b0b0c' });
    const inX0 = CAR.minX + 0.024, inX1 = CAR.maxX, inZ0 = CAR.minZ, inZ1 = CAR.maxZ;
    const ringY = CAR.h - 0.045;
    const ring = (alongZ, at, len) => {
      // LED line tight to the wall, then the black reveal inboard of it.
      const s = alongZ ? -Math.sign(at - cx) : -Math.sign(at - cz); // which way is into the car
      const strip = (w, h, off, y, mat) =>
        alongZ ? box(w, h, len, mat, at + s * off, y, cz) : box(len, h, w, mat, cx, y, at + s * off);
      strip(0.03, 0.028, 0.016, ringY, led);
      strip(0.05, 0.05, 0.055, CAR.h - 0.05, reveal);
    };
    ring(true, inX1, D);
    ring(true, inX0, D);
    ring(false, inZ0, W);
    ring(false, inZ1, W);
    // The fans of light the ring throws down the walls (additive, so the steel shows through).
    const washTex = washTexture();
    const wash = (len, x, z, rotY) => {
      const t = washTex.clone();
      t.repeat.set(Math.max(1, Math.round(len / 0.5)), 1);
      t.needsUpdate = true;
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(len, 0.95),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, opacity: 0.85 }),
      );
      m.position.set(x, ringY - 0.475, z);
      m.rotation.y = rotY;
      g.add(m);
    };
    wash(D, inX1 - 0.003, cz, -Math.PI / 2);
    wash(W - 0.03, cx + 0.012, inZ0 + 0.003, 0);
    wash(W - 0.03, cx + 0.012, inZ1 - 0.003, Math.PI);
    for (const [z0, z1] of [[CAR.minZ, DOOR.z0], [DOOR.z1, CAR.maxZ]]) wash(z1 - z0, inX0 + 0.003, (z0 + z1) / 2, Math.PI / 2);
    // A screen on the front return left of the doors (facing out): the building's news, the weather.
    const tvZ = (DOOR.z1 + 0.06 + CAR.maxZ) / 2;
    const news = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.26), new THREE.MeshBasicMaterial({ map: newsTexture() }));
    news.position.set(CAR.minX + 0.036, 1.55, tvZ);
    news.rotation.y = Math.PI / 2;
    g.add(news);
    this.news = news;
    box(0.01, 0.3, 0.44, seam, CAR.minX + 0.029, 1.4, tvZ);
    // The ring is a big, soft source round the edges, not a bulb over your head: one area light the
    // size of the ceiling, facing down, gives that even light with no hotspot and no hard shading
    // on the rider (and leaves the ceiling dark, as it sits behind it). Still one light; it's
    // dimmed to nothing while the doors are shut and nobody's riding, so it never lights the
    // office through the wall.
    RectAreaLightUniformsLib.init();
    this.light = new THREE.RectAreaLight('#eef2ff', 0, W - 0.08, D - 0.08);
    this.light.position.set(cx, CAR.h - 0.06, cz);
    this.light.rotation.x = -Math.PI / 2;
    this._lightOn = 2.6;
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
    this.sill=box(WALL_T + .08, .01, DOOR.z1 - DOOR.z0, steel, WALL_X + WALL_T/2 - .04, 0, MID_Z);

    // Floor indicators, outside above the doors and inside over them.
    this.indicator = makeIndicator();
    const outside = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2), this.indicator.material);
    outside.position.set(WALL_X - 0.02, DOOR.h + 0.28, MID_Z);
    outside.rotation.y = -Math.PI / 2;
    g.add(outside);
    // Inside, the display sits at the top of the button column, right of the doors facing out.
    const PANEL_Z = DOOR.z0 - 0.3;
    const inside = new THREE.Mesh(new THREE.PlaneGeometry(0.17, 0.075), this.indicator.material);
    // (1.5 mm proud of its dark housing: level with it, the two flicker through each other.)
    inside.position.set(CAR.minX + 0.0445, 1.86, PANEL_Z);
    inside.rotation.y = Math.PI / 2;
    g.add(inside);
    // Call button outside, to the left of the doors.
    const plateMat = new THREE.MeshStandardMaterial({ color: '#9aa0a6', metalness: 0.8, roughness: 0.3 });
    box(0.015, 0.26, 0.12, plateMat, WALL_X - 0.01, 0.97, DOOR.z0 - 0.3);
    this.callButton = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 20), new THREE.MeshBasicMaterial({ color: '#4a4136' }));
    this.callButton.rotation.z = Math.PI / 2;
    this.callButton.position.set(WALL_X - 0.025, 1.1, DOOR.z0 - 0.3);
    g.add(this.callButton);
    // The panel inside: a tall stainless column on the front return right of the doors (facing
    // out), the floor display at its top.
    box(0.02, 1.75, 0.22, plateMat, CAR.minX + 0.03, 0.4, PANEL_Z);
    box(0.004, 0.1, 0.2, seam, CAR.minX + 0.041, 1.81, PANEL_Z);
    this.buttons = {};
    const labels = [['R', 1.32], ['18', 1.22], ['17', 1.12], ['1', 1.0]];
    for (const [label, y] of labels) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 20), new THREE.MeshBasicMaterial({ color: '#4a4136' }));
      b.rotation.z = Math.PI / 2;
      b.position.set(CAR.minX + 0.045, y, PANEL_Z + 0.03);
      g.add(b);
      const tag = new THREE.Mesh(new THREE.PlaneGeometry(0.05, 0.05), new THREE.MeshBasicMaterial({ map: labelTexture(label), transparent: true }));
      tag.position.set(CAR.minX + 0.042, y, PANEL_Z - 0.05);
      tag.rotation.y = Math.PI / 2;
      g.add(tag);
      this.buttons[label] = b;
    }
    this.indicator.set(FLOORS.office, 0);
  }

  /**
   * The lift lobby's east wall, around the elevator's doorway (Floor.js builds the rest of the
   * lobby). The old game-room shell had a wall here too: drop it if it's still there.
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
    const [z0, z1] = [LIFT.minZ - 0.1, LIFT.maxZ + 0.1];
    add(WALL_T, H, DOOR.z0 - z0, wallMat, x, 0, (z0 + DOOR.z0) / 2);
    add(WALL_T, H, z1 - DOOR.z1, wallMat, x, 0, (DOOR.z1 + z1) / 2);
    add(WALL_T, H - DOOR.h, DOOR.z1 - DOOR.z0, wallMat, x, DOOR.h, MID_Z);
    add(0.02, 0.09, DOOR.z0 - z0, baseMat, WALL_X - 0.01, 0, (z0 + DOOR.z0) / 2);
    add(0.02, 0.09, z1 - DOOR.z1, baseMat, WALL_X - 0.01, 0, (DOOR.z1 + z1) / 2);
    // As on the real 17th floor: a deep stainless portal round the doors, the black 17 / E plaque.
    const steel = new THREE.MeshStandardMaterial({ color: '#b9bcbf', metalness: 0.85, roughness: 0.28 });
    for (const z of [DOOR.z0 - 0.08, DOOR.z1 + 0.08]) add(0.08, DOOR.h + 0.16, 0.16, steel, WALL_X - 0.04, 0, z);
    add(0.08, 0.16, DOOR.z1 - DOOR.z0 + 0.32, steel, WALL_X - 0.04, DOOR.h, MID_Z);
    const cv = document.createElement('canvas');
    cv.width = 64;
    cv.height = 112;
    const c = cv.getContext('2d');
    c.fillStyle = '#121214';
    c.fillRect(0, 0, 64, 112);
    c.fillStyle = '#f1f1ee';
    c.font = '30px ui-sans-serif, Helvetica, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('17', 32, 30);
    c.fillRect(14, 56, 36, 2);
    c.fillText('E', 32, 82);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    const plaque = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.2), new THREE.MeshBasicMaterial({ map: t }));
    plaque.position.set(WALL_X - 0.081, 1.55, DOOR.z1 + 0.08);
    plaque.rotation.y = -Math.PI / 2;
    parent.add(plaque);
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
    this._camGoal(new THREE.Vector3(WALL_X - 2.1, 1.75, MID_Z - 1.9), new THREE.Vector3(WALL_X + 1, 1.15, MID_Z), 1.6);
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
    this._startVideo();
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
    const rolling = this._playVideo();
    await this._wait(0.6);
    g.sfx.doorSlide();
    this._doorWant = 0;
    await this._wait(1.15);

    // The ride.
    const stopMusic = rolling ? () => this._stopVideo() : g.sfx.elevatorMusic();
    g.sfx._blip(48, 1.4, { type: 'sine', gain: 0.12, slide: 1.3 }); // the motor taking the weight
    this._shake = 1;
    const dir = up ? 1 : -1;
    this.indicator.set(FLOORS[from], dir);
    await this._wait(0.6);
    // Swap the worlds behind the closed doors.
    this.worlds[from].leave();
    await ready[to];
    this.worlds[to].enter();
    // Preserve car-local positions while switching the displayed floor behind closed doors.
    for (const pos of [w.pos, this._pos, this._look]) {
      if (from === 'office') Object.assign(pos, liftHall.local(pos));
      if (to === 'office') Object.assign(pos, liftHall.point(pos));
    }
    w.yaw += (from === 'office' ? Math.PI / 2 : 0) - (to === 'office' ? Math.PI / 2 : 0);
    this.world = to;
    this._placeCar();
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
    // Out you go. On the 17th floor that's into the lift lobby, facing the elevators across it:
    // turn towards Comfy's doors and reception.
    const office = to === 'office';
    const look = office ? new THREE.Vector3(ELEVATOR_SPOT.x - 0.9, 1.2, MID_Z + 6) : new THREE.Vector3(WALL_X - 6, 1.2, MID_Z - 1);
    // The camera follows you right out, so the doors don't shut with it still in the car.
    this._camGoal(new THREE.Vector3(WALL_X - 0.6, 1.8, MID_Z + (office ? -0.15 : 0.35)), look, 2.3);
    await this._walkTo(w, ELEVATOR_SPOT.x - 0.9, MID_Z, 1.3);
    // Hand the camera back, behind you (swinging round there as you turn, not once you're walking).
    ex.yaw = Math.PI / 2;
    ex.pitch = 0.25;
    if (office) {
      const back = ex.dist * Math.cos(ex.pitch);
      // Zoomed right out, that's above the lift lobby's ceiling: keep under it, as the follow camera does.
      const up = Math.min(1.45 + Math.sin(ex.pitch) * ex.dist, LIFT.ceil - 0.1);
      const local = liftHall.local(w.pos);
      this._camGoal(new THREE.Vector3(local.x, up, local.z - back), new THREE.Vector3(local.x, 1.45, local.z), 0.7);
      // Both the turn and the camera's swing finish before you've control again.
      await Promise.all([this._turnTo(w, 0), this._wait(0.7)]);
    }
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
    this.officeCamRects[0].closed = ELEVATOR_CAM_RECTS[0].closed = !this._busy;
    if (this._video) this._renderVideo();
    // The car's light is on whenever you can see in: doors opening, or you're inside.
    this.light.intensity = this._busy || this.doorT > 0.001 ? this._lightOn : 0;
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
    this._worldPoint(pos);
    this._worldPoint(look);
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
    this._pos.copy(this._worldPoint(pos));
    this._look.copy(this._worldPoint(look));
  }

  _wait(s) {
    return new Promise((res) => {
      let t = 0;
      this._tasks.push((dt) => ((t += dt) >= s ? (res(), true) : false));
    });
  }

  /** Walk the local walker to (x, z) at a stroll. */
  _walkTo(w, x, z, speed = 1.3) {
    ({ x, z } = this._worldPoint({ x, z }));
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
    if (this.world === 'office') yaw -= Math.PI / 2;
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

  /**
   * Start out on another floor, as if you'd ridden there already: no ride, and the doors are
   * shut. Resolves true once that floor is the one showing (it's built first, as for a ride).
   */
  async startOn(to) {
    if (this._busy || to === this.world || !this.worlds[to]) return false;
    this._busy = true;
    try {
      const from = this.world;
      await this.worlds[to].ready?.();
      this.worlds[from].leave();
      this.worlds[to].enter();
      this.world = to;
      this._placeCar();
      this.indicator.set(FLOORS[to], 0);
      return true;
    } finally {
      this._busy = false;
    }
  }

  /** Called back to the match from another floor: home to the office, doors shut. */
  goHome() {
    this._stopVideo();
    if (this.world !== 'office') this.worlds[this.world]?.leave();
    this.world = 'office';
    this._placeCar();
    this.indicator.set(FLOORS.office, 0);
  }

  /**
   * The car's screen plays an official music video while you ride, taking turns through
   * TV_ROTATION (from YouTube, so nothing of them is in this repo). WebGL can't draw a YouTube player, so the player is an iframe laid over the
   * screen in 3D by a CSS3DRenderer, on its own layer between the canvas and the HUD. It starts
   * muted while you pick a floor; pressing the button turns the sound on, quietly.
   */
  _startVideo() {
    // (With the TV left off, as on a phone, the car's screen stays dark too and the ride has its music:
    // a video player is a lot to pull down a thin connection, and to draw over the picture.)
    if (this._video || !navigator.onLine || this.game.tv?.asleep) return;
    const canvas = this.game.renderer.domElement;
    if (!this._css) {
      this._css = new CSS3DRenderer();
      Object.assign(this._css.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
      this._cssScene = new THREE.Scene();
    }
    canvas.after(this._css.domElement);
    const PX = 640, PY = 416; // the screen's 0.4 × 0.26 m, at 1600 px a metre
    this._tvNext = ((this._tvNext ?? -1) + 1) % TV_ROTATION.length;
    const clip = TV_ROTATION[this._tvNext];
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${clip.id}?enablejsapi=1&autoplay=1&mute=1&start=${clip.start}&controls=0&playsinline=1&rel=0&disablekb=1&iv_load_policy=3`;
    frame.allow = 'autoplay; encrypted-media';
    frame.title = 'Elevator TV';
    Object.assign(frame.style, { width: PX + 'px', height: PY + 'px', border: '0', background: '#000', backfaceVisibility: 'hidden' });
    const obj = new CSS3DObject(frame);
    this._alignScreen(obj);
    obj.scale.setScalar(0.4 / PX);
    this._cssScene.add(obj);
    this._video = { frame, obj, clip };
    this._renderVideo();
  }

  /** The button's pressed: back to the clip's start, with the sound on (unless the game's muted). Returns whether it's rolling. */
  _playVideo() {
    if (!this._video) return false;
    const say = (func, args = []) => this._video?.frame.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), '*');
    say('seekTo', [this._video.clip.start, true]);
    // The player may still be loading; these are safe to repeat until it's listening.
    for (const ms of [0, 250, 700, 1500, 2500]) {
      setTimeout(() => {
        if (!this.game.sfx.muted) say('unMute');
        say('setVolume', [TV_VOLUME]);
        say('playVideo');
      }, ms);
    }
    return true;
  }

  _stopVideo() {
    if (!this._video) return;
    this._cssScene.remove(this._video.obj);
    this._video.frame.remove();
    this._video = null;
    this._css?.domElement.remove();
  }

  _renderVideo() {
    const c = this.game.renderer.domElement;
    const w = c.clientWidth, h = c.clientHeight;
    if (this._css.domElement.style.width !== w + 'px' || this._css.domElement.style.height !== h + 'px') this._css.setSize(w, h);
    this._css.render(this._cssScene, this.game.camera);
  }

  _glow(button, on) {
    button.material.color.set(on ? '#ffb347' : '#4a4136');
  }
}

function wrap(a) {
  return Math.atan2(Math.sin(a), Math.cos(a));
}

// ------------------------------------------------------------------ textures

/** The floor display, white on black as in the real cars: set(label, dir) with dir 1 up, -1 down, 0 still. */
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
      x.fillStyle = '#0b0c0e';
      x.fillRect(0, 0, 256, 112);
      x.fillStyle = '#eef2f6';
      x.shadowColor = '#9fb6d0';
      x.shadowBlur = 6;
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

/**
 * One tile of the LED ring's wash down a wall: a bright line along the top that spreads into a
 * soft fan and fades out about two-thirds of the way down. Tiled every half metre or so.
 */
function washTexture() {
  const w = 128, h = 256;
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const x = cv.getContext('2d');
  // The even glow right under the line.
  const top = x.createLinearGradient(0, 0, 0, h);
  top.addColorStop(0, 'rgba(235,242,255,0.9)');
  top.addColorStop(0.08, 'rgba(225,233,255,0.35)');
  top.addColorStop(0.3, 'rgba(220,228,255,0.06)');
  top.addColorStop(1, 'rgba(220,228,255,0)');
  x.fillStyle = top;
  x.fillRect(0, 0, w, h);
  // The fan: an ellipse of light, tall and narrow, hung from the line.
  x.save();
  x.translate(w / 2, 0);
  x.scale(1, 2.4);
  const fan = x.createRadialGradient(0, 0, 0, 0, 0, w * 0.62);
  fan.addColorStop(0, 'rgba(240,245,255,0.8)');
  fan.addColorStop(0.45, 'rgba(230,238,255,0.3)');
  fan.addColorStop(1, 'rgba(230,238,255,0)');
  x.fillStyle = fan;
  x.fillRect(-w / 2, 0, w, h);
  x.restore();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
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

/** Pale limestone, two big tiles across the car, with fine fossil flecks. */
function stoneTexture() {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const x = cv.getContext('2d');
  x.fillStyle = '#ddd5c6';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1400; i++) {
    const v = 180 + Math.random() * 60;
    x.fillStyle = `rgba(${v},${v * 0.96},${v * 0.9},0.5)`;
    x.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1);
  }
  x.fillStyle = 'rgba(150,140,125,0.7)';
  x.fillRect(0, 127, 256, 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** The car's screen: the building's news, the weather, the time. Generic, made up here. */
function newsTexture() {
  const cv = document.createElement('canvas');
  cv.width = 320;
  cv.height = 200;
  const x = cv.getContext('2d');
  const g = x.createLinearGradient(0, 0, 320, 200);
  g.addColorStop(0, '#16366b');
  g.addColorStop(1, '#2b6cb0');
  x.fillStyle = g;
  x.fillRect(0, 0, 320, 200);
  x.fillStyle = '#ffffff';
  x.font = 'bold 26px ui-sans-serif, Helvetica, sans-serif';
  x.fillText('Good afternoon', 16, 40);
  x.font = '17px ui-sans-serif, Helvetica, sans-serif';
  x.fillText('Lobby café open till 5', 16, 72);
  x.fillText('Bike room: level B1', 16, 96);
  x.fillStyle = 'rgba(255,255,255,0.15)';
  x.fillRect(0, 140, 320, 60);
  x.fillStyle = '#ffd36a';
  x.beginPath();
  x.arc(40, 170, 16, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#ffffff';
  x.font = 'bold 24px ui-sans-serif, Helvetica, sans-serif';
  x.fillText('64°  Sunny', 68, 179);
  x.font = '18px ui-monospace, Menlo, monospace';
  x.fillText('3:42 PM', 228, 179);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
