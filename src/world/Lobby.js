import * as THREE from 'three';
import { WALL_X, ELEVATOR_CAM_RECTS } from './Elevator.js';
import { Gulls } from './Gulls.js';
import { Seats } from './Seats.js';
import { withInteriors } from './interiorWindows.js';

/**
 * The ground floor of 201 Spear: the lobby, and out through its glass doors, the corner of Spear
 * and Howard on a sunny afternoon. Like the roof, it shares the game's coordinates with the office
 * (the elevator car is in the same place on every floor) and is swapped in while the elevator's
 * doors are shut.
 *
 * The lobby follows the real one after its renovation: white marble with dark stone bands, a
 * charcoal rug and pale lounge chairs, a white reception desk in front of a wall of black fins.
 *
 * Outside is the real block, laid out from OpenStreetMap (public/assets/view/street.json, made by
 * scripts/fetch-street.mjs; © OpenStreetMap contributors, ODbL) in the same frame as the roof's
 * bay view: game −z is compass bearing 44°, +x is 134°, 1 unit = 1 m. Every building stands on
 * its real footprint at its real height; how each one looks (201 Spear's red-brown brick bays
 * over a brick-and-glass ground floor, the Folger building's arches across Spear, the white
 * bands of the Rincon towers across Howard) follows Google Street View, redrawn here.
 *
 *            Folger bldg (brick)            z 35
 *   ─────────────── far sidewalk ────────── z 30
 *   Spear St (one way, +x) ── 2 lanes, bike lane, parking both sides
 *   ─────────────── sidewalk, trees ─────── z 15
 *   Howard │ corner │ 201 Spear: café │ lobby glass, doors under the canopy │ shops   z 8.8
 *   St     │ x −13.7                  x −6                      x 12.6        x 42.6 │ plaza
 *   (two way, x −35 … −17)
 */
const RADIUS = 0.26;
const GROUND = 5.2; // the ground floor's height outside: the brick bays start above it
const FRONT_Z = 8.8; // 201 Spear's glass line along Spear St
const CORNER_X = -13.7; // its Howard St face
const EAST_X = 42.6; // its east end, on the plaza
const BACK_Z = -21.5; // its back, on the alley
const LOBBY = { minX: -6, maxX: WALL_X, minZ: -5.5, maxZ: FRONT_Z, h: 4.6 };
// East of the lifts, a vestibule runs along the glass to the doors (where the real entrance is).
const VEST = { minX: WALL_X, maxX: 12.6, minZ: 4.2, maxZ: FRONT_Z };
const DOORS = { x0: 9.1, x1: 11.5, h: 2.6 };
const DOOR_MID = (DOORS.x0 + DOORS.x1) / 2;
// Spear St runs along x: curb lines and the building line across the street.
const SPEAR = { near: 15.0, far: 30.0, farWall: 34.5 };
// Howard St runs along z: curb lines, the building line across it, its double yellow.
const HOWARD = { near: -17.1, far: -35.2, farWall: -40, yellow: -22.8 };
// You can walk this far each way (the sidewalks are barricaded beyond).
const WALK = { west: -44, east: 58, south: -28, north: 37.5 };
const DESK = { x: 0.6, z: -3.1, len: 3.8 };
const RUG = { x: 1.2, z: 4.4, w: 4.4, d: 3.4 };
// Traffic lanes. Spear is one way towards +x; Howard is two way (drive on the right).
// `stop` is the stop line before the intersection, `phase` which signal it obeys.
const LANES = [
  { axis: 'x', c: 19.2, dir: 1, stop: -40.2, phase: 'S' },
  { axis: 'x', c: 22.8, dir: 1, stop: -40.2, phase: 'S' },
  { axis: 'z', c: -20.8, dir: -1, stop: 34.9, phase: 'H' },
  { axis: 'z', c: -24.65, dir: 1, stop: 10.1, phase: 'H' },
  { axis: 'z', c: -27.95, dir: 1, stop: 10.1, phase: 'H' },
];
// The signal cycle (s): Spear green, yellow, all red, Howard green, yellow, all red.
const CYCLE = [
  ['S', 'g', 16],
  ['S', 'y', 3],
  ['-', 'r', 2],
  ['H', 'g', 14],
  ['H', 'y', 3],
  ['-', 'r', 2],
];
const CYCLE_T = CYCLE.reduce((s, c) => s + c[2], 0);
const SPEAR_ZONE = { id: 'street', name: 'Spear St' };
const HOWARD_ZONE = { id: 'howard', name: 'Howard St' };
const LOBBY_ZONE = { id: 'lobby', name: 'Lobby' };

// Real metres east/north of the data's origin → game x/z (the frame BayView uses).
const BEARING = (44 * Math.PI) / 180;
const toGame = ([e, n]) => {
  const de = e + 3.8;
  const dn = n - 14.2;
  const fwd = de * Math.sin(BEARING) + dn * Math.cos(BEARING);
  const right = de * Math.cos(BEARING) - dn * Math.sin(BEARING);
  return [2 + right, -13.6 - fwd];
};

const loadJson = (url) =>
  fetch(url).then((res) => {
    if (!res.ok) throw new Error(`${url}: ${res.status}`);
    return res.json();
  });

export class Lobby {
  constructor(game, explore) {
    this.game = game;
    this.explore = explore;
    this.group = new THREE.Group();
    this.group.name = 'lobby';
    this.group.visible = false;
    this.colliders = [];
    this.spots = [];
    const R = RADIUS;
    this.rects = [
      { minX: LOBBY.minX + R, maxX: LOBBY.maxX - R, minZ: LOBBY.minZ + R, maxZ: FRONT_Z - 0.08 - R },
      { minX: LOBBY.maxX - R - 0.2, maxX: VEST.maxX - R, minZ: VEST.minZ + R, maxZ: FRONT_Z - 0.08 - R },
      { minX: DOORS.x0 + R, maxX: DOORS.x1 - R, minZ: FRONT_Z - 0.6, maxZ: FRONT_Z + 0.6 },
      // Spear St, Howard St, the plaza at the east end.
      { minX: WALK.west, maxX: WALK.east, minZ: FRONT_Z + 0.08 + R, maxZ: SPEAR.farWall - R },
      { minX: HOWARD.farWall + R, maxX: CORNER_X - R, minZ: WALK.south, maxZ: WALK.north },
      { minX: EAST_X + R, maxX: WALK.east, minZ: BACK_Z - 0.5, maxZ: FRONT_Z + 0.6 },
    ];
    this.camRects = [
      { minX: LOBBY.minX + 0.02, maxX: LOBBY.maxX - 0.1, minZ: LOBBY.minZ + 0.1, maxZ: FRONT_Z - 0.1, top: LOBBY.h - 0.15 },
      { minX: LOBBY.maxX - 0.3, maxX: VEST.maxX - 0.1, minZ: VEST.minZ + 0.1, maxZ: FRONT_Z - 0.1, top: LOBBY.h - 0.15 },
      { minX: DOORS.x0 + 0.05, maxX: DOORS.x1 - 0.05, minZ: FRONT_Z - 0.6, maxZ: FRONT_Z + 0.6, top: DOORS.h - 0.1 },
      { minX: WALK.west - 2, maxX: WALK.east + 3, minZ: FRONT_Z + 0.6, maxZ: SPEAR.farWall - 0.2, top: 40 },
      { minX: HOWARD.farWall + 0.3, maxX: CORNER_X - 0.6, minZ: WALK.south - 4, maxZ: WALK.north + 3, top: 40 },
      { minX: EAST_X + 0.3, maxX: WALK.east + 3, minZ: BACK_Z - 1, maxZ: FRONT_Z + 1, top: 17 },
      ...ELEVATOR_CAM_RECTS,
    ];
    // The buildings across both streets (their real footprints are in the data; these are the
    // walkable edges of them).
    this.colliders.push(
      { minX: -200, maxX: HOWARD.farWall, minZ: -200, maxZ: 9.4, name: 'building' },
      { minX: -200, maxX: -39.8, minZ: SPEAR.farWall, maxZ: 200, name: 'building' },
      { minX: -15.4, maxX: 200, minZ: 35.1, maxZ: 200, name: 'building' }
    );
    this.camBlocks = [];
    this.doorT = 0;
    this._t = 0;
    this._built = null;
    this.active = false;
    game.scene.add(this.group);
  }

  /** Builds it the first time; resolves when it's ready. */
  ready() {
    return (this._built ??= Promise.all([loadJson('/assets/view/street.json').catch((e) => (console.warn('lobby', e), null)), loadJson('/assets/view/bayview.json').catch(() => null)])
      .then(([street, bay]) => this._build(street, bay))
      .catch((e) => {
        console.error('lobby', e);
        this._built = null;
      }));
  }

  _inLobby(x, z) {
    return z < FRONT_Z && x > LOBBY.minX - 0.5 && x < VEST.maxX + 0.5;
  }

  zoneAt(x, z) {
    if (this._inLobby(x, z)) return LOBBY_ZONE;
    // Beside the building on Howard, or up Howard past the Folger building; else Spear St.
    const howard = (z < FRONT_Z && x < EAST_X) || (z > SPEAR.farWall && x < -15);
    return howard ? HOWARD_ZONE : SPEAR_ZONE;
  }

  surfaceAt(x, z) {
    if (Math.abs(x - RUG.x) < RUG.w / 2 && Math.abs(z - RUG.z) < RUG.d / 2) return 'carpet';
    return 'concrete';
  }

  // ------------------------------------------------------------------ build

  _build(street, bay) {
    this._lights();
    this._sky();
    this._lobbyShell();
    this._entrance();
    this._reception();
    this._lounge();
    this._elevatorBank();
    this._groundFloor();
    this._buildings(street, bay);
    this._street();
    this._streetFurniture();
    this._signals();
    this._details();
    this._cars();
    this.gulls = new Gulls(this.game, this.group, this._perches, { count: 6, center: new THREE.Vector3(-6, 0, 18), radius: 26 });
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

  /** A flat rectangle on the ground, w along x and d along z. */
  _flat(w, d, mat, x, z, y = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    this.group.add(m);
    return m;
  }

  _lights() {
    const g = this.group;
    this.hemi = new THREE.HemisphereLight('#cfe0f2', '#8a8378', 1.1);
    g.add(this.hemi);
    // Afternoon sun from the south-west (bearing ~240°): straight down Spear St's sidewalk, onto
    // 201 Spear's face and in through the lobby's glass.
    const sun = (this.sun = new THREE.DirectionalLight('#fff1dc', 2.8));
    this._sunDir = new THREE.Vector3(-0.3, 0.62, 0.72).normalize();
    sun.target.position.set(4, 0, 6);
    sun.position.copy(sun.target.position).addScaledVector(this._sunDir, 130);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -55, right: 55, top: 55, bottom: -55, near: 1, far: 300 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    g.add(sun, sun.target);
    // Inside: warm downlight from the ceiling (no shadows; the sun does those).
    for (const [x, z] of [[-3, 1], [1.5, -2.5], [1.5, 4.8], [5.2, 0.5], [10, 6.4]]) {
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
      uniforms: { uSun: { value: this._sunDir.clone() } },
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
    // It follows the camera (see update), inside the camera's 450 m far plane.
    const sky = (this._skyMesh = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat));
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
    const VW = VEST.maxX - VEST.minX;
    const VD = VEST.maxZ - VEST.minZ;
    const vx = (VEST.minX + VEST.maxX) / 2;
    const vz = (VEST.minZ + VEST.maxZ) / 2;
    // Marble with dark stone bands.
    const floorMat = (w, d) => {
      const t = marbleTexture();
      t.repeat.set(w / 3, d / 3);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.18, metalness: 0.05 });
    };
    this._flat(W, D, floorMat(W, D), cx, cz);
    this._flat(VW, VD, floorMat(VW, VD), vx, vz, 0.001);
    // Ceiling, solid to the sun so only what comes through the glass lands inside.
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.9, side: THREE.DoubleSide });
    this._box(W + 0.4, 0.3, D + 0.4, ceilMat, cx, L.h, cz);
    this._box(VW + 0.4, 0.3, VD + 0.4, ceilMat, vx, L.h, vz);
    // Recessed downlights.
    const spots = [];
    for (let x = L.minX + 1.2; x < L.maxX - 0.6; x += 1.8) for (let z = L.minZ + 1.2; z < L.maxZ - 0.6; z += 1.8) spots.push([x, z]);
    for (let x = VEST.minX + 0.9; x < VEST.maxX - 0.5; x += 1.8) for (let z = VEST.minZ + 0.9; z < VEST.maxZ - 0.5; z += 1.8) spots.push([x, z]);
    const dl = new THREE.InstancedMesh(new THREE.CircleGeometry(0.09, 16), new THREE.MeshBasicMaterial({ color: '#fff6e6' }), spots.length);
    const m = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    spots.forEach(([x, z], i) => dl.setMatrixAt(i, m.clone().setPosition(x, L.h - 0.005, z)));
    g.add(dl);
    // Walls: plain white with a linear light cove along the top.
    const wall = (this._wallMat = new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.85 }));
    this._box(W, L.h, 0.2, wall, cx, 0, L.minZ - 0.1);
    this._box(0.2, L.h, D, wall, L.minX - 0.1, 0, cz);
    // East wall, round the elevator's doorway (z 0 … 1.1, 2.2 high) — the car sits behind it.
    const ex = WALL_X + 0.1;
    this._box(0.2, L.h, 0 - L.minZ, wall, ex, 0, (L.minZ + 0) / 2);
    this._box(0.2, L.h, VEST.minZ - 1.1, wall, ex, 0, (1.1 + VEST.minZ) / 2);
    this._box(0.2, L.h - 2.2, 1.1, wall, ex, 2.2, 0.55);
    // The vestibule's back and end walls.
    this._box(VW, L.h, 0.2, wall, vx, 0, VEST.minZ - 0.1);
    this._box(0.2, L.h, VD, wall, VEST.maxX + 0.1, 0, vz);
    const cove = new THREE.MeshBasicMaterial({ color: '#fff3df' });
    this._box(W - 0.4, 0.04, 0.02, cove, cx, L.h - 0.22, L.minZ + 0.02, { cast: false });
    this._box(0.02, 0.04, D - 0.4, cove, L.minX + 0.02, L.h - 0.22, cz, { cast: false });
    this._box(VW - 0.4, 0.04, 0.02, cove, vx, L.h - 0.22, VEST.minZ + 0.02, { cast: false });
    // Baseboards in dark stone.
    const base = new THREE.MeshStandardMaterial({ color: '#3d3d3f', roughness: 0.4 });
    this._box(W, 0.1, 0.02, base, cx, 0, L.minZ + 0.01, { cast: false });
    this._box(0.02, 0.1, D, base, L.minX + 0.01, 0, cz, { cast: false });
    this._box(VW, 0.1, 0.02, base, vx, 0, VEST.minZ + 0.01, { cast: false });
    this.colliders.push({ minX: L.minX - 1, maxX: L.maxX + 1, minZ: L.minZ - 1, maxZ: L.minZ, name: 'wall' });
    this.colliders.push({ minX: L.minX - 1, maxX: L.minX, minZ: L.minZ - 1, maxZ: L.maxZ, name: 'wall' });
    this.colliders.push({ minX: WALL_X, maxX: VEST.maxX + 1, minZ: VEST.minZ - 1, maxZ: VEST.minZ, name: 'wall' });
    this.colliders.push({ minX: VEST.maxX, maxX: VEST.maxX + 1, minZ: VEST.minZ - 1, maxZ: FRONT_Z, name: 'wall' });
    // Planters in the corners (the office's potted trees).
    for (const [x, z] of [[-5.2, -4.7], [-5.2, 7.9], [6.7, -4.7], [6.6, 7.9], [11.9, 4.9]]) this._prop('potted_tree.glb', x, z, Math.random() * 6, true);
  }

  /** The glass front onto Spear St, with sliding doors where the real entrance is. */
  _entrance() {
    const g = this.group;
    const L = LOBBY;
    const glass = (this._glass = new THREE.MeshPhysicalMaterial({ color: '#d6e6ec', roughness: 0.04, metalness: 0, transmission: 0.9, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false }));
    const steel = (this._steel = new THREE.MeshStandardMaterial({ color: '#8f969c', metalness: 0.8, roughness: 0.35 }));
    const z = FRONT_Z;
    const pane = (x0, x1, y0, y1) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.02), glass);
      p.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
      g.add(p);
    };
    // Fixed glass either side of the doors, and a transom over them.
    pane(L.minX, DOORS.x0, 0, L.h);
    pane(DOORS.x1, VEST.maxX, 0, L.h);
    pane(DOORS.x0, DOORS.x1, DOORS.h, L.h);
    // Mullions every ~1.5 m, a transom bar, a sill.
    const mull = [L.minX, DOORS.x0, DOORS.x1, VEST.maxX];
    for (let x = L.minX + 1.55; x < DOORS.x0 - 0.3; x += 1.55) mull.push(x);
    for (let x = DOORS.x1 + 1.1; x < VEST.maxX - 0.3; x += 1.1) mull.push(x);
    for (const x of mull) this._box(0.06, L.h, 0.1, steel, x, 0, z);
    this._box(DOORS.x1 - DOORS.x0, 0.08, 0.1, steel, DOOR_MID, DOORS.h, z);
    this._box(VEST.maxX - L.minX, 0.03, 0.14, steel, (L.minX + VEST.maxX) / 2, 0, z, { cast: false });
    // Two sliding leaves (framed glass) that part when someone walks up.
    const leafW = (DOORS.x1 - DOORS.x0) / 2;
    this._leaves = [-1, 1].map((s) => {
      const leaf = new THREE.Group();
      const p = new THREE.Mesh(new THREE.BoxGeometry(leafW - 0.04, DOORS.h - 0.06, 0.02), glass);
      p.position.y = DOORS.h / 2;
      leaf.add(p);
      for (const dx of [-1, 1]) this._box(0.04, DOORS.h, 0.05, steel, (dx * (leafW - 0.04)) / 2, 0, 0, { parent: leaf });
      for (const y of [0, DOORS.h - 0.06]) this._box(leafW, 0.06, 0.05, steel, 0, y, 0, { parent: leaf });
      this._box(0.025, 0.9, 0.08, steel, -s * (leafW / 2 - 0.12), 0.6, 0.05, { parent: leaf }); // pull handle
      leaf.position.set(DOOR_MID + (s * leafW) / 2, 0, z - 0.06);
      leaf.userData.side = s;
      g.add(leaf);
      return leaf;
    });
    // The glass wall blocks walking (except the doorway).
    this.colliders.push({ minX: L.minX, maxX: DOORS.x0, minZ: z - 0.08, maxZ: z + 0.08, name: 'wall' });
    this.colliders.push({ minX: DOORS.x1, maxX: VEST.maxX, minZ: z - 0.08, maxZ: z + 0.08, name: 'wall' });
    // A rug mat inside the doors.
    const mat = this._flat(DOORS.x1 - DOORS.x0 + 0.4, 1.6, new THREE.MeshStandardMaterial({ color: '#2a2a2c', roughness: 1 }), DOOR_MID, z - 1.0, 0.004);
    void mat;
  }

  _reception() {
    const g = this.group;
    const { x, z, len } = DESK;
    const white = new THREE.MeshStandardMaterial({ color: '#f1f0ec', roughness: 0.35 });
    const top = new THREE.MeshStandardMaterial({ color: '#fafaf8', roughness: 0.15 });
    // The desk: a white block with a raised transaction ledge facing the doors' side (north).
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
    const rug = this._flat(RUG.w, RUG.d, new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }), RUG.x, RUG.z, 0.005);
    void rug;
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
    // A building directory on the west wall.
    const dir = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ map: directoryTexture() }));
    dir.position.set(LOBBY.minX + 0.005, 1.55, 1.6);
    dir.rotation.y = Math.PI / 2;
    g.add(dir);
    this.spots.push({ id: 'directory', label: 'Read the directory', x: LOBBY.minX + 0.9, z: 1.6, r: 0.8, act: () => this.game.hud.message('Directory', 'Comfy Org — 17th floor. The roof is “staff only”, which nobody has ever enforced.', 2.8) });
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

  /**
   * 201 Spear's ground floor from outside, as in Street View: tall glass between brick piers, a
   * brick band over it (the tower's brick bays overhang it, from the data), a glass canopy on
   * steel arms over the entrance, a café on the Howard St side.
   */
  _groundFloor() {
    const g = this.group;
    const brick = brickTexture();
    const brickMat = (rw, rh) => {
      const t = brick.clone();
      t.repeat.set(rw, rh);
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
    };
    const glazing = glazingTexture();
    const glassFace = (w, map, x, z, ry, emissive = 0.18) => {
      const t = map.clone();
      t.repeat.set(Math.max(1, Math.round(w / 4.6)), 1);
      t.needsUpdate = true;
      const mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.2, metalness: 0.2, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: emissive });
      // Shops and offices behind the glass, deep rooms with the lights on.
      if (map === glazing) mat.emissiveIntensity = 0;
      if (map === glazing) withInteriors(mat, { size: [4.6, 4.6], rect: [0.004, 0.035, 0.996, 0.75], mull: [2, 1], pad: [0, 0.16, 0.9], depth: 8, lit: 0.9, seed: Math.round(x * 7 + z * 3) });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, LOBBY.h), mat);
      m.position.set(x, LOBBY.h / 2, z);
      m.rotation.y = ry;
      m.receiveShadow = true;
      g.add(m);
      return m;
    };
    // Spear St: the corner café's glass and the shops east of the lobby.
    glassFace(LOBBY.minX - CORNER_X, glazing, (CORNER_X + LOBBY.minX) / 2, FRONT_Z + 0.01, 0);
    glassFace(EAST_X - VEST.maxX, glazing, (VEST.maxX + EAST_X) / 2, FRONT_Z + 0.01, 0);
    // Howard St: the café's storefront near the corner, glass beyond.
    const cafe = glassFace(8.4, shopfrontTexture(), CORNER_X - 0.01, -6, -Math.PI / 2, 0.3);
    void cafe;
    glassFace(FRONT_Z - -1.8, glazing, CORNER_X - 0.01, (FRONT_Z - 1.8) / 2, -Math.PI / 2);
    glassFace(-10.2 - BACK_Z, glazing, CORNER_X - 0.01, (BACK_Z - 10.2) / 2, -Math.PI / 2);
    const awning = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.7), new THREE.MeshBasicMaterial({ map: textTexture('COFFEE', '#f6f1e6', '#1f5a43', 512, 56, 36, 10) }));
    awning.position.set(CORNER_X - 0.04, 4.15, -6);
    awning.rotation.y = -Math.PI / 2;
    g.add(awning);
    // The brick band over the glass, all round the two street faces.
    this._box(EAST_X - CORNER_X, GROUND - LOBBY.h, 0.35, brickMat((EAST_X - CORNER_X) / 3, 0.2), (CORNER_X + EAST_X) / 2, LOBBY.h, FRONT_Z + 0.17);
    this._box(0.35, GROUND - LOBBY.h, FRONT_Z - BACK_Z, brickMat((FRONT_Z - BACK_Z) / 3, 0.2), CORNER_X - 0.17, LOBBY.h, (FRONT_Z + BACK_Z) / 2);
    // The plain ends: the plaza side and the alley side.
    const plain = (w, x, z, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, GROUND), brickMat(w / 3, GROUND / 3));
      m.position.set(x, GROUND / 2, z);
      m.rotation.y = ry;
      m.receiveShadow = true;
      g.add(m);
    };
    plain(FRONT_Z - BACK_Z, EAST_X, (FRONT_Z + BACK_Z) / 2, Math.PI / 2);
    plain(EAST_X - CORNER_X, (CORNER_X + EAST_X) / 2, BACK_Z, Math.PI);
    // Brick piers between the bays of glass.
    const pierMat = brickMat(0.3, 1.7);
    for (const x of [-12.9, -9.5, -6.0, -1.4, 3.2, 7.8, 12.9, 17.5, 22.1, 26.7, 31.3, 35.9, 40.5]) {
      const w = x === -12.9 ? 1.6 : 0.8;
      this._box(w, LOBBY.h, 0.45, pierMat, x, 0, FRONT_Z + 0.22);
      this.colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: FRONT_Z, maxZ: FRONT_Z + 0.45, name: 'pier' });
    }
    for (const z of [7.6, 3.4, -1.8, -10.2, -14.6, -19.0]) {
      this._box(0.45, LOBBY.h, 0.8, pierMat, CORNER_X - 0.22, 0, z);
      this.colliders.push({ minX: CORNER_X - 0.45, maxX: CORNER_X, minZ: z - 0.4, maxZ: z + 0.4, name: 'pier' });
    }
    // The glass canopy over the entrance, on steel arms with tie rods back to the brick.
    const steel = this._steel;
    const cx0 = DOOR_MID - 2.1;
    const cx1 = DOOR_MID + 2.1;
    const depth = 3.0;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(cx1 - cx0, 0.03, depth), new THREE.MeshPhysicalMaterial({ color: '#cfe3e8', roughness: 0.1, transmission: 0.8, transparent: true, opacity: 0.35, depthWrite: false }));
    canopy.position.set(DOOR_MID, 3.62, FRONT_Z + 0.45 + depth / 2);
    g.add(canopy);
    for (let x = cx0 + 0.15; x <= cx1 - 0.1; x += (cx1 - cx0 - 0.3) / 3) {
      this._box(0.08, 0.08, depth, steel, x, 3.5, FRONT_Z + 0.45 + depth / 2);
      const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, Math.hypot(depth, 1.3), 6), steel);
      tie.position.set(x, 4.2, FRONT_Z + 0.45 + depth / 2);
      tie.rotation.x = -Math.atan2(depth, 1.3);
      g.add(tie);
    }
    // The address: big numerals on the brick over the canopy, and on the corner.
    for (const [x, w] of [[DOOR_MID, 1.3], [-11.2, 1.1]]) {
      const num = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.48), new THREE.MeshBasicMaterial({ map: textTexture('201', '#efe6d4', '#00000000', 256, 96, 84, 8), transparent: true }));
      num.position.set(x, 4.9, FRONT_Z + 0.36);
      g.add(num);
    }
  }

  /**
   * Every building around the corner on its real footprint and at its real height (OSM), each
   * dressed by kind; and beyond them, the rest of the neighbourhood from the bay view's data.
   * One mesh per look, the walls' UVs in metres so the windows come out the right size.
   */
  _buildings(street, bay) {
    // `win`: where the windows are in each tile, for the rooms behind them (interiorWindows.js).
    const looks = {
      spear: { tex: spearTexture(), w: 2.9, h: 4.46, win: { size: [2.9, 4.46], rect: [0.198, 0.19, 0.802, 0.762], mull: [2, 1], pad: [0.55, 0.85, 0.85], lit: 0.5, seed: 1 } },
      folger: { tex: folgerTexture(), w: 4.6, h: 18 },
      ribbon: { tex: ribbonTexture(), w: 3, h: 3.3, win: { size: [3, 3.3], rect: [0, 0.303, 1, 0.788], mull: [2, 1], pad: [0, 1.0, 0.6], seed: 2 } },
      precast: { tex: towerTexture('#cdc5b6', '#4a545e'), w: 12, h: 17.6, win: { cells: [4, 4], size: [3, 4.4], rect: [0.156, 0.219, 0.844, 0.75], mull: [2, 1], pad: [0.5, 1.0, 0.9], seed: 3 } },
      glass: { tex: curtainTexture(), w: 9, h: 12, win: { cells: [3, 4], size: [3, 3], rect: [0, 0.04, 1, 1], mull: [2, 1], pad: [0, 0.1, 0.4], lit: 0.55, seed: 4 } },
      brick: { tex: brickWindowsTexture(), w: 9, h: 12, win: { cells: [3, 4], size: [3, 3], rect: [0.258, 0.219, 0.75, 0.781], mull: [2, 1], pad: [0.7, 0.7, 0.6], seed: 5 } },
    };
    const walls = Object.fromEntries(Object.keys(looks).map((k) => [k, []]));
    const roofs = [];
    const soffits = [];
    const bbox = (ring) => {
      const xs = ring.map((p) => p[0]);
      const zs = ring.map((p) => p[1]);
      return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), cx: xs.reduce((a, b) => a + b) / xs.length, cz: zs.reduce((a, b) => a + b) / zs.length };
    };
    const inside = (b, x, z) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;
    const add = (look, ring, y0, y1, soffit = false) => {
      const L = looks[look];
      extrude(ring, y0, y1, L.w, L.h, walls[look], roofs, soffit ? soffits : null);
    };
    if (street) {
      const own = bbox(street.own.p.map(toGame));
      const list = street.buildings.map((b) => ({ ...b, ring: b.p.map(toGame) })).map((b) => ({ ...b, box: bbox(b.ring) }));
      const parts = list.filter((b) => b.part);
      for (const b of list) {
        // 201 Spear itself: its parts, from the ground floor's top up.
        if (inside({ ...own, minX: own.minX - 0.5, maxX: own.maxX + 0.5, minZ: own.minZ - 0.5, maxZ: own.maxZ + 0.5 }, b.box.cx, b.box.cz)) {
          if (b.part) add('spear', b.ring, GROUND, b.h, true);
          continue;
        }
        // An outline drawn over by its own parts: just the parts.
        if (!b.part && parts.some((p) => p !== b && inside(b.box, p.box.cx, p.box.cz))) continue;
        const name = b.name ?? '';
        const folger = /Folger/.test(name) || (b.box.cz > 30 && b.box.cz < 80 && b.box.cx > -20 && b.box.cx < 36 && b.h < 25);
        // The Rincon towers and their podium across Howard are white concrete bands.
        const rincon = /Rincon|MIRA/.test(name) || (b.box.cx < -34 && b.box.cz < 12);
        const look = folger ? 'folger' : rincon ? 'ribbon' : /Steuart/.test(name) ? 'glass' : b.h >= 60 ? (b.id % 2 ? 'glass' : 'precast') : b.h >= 25 ? 'precast' : 'brick';
        add(look, b.ring, b.m ?? 0, b.h);
      }
    }
    // The skyline beyond, out to the edge of the haze.
    if (bay) {
      const far = [];
      for (const b of bay.buildings) {
        if (b.h < 15) continue;
        const ring = b.p.map(toGame);
        const box = bbox(ring);
        const d = Math.hypot(box.cx - 14.6, box.cz + 6);
        if (d > 232 && d < 420) far.push({ ...b, ring, box });
      }
      const farParts = far.filter((b) => b.part);
      for (const b of far) {
        if (!b.part && farParts.some((p) => inside(b.box, p.box.cx, p.box.cz))) continue;
        add(b.h >= 60 && b.n?.length % 2 ? 'glass' : 'precast', b.ring, b.m ?? 0, b.h);
      }
    }
    const mesh = (arr, mat, cast = true) => {
      if (!arr.length) return;
      const geo = new THREE.BufferGeometry();
      const n = arr.length / 8;
      const pos = new Float32Array(n * 3);
      const nor = new Float32Array(n * 3);
      const uv = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        pos.set(arr.slice(i * 8, i * 8 + 3), i * 3);
        nor.set(arr.slice(i * 8 + 3, i * 8 + 6), i * 3);
        uv.set(arr.slice(i * 8 + 6, i * 8 + 8), i * 2);
      }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      geo.computeBoundingSphere();
      const m = new THREE.Mesh(geo, mat);
      m.castShadow = cast;
      m.receiveShadow = true;
      this.group.add(m);
    };
    for (const [k, arr] of Object.entries(walls)) {
      const mat = new THREE.MeshStandardMaterial({ map: looks[k].tex, roughness: 0.82 });
      mesh(arr, looks[k].win ? withInteriors(mat, looks[k].win) : mat);
    }
    mesh(roofs, new THREE.MeshStandardMaterial({ color: '#6f6c68', roughness: 0.95 }));
    mesh(soffits, new THREE.MeshStandardMaterial({ color: '#6b3d30', roughness: 0.9 }), false);
  }

  _street() {
    const Z = 300;
    // Concrete sidewalks everywhere, the streets laid over them.
    const pave = pavingTexture();
    pave.repeat.set((2 * Z) / 1.5, (2 * Z) / 1.5);
    this._flat(2 * Z, 2 * Z, new THREE.MeshStandardMaterial({ map: pave, roughness: 0.92 }), 0, 0);
    const road = (w, d, x, z, y) => {
      const t = asphaltTexture();
      t.repeat.set(w / 10, d / 10);
      const m = this._flat(w, d, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), x, z, y);
      return m;
    };
    const sw = SPEAR.far - SPEAR.near;
    const sz = (SPEAR.near + SPEAR.far) / 2;
    road(HOWARD.far + Z, sw, (HOWARD.far - Z) / 2, sz, 0.002);
    road(Z - HOWARD.near, sw, (HOWARD.near + Z) / 2, sz, 0.002);
    road(HOWARD.near - HOWARD.far, 2 * Z, (HOWARD.near + HOWARD.far) / 2, 0, 0.003);
    // Granite curbs, flush (the whole street is one level here).
    const granite = new THREE.MeshStandardMaterial({ color: '#a8a59e', roughness: 0.7 });
    for (const z of [SPEAR.near - 0.125, SPEAR.far + 0.125]) {
      this._flat(HOWARD.far + Z, 0.25, granite, (HOWARD.far - Z) / 2, z, 0.004);
      this._flat(Z - HOWARD.near, 0.25, granite, (HOWARD.near + Z) / 2, z, 0.004);
    }
    for (const x of [HOWARD.near + 0.125, HOWARD.far - 0.125]) {
      this._flat(0.25, SPEAR.near + Z, granite, x, (SPEAR.near - Z) / 2, 0.004);
      this._flat(0.25, Z - SPEAR.far, granite, x, (SPEAR.far + Z) / 2, 0.004);
    }
    // Paint: collected as [x, z, w, d] and drawn as one instanced mesh per colour.
    const white = [];
    const yellow = [];
    const green = [];
    const notX = (x0, x1) => x1 < HOWARD.far || x0 > HOWARD.near; // clear of the intersection
    const notZ = (z0, z1) => z1 < SPEAR.near || z0 > SPEAR.far;
    // Spear: a dashed line between its two lanes, the bike lane's two lines, parking lines.
    for (let x = -Z; x < Z; x += 9) if (notX(x, x + 3)) white.push([x + 1.5, 21.0, 3, 0.12]);
    for (const [x0, x1] of [[-Z, HOWARD.far - 4.2], [HOWARD.near + 4, Z]]) {
      for (const z of [17.4, 24.6, 26.4, 27.6]) white.push([(x0 + x1) / 2, z, x1 - x0, 0.12]);
      green.push([(x0 + x1) / 2, 25.5, x1 - x0, 1.68]);
    }
    // Howard: a double yellow, a dashed line between the northbound lanes, the green bike track
    // behind its concrete island on the far side.
    for (const [z0, z1] of [[-Z, SPEAR.near - 4.4], [SPEAR.far + 4.4, Z]]) {
      for (const x of [HOWARD.yellow + 0.1, HOWARD.yellow - 0.1]) yellow.push([x, (z0 + z1) / 2, 0.11, z1 - z0]);
      for (const x of [-19.0, -29.6]) white.push([x, (z0 + z1) / 2, 0.12, z1 - z0]);
      green.push([-33.85, (z0 + z1) / 2, 2.1, z1 - z0]);
      this._box(0.8, 0.12, z1 - z0, new THREE.MeshStandardMaterial({ color: '#b8b4ab', roughness: 0.85 }), -32.4, 0, (z0 + z1) / 2, { cast: false });
    }
    for (let z = -Z; z < Z; z += 9) if (notZ(z, z + 3)) white.push([-26.3, z + 1.5, 0.12, 3]);
    // Crosswalks on all four legs (continental stripes), and stop lines before them.
    for (const xc of [-14.7, -37.5]) for (let z = SPEAR.near + 0.5; z < SPEAR.far - 0.3; z += 1.0) white.push([xc, z + 0.25, 3.8, 0.5]);
    for (const zc of [12.7, 32.3]) for (let x = HOWARD.far + 0.5; x < HOWARD.near - 0.3; x += 1.0) white.push([x + 0.25, zc, 0.5, 3.8]);
    white.push([-40.2, 21.9, 0.4, 9]);
    white.push([(HOWARD.yellow - 0.2 + -29.6) / 2, 10.1, HOWARD.yellow - 0.2 - -29.6, 0.4]);
    white.push([(-19.0 + HOWARD.yellow + 0.2) / 2, 34.9, -19.0 - (HOWARD.yellow + 0.2), 0.4]);
    const geo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const paint = (list, color, y) => {
      const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.75, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), list.length);
      const mat = new THREE.Matrix4();
      list.forEach(([x, z, w, d], i) => m.setMatrixAt(i, mat.makeScale(w, 1, d).setPosition(x, y, z)));
      m.receiveShadow = true;
      this.group.add(m);
    };
    paint(green, '#4a8f5c', 0.005);
    paint(white, '#ecebe6', 0.006);
    paint(yellow, '#e5b23a', 0.006);
    // Manhole covers.
    const iron = new THREE.MeshStandardMaterial({ color: '#3a3836', metalness: 0.6, roughness: 0.6 });
    for (const [x, z] of [[4, 20], [-21, 4], [-26, 24], [30, 23.5], [-24, -18]]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), iron);
      c.rotation.x = -Math.PI / 2;
      c.position.set(x, 0.007, z);
      this.group.add(c);
    }
    // The sidewalks are closed past the block: barricades, so the edge of the world has a reason.
    this._barricade(WALK.east + 0.6, (BACK_Z + SPEAR.near) / 2, SPEAR.near - BACK_Z, true);
    this._barricade(WALK.east + 0.6, (SPEAR.far + 35) / 2, 35 - SPEAR.far, true);
    this._barricade(WALK.west - 0.6, (9.4 + SPEAR.near) / 2, SPEAR.near - 9.4, true);
    this._barricade(WALK.west - 0.6, (SPEAR.far + SPEAR.farWall) / 2, SPEAR.farWall - SPEAR.far, true);
    this._barricade((HOWARD.near + CORNER_X) / 2, WALK.south - 0.6, CORNER_X - HOWARD.near);
    this._barricade((HOWARD.farWall + HOWARD.far) / 2, WALK.south - 0.6, HOWARD.far - HOWARD.farWall);
    this._barricade((HOWARD.near + -15.4) / 2, WALK.north + 0.6, -15.4 - HOWARD.near);
    this._barricade((HOWARD.farWall + HOWARD.far) / 2, WALK.north + 0.6, HOWARD.far - HOWARD.farWall);
    this._barricade(CORNER_X + 0.3, (BACK_Z + -25.7) / 2, BACK_Z - -25.7, true); // the alley
  }

  /** A row of sawhorse barricades w long, centred on x/z, across x (or along z). */
  _barricade(x, z, w, alongZ = false) {
    const stripe = (this._stripe ??= new THREE.MeshStandardMaterial({ map: stripeTexture(), roughness: 0.7 }));
    const legMat = (this._legMat ??= new THREE.MeshStandardMaterial({ color: '#d8d8d2', roughness: 0.7 }));
    const n = Math.max(1, Math.round(w / 2.2));
    for (let i = 0; i < n; i++) {
      const o = -w / 2 + (w / n) * (i + 0.5);
      const [bx, bz] = alongZ ? [x, z + o] : [x + o, z];
      const rail = this._box(1.9, 0.22, 0.04, stripe, bx, 0.82, bz);
      if (alongZ) rail.rotation.y = Math.PI / 2;
      for (const d of [-0.8, 0.8]) {
        const leg = this._box(0.05, 1.05, 0.45, legMat, alongZ ? bx : bx + d, 0, alongZ ? bz + d : bz);
        if (alongZ) leg.rotation.y = Math.PI / 2;
      }
    }
  }

  /** Street trees: thin-trunked planes along 201 Spear and Howard, dense round ficus across Spear. */
  _trees(list) {
    const trunks = [];
    const leaves = { plane: [], ficus: [] };
    const rnd = mulberry(7);
    for (const [x, z, kind] of list) {
      const h = kind === 'ficus' ? 6.2 : 8.5;
      const th = kind === 'ficus' ? 3.0 : h * 0.6;
      trunks.push([x, th / 2, z, kind === 'ficus' ? 1.3 : 1, th, kind === 'ficus' ? 1.3 : 1]);
      const n = kind === 'ficus' ? 9 : 6;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + rnd();
        const r = kind === 'ficus' ? 1.1 + rnd() * 0.4 : 0.8 + rnd() * 0.5;
        const spread = kind === 'ficus' ? 1.0 : 1.4;
        const y = kind === 'ficus' ? 3.6 + rnd() * 1.4 : h * (0.6 + rnd() * 0.3);
        leaves[kind].push([x + Math.cos(a) * spread * (0.5 + rnd() * 0.5), y, z + Math.sin(a) * spread * (0.5 + rnd() * 0.5), r, r * 0.85, r]);
      }
      this.colliders.push({ minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2, name: 'tree' });
    }
    const inst = (geo, mat, arr) => {
      const m = new THREE.InstancedMesh(geo, mat, arr.length);
      const q = new THREE.Quaternion();
      const mm = new THREE.Matrix4();
      arr.forEach(([x, y, z, sx, sy, sz], i) => m.setMatrixAt(i, mm.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz))));
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);
    };
    inst(new THREE.CylinderGeometry(0.08, 0.13, 1, 8), new THREE.MeshStandardMaterial({ color: '#6b5a4a', roughness: 0.95 }), trunks);
    inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#7f9a55', roughness: 0.9, flatShading: true }), leaves.plane);
    inst(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#3f6a38', roughness: 0.9, flatShading: true }), leaves.ficus);
    // Tree grates.
    // Square cast-iron grates (radial slots round the trunk) in a granite-edged well.
    const gt = grateTexture();
    const grate = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ alphaMap: gt, alphaTest: 0.5, color: '#3d3a37', metalness: 0.55, roughness: 0.6 }), list.length);
    const soil = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.3, 1.3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#3a2e24', roughness: 1 }), list.length);
    const edge = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#9b978f', roughness: 0.8 }), list.length);
    const mm = new THREE.Matrix4();
    list.forEach(([x, z], i) => {
      edge.setMatrixAt(i, mm.makeTranslation(x, 0.004, z));
      soil.setMatrixAt(i, mm.makeTranslation(x, 0.006, z));
      grate.setMatrixAt(i, mm.makeTranslation(x, 0.009, z));
    });
    for (const m of [edge, soil, grate]) {
      m.receiveShadow = true;
      this.group.add(m);
    }
  }

  _streetFurniture() {
    const g = this.group;
    // Trees, where Street View has them.
    const trees = [];
    for (const x of [-10.5, -4, 2.5, 15.5, 22, 28.5, 35, 41.5, 48, 54.5]) trees.push([x, SPEAR.near - 0.9, 'plane']);
    for (const x of [-12, -5, 2, 9, 16, 23, 30, 37, 44, 51]) trees.push([x, SPEAR.far + 0.9, 'ficus']);
    for (const z of [-24, -17.5, -6, 0.5]) trees.push([HOWARD.near + 0.75, z, 'plane']);
    for (const z of [-24, -17, -10, -3]) trees.push([HOWARD.far - 0.8, z, 'plane']);
    this._trees(trees);
    // Streetlights: grey poles with cobra heads out over the road (gulls sit on the arms).
    const pole = (this._poleMat = new THREE.MeshStandardMaterial({ color: '#80868a', metalness: 0.6, roughness: 0.5 }));
    const lampMat = new THREE.MeshStandardMaterial({ color: '#f0ead8', emissive: '#fff1c8', emissiveIntensity: 0.15 });
    this._perches = [];
    const light = (x, z, dx, dz) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 8.5, 10), pole);
      p.position.set(x, 4.25, z);
      p.castShadow = true;
      g.add(p);
      const arm = this._box(0.07, 0.07, 2.6, pole, x + dx * 1.3, 8.3, z + dz * 1.3);
      arm.rotation.y = Math.atan2(dx, dz);
      const head = this._box(0.32, 0.16, 0.7, lampMat, x + dx * 2.7, 8.18, z + dz * 2.7, { cast: false });
      head.rotation.y = Math.atan2(dx, dz);
      this.colliders.push({ minX: x - 0.14, maxX: x + 0.14, minZ: z - 0.14, maxZ: z + 0.14, name: 'pole' });
      this._perches.push({ pos: new THREE.Vector3(x + dx * 1.6, 8.37, z + dz * 1.6), yaw: Math.atan2(dz, -dx) });
    };
    for (const x of [-7.2, 18.8, 45]) light(x, SPEAR.near - 0.5, 0, 1);
    for (const x of [-8.5, 19.5, 47]) light(x, SPEAR.far + 0.5, 0, -1);
    for (const z of [-21, -2.6]) light(HOWARD.near + 0.5, z, -1, 0);
    for (const z of [-21, -1.5]) light(HOWARD.far - 0.5, z, 1, 0);
    // SF hydrants are white, with a coloured bonnet (one's mapped on this corner).
    const hyd = new THREE.Group();
    const hw = new THREE.MeshStandardMaterial({ color: '#efefe9', roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.62, 14), hw);
    body.position.y = 0.31;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f6fcf', roughness: 0.5 }));
    cap.position.y = 0.62;
    const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10), hw);
    noz.rotation.x = Math.PI / 2;
    noz.position.y = 0.42;
    hyd.add(body, cap, noz);
    hyd.traverse((o) => (o.castShadow = true));
    hyd.position.set(-11.6, 0, SPEAR.near - 0.45);
    g.add(hyd);
    this.colliders.push({ minX: -11.8, maxX: -11.4, minZ: SPEAR.near - 0.7, maxZ: SPEAR.near - 0.2, name: 'hydrant' });
    // A red newspaper box on the corner (read the headline).
    const nx = HOWARD.near + 0.55;
    const nz = 6.4;
    this._box(0.45, 1.05, 0.5, new THREE.MeshStandardMaterial({ color: '#c33a2e', roughness: 0.5 }), nx, 0, nz);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.38), new THREE.MeshBasicMaterial({ map: textTexture('NEWS', '#1a1a1a', '#f3efe4', 256, 200, 70, 0) }));
    pane.position.set(nx + 0.23, 0.75, nz);
    pane.rotation.y = Math.PI / 2;
    g.add(pane);
    this.colliders.push({ minX: nx - 0.23, maxX: nx + 0.23, minZ: nz - 0.25, maxZ: nz + 0.25, name: 'newsbox' });
    this.spots.push({ id: 'news', label: 'Read the headline', x: nx + 0.9, z: nz, r: 0.75, act: () => this._news() });
    // The Muni stop on Howard ("Howard Street & Spear Street"): a pole with its sign.
    const bus = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 3, 8), pole);
    bus.position.set(HOWARD.near + 0.45, 1.5, -13.5);
    g.add(bus);
    const busSign = blade(textTexture('BUS', '#1a1a1a', '#f2c230', 128, 170, 44, 2), 0.45, 0.6);
    busSign.position.set(HOWARD.near + 0.45, 2.6, -13.5);
    busSign.rotation.y = Math.PI / 2;
    g.add(busSign);
    this.colliders.push({ minX: HOWARD.near + 0.35, maxX: HOWARD.near + 0.55, minZ: -13.6, maxZ: -13.4, name: 'pole' });
    // Bike racks across Howard (mapped there).
    const black = new THREE.MeshStandardMaterial({ color: '#25272a', roughness: 0.5, metalness: 0.4 });
    for (let k = 0; k < 4; k++) {
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.03, 8, 20, Math.PI), black);
      loop.position.set(HOWARD.far - 1.3, 0, 0.6 + k * 0.9);
      loop.rotation.y = Math.PI / 2;
      loop.castShadow = true;
      g.add(loop);
    }
    this.colliders.push({ minX: HOWARD.far - 1.7, maxX: HOWARD.far - 0.9, minZ: 0.5, maxZ: 3.4, top: 0.4, name: 'bikerack' });
    // The plaza at the east end: two benches against the wall and bins (all mapped).
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5537', roughness: 0.8 });
    for (const bz of [-3.7, -12.3]) {
      const sx = EAST_X + 0.55;
      for (let k = 0; k < 3; k++) this._box(0.12, 0.04, 1.8, wood, sx - 0.15 + k * 0.15, 0.44, bz);
      this._box(0.04, 0.4, 1.8, wood, sx - 0.26, 0.5, bz);
      for (const dz of [-0.75, 0.75]) this._box(0.48, 0.44, 0.06, black, sx, 0, bz + dz);
      this.colliders.push({ minX: sx - 0.3, maxX: sx + 0.25, minZ: bz - 0.95, maxZ: bz + 0.95, top: 0.5, name: 'bench' });
      this._perches.push({ pos: new THREE.Vector3(sx - 0.26, 0.92, bz + 0.5), yaw: Math.PI / 2 }, { pos: new THREE.Vector3(sx - 0.26, 0.92, bz - 0.6), yaw: Math.PI / 2 });
    }
    for (const [bx, bz] of [[EAST_X + 2.9, -5.6], [EAST_X + 0.7, -17.1], [-1.0, SPEAR.near - 0.6]]) {
      const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.28, 0.95, 16), new THREE.MeshStandardMaterial({ color: '#2f4f3e', roughness: 0.6 }));
      bin.position.set(bx, 0.475, bz);
      bin.castShadow = true;
      g.add(bin);
      this.colliders.push({ minX: bx - 0.3, maxX: bx + 0.3, minZ: bz - 0.3, maxZ: bz + 0.3, name: 'bin' });
    }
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

  /**
   * The traffic signals at Spear and Howard (mapped): mast arms from two corners with a head over
   * each approach, and street-name blades on ours. Lamps are shared materials, switched in update.
   */
  _signals() {
    const g = this.group;
    const housing = new THREE.MeshStandardMaterial({ color: '#2d312c', roughness: 0.6 });
    const pole = this._poleMat;
    this._lamps = {};
    for (const ph of ['S', 'H']) this._lamps[ph] = { r: new THREE.MeshBasicMaterial(), y: new THREE.MeshBasicMaterial(), g: new THREE.MeshBasicMaterial() };
    const disc = new THREE.CircleGeometry(0.11, 16);
    // An open-bottomed visor over each lamp (half a tube, its axis towards the traffic).
    const hoodGeo = new THREE.CylinderGeometry(0.13, 0.13, 0.13, 14, 1, true, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
    const hoodMat = new THREE.MeshStandardMaterial({ color: '#2d312c', roughness: 0.6, side: THREE.DoubleSide });
    const backplate = new THREE.MeshStandardMaterial({ color: '#1d1f1c', roughness: 0.7 });
    const head = (x, y, z, fx, fz, ph) => {
      const h = new THREE.Group();
      // The housing hangs from the arm (its top at the head's origin), a lamp in each third,
      // each under a hood, on a yellow-edged backplate.
      this._box(0.36, 1.05, 0.28, housing, 0, -1.05, 0, { parent: h });
      this._box(0.56, 1.25, 0.02, backplate, 0, -1.15, -0.15, { parent: h, cast: false });
      ['r', 'y', 'g'].forEach((k, i) => {
        const y = -0.19 - i * 0.335;
        const d = new THREE.Mesh(disc, this._lamps[ph][k]);
        d.position.set(0, y, 0.142);
        h.add(d);
        const hood = new THREE.Mesh(hoodGeo, hoodMat);
        hood.position.set(0, y, 0.2);
        h.add(hood);
      });
      h.position.set(x, y, z);
      h.rotation.y = Math.atan2(fx, fz);
      g.add(h);
    };
    const mast = (x, z, arms) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 7, 12), pole);
      p.position.set(x, 3.5, z);
      p.castShadow = true;
      g.add(p);
      this.colliders.push({ minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2, name: 'pole' });
      for (const { dx, dz, len, heads } of arms) {
        const arm = this._box(0.1, 0.1, len, pole, x + (dx * len) / 2, 6.4, z + (dz * len) / 2);
        arm.rotation.y = Math.atan2(dx, dz);
        for (const [at, fx, fz, ph] of heads) head(x + dx * at, 6.4, z + dz * at, fx, fz, ph);
      }
      // A pedestal head at eye level too, for the cross street.
    };
    // Our corner: an arm over Spear for traffic coming from the west, one over Howard's
    // southbound lane.
    const cx = HOWARD.near + 0.55;
    const cz = SPEAR.near - 0.55;
    mast(cx, cz, [
      { dx: 0, dz: 1, len: 9, heads: [[19.2 - cz, -1, 0, 'S'], [22.8 - cz, -1, 0, 'S']] },
      { dx: -1, dz: 0, len: 5, heads: [[cx - -20.8, 0, 1, 'H']] },
    ]);
    // The north-west corner: an arm over Howard's northbound lanes.
    const nx = HOWARD.far - 0.55;
    const nz = SPEAR.far + 0.55;
    mast(nx, nz, [{ dx: 1, dz: 0, len: 10, heads: [[-24.65 - nx, 0, -1, 'H'], [-27.95 - nx, 0, -1, 'H']] }]);
    // Near-side heads on the other two corners.
    for (const [x, z, fx, fz, ph] of [[HOWARD.far - 0.55, SPEAR.near - 0.55, -1, 0, 'S'], [HOWARD.near + 0.55, SPEAR.far + 0.55, 0, 1, 'H']]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 10), pole);
      p.position.set(x, 1.8, z);
      g.add(p);
      this.colliders.push({ minX: x - 0.12, maxX: x + 0.12, minZ: z - 0.12, maxZ: z + 0.12, name: 'pole' });
      head(x, 4.6, z, fx, fz, ph);
    }
    // Street-name blades on our corner's pole: each parallel to the street it names.
    for (const [txt, ry, y] of [['SPEAR ST', 0, 3.2], ['HOWARD ST', Math.PI / 2, 3.5]]) {
      const s = blade(textTexture(txt, '#ffffff', '#1f6b3a', 512, 110, 64, 6), 1.3, 0.28);
      s.position.set(cx + (ry ? 0 : 0.7), y, cz + (ry ? 0.7 : 0));
      s.rotation.y = ry;
      g.add(s);
    }
    this._setLamps(0);
  }

  /**
   * The small stuff from Street View: red-brick pavers along 201 Spear's frontage, big planters
   * by the doors, parking meters on Spear, red curbs at the corners, pedestrian signals and push
   * buttons on the crossings, a utility box, a fire-department connection.
   */
  _details() {
    const g = this.group;
    // Brick pavers in a band along the building on both streets (a darker soldier course at the edge).
    const pav = paverTexture();
    const band = (w, d, x, z) => {
      const t = pav.clone();
      t.repeat.set(w / 1.2, d / 1.2);
      t.needsUpdate = true;
      this._flat(w, d, new THREE.MeshStandardMaterial({ map: t, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1 }), x, z, 0.002);
    };
    band(EAST_X - CORNER_X + 0.4, 2.1, (CORNER_X + EAST_X) / 2, FRONT_Z + 1.05);
    band(2.1, FRONT_Z - BACK_Z, CORNER_X - 1.05, (FRONT_Z + BACK_Z) / 2);
    // Two big dark planters with clipped shrubs either side of the doors.
    const pot = new THREE.MeshStandardMaterial({ color: '#2b2c2e', roughness: 0.55, metalness: 0.15 });
    const shrub = new THREE.MeshStandardMaterial({ color: '#4c6b3a', roughness: 0.9, flatShading: true });
    for (const x of [DOOR_MID - 2.6, DOOR_MID + 2.6, 15.0]) {
      const z = FRONT_Z + 0.9;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.36, 0.85, 24), pot);
      p.position.set(x, 0.425, z);
      p.castShadow = p.receiveShadow = true;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.55, 1), shrub);
      b.position.set(x, 1.15, z);
      b.scale.set(1, 0.8, 1);
      b.castShadow = true;
      g.add(p, b);
      this.colliders.push({ minX: x - 0.45, maxX: x + 0.45, minZ: z - 0.45, maxZ: z + 0.45, name: 'planter' });
    }
    // Parking meters along Spear's curb, one per space.
    const meterPost = new THREE.MeshStandardMaterial({ color: '#5d6266', metalness: 0.5, roughness: 0.5 });
    const meterHead = new THREE.MeshStandardMaterial({ color: '#2f3336', metalness: 0.4, roughness: 0.4 });
    const screen = new THREE.MeshBasicMaterial({ color: '#9fd6a0' });
    for (const [x, z, f] of [...[-7, 5, 18, 24, 36, 48].map((x) => [x, SPEAR.near - 0.35, 1]), ...[-1, 12, 26, 33, 46].map((x) => [x, SPEAR.far + 0.35, -1])]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.05, 8), meterPost);
      p.position.set(x, 0.525, z);
      p.castShadow = true;
      g.add(p);
      this._box(0.2, 0.34, 0.16, meterHead, x, 1.05, z);
      const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.07), screen);
      sc.position.set(x, 1.3, z + f * 0.081);
      sc.rotation.y = f > 0 ? 0 : Math.PI;
      g.add(sc);
      this.colliders.push({ minX: x - 0.1, maxX: x + 0.1, minZ: z - 0.1, maxZ: z + 0.1, name: 'meter' });
    }
    // Red curbs (no stopping) either side of each crossing.
    const red = new THREE.MeshStandardMaterial({ color: '#b2382f', roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const [x0, x1, z] of [[HOWARD.near, -9, SPEAR.near - 0.125], [HOWARD.near, -9, SPEAR.far + 0.125], [-50, HOWARD.far, SPEAR.near - 0.125], [-50, HOWARD.far, SPEAR.far + 0.125]]) this._flat(x1 - x0, 0.26, red, (x0 + x1) / 2, z, 0.006);
    for (const [z0, z1, x] of [[4, SPEAR.near, HOWARD.near + 0.125], [SPEAR.far, 40, HOWARD.near + 0.125], [4, SPEAR.near, HOWARD.far - 0.125], [SPEAR.far, 40, HOWARD.far - 0.125]]) this._flat(0.26, z1 - z0, red, x, (z0 + z1) / 2, 0.006);
    // Pedestrian signals on the corner poles, facing across each crossing; push buttons below.
    this._peds = [];
    const pedHousing = new THREE.MeshStandardMaterial({ color: '#2d312c', roughness: 0.6 });
    const ped = (x, z, fx, fz, ph) => {
      const h = new THREE.Group();
      this._box(0.36, 0.36, 0.2, pedHousing, 0, -0.18, 0, { parent: h });
      const face = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: (this._pedTex ??= pedTextures()).hand }));
      face.position.set(0, 0, 0.101);
      h.add(face);
      h.position.set(x, 3.0, z);
      h.rotation.y = Math.atan2(fx, fz);
      g.add(h);
      this._peds.push({ face, ph });
      const btn = new THREE.Group();
      this._box(0.1, 0.16, 0.06, new THREE.MeshStandardMaterial({ color: '#c9a227', roughness: 0.5 }), 0, -0.08, 0, { parent: btn });
      btn.position.set(x + fx * 0.15, 1.1, z + fz * 0.15);
      btn.rotation.y = Math.atan2(fx, fz);
      g.add(btn);
    };
    // Walking across Howard goes with Spear's green, across Spear with Howard's.
    const corners = [[HOWARD.near + 0.55, SPEAR.near - 0.55], [HOWARD.far - 0.55, SPEAR.near - 0.55], [HOWARD.far - 0.55, SPEAR.far + 0.55], [HOWARD.near + 0.55, SPEAR.far + 0.55]];
    for (const [x, z] of corners) {
      const acrossHoward = x > HOWARD.yellow ? -1 : 1; // which way the far side of Howard is
      const acrossSpear = z < 20 ? 1 : -1;
      ped(x + 0.18 * -acrossHoward, z, -acrossHoward, 0, 'S');
      ped(x, z + 0.18 * -acrossSpear, 0, -acrossSpear, 'H');
    }
    // A green utility cabinet and a fire-department standpipe on the Howard side.
    this._box(0.7, 1.3, 0.45, new THREE.MeshStandardMaterial({ color: '#4d5a4a', roughness: 0.6 }), CORNER_X - 2.6, 0, -16.4);
    this.colliders.push({ minX: CORNER_X - 2.95, maxX: CORNER_X - 2.25, minZ: -16.65, maxZ: -16.15, name: 'cabinet' });
    const brass = new THREE.MeshStandardMaterial({ color: '#b08a3e', metalness: 0.85, roughness: 0.3 });
    const fdc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12), brass);
    fdc.rotation.z = Math.PI / 2;
    fdc.position.set(CORNER_X - 0.6, 0.6, 1.4);
    g.add(fdc);
  }

  /** Which phase the lights are in at time t: { S: 'g'|'y'|'r', H: … }. */
  _phase(t) {
    let k = t % CYCLE_T;
    for (const [who, col, len] of CYCLE) {
      if (k < len) return { S: who === 'S' ? col : 'r', H: who === 'H' ? col : 'r' };
      k -= len;
    }
    return { S: 'r', H: 'r' };
  }

  _setLamps(t) {
    const p = (this._lightState = this._phase(t));
    const on = { r: '#ff3b2f', y: '#ffb52e', g: '#3cff8a' };
    const off = { r: '#3a1412', y: '#3a2a10', g: '#123a22' };
    for (const ph of ['S', 'H']) for (const k of ['r', 'y', 'g']) this._lamps[ph][k].color.set(p[ph] === k ? on[k] : off[k]);
    // Walk while that street's light is green; a flashing hand on its yellow.
    if (this._peds && this._pedTex) {
      for (const pd of this._peds) {
        const c = p[pd.ph];
        const map = c === 'g' ? this._pedTex.walk : c === 'y' && Math.floor(t * 2) % 2 ? this._pedTex.off : this._pedTex.hand;
        if (pd.face.material.map !== map) pd.face.material.map = map;
      }
    }
  }

  _carModel(color, len) {
    const car = new THREE.Group();
    const m = (this._carMats ??= {
      glass: new THREE.MeshStandardMaterial({ color: '#1c252c', roughness: 0.1, metalness: 0.6 }),
      tyre: new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.9 }),
      tail: new THREE.MeshBasicMaterial({ color: '#c3121c' }),
      head: new THREE.MeshBasicMaterial({ color: '#fff7e0' }),
      wheel: new THREE.CylinderGeometry(0.33, 0.33, 0.22, 16).rotateZ(Math.PI / 2),
    });
    const body = new THREE.MeshStandardMaterial({ color, metalness: 0.55, roughness: 0.32 });
    this._box(1.8, 0.7, len, body, 0, 0.3, 0, { parent: car });
    this._box(1.62, 0.55, len * 0.5, m.glass, 0, 1.0, -len * 0.04, { parent: car });
    this._box(1.64, 0.06, len * 0.46, body, 0, 1.55, -len * 0.04, { parent: car });
    for (const sx of [-0.8, 0.8])
      for (const sz of [-1, 1]) {
        const w = new THREE.Mesh(m.wheel, m.tyre);
        w.position.set(sx, 0.33, sz * len * 0.33);
        w.castShadow = true;
        w.userData.wheel = true;
        car.add(w);
      }
    for (const sx of [-0.6, 0.6]) {
      this._box(0.32, 0.12, 0.02, m.head, sx, 0.72, len / 2 + 0.01, { parent: car, cast: false });
      this._box(0.32, 0.12, 0.02, m.tail, sx, 0.72, -len / 2 - 0.01, { parent: car, cast: false });
    }
    this.group.add(car);
    return car;
  }

  _cars() {
    const colors = ['#c8ccd0', '#1e2a3a', '#8c1d20', '#f2f2ee', '#2d2f33', '#3d6b8f', '#d9b13b', '#5b5f63'];
    this._carList = [];
    // Moving: two on each of Spear's lanes, Howard's three lanes between them.
    const plan = [[0, -90], [0, 30], [1, -20], [1, 110], [2, 60], [2, -70], [3, -40], [4, 80]];
    plan.forEach(([li, s], i) => {
      const lane = LANES[li];
      const len = 4.2 + (i % 3) * 0.3;
      const car = this._carModel(colors[i % colors.length], len);
      car.rotation.y = lane.axis === 'x' ? (lane.dir * Math.PI) / 2 : lane.dir > 0 ? 0 : Math.PI;
      if (lane.axis === 'x') car.position.set(s, 0, lane.c);
      else car.position.set(lane.c, 0, s);
      this._carList.push({ car, lane, len, speed: 8, max: 8 + (i % 3) * 1.5, honked: 0 });
    });
    // Parked, along both curbs (as in Street View), clear of the entrance and the corners.
    const parked = [
      ...[2, 15.2, 21, 33, 39.5].map((x) => [x, SPEAR.near + 1.2, Math.PI / 2]),
      ...[-6, 4, 16, 28.5, 41].map((x) => [x, SPEAR.far - 1.2, Math.PI / 2]),
      ...[-26, -8, 2].map((z) => [HOWARD.near - 1.0, z, Math.PI]),
    ];
    parked.forEach(([x, z, ry], i) => {
      const car = this._carModel(colors[(i * 3 + 1) % colors.length], 4.4);
      car.position.set(x, 0, z);
      car.rotation.y = ry;
      const [hx, hz] = ry === Math.PI / 2 ? [2.25, 0.95] : [0.95, 2.25];
      this.colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, top: 1.5, name: 'car' });
    });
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
    g.scene.fog = new THREE.Fog('#d3dde4', 70, 430);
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
    this._skyMesh?.position.copy(g.camera.position);
    // The glass doors part for anyone close (a little before you reach them).
    const near = g.players.some((p) => {
      const q = p.walk?.pos;
      return q && Math.abs(q.z - FRONT_Z) < 2.4 && q.x > DOORS.x0 - 1.2 && q.x < DOORS.x1 + 1.2;
    });
    const want = near ? 1 : 0;
    if (want !== this._doorWant) {
      this._doorWant = want;
      g.sfx._noise?.(0.7, { gain: 0.025, freq: 380, q: 0.6 });
    }
    this.doorT += Math.sign(want - this.doorT) * Math.min(Math.abs(want - this.doorT), dt / 0.55);
    const e = this.doorT * this.doorT * (3 - 2 * this.doorT);
    const leafW = (DOORS.x1 - DOORS.x0) / 2;
    for (const l of this._leaves) l.position.x = DOOR_MID + (l.userData.side * leafW) / 2 + l.userData.side * leafW * 0.95 * e;
    // The lights, and the traffic: each car keeps its lane, slows behind the one in front, stops
    // at a red (or a yellow it can still stop for) and for people in the road.
    if (this._lamps) this._setLamps(this._t);
    const light = this._lightState ?? { S: 'g', H: 'g' };
    for (const c of this._carList ?? []) {
      const p = c.car.position;
      const { axis, dir, c: lc, stop: line, phase } = c.lane;
      const s = axis === 'x' ? p.x : p.z;
      let gap = Infinity;
      for (const o of this._carList) {
        if (o === c || o.lane !== c.lane) continue;
        const os = axis === 'x' ? o.car.position.x : o.car.position.z;
        const ahead = (os - s) * dir;
        if (ahead > 0) gap = Math.min(gap, ahead - (o.len + c.len) / 2);
      }
      let person = Infinity;
      for (const pl of g.players) {
        const q = pl.walk?.pos;
        if (!q) continue;
        const across = axis === 'x' ? q.z : q.x;
        const along = axis === 'x' ? q.x : q.z;
        if (Math.abs(across - lc) > 1.6) continue;
        const ahead = (along - s) * dir - c.len / 2;
        if (ahead > -0.5) person = Math.min(person, ahead);
      }
      let red = Infinity;
      const toLine = (line - s) * dir - c.len / 2;
      const col = light[phase];
      if (toLine > -0.2 && (col === 'r' || (col === 'y' && toLine > 5))) red = toLine - 0.3;
      const stop = Math.min(gap - 2.5, person - 1.5, red);
      const target = stop < 0 ? 0 : Math.min(c.max, stop * 1.2);
      c.speed += (target - c.speed) * Math.min(1, dt * (target < c.speed ? 4 : 1.2));
      if (person < 6 && c.speed < 1 && this._t - c.honked > 4) {
        c.honked = this._t;
        g.sfx.honk?.();
      }
      let ns = s + dir * c.speed * dt;
      const [lo, hi] = axis === 'x' ? [-170, 170] : [-160, 160];
      if (ns > hi) ns -= hi - lo;
      if (ns < lo) ns += hi - lo;
      if (axis === 'x') p.x = ns;
      else p.z = ns;
      for (const w of c.car.children) if (w.userData.wheel) w.rotation.x += (c.speed * dt) / 0.33;
      // A whoosh as one goes by close to you.
      if (pos) {
        const close = Math.hypot(p.x - pos.x, p.z - pos.z) < 4.5 && c.speed > 4;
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
    const outside = pos && !this._inLobby(pos.x, pos.z);
    if (pos && this._city) {
      const k = outside ? 1 : this.doorT > 0.3 ? 0.55 : 0.2;
      this._cityK += (k - this._cityK) * Math.min(1, dt * 2);
      this._city.set(this._cityK);
    }
    this.gulls?.update(dt, pos, g.camera.position);
    if (pos && !this._outside && pos.z > FRONT_Z + 1.5) {
      this._outside = true;
      g.emit('streetFirstSteps');
    }
  }
}

// ------------------------------------------------------------------ geometry

/**
 * Walls from y0 to y1 round a footprint (game x/z), plus its roof (and a soffit underneath, when
 * `soffits` is given). Appends [x y z nx ny nz u v] per vertex. Wall UVs count tiles of tw × th
 * metres, each face's centred so windows sit in the middle of the narrow bays.
 */
function extrude(ring, y0, y1, tw, th, walls, roofs, soffits) {
  const pts = [];
  for (const p of ring) {
    const l = pts[pts.length - 1];
    if (!l || Math.hypot(p[0] - l[0], p[1] - l[1]) > 0.05) pts.push(p);
  }
  if (pts.length > 2 && Math.hypot(pts[0][0] - pts.at(-1)[0], pts[0][1] - pts.at(-1)[1]) < 0.05) pts.pop();
  const n = pts.length;
  if (n < 3 || y1 <= y0) return;
  let A = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = pts[i];
    const [x1, z1] = pts[(i + 1) % n];
    A += x0 * z1 - x1 * z0;
  }
  const sgn = A > 0 ? 1 : -1;
  const v1 = (y1 - y0) / th;
  for (let i = 0; i < n; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const len = Math.hypot(dx, dz);
    if (len < 0.01) continue;
    const nx = (sgn * dz) / len;
    const nz = (-sgn * dx) / len;
    // Seen from outside, which end is on the left.
    const [L, R] = dx * nz - dz * nx > 0 ? [a, b] : [b, a];
    const u0 = 0.5 - len / (2 * tw);
    const u1 = 0.5 + len / (2 * tw);
    const v = (p, y, u, vv) => walls.push(p[0], y, p[1], nx, 0, nz, u, vv);
    v(L, y0, u0, 0);
    v(R, y0, u1, 0);
    v(R, y1, u1, v1);
    v(L, y0, u0, 0);
    v(R, y1, u1, v1);
    v(L, y1, u0, v1);
  }
  let tris;
  try {
    tris = THREE.ShapeUtils.triangulateShape(
      pts.map((p) => new THREE.Vector2(p[0], p[1])),
      []
    );
  } catch {
    return;
  }
  for (const out of [roofs, soffits]) {
    if (!out) continue;
    const up = out === roofs;
    const y = up ? y1 : y0;
    for (let [i, j, k] of tris) {
      const [ax, az] = pts[i];
      const [bx, bz] = pts[j];
      const [cx, cz] = pts[k];
      // The cross product's y: positive faces up.
      const cy = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
      if (cy > 0 !== up) [j, k] = [k, j];
      for (const q of [i, j, k]) out.push(pts[q][0], y, pts[q][1], 0, up ? 1 : -1, 0, 0, 0);
    }
  }
}

/** A two-faced sign: the same face on both sides, each reading the right way round. */
function blade(map, w, h) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ map });
  for (const ry of [0, Math.PI]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.rotation.y = ry;
    m.position.z = ry ? -0.006 : 0.006;
    g.add(m);
  }
  return g;
}

function mulberry(a) {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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

/** Brick courses over a whole canvas (hue/lightness ranges give the brick its colour). */
function bricks(x, w, h, course, hue, light) {
  for (let r = 0; r < h; r += course)
    for (let u = ((r / course) % 2) * -(course * 1.5); u < w; u += course * 3) {
      x.fillStyle = `hsl(${hue + Math.random() * 8}, ${36 + Math.random() * 14}%, ${light + Math.random() * 9}%)`;
      x.fillRect(u + 0.5, r + 0.5, course * 3 - 1, course - 1);
    }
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
  return tex(c);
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

/** 201 Spear above the ground floor: red-brown brick, one deep-set window per bay per floor (2.9 × 4.46 m). */
function spearTexture() {
  const W = 128;
  const H = 197;
  const px = W / 2.9;
  const [c, x] = canvas(W, H);
  x.fillStyle = '#7a4232';
  x.fillRect(0, 0, W, H);
  bricks(x, W, H, 3, 8, 27);
  const ww = 1.75 * px;
  const wh = 2.55 * px;
  const wx = (W - ww) / 2;
  const wy = H - (0.85 + 2.55) * px;
  x.fillStyle = 'rgba(20,10,8,0.45)';
  x.fillRect(wx - 4, wy - 4, ww + 8, wh + 6);
  const gl = x.createLinearGradient(0, wy, 0, wy + wh);
  gl.addColorStop(0, '#6f8698');
  gl.addColorStop(0.45, '#3a4752');
  gl.addColorStop(1, '#252d34');
  x.fillStyle = gl;
  x.fillRect(wx, wy, ww, wh);
  x.fillStyle = '#1d2226';
  x.fillRect(wx + ww / 2 - 1, wy, 2, wh);
  x.fillRect(wx, wy + wh * 0.22, ww, 2);
  x.fillStyle = '#a08f7c';
  x.fillRect(wx - 4, wy + wh, ww + 8, 4);
  return tex(c);
}

/** The Folger Coffee Company Building's brick, one bay (4.6 m) its whole height (18 m). */
function folgerTexture() {
  const W = 128;
  const H = 500;
  const px = H / 18;
  const [c, x] = canvas(W, H);
  const Y = (m) => H - m * px;
  x.fillStyle = '#8a4834';
  x.fillRect(0, 0, W, H);
  bricks(x, W, H, 3, 10, 30);
  // A stone base and the arched ground-floor openings (doors and old loading bays).
  x.fillStyle = '#b8b0a3';
  x.fillRect(0, Y(0.7), W, 0.7 * px);
  const aw = 3.0 * px;
  const ax = (W - aw) / 2;
  x.fillStyle = '#3b332d';
  x.fillRect(ax, Y(3.6), aw, 3.6 * px);
  x.beginPath();
  x.arc(W / 2, Y(3.6), aw / 2, Math.PI, 0);
  x.fill();
  x.strokeStyle = '#c9bfae';
  x.lineWidth = 3;
  x.beginPath();
  x.arc(W / 2, Y(3.6), aw / 2 + 2, Math.PI, 0);
  x.stroke();
  // A stone band, three floors of tall windows with arched heads and white sills, a cornice.
  x.fillStyle = '#cfc6b6';
  x.fillRect(0, Y(5.6), W, 0.3 * px);
  const ww = 1.5 * px;
  for (const y0 of [6.4, 10.2, 14.0]) {
    const wx = (W - ww) / 2;
    x.fillStyle = '#e6dfd2';
    x.fillRect(wx - 3, Y(y0 + 2.5), ww + 6, 2.5 * px + 4);
    x.fillStyle = '#323a41';
    x.fillRect(wx, Y(y0 + 2.4), ww, 2.4 * px);
    x.beginPath();
    x.arc(W / 2, Y(y0 + 2.4), ww / 2, Math.PI, 0);
    x.fill();
    x.fillStyle = '#e6dfd2';
    x.fillRect(wx, Y(y0 + 1.2), ww, 2);
  }
  x.fillStyle = '#cfc6b6';
  x.fillRect(0, 0, W, 0.8 * px);
  x.fillStyle = 'rgba(0,0,0,0.25)';
  x.fillRect(0, 0.8 * px, W, 3);
  return tex(c);
}

/** White concrete bands and ribbon windows (the Rincon towers, MIRA): 3 m × one 3.3 m floor. */
function ribbonTexture() {
  const W = 128;
  const H = 141;
  const px = H / 3.3;
  const [c, x] = canvas(W, H);
  x.fillStyle = '#e4e1da';
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < 400; i++) {
    x.fillStyle = `rgba(120,115,105,${Math.random() * 0.06})`;
    x.fillRect(Math.random() * W, Math.random() * H, 2, 2);
  }
  const gl = x.createLinearGradient(0, H - 2.6 * px, 0, H - 1.0 * px);
  gl.addColorStop(0, '#7f97a8');
  gl.addColorStop(1, '#3d4b56');
  x.fillStyle = gl;
  x.fillRect(0, H - 2.6 * px, W, 1.6 * px);
  x.fillStyle = '#cfd4d6';
  for (let u = 0; u < W; u += W / 2) x.fillRect(u, H - 2.6 * px, 2, 1.6 * px);
  x.fillStyle = 'rgba(0,0,0,0.18)';
  x.fillRect(0, H - 2.6 * px - 3, W, 3);
  return tex(c);
}

/** A ground-floor bay of glass (4.6 m square): dark glass, a transom bar, planters inside. */
function glazingTexture() {
  const [c, x] = canvas(256);
  const gl = x.createLinearGradient(0, 0, 0, 256);
  gl.addColorStop(0, '#74889a');
  gl.addColorStop(0.5, '#3f4c57');
  gl.addColorStop(1, '#4a4338');
  x.fillStyle = gl;
  x.fillRect(0, 0, 256, 256);
  // Warm light and planters inside.
  x.fillStyle = 'rgba(255,226,180,0.18)';
  x.fillRect(0, 120, 256, 136);
  for (let i = 0; i < 14; i++) {
    x.fillStyle = `rgba(${30 + Math.random() * 20},${48 + Math.random() * 20},${34},0.55)`;
    x.beginPath();
    x.arc(8 + i * 18 + Math.random() * 8, 236 - Math.random() * 10, 7 + Math.random() * 6, 0, Math.PI * 2);
    x.fill();
  }
  x.fillStyle = 'rgba(255,255,255,0.12)';
  x.beginPath();
  x.moveTo(30, 0);
  x.lineTo(110, 0);
  x.lineTo(40, 256);
  x.lineTo(0, 256);
  x.fill();
  x.fillStyle = '#25282b';
  x.fillRect(0, 0, 256, 5);
  x.fillRect(0, 58, 256, 5);
  x.fillRect(0, 248, 256, 8);
  x.fillRect(126, 0, 4, 256);
  return tex(c);
}

/** Generic precast facade: panels and punched windows (one tile = 4 bays × 4 floors). */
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
  x.fillStyle = '#9a8e82';
  x.fillRect(0, 0, 256, 256);
  bricks(x, 256, 256, 8, 8, 27);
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

/** A cast-iron tree grate: a square frame, concentric rings of radial slots, the trunk hole (alpha). */
function grateTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#000';
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#fff'; // iron (the alpha map: slots and the trunk hole are black)
  x.fillRect(0, 0, 256, 256);
  x.fillStyle = '#000';
  for (let r = 40; r < 120; r += 16) {
    const n = Math.round((r * 2 * Math.PI) / 14);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      x.save();
      x.translate(128 + Math.cos(a) * (r + 6), 128 + Math.sin(a) * (r + 6));
      x.rotate(a);
      x.fillRect(-5, -2, 10, 4);
      x.restore();
    }
  }
  x.beginPath();
  x.arc(128, 128, 30, 0, Math.PI * 2);
  x.fill();
  // Seams between the halves.
  x.fillRect(126, 0, 4, 98);
  x.fillRect(126, 158, 4, 98);
  const t = tex(c, false);
  t.colorSpace = THREE.NoColorSpace;
  return t;
}

/** Red clay pavers in a running bond (one tile = 1.2 m). */
function paverTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#7d5a4a';
  x.fillRect(0, 0, 256, 256);
  const h = 256 / 12;
  for (let r = 0; r < 12; r++)
    for (let u = (r % 2) * -21; u < 256; u += 42) {
      x.fillStyle = `hsl(${10 + Math.random() * 10}, ${28 + Math.random() * 12}%, ${38 + Math.random() * 10}%)`;
      x.fillRect(u + 1, r * h + 1, 40, h - 2);
    }
  return tex(c);
}

/** Pedestrian signal faces: the orange hand, the white walking person, and dark. */
function pedTextures() {
  const face = (draw) => {
    const [c, x] = canvas(128);
    x.fillStyle = '#121212';
    x.fillRect(0, 0, 128, 128);
    draw?.(x);
    return tex(c, false);
  };
  const hand = face((x) => {
    x.fillStyle = '#ff8a1e';
    x.fillRect(46, 58, 38, 40);
    for (let i = 0; i < 4; i++) x.fillRect(46 + i * 10, 26 + Math.abs(i - 1.5) * 4, 7, 36);
    x.fillRect(80, 64, 18, 8);
  });
  const walk = face((x) => {
    x.fillStyle = '#f4f4ee';
    x.beginPath();
    x.arc(64, 26, 9, 0, Math.PI * 2);
    x.fill();
    x.lineWidth = 9;
    x.lineCap = 'round';
    x.strokeStyle = '#f4f4ee';
    x.beginPath();
    x.moveTo(64, 40);
    x.lineTo(60, 72);
    x.moveTo(60, 72);
    x.lineTo(46, 104);
    x.moveTo(60, 72);
    x.lineTo(76, 104);
    x.moveTo(62, 48);
    x.lineTo(46, 66);
    x.moveTo(62, 48);
    x.lineTo(80, 62);
    x.stroke();
  });
  return { hand, walk, off: face() };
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
