import * as THREE from 'three';
import { WALL_X, ELEVATOR_CAM_RECTS } from './Elevator.js';
import { Gulls } from './Gulls.js';
import { Seats } from './Seats.js';
import { withInteriors } from './interiorWindows.js';
import { loadCars, makeCar } from './Cars.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * The ground floor of 201 Spear: the lobby, and out through its glass doors, the corner of Spear
 * and Howard on a sunny afternoon. Like the roof, it shares the game's coordinates with the office
 * (the elevator car is in the same place on every floor) and is swapped in while the elevator's
 * doors are shut.
 *
 * The lobby follows the real one (from photos taken there): pale limestone with dark stone bars,
 * a charcoal rug and pale lounge chairs, a white reception desk in front of tall walnut fins,
 * white glass walls, the tenant lounge behind glass, glass doors through to the café, the lifts in
 * stainless portals with a runner down the bank, snake plants in long troughs along the windows.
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
// The lobby, as the real one is laid out (from a sketch and photos taken there). Coming in off
// Spear St: the lift lobby straight ahead (two rows of three, ours the front one on the right),
// the reception desk on the right with the tenant lounge beyond it, the sitting area on the left
// behind a long walnut divider, and behind that a corridor to the café's glass doors.
const LOBBY = { minX: -6, maxX: WALL_X, minZ: 1.6, maxZ: FRONT_Z, h: 4.6 };
// The lift lobby: a hall straight back from the doors, lifts on both sides, then a few metres more
// of hall to glass doors out the back.
const LIFTS = { minX: 4.6, maxX: WALL_X, minZ: -7.0, maxZ: 1.6 };
// East of the lifts' line in front of the car: the reception desk and the tenant lounge.
const VEST = { minX: WALL_X, maxX: 12.6, minZ: 1.9, maxZ: FRONT_Z };
const DOORS = { x0: 4.4, x1: 6.8, h: 2.6 };
const DOOR_MID = (DOORS.x0 + DOORS.x1) / 2;
// Spear St runs along x: curb lines and the building line across the street.
const SPEAR = { near: 15.0, far: 30.0, farWall: 34.5 };
// Howard St runs along z: curb lines, the building line across it, its double yellow.
const HOWARD = { near: -17.1, far: -35.2, farWall: -40, yellow: -22.8 };
// You can walk this far each way (the sidewalks are barricaded beyond).
const WALK = { west: -44, east: 58, south: -28, north: 37.5 };
// The reception desk (it runs along z and faces west, the way in), in front of walnut fins.
const DESK = { x: 8.35, z: 4.9, len: 3.2 };
const RUG = { x: -1.4, z: 6.3, w: 6.4, d: 3.0 };
// The walnut divider between the sitting area and the corridor to the café.
const DIVIDER = { x0: -3.3, x1: 4.0, z: 3.75, d: 0.36 };
// Frameless glass doors through the west wall into the café, at the corridor's end.
const CAFE_LINK = { z0: 1.8, z1: 3.4 };
// The tenant lounge, behind glass beyond the desk; its door near the lifts.
const TENANT = { minX: 9.9, maxX: 12.6, minZ: 1.9, maxZ: FRONT_Z, door0: 2.35, door1: 3.45 };
// A dark runner down the lift lobby.
const RUNNER = { x: 6.05, z: -2.7, w: 1.2, d: 8.0 };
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
// The roadway sits a curb's height below the sidewalks.
const ROAD_Y = -0.15;
const CURB_W = 0.25;
const RAMP_D = 1.2;
// Curb ramps where the crosswalks meet the curbs, kept clear of each corner's flat landing:
// [axis the curb runs along, curb line, the sidewalk's side (+1/−1), span along the curb].
const RAMPS = [
  ['x', 15.0, -1, -15.6, -12.8], ['x', 30.0, 1, -15.6, -12.8],
  ['x', 15.0, -1, -39.4, -36.7], ['x', 30.0, 1, -39.4, -36.7],
  ['z', -17.1, 1, 10.8, 13.6], ['z', -35.2, -1, 10.8, 13.6],
  ['z', -17.1, 1, 31.4, 34.2], ['z', -35.2, -1, 31.4, 34.2],
];
const SPEAR_ZONE = { id: 'street', name: 'Spear St' };
const HOWARD_ZONE = { id: 'howard', name: 'Howard St' };
const LOBBY_ZONE = { id: 'lobby', name: 'Lobby' };
const CAFE_ZONE = { id: 'cafe', name: 'Corner Café' };
// The café in the corner bays, behind the glass on both streets; its door on Howard.
const CAFE = { minX: -13.7, maxX: -6.25, minZ: -10.2, maxZ: 8.8, h: 4.6 };
const CAFE_DOOR = { z0: -6.2, z1: -4.6 };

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
      { minX: LIFTS.minX + R, maxX: LIFTS.maxX - R, minZ: LIFTS.minZ + R, maxZ: LOBBY.minZ + R + 0.1 },
      { minX: LOBBY.maxX - R - 0.2, maxX: TENANT.minX - R, minZ: VEST.minZ + R, maxZ: FRONT_Z - 0.08 - R },
      { minX: DOORS.x0 + R, maxX: DOORS.x1 - R, minZ: FRONT_Z - 0.6, maxZ: FRONT_Z + 0.6 },
      // Through the glass doors to the café; the tenant lounge and its door.
      { minX: LOBBY.minX - 0.7, maxX: LOBBY.minX + 0.6, minZ: CAFE_LINK.z0 + R, maxZ: CAFE_LINK.z1 - R },
      { minX: TENANT.minX + R, maxX: TENANT.maxX - R, minZ: TENANT.minZ + R, maxZ: FRONT_Z - 0.08 - R },
      { minX: TENANT.minX - 0.6, maxX: TENANT.minX + 0.6, minZ: TENANT.door0 + R, maxZ: TENANT.door1 - R },
      // Spear St, Howard St, the plaza at the east end.
      { minX: WALK.west, maxX: WALK.east, minZ: FRONT_Z + 0.08 + R, maxZ: SPEAR.farWall - R },
      { minX: HOWARD.farWall + R, maxX: CORNER_X - R, minZ: WALK.south, maxZ: WALK.north },
      { minX: EAST_X + R, maxX: WALK.east, minZ: BACK_Z - 0.5, maxZ: FRONT_Z + 0.6 },
    ];
    this.camRects = [
      { minX: LOBBY.minX + 0.02, maxX: LOBBY.maxX - 0.1, minZ: LOBBY.minZ + 0.1, maxZ: FRONT_Z - 0.1, top: LOBBY.h - 0.15 },
      { minX: LIFTS.minX + 0.1, maxX: LIFTS.maxX - 0.1, minZ: LIFTS.minZ + 0.1, maxZ: LOBBY.minZ + 0.3, top: LOBBY.h - 0.15 },
      { minX: LOBBY.maxX - 0.3, maxX: TENANT.minX - 0.1, minZ: VEST.minZ + 0.1, maxZ: FRONT_Z - 0.1, top: LOBBY.h - 0.15 },
      { minX: DOORS.x0 + 0.05, maxX: DOORS.x1 - 0.05, minZ: FRONT_Z - 0.6, maxZ: FRONT_Z + 0.6, top: DOORS.h - 0.1 },
      { minX: LOBBY.minX - 0.7, maxX: LOBBY.minX + 0.6, minZ: CAFE_LINK.z0 + 0.05, maxZ: CAFE_LINK.z1 - 0.05, top: 2.5 },
      { minX: TENANT.minX + 0.1, maxX: TENANT.maxX - 0.05, minZ: TENANT.minZ + 0.05, maxZ: FRONT_Z - 0.1, top: LOBBY.h - 0.15 },
      { minX: TENANT.minX - 0.6, maxX: TENANT.minX + 0.6, minZ: TENANT.door0 + 0.05, maxZ: TENANT.door1 - 0.05, top: 2.5 },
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
    return (this._built ??= Promise.all([loadJson('/assets/view/street.json').catch((e) => (console.warn('lobby', e), null)), loadJson('/assets/view/bayview.json').catch(() => null), loadCars()])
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
    if (x > CAFE.minX + 0.05 && x < CAFE.maxX && z > CAFE.minZ && z < CAFE.maxZ) return CAFE_ZONE;
    // Beside the building on Howard, or up Howard past the Folger building; else Spear St.
    const howard = (z < FRONT_Z && x < EAST_X) || (z > SPEAR.farWall && x < -15);
    return howard ? HOWARD_ZONE : SPEAR_ZONE;
  }

  /** Ground height: sidewalks at 0, the roadway a curb below, ramps between at the crosswalks. */
  groundAt(x, z) {
    for (const [ax, c, side, a0, a1] of RAMPS) {
      const [u, v] = ax === 'x' ? [x, z] : [z, x];
      const t = ((v - c) * side) / RAMP_D;
      if (u > a0 && u < a1 && t > 0 && t < 1) return ROAD_Y * (1 - t);
    }
    const inSpear = z > SPEAR.near && z < SPEAR.far;
    const inHoward = x > HOWARD.far && x < HOWARD.near;
    if (inHoward && !inSpear && x > -32.8 && x < -32.0 && (z < SPEAR.near - 4.4 || z > SPEAR.far + 4.4)) return ROAD_Y + 0.12;
    return inSpear || inHoward ? ROAD_Y : 0;
  }

  surfaceAt(x, z) {
    if (x > CAFE.minX && x < CAFE.maxX && z > CAFE.minZ && z < CAFE.maxZ) return 'wood';
    if (Math.abs(x - RUG.x) < RUG.w / 2 && Math.abs(z - RUG.z) < RUG.d / 2) return 'carpet';
    if (Math.abs(x - RUNNER.x) < RUNNER.w / 2 && Math.abs(z - RUNNER.z) < RUNNER.d / 2) return 'carpet';
    if (x > TENANT.minX && x < TENANT.maxX && z > TENANT.minZ && z < TENANT.maxZ) return 'carpet';
    return 'concrete';
  }

  // ------------------------------------------------------------------ build

  _build(street, bay) {
    this._lights();
    this._sky();
    this._merged(() => this._lobbyShell());
    this._entrance();
    this._reception();
    this._lounge();
    this._merged(() => this._divider());
    this._merged(() => this._lobbyDetail());
    this._merged(() => this._tenantLounge());
    this._cafeDoors();
    this._tenantChairs();
    this._merged(() => this._elevatorBank());
    this._groundFloor();
    this._merged(() => this._cafe());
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
    for (const [x, z] of [[-3.2, 6.2], [0.6, 2.6], [1.2, 6.4], [6.05, -1.6], [6.05, -5.4], [8.4, 5.2], [11.2, 4.6]]) {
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
    const X0 = L.minX;
    const X1 = VEST.maxX;
    const Z0 = LIFTS.minZ;
    // Limestone with dark stone bars, one floor under the whole ground floor.
    const fl = limestoneTexture();
    fl.repeat.set((X1 - X0) / 3, (FRONT_Z - Z0) / 3);
    this._flat(X1 - X0, FRONT_Z - Z0, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.3, metalness: 0.02 }), (X0 + X1) / 2, (Z0 + FRONT_Z) / 2);
    // Ceiling, solid to the sun so only what comes through the glass lands inside.
    const ceilMat = new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.9, side: THREE.DoubleSide });
    this._box(X1 - X0 + 0.4, 0.3, FRONT_Z - Z0 + 0.4, ceilMat, (X0 + X1) / 2, L.h, (Z0 + FRONT_Z) / 2);
    // Recessed lights: square trims with three heads, and round pinholes between.
    const spots = [];
    const pins = [];
    for (let x = X0 + 1.0; x < TENANT.minX - 0.4; x += 1.8) for (let z = L.minZ + 0.9; z < FRONT_Z - 0.5; z += 1.8) ((Math.round(x * 10 + z * 7) % 2 ? spots : pins).push([x, z]));
    for (let z = LIFTS.minZ + 0.6; z < LIFTS.maxZ; z += 1.4) spots.push([(LIFTS.minX + LIFTS.maxX) / 2, z]);
    const dl = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.13), new THREE.MeshBasicMaterial({ map: tripleTexture() }), spots.length);
    const m = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    spots.forEach(([x, z], i) => dl.setMatrixAt(i, m.clone().setPosition(x, L.h - 0.005, z)));
    g.add(dl);
    const pl = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: '#fff6e6' }), pins.length);
    pins.forEach(([x, z], i) => pl.setMatrixAt(i, m.clone().setPosition(x, L.h - 0.005, z)));
    g.add(pl);
    // A long black slot diffuser parallel to the glass, and a light trough along it.
    this._box(X1 - X0 - 0.6, 0.01, 0.07, new THREE.MeshBasicMaterial({ color: '#141414' }), (X0 + X1) / 2, L.h - 0.012, FRONT_Z - 1.6, { cast: false });
    this._box(X1 - X0 - 0.4, 0.01, 0.22, new THREE.MeshBasicMaterial({ color: '#fff7ea' }), (X0 + X1) / 2, L.h - 0.012, FRONT_Z - 0.35, { cast: false });

    const wall = (this._wallMat = new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.85 }));
    this._satin = new THREE.MeshStandardMaterial({ color: '#c6c9cc', metalness: 0.4, roughness: 0.3, map: brushedTexture() });
    const whiteGlass = (this._whiteGlass = new THREE.MeshStandardMaterial({ color: '#eef0ee', roughness: 0.06, metalness: 0.15 }));
    const joint = new THREE.MeshStandardMaterial({ color: '#b9bcbc', roughness: 0.4 });
    const cove = new THREE.MeshBasicMaterial({ color: '#fff3df' });
    const base = new THREE.MeshStandardMaterial({ color: '#3d3d3f', roughness: 0.4 });
    const C0 = CAFE_LINK.z0;
    const C1 = CAFE_LINK.z1;
    // White back-painted glass in tall panels, a joint between each; along a wall at `at`,
    // facing `dir` (+1/−1) on `axis` ('x': a wall along z at x = at; 'z': along x at z = at).
    const panels = (axis, at, dir, a0, a1) => {
      const n = Math.max(1, Math.round((a1 - a0) / 1.5));
      const w = (a1 - a0) / n;
      const o = at + dir * 0.012;
      for (let i = 0; i < n; i++) {
        const c = a0 + (i + 0.5) * w;
        if (axis === 'x') this._box(0.02, L.h - 0.45, w - 0.012, whiteGlass, o, 0.1, c, { cast: false });
        else this._box(w - 0.012, L.h - 0.45, 0.02, whiteGlass, c, 0.1, o, { cast: false });
      }
      for (let i = 0; i <= n; i++) {
        const c = a0 + i * w;
        if (axis === 'x') this._box(0.016, L.h - 0.45, 0.012, joint, at + dir * 0.008, 0.1, c, { cast: false });
        else this._box(0.012, L.h - 0.45, 0.016, joint, c, 0.1, at + dir * 0.008, { cast: false });
      }
      const mid = (a0 + a1) / 2;
      if (axis === 'x') {
        this._box(0.02, 0.04, a1 - a0, cove, at + dir * 0.03, L.h - 0.3, mid, { cast: false });
        this._box(0.02, 0.1, a1 - a0, base, at + dir * 0.01, 0, mid, { cast: false });
      } else {
        this._box(a1 - a0, 0.04, 0.02, cove, mid, L.h - 0.3, at + dir * 0.03, { cast: false });
        this._box(a1 - a0, 0.1, 0.02, base, mid, 0, at + dir * 0.01, { cast: false });
      }
    };
    const wallX = (x, z0, z1, y0 = 0, h = L.h) => this._box(0.2, h, z1 - z0, wall, x, y0, (z0 + z1) / 2);
    const wallZ = (z, x0, x1, y0 = 0, h = L.h) => this._box(x1 - x0, h, 0.2, wall, (x0 + x1) / 2, y0, z);
    const block = (minX, maxX, minZ, maxZ) => this.colliders.push({ minX, maxX, minZ, maxZ, name: 'wall' });
    // West wall (the café behind it), round the café's glass doors.
    wallX(X0 - 0.1, L.minZ - 0.2, C0);
    wallX(X0 - 0.1, C1, FRONT_Z);
    wallX(X0 - 0.1, C0, C1, 2.5, L.h - 2.5);
    panels('x', X0, 1, L.minZ, C0 - 0.08);
    panels('x', X0, 1, C1 + 0.08, FRONT_Z - 0.15);
    block(X0 - 1, X0, L.minZ - 1, C0);
    block(X0 - 1, X0, C1, FRONT_Z);
    // North wall of the hall: the corridor's white wall, from the café to the lift lobby.
    wallZ(L.minZ - 0.1, X0 - 0.2, LIFTS.minX);
    panels('z', L.minZ, 1, X0 + 0.05, LIFTS.minX - 0.05);
    block(X0 - 1, LIFTS.minX, L.minZ - 1, L.minZ);
    // The lift lobby's walls: the west row's wall, ours on the east (round the car's doorway,
    // z 0 … 1.1, 2.2 high), the glass doors at the back.
    wallX(LIFTS.minX - 0.1, Z0 - 0.2, L.minZ);
    block(LIFTS.minX - 1, LIFTS.minX, Z0 - 1, L.minZ);
    const ex = WALL_X + 0.1;
    wallX(ex, Z0 - 0.2, 0);
    wallX(ex, 1.1, VEST.minZ + 0.05);
    wallX(ex, 0, 1.1, 2.2, L.h - 2.2);
    block(WALL_X, WALL_X + 1, Z0 - 1, 0);
    block(WALL_X, WALL_X + 1, 1.1, VEST.minZ);
    // East of the lifts: the south wall over the car's side, the east end.
    wallZ(VEST.minZ - 0.1, WALL_X + 0.2, X1 + 0.2);
    wallX(X1 + 0.1, VEST.minZ, FRONT_Z);
    block(WALL_X, X1 + 1, VEST.minZ - 1, VEST.minZ);
    block(X1, X1 + 1, VEST.minZ - 1, FRONT_Z);
    // The hall runs on through the lift lobby to glass doors out the back, onto a planted court.
    const back = Z0;
    const lm = (LIFTS.minX + LIFTS.maxX) / 2;
    const glass = new THREE.MeshPhysicalMaterial({ color: '#d6e6ec', roughness: 0.04, metalness: 0, transmission: 0.9, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    const bp = new THREE.Mesh(new THREE.BoxGeometry(LIFTS.maxX - LIFTS.minX, L.h, 0.02), glass);
    bp.position.set(lm, L.h / 2, back);
    g.add(bp);
    for (const x of [LIFTS.minX + 0.04, lm - 1.1, lm, lm + 1.1, LIFTS.maxX - 0.04]) this._box(0.06, L.h, 0.08, this._satin, x, 0, back);
    this._box(LIFTS.maxX - LIFTS.minX, 0.08, 0.08, this._satin, lm, 2.6, back);
    for (const dx of [-0.1, 0.1]) this._box(0.025, 1.3, 0.04, this._satin, lm + dx, 0.5, back + 0.05, { cast: false });
    block(LIFTS.minX - 1, LIFTS.maxX + 1, Z0 - 1, Z0 + 0.05);
    const pz = back - 3.6;
    this._flat(9, 7.2, new THREE.MeshStandardMaterial({ color: '#cfc8ba', roughness: 0.8 }), lm, pz);
    this._box(9, 0.9, 0.7, new THREE.MeshStandardMaterial({ color: '#d9d2c4', roughness: 0.8 }), lm, 0, pz - 2.4);
    this._box(9, 4.2, 0.3, new THREE.MeshStandardMaterial({ color: '#c9c1b2', roughness: 0.85 }), lm, 0, pz - 3.0);
    for (const sx of [-1, 1]) this._box(0.3, 4.2, 7.2, new THREE.MeshStandardMaterial({ color: '#c9c1b2', roughness: 0.85 }), lm + sx * 4.5, 0, pz);
    const leaves = new THREE.MeshStandardMaterial({ color: '#5d7a45', roughness: 0.9, flatShading: true });
    for (let i = 0; i < 10; i++) {
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 0), leaves);
      b.position.set(lm - 4 + i * 0.9, 1.0, pz - 2.4);
      g.add(b);
    }
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 2.6, 7), new THREE.MeshStandardMaterial({ color: '#6b5a48', roughness: 0.9 }));
    trunk.position.set(lm + 0.4, 1.3, back - 2.4);
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), leaves);
    crown.position.set(lm + 0.4, 3.2, back - 2.4);
    g.add(trunk, crown);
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
    // The entrance mat inside the doors, with the building's 201 SPEAR mark woven in.
    this._flat(DOORS.x1 - DOORS.x0 + 0.6, 2.4, new THREE.MeshStandardMaterial({ map: entryMatTexture(), roughness: 1 }), DOOR_MID, z - 1.45, 0.004);
    // A hand-sanitiser stand by the doors.
    const stand = new THREE.MeshStandardMaterial({ color: '#c3c7cb', metalness: 0.7, roughness: 0.3 });
    this._box(0.3, 0.02, 0.24, stand, DOORS.x0 - 0.55, 0, z - 1.0);
    this._box(0.08, 1.15, 0.05, stand, DOORS.x0 - 0.55, 0, z - 1.0);
    this._box(0.12, 0.22, 0.08, new THREE.MeshStandardMaterial({ color: '#f2f2ef', roughness: 0.4 }), DOORS.x0 - 0.55, 1.15, z - 1.0);
    this.colliders.push({ minX: DOORS.x0 - 0.72, maxX: DOORS.x0 - 0.38, minZ: z - 1.14, maxZ: z - 0.86, name: 'stand' });
  }

  /** The reception desk on the right as you come in, along the lifts' line, facing the way in. */
  _reception() {
    // Built facing +z round the origin, then turned to face west at DESK.
    const real = this.group;
    const g = (this.group = new THREE.Group());
    g.position.set(DESK.x, 0, DESK.z);
    g.rotation.y = -Math.PI / 2;
    real.add(g);
    const x = 0;
    const z = 0;
    const { len } = DESK;
    const white = new THREE.MeshStandardMaterial({ color: '#f1f0ec', roughness: 0.35 });
    const top = new THREE.MeshStandardMaterial({ color: '#fafaf8', roughness: 0.15 });
    // The desk: a white block with a raised transaction ledge facing the doors' side (north).
    this._box(len, 1.08, 0.5, white, x, 0, z + 0.25);
    this._box(len + 0.06, 0.04, 0.6, top, x, 1.08, z + 0.27);
    this._box(len, 0.76, 0.75, white, x, 0, z - 0.35);
    this._box(len, 0.03, 0.8, top, x, 0.76, z - 0.35);
    // The gray recessed panel at the desk's front end, as in the real one.
    this._box(1.1, 0.62, 0.02, new THREE.MeshStandardMaterial({ color: '#6c6e70', roughness: 0.5, metalness: 0.2 }), x + len / 2 - 0.62, 0.08, z + 0.51, { cast: false });
    this._box(len - 0.1, 0.07, 0.48, new THREE.MeshStandardMaterial({ color: '#8b8d8f', roughness: 0.5 }), x, 0, z + 0.25, { cast: false });
    // A white orchid in a white vase on the ledge.
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.08, 0.26, 18), white);
    vase.position.set(x + len / 2 - 0.35, 1.25, z + 0.32);
    g.add(vase);
    const petal = new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.6 });
    const stem = new THREE.MeshStandardMaterial({ color: '#4d6b3a', roughness: 0.8 });
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.45, 4), stem);
      st.position.set(vase.position.x + Math.cos(a) * 0.04, 1.6, vase.position.z + Math.sin(a) * 0.04);
      st.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
      g.add(st);
      for (let j = 0; j < 4; j++) {
        const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 5), petal);
        f.scale.set(1, 0.55, 1);
        f.position.set(vase.position.x + Math.cos(a) * (0.09 + j * 0.035), 1.72 - j * 0.04, vase.position.z + Math.sin(a) * (0.09 + j * 0.035));
        g.add(f);
      }
    }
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
    this.group = real;
    // In world terms: the ledge faces west at x = DESK.x - 0.55, the bell at the street end.
    this.colliders.push({ minX: DESK.x - 0.55, maxX: DESK.x + 0.75, minZ: DESK.z - len / 2 - 0.05, maxZ: DESK.z + len / 2 + 0.05, top: 1.1, name: 'desk' });
    this.spots.push({ id: 'reception', label: 'Ring the bell', x: DESK.x - 1.05, z: DESK.z + 0.3, r: 0.9, act: () => this._ring() });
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
    const rt = rugTexture();
    rt.repeat.set(RUG.w / 1.1, RUG.d / 1.1);
    this._flat(RUG.w, RUG.d, new THREE.MeshStandardMaterial({ map: rt, roughness: 1 }), RUG.x, RUG.z, 0.005);
    this._box(RUG.w, 0.012, 0.04, new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 1 }), RUG.x, 0, RUG.z - RUG.d / 2, { cast: false });
    this._box(RUG.w, 0.012, 0.04, new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 1 }), RUG.x, 0, RUG.z + RUG.d / 2, { cast: false });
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
    dir.position.set(LOBBY.minX + 0.03, 1.55, 6.0);
    dir.rotation.y = Math.PI / 2;
    g.add(dir);
    this.spots.push({ id: 'directory', label: 'Read the directory', x: LOBBY.minX + 0.9, z: 6.0, r: 0.8, act: () => this.game.hud.message('Directory', 'Comfy Org — 17th floor. The roof is “staff only”, which nobody has ever enforced.', 2.8) });
  }

  /** A freestanding wall of walnut fins on a dark core from a0 to a1, along x at z = at (or along z at x = at). */
  _finWall(a0, a1, at, alongZ) {
    const g = this.group;
    const len = a1 - a0;
    const h = LOBBY.h - 0.1;
    const mid = (a0 + a1) / 2;
    const core = alongZ ? [0.06, len] : [len, 0.06];
    this._box(core[0], LOBBY.h, core[1], new THREE.MeshStandardMaterial({ color: '#2a1a12', roughness: 0.7 }), alongZ ? at : mid, 0, alongZ ? mid : at, { cast: false });
    const n = Math.round(len / 0.29);
    const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, h, 1), new THREE.MeshStandardMaterial({ map: walnutTexture(), roughness: 0.42 }), n);
    const kicks = new THREE.InstancedMesh(new THREE.BoxGeometry(0.17, 0.1, 1), new THREE.MeshStandardMaterial({ color: '#141414', roughness: 0.5 }), n);
    const mm = new THREE.Matrix4();
    const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), alongZ ? Math.PI / 2 : 0);
    const at3 = (a, y) => (alongZ ? new THREE.Vector3(at, y, a) : new THREE.Vector3(a, y, at));
    for (let i = 0; i < n; i++) {
      const dep = i % 3 === 1 ? DIVIDER.d + 0.12 : i % 2 ? DIVIDER.d - 0.06 : DIVIDER.d;
      const fa = a0 + 0.085 + (i / (n - 1)) * (len - 0.17);
      fins.setMatrixAt(i, mm.compose(at3(fa, 0.1 + h / 2), q, new THREE.Vector3(1, 1, dep)));
      kicks.setMatrixAt(i, mm.compose(at3(fa, 0.05), q, new THREE.Vector3(1, 1, dep - 0.02)));
    }
    fins.castShadow = fins.receiveShadow = true;
    g.add(fins, kicks);
    for (const s of [-1, 1]) {
      const [w, d] = alongZ ? [0.1, len] : [len, 0.1];
      this._box(w, 0.01, d, new THREE.MeshBasicMaterial({ color: '#fff4e2' }), alongZ ? at + s * 0.5 : mid, LOBBY.h - 0.012, alongZ ? mid : at + s * 0.5, { cast: false });
    }
    const r = 0.27;
    this.colliders.push(alongZ ? { minX: at - r, maxX: at + r, minZ: a0, maxZ: a1, name: 'wall' } : { minX: a0, maxX: a1, minZ: at - r, maxZ: at + r, name: 'wall' });
  }

  /**
   * The long walnut divider between the sitting area and the corridor to the café: tall fins of
   * three depths on a dark core, black kicks, a light slot washing down them; at its west end a
   * walnut ledge with two white stools.
   */
  _divider() {
    const { x0, x1, z } = DIVIDER;
    this._finWall(x0, x1, z, false);
    // Another behind the reception desk, between it and the tenant lounge's glass.
    this._finWall(DESK.z - DESK.len / 2, DESK.z + DESK.len / 2 + 0.4, DESK.x + 1.15, true);
    const g = this.group;
    // The ledge: a walnut block with a white top, and two white stools on the sitting-area side.
    const lx = LOBBY.minX + 1.05;
    const wal = new THREE.MeshStandardMaterial({ map: walnutTexture(), roughness: 0.45 });
    const white = new THREE.MeshStandardMaterial({ color: '#f3f2ee', roughness: 0.3 });
    this._box(0.55, 1.0, 1.1, wal, lx, 0, z);
    this._box(0.62, 0.04, 1.16, white, lx, 1.0, z);
    for (const dz of [-0.3, 0.3]) {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.06, 20), white);
      seat.position.set(lx + 0.6, 0.72, z + dz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.66, 8), this._satin);
      post.position.set(lx + 0.6, 0.36, z + dz);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 20), this._satin);
      foot.position.set(lx + 0.6, 0.01, z + dz);
      seat.castShadow = post.castShadow = true;
      g.add(seat, post, foot);
    }
    this.colliders.push({ minX: lx - 0.3, maxX: lx + 0.82, minZ: z - 0.58, maxZ: z + 0.58, top: 1.05, name: 'ledge' });
  }

  /**
   * Runs `build` with a scratch group as `this.group`, then bakes every plain mesh it made into
   * one mesh per material (and shadow setting): dozens of chairs and cups cost a few draw calls.
   * Lights, instanced meshes and anything else are moved over as they are.
   */
  _merged(build) {
    const real = this.group;
    const tmp = (this.group = new THREE.Group());
    try {
      build();
    } finally {
      this.group = real;
    }
    tmp.updateMatrixWorld(true);
    const buckets = new Map();
    const others = [];
    tmp.traverse((o) => {
      if (o === tmp) return;
      if (o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material)) {
        const key = `${o.material.uuid}|${o.castShadow}`;
        let geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
        geo = new THREE.BufferGeometry().copy(geo);
        for (const name of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(name)) geo.deleteAttribute(name);
        if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((geo.attributes.position.count) * 2), 2));
        if (!geo.attributes.normal) geo.computeVertexNormals();
        geo.applyMatrix4(o.matrixWorld);
        (buckets.get(key) ?? buckets.set(key, { mat: o.material, cast: o.castShadow, geos: [] }).get(key)).geos.push(geo);
      } else if (o.isLight || o.isInstancedMesh) others.push(o);
    });
    for (const o of others) real.attach(o);
    for (const { mat, cast, geos } of buckets.values()) {
      const m = new THREE.Mesh(mergeGeometries(geos, false), mat);
      m.castShadow = cast;
      m.receiveShadow = true;
      real.add(m);
    }
  }

  /**
   * The lobby's finish, from photos: snake plants in long dark troughs on white pebbles along the
   * windows, spiral topiaries in tall tapered planters, and frameless glass doors through the west
   * wall into the café.
   */
  _lobbyDetail() {
    const g = this.group;
    const L = LOBBY;
    const trough = new THREE.MeshStandardMaterial({ color: '#4a4b4d', roughness: 0.45, metalness: 0.35 });
    const pebble = new THREE.MeshStandardMaterial({ color: '#f1efea', roughness: 0.5 });
    const leafA = new THREE.MeshStandardMaterial({ color: '#2f5a33', roughness: 0.7, side: THREE.DoubleSide });
    const leafB = new THREE.MeshStandardMaterial({ color: '#6f8a3a', roughness: 0.7, side: THREE.DoubleSide });
    const blade = new THREE.PlaneGeometry(0.07, 1, 1, 3);
    {
      // Taper each blade to a point.
      const pos = blade.attributes.position;
      for (let k = 0; k < pos.count; k++) pos.setX(k, pos.getX(k) * (0.5 - pos.getY(k)) * 1.3);
      blade.translate(0, 0.5, 0);
    }
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const snakeTrough = (x, z, len, alongX = true) => {
      const [w, d] = alongX ? [len, 0.5] : [0.5, len];
      this._box(w, 0.62, d, trough, x, 0, z);
      this._box(w - 0.06, 0.02, d - 0.06, pebble, x, 0.6, z, { cast: false });
      const n = Math.round(len * 14);
      for (let k = 0; k < n; k++) {
        const b = new THREE.Mesh(blade, k % 3 ? leafA : leafB);
        const t = (k + rnd() * 0.8) / n - 0.5;
        const off = (rnd() - 0.5) * 0.32;
        b.position.set(x + (alongX ? t * (len - 0.15) : off), 0.6, z + (alongX ? off : t * (len - 0.15)));
        const h = 0.6 + rnd() * 0.65;
        b.scale.set(0.8 + rnd() * 0.6, h, 1);
        b.rotation.set((rnd() - 0.5) * 0.35, rnd() * Math.PI, (rnd() - 0.5) * 0.35);
        g.add(b);
      }
      this.colliders.push({ minX: x - w / 2 - 0.02, maxX: x + w / 2 + 0.02, minZ: z - d / 2 - 0.02, maxZ: z + d / 2 + 0.02, name: 'planter' });
    };
    // Along the Spear St glass by the chairs, and along the corridor's white wall.
    for (const x of [-4.6, -2.6]) snakeTrough(x, FRONT_Z - 0.42, 1.8);
    for (const x of [-2.4, 0.4, 2.9]) snakeTrough(x, L.minZ + 0.27, 1.8);
    // Spiral topiaries in tall tapered black planters either side of the way into the lifts.
    const potMat = new THREE.MeshStandardMaterial({ color: '#202022', roughness: 0.5 });
    const green = new THREE.MeshStandardMaterial({ color: '#3a5a2c', roughness: 0.9, flatShading: true });
    for (const [x, z] of [[4.3, L.minZ + 0.3], [7.2, VEST.minZ + 0.3]]) {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.95, 4, 1), potMat);
      pot.rotation.y = Math.PI / 4;
      pot.position.set(x, 0.475, z);
      pot.castShadow = true;
      g.add(pot);
      for (let k = 0; k < 22; k++) {
        const t = k / 21;
        const a = t * Math.PI * 9;
        const r = 0.2 * (1 - t * 0.65);
        const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.13 * (1 - t * 0.5), 0), green);
        b.position.set(x + Math.cos(a) * r, 1.05 + t * 1.55, z + Math.sin(a) * r);
        g.add(b);
      }
      this.colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25, name: 'planter' });
    }
    // The café's glass doors: a stainless header and jambs, two frameless leaves (see update).
    const steel = this._satin;
    const C0 = CAFE_LINK.z0;
    const C1 = CAFE_LINK.z1;
    const wx = L.minX - 0.1;
    this._box(0.3, 0.14, C1 - C0 + 0.1, steel, wx, 2.36, (C0 + C1) / 2);
    for (const zz of [C0, C1]) this._box(0.3, 2.36, 0.05, steel, wx, 0, zz);
    this._box(0.3, 0.01, C1 - C0, steel, wx, 0, (C0 + C1) / 2, { cast: false });
  }

  /** The café doors' two glass leaves (built outside _merged: they move). */
  _cafeDoors() {
    const g = this.group;
    const C0 = CAFE_LINK.z0;
    const C1 = CAFE_LINK.z1;
    const mid = (C0 + C1) / 2;
    const leafW = (C1 - C0) / 2;
    const leaves = [-1, 1].map((s) => {
      const leaf = new THREE.Group();
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.015, 2.3, leafW - 0.02), this._glass);
      p.position.y = 1.17;
      leaf.add(p);
      this._box(0.05, 0.05, leafW - 0.02, this._satin, 0, 2.27, 0, { parent: leaf, cast: false });
      for (const dx of [-0.05, 0.05]) this._box(0.022, 1.3, 0.022, this._satin, dx, 0.45, -s * (leafW / 2 - 0.12), { parent: leaf, cast: false });
      leaf.position.set(LOBBY.minX - 0.1, 0, mid + (s * leafW) / 2);
      leaf.userData.side = s;
      g.add(leaf);
      return leaf;
    });
    this._slides ??= [];
    this._slides.push({ leaves, axis: 'z', mid, leafW, t: 0, near: (q) => Math.abs(q.x - LOBBY.minX) < 1.9 && q.z > C0 - 0.8 && q.z < C1 + 0.8 });
  }

  /**
   * The tenant lounge beyond the reception desk: a glass front onto the lobby with a sliding door
   * near the lifts and the frosted band with its name, a grey feature wall with a TV, wood shell
   * chairs round a table, pale armchairs.
   */
  _tenantLounge() {
    const g = this.group;
    const T = TENANT;
    const cx = (T.minX + T.maxX) / 2;
    const cz = (T.minZ + T.maxZ) / 2;
    const W = T.maxX - T.minX;
    const D = T.maxZ - T.minZ;
    const wall = this._wallMat;
    const h = 2.9;
    const ct = carpetTexture();
    ct.repeat.set(W / 1.2, D / 1.2);
    this._flat(W, D, new THREE.MeshStandardMaterial({ map: ct, roughness: 1 }), cx, cz, 0.002);
    this._box(W, 0.05, D, new THREE.MeshStandardMaterial({ color: '#f4f3ef', roughness: 0.9 }), cx, h, cz, { cast: false });
    for (let x = T.minX + 0.7; x < T.maxX; x += 1.3) for (let z = T.minZ + 0.9; z < T.maxZ; z += 1.6) this._box(0.12, 0.005, 0.12, new THREE.MeshBasicMaterial({ color: '#fff6e6' }), x, h - 0.006, z, { cast: false });
    // The glass front (along z, facing the desk), its stainless header, the door parked open.
    const x = T.minX;
    const steel = this._satin;
    const glass = this._glass;
    const pane = (z0, z1) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.015, 2.6, z1 - z0), glass);
      m.position.set(x, 1.3, (z0 + z1) / 2);
      g.add(m);
    };
    pane(T.minZ, T.door0);
    pane(T.door1, T.maxZ - 0.05);
    this._box(0.12, 0.3, D, steel, x, 2.6, cz);
    this._box(0.2, LOBBY.h - 2.9, D, wall, x + 0.1, 2.9, cz);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.015, 2.55, T.door1 - T.door0), glass);
    leaf.position.set(x + 0.06, 1.3, T.door1 + (T.door1 - T.door0) / 2 - 0.25);
    g.add(leaf);
    this._box(0.03, 1.2, 0.02, steel, x + 0.09, 0.5, T.door1 - 0.3, { cast: false });
    const band = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.26), new THREE.MeshBasicMaterial({ map: textTexture('201 TENANT LOUNGE', '#2d3238', 'rgba(232,236,240,0.55)', 1024, 120, 64, 10), transparent: true }));
    band.position.set(x - 0.012, 1.45, T.door1 + 1.35);
    band.rotation.y = -Math.PI / 2;
    g.add(band);
    this.colliders.push({ minX: x - 0.08, maxX: x + 0.08, minZ: T.minZ, maxZ: T.door0, name: 'glass' });
    this.colliders.push({ minX: x - 0.08, maxX: x + 0.08, minZ: T.door1, maxZ: T.maxZ, name: 'glass' });
    // A dark grey feature wall on the east wall with a TV on it.
    const dark = new THREE.MeshStandardMaterial({ color: '#3a3c40', roughness: 0.6 });
    const tz = cz + 0.9;
    this._box(0.06, h, 2.0, dark, T.maxX - 0.03, 0, tz, { cast: false });
    this._box(0.05, 0.76, 1.3, new THREE.MeshStandardMaterial({ color: '#111', roughness: 0.3 }), T.maxX - 0.085, 1.15, tz, { cast: false });
    const tv = new THREE.Mesh(new THREE.PlaneGeometry(1.24, 0.7), new THREE.MeshBasicMaterial({ map: tvTexture() }));
    tv.position.set(T.maxX - 0.112, 1.53, tz);
    tv.rotation.y = -Math.PI / 2;
    g.add(tv);
    // A table with wood shell swivel chairs, near the door.
    const top = new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.35 });
    const chrome = new THREE.MeshStandardMaterial({ color: '#c9ccd0', metalness: 0.85, roughness: 0.25 });
    const shell = new THREE.MeshStandardMaterial({ color: '#b06f3c', roughness: 0.45 });
    const cushion = new THREE.MeshStandardMaterial({ color: '#5c5f63', roughness: 0.9 });
    const bx = cx + 0.15;
    const bz = T.minZ + 1.2;
    this._box(1.3, 0.04, 0.8, top, bx, 0.72, bz);
    for (const dx of [-0.55, 0.55]) this._box(0.04, 0.72, 0.6, chrome, bx + dx, 0, bz, { cast: false });
    const swivel = (sx, sz, ry) => {
      const c = new THREE.Group();
      this._box(0.46, 0.05, 0.44, cushion, 0, 0.44, 0.02, { parent: c });
      const back = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 16, 1, true, -1.1, 2.2), shell);
      back.material.side = THREE.DoubleSide;
      back.position.set(0, 0.66, 0.05);
      c.add(back);
      this._box(0.48, 0.04, 0.46, shell, 0, 0.4, 0.02, { parent: c });
      this._box(0.05, 0.38, 0.05, chrome, 0, 0.02, 0, { parent: c, cast: false });
      for (let k = 0; k < 5; k++) {
        const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.03), chrome);
        l.position.set(Math.cos((k / 5) * Math.PI * 2) * 0.14, 0.02, Math.sin((k / 5) * Math.PI * 2) * 0.14);
        l.rotation.y = -(k / 5) * Math.PI * 2;
        c.add(l);
      }
      c.position.set(sx, 0, sz);
      c.rotation.y = ry;
      g.add(c);
    };
    for (const dx of [-0.35, 0.35]) {
      swivel(bx + dx, bz - 0.62, Math.PI);
      swivel(bx + dx, bz + 0.62, 0);
    }
    this.colliders.push({ minX: bx - 0.8, maxX: bx + 0.8, minZ: bz - 0.95, maxZ: bz + 0.95, top: 0.76, name: 'table' });
    // A small round side table between two pale armchairs, facing the TV.
    const side = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.5, 24), new THREE.MeshStandardMaterial({ color: '#5b3d2a', roughness: 0.45 }));
    side.position.set(T.minX + 1.0, 0.25, tz);
    g.add(side);
    this.colliders.push({ minX: T.minX + 0.7, maxX: T.minX + 1.3, minZ: tz - 0.3, maxZ: tz + 0.3, top: 0.52, name: 'table' });
  }

  /** The tenant lounge's armchairs (seats you can use; outside _merged, like the lobby's). */
  _tenantChairs() {
    const T = TENANT;
    const tz = (T.minZ + T.maxZ) / 2 + 0.9;
    this._seatClone('lounge_chair.glb', T.minX + 1.0, tz - 0.8, Math.PI / 2, true);
    this._seatClone('lounge_chair.glb', T.minX + 1.0, tz + 0.8, Math.PI / 2, true);
  }

  /**
   * The lift lobby straight back from the doors, as photographed: two rows of three lifts facing
   * each other, each in a deep stainless portal, white back-painted glass between with reveals,
   * white blade signs with the lift's letter, black ★1 plaques, destination keypads, a light cove
   * along each row and a long dark runner. Ours is E, the front one on the right.
   */
  _elevatorBank() {
    const g = this.group;
    const steel = this._satin;
    const doorMat = new THREE.MeshStandardMaterial({ color: '#bfc2c5', metalness: 0.45, roughness: 0.3, map: brushedTexture() });
    const white = this._whiteGlass;
    const reveal = new THREE.MeshStandardMaterial({ color: '#9fa3a5', roughness: 0.5 });
    const black = new THREE.MeshStandardMaterial({ color: '#141416', roughness: 0.4 });
    const P = 0.16;
    // Each row: the wall's x, which way it faces (+1: towards +x), where it ends, its lifts.
    const rows = [
      { x: WALL_X, s: -1, z1: VEST.minZ, lifts: [[0, 'E', true], [-1.75, 'D'], [-3.5, 'F']] },
      { x: LIFTS.minX, s: 1, z1: LOBBY.minZ, lifts: [[0, 'B'], [-1.75, 'A'], [-3.5, 'C']] },
    ];
    for (const { x, s, z1: end, lifts } of rows) {
      const at = (d) => x + s * d;
      for (const [z0, label, real] of lifts) {
        const z1 = z0 + 1.1;
        const mid = (z0 + z1) / 2;
        if (!real) for (const k of [-1, 1]) this._box(0.04, 2.2, 0.54, doorMat, at(0.02), 0, mid + k * 0.275);
        // The portal: jambs and a head, standing proud of the wall.
        for (const zz of [z0 - P / 2, z1 + P / 2]) this._box(0.1, 2.38, P, steel, at(0.05), 0, zz);
        this._box(0.1, 0.18, z1 - z0 + 2 * P, steel, at(0.05), 2.2, mid);
        // The letter on a white blade, both faces, and the black ★1 plaque on the jamb.
        const lt = textTexture(label, '#2a2a2c', '#f6f6f4', 128, 160, 110, 0);
        for (const k of [-1, 1]) {
          const b = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.25), new THREE.MeshBasicMaterial({ map: lt }));
          b.position.set(at(0.2), 2.82, z1 + P + 0.01 * k);
          b.rotation.y = k > 0 ? 0 : Math.PI;
          g.add(b);
        }
        this._box(0.24, 0.27, 0.015, new THREE.MeshStandardMaterial({ color: '#f6f6f4', roughness: 0.4 }), at(0.2), 2.685, z1 + P, { cast: false });
        this._box(0.08, 0.03, 0.03, steel, at(0.06), 2.8, z1 + P, { cast: false });
        const pq = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.2), new THREE.MeshBasicMaterial({ map: plaqueTexture('★1', label) }));
        pq.position.set(at(0.101), 1.55, z1 + P / 2);
        pq.rotation.y = s * (Math.PI / 2);
        g.add(pq);
      }
      // White glass between the portals (and either end), with two horizontal reveals.
      const zs = lifts.map(([z0]) => z0).sort((a, b) => a - b);
      const spans = [[LIFTS.minZ + 0.1, zs[0] - P]];
      for (let i = 0; i < zs.length; i++) spans.push([zs[i] + 1.1 + P, i + 1 < zs.length ? zs[i + 1] - P : end]);
      for (const [a, b] of spans) {
        if (b - a < 0.05) continue;
        this._box(0.02, 3.5, b - a, white, at(0.012), 0.08, (a + b) / 2, { cast: false });
        for (const y of [1.08, 2.62]) this._box(0.024, 0.012, b - a, reveal, at(0.012), y, (a + b) / 2, { cast: false });
        this._box(0.024, 0.08, b - a, reveal, at(0.012), 0, (a + b) / 2, { cast: false });
      }
      // A destination keypad on a bracket near the front of the row: a tilted dark tablet.
      const kz = (1.1 + P + end) / 2;
      this._box(0.05, 0.3, 0.06, steel, at(0.035), 1.05, kz, { cast: false });
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.28, 0.17), new THREE.MeshBasicMaterial({ map: keypadTexture() }));
      pad.position.set(at(0.1), 1.28, kz);
      pad.rotation.z = -s * 0.35;
      g.add(pad);
      // A light cove along the top of the row.
      this._box(0.06, 0.03, end - LIFTS.minZ - 0.4, new THREE.MeshBasicMaterial({ color: '#fff3df' }), at(0.05), LOBBY.h - 0.32, (LIFTS.minZ + end) / 2, { cast: false });
    }
    // The runner, with a black binding.
    const rt = runnerTexture();
    rt.repeat.set(RUNNER.w / 1.3, RUNNER.d / 1.3);
    this._flat(RUNNER.w, RUNNER.d, new THREE.MeshStandardMaterial({ map: rt, roughness: 1 }), RUNNER.x, RUNNER.z, 0.004);
    for (const k of [-1, 1]) this._box(0.035, 0.01, RUNNER.d, black, RUNNER.x + (k * RUNNER.w) / 2, 0, RUNNER.z, { cast: false });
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
    glassFace(EAST_X - VEST.maxX, glazing, (VEST.maxX + EAST_X) / 2, FRONT_Z + 0.01, 0);
    // Howard St: the café's storefront near the corner, glass beyond.
    glassFace(-10.2 - BACK_Z, glazing, CORNER_X - 0.01, (BACK_Z - 10.2) / 2, -Math.PI / 2);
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
      // The Folger look is one whole façade, base to cornice: fit it to each building's height
      // (the lower block beside it is 14.4 m), so the roofline always lands on the cornice.
      const th = look === 'folger' ? y1 - y0 : L.h;
      extrude(ring, y0, y1, L.w, th, walls[look], roofs, soffit ? soffits : null);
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
    this._sidewalks(Z);
    const road = (w, d, x, z, y) => {
      const t = asphaltTexture();
      t.repeat.set(w / 10, d / 10);
      const m = this._flat(w, d, new THREE.MeshStandardMaterial({ map: t, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), x, z, y);
      return m;
    };
    const sw = SPEAR.far - SPEAR.near;
    const sz = (SPEAR.near + SPEAR.far) / 2;
    road(HOWARD.far + Z, sw, (HOWARD.far - Z) / 2, sz, ROAD_Y + 0.002);
    road(Z - HOWARD.near, sw, (HOWARD.near + Z) / 2, sz, ROAD_Y + 0.002);
    road(HOWARD.near - HOWARD.far, 2 * Z, (HOWARD.near + HOWARD.far) / 2, 0, ROAD_Y + 0.003);
    this._curbs(Z);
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
      this._box(0.8, 0.12, z1 - z0, new THREE.MeshStandardMaterial({ color: '#b8b4ab', roughness: 0.85 }), -32.4, ROAD_Y, (z0 + z1) / 2, { cast: false });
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
    paint(green, '#4a8f5c', ROAD_Y + 0.005);
    paint(white, '#ecebe6', ROAD_Y + 0.006);
    paint(yellow, '#e5b23a', ROAD_Y + 0.006);
    // Manhole covers.
    const iron = new THREE.MeshStandardMaterial({ color: '#3a3836', metalness: 0.6, roughness: 0.6 });
    for (const [x, z] of [[4, 20], [-21, 4], [-26, 24], [30, 23.5], [-24, -18]]) {
      const c = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), iron);
      c.rotation.x = -Math.PI / 2;
      c.position.set(x, ROAD_Y + 0.007, z);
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
  /**
   * The sidewalks: everything outside the two roadways, in four blocks, with the curb strip left
   * for the granite and notches where the curb ramps go down.
   */
  _sidewalks(Z) {
    const pave = pavingTexture();
    pave.repeat.set(1 / 1.5, 1 / 1.5);
    const mat = new THREE.MeshStandardMaterial({ map: pave, roughness: 0.92 });
    const notches = RAMPS.map(([ax, c, side, a0, a1]) => {
      const [v0, v1] = [c + side * CURB_W * 0, c + side * (RAMP_D + 0.001)].sort((a, b) => a - b);
      return ax === 'x' ? [a0, a1, v0, v1] : [v0, v1, a0, a1];
    });
    const pos = [];
    const uv = [];
    const block = (x0, x1, z0, z1) => {
      // Cut the block into a grid at every notch edge; keep the cells outside the notches.
      const xs = [x0, x1];
      const zs = [z0, z1];
      for (const [a, b, c, d] of notches) {
        for (const x of [a, b]) if (x > x0 && x < x1) xs.push(x);
        for (const z of [c, d]) if (z > z0 && z < z1) zs.push(z);
      }
      xs.sort((a, b) => a - b);
      zs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length - 1; i++)
        for (let j = 0; j < zs.length - 1; j++) {
          const [a, b, c, d] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
          const mx = (a + b) / 2;
          const mz = (c + d) / 2;
          if (b - a < 1e-6 || d - c < 1e-6) continue;
          if (notches.some(([n0, n1, n2, n3]) => mx > n0 && mx < n1 && mz > n2 && mz < n3)) continue;
          for (const [x, z] of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) {
            pos.push(x, -0.003, z); // a hair below the floors laid at 0 (lobby, café)
            uv.push(x, -z);
          }
        }
    };
    const w = CURB_W;
    block(-Z, HOWARD.far - w, -Z, SPEAR.near - w);
    block(HOWARD.near + w, Z, -Z, SPEAR.near - w);
    block(-Z, HOWARD.far - w, SPEAR.far + w, Z);
    block(HOWARD.near + w, Z, SPEAR.far + w, Z);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    this.group.add(m);
  }

  /** Granite curbs a curb's height above the road, a concrete gutter, and the curb ramps. */
  _curbs(Z) {
    const granite = new THREE.MeshStandardMaterial({ color: '#a9a69f', roughness: 0.72 });
    const gutter = new THREE.MeshStandardMaterial({ color: '#8d8a84', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const h = -ROAD_Y + 0.03;
    // Each curb line: [axis, line, sidewalk side, from, to].
    const lines = [
      ['x', SPEAR.near, -1, -Z, HOWARD.far], ['x', SPEAR.near, -1, HOWARD.near, Z],
      ['x', SPEAR.far, 1, -Z, HOWARD.far], ['x', SPEAR.far, 1, HOWARD.near, Z],
      ['z', HOWARD.near, 1, -Z, SPEAR.near], ['z', HOWARD.near, 1, SPEAR.far, Z],
      ['z', HOWARD.far, -1, -Z, SPEAR.near], ['z', HOWARD.far, -1, SPEAR.far, Z],
    ];
    for (const [ax, c, side, a, b] of lines) {
      // Split around the ramps on this line.
      const cuts = RAMPS.filter((r) => r[0] === ax && r[1] === c).map((r) => [r[3], r[4]]);
      let from = a;
      const spans = [];
      for (const [r0, r1] of cuts.sort((p, q) => p[0] - q[0])) if (r1 > a && r0 < b) (spans.push([from, r0]), (from = r1));
      spans.push([from, b]);
      for (const [u0, u1] of spans) {
        if (u1 - u0 < 0.01) continue;
        const mid = (u0 + u1) / 2;
        const v = c + (side * CURB_W) / 2;
        if (ax === 'x') this._box(u1 - u0, h, CURB_W, granite, mid, ROAD_Y - 0.03, v, { cast: false });
        else this._box(CURB_W, h, u1 - u0, granite, v, ROAD_Y - 0.03, mid, { cast: false });
      }
      // The gutter: a band of concrete along the road's edge.
      const gv = c - side * 0.22;
      if (ax === 'x') this._flat(b - a, 0.44, gutter, (a + b) / 2, gv, ROAD_Y + 0.004);
      else this._flat(0.44, b - a, gutter, gv, (a + b) / 2, ROAD_Y + 0.004);
    }
    // Ramps: a slope from the sidewalk down to the road, closed at the sides, a yellow tactile
    // pad at the bottom.
    const rampMat = new THREE.MeshStandardMaterial({ color: '#b9b6af', roughness: 0.9, side: THREE.DoubleSide });
    const padMat = new THREE.MeshStandardMaterial({ map: domesTexture(), roughness: 0.6, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const P = (ax, u, y, v) => (ax === 'x' ? [u, y, v] : [v, y, u]);
    const pos = [];
    const pad = [];
    const padUv = [];
    for (const [ax, c, side, a0, a1] of RAMPS) {
      const top = c + side * RAMP_D;
      const q = (arr, pts) => [0, 1, 2, 0, 2, 3].forEach((i) => arr.push(...pts[i]));
      q(pos, [P(ax, a0, ROAD_Y, c), P(ax, a1, ROAD_Y, c), P(ax, a1, 0, top), P(ax, a0, 0, top)]);
      for (const u of [a0, a1]) pos.push(...P(ax, u, ROAD_Y, c), ...P(ax, u, 0, top), ...P(ax, u, 0, c));
      // The pad: the lowest 0.6 m of the slope.
      const pv = c + side * 0.6;
      const py = ROAD_Y * (1 - 0.6 / RAMP_D);
      q(pad, [P(ax, a0 + 0.1, ROAD_Y, c + side * 0.05), P(ax, a1 - 0.1, ROAD_Y, c + side * 0.05), P(ax, a1 - 0.1, py, pv), P(ax, a0 + 0.1, py, pv)]);
      const n = (a1 - a0 - 0.2) / 0.3;
      [[0, 0], [n, 0], [n, 2], [0, 0], [n, 2], [0, 2]].forEach((t) => padUv.push(...t));
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const ramps = new THREE.Mesh(geo, rampMat);
    ramps.receiveShadow = true;
    const pg = new THREE.BufferGeometry();
    pg.setAttribute('position', new THREE.Float32BufferAttribute(pad, 3));
    pg.setAttribute('uv', new THREE.Float32BufferAttribute(padUv, 2));
    pg.computeVertexNormals();
    const pads = new THREE.Mesh(pg, padMat);
    pads.receiveShadow = true;
    this.group.add(ramps, pads);
  }

  /**
   * The corner café, as Street View shows it through the glass: dark and warm, a long counter
   * down the back with the espresso machines and a lit pastry case, menu boards over it, pendant
   * lights, a window bar with stools along both streets, little tables and a communal one. The
   * door is on Howard; you can walk in and order.
   */
  _cafe() {
    const g = this.group;
    const C = CAFE;
    const R = RADIUS;
    const wood = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
    const darkWood = wood('#3b2a20');
    const midWood = wood('#6e4c33', 0.5);
    const black = new THREE.MeshStandardMaterial({ color: '#1b1b1c', roughness: 0.45, metalness: 0.3 });
    const chrome = new THREE.MeshStandardMaterial({ color: '#d7dade', roughness: 0.18, metalness: 0.95 });
    const stone = new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.35 });
    const green = new THREE.MeshStandardMaterial({ color: '#1f4d3b', roughness: 0.5 });
    const block = (x0, x1, z0, z1, name, top = 1.1) => this.colliders.push({ minX: x0, maxX: x1, minZ: z0, maxZ: z1, top, name });

    // Floor, ceiling, the two inner walls.
    const fl = plankTexture();
    fl.repeat.set((C.maxX - C.minX) / 2.4, (C.maxZ - C.minZ) / 2.4);
    this._flat(C.maxX - C.minX, C.maxZ - C.minZ, new THREE.MeshStandardMaterial({ map: fl, roughness: 0.55 }), (C.minX + C.maxX) / 2, (C.minZ + C.maxZ) / 2, 0.004);
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(C.maxX - C.minX, C.maxZ - C.minZ), new THREE.MeshStandardMaterial({ color: '#232120', roughness: 0.9 }));
    ceil.rotation.x = Math.PI / 2;
    ceil.position.set((C.minX + C.maxX) / 2, C.h - 0.02, (C.minZ + C.maxZ) / 2);
    g.add(ceil);
    // Exposed ducts along the ceiling.
    const duct = new THREE.MeshStandardMaterial({ color: '#3a3a3a', roughness: 0.5, metalness: 0.6 });
    for (const x of [-11.6, -8.8]) {
      const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, C.maxZ - C.minZ - 0.4, 16), duct);
      d.rotation.x = Math.PI / 2;
      d.position.set(x, C.h - 0.35, (C.minZ + C.maxZ) / 2);
      g.add(d);
    }
    // The tiled east wall, round the glass doors from the lobby.
    const tileMat = new THREE.MeshStandardMaterial({ map: subwayTileTexture(), roughness: 0.3 });
    tileMat.map.repeat.set(0.5, 0.5);
    const tileWall = (z0, z1, y0, y1) => {
      const geo = new THREE.PlaneGeometry(z1 - z0, y1 - y0);
      const uv = geo.attributes.uv;
      for (let k = 0; k < uv.count; k++) uv.setXY(k, (z0 + uv.getX(k) * (z1 - z0)) * -1, y0 + uv.getY(k) * (y1 - y0));
      const m = new THREE.Mesh(geo, tileMat);
      m.rotation.y = -Math.PI / 2;
      m.position.set(C.maxX, (y0 + y1) / 2, (z0 + z1) / 2);
      g.add(m);
    };
    tileWall(C.minZ, CAFE_LINK.z0, 0, C.h);
    tileWall(CAFE_LINK.z1, C.maxZ, 0, C.h);
    tileWall(CAFE_LINK.z0, CAFE_LINK.z1, 2.5, C.h);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(C.maxX - C.minX, C.h), new THREE.MeshStandardMaterial({ map: muralTexture(), roughness: 0.8 }));
    back.position.set((C.minX + C.maxX) / 2, C.h / 2, C.minZ);
    g.add(back);

    // The glass, both streets, mullions and a transom; the door's bay left open.
    const glass = this._glass;
    const pane = (w, x, z, ry, y0 = 0, h = LOBBY.h) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass);
      m.position.set(x, y0 + h / 2, z);
      m.rotation.y = ry;
      g.add(m);
    };
    const mull = (x, z, alongZ) => this._box(alongZ ? 0.06 : 0.06, LOBBY.h, alongZ ? 0.06 : 0.06, black, x, 0, z, { cast: false });
    pane(C.maxX - C.minX, (C.minX + C.maxX) / 2, FRONT_Z + 0.02, 0);
    for (const x of [-11.0, -7.75]) mull(x, FRONT_Z + 0.02);
    this._box(C.maxX - C.minX, 0.06, 0.07, black, (C.minX + C.maxX) / 2, 3.1, FRONT_Z + 0.02, { cast: false });
    const D = CAFE_DOOR;
    pane(D.z0 - C.minZ, CORNER_X - 0.02, (C.minZ + D.z0) / 2, -Math.PI / 2);
    pane(C.maxZ - D.z1, CORNER_X - 0.02, (D.z1 + C.maxZ) / 2, -Math.PI / 2);
    pane(D.z1 - D.z0, CORNER_X - 0.02, (D.z0 + D.z1) / 2, -Math.PI / 2, 2.45, LOBBY.h - 2.45);
    for (const z of [-8.2, 0.8, 5.5]) mull(CORNER_X - 0.02, z);
    for (const z of [D.z0, D.z1]) this._box(0.09, 2.45, 0.09, black, CORNER_X - 0.02, 0, z, { cast: false });
    this._box(0.07, 0.06, C.maxZ - C.minZ, black, CORNER_X - 0.02, 3.1, (C.minZ + C.maxZ) / 2, { cast: false });
    this._box(0.09, 0.09, D.z1 - D.z0, black, CORNER_X - 0.02, 2.45, (D.z0 + D.z1) / 2, { cast: false });
    // The door, swung open inward, a long pull handle.
    const door = new THREE.Group();
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(D.z1 - D.z0 - 0.08, 2.36), glass);
    leaf.position.set((D.z1 - D.z0 - 0.08) / 2, 1.2, 0);
    door.add(leaf);
    this._box(D.z1 - D.z0 - 0.08, 0.1, 0.05, black, (D.z1 - D.z0 - 0.08) / 2, 0.02, 0, { parent: door, cast: false });
    this._box(0.03, 1.1, 0.03, chrome, D.z1 - D.z0 - 0.25, 0.6, 0.08, { parent: door, cast: false });
    door.position.set(CORNER_X + 0.02, 0, D.z1 - 0.04);
    door.rotation.y = Math.PI / 2 - 1.25;
    g.add(door);

    // Signs: the green band over the corner bays on Spear and over the door on Howard, and a
    // round blade at the corner with a cup on it.
    const band = (w, x, z, ry) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.62), new THREE.MeshBasicMaterial({ map: textTexture('COFFEE', '#f6f1e6', '#1f5a43', 512, 56, 36, 10) }));
      m.position.set(x, 4.15, z);
      m.rotation.y = ry;
      g.add(m);
    };
    band(5.6, -9.6, FRONT_Z + 0.36, 0);
    band(5.2, CORNER_X - 0.36, (D.z0 + D.z1) / 2, -Math.PI / 2);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.06, 32), new THREE.MeshBasicMaterial({ map: cupTexture() }));
    disc.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 1).normalize());
    disc.position.set(CORNER_X - 0.75, 3.55, FRONT_Z + 0.75);
    this._box(0.04, 0.04, 0.9, black, CORNER_X - 0.42, 4.05, FRONT_Z + 0.42, { cast: false }).rotation.y = -Math.PI / 4;
    g.add(disc);

    // The counter: down the east side, dark wood front, stone top; a back counter on the wall.
    const cx = -8.6; // the customers' face of the counter
    const cz0 = -9.4;
    const cz1 = -1.2;
    this._box(0.75, 1.0, cz1 - cz0, darkWood, cx + 0.375, 0, (cz0 + cz1) / 2);
    this._box(0.85, 0.05, cz1 - cz0 + 0.1, stone, cx + 0.38, 1.0, (cz0 + cz1) / 2);
    // Vertical slats on the counter's face.
    for (let z = cz0 + 0.1; z < cz1; z += 0.18) this._box(0.03, 0.9, 0.08, midWood, cx - 0.015, 0.05, z, { cast: false });
    block(cx, cx + 0.75, cz0, cz1, 'counter');
    this._box(0.6, 0.92, cz1 - cz0 + 2, darkWood, C.maxX - 0.3, 0, (cz0 + cz1) / 2 - 0.5);
    this._box(0.62, 0.04, cz1 - cz0 + 2, stone, C.maxX - 0.3, 0.92, (cz0 + cz1) / 2 - 0.5);
    block(C.maxX - 0.6, C.maxX, cz0 - 1.5, cz1 + 0.5, 'back counter');
    // Two espresso machines on the counter, facing the customers.
    for (const z of [-7.6, -5.6]) {
      const m = new THREE.Group();
      this._box(0.55, 0.45, 0.95, chrome, 0, 0, 0, { parent: m });
      this._box(0.56, 0.08, 0.96, black, 0, 0.45, 0, { parent: m });
      for (const dz of [-0.28, 0, 0.28]) {
        this._box(0.1, 0.06, 0.1, black, -0.3, 0.2, dz, { parent: m, cast: false });
        this._box(0.04, 0.12, 0.04, chrome, -0.3, 0.08, dz, { parent: m, cast: false });
      }
      // Cups warming on top.
      for (let i = 0; i < 6; i++) {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.08, 10), stone);
        cup.position.set(0.05 + (i % 2) * 0.1, 0.57, -0.3 + Math.floor(i / 2) * 0.3);
        m.add(cup);
      }
      m.position.set(cx + 0.45, 1.05, z);
      g.add(m);
    }
    // Grinders and blenders on the back counter.
    for (const z of [-8.8, -6.6, -4.4]) {
      this._box(0.22, 0.45, 0.22, black, C.maxX - 0.3, 0.96, z);
      const hopper = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.06, 0.25, 12), new THREE.MeshStandardMaterial({ color: '#5a3a24', transparent: true, opacity: 0.85, roughness: 0.2 }));
      hopper.position.set(C.maxX - 0.3, 1.54, z);
      g.add(hopper);
    }
    for (const z of [-3.2, -2.8]) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.06, 0.3, 12), new THREE.MeshStandardMaterial({ color: '#cfe3e6', transparent: true, opacity: 0.5, roughness: 0.1 }));
      b.position.set(C.maxX - 0.3, 1.25, z);
      g.add(b);
    }
    // Shelves of beans and mugs over the back counter, menu boards above them.
    for (const y of [1.55, 1.95]) this._box(0.3, 0.04, 6.4, midWood, C.maxX - 0.15, y, -5.0, { cast: false });
    const goods = [new THREE.MeshStandardMaterial({ color: '#2f5d47', roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#7a2f28', roughness: 0.6 }), new THREE.MeshStandardMaterial({ color: '#e9e2d3', roughness: 0.4 })];
    for (let i = 0; i < 26; i++) {
      const y = i < 13 ? 1.59 : 1.99;
      const z = -8.0 + (i % 13) * 0.48;
      this._box(0.14, 0.22, 0.12, goods[(i * 7) % 3], C.maxX - 0.15, y, z, { cast: false });
    }
    const menus = [
      ['ESPRESSO', ['Espresso  3.25', 'Americano  3.95', 'Cappuccino  4.95', 'Latte  5.25', 'Flat White  5.45', 'Mocha  5.65']],
      ['BREWED', ['Drip  2.95', 'Cold Brew  4.75', 'Pour Over  4.50', 'Nitro  5.25', 'Iced Coffee  3.95']],
      ['TEA & MORE', ['Chai Latte  4.95', 'Matcha  5.45', 'Green Tea  3.25', 'Hot Cocoa  3.95', 'Lemonade  3.50']],
    ];
    menus.forEach(([title, items], i) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.15), new THREE.MeshBasicMaterial({ map: menuTexture(title, items) }));
      m.rotation.y = -Math.PI / 2;
      m.position.set(C.maxX - 0.02, 2.95, -8.2 + i * 2.1);
      g.add(m);
    });
    // The pastry case at the counter's near end: lit glass shelves of little cakes.
    const pz = cz1 - 0.75;
    this._box(0.8, 0.82, 1.3, darkWood, cx + 0.4, 0, pz);
    const caseGlass = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.5, 1.28), new THREE.MeshStandardMaterial({ color: '#e6f0f2', transparent: true, opacity: 0.18, roughness: 0.05, depthWrite: false }));
    caseGlass.position.set(cx + 0.4, 1.32, pz);
    g.add(caseGlass);
    const glow = new THREE.MeshBasicMaterial({ color: '#ffe8c2' });
    this._box(0.74, 0.02, 1.24, glow, cx + 0.4, 1.07, pz, { cast: false });
    this._box(0.74, 0.02, 1.24, glow, cx + 0.4, 1.3, pz, { cast: false });
    const pastry = [wood('#c9883f', 0.7), wood('#e8d3a8', 0.7), wood('#6a3b22', 0.6), wood('#d9a3b8', 0.6)];
    for (let i = 0; i < 16; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 6), pastry[i % 4]);
      p.scale.y = 0.6;
      p.position.set(cx + 0.22 + (i % 4) * 0.12, i < 8 ? 1.12 : 1.35, pz - 0.45 + (Math.floor(i / 4) % 2) * 0.5 + (i % 3) * 0.12);
      g.add(p);
    }
    block(cx, cx + 0.8, pz - 0.65, pz + 0.65, 'pastry case');
    // The register and a tip jar.
    this._box(0.3, 0.22, 0.35, black, cx + 0.3, 1.05, -3.3, { cast: false });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.18), new THREE.MeshBasicMaterial({ color: '#7fb7a0' }));
    screen.position.set(cx + 0.14, 1.35, -3.3);
    screen.rotation.y = -Math.PI / 2;
    g.add(screen);
    // Pendants: dark cones with warm bulbs, over the counter and the communal table.
    const shade = new THREE.MeshStandardMaterial({ color: '#202020', roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
    const bulb = new THREE.MeshBasicMaterial({ color: '#ffd29a' });
    const cord = new THREE.MeshBasicMaterial({ color: '#111111' });
    const pendant = (x, z, y = 2.75) => {
      const s = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.26, 20, 1, true), shade);
      s.position.set(x, y + 0.13, z);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), bulb);
      b.position.set(x, y + 0.02, z);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, C.h - y - 0.26, 4), cord);
      c.position.set(x, (C.h + y + 0.26) / 2, z);
      g.add(s, b, c);
    };
    for (const z of [-8.4, -6.6, -4.8, -3.0]) pendant(cx - 0.2, z);
    for (const z of [0.6, 2.2, 3.8]) pendant(-11.0, z, 2.5);
    // Warm light: two lamps over the room (no shadows), so it glows from the street.
    for (const [x, z] of [[-9.5, -5.5], [-10.5, 3.5]]) {
      const l = new THREE.PointLight('#ffc98a', 9, 11, 1.6);
      l.position.set(x, 3.3, z);
      g.add(l);
    }

    // The window bars, along Spear and along Howard, with stools.
    const stoolMat = black;
    const seat = wood('#4a3427', 0.5);
    const stool = (x, z) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.72, 8), stoolMat);
      leg.position.set(x, 0.36, z);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), seat);
      top.position.set(x, 0.75, z);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.012, 6, 16), stoolMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 0.3, z);
      top.castShadow = true;
      g.add(leg, top, ring);
    };
    this._box(C.maxX - C.minX - 1.6, 0.05, 0.45, midWood, (C.minX + 0.6 + C.maxX - 1.0) / 2, 1.05, FRONT_Z - 0.3);
    for (let x = -12.6; x < -7.4; x += 0.85) {
      this._box(0.04, 1.05, 0.04, stoolMat, x, 0, FRONT_Z - 0.38, { cast: false });
      stool(x + 0.4, FRONT_Z - 0.95);
    }
    block(C.minX, C.maxX - 1.0, FRONT_Z - 0.55, FRONT_Z, 'window bar');
    this._box(0.45, 0.05, 6.2, midWood, CORNER_X + 0.3, 1.05, 4.6);
    for (let z = 1.8; z < 7.6; z += 0.85) stool(CORNER_X + 0.95, z);
    block(C.minX, C.minX + 0.55, 1.4, 7.8, 'window bar');

    // Little round tables with two chairs each, and a long communal table.
    const chair = (x, z, ry) => {
      const c = new THREE.Group();
      this._box(0.42, 0.04, 0.42, seat, 0, 0.45, 0, { parent: c });
      this._box(0.42, 0.42, 0.04, seat, 0, 0.49, -0.2, { parent: c });
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) this._box(0.03, 0.45, 0.03, stoolMat, lx, 0, lz, { parent: c, cast: false });
      c.position.set(x, 0, z);
      c.rotation.y = ry;
      g.add(c);
    };
    const round = (x, z) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 24), stone);
      t.position.set(x, 0.74, z);
      t.castShadow = true;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), stoolMat);
      leg.position.set(x, 0.36, z);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.03, 16), stoolMat);
      foot.position.set(x, 0.015, z);
      g.add(t, leg, foot);
      chair(x - 0.6, z, Math.PI / 2);
      chair(x + 0.6, z, -Math.PI / 2);
      // A cup on each.
      {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.11, 12), new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.5 }));
        cup.position.set(x + 0.1, 0.815, z - 0.05);
        g.add(cup);
      }
      block(x - 0.85, x + 0.85, z - 0.45, z + 0.45, 'table', 0.8);
    };
    for (const [x, z] of [[-11.9, -8.6], [-11.9, -6.0], [-11.9, -3.0], [-10.0, -7.3], [-10.0, -4.4]]) round(x, z);
    this._box(0.95, 0.06, 4.2, midWood, -11.0, 0.72, 2.2);
    for (const z of [0.6, 3.8]) this._box(0.8, 0.72, 0.06, black, -11.0, 0, z, { cast: false });
    for (let z = 0.6; z < 4.2; z += 0.9) {
      chair(-11.75, z, Math.PI / 2);
      chair(-10.25, z, -Math.PI / 2);
    }
    block(-12.0, -10.0, 0.0, 4.4, 'communal table', 0.8);
    // A big potted fig in the corner, and a condiment bar.
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 16), black);
    pot.position.set(-8.0, 0.25, 6.9);
    const fig = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 1), new THREE.MeshStandardMaterial({ color: '#3d5f34', roughness: 0.9, flatShading: true }));
    fig.position.set(-8.0, 1.6, 6.9);
    fig.scale.set(1, 1.5, 1);
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.0, 6), wood('#4b3a2a'));
    trunk.position.set(-8.0, 0.8, 6.9);
    g.add(pot, fig, trunk);
    block(-8.35, -7.65, 6.55, 7.25, 'plant');
    this._box(0.55, 0.95, 1.4, darkWood, C.maxX - 0.3, 0, 5.7);
    this._box(0.57, 0.04, 1.42, stone, C.maxX - 0.3, 0.95, 5.7);
    for (let i = 0; i < 4; i++) this._box(0.09, 0.2, 0.09, i % 2 ? chrome : stone, C.maxX - 0.35, 0.99, 5.2 + i * 0.32, { cast: false });
    block(C.maxX - 0.6, C.maxX, 5.0, 6.4, 'condiments');
    // A barista behind the counter, a customer at the bar.
    this._person(cx + 1.05, -6.6, -Math.PI / 2, '#2f5d47');
    this._person(-12.2, FRONT_Z - 0.95, 0, '#7b5a8a', true);

    // Walking in: the café's floor and the doorway; the camera can follow you in.
    this.rects.push(
      { minX: C.minX + 0.1 + R, maxX: C.maxX - R, minZ: C.minZ + R, maxZ: C.maxZ - 0.1 - R },
      { minX: CORNER_X - 0.6, maxX: CORNER_X + 0.6, minZ: D.z0 + R, maxZ: D.z1 - R }
    );
    this.camRects.push(
      { minX: C.minX + 0.05, maxX: C.maxX - 0.05, minZ: C.minZ + 0.05, maxZ: C.maxZ - 0.1, top: C.h - 0.2 },
      { minX: CORNER_X - 0.6, maxX: CORNER_X + 0.6, minZ: D.z0 + 0.05, maxZ: D.z1 - 0.05, top: 2.35 }
    );
    this.spots.push({ id: 'order', label: 'Order a coffee', x: cx - 0.5, z: -3.3, r: 0.9, act: () => this._order() });
  }

  /** A simple standing (or sitting) figure in an apron colour, for life behind the glass. */
  _person(x, z, ry, color, sitting = false) {
    const p = new THREE.Group();
    const skin = new THREE.MeshStandardMaterial({ color: '#c99a78', roughness: 0.7 });
    const body = new THREE.MeshStandardMaterial({ color, roughness: 0.8 });
    const legs = new THREE.MeshStandardMaterial({ color: '#2b2d33', roughness: 0.8 });
    const y0 = sitting ? 0.8 : 0.82; // hips
    if (!sitting) for (const dx of [-0.09, 0.09]) this._box(0.13, 0.82, 0.15, legs, dx, 0, 0, { parent: p });
    else this._box(0.32, 0.14, 0.45, legs, 0, 0.72, 0.18, { parent: p });
    this._box(0.4, 0.62, 0.24, body, 0, y0, 0, { parent: p });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), skin);
    head.position.set(0, y0 + 0.78, 0);
    head.castShadow = true;
    p.add(head);
    p.position.set(x, 0, z);
    p.rotation.y = ry;
    this.group.add(p);
    return p;
  }

  _order() {
    const drinks = ['a flat white', 'a cold brew', 'an oat latte', 'a cortado', 'a drip coffee, black', 'a matcha latte'];
    const d = drinks[Math.floor(Math.random() * drinks.length)];
    this.game.hud.message('Corner Café', `One ${d.replace(/^an? /, '')} for you. The barista spells your name almost right.`, 2.8);
    this.game.sfx.ding?.();
  }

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
    // Grey granite setts from the building to the tree line (as photographed outside the doors).
    const sw = 13.7 - FRONT_Z;
    band(EAST_X - CORNER_X + 0.4, sw, (CORNER_X + EAST_X) / 2, FRONT_Z + sw / 2);
    // In front of the doors, an apron of pale limestone with dark granite bars, a trench drain
    // along its edge.
    {
      const ap = limestoneTexture();
      const aw = DOORS.x1 - DOORS.x0 + 2.6;
      ap.repeat.set(aw / 3, 2.0 / 3);
      this._flat(aw, 2.0, new THREE.MeshStandardMaterial({ map: ap, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 }), DOOR_MID, FRONT_Z + 1.0, 0.004);
      this._flat(aw, 0.12, new THREE.MeshStandardMaterial({ map: drainTexture(aw), roughness: 0.5, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -3 }), DOOR_MID, FRONT_Z + 2.06, 0.005);
    }
    band(2.1, FRONT_Z - BACK_Z, CORNER_X - 1.05, (FRONT_Z + BACK_Z) / 2);
    // Big round bowl planters in dark grey with leafy shrubs, by the doors and along the glass.
    const pot = new THREE.MeshStandardMaterial({ color: '#3d3f42', roughness: 0.4, metalness: 0.25 });
    const shrub = new THREE.MeshStandardMaterial({ color: '#4c6b3a', roughness: 0.9, flatShading: true });
    const bowl = new THREE.SphereGeometry(0.5, 28, 14, 0, Math.PI * 2, Math.PI * 0.28, Math.PI * 0.72).translate(0, 0.36, 0);
    for (const x of [DOOR_MID - 2.9, DOOR_MID + 2.9, 15.0]) {
      const z = FRONT_Z + 0.95;
      const p = new THREE.Mesh(bowl, pot);
      p.position.set(x, 0, z);
      p.castShadow = p.receiveShadow = true;
      const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.48, 1), shrub);
      b.position.set(x, 0.95, z);
      b.scale.set(1.05, 0.7, 1.05);
      b.castShadow = true;
      g.add(p, b);
      this.colliders.push({ minX: x - 0.48, maxX: x + 0.48, minZ: z - 0.48, maxZ: z + 0.48, name: 'planter' });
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
    for (const [x0, x1, z] of [[-12.6, -9, SPEAR.near - 0.125], [-12.6, -9, SPEAR.far + 0.125], [-50, -39.6, SPEAR.near - 0.125], [-50, -39.6, SPEAR.far + 0.125]]) this._flat(x1 - x0, 0.26, red, (x0 + x1) / 2, z, 0.006);
    for (const [z0, z1, x] of [[4, 10.6, HOWARD.near + 0.125], [34.4, 40, HOWARD.near + 0.125], [4, 10.6, HOWARD.far - 0.125], [34.4, 40, HOWARD.far - 0.125]]) this._flat(0.26, z1 - z0, red, x, (z0 + z1) / 2, 0.006);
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

  /** One of Cars.js's models, added to the street; its wheels listed for spinning. */
  _carModel(i, opts) {
    const c = makeCar(i, opts);
    c.wheels = [];
    c.obj.traverse((o) => o.userData.wheel && c.wheels.push(o));
    this.group.add(c.obj);
    return c;
  }

  _cars() {
    this._carList = [];
    // Moving: two on each of Spear's lanes, Howard's three lanes between them.
    const plan = [[0, -90], [0, 30], [1, -20], [1, 110], [2, 60], [2, -70], [3, -40], [4, 80]];
    plan.forEach(([li, s], i) => {
      const lane = LANES[li];
      // A Muni bus on Howard's outbound lane; everyday cars elsewhere.
      const m = this._carModel(i, li === 4 ? { kind: 'bus' } : { parked: true });
      const { obj: car, len, wheels } = m;
      car.rotation.y = lane.axis === 'x' ? (lane.dir * Math.PI) / 2 : lane.dir > 0 ? 0 : Math.PI;
      if (lane.axis === 'x') car.position.set(s, ROAD_Y, lane.c);
      else car.position.set(lane.c, ROAD_Y, s);
      this._carList.push({ car, wheels, lane, len, speed: 8, max: m.kind === 'bus' ? 7 : 8 + (i % 3) * 1.5, honked: 0 });
    });
    // Parked, along both curbs (as in Street View), clear of the entrance and the corners.
    const parked = [
      ...[2, 15.2, 21, 33, 39.5].map((x) => [x, SPEAR.near + 1.2, Math.PI / 2]),
      ...[-6, 4, 16, 28.5, 41].map((x) => [x, SPEAR.far - 1.2, Math.PI / 2]),
      ...[-26, -8, 2].map((z) => [HOWARD.near - 1.0, z, Math.PI]),
    ];
    parked.forEach(([x, z, ry], i) => {
      const { obj: car, len, width, height } = this._carModel(i * 3 + 20, { parked: true });
      car.position.set(x, ROAD_Y, z);
      car.rotation.y = ry;
      const [hx, hz] = ry === Math.PI / 2 ? [len / 2, width / 2] : [width / 2, len / 2];
      this.colliders.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, top: height, name: 'car' });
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
    // Feet step down off the curbs and onto the ramps.
    this._groundFn = (x, z) => this.groundAt(x, z);
    for (const p of g.players) if (p) p.groundAt = this._groundFn;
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
    for (const p of g.players) if (p && p.groundAt === this._groundFn) p.groundAt = () => 0;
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
    // Other sliding glass doors (the café's from the lobby).
    for (const d of this._slides ?? []) {
      const open = g.players.some((p) => p.walk?.pos && d.near(p.walk.pos)) ? 1 : 0;
      if (open !== d.want) {
        d.want = open;
        g.sfx._noise?.(0.6, { gain: 0.018, freq: 420, q: 0.6 });
      }
      d.t += Math.sign(open - d.t) * Math.min(Math.abs(open - d.t), dt / 0.5);
      const k = d.t * d.t * (3 - 2 * d.t);
      for (const l of d.leaves) l.position[d.axis] = d.mid + (l.userData.side * d.leafW) / 2 + l.userData.side * d.leafW * 0.95 * k;
    }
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
      for (const w of c.wheels) w.rotation.x += (c.speed * dt) / (w.userData.radius ?? 0.33);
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
/** Pale limestone in 0.75 × 0.5 m tiles, with dark granite bars set in pairs across it (3 m a tile). */
function limestoneTexture() {
  const [c, x] = canvas(512);
  const px = 512 / 3;
  x.fillStyle = '#c9bea9';
  x.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 6; r++)
    for (let k = 0; k < 4; k++) {
      x.fillStyle = `hsl(38, ${28 + Math.random() * 8}%, ${77 + Math.random() * 4}%)`;
      x.fillRect(k * 0.75 * px + 1, r * 0.5 * px + 1, 0.75 * px - 2, 0.5 * px - 2);
    }
  for (let i = 0; i < 2600; i++) {
    const v = 170 + Math.random() * 70;
    x.fillStyle = `rgba(${v},${v * 0.95},${v * 0.86},0.45)`;
    x.fillRect(Math.random() * 512, Math.random() * 512, 1 + Math.random() * 2, 1);
  }
  for (let i = 0; i < 10; i++) {
    x.strokeStyle = 'rgba(170,160,140,0.25)';
    x.lineWidth = 0.8;
    x.beginPath();
    let a = Math.random() * 512;
    let b = Math.random() * 512;
    x.moveTo(a, b);
    for (let k = 0; k < 4; k++) x.lineTo((a += (Math.random() - 0.5) * 60), (b += Math.random() * 30));
    x.stroke();
  }
  // Dark bars, 0.75 × 0.25 m, in staggered pairs.
  const bar = (u, v) => {
    x.fillStyle = '#3e3f41';
    x.fillRect(u * px + 1, v * px + 1, 0.75 * px - 2, 0.25 * px - 2);
    for (let i = 0; i < 60; i++) {
      x.fillStyle = `rgba(255,255,255,${Math.random() * 0.08})`;
      x.fillRect(u * px + Math.random() * 0.75 * px, v * px + Math.random() * 0.25 * px, 1.5, 1.5);
    }
  };
  bar(0, 0.5);
  bar(0.75, 0.5);
  bar(1.5, 2.0);
  bar(2.25, 2.0);
  return tex(c);
}

/** The lounge rug: charcoal with a lighter interlocking hexagon weave (1.1 m a tile). */
function rugTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#2b2c2f';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    x.fillRect(Math.random() * 256, Math.random() * 256, 1, 1);
  }
  x.strokeStyle = '#4b4d52';
  x.lineWidth = 3;
  const r = 256 / 8;
  const hh = r * Math.sqrt(3);
  for (let col = -1; col < 6; col++)
    for (let row = -1; row < 6; row++) {
      const cx = col * r * 1.5 * 1.0 + 16;
      const cy = row * hh * 0.84 + (col % 2 ? hh * 0.42 : 0) + 16;
      x.beginPath();
      for (let k = 0; k <= 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        x.lineTo(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62);
      }
      x.stroke();
    }
  return tex(c);
}

/** Walnut veneer, vertical grain (for the fins). */
function walnutTexture() {
  const [c, x] = canvas(64, 512);
  x.fillStyle = '#5e3a27';
  x.fillRect(0, 0, 64, 512);
  for (let i = 0; i < 90; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '30,16,10' : '140,90,60'},${0.08 + Math.random() * 0.12})`;
    x.fillRect(Math.random() * 64, 0, 0.6 + Math.random() * 2.5, 512);
  }
  const t = tex(c);
  t.repeat.set(1, 1);
  return t;
}

/** Brushed stainless, a fine horizontal grain. */
function brushedTexture() {
  const [c, x] = canvas(128);
  x.fillStyle = '#d8dadd';
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 400; i++) {
    const v = 185 + Math.random() * 55;
    x.fillStyle = `rgba(${v},${v},${v + 4},0.35)`;
    x.fillRect(0, Math.random() * 128, 128, 0.6 + Math.random());
  }
  return tex(c);
}

/** A square ceiling trim with three lamp heads. */
function tripleTexture() {
  const [c, x] = canvas(128, 48);
  x.fillStyle = '#d8d8d6';
  x.fillRect(0, 0, 128, 48);
  x.fillStyle = '#2a2a2b';
  x.fillRect(4, 4, 120, 40);
  for (let k = 0; k < 3; k++) {
    x.fillStyle = '#fff8ea';
    x.beginPath();
    x.arc(24 + k * 40, 24, 11, 0, Math.PI * 2);
    x.fill();
  }
  return tex(c, false);
}

/** The entrance mat: charcoal ribbed, the 201 SPEAR · SAN FRANCISCO mark in tan. */
function entryMatTexture() {
  const [c, x] = canvas(512, 400);
  x.fillStyle = '#38393b';
  x.fillRect(0, 0, 512, 400);
  for (let i = 0; i < 400; i += 3) {
    x.fillStyle = 'rgba(0,0,0,0.12)';
    x.fillRect(0, i, 512, 1);
  }
  x.strokeStyle = '#1d1d1e';
  x.lineWidth = 14;
  x.strokeRect(7, 7, 498, 386);
  // Readable as you come in off the street, as on the real one.
  x.save();
  x.translate(256, 200);
  x.fillStyle = '#b9aa8c';
  x.strokeStyle = '#b9aa8c';
  x.lineWidth = 9;
  x.beginPath();
  x.arc(-120, -10, 58, 0, Math.PI * 2);
  x.stroke();
  x.font = 'bold 120px ui-sans-serif, Helvetica, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText('20', -120, -10);
  x.font = '76px ui-sans-serif, Helvetica, sans-serif';
  x.textAlign = 'left';
  x.fillText('SPEAR', -40, -18);
  x.font = '24px ui-sans-serif, Helvetica, sans-serif';
  x.fillText('S A N   F R A N C I S C O', -36, 44);
  x.restore();
  return tex(c, false);
}

/** The tenant lounge's carpet: blue-grey, a fine broken stripe. */
function carpetTexture() {
  const [c, x] = canvas(128);
  x.fillStyle = '#5a6069';
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.5 ? '30,32,36' : '170,176,186'},0.25)`;
    x.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 5, 1);
  }
  return tex(c);
}

/** The lift runner: near-black with a fine broken vertical texture. */
function runnerTexture() {
  const [c, x] = canvas(128);
  x.fillStyle = '#2a2b2e';
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 700; i++) {
    x.fillStyle = `rgba(${Math.random() < 0.6 ? '12,12,14' : '90,92,98'},0.5)`;
    x.fillRect(Math.random() * 128, Math.random() * 128, 1, 2 + Math.random() * 7);
  }
  return tex(c);
}

/** A black lift plaque: floor over letter, a rule between. */
function plaqueTexture(top, bottom) {
  const [c, x] = canvas(64, 112);
  x.fillStyle = '#121214';
  x.fillRect(0, 0, 64, 112);
  x.fillStyle = '#f1f1ee';
  x.font = '30px ui-sans-serif, Helvetica, sans-serif';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(top, 32, 30);
  x.fillRect(14, 56, 36, 2);
  x.fillText(bottom, 32, 82);
  return tex(c, false);
}

/** A destination-dispatch keypad: a dark screen with a blue grid of floor numbers. */
function keypadTexture() {
  const [c, x] = canvas(64, 112);
  x.fillStyle = '#16181c';
  x.fillRect(0, 0, 64, 112);
  x.fillStyle = '#1d3f8a';
  x.fillRect(6, 10, 52, 86);
  x.fillStyle = '#e8eefc';
  x.font = '9px ui-sans-serif, Helvetica, sans-serif';
  x.textAlign = 'center';
  for (let r = 0; r < 6; r++) for (let k = 0; k < 3; k++) x.fillText(String(18 - r * 3 - k), 18 + k * 14, 24 + r * 13);
  return tex(c, false);
}

/** The lounge TV: a soft blue morning-show set. */
function tvTexture() {
  const [c, x] = canvas(256, 144);
  const g = x.createLinearGradient(0, 0, 256, 144);
  g.addColorStop(0, '#2c46d6');
  g.addColorStop(1, '#6a3fc2');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 144);
  x.fillStyle = 'rgba(255,255,255,0.18)';
  x.fillRect(150, 20, 80, 50);
  x.fillStyle = '#e8a33c';
  x.beginPath();
  x.ellipse(96, 112, 22, 30, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#3a2a22';
  x.beginPath();
  x.arc(96, 74, 13, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#c23a3a';
  x.beginPath();
  x.ellipse(150, 114, 22, 30, 0, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#2a1c18';
  x.beginPath();
  x.arc(150, 76, 13, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = 'rgba(0,0,0,0.55)';
  x.fillRect(0, 128, 256, 16);
  return tex(c, false);
}

/** A trench drain's slotted steel grate, 0.12 m wide, along a run of `len` metres. */
function drainTexture(len) {
  const [c, x] = canvas(512, 16);
  x.fillStyle = '#5c5f62';
  x.fillRect(0, 0, 512, 16);
  x.fillStyle = '#1a1b1c';
  for (let u = 2; u < 512; u += 6) x.fillRect(u, 3, 3, 10);
  const t = tex(c);
  t.repeat.set(len / 1.5, 1);
  return t;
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
/** Grey granite setts, 0.1 × 0.2 m in running bond (1.2 m a tile). */
function paverTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#6f7072';
  x.fillRect(0, 0, 256, 256);
  const h = 256 / 12;
  for (let r = 0; r < 12; r++)
    for (let u = (r % 2) * -21; u < 256; u += 42) {
      x.fillStyle = `hsl(${30 + Math.random() * 40}, ${2 + Math.random() * 4}%, ${58 + Math.random() * 14}%)`;
      x.fillRect(u + 1.5, r * h + 1.5, 39, h - 3);
      for (let k = 0; k < 6; k++) {
        x.fillStyle = `rgba(${Math.random() < 0.5 ? '40,40,42' : '235,235,232'},0.25)`;
        x.fillRect(u + 2 + Math.random() * 36, r * h + 2 + Math.random() * (h - 5), 1.5, 1.5);
      }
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

/** The lobby's painting: soft overlapping fields of colour, like a big abstract canvas. */
function paintingTexture() {
  const [c, x] = canvas(512, 316);
  x.fillStyle = '#ece6da';
  x.fillRect(0, 0, 512, 316);
  const fields = [['#d9653b', 40, 30, 230, 180], ['#2f4f6f', 210, 90, 260, 190], ['#e9b949', 330, 20, 150, 120], ['#7d9b84', 60, 190, 200, 110]];
  for (const [col, fx, fy, fw, fh] of fields) {
    x.globalAlpha = 0.82;
    x.fillStyle = col;
    x.beginPath();
    x.roundRect(fx, fy, fw, fh, 18);
    x.fill();
  }
  x.globalAlpha = 1;
  x.strokeStyle = '#1d1d1d';
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(30, 260);
  x.bezierCurveTo(160, 120, 300, 300, 480, 70);
  x.stroke();
  return tex(c, false);
}

/** Dark oak planks, staggered (one tile = 2.4 m). */
function plankTexture() {
  const [c, x] = canvas(512);
  const rows = 12;
  const h = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let u = -((r * 173) % 512);
    while (u < 512) {
      const len = 180 + ((r * 97 + u) % 160);
      const l = 20 + ((r * 31 + u * 7) % 9);
      x.fillStyle = `hsl(24, 35%, ${l}%)`;
      x.fillRect(u, r * h, len, h);
      x.strokeStyle = 'rgba(0,0,0,0.12)';
      for (let k = 0; k < 4; k++) {
        x.beginPath();
        x.moveTo(u, r * h + 6 + k * 9);
        x.bezierCurveTo(u + len / 3, r * h + 4 + k * 9, u + (2 * len) / 3, r * h + 9 + k * 9, u + len, r * h + 6 + k * 9);
        x.stroke();
      }
      x.fillStyle = 'rgba(0,0,0,0.5)';
      x.fillRect(u, r * h, 2, h);
      u += len;
    }
    x.fillStyle = 'rgba(0,0,0,0.45)';
    x.fillRect(0, r * h, 512, 1.5);
  }
  return tex(c);
}

/** Dark green subway tile behind the bar (one tile = 2 m). */
function subwayTileTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#d8d2c4';
  x.fillRect(0, 0, 256, 256);
  const th = 256 / 26;
  const tw = 256 / 13;
  for (let r = 0; r < 26; r++)
    for (let u = (r % 2) * -tw / 2; u < 256; u += tw) {
      x.fillStyle = `hsl(155, 38%, ${17 + ((r * 13 + u) % 5)}%)`;
      x.fillRect(u + 1, r * th + 1, tw - 2, th - 2);
    }
  return tex(c);
}

/** The back wall: a big painted mural of coffee country, in the café's greens and creams. */
function muralTexture() {
  const [c, x] = canvas(1024, 512);
  x.fillStyle = '#efe6d2';
  x.fillRect(0, 0, 1024, 512);
  const hills = ['#a8b88f', '#6f8f63', '#3f6a4c', '#1f4d3b'];
  hills.forEach((col, i) => {
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(0, 512);
    for (let u = 0; u <= 1024; u += 16) x.lineTo(u, 180 + i * 70 + Math.sin(u / (90 + i * 30) + i * 2) * (40 - i * 6));
    x.lineTo(1024, 512);
    x.fill();
  });
  x.fillStyle = '#e8b04a';
  x.beginPath();
  x.arc(780, 120, 56, 0, Math.PI * 2);
  x.fill();
  // Coffee cherries on branches in the foreground.
  x.strokeStyle = '#2c3a25';
  x.lineWidth = 6;
  for (const [bx, by] of [[120, 470], [880, 480]]) {
    x.beginPath();
    x.moveTo(bx, by);
    x.quadraticCurveTo(bx + 60, by - 160, bx + 170, by - 220);
    x.stroke();
    for (let k = 0; k < 7; k++) {
      x.fillStyle = k % 2 ? '#b2312b' : '#d0453a';
      x.beginPath();
      x.arc(bx + 40 + k * 18, by - 80 - k * 20, 11, 0, Math.PI * 2);
      x.fill();
    }
  }
  return tex(c, false);
}

/** A chalky menu board: a title and lines of items. */
function menuTexture(title, items) {
  const [c, x] = canvas(512, 310);
  x.fillStyle = '#161816';
  x.fillRect(0, 0, 512, 310);
  x.strokeStyle = '#8c7a55';
  x.lineWidth = 8;
  x.strokeRect(4, 4, 504, 302);
  x.fillStyle = '#efe7d4';
  x.font = 'bold 40px Georgia, serif';
  x.textAlign = 'center';
  x.fillText(title, 256, 56);
  x.font = '26px Georgia, serif';
  items.forEach((it, i) => {
    const [name, price] = it.split(/\s{2,}/);
    x.textAlign = 'left';
    x.fillText(name, 34, 104 + i * 36);
    x.textAlign = 'right';
    x.fillText(price, 478, 104 + i * 36);
  });
  return tex(c, false);
}

/** The round blade sign: a white cup with steam, on the café's green. */
function cupTexture() {
  const [c, x] = canvas(256);
  x.fillStyle = '#1f5a43';
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = '#f6f1e6';
  x.lineWidth = 10;
  x.beginPath();
  x.arc(128, 128, 112, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = '#f6f1e6';
  x.beginPath();
  x.moveTo(78, 120);
  x.lineTo(170, 120);
  x.lineTo(160, 190);
  x.lineTo(88, 190);
  x.closePath();
  x.fill();
  x.lineWidth = 9;
  x.beginPath();
  x.arc(176, 145, 18, -Math.PI / 2, Math.PI / 2);
  x.stroke();
  x.lineWidth = 6;
  for (const sx of [104, 124, 144]) {
    x.beginPath();
    x.moveTo(sx, 108);
    x.bezierCurveTo(sx - 10, 92, sx + 10, 80, sx, 62);
    x.stroke();
  }
  return tex(c, false);
}

/** Truncated domes on a yellow tactile pad (one tile = 0.3 m square, 6 × 6 domes). */
function domesTexture() {
  const [c, x] = canvas(128);
  x.fillStyle = '#d9a92a';
  x.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 6; i++)
    for (let j = 0; j < 6; j++) {
      const g = x.createRadialGradient(11 + i * 21 - 2, 11 + j * 21 - 2, 1, 11 + i * 21, 11 + j * 21, 7);
      g.addColorStop(0, '#f6d264');
      g.addColorStop(1, '#a87d14');
      x.fillStyle = g;
      x.beginPath();
      x.arc(11 + i * 21, 11 + j * 21, 6.5, 0, Math.PI * 2);
      x.fill();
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
