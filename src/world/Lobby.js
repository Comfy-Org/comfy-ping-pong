import * as THREE from 'three';
import { WALL_X, ELEVATOR_CAM_RECTS } from './Elevator.js';
import { Gulls } from './Gulls.js';
import { Seats } from './Seats.js';

/**
 * The ground floor of 201 Spear: the lobby, and out through its glass doors, Spear Street on a
 * sunny afternoon. Like the roof, it shares the game's coordinates with the office (the elevator
 * car is in the same place on every floor) and is swapped in while the elevator's doors are shut.
 *
 * The lobby follows the real one after its renovation: white marble with dark stone bands, a
 * charcoal rug and pale lounge chairs, a white reception desk in front of a wall of black fins.
 * Outside: a red-brick base under a glass canopy, the tan precast tower above, the street.
 *
 *  x -28      -23        -13       -6                    7.5
 *    far walk │  road (2  │ sidewalk │ glass   lobby      │ lifts
 *             │  lanes)   │ + trees  │ doors →  desk      │
 *                                     z -1.1 … 2.2 = the doors (on the elevator's axis)
 */
const RADIUS = 0.26;
const LOBBY = { minX: -6, maxX: WALL_X, minZ: -5.5, maxZ: 6.5, h: 4.6 };
const DOORS = { x: LOBBY.minX, z0: -0.65, z1: 1.75, h: 2.6 };
const DOOR_MID = (DOORS.z0 + DOORS.z1) / 2;
const TOWER = { minZ: -18, maxZ: 22, h: 81 };
const CURB_X = -13;
const ROAD = { minX: -23, maxX: CURB_X };
const FAR_X = -28;
const WALK_Z = 27; // the street is open this far each way (the sidewalks are closed beyond)
const DESK = { x: 0.6, z: -3.1, len: 3.8 };
const RUG = { x: 1.2, z: 3.3, w: 4.4, d: 3.4 };
const LANES = [
  { x: -15.6, dir: 1 },
  { x: -20.4, dir: -1 },
];
const STREET_ZONE = { id: 'street', name: 'Spear St' };
const LOBBY_ZONE = { id: 'lobby', name: 'Lobby' };

export class Lobby {
  constructor(game, explore) {
    this.game = game;
    this.explore = explore;
    this.group = new THREE.Group();
    this.group.name = 'lobby';
    this.group.visible = false;
    this.colliders = [];
    this.spots = [];
    this.rects = [
      { minX: LOBBY.minX + 0.08 + RADIUS, maxX: LOBBY.maxX - RADIUS, minZ: LOBBY.minZ + RADIUS, maxZ: LOBBY.maxZ - RADIUS },
      { minX: LOBBY.minX - 0.6, maxX: LOBBY.minX + 0.6, minZ: DOORS.z0 + RADIUS, maxZ: DOORS.z1 - RADIUS },
      { minX: FAR_X + 0.3 + RADIUS, maxX: LOBBY.minX - 0.08 - RADIUS, minZ: -WALK_Z, maxZ: WALK_Z },
    ];
    this.camRects = [
      { minX: LOBBY.minX + 0.02, maxX: LOBBY.maxX - 0.1, minZ: LOBBY.minZ + 0.1, maxZ: LOBBY.maxZ - 0.1, top: LOBBY.h - 0.15 },
      { minX: FAR_X - 2, maxX: LOBBY.minX - 0.02, minZ: -WALK_Z - 6, maxZ: WALK_Z + 6, top: 30 },
      { minX: LOBBY.minX - 0.6, maxX: LOBBY.minX + 0.6, minZ: DOORS.z0 + 0.05, maxZ: DOORS.z1 - 0.05, top: DOORS.h - 0.1 },
      ...ELEVATOR_CAM_RECTS,
    ];
    this.camBlocks = [];
    this.doorT = 0;
    this._t = 0;
    this._built = null;
    this.active = false;
    game.scene.add(this.group);
  }

  /** Builds it the first time; resolves when it's ready. */
  ready() {
    return (this._built ??= Promise.resolve()
      .then(() => this._build())
      .catch((e) => {
        console.error('lobby', e);
        this._built = null;
      }));
  }

  zoneAt(x) {
    return x < LOBBY.minX ? STREET_ZONE : LOBBY_ZONE;
  }

  surfaceAt(x, z) {
    if (Math.abs(x - RUG.x) < RUG.w / 2 && Math.abs(z - RUG.z) < RUG.d / 2) return 'carpet';
    return 'concrete';
  }

  // ------------------------------------------------------------------ build

  _build() {
    this._lights();
    this._sky();
    this._lobbyShell();
    this._entrance();
    this._reception();
    this._lounge();
    this._elevatorBank();
    this._tower();
    this._street();
    this._streetFurniture();
    this._farSide();
    this._cars();
    this.gulls = new Gulls(this.game, this.group, this._perches, { count: 5, center: new THREE.Vector3(-16, 0, 0), radius: 18 });
    this.group.updateMatrixWorld(true);
    this.seats = new Seats(this.game, this.explore, this._seatProps ?? [], []);
    this.spots.push(...this.seats.spots());
  }

  _box(w, h, d, mat, x, y, z, { cast = true, parent = this.group } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  _lights() {
    const g = this.group;
    this.hemi = new THREE.HemisphereLight('#cfe0f2', '#8a8378', 1.1);
    g.add(this.hemi);
    // Afternoon sun from the west-south-west, over the street and in through the lobby's glass.
    const sun = (this.sun = new THREE.DirectionalLight('#fff1dc', 2.8));
    sun.position.set(-34, 30, -16);
    sun.target.position.set(-10, 0, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 110 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    g.add(sun, sun.target);
    // Inside: warm downlight from the ceiling (no shadows; the sun does those).
    for (const [x, z] of [[-3, 0.5], [1.5, -2.5], [1.5, 3.2], [5.2, 0.5]]) {
      const l = new THREE.PointLight('#fff0dc', 3.2, 9, 1.4);
      l.position.set(x, LOBBY.h - 0.5, z);
      g.add(l);
    }
  }

  _sky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uSun: { value: new THREE.Vector3(-34, 30, -16).normalize() } },
      vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uSun;
        void main() {
          float h = max(vDir.y, 0.0);
          vec3 c = mix(vec3(0.86, 0.90, 0.93), vec3(0.36, 0.58, 0.84), pow(h, 0.55));
          float s = max(dot(normalize(vDir), uSun), 0.0);
          c += vec3(1.0, 0.92, 0.75) * (pow(s, 600.0) * 2.0 + pow(s, 12.0) * 0.18);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 16), mat);
    sky.renderOrder = -1;
    sky.frustumCulled = false;
    this.group.add(sky);
  }

  // ---------------------------------------------------------------- the lobby

  _lobbyShell() {
    const g = this.group;
    const L = LOBBY;
    const W = L.maxX - L.minX;
    const D = L.maxZ - L.minZ;
    const cx = (L.minX + L.maxX) / 2;
    const cz = (L.minZ + L.maxZ) / 2;
    // Marble with dark stone bands running towards the doors.
    const marble = marbleTexture();
    marble.repeat.set(W / 3, D / 3);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: marble, roughness: 0.18, metalness: 0.05 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0, cz);
    floor.receiveShadow = true;
    g.add(floor);
    // Ceiling, solid to the sun so only what comes through the glass lands inside.
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.9, side: THREE.DoubleSide });
    this._box(W + 0.4, 0.3, D + 0.4, ceilMat, cx, L.h, cz);
    // Recessed downlights.
    const spots = [];
    for (let x = L.minX + 1.2; x < L.maxX - 0.6; x += 1.8) for (let z = L.minZ + 1.2; z < L.maxZ - 0.6; z += 1.8) spots.push([x, z]);
    const dl = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ color: '#fff6e6' }), spots.length);
    const m = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    spots.forEach(([x, z], i) => dl.setMatrixAt(i, m.clone().setPosition(x, L.h - 0.005, z)));
    g.add(dl);
    // Walls: north and south plain white, a linear light cove along the top of each.
    const wall = (this._wallMat = new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.85 }));
    this._box(W, L.h, 0.2, wall, cx, 0, L.minZ - 0.1);
    this._box(W, L.h, 0.2, wall, cx, 0, L.maxZ + 0.1);
    const cove = new THREE.MeshBasicMaterial({ color: '#fff3df' });
    for (const z of [L.minZ + 0.02, L.maxZ - 0.02]) this._box(W - 0.4, 0.04, 0.02, cove, cx, L.h - 0.22, z, { cast: false });
    // East wall, round the elevator's doorway (z 0 … 1.1, 2.2 high) — the car sits behind it.
    const ex = WALL_X + 0.1;
    this._box(0.2, L.h, 0 - L.minZ, wall, ex, 0, (L.minZ + 0) / 2);
    this._box(0.2, L.h, L.maxZ - 1.1, wall, ex, 0, (1.1 + L.maxZ) / 2);
    this._box(0.2, L.h - 2.2, 1.1, wall, ex, 2.2, 0.55);
    // Baseboards in dark stone.
    const base = new THREE.MeshStandardMaterial({ color: '#3d3d3f', roughness: 0.4 });
    this._box(W, 0.1, 0.02, base, cx, 0, L.minZ + 0.01, { cast: false });
    this._box(W, 0.1, 0.02, base, cx, 0, L.maxZ - 0.01, { cast: false });
    this.colliders.push({ minX: L.minX - 1, maxX: L.maxX + 1, minZ: L.minZ - 1, maxZ: L.minZ, name: 'wall' });
    this.colliders.push({ minX: L.minX - 1, maxX: L.maxX + 1, minZ: L.maxZ, maxZ: L.maxZ + 1, name: 'wall' });
    // Planters in the corners (the office's potted trees).
    for (const [x, z] of [[-5.2, -4.7], [-5.2, 5.7], [6.7, -4.7], [6.7, 5.7]]) this._prop('potted_tree.glb', x, z, Math.random() * 6, true);
  }

  /** The glass front onto the street, with sliding doors on the elevator's axis. */
  _entrance() {
    const g = this.group;
    const L = LOBBY;
    const glass = (this._glass = new THREE.MeshPhysicalMaterial({ color: '#d6e6ec', roughness: 0.04, metalness: 0, transmission: 0.9, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    const steel = (this._steel = new THREE.MeshStandardMaterial({ color: '#8f969c', metalness: 0.8, roughness: 0.35 }));
    const x = L.minX;
    const pane = (z0, z1, y0, y1) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, y1 - y0, z1 - z0), glass);
      p.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
      g.add(p);
    };
    // Fixed glass either side of the doors, and a transom over them.
    pane(L.minZ, DOORS.z0, 0, L.h);
    pane(DOORS.z1, L.maxZ, 0, L.h);
    pane(DOORS.z0, DOORS.z1, DOORS.h, L.h);
    // Mullions every ~1.5 m, a transom bar, a sill.
    const mull = [L.minZ, DOORS.z0, DOORS.z1, L.maxZ];
    for (let z = L.minZ + 1.55; z < DOORS.z0 - 0.3; z += 1.55) mull.push(z);
    for (let z = DOORS.z1 + 1.55; z < L.maxZ - 0.3; z += 1.55) mull.push(z);
    for (const z of mull) this._box(0.1, L.h, 0.06, steel, x, 0, z);
    this._box(0.1, 0.08, DOORS.z1 - DOORS.z0, steel, x, DOORS.h, DOOR_MID);
    this._box(0.14, 0.03, L.maxZ - L.minZ, steel, x, 0, (L.minZ + L.maxZ) / 2, { cast: false });
    // Two sliding leaves (framed glass) that part when someone walks up.
    const leafW = (DOORS.z1 - DOORS.z0) / 2;
    this._leaves = [-1, 1].map((s) => {
      const leaf = new THREE.Group();
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, DOORS.h - 0.06, leafW - 0.04), glass);
      p.position.y = DOORS.h / 2;
      leaf.add(p);
      for (const dz of [-1, 1]) this._box(0.05, DOORS.h, 0.04, steel, 0, 0, (dz * (leafW - 0.04)) / 2, { parent: leaf });
      for (const y of [0, DOORS.h - 0.06]) this._box(0.05, 0.06, leafW, steel, 0, y, 0, { parent: leaf });
      this._box(0.08, 0.9, 0.025, steel, -0.05, 0.6, -s * (leafW / 2 - 0.12), { parent: leaf }); // pull handle
      leaf.position.set(x - 0.06, 0, DOOR_MID + (s * leafW) / 2);
      leaf.userData.side = s;
      g.add(leaf);
      return leaf;
    });
    // The glass wall blocks walking (except the doorway).
    this.colliders.push({ minX: x - 0.08, maxX: x + 0.08, minZ: L.minZ, maxZ: DOORS.z0, name: 'wall' });
    this.colliders.push({ minX: x - 0.08, maxX: x + 0.08, minZ: DOORS.z1, maxZ: L.maxZ, name: 'wall' });
    // A rug mat inside the doors.
    const mat = new THREE.Mesh(new THREE.PlaneGeometry(1.6, DOORS.z1 - DOORS.z0 + 0.4), new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 1 }));
    mat.rotation.x = -Math.PI / 2;
    mat.position.set(x + 1.0, 0.004, DOOR_MID);
    mat.receiveShadow = true;
    g.add(mat);
  }

  _reception() {
    const g = this.group;
    const { x, z, len } = DESK;
    const white = new THREE.MeshStandardMaterial({ color: '#f1f0ec', roughness: 0.35 });
    const top = new THREE.MeshStandardMaterial({ color: '#fafaf8', roughness: 0.15 });
    // The desk: a white block with a raised transaction ledge facing the doors' axis (north).
    this._box(len, 1.08, 0.5, white, x, 0, z + 0.25);
    this._box(len + 0.06, 0.04, 0.6, top, x, 1.08, z + 0.27);
    this._box(len, 0.76, 0.75, white, x, 0, z - 0.35);
    this._box(len, 0.03, 0.8, top, x, 0.76, z - 0.35);
    // A light strip under the ledge.
    this._box(len - 0.1, 0.015, 0.015, new THREE.MeshBasicMaterial({ color: '#fff4e0' }), x, 1.02, z + 0.56, { cast: false });
    // Monitors and a service bell.
    const black = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.4 });
    for (const dx of [-0.9, 0.9]) {
      this._box(0.5, 0.32, 0.03, black, x + dx, 0.95, z - 0.25);
      this._box(0.06, 0.18, 0.06, black, x + dx, 0.78, z - 0.3);
    }
    const bell = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: '#c9a24a', metalness: 0.9, roughness: 0.25 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.06, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass);
    dome.position.y = 0.012;
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.012, 20), black);
    plate.position.y = 0.006;
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 6), brass);
    knob.position.y = 0.075;
    bell.add(plate, dome, knob);
    bell.position.set(x + 0.3, 1.12, z + 0.4);
    g.add(bell);
    this._bell = knob;
    // Behind it, the wall of black fins with the building's name on a backlit band.
    const finMat = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.45, metalness: 0.2 });
    this._box(6.6, LOBBY.h, 0.06, new THREE.MeshStandardMaterial({ color: '#232326', roughness: 0.7 }), x, 0, LOBBY.minZ + 0.03, { cast: false });
    const n = 44;
    const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, LOBBY.h, 0.14), finMat, n);
    const mm = new THREE.Matrix4();
    for (let i = 0; i < n; i++) fins.setMatrixAt(i, mm.makeTranslation(x - 3.2 + (i / (n - 1)) * 6.4, LOBBY.h / 2, LOBBY.minZ + 0.13));
    fins.castShadow = fins.receiveShadow = true;
    g.add(fins);
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.42), new THREE.MeshBasicMaterial({ map: textTexture('201 SPEAR', '#f4efe4', '#0e0e10', 1024, 166, 104, 18), transparent: true }));
    sign.position.set(x, 2.65, LOBBY.minZ + 0.215);
    g.add(sign);
    this.colliders.push({ minX: x - len / 2 - 0.05, maxX: x + len / 2 + 0.05, minZ: z - 0.75, maxZ: z + 0.55, top: 1.1, name: 'desk' });
    this.colliders.push({ minX: x - 3.3, maxX: x + 3.3, minZ: LOBBY.minZ, maxZ: LOBBY.minZ + 0.22, name: 'wall' });
    this.spots.push({ id: 'reception', label: 'Ring the bell', x: x + 0.3, z: z + 1.05, r: 0.9, act: () => this._ring() });
  }

  _ring() {
    const g = this.game;
    const sfx = g.sfx;
    sfx._partial?.(2637, 0, 1.4, 0.07);
    sfx._partial?.(2637 * 2.4, 0, 0.5, 0.02);
    this._bellT = 0.15;
    const lines = [
      'A note on the desk: “Back in 5 minutes.” It’s been there since 2019.',
      'Ding! Nobody comes. Somewhere, a security guard is very much on break.',
      'You sign the visitor log as “Glary (duck)”. Nobody stops you.',
      'Still nobody. The plant by the door seems to be in charge today.',
    ];
    g.hud.message('Reception', lines[(this._ringN = (this._ringN ?? -1) + 1) % lines.length], 2.6);
    g.emit('spot', { id: 'reception' });
  }

  /** A charcoal rug, pale lounge chairs and a low table, like the real lobby's sitting area. */
  _lounge() {
    const g = this.group;
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(RUG.w, RUG.d), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(RUG.x, 0.005, RUG.z);
    rug.receiveShadow = true;
    g.add(rug);
    const { x, z } = RUG;
    this._seatClone('lounge_chair.glb', x - 1.15, z - 0.45, Math.PI / 2, true);
    this._seatClone('lounge_chair.glb', x - 1.15, z + 0.75, Math.PI / 2, true);
    this._seatClone('lounge_chair.glb', x + 1.15, z - 0.45, -Math.PI / 2, true);
    this._seatClone('lounge_chair.glb', x + 1.15, z + 0.75, -Math.PI / 2, true);
    // The table, with flowers.
    const dark = new THREE.MeshStandardMaterial({ color: '#2b2622', roughness: 0.35 });
    const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.05, 32), dark);
    t.position.set(x, 0.4, z + 0.15);
    t.castShadow = t.receiveShadow = true;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.38, 24), dark);
    leg.position.set(x, 0.19, z + 0.15);
    leg.castShadow = true;
    g.add(t, leg);
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.14, 16), new THREE.MeshStandardMaterial({ color: '#e8e4da', roughness: 0.3 }));
    vase.position.set(x, 0.495, z + 0.15);
    g.add(vase);
    const petals = new THREE.MeshStandardMaterial({ color: '#f29a2e', roughness: 0.6 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.06, 0), petals);
      f.position.set(x + Math.cos(a) * 0.07, 0.6 + (i % 2) * 0.03, z + 0.15 + Math.sin(a) * 0.07);
      g.add(f);
    }
    this.colliders.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.35, maxZ: z + 0.65, top: 0.45, name: 'table' });
    // A building directory by the lifts.
    const dir = new THREE.Mesh(
      new THREE.PlaneGeometry(1.1, 1.5),
      new THREE.MeshBasicMaterial({ map: directoryTexture() })
    );
    dir.position.set(5.3, 1.55, LOBBY.maxZ - 0.005);
    dir.rotation.y = Math.PI;
    g.add(dir);
    this.spots.push({ id: 'directory', label: 'Read the directory', x: 5.3, z: LOBBY.maxZ - 0.9, r: 0.8, act: () => this.game.hud.message('Directory', 'Comfy Org — 17th floor. The roof is “staff only”, which nobody has ever enforced.', 2.8) });
  }

  /** The other lifts in the bank: doors that stay shut, their own buttons and indicators. */
  _elevatorBank() {
    const g = this.group;
    const doorMat = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.85, roughness: 0.25 });
    const steel = this._steel;
    const finMat = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.45, metalness: 0.2 });
    for (const [z0, label] of [[-3.3, '9'], [2.6, '14']]) {
      const z1 = z0 + 1.1;
      const mid = (z0 + z1) / 2;
      for (const s of [-1, 1]) this._box(0.04, 2.2, 0.54, doorMat, WALL_X - 0.02, 0, mid + s * 0.275);
      this._box(0.03, 2.28, 0.06, steel, WALL_X - 0.015, 0, z0 - 0.03);
      this._box(0.03, 2.28, 0.06, steel, WALL_X - 0.015, 0, z1 + 0.03);
      this._box(0.03, 0.08, 1.22, steel, WALL_X - 0.015, 2.2, mid);
      const ind = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.2), new THREE.MeshBasicMaterial({ map: textTexture(label, '#ffae3d', '#120c08', 256, 112, 76, 0) }));
      ind.position.set(WALL_X - 0.02, 2.48, mid);
      ind.rotation.y = -Math.PI / 2;
      g.add(ind);
      // Black fins either side, as on the real lobby's columns.
      for (const dz of [-0.55, 0.55])
        for (let k = 0; k < 4; k++) this._box(0.12, LOBBY.h, 0.04, finMat, WALL_X - 0.06, 0, mid + dz * (1.15 + k * 0.09) + Math.sign(dz) * 0.02, { cast: false });
    }
  }

  // ---------------------------------------------------------------- outside

  /** 201 Spear from the street: a red-brick base, the tan precast tower above. */
  _tower() {
    const g = this.group;
    const x = LOBBY.minX;
    const tan = towerTexture();
    const brick = brickTexture();
    const face = (map, w, h, y0, z0, rw, rh, cast = true) => {
      const t = map.clone();
      t.repeat.set(rw, rh);
      t.needsUpdate = true;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
      m.rotation.y = -Math.PI / 2;
      m.position.set(x - 0.001, y0 + h / 2, z0 + w / 2);
      m.castShadow = cast;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const base = 5.2;
    // Brick either side of the lobby glass, and a brick band above it.
    face(brick, LOBBY.minZ - TOWER.minZ, base, 0, TOWER.minZ, (LOBBY.minZ - TOWER.minZ) / 3, base / 3);
    face(brick, TOWER.maxZ - LOBBY.maxZ, base, 0, LOBBY.maxZ, (TOWER.maxZ - LOBBY.maxZ) / 3, base / 3);
    face(brick, LOBBY.maxZ - LOBBY.minZ, base - LOBBY.h, LOBBY.h, LOBBY.minZ, (LOBBY.maxZ - LOBBY.minZ) / 3, (base - LOBBY.h) / 3);
    // The tower, a 4.4 m floor at a time; one texture tile is 4 bays × 4 floors.
    const W = TOWER.maxZ - TOWER.minZ;
    face(tan, W, TOWER.h - base, base, TOWER.minZ, W / 12, (TOWER.h - base) / 17.6);
    // The tower's ends, going back from the street.
    for (const z of [TOWER.minZ, TOWER.maxZ]) {
      const t = tan.clone();
      t.repeat.set(30 / 12, TOWER.h / 17.6);
      t.needsUpdate = true;
      const side = new THREE.Mesh(new THREE.PlaneGeometry(30, TOWER.h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.85 }));
      side.position.set(x + 15, TOWER.h / 2, z);
      side.rotation.y = z < 0 ? Math.PI : 0;
      side.castShadow = true;
      g.add(side);
    }
    // A dark cornice at the top.
    this._box(0.6, 1.2, W + 0.6, new THREE.MeshStandardMaterial({ color: '#4a3a30', roughness: 0.7 }), x - 0.2, TOWER.h, (TOWER.minZ + TOWER.maxZ) / 2);
    // The glass canopy over the entrance, on steel brackets.
    const glass = this._glass;
    const steel = this._steel;
    const cz0 = DOORS.z0 - 1.6;
    const cz1 = DOORS.z1 + 1.6;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, cz1 - cz0), new THREE.MeshPhysicalMaterial({ color: '#cfe3e8', roughness: 0.1, transmission: 0.8, transparent: true, opacity: 0.35, depthWrite: false }));
    canopy.position.set(x - 1.6, 3.55, (cz0 + cz1) / 2);
    canopy.rotation.z = -0.05;
    g.add(canopy);
    for (let z = cz0 + 0.2; z <= cz1 - 0.1; z += (cz1 - cz0 - 0.4) / 3) {
      const arm = this._box(3.1, 0.08, 0.08, steel, x - 1.55, 3.43, z);
      arm.rotation.z = -0.05;
      // A tie rod from the arm's tip back up to the wall.
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, Math.hypot(2.9, 1.3), 6), steel);
      tie.position.set(x - 1.45, 4.12, z);
      tie.rotation.z = -Math.atan2(2.9, 1.3);
      g.add(tie);
    }
    void glass;
    // Address numerals on the canopy's edge, and up on the brick.
    const num = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.36), new THREE.MeshBasicMaterial({ map: textTexture('201 SPEAR', '#2b2420', '#00000000', 512, 124, 78, 14), transparent: true }));
    num.position.set(x - 0.01, 4.85, DOOR_MID);
    num.rotation.y = -Math.PI / 2;
    g.add(num);
    // Brick planters with trees in the courtyard either side of the entrance.
    const brickMat = new THREE.MeshStandardMaterial({ map: brick.clone(), roughness: 0.9 });
    brickMat.map.repeat.set(1.4, 0.25);
    brickMat.map.needsUpdate = true;
    for (const z of [-11, 12]) {
      this._box(3.6, 0.55, 2.4, brickMat, x - 2.2, 0, z);
      const soil = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 2.2), new THREE.MeshStandardMaterial({ color: '#3c2c20', roughness: 1 }));
      soil.rotation.x = -Math.PI / 2;
      soil.position.set(x - 2.2, 0.53, z);
      g.add(soil);
      this._tree(x - 2.2, z, 5.2, 0.55);
      this.colliders.push({ minX: x - 4, maxX: x - 0.4, minZ: z - 1.2, maxZ: z + 1.2, top: 0.55, name: 'planter' });
      (this._perches ??= []).push({ pos: new THREE.Vector3(x - 4.0, 0.56, z + 0.6), yaw: Math.PI / 2 });
    }
  }

  _street() {
    const g = this.group;
    const Z = 130;
    const flat = (w, d, mat, x, z, y = 0) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, y, z);
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    const pave = pavingTexture();
    const near = pave.clone();
    near.repeat.set((LOBBY.minX - CURB_X) / 1.5, (2 * Z) / 1.5);
    near.needsUpdate = true;
    flat(LOBBY.minX - CURB_X, 2 * Z, new THREE.MeshStandardMaterial({ map: near, roughness: 0.9 }), (LOBBY.minX + CURB_X) / 2, 0);
    const far = pave.clone();
    far.repeat.set((ROAD.minX - FAR_X) / 1.5, (2 * Z) / 1.5);
    far.needsUpdate = true;
    flat(ROAD.minX - FAR_X, 2 * Z, new THREE.MeshStandardMaterial({ map: far, roughness: 0.9 }), (ROAD.minX + FAR_X) / 2, 0);
    const asphalt = asphaltTexture();
    asphalt.repeat.set(2, (2 * Z) / 10);
    flat(ROAD.maxX - ROAD.minX, 2 * Z, new THREE.MeshStandardMaterial({ map: asphalt, roughness: 0.95 }), (ROAD.minX + ROAD.maxX) / 2, 0);
    // Granite curbs (flush: the street is one level here), a gutter line.
    const granite = new THREE.MeshStandardMaterial({ color: '#a8a59e', roughness: 0.7 });
    flat(0.25, 2 * Z, granite, CURB_X - 0.125, 0, 0.004);
    flat(0.25, 2 * Z, granite, ROAD.minX + 0.125, 0, 0.004);
    // Double yellow down the middle; white edge lines; a zebra crossing at the corner.
    const yellow = new THREE.MeshBasicMaterial({ color: '#e5b23a' });
    const white = new THREE.MeshStandardMaterial({ color: '#ecebe6', roughness: 0.8 });
    const mid = (ROAD.minX + ROAD.maxX) / 2;
    flat(0.12, 2 * Z, yellow, mid - 0.12, 0, 0.006);
    flat(0.12, 2 * Z, yellow, mid + 0.12, 0, 0.006);
    for (let k = 0; k < 7; k++) flat(0.6, 3.2, white, ROAD.minX + 0.9 + k * 1.33, 22.8, 0.006);
    for (const z of [21, 24.6]) flat(ROAD.maxX - ROAD.minX - 0.5, 0.2, white, mid, z, 0.006);
    // Manhole covers.
    const iron = new THREE.MeshStandardMaterial({ color: '#3a3836', metalness: 0.6, roughness: 0.6 });
    for (const [x, z] of [[-17, -8], [-21, 12], [-15, 30]]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), iron);
      c.rotation.x = -Math.PI / 2;
      c.position.set(x, 0.007, z);
      g.add(c);
    }
    // The cross street (Howard) beyond the corner.
    const cross = asphalt.clone();
    cross.repeat.set(12, 1);
    cross.needsUpdate = true;
    flat(160, 11, new THREE.MeshStandardMaterial({ map: cross, roughness: 0.95 }), -20, -38, 0.002);
    // The ground beyond everything, under the fog.
    flat(600, 600, new THREE.MeshStandardMaterial({ color: '#8d8a84', roughness: 1 }), 0, 0, -0.02);
    // The sidewalks are closed past the corner: barricades, so the edge of the world has a reason.
    for (const s of [-1, 1]) for (const [x0, x1] of [[CURB_X + 0.4, LOBBY.minX - 0.4], [FAR_X + 0.4, ROAD.minX - 0.4]]) this._barricade((x0 + x1) / 2, s * (WALK_Z + 0.6), x1 - x0);
  }

  /** A row of sawhorse barricades across [x ± w/2] at z. */
  _barricade(x, z, w) {
    const stripe = new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.7 });
    const legMat = new THREE.MeshStandardMaterial({ color: '#d8d8d2', roughness: 0.7 });
    const n = Math.max(1, Math.round(w / 2.2));
    for (let i = 0; i < n; i++) {
      const bx = x - w / 2 + (w / n) * (i + 0.5);
      this._box(1.9, 0.22, 0.04, stripe, bx, 0.82, z);
      for (const dx of [-0.8, 0.8]) this._box(0.05, 1.05, 0.45, legMat, bx + dx, 0, z);
    }
  }

  _tree(x, z, h = 6, y0 = 0) {
    const g = this.group;
    const bark = (this._bark ??= new THREE.MeshStandardMaterial({ color: '#5b4636', roughness: 0.95 }));
    const leaf = (this._leaf ??= new THREE.MeshStandardMaterial({ color: '#5f8a4a', roughness: 0.9, flatShading: true }));
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, h * 0.55, 8), bark);
    trunk.position.set(x, y0 + h * 0.275, z);
    trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const r = h * (0.13 + Math.random() * 0.07);
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), leaf);
      const a = (i / 6) * Math.PI * 2;
      b.position.set(x + Math.cos(a) * h * 0.12, y0 + h * (0.62 + Math.random() * 0.18), z + Math.sin(a) * h * 0.12);
      b.castShadow = true;
      b.receiveShadow = true;
      g.add(b);
    }
  }

  _streetFurniture() {
    const g = this.group;
    const sx = CURB_X + 0.8; // the furniture line, just in from the curb
    const grate = new THREE.MeshStandardMaterial({ color: '#2a2928', metalness: 0.5, roughness: 0.7 });
    // Street trees in grates.
    for (const z of [-21, -9, 9, 19]) {
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.2), grate);
      w.rotation.x = -Math.PI / 2;
      w.position.set(sx, 0.005, z);
      g.add(w);
      this._tree(sx, z, 6.5);
      this.colliders.push({ minX: sx - 0.18, maxX: sx + 0.18, minZ: z - 0.18, maxZ: z + 0.18, name: 'tree' });
    }
    // Streetlights (with a gull or two on their arms) and street signs on the corner one.
    const pole = new THREE.MeshStandardMaterial({ color: '#3d4247', metalness: 0.6, roughness: 0.5 });
    const lampMat = new THREE.MeshStandardMaterial({ color: '#f0ead8', emissive: '#fff1c8', emissiveIntensity: 0.15 });
    for (const [x, z, dir] of [[sx, -15, -1], [sx, 3.6, -1], [sx, 25, -1], [FAR_X + 0.8, -6, 1], [FAR_X + 0.8, 14, 1]]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 7, 10), pole);
      p.position.set(x, 3.5, z);
      p.castShadow = true;
      g.add(p);
      const arm = this._box(1.8, 0.07, 0.07, pole, x + dir * 0.9, 6.85, z);
      void arm;
      const head = this._box(0.6, 0.14, 0.3, lampMat, x + dir * 1.7, 6.72, z, { cast: false });
      void head;
      this.colliders.push({ minX: x - 0.12, maxX: x + 0.12, minZ: z - 0.12, maxZ: z + 0.12, name: 'pole' });
      (this._perches ??= []).push({ pos: new THREE.Vector3(x + dir * 1.1, 6.89, z), yaw: dir > 0 ? Math.PI / 2 : -Math.PI / 2 });
    }
    for (const [txt, ry, y] of [['SPEAR ST', Math.PI / 2, 3.1], ['HOWARD ST', 0, 3.4]]) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.26), new THREE.MeshBasicMaterial({ map: textTexture(txt, '#ffffff', '#1f6b3a', 512, 110, 64, 6), side: THREE.DoubleSide }));
      s.position.set(sx + (ry === 0 ? 0.6 : 0), y, 25 + (ry === 0 ? 0 : 0.6));
      s.rotation.y = ry;
      g.add(s);
    }
    // A bench (gulls like it), a bin, a hydrant, a bike rack, a newspaper box.
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5537', roughness: 0.8 });
    const black = new THREE.MeshStandardMaterial({ color: '#25272a', roughness: 0.5, metalness: 0.4 });
    const bz = -3.2;
    for (let k = 0; k < 3; k++) this._box(0.12, 0.04, 1.8, wood, sx - 0.2 + k * 0.15, 0.44, bz);
    this._box(0.04, 0.4, 1.8, wood, sx + 0.18, 0.5, bz);
    for (const dz of [-0.75, 0.75]) this._box(0.48, 0.44, 0.06, black, sx, 0, bz + dz);
    this.colliders.push({ minX: sx - 0.3, maxX: sx + 0.25, minZ: bz - 0.95, maxZ: bz + 0.95, top: 0.5, name: 'bench' });
    this._perches.push({ pos: new THREE.Vector3(sx + 0.18, 0.92, bz + 0.5), yaw: -Math.PI / 2 }, { pos: new THREE.Vector3(sx + 0.18, 0.92, bz - 0.6), yaw: -Math.PI / 2 });
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.95, 16), new THREE.MeshStandardMaterial({ color: '#2f4f3e', roughness: 0.6 }));
    bin.position.set(sx, 0.475, -6.2);
    bin.castShadow = true;
    g.add(bin);
    this.colliders.push({ minX: sx - 0.3, maxX: sx + 0.3, minZ: -6.5, maxZ: -5.9, name: 'bin' });
    // SF hydrants are white, with a coloured bonnet.
    const hyd = new THREE.Group();
    const hw = new THREE.MeshStandardMaterial({ color: '#efefe9', roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.62, 14), hw);
    body.position.y = 0.31;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f6fcf', roughness: 0.5 }));
    cap.position.y = 0.62;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10), hw);
    noz.rotation.z = Math.PI / 2;
    noz.position.y = 0.42;
    hyd.add(body, cap, noz);
    hyd.traverse((o) => (o.castShadow = true));
    hyd.position.set(sx - 0.1, 0, 14);
    g.add(hyd);
    this.colliders.push({ minX: sx - 0.35, maxX: sx + 0.15, minZ: 13.8, maxZ: 14.2, name: 'hydrant' });
    for (let k = 0; k < 4; k++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 8, 20, Math.PI), black);
      loop.position.set(LOBBY.minX - 1.4 - k * 0.9, 0, -15.5);
      loop.castShadow = true;
      g.add(loop);
    }
    this.colliders.push({ minX: LOBBY.minX - 4.4, maxX: LOBBY.minX - 1.0, minZ: -15.6, maxZ: -15.4, top: 0.4, name: 'bikerack' });
    const news = this._box(0.5, 1.05, 0.45, new THREE.MeshStandardMaterial({ color: '#c33a2e', roughness: 0.5 }), sx, 0, 6.4);
    void news;
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.3), new THREE.MeshBasicMaterial({ map: textTexture('NEWS', '#1a1a1a', '#f3efe4', 256, 200, 70, 0) }));
    pane.position.set(sx - 0.255, 0.75, 6.4);
    pane.rotation.y = -Math.PI / 2;
    g.add(pane);
    this.colliders.push({ minX: sx - 0.25, maxX: sx + 0.25, minZ: 6.17, maxZ: 6.63, name: 'newsbox' });
    this.spots.push({ id: 'news', label: 'Read the headline', x: sx - 0.85, z: 6.4, r: 0.75, act: () => this._news() });
  }

  _news() {
    const lines = [
      'LOCAL DUCK PLUSH NAMED EMPLOYEE OF THE MONTH',
      'FOG EXPECTED, FOG ARRIVES, FOG STAYS',
      'PING PONG RIVALRY ON 17TH FLOOR “GETTING OUT OF HAND,” SAYS NEIGHBOUR',
      'GULLS DENY ROLE IN FRY THEFTS',
    ];
    this.game.hud.message('The Daily Spear', lines[(this._newsN = (this._newsN ?? -1) + 1) % lines.length], 2.8);
    this.game.emit('spot', { id: 'news' });
  }

  /** The buildings across the street and down the block. */
  _farSide() {
    const g = this.group;
    const looks = [
      { tex: curtainTexture(), tile: [9, 12], color: '#ffffff' },
      { tex: towerTexture('#c9c1b2', '#4f5963'), tile: [12, 17.6], color: '#ffffff' },
      { tex: brickWindowsTexture(), tile: [9, 12], color: '#ffffff' },
      { tex: towerTexture('#9aa3a8', '#30383f'), tile: [12, 17.6], color: '#ffffff' },
    ];
    const shops = ['CAFÉ', 'DELI', 'FLOWERS', 'DRY CLEAN', 'PHARMACY', 'BAKERY', 'BIKES', 'NOODLES', 'BOOKS', 'YOGA'];
    let si = 0;
    const building = (x0, z0, w, d, h, look, faceX) => {
      // One box per building; its street face gets windows and a shopfront band with a sign.
      const mats = [0, 1, 2, 3, 4, 5].map((i) => {
        const t = look.tex.clone();
        const across = i < 2 ? d : w;
        t.repeat.set(across / look.tile[0], h / look.tile[1]);
        t.needsUpdate = true;
        return new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 });
      });
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats);
      b.position.set(x0 + w / 2, h / 2, z0 + d / 2);
      b.castShadow = true;
      b.receiveShadow = true;
      g.add(b);
      if (faceX === undefined) return;
      // Shopfront: a dark glazed band with a lit sign.
      const shop = (this._shopTex ??= shopfrontTexture()).clone();
      shop.repeat.set(Math.max(1, Math.round((d - 0.6) / 3.2)), 1);
      shop.needsUpdate = true;
      const front = new THREE.Mesh(new THREE.PlaneGeometry(d - 0.6, 3.4), new THREE.MeshStandardMaterial({ map: shop, roughness: 0.25, metalness: 0.1, emissive: '#ffffff', emissiveMap: shop, emissiveIntensity: 0.25 }));
      const dir = faceX > x0 + w / 2 ? 1 : -1;
      front.position.set(faceX + dir * 0.02, 1.7, z0 + d / 2);
      front.rotation.y = (dir * Math.PI) / 2;
      g.add(front);
      const name = shops[si++ % shops.length];
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(d - 1, 3.6), 0.6), new THREE.MeshBasicMaterial({ map: textTexture(name, '#fff7e8', ['#8c2f39', '#2f5d8c', '#3b6e4f', '#6a4c93'][si % 4], 512, 86, 54, 4) }));
      sign.position.set(faceX + dir * 0.04, 3.85, z0 + d / 2);
      sign.rotation.y = (dir * Math.PI) / 2;
      g.add(sign);
    };
    // Across Spear St (their fronts face east, at FAR_X).
    let z = -130;
    let k = 0;
    while (z < 130) {
      let d = 14 + ((k * 7) % 11);
      // Leave a gap for Howard St (z -43 … -32).
      if (z + d > -43 && z < -32) {
        if (-43 - z >= 6) d = -43 - z;
        else {
          z = -32;
          continue;
        }
      }
      const h = 14 + ((k * 23) % 50);
      building(FAR_X - 22, z, 22, d - 0.4, h, looks[k % looks.length], FAR_X);
      z += d;
      k++;
    }
    // Our side, up and down the block from 201 Spear.
    for (const [z0, z1] of [[-130, -43], [TOWER.maxZ + 0.5, 130]]) {
      let zz = z0;
      while (zz < z1 - 6) {
        const d = Math.min(z1 - zz, 16 + ((k * 5) % 9));
        const h = 18 + ((k * 31) % 46);
        building(LOBBY.minX, zz, 30, d - 0.4, h, looks[(k + 1) % looks.length], LOBBY.minX);
        zz += d;
        k++;
      }
    }
    // Between the tower and Howard St: a low pavilion so the corner isn't empty.
    building(LOBBY.minX, -32, 30, TOWER.minZ - -32, 7, looks[2]);
    // A bay of skyline far behind, in the haze.
    for (let i = 0; i < 18; i++) {
      const a = -1.2 + (i / 17) * 2.4;
      const r = 150 + (i % 4) * 25;
      const h = 40 + ((i * 37) % 90);
      building(-60 - Math.cos(a) * r, Math.sin(a) * r * 1.4, 24, 24, h, looks[i % looks.length]);
    }
  }

  _cars() {
    const g = this.group;
    const colors = ['#c8ccd0', '#1e2a3a', '#8c1d20', '#f2f2ee', '#2d2f33', '#3d6b8f', '#d9b13b'];
    this._carList = [];
    const glass = new THREE.MeshStandardMaterial({ color: '#1c252c', roughness: 0.1, metalness: 0.6 });
    const tyre = new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 });
    const tail = new THREE.MeshBasicMaterial({ color: '#c3121c' });
    const head = new THREE.MeshBasicMaterial({ color: '#fff7e0' });
    const wheelGeo = new THREE.CylinderGeometry(0.33, 0.33, 0.22, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const lane = LANES[i % 2];
      const car = new THREE.Group();
      const body = new THREE.MeshStandardMaterial({ color: colors[i % colors.length], metalness: 0.55, roughness: 0.32 });
      const len = 4.2 + (i % 3) * 0.3;
      this._box(1.8, 0.7, len, body, 0, 0.3, 0, { parent: car });
      this._box(1.62, 0.55, len * 0.5, glass, 0, 1.0, -len * 0.04, { parent: car });
      this._box(1.64, 0.06, len * 0.46, body, 0, 1.55, -len * 0.04, { parent: car });
      for (const sx of [-0.8, 0.8])
        for (const sz of [-1, 1]) {
          const w = new THREE.Mesh(wheelGeo, tyre);
          w.position.set(sx, 0.33, sz * len * 0.33);
          w.castShadow = true;
          car.add(w);
        }
      for (const sx of [-0.6, 0.6]) {
        this._box(0.32, 0.12, 0.02, head, sx, 0.72, len / 2 + 0.01, { parent: car, cast: false });
        this._box(0.32, 0.12, 0.02, tail, sx, 0.72, -len / 2 - 0.01, { parent: car, cast: false });
      }
      car.rotation.y = lane.dir > 0 ? 0 : Math.PI;
      car.position.set(lane.x, 0, -120 + ((i * 83) % 240));
      g.add(car);
      this._carList.push({ car, lane, len, speed: 9, max: 8 + (i % 3) * 1.5, honked: 0 });
    }
  }

  _prop(file, x, z, rot, solid) {
    const src = this.game.arena.props?.find((p) => p.file === file);
    if (!src) return null;
    const obj = src.obj.clone(true);
    obj.position.set(x, src.obj.position.y, z);
    obj.rotation.set(0, rot, 0);
    this.group.add(obj);
    obj.updateMatrixWorld(true);
    if (solid) {
      const b = new THREE.Box3().setFromObject(obj);
      this.colliders.push({ minX: b.min.x, maxX: b.max.x, minZ: b.min.z, maxZ: b.max.z, top: b.max.y, name: file.replace('.glb', '') });
    }
    return obj;
  }

  /** A sittable clone of one of the office's seats; `pale` re-covers its fabric in off-white. */
  _seatClone(file, x, z, rot, pale = false) {
    const obj = this._prop(file, x, z, rot, true);
    if (!obj) return;
    if (pale) {
      obj.traverse((o) => {
        if (!o.isMesh) return;
        const mats = Array.isArray(o.material) ? o.material : [o.material];
        const out = mats.map((m) => {
          const c = m.color;
          if (!c || c.r + c.g + c.b < 0.25 || m.metalness > 0.5) return m; // legs, frames
          const n = m.clone();
          n.color.set('#e9e6df');
          if (n.map) n.map = null;
          n.needsUpdate = true;
          return n;
        });
        o.material = Array.isArray(o.material) ? out : out[0];
      });
    }
    (this._seatProps ??= []).push({ file, obj });
  }

  // ------------------------------------------------------------------ in and out

  /** Swap whatever's showing out and the ground floor in (the elevator's doors are shut). */
  enter() {
    const g = this.game;
    const ex = this.explore;
    const me = g.players[g.localSide];
    const keep = new Set([this.group, ex.elevator?.group, me.root, me.paddle.group, me.arm]);
    this._hidden = g.scene.children.filter((c) => c.visible && !keep.has(c));
    for (const c of this._hidden) c.visible = false;
    this.group.visible = true;
    this._fog = g.scene.fog;
    this._bg = g.scene.background;
    g.scene.fog = new THREE.Fog('#d3dde4', 45, 260);
    g.scene.background = new THREE.Color('#cfdbe4');
    this._office = { colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats };
    Object.assign(ex, { colliders: this.colliders, rects: this.rects, camRects: this.camRects, camBlocks: this.camBlocks, spots: [...this.spots, ex.elevator.spot()], seats: this.seats });
    ex.world = 'lobby';
    ex.zoneAt = (x, z) => this.zoneAt(x, z);
    ex.surfaceAt = (x, z) => this.surfaceAt(x, z);
    ex.zone = 'lobby';
    this.active = true;
    this._city = g.sfx.city?.();
    this._cityK = 0;
  }

  leave() {
    const g = this.game;
    const ex = this.explore;
    for (const c of this._hidden ?? []) c.visible = true;
    this._hidden = null;
    this.group.visible = false;
    g.scene.fog = this._fog;
    g.scene.background = this._bg;
    if (this._office) Object.assign(ex, this._office);
    ex.world = 'office';
    ex.zoneAt = null;
    ex.surfaceAt = null;
    ex.zone = 'elevator';
    this.active = false;
    this._city?.stop();
    this._city = null;
  }

  // ------------------------------------------------------------------ per frame

  update(dt) {
    if (!this.active) return;
    const g = this.game;
    const me = g.players[g.localSide];
    const pos = me.walk?.pos;
    this._t += dt;
    // The glass doors part for anyone close (a little before you reach them).
    const near = g.players.some((p) => {
      const q = p.walk?.pos;
      return q && Math.abs(q.x - DOORS.x) < 2.4 && q.z > DOORS.z0 - 1.2 && q.z < DOORS.z1 + 1.2;
    });
    const want = near ? 1 : 0;
    if (want !== this._doorWant) {
      this._doorWant = want;
      g.sfx._noise?.(0.7, { gain: 0.025, freq: 380, q: 0.6 });
    }
    this.doorT += Math.sign(want - this.doorT) * Math.min(Math.abs(want - this.doorT), dt / 0.55);
    const e = this.doorT * this.doorT * (3 - 2 * this.doorT);
    const leafW = (DOORS.z1 - DOORS.z0) / 2;
    for (const l of this._leaves) l.position.z = DOOR_MID + (l.userData.side * leafW) / 2 + l.userData.side * leafW * 0.95 * e;
    // Traffic: each car keeps its lane, slows behind the one in front, stops for people.
    for (const c of this._carList) {
      const p = c.car.position;
      const d = c.lane.dir;
      let gap = Infinity;
      for (const o of this._carList) {
        if (o === c || o.lane !== c.lane) continue;
        const ahead = (o.car.position.z - p.z) * d;
        if (ahead > 0) gap = Math.min(gap, ahead - (o.len + c.len) / 2);
      }
      let person = Infinity;
      for (const pl of g.players) {
        const q = pl.walk?.pos;
        if (!q || Math.abs(q.x - c.lane.x) > 1.6) continue;
        const ahead = (q.z - p.z) * d - c.len / 2;
        if (ahead > -0.5) person = Math.min(person, ahead);
      }
      const stop = Math.min(gap - 2.5, person - 1.5);
      const target = stop < 0 ? 0 : Math.min(c.max, stop * 1.2);
      c.speed += (target - c.speed) * Math.min(1, dt * (target < c.speed ? 4 : 1.2));
      if (person < 6 && c.speed < 1 && this._t - c.honked > 4) {
        c.honked = this._t;
        g.sfx.honk?.();
      }
      p.z += d * c.speed * dt;
      if (p.z > 135) p.z -= 270;
      if (p.z < -135) p.z += 270;
      for (const w of c.car.children) if (w.geometry?.type === 'CylinderGeometry') w.rotation.x += (c.speed * dt) / 0.33;
      // A whoosh as one goes by close to you.
      if (pos) {
        const dz = Math.abs(p.z - pos.z);
        const close = dz < 3 && Math.abs(p.x - pos.x) < 9 && c.speed > 4;
        if (close && !c.passing) g.sfx._noise?.(0.9, { gain: 0.05 * Math.min(1, c.speed / 8), freq: 700, q: 0.5 });
        c.passing = close;
      }
    }
    // Ringing bell knob dips.
    if (this._bell) {
      this._bellT = Math.max(0, (this._bellT ?? 0) - dt);
      this._bell.position.y = this._bellT > 0 ? 0.066 : 0.075;
    }
    // The city's hum: loud outside, through the glass when you're in.
    if (pos && this._city) {
      const outside = pos.x < LOBBY.minX ? 1 : this.doorT > 0.3 ? 0.55 : 0.2;
      this._cityK += (outside - this._cityK) * Math.min(1, dt * 2);
      this._city.set(this._cityK);
    }
    this.gulls?.update(dt, pos, g.camera.position);
    if (pos && !this._outside && pos.x < LOBBY.minX - 1.5) {
      this._outside = true;
      g.emit('streetFirstSteps');
    }
  }
}

// ------------------------------------------------------------------ textures

function canvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/** One 3 m tile of the lobby floor: white marble slabs, a dark stone band along x. */
function marbleTexture() {
  const [c, x] = canvas(512);
  x.fillStyle = '#ecebe6';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    x.strokeStyle = `rgba(150,150,155,${0.05 + Math.random() * 0.12})`;
    x.lineWidth = 0.6 + Math.random() * 1.6;
    x.beginPath();
    let px = Math.random() * 512;
    let py = Math.random() * 512;
    x.moveTo(px, py);
    for (let k = 0; k < 6; k++) {
      px += (Math.random() - 0.3) * 90;
      py += (Math.random() - 0.5) * 60;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  // Slab joints every 0.75 m.
  x.fillStyle = 'rgba(160,158,150,0.5)';
  for (let k = 0; k < 512; k += 128) {
    x.fillRect(k, 0, 1.5, 512);
    x.fillRect(0, k, 512, 1.5);
  }
  // The band (dark grey stone, ~0.4 m).
  x.fillStyle = '#4a4a4d';
  x.fillRect(0, 440, 512, 66);
  for (let i = 0; i < 300; i++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.06})`;
    x.fillRect(Math.random() * 512, 440 + Math.random() * 66, 2, 2);
  }
  const t = tex(c);
  t.rotation = 0;
  return t;
}

function rugTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#2c2c30';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 8)
    for (let j = 0; j < 256; j += 8) {
      x.fillStyle = (i + j) % 16 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)';
      x.fillRect(i, j, 8, 8);
    }
  x.strokeStyle = '#4a4a50';
  x.lineWidth = 6;
  x.strokeRect(10, 10, 236, 236);
  return tex(c, false);
}

function directoryTexture() {
  const [c, x] = canvas(256, 350);
  x.fillStyle = '#17181a';
  x.fillRect(0, 0, 256, 350);
  x.fillStyle = '#e9e4da';
  x.font = '700 22px ui-sans-serif, Helvetica, Arial, sans-serif';
  x.textAlign = 'center';
  x.fillText('201 SPEAR', 128, 36);
  x.fillRect(40, 48, 176, 2);
  x.font = '15px ui-sans-serif, Helvetica, Arial, sans-serif';
  x.textAlign = 'left';
  const rows = [['R', 'Roof deck'], ['18', 'Suite 1800'], ['17', 'Comfy Org'], ['12–16', 'Tenants'], ['2–11', 'Tenants'], ['1', 'Lobby · Reception'], ['B', 'Parking · Bikes']];
  rows.forEach(([f, n], i) => {
    const y = 84 + i * 36;
    x.fillStyle = f === '17' ? '#ffb347' : '#e9e4da';
    x.fillText(f, 26, y);
    x.fillText(n, 86, y);
  });
  return tex(c, false);
}

/** The tower's precast facade: tan panels and punched windows (one tile = 4 bays × 4 floors). */
function towerTexture(panel = '#c98b5e', glass = '#3f4a52') {
  const [c, x] = canvas(256);
  x.fillStyle = panel;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const u = i * 64;
      const v = j * 64;
      x.fillStyle = 'rgba(0,0,0,0.18)';
      x.fillRect(u + 8, v + 14, 48, 38);
      x.fillStyle = glass;
      x.fillRect(u + 10, v + 16, 44, 34);
      x.fillStyle = 'rgba(180,200,215,0.35)';
      x.fillRect(u + 10, v + 16, 44, 9);
      x.fillStyle = 'rgba(255,255,255,0.12)';
      x.fillRect(u + 6, v + 52, 52, 3);
    }
  return tex(c);
}

function brickTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#b9aea2';
  x.fillRect(0, 0, 256, 256);
  const rows = 32;
  const h = 256 / rows;
  for (let r = 0; r < rows; r++)
    for (let u = (r % 2) * -16; u < 256; u += 32) {
      x.fillStyle = `hsl(${8 + Math.random() * 10}, ${45 + Math.random() * 15}%, ${30 + Math.random() * 10}%)`;
      x.fillRect(u + 1, r * h + 1, 30, h - 2);
    }
  return tex(c);
}

function brickWindowsTexture() {
  const [c, x] = canvas(256);
  const b = brickTexture().image;
  x.drawImage(b, 0, 0);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 4; j++) {
      x.fillStyle = '#e8e2d6';
      x.fillRect(i * 85 + 18, j * 64 + 10, 50, 44);
      x.fillStyle = '#3c4650';
      x.fillRect(i * 85 + 22, j * 64 + 14, 42, 36);
      x.fillStyle = '#e8e2d6';
      x.fillRect(i * 85 + 41, j * 64 + 14, 4, 36);
    }
  return tex(c);
}

function curtainTexture() {
  const [c, x] = canvas(256);
  const grad = x.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#6f8ea3');
  grad.addColorStop(1, '#45606f');
  x.fillStyle = grad;
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 8; j++) {
      x.fillStyle = `rgba(${200 + Math.random() * 55},${220 + Math.random() * 35},255,${Math.random() * 0.12})`;
      x.fillRect(i * 43, j * 32, 43, 32);
    }
  x.fillStyle = '#2d3a42';
  for (let i = 0; i <= 256; i += 43) x.fillRect(i, 0, 3, 256);
  for (let j = 0; j <= 256; j += 32) x.fillRect(0, j, 256, 4);
  return tex(c);
}

/** A shop window: dark frames, glass with a warm-lit interior showing through, a door on one side. */
function shopfrontTexture() {
  const [c, x] = canvas(256, 272);
  const grad = x.createLinearGradient(0, 0, 0, 272);
  grad.addColorStop(0, '#8b9aa3');
  grad.addColorStop(0.55, '#c9b89a');
  grad.addColorStop(1, '#6d6152');
  x.fillStyle = grad;
  x.fillRect(0, 0, 256, 272);
  // Shelves and things inside.
  for (let i = 0; i < 14; i++) {
    x.fillStyle = `hsla(${Math.random() * 360}, 35%, ${35 + Math.random() * 25}%, 0.55)`;
    x.fillRect(20 + Math.random() * 200, 120 + Math.random() * 110, 10 + Math.random() * 30, 12 + Math.random() * 30);
  }
  x.fillStyle = 'rgba(255,255,255,0.18)';
  x.beginPath();
  x.moveTo(0, 0);
  x.lineTo(90, 0);
  x.lineTo(20, 272);
  x.lineTo(0, 272);
  x.fill();
  x.fillStyle = '#26282b';
  x.fillRect(0, 0, 256, 10);
  x.fillRect(0, 252, 256, 20);
  x.fillRect(0, 0, 8, 272);
  x.fillRect(176, 0, 8, 272);
  x.fillRect(248, 0, 8, 272);
  x.fillRect(184, 80, 64, 6);
  return tex(c);
}

function pavingTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#bdb8ae';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++) {
    const v = 150 + Math.random() * 60;
    x.fillStyle = `rgba(${v},${v - 3},${v - 8},0.35)`;
    x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  x.fillStyle = 'rgba(90,86,80,0.6)';
  x.fillRect(0, 0, 256, 2);
  x.fillRect(0, 0, 2, 256);
  return tex(c);
}

function asphaltTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#4a4b4d';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    const v = 50 + Math.random() * 60;
    x.fillStyle = `rgba(${v},${v},${v + 2},0.5)`;
    x.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  for (let i = 0; i < 6; i++) {
    x.strokeStyle = 'rgba(20,20,20,0.35)';
    x.lineWidth = 1.2;
    x.beginPath();
    x.moveTo(Math.random() * 256, Math.random() * 256);
    x.lineTo(Math.random() * 256, Math.random() * 256);
    x.stroke();
  }
  return tex(c);
}

function stripeTexture() {
  const [c, x] = canvas(256, 32);
  for (let u = -32; u < 288; u += 32) {
    x.fillStyle = '#f2f2ee';
    x.fillRect(u, 0, 32, 32);
    x.fillStyle = '#ef6a12';
    x.beginPath();
    x.moveTo(u, 32);
    x.lineTo(u + 16, 0);
    x.lineTo(u + 32, 0);
    x.lineTo(u + 16, 32);
    x.fill();
  }
  return tex(c, false);
}

function textTexture(text, fg, bg, w, h, size, spacing = 0) {
  const [c, x] = canvas(w, h);
  if (bg && bg !== '#00000000') {
    x.fillStyle = bg;
    x.fillRect(0, 0, w, h);
  }
  x.fillStyle = fg;
  x.font = `700 ${size}px ui-sans-serif, Helvetica, Arial, sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  if ('letterSpacing' in x) x.letterSpacing = `${spacing}px`;
  x.fillText(text, w / 2, h / 2 + 3);
  return tex(c, false);
}
