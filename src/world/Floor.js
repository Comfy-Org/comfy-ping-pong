import * as THREE from 'three';
import { loadBayView } from './BayView.js';

/**
 * The 17th floor, laid out from a walkthrough video of the real office. Built procedurally:
 * floors, walls, window bays, ceilings, the glass rooms, the lift lobby and the kitchen
 * cabinets. The furniture comes from office_layout.json (see scripts/layout-floor.mjs).
 *
 * The walk in the video: out of the lift lobby (elevators down both sides) through Comfy's
 * double doors into reception, past the glass conference room, down a short corridor into the
 * game room, out past the orange sofa to the desks, the kitchen, the lounge, the meeting rooms,
 * and back to the lift lobby through its side door.
 *
 *       x -4.2      -0.9           3.2  4.6      7.5   8                      17
 *   z -20.5 ┌─windows────────────────────────────────────┬────────────────────┐
 *           │ lounge │   desks (drop ceiling)   │walk│meet│  kitchen + dining  │
 *    -9.8   ├──meet──┤                          │way │    │  (inside, no       │
 *    -6.6   ├────────┘ ── open ──┬──────┬door───┴────┴────┴──windows)─────────┘
 *           │ game room          │closet│ lift  │▒ car ▒│ core
 *           │ (windows W, piers) │ band │ lobby │       │
 *     3.0   │                    │      ├─doors─┴───────┴──────┐
 *     4.4   │                 corridor ─┤   reception          │
 *     6.0   ├────────────────────┴─glass┤                      │
 *           │ conference room (glass)   │                      │
 *     9.6   └─windows───────────────────┴───windows────────────┘  x 13
 *
 * Walking space is a set of rectangles for the walker's centre (rooms plus the doorways
 * between them); walls inside rooms are collider boxes like the furniture.
 */

/** The game room: windows west, solid south wall, the closets east, open to the desks north-east. */
const GAME = { minX: -4.2, maxX: 3.2, minZ: -6.6, maxZ: 6.0 };
/** The desks, lounge, meeting rooms and kitchen, north of the game room. */
export const HALL = { minX: -4.2, maxX: 17, minZ: -20.5, maxZ: -6.6 };
/** The glass meeting room in the game room's north-west corner (the whiteboard in front of it). */
const NWROOM = { minX: -4.2, maxX: -0.9, minZ: -9.8, maxZ: -6.6, door: [-9.0, -8.0] };
/** The lift lobby: the real car's doors in its east wall (Elevator.js), more down both sides. */
export const LIFT = { minX: 4.6, maxX: 7.5, minZ: -6.6, maxZ: 15.3, ceil: 2.8 };
/**
 * Comfy's double doors, in the lift lobby's west wall at its south end (z span), and the side door
 * (lift lobby → desks, x span). Through the double doors you're right in reception: the desk on your
 * left against the doors' wall, the sitting area ahead-left, the cabinet and a round table by the
 * windows straight ahead, the Latent Space and the conference room ahead-right, the corridor on your
 * right. Two more glass rooms, Pixel and VAE, close reception's south side.
 */
const FRONT_DOOR = [13.4, 14.8];
const SIDE_DOOR = [5.55, 6.65];
const RECEPTION = { minX: GAME.minX, maxX: LIFT.minX - 0.1, minZ: 9.4, maxZ: 17.2 };
/** The small glass room in reception's far corner, by the west windows (on its own, clear of the
 * conference room). */
const LATENT = { minX: GAME.minX, maxX: -1.6, minZ: 10.6, maxZ: 12.4, door: [-2.7, -1.8] };
/** The rooms along reception's south side: Pixel (glass) and VAE (dark glass, behind the desk). */
const SOUTH = { minZ: 17.2, maxZ: 20.4, pixel: [-0.4, 2.3] };
/**
 * The corridor runs north from reception to the game room: closet doors down its right side (the
 * lift lobby's wall), the conference room's slanted glass on its left, then it opens on the left
 * into the game room, by the coat rack.
 */
const CORRIDOR = { minX: GAME.maxX, maxX: LIFT.minX - 0.1, minZ: 3.4, maxZ: RECEPTION.minZ };
/** The conference room, a long room between the game room and reception, along the west windows; its
 * glass front runs on a slant beside the corridor, (n, 6.0) to (s, 10.4). */
const CONF = { minX: GAME.minX, maxX: 3.15, minZ: GAME.maxZ, maxZ: RECEPTION.minZ };
const CONF_GLASS = { n: 2.9, s: 2.2 };
/** Where the elevators are in the lift lobby (door centres, z), each side. */
const LIFT_DOORS = { east: [-4.25, -1.85], west: [-4.25, -1.85, 0.55] };
const WALL_H = 3.6;
const OPEN_CEIL = 3.4; // exposed, painted white: game room, corridor, reception, conference room
const DROP_CEIL = 2.9; // tiles over the desks, lounge and meeting rooms
const KITCHEN_X = 8; // the kitchen starts here (exposed ceiling)
const KITCHEN_CEIL = 3.2;
const KITCHEN_GAP = [-10.8, -6.7]; // the opening between the desks and the kitchen (its south end)
// Glass meeting rooms in a strip between the desks' walkway and the kitchen wall, glass on the
// walkway side and the south end, a glass partition between the two rooms.
const MEET = { minX: 4.8, maxX: KITCHEN_X, minZ: HALL.minZ, maxZ: -11, split: -15.75 };
const COLUMNS = [[-3.2, -11.8], [1.6, -11.8], [-2.0, -15.8], [1.6, -15.8]];
/** The kitchen's purple feature wall (east), where the grey booth and the # neon are. */
const PURPLE = { minZ: -14.2, maxZ: -10.2 };
/** White piers between the window bays, every 3 m as in the video. */
const PIER = { w: 0.9, d: 0.3 };
const M = 0.26; // the walker's radius, plus a hair

/**
 * The game room's linear ceiling lights (Office.js hangs a spotlight under each segment; the
 * middle run, over the table, casts the shadows).
 */
export const GAME_LIGHTS = { x: [-2.4, 0, 2.2], z: [-3.2, -0.5, 2.2], y: 2.95 };

/** Named areas, for the HUD, the narrator and the footsteps. The first that contains a point wins. */
export const ZONES = [
  { id: 'game', name: 'Game room', surface: 'wood', ...GAME },
  { id: 'corridor', name: 'Corridor', surface: 'wood', ...CORRIDOR },
  { id: 'elevators', name: 'Lift lobby', surface: 'concrete', ...LIFT },
  { id: 'reception', name: 'Reception', surface: 'wood', ...RECEPTION },
  { id: 'conference', name: 'Conference room', surface: 'carpet', ...CONF },
  { id: 'meeting', name: 'Meeting room', surface: 'carpet', ...NWROOM },
  { id: 'lounge', name: 'Lora Lounge', surface: 'carpet', minX: HALL.minX, maxX: 0, minZ: HALL.minZ, maxZ: -16.5 },
  { id: 'meeting', name: 'Meeting rooms', surface: 'carpet', minX: MEET.minX, maxX: MEET.maxX, minZ: MEET.minZ, maxZ: MEET.maxZ },
  { id: 'kitchen', name: 'Kitchen', surface: 'concrete', minX: KITCHEN_X, maxX: HALL.maxX, minZ: HALL.minZ, maxZ: HALL.maxZ },
  { id: 'desks', name: 'Desks', surface: 'carpet', ...HALL },
];

export function zoneAt(x, z) {
  return ZONES.find((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) ?? null;
}

export function buildFloor(scene, shell, arena) {
  const g = new THREE.Group();
  g.name = 'office_floor';
  scene.add(g);
  const colliders = [];
  const solid = (minX, maxX, minZ, maxZ, name = 'wall') => colliders.push({ minX, maxX, minZ, maxZ, name });

  const wallMat = findMaterial(shell, 'white_wall')?.clone() ?? new THREE.MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.9 });
  wallMat.side = THREE.FrontSide;
  // Daylight bouncing round the white rooms (the renderer doesn't model it): the paint glows a little.
  wallMat.emissive = new THREE.Color(0x45433f);
  const baseMat = findMaterial(shell, 'baseboard') ?? new THREE.MeshStandardMaterial({ color: 0xe8e6e0 });
  const oak = findMaterial(shell, 'oak_floor') ?? new THREE.MeshStandardMaterial({ color: 0xb48a5e, roughness: 0.7 });
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const box = (w, h, d, material, x, y, z, { cast = true, parent = g } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y + h / 2, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const plane = (w, d, material, x, y, z, down = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  /** A floor of the shell's oak boards (its texture is laid out for the shell's 15 × 13 m floor). */
  const oakFloor = (r) => {
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const m = plane(w, d, oak, (r.minX + r.maxX) / 2, 0, (r.minZ + r.maxZ) / 2);
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / 15, (uv.getY(i) * d) / 13);
    return m;
  };
  /** A wall along x (at z) or along z (at x), centred on the line, with a baseboard on each side. */
  const wall = (ax, from, to, at, { h = WALL_H, y = 0, material = wallMat, base = true } = {}) => {
    const len = to - from;
    const mid = (from + to) / 2;
    const m = ax === 'x' ? box(len, h, 0.2, material, mid, y, at) : box(0.2, h, len, material, at, y, mid);
    if (base && y === 0)
      for (const s of [-1, 1]) {
        if (ax === 'x') box(len, 0.09, 0.02, baseMat, mid, 0, at + s * 0.11, { cast: false });
        else box(0.02, 0.09, len, baseMat, at + s * 0.11, 0, mid, { cast: false });
      }
    return m;
  };

  hideShell(shell);
  // Reception's sitting area (the sofa faces the doors, across the coffee tables).
  const RC = { x: -1.8, z: 15.4 };

  // ---- floors
  oakFloor(GAME);
  oakFloor({ ...CORRIDOR, maxZ: GAME.maxZ });
  oakFloor({ ...CORRIDOR, minX: CONF_GLASS.s, minZ: GAME.maxZ });
  oakFloor(RECEPTION);
  oakFloor({ minX: RECEPTION.minX, maxX: RECEPTION.maxX, minZ: SOUTH.minZ, maxZ: SOUTH.maxZ });
  const carpetTex = carpetTexture();
  const carpet = mat(0xffffff, { map: carpetTex, bumpMap: carpetTex, bumpScale: 0.6, roughness: 1 });
  carpet.map.repeat.set((KITCHEN_X - HALL.minX) / 1.2, (HALL.maxZ - HALL.minZ) / 1.2);
  plane(KITCHEN_X - HALL.minX, HALL.maxZ - HALL.minZ, carpet, (HALL.minX + KITCHEN_X) / 2, 0, (HALL.minZ + HALL.maxZ) / 2);
  const confCarpet = carpet.clone();
  confCarpet.map = carpetTex.clone();
  confCarpet.map.repeat.set((CONF_GLASS.s - CONF.minX) / 1.2, (CONF.maxZ - CONF.minZ) / 1.2);
  plane(CONF_GLASS.s - CONF.minX, CONF.maxZ - CONF.minZ, confCarpet, (CONF.minX + CONF_GLASS.s) / 2, 0.001, (CONF.minZ + CONF.maxZ) / 2);
  const concrete = mat(0xffffff, { map: tileTexture('#c9c2b6', '#bdb5a8', 1, 0.6), roughness: 0.7 });
  concrete.map.repeat.set((HALL.maxX - KITCHEN_X) / 1.2, (HALL.maxZ - HALL.minZ) / 1.2);
  plane(HALL.maxX - KITCHEN_X, HALL.maxZ - HALL.minZ, concrete, (KITCHEN_X + HALL.maxX) / 2, 0.001, (HALL.minZ + HALL.maxZ) / 2);
  // The lift lobby: big pale stone tiles, a dark runner down the middle.
  const stone = mat(0xffffff, { map: tileTexture('#e2dccf', '#cfc7b8', 2, 0.3), roughness: 0.45 });
  stone.map.repeat.set((LIFT.maxX - LIFT.minX) / 0.6, (LIFT.maxZ - LIFT.minZ) / 0.6);
  plane(LIFT.maxX - LIFT.minX, LIFT.maxZ - LIFT.minZ + 0.2, stone, (LIFT.minX + LIFT.maxX) / 2, 0.002, (LIFT.minZ + LIFT.maxZ) / 2);
  const runnerTex = runnerTexture();
  runnerTex.repeat.set(1, (LIFT.maxZ - LIFT.minZ - 1.6) / 1.4);
  plane(1.3, LIFT.maxZ - LIFT.minZ - 1.6, mat(0xffffff, { map: runnerTex, roughness: 1 }), (LIFT.minX + LIFT.maxX) / 2, 0.006, (LIFT.minZ + LIFT.maxZ) / 2);
  // Where the game room's wood floor meets the desks' carpet.
  plane(GAME.maxX - NWROOM.maxX, 0.2, carpet, (NWROOM.maxX + GAME.maxX) / 2, 0.001, GAME.minZ - 0.1);
  // Rugs: the lounge's, and reception's under the sofa.
  plane(4.0, 3.2, mat(0x2f3338, { roughness: 1 }), -1.9, 0.006, -18.75);
  plane(3.8, 2.8, mat(0x8d9284, { roughness: 1 }), RC.x + 0.3, 0.006, RC.z);

  // ---- outer walls: window bays between white piers on the west, north and south.
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe3ea, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const mullion = mat(0x2a2d31, { roughness: 0.4, metalness: 0.6 });
  const shade = mat(0x24262a, { roughness: 0.9 });
  const windowWall = (ax, from, to, at, inward, piers = []) => {
    // ax 'x': wall runs along x at z = at; 'z': runs along z at x = at. inward = +1/-1 normal.
    const len = to - from;
    const mid = (from + to) / 2;
    const t = 0.2;
    const place = (w, h, y, m, cast = true, off = 0, c = mid) =>
      ax === 'x' ? box(w, h, t, m, c, y, at - (inward * t) / 2 + inward * off, { cast }) : box(t, h, w, m, at - (inward * t) / 2 + inward * off, y, c, { cast });
    place(len, 0.45, 0, wallMat);
    place(len, WALL_H - 2.75, 2.75, wallMat);
    // The rolled-up shades under the head.
    place(len, 0.12, 2.63, shade, false, 0.1);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(len, 2.3), glass);
    pane.position.set(ax === 'x' ? mid : at, 0.45 + 1.15, ax === 'x' ? at : mid);
    pane.rotation.y = ax === 'x' ? (inward > 0 ? 0 : Math.PI) : inward > 0 ? Math.PI / 2 : -Math.PI / 2;
    pane.renderOrder = 2;
    g.add(pane);
    for (let s = from; s <= to + 1e-3; s += len / Math.round(len / 1.5)) {
      const x = ax === 'x' ? s : at - inward * 0.05;
      const z = ax === 'x' ? at - inward * 0.05 : s;
      box(0.06, 2.3, 0.06, mullion, x, 0.45, z, { cast: false });
    }
    for (const p of piers) {
      if (ax === 'x') box(PIER.w, WALL_H, PIER.d, wallMat, p, 0, at + inward * (PIER.d / 2 - 0.02));
      else box(PIER.d, WALL_H, PIER.w, wallMat, at + inward * (PIER.d / 2 - 0.02), 0, p);
    }
  };
  const every3 = (from, to, start) => {
    const out = [];
    for (let p = start; p < to - 0.4; p += 3) if (p > from + 0.4) out.push(p);
    return out;
  };
  windowWall('z', HALL.minZ, SOUTH.maxZ, GAME.minX, 1, every3(HALL.minZ, RECEPTION.maxZ, -18));
  windowWall('x', HALL.minX, KITCHEN_X, HALL.minZ, 1, every3(HALL.minX, KITCHEN_X, -1.2));
  windowWall('x', RECEPTION.minX, RECEPTION.maxX, SOUTH.maxZ, -1, [-0.4, 2.3]);
  // The kitchen's north and east walls are solid (it's inside, against the core).
  wall('x', KITCHEN_X, HALL.maxX, HALL.minZ - 0.1);
  wall('z', HALL.minZ, HALL.maxZ, HALL.maxX + 0.1);
  // The purple feature wall behind the booth (a painted panel on the east wall).
  const purple = mat(0x6f5fc4, { roughness: 0.9, emissive: 0x2a2266 });
  box(0.02, KITCHEN_CEIL, PURPLE.maxZ - PURPLE.minZ, purple, HALL.maxX - 0.01, 0, (PURPLE.minZ + PURPLE.maxZ) / 2, { cast: false });
  // The real view from 201 Spear (3D, from OpenStreetMap); the painted backdrops if it can't load.
  // (Nearest buildings 38 m out from the hall's centre: clear of reception, the floor's far corner.)
  loadBayView(g, { near: 38 }).catch((e) => {
    console.warn('bay view unavailable, using painted backdrops', e);
    addViews(g);
  });

  // ---- inside walls
  // Between the game room and the desks: open from the meeting room's glass to the closets, a
  // bulkhead over the opening (down to the desks' drop ceiling).
  // (It runs on over the north-west meeting room's glass too.)
  box(GAME.maxX - GAME.minX, WALL_H - DROP_CEIL, 0.2, wallMat, (GAME.minX + GAME.maxX) / 2, DROP_CEIL, GAME.minZ, { cast: false });
  // The desks' south wall, east of the game room: the closets, the lift lobby's side door, then the
  // core behind the kitchen.
  wall('x', GAME.maxX, SIDE_DOOR[0], HALL.maxZ);
  wall('x', SIDE_DOOR[1], HALL.maxX, HALL.maxZ);
  box(SIDE_DOOR[1] - SIDE_DOOR[0], WALL_H - 2.2, 0.2, wallMat, (SIDE_DOOR[0] + SIDE_DOOR[1]) / 2, 2.2, HALL.maxZ, { cast: false });
  solid(GAME.maxX, SIDE_DOOR[0], HALL.maxZ - 0.1, HALL.maxZ + 0.1);
  solid(SIDE_DOOR[1], HALL.maxX, HALL.maxZ - 0.1, HALL.maxZ + 0.1);
  // The game room's east wall (the sofa's), the wall at the corridor's end, the game room's south
  // wall (the conference room is behind it). The game room is open to the corridor between.
  wall('z', GAME.minZ, CORRIDOR.minZ, GAME.maxX);
  wall('x', GAME.maxX, CORRIDOR.maxX, CORRIDOR.minZ);
  wall('x', GAME.minX, CONF_GLASS.n, GAME.maxZ);
  // Closet doors down the corridor's east side (on the lift lobby's wall).
  for (const z of [4.1, 5.15, 6.2]) closetDoor(g, LIFT.minX - 0.21, z, mat, 'x');
  // A steel bin at the corridor's end.
  const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.62, 20), mat(0xa9acae, { metalness: 0.6, roughness: 0.35 }));
  bin.position.set(CORRIDOR.maxX - 0.3, 0.31, CORRIDOR.minZ + 0.28);
  g.add(bin);
  solid(CORRIDOR.maxX - 0.5, CORRIDOR.maxX, CORRIDOR.minZ, CORRIDOR.minZ + 0.5, 'bin');
  // The lift lobby's west wall, and reception's north and east walls.
  // (Its west wall has Comfy's doors at the south end; the lift lobby's south wall is reception's.)
  wall('z', LIFT.minZ, FRONT_DOOR[0], LIFT.minX - 0.1);
  wall('z', FRONT_DOOR[1], LIFT.maxZ, LIFT.minX - 0.1);
  box(0.2, WALL_H - 2.3, FRONT_DOOR[1] - FRONT_DOOR[0], wallMat, LIFT.minX - 0.1, 2.3, (FRONT_DOOR[0] + FRONT_DOOR[1]) / 2, { cast: false });
  wall('x', LIFT.minX - 0.2, LIFT.maxX, LIFT.maxZ);
  wall('z', LIFT.maxZ, SOUTH.maxZ, RECEPTION.maxX);
  // The conference room's south wall: solid behind the Latent Space, glass onto reception.
  wall('x', CONF.minX, LATENT.maxX, CONF.maxZ);
  // A wall pier by the windows, the black cabinet against it (between the sofa and the round table).
  box(0.35, WALL_H, 1.2, wallMat, GAME.minX + 0.17, 0, 14.4);
  solid(GAME.minX, GAME.minX + 0.35, 13.8, 15.0, 'pier');
  const oakDoor = mat(0xc9a171, { roughness: 0.55 });
  const doorGlass = new THREE.MeshStandardMaterial({ color: 0xd8e8ee, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
  const leafW = (FRONT_DOOR[1] - FRONT_DOOR[0]) / 2;
  for (const s of [-1, 1]) {
    // Held open, back into the lift lobby; the Comfy sign is on the south leaf's glass.
    const hinge = s < 0 ? FRONT_DOOR[0] : FRONT_DOOR[1];
    door(g, oakDoor, doorGlass, LIFT.minX + leafW / 2, hinge - s * 0.05, 2.3, leafW, 'x');
    if (s > 0) comfySign(g, LIFT.minX + leafW / 2, 1.55, hinge - 0.05);
  }
  door(g, oakDoor, doorGlass, SIDE_DOOR[0] + 0.05, HALL.maxZ + 0.1 + (SIDE_DOOR[1] - SIDE_DOOR[0]) / 2 - 0.05, 2.2, SIDE_DOOR[1] - SIDE_DOOR[0] - 0.1, 'z');
  // The open leaves stand out into the room: keep the walker off them.
  solid(LIFT.minX, LIFT.minX + leafW, FRONT_DOOR[0] + 0.02, FRONT_DOOR[0] + 0.08);
  solid(LIFT.minX, LIFT.minX + leafW, FRONT_DOOR[1] - 0.08, FRONT_DOOR[1] - 0.02);
  solid(SIDE_DOOR[0] + 0.02, SIDE_DOOR[0] + 0.08, HALL.maxZ + 0.1, HALL.maxZ + SIDE_DOOR[1] - SIDE_DOOR[0]);

  // ---- glass rooms
  const alu = mat(0xb7bcc2, { roughness: 0.35, metalness: 0.7 });
  const mGlass = new THREE.MeshStandardMaterial({ color: 0xd8e8ee, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  const glassWall = (w, d, x, z, h = DROP_CEIL) => {
    const p = box(w, h, d, mGlass, x, 0, z, { cast: false });
    p.renderOrder = 2;
    box(w + 0.02, 0.05, d + 0.02, alu, x, h - 0.05, z, { cast: false });
    box(w + 0.02, 0.05, d + 0.02, alu, x, 0, z, { cast: false });
  };
  // The desks' meeting rooms: along the walkway (x = MEET.minX), across the south end, between them.
  glassWall(0.04, MEET.maxZ - MEET.minZ, MEET.minX, (MEET.minZ + MEET.maxZ) / 2);
  glassWall(MEET.maxX - MEET.minX, 0.04, (MEET.minX + MEET.maxX) / 2, MEET.maxZ);
  glassWall(MEET.maxX - MEET.minX - 0.1, 0.04, (MEET.minX + MEET.maxX) / 2, MEET.split);
  for (const z of [MEET.split + 1.1, MEET.minZ + 1.1]) box(0.06, DROP_CEIL, 0.05, alu, MEET.minX, 0, z, { cast: false }); // door frames
  solid(MEET.minX - 0.05, MEET.minX + 0.05, MEET.minZ, MEET.maxZ, 'glass');
  solid(MEET.minX, MEET.maxX, MEET.maxZ - 0.05, MEET.maxZ + 0.05, 'glass');
  // The meeting room in the game room's north-west corner: glass on the game room's side and the
  // desks' side, its door off the desks.
  glassWall(NWROOM.maxX - NWROOM.minX, 0.04, (NWROOM.minX + NWROOM.maxX) / 2, NWROOM.maxZ, DROP_CEIL);
  glassWall(NWROOM.maxX - NWROOM.minX, 0.04, (NWROOM.minX + NWROOM.maxX) / 2, NWROOM.minZ);
  const [d0, d1] = NWROOM.door;
  glassWall(0.04, NWROOM.maxZ - d1, NWROOM.maxX, (d1 + NWROOM.maxZ) / 2);
  glassWall(0.04, d0 - NWROOM.minZ, NWROOM.maxX, (NWROOM.minZ + d0) / 2);
  box(0.06, DROP_CEIL, 0.05, alu, NWROOM.maxX, 0, d0, { cast: false });
  box(0.06, DROP_CEIL, 0.05, alu, NWROOM.maxX, 0, d1, { cast: false });
  solid(NWROOM.minX, NWROOM.maxX, NWROOM.maxZ - 0.05, NWROOM.maxZ + 0.05, 'glass');
  solid(NWROOM.minX, NWROOM.maxX, NWROOM.minZ - 0.05, NWROOM.minZ + 0.05, 'glass');
  solid(NWROOM.maxX - 0.05, NWROOM.maxX + 0.05, d1, NWROOM.maxZ, 'glass');
  solid(NWROOM.maxX - 0.05, NWROOM.maxX + 0.05, NWROOM.minZ, d0, 'glass');
  // The conference room south of the game room: its glass front onto the corridor runs on a slant,
  // with a bulkhead over it; a wooden slat ceiling and a poster inside.
  {
    const dx = CONF_GLASS.s - CONF_GLASS.n;
    const dz = CONF.maxZ - CONF.minZ;
    const len = Math.hypot(dx, dz);
    const slant = new THREE.Group();
    slant.position.set((CONF_GLASS.n + CONF_GLASS.s) / 2, 0, (CONF.minZ + CONF.maxZ) / 2);
    slant.rotation.y = Math.atan2(dx, dz);
    g.add(slant);
    const pane = box(0.04, 2.7, len, mGlass, 0, 0, 0, { cast: false, parent: slant });
    pane.renderOrder = 2;
    for (const y of [0, 2.65]) box(0.06, 0.05, len, alu, 0, y, 0, { cast: false, parent: slant });
    box(0.06, 2.7, 0.05, alu, 0, 0, len / 2 - 1.2, { cast: false, parent: slant }); // the door's edge
    box(0.2, WALL_H - 2.7, len, wallMat, 0, 2.7, 0, { cast: false, parent: slant });
    for (let i = 0; i < 8; i++) {
      const z0 = CONF.minZ + (dz * i) / 8;
      const x0 = CONF_GLASS.n + (dx * (i + 0.5)) / 8;
      solid(x0 - 0.12, x0 + 0.06, z0, z0 + dz / 8, 'glass');
    }
    const oak = mat(0xa0723f, { roughness: 0.7 });
    for (let x = CONF.minX + 0.35; x < CONF_GLASS.s - 0.05; x += 0.16) box(0.05, 0.08, dz - 0.2, oak, x, 2.85, (CONF.minZ + CONF.maxZ) / 2, { cast: false });
    plane(CONF_GLASS.s - CONF.minX, dz, mat(0x2a2522, { roughness: 1, side: THREE.DoubleSide }), (CONF.minX + CONF_GLASS.s) / 2, 3.0, (CONF.minZ + CONF.maxZ) / 2, true);
    const poster = box(0.62, 0.86, 0.02, mat(0xe9a3a0, { roughness: 0.8 }), 0.4, 1.25, CONF.minZ + 0.12, { cast: false });
    box(0.22, 0.5, 0.01, mat(0x2b2b2e, { roughness: 0.8 }), 0.42, 1.38, CONF.minZ + 0.135, { cast: false });
    void poster;
  }
  // The conference room's glass onto reception, east of its solid west end.
  glassWall(CONF_GLASS.s - LATENT.maxX, 0.04, (LATENT.maxX + CONF_GLASS.s) / 2, CONF.maxZ, 2.7);
  box(CONF_GLASS.s - LATENT.maxX, WALL_H - 2.7, 0.2, wallMat, (LATENT.maxX + CONF_GLASS.s) / 2, 2.7, CONF.maxZ, { cast: false });
  solid(LATENT.maxX, CONF_GLASS.s, CONF.maxZ - 0.05, CONF.maxZ + 0.05, 'glass');
  // The Latent Space: a white wall by the window, then glass and its door, glass on its east side,
  // a solid back wall (open floor between it and the conference room).
  {
    const L = LATENT;
    box(L.maxX - L.minX, WALL_H, 0.12, wallMat, (L.minX + L.maxX) / 2, 0, L.minZ);
    solid(L.minX, L.maxX, L.minZ - 0.06, L.minZ + 0.06, 'wall');
    const wallEnd = L.door[0] - 0.3;
    box(wallEnd - L.minX, WALL_H, 0.12, wallMat, (L.minX + wallEnd) / 2, 0, L.maxZ);
    glassWall(L.door[0] - wallEnd, 0.04, (wallEnd + L.door[0]) / 2, L.maxZ, 2.7);
    glassWall(L.maxX - L.door[1], 0.04, (L.door[1] + L.maxX) / 2, L.maxZ, 2.7);
    door(g, alu, mGlass, (L.door[0] + L.door[1]) / 2, L.maxZ, 2.7, L.door[1] - L.door[0], 'x');
    glassWall(0.04, L.maxZ - L.minZ, L.maxX, (L.minZ + L.maxZ) / 2, 2.7);
    box(L.maxX - L.minX, WALL_H - 2.7, L.maxZ - L.minZ, wallMat, (L.minX + L.maxX) / 2, 2.7, (L.minZ + L.maxZ) / 2, { cast: false });
    roomLabel(g, 'The Latent Space', L.door[1] + 0.25, 1.5, L.maxZ + 0.03, 0);
    solid(L.minX, L.maxX, L.maxZ - 0.06, L.maxZ + 0.06, 'glass');
    solid(L.maxX - 0.05, L.maxX + 0.05, L.minZ, L.maxZ, 'glass');
  }
  // Pixel and VAE, across reception's south side: Pixel's glass front (a ramen print inside), VAE's
  // dark glass doors behind the desk.
  {
    const [p0, p1] = SOUTH.pixel;
    const z = SOUTH.minZ;
    box(p0 - RECEPTION.minX, WALL_H, 0.2, wallMat, (RECEPTION.minX + p0) / 2, 0, z); // behind the sofa
    glassWall(p1 - p0, 0.04, (p0 + p1) / 2, z, 2.7);
    box(0.06, 2.7, 0.05, alu, p0 + 1.0, 0, z, { cast: false }); // the door's edge
    box(p1 - p0, WALL_H - 2.7, 0.2, wallMat, (p0 + p1) / 2, 2.7, z, { cast: false });
    roomLabel(g, 'Pixel', p0 + 1.25, 1.5, z - 0.04, Math.PI, true);
    box(0.2, WALL_H, SOUTH.maxZ - z, wallMat, p1, 0, (z + SOUTH.maxZ) / 2); // Pixel | VAE
    box(0.2, WALL_H, SOUTH.maxZ - z, wallMat, p0, 0, (z + SOUTH.maxZ) / 2); // behind the sofa | Pixel
    const smoke = new THREE.MeshStandardMaterial({ color: 0x1c2026, transparent: true, opacity: 0.82, roughness: 0.1, metalness: 0.2 });
    const vaeW = RECEPTION.maxX - p1;
    box(0.4, WALL_H, 0.2, wallMat, p1 + 0.2, 0, z);
    box(vaeW - 0.6, 2.5, 0.04, smoke, p1 + 0.4 + (vaeW - 0.6) / 2, 0, z, { cast: false });
    box(vaeW - 0.6, WALL_H - 2.5, 0.2, wallMat, p1 + 0.4 + (vaeW - 0.6) / 2, 2.5, z, { cast: false });
    box(0.2, WALL_H, 0.2, wallMat, RECEPTION.maxX - 0.1, 0, z);
    for (const x of [p1 + 1.0, p1 + 1.5]) box(0.03, 1.2, 0.03, alu, x, 0.5, z - 0.04, { cast: false }); // long pulls
    roomLabel(g, 'VAE', p1 + 0.22, 1.5, z - 0.11, Math.PI, true);
    // Inside Pixel: a round table and the ramen print on its back wall; inside VAE, a lit screen.
    box(1.1, 0.74, 1.1, mat(0xc9a679, { roughness: 0.6 }), (p0 + p1) / 2, 0, (z + SOUTH.maxZ) / 2);
    box(0.9, 0.65, 0.02, mat(0xd89b5a, { roughness: 0.8, emissive: 0x3a2510 }), (p0 + p1) / 2 + 0.6, 1.2, SOUTH.maxZ - 0.15, { cast: false });
    box(1.3, 0.75, 0.04, new THREE.MeshBasicMaterial({ color: 0x7d63d8 }), p1 + vaeW / 2, 1.1, SOUTH.maxZ - 0.2, { cast: false });
    solid(RECEPTION.minX, RECEPTION.maxX, z - 0.1, z + 0.1, 'south_rooms');
  }

  // ---- the lift lobby's elevators (the real one is Elevator.js's, in the east wall at z 0 … 1.1)
  // (Brushed steel, kept mostly matte: there's no reflection map in here to make metal look bright.)
  const steel = mat(0xc4c7ca, { metalness: 0.35, roughness: 0.35 });
  const doorSteel = mat(0xaeb2b6, { metalness: 0.3, roughness: 0.4 });
  for (const z of LIFT_DOORS.east) liftDoor(g, steel, doorSteel, LIFT.maxX, z, -1);
  for (const z of LIFT_DOORS.west) liftDoor(g, steel, doorSteel, LIFT.minX, z, 1);
  // A lower, flat ceiling with downlights.
  plane(LIFT.maxX - LIFT.minX, LIFT.maxZ - LIFT.minZ, mat(0xf4f3f0, { roughness: 0.9, side: THREE.DoubleSide, emissive: 0xb4b1ab }), (LIFT.minX + LIFT.maxX) / 2, LIFT.ceil, (LIFT.minZ + LIFT.maxZ) / 2, true);
  const downlight = new THREE.MeshBasicMaterial({ color: 0xfff6e8 });
  for (let z = LIFT.minZ + 1; z < LIFT.maxZ; z += 1.6) {
    const d = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), downlight);
    d.rotation.x = Math.PI / 2;
    d.position.set((LIFT.minX + LIFT.maxX) / 2, LIFT.ceil - 0.005, z);
    g.add(d);
  }

  // ---- ceilings (from the office photos)
  // Game room, corridor, reception and conference room: exposed, the deck and ducts painted
  // white, linear lights hanging under it.
  const sprayTex = sprayTexture();
  const whiteDeck = new THREE.MeshStandardMaterial({ color: 0xf6f5f2, map: sprayTex, bumpMap: sprayTex, bumpScale: 1.5, emissive: 0xd6d4cf, emissiveMap: sprayTex, roughness: 1, side: THREE.DoubleSide });
  whiteDeck.map.repeat.set(9, 8);
  plane(RECEPTION.maxX - GAME.minX, CONF.maxZ - GAME.minZ, whiteDeck, (GAME.minX + RECEPTION.maxX) / 2, OPEN_CEIL, (GAME.minZ + CONF.maxZ) / 2, true);
  plane(RECEPTION.maxX - RECEPTION.minX, SOUTH.maxZ - CONF.maxZ, whiteDeck, (RECEPTION.minX + RECEPTION.maxX) / 2, OPEN_CEIL, (CONF.maxZ + SOUTH.maxZ) / 2, true);
  const duct = mat(0xf2f1ee, { roughness: 0.55, metalness: 0.1 });
  for (const [x0, x1, z] of [[GAME.minX, RECEPTION.maxX, -4.6], [GAME.minX, GAME.maxX, 3.8], [RECEPTION.minX, RECEPTION.maxX, 13.6]]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, x1 - x0, 18), duct);
    d.rotation.z = Math.PI / 2;
    d.position.set((x0 + x1) / 2, OPEN_CEIL - 0.3, z);
    g.add(d);
  }
  // The linear lights: white bars on thin cables, one run per GAME_LIGHTS x, and two in reception.
  const bar = new THREE.MeshBasicMaterial({ color: 0xfffbf2 });
  const housing = mat(0xf0efec, { roughness: 0.5 });
  const cable = mat(0x444444);
  const linear = (x, z0, z1) => {
    const len = z1 - z0;
    box(0.07, 0.05, len, housing, x, GAME_LIGHTS.y + 0.01, (z0 + z1) / 2, { cast: false });
    box(0.05, 0.012, len - 0.02, bar, x, GAME_LIGHTS.y, (z0 + z1) / 2, { cast: false });
    for (const z of [z0 + 0.2, z1 - 0.2]) box(0.006, OPEN_CEIL - GAME_LIGHTS.y - 0.06, 0.006, cable, x, GAME_LIGHTS.y + 0.06, z, { cast: false });
  };
  for (const x of GAME_LIGHTS.x) linear(x, -5.4, 4.6);
  linear(1.2, 12.6, 16.6);
  linear(3.6, 11.2, 15.4);
  // Sprinklers on the exposed ceiling.
  const chrome = mat(0xd8dadc, { roughness: 0.25, metalness: 0.9 });
  const white = mat(0xf4f3f0, { roughness: 0.6 });
  const sprinklerGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.012, 14);
  const stemGeo = new THREE.CylinderGeometry(0.01, 0.012, 0.05, 8);
  const sprinkler = (x, y, z) => {
    const rose = new THREE.Mesh(sprinklerGeo, chrome);
    rose.position.set(x, y - 0.008, z);
    const stem = new THREE.Mesh(stemGeo, chrome);
    stem.position.set(x, y - 0.04, z);
    g.add(rose, stem);
  };
  for (let x = GAME.minX + 1.2; x < GAME.maxX; x += 3) for (let z = GAME.minZ + 1.5; z < GAME.maxZ; z += 3) sprinkler(x, OPEN_CEIL - 0.45, z);

  // Desks, lounge, meeting rooms: a drop ceiling of 2'x2' acoustic tiles (speckled and fissured)
  // in a white T-bar grid, 2'x4' troffer lights, sprinkler heads, smoke detectors and return-air
  // grilles. Lights point down, so the tiles get a little glow of their own (bounce light).
  const tileMap = acousticTileTexture();
  const tiles = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tileMap, bumpMap: tileMap, bumpScale: 1.2, emissive: 0x8a8781, emissiveMap: tileMap, roughness: 1, side: THREE.DoubleSide });
  tiles.map.repeat.set((KITCHEN_X - HALL.minX) / 0.6, (HALL.maxZ - HALL.minZ) / 0.6);
  plane(KITCHEN_X - HALL.minX, HALL.maxZ - HALL.minZ, tiles, (HALL.minX + KITCHEN_X) / 2, DROP_CEIL, (HALL.minZ + HALL.maxZ) / 2, true);
  const panel = new THREE.MeshBasicMaterial({ map: trofferTexture() });
  const troffer = (x, z, w, d) => {
    plane(w, d, panel, x, DROP_CEIL - 0.006, z, true);
  };
  for (const x of [-3.2, -1.0, 1.2, 3.4]) for (let z = -8.6; z >= -19.4; z -= 2.4) troffer(x, z, 0.6, 1.2);
  for (const [x, z] of [[6.4, -12.8], [6.4, -14.6], [6.4, -17.4], [6.4, -19.2], [6.4, -8.6]]) troffer(x, z, 0.6, 0.6);
  // Return-air grilles: darker slotted 2'x2' panels between the lights.
  const grille = new THREE.MeshStandardMaterial({ map: grilleTexture(), roughness: 0.8, side: THREE.DoubleSide });
  for (const [x, z] of [[-2.1, -12.2], [2.0, -12.2], [-2.1, -16.8], [2.0, -16.8], [-1.6, -19.6], [6.4, -9.8], [0.2, -7.6]])
    plane(0.6, 0.6, grille, x, DROP_CEIL - 0.004, z, true);
  for (let x = HALL.minX + 0.9; x < KITCHEN_X - 0.5; x += 3) for (let z = -7.9; z > HALL.minZ + 0.5; z -= 3) sprinkler(x, DROP_CEIL, z);
  const detGeo = new THREE.CylinderGeometry(0.065, 0.07, 0.035, 20);
  for (const [x, z] of [[-1.6, -11.4], [4.0, -15.8], [-2.0, -17.4], [6.4, -16.0], [6.05, -3.0]]) {
    const det = new THREE.Mesh(detGeo, white);
    det.position.set(x, (x > LIFT.minX && z > LIFT.minZ ? LIFT.ceil : DROP_CEIL) - 0.02, z);
    g.add(det);
  }

  // Kitchen: exposed ceiling, the deck sprayed with grey-white fireproofing, white round ducts,
  // a run of pipes and a cable tray (the pendants come from the layout).
  // (Lit from below by bounce light the renderer doesn't model, so it glows a little itself.)
  const kTex = sprayTexture();
  const spray = new THREE.MeshStandardMaterial({ map: kTex, emissive: 0x8d8a84, emissiveMap: kTex, roughness: 1, side: THREE.DoubleSide });
  spray.map.repeat.set((HALL.maxX - KITCHEN_X) / 2, (HALL.maxZ - HALL.minZ) / 2);
  spray.bumpMap = spray.map;
  spray.bumpScale = 2;
  plane(HALL.maxX - KITCHEN_X, HALL.maxZ - HALL.minZ, spray, (KITCHEN_X + HALL.maxX) / 2, KITCHEN_CEIL, (HALL.minZ + HALL.maxZ) / 2, true);
  // Steel beams under the deck, sprayed like it.
  for (const z of [-8.6, -12.6, -16.6]) box(HALL.maxX - KITCHEN_X, 0.3, 0.18, spray, (KITCHEN_X + HALL.maxX) / 2, KITCHEN_CEIL - 0.3, z, { cast: false });
  const kduct = mat(0xeeeeec, { roughness: 0.55, metalness: 0.15 });
  const len = HALL.maxX - KITCHEN_X;
  for (const z of [-10.5, -16.5]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, len, 20), kduct);
    d.rotation.z = Math.PI / 2;
    d.position.set((KITCHEN_X + HALL.maxX) / 2, KITCHEN_CEIL - 0.48, z);
    g.add(d);
    // Seams every 1.5 m.
    for (let x = KITCHEN_X + 0.75; x < HALL.maxX; x += 1.5) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.228, 0.228, 0.03, 20), kduct);
      ring.rotation.z = Math.PI / 2;
      ring.position.set(x, KITCHEN_CEIL - 0.48, z);
      g.add(ring);
    }
  }
  const pipeMat = mat(0xc9ccd0, { roughness: 0.35, metalness: 0.6 });
  for (const [z, r] of [[-13.4, 0.04], [-13.6, 0.025], [-19.2, 0.05]]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), pipeMat);
    p.rotation.z = Math.PI / 2;
    p.position.set((KITCHEN_X + HALL.maxX) / 2, KITCHEN_CEIL - 0.2, z);
    g.add(p);
  }
  box(len, 0.04, 0.3, pipeMat, (KITCHEN_X + HALL.maxX) / 2, KITCHEN_CEIL - 0.62, -14.4, { cast: false }); // cable tray

  // ---- the partition between desks and kitchen (open at its south end), and its bulkhead
  const [g0, g1] = KITCHEN_GAP;
  if (HALL.maxZ - g1 > 0.01) {
    box(0.2, WALL_H, HALL.maxZ - g1, wallMat, KITCHEN_X, 0, (g1 + HALL.maxZ) / 2);
    solid(KITCHEN_X - 0.1, KITCHEN_X + 0.1, g1, HALL.maxZ);
  }
  box(0.2, WALL_H, g0 - HALL.minZ, wallMat, KITCHEN_X, 0, (HALL.minZ + g0) / 2);
  box(0.2, WALL_H - DROP_CEIL, g1 - g0, wallMat, KITCHEN_X, DROP_CEIL, (g0 + g1) / 2, { cast: false });
  solid(KITCHEN_X - 0.1, KITCHEN_X + 0.1, HALL.minZ, g0);

  // ---- columns (wall planters hang on them)
  for (const [x, z] of COLUMNS) {
    box(0.5, DROP_CEIL, 0.5, wallMat, x, 0, z);
    solid(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 'column');
  }

  // ---- kitchen cabinets along the south wall (pale oak, as in the photos)
  const wood = mat(0xc4a27a, { roughness: 0.6 });
  const quartz = mat(0xf1efea, { roughness: 0.25 });
  box(6.4, 0.88, 0.62, wood, 12.25, 0, HALL.maxZ - 0.31);
  box(6.44, 0.04, 0.66, quartz, 12.25, 0.88, HALL.maxZ - 0.33);
  box(6.4, 0.8, 0.36, wood, 12.25, 1.5, HALL.maxZ - 0.18);
  solid(9.05, 15.45, HALL.maxZ - 0.66, HALL.maxZ, 'cabinets');

  // ---- the game room's weight rack (between the windows, by the table's south end)
  weightRack(g, -3.72, 1.5);
  solid(-4.05, -3.35, 0.85, 2.15, 'weight_rack');
  // ---- reception: the curved, slatted desk, on your left through Comfy's doors against their wall
  // (VAE's doors behind it), and the tall black cabinet against the pier by the windows.
  receptionDesk(g, 3.45, 16.1);
  solid(2.5, LIFT.minX - 0.1, 15.25, SOUTH.minZ, 'reception_desk');
  blackCabinet(g, GAME.minX + 0.63, 14.4);
  solid(GAME.minX + 0.35, GAME.minX + 0.9, 13.9, 14.9, 'cabinet');

  // The real game room has no doors; Explore still calls this.
  function updateDoors() {}

  // ---- lighting: a few broad fixtures per area, plus one shadow light that follows you
  const lights = [];
  const spot = (x, z, y, color, intensity, distance, angle) => {
    const l = new THREE.SpotLight(color, intensity, distance, angle, 1, 2);
    l.position.set(x, y, z);
    l.target.position.set(x, 0, z);
    g.add(l, l.target);
    lights.push(l);
    return l;
  };
  for (const x of [-2.2, 2.0]) for (const z of [-10.4, -15.0]) spot(x, z, DROP_CEIL - 0.05, 0xfff6ea, 14, 13, 1.3);
  spot(-1.9, -18.4, DROP_CEIL - 0.05, 0xffe2bd, 10, 9, 1.3); // lounge
  spot(6.4, -15.8, DROP_CEIL - 0.05, 0xfff6ea, 7, 8, 1.3); // meeting rooms
  spot(-2.5, -8.2, DROP_CEIL - 0.05, 0xfff6ea, 5, 6, 1.3); // the north-west meeting room
  spot(12.5, -15.5, KITCHEN_CEIL - 0.1, 0xffe9cc, 14, 13, 1.3); // kitchen + dining
  for (const z of [-4.4, -1.0, 2.2, 5.4, 8.0, 10.6, 13.4]) spot(6.05, z, LIFT.ceil - 0.05, 0xfff3e2, 6, 6, 1.3); // lift lobby
  for (const [x, z] of [[-1.8, 15.4], [1.4, 13.4], [-2.6, 12.9]]) spot(x, z, OPEN_CEIL - 0.4, 0xfff3e0, 9, 9, 1.3); // reception
  spot(-0.7, 7.7, OPEN_CEIL - 0.4, 0xfff3e0, 8, 9, 1.3); // conference room
  spot(3.8, 5.6, OPEN_CEIL - 0.4, 0xfff3e0, 5, 7, 1.2); // corridor
  const follow = spot(0, -12, DROP_CEIL - 0.1, 0xfff3e0, 0, 7, 1.0);
  follow.castShadow = true;
  follow.shadow.mapSize.set(1024, 1024);
  follow.shadow.camera.near = 0.2;
  follow.shadow.camera.far = 7;
  follow.shadow.bias = -0.0004;
  follow.shadow.normalBias = 0.03;

  // ---- where the walker's centre may go: rooms, and the doorways between them
  const wallIn = 0.1 + M;
  const winIn = PIER.d + 0.05 + M; // clear of the piers
  const midDoor = (FRONT_DOOR[0] + FRONT_DOOR[1]) / 2;
  const rects = [
    { minX: GAME.minX + winIn, maxX: GAME.maxX - wallIn, minZ: GAME.minZ + wallIn, maxZ: GAME.maxZ - wallIn },
    { minX: NWROOM.maxX + 0.05 + M, maxX: GAME.maxX - wallIn, minZ: HALL.maxZ - 0.8, maxZ: GAME.minZ + 1 },
    { minX: HALL.minX + winIn, maxX: HALL.maxX - 0.2 - M, minZ: HALL.minZ + winIn, maxZ: HALL.maxZ - wallIn },
    // the corridor: its mouth into the game room, down past the glass, along reception's south side
    { minX: GAME.maxX - 0.7, maxX: CORRIDOR.maxX - wallIn, minZ: CORRIDOR.minZ + wallIn, maxZ: GAME.maxZ - wallIn },
    { minX: CONF_GLASS.n + 0.1 + M, maxX: CORRIDOR.maxX - wallIn, minZ: GAME.maxZ - 0.6, maxZ: RECEPTION.minZ + 0.6 },
    { minX: LATENT.maxX + 0.05 + M, maxX: RECEPTION.maxX - wallIn, minZ: RECEPTION.minZ + wallIn, maxZ: RECEPTION.maxZ - wallIn },
    { minX: RECEPTION.minX + winIn, maxX: RECEPTION.maxX - wallIn, minZ: LATENT.maxZ + 0.06 + M, maxZ: RECEPTION.maxZ - wallIn },
    { minX: RECEPTION.minX + winIn, maxX: RECEPTION.maxX - wallIn, minZ: RECEPTION.minZ + wallIn, maxZ: LATENT.minZ - 0.06 - M },
    { minX: LIFT.minX + wallIn, maxX: LIFT.maxX - wallIn, minZ: LIFT.minZ + wallIn, maxZ: LIFT.maxZ - wallIn },
    { minX: LIFT.minX - 0.9, maxX: LIFT.minX + 0.8, minZ: midDoor - 0.4, maxZ: midDoor + 0.4 },
    { minX: SIDE_DOOR[0] + M, maxX: SIDE_DOOR[1] - M, minZ: HALL.maxZ - 0.8, maxZ: HALL.maxZ + 0.8 },
  ];
  // …and the camera (with the ceiling height of each part).
  const camRects = [
    { minX: GAME.minX + 0.1, maxX: GAME.maxX - 0.1, minZ: GAME.minZ + 0.1, maxZ: GAME.maxZ - 0.1, top: GAME_LIGHTS.y - 0.1 },
    { minX: NWROOM.maxX + 0.05, maxX: GAME.maxX - 0.1, minZ: HALL.maxZ - 0.2, maxZ: GAME.minZ + 0.3, top: DROP_CEIL - 0.15 },
    { minX: HALL.minX + 0.1, maxX: KITCHEN_X - 0.1, minZ: HALL.minZ + 0.1, maxZ: HALL.maxZ - 0.1, top: DROP_CEIL - 0.15 },
    { minX: KITCHEN_X - 0.1, maxX: HALL.maxX - 0.1, minZ: HALL.minZ + 0.1, maxZ: HALL.maxZ - 0.1, top: KITCHEN_CEIL - 0.4 },
    { minX: CORRIDOR.minX - 0.1, maxX: CORRIDOR.maxX - 0.1, minZ: CORRIDOR.minZ + 0.1, maxZ: CORRIDOR.maxZ - 0.1, top: GAME_LIGHTS.y - 0.1 },
    { minX: CONF_GLASS.s, maxX: CORRIDOR.maxX - 0.1, minZ: GAME.maxZ, maxZ: RECEPTION.minZ + 0.2, top: GAME_LIGHTS.y - 0.1 },
    { minX: RECEPTION.minX + 0.1, maxX: RECEPTION.maxX - 0.1, minZ: RECEPTION.minZ + 0.1, maxZ: RECEPTION.maxZ - 0.1, top: GAME_LIGHTS.y - 0.1 },
    { minX: LIFT.minX + 0.1, maxX: LIFT.maxX - 0.1, minZ: LIFT.minZ + 0.1, maxZ: LIFT.maxZ - 0.1, top: LIFT.ceil - 0.15 },
    { minX: LIFT.minX - 0.4, maxX: LIFT.minX + 0.2, minZ: FRONT_DOOR[0] + 0.05, maxZ: FRONT_DOOR[1] - 0.05, top: 2.2 },
    { minX: SIDE_DOOR[0] + 0.05, maxX: SIDE_DOOR[1] - 0.05, minZ: HALL.maxZ - 0.3, maxZ: HALL.maxZ + 0.3, top: 2.1 },
  ];

  // Places the camera must not go even though they're inside: behind the meeting rooms' glass.
  const camBlocks = [
    { minX: MEET.minX - 0.15, maxX: MEET.maxX, minZ: MEET.minZ, maxZ: MEET.maxZ + 0.15 },
    { minX: NWROOM.minX, maxX: NWROOM.maxX + 0.15, minZ: NWROOM.minZ - 0.15, maxZ: NWROOM.maxZ + 0.15 },
    { minX: CONF.minX, maxX: CONF_GLASS.s + 0.1, minZ: CONF.minZ + 0.05, maxZ: CONF.maxZ },
    { minX: LATENT.minX, maxX: LATENT.maxX + 0.15, minZ: LATENT.minZ - 0.15, maxZ: LATENT.maxZ + 0.15 },
  ];

  const ceilAt = (x, z) => {
    const id = zoneAt(x, z)?.id;
    return id === 'elevators' ? LIFT.ceil : id === 'kitchen' ? KITCHEN_CEIL : id === 'reception' || id === 'corridor' ? OPEN_CEIL - 0.4 : DROP_CEIL;
  };
  let wasInGame = true;
  return {
    group: g,
    colliders,
    rects,
    camRects,
    camBlocks,
    updateDoors,
    lights: lights.filter((l) => l !== follow),
    follow,
    /** Per frame, with the local walker's position (or null when nobody is walking). */
    update(pos) {
      const inGame = !pos || zoneAt(pos.x, pos.z)?.id === 'game';
      // Out of the game room, one shadow light hangs over you; the game room's shadow maps stop updating.
      if (!inGame) {
        follow.position.set(pos.x + 0.4, ceilAt(pos.x, pos.z) - 0.1, pos.z + 0.6);
        follow.target.position.set(pos.x, 0, pos.z);
        follow.target.updateMatrixWorld();
      }
      follow.intensity = THREE.MathUtils.lerp(follow.intensity, inGame ? 0 : 7, 0.1);
      if (inGame !== wasInGame) {
        for (const l of arena.roomShadowLights ?? []) {
          l.shadow.autoUpdate = inGame;
          l.shadow.needsUpdate = true;
        }
        follow.shadow.autoUpdate = !inGame;
        wasInGame = inGame;
      }
    },
  };
}

/**
 * The shell GLB is a 15 × 13 m box; the real room is smaller and its walls, ceiling and lights
 * are built here. Keep only its materials (the oak boards, the white paint, the baseboards).
 */
function hideShell(shell) {
  shell.traverse((o) => {
    if (o.isMesh) o.visible = false;
  });
}

/** An elevator in the lift lobby: a deep steel portal, closed steel doors, the call button. */
function liftDoor(g, steel, doorSteel, wallX, z, inward) {
  const W = 1.1;
  const H = 2.2;
  const face = wallX; // the wall's face
  const add = (w, h, d, m, x, y, zz) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y + h / 2, zz);
    mesh.receiveShadow = true;
    g.add(mesh);
  };
  for (const s of [-1, 1]) add(0.08, H + 0.16, 0.16, steel, face + inward * 0.04, 0, z + s * (W / 2 + 0.08));
  add(0.08, 0.16, W + 0.32, steel, face + inward * 0.04, H, z);
  for (const s of [-1, 1]) add(0.02, H, W / 2 - 0.006, doorSteel, face + inward * 0.012, 0, z + (s * W) / 4);
  add(0.01, 0.26, 0.12, steel, face + inward * 0.006, 0.97, z - inward * 0.0 - (W / 2 + 0.38));
  const btn = new THREE.Mesh(new THREE.CircleGeometry(0.022, 16), new THREE.MeshBasicMaterial({ color: 0xe8e2cf }));
  btn.position.set(face + inward * 0.013, 1.1, z - (W / 2 + 0.38));
  btn.rotation.y = inward > 0 ? Math.PI / 2 : -Math.PI / 2;
  g.add(btn);
}

/** A wood door with a tall glass strip, swung open flat against a wall (hinge at x, centre z). */
function door(g, wood, glassMat, x, z, h, w, ax) {
  const leaf = new THREE.Group();
  const t = 0.045;
  const frame = (ww, hh, y, zz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(t, hh, ww), wood);
    m.position.set(0, y + hh / 2, zz);
    m.castShadow = true;
    leaf.add(m);
  };
  const gw = w * 0.42;
  frame((w - gw) / 2, h, 0, -(w + gw) / 4 - 0.0);
  frame((w - gw) / 2, h, 0, (w + gw) / 4);
  frame(gw, 0.25, 0, 0);
  frame(gw, 0.3, h - 0.3, 0);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.01, h - 0.55, gw), glassMat);
  pane.position.set(0, 0.25 + (h - 0.55) / 2, 0);
  pane.renderOrder = 2;
  leaf.add(pane);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.14), new THREE.MeshStandardMaterial({ color: 0xb0b3b6, metalness: 0.85, roughness: 0.3 }));
  handle.position.set(0.04, 1.0, w / 2 - 0.1);
  leaf.add(handle);
  leaf.position.set(x, 0, z);
  if (ax !== 'z') leaf.rotation.y = Math.PI / 2;
  g.add(leaf);
}

/** A white closet door, flat on a wall: facing +Z ('z') or -X ('x'). */
function closetDoor(g, x, z, mat, face = 'z') {
  const d = new THREE.Group();
  d.position.set(x, 0, z);
  if (face === 'x') d.rotation.y = -Math.PI / 2;
  g.add(d);
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(0.92, 2.2, 0.03), mat(0xf4f3ef, { roughness: 0.6 }));
  leaf.position.y = 1.1;
  d.add(leaf);
  const lever = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.05), mat(0x9a9da0, { metalness: 0.85, roughness: 0.3 }));
  lever.position.set(0.34, 1.0, 0.04);
  d.add(lever);
}

/** The squat stand with a pull-up bar, against the windows (black steel, as in the video). */
function weightRack(g, x, z) {
  const steel = new THREE.MeshStandardMaterial({ color: 0x1d1f22, metalness: 0.6, roughness: 0.45 });
  const add = (w, h, d, xx, y, zz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), steel);
    m.position.set(xx, y + h / 2, zz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
  };
  for (const s of [-1, 1]) {
    add(0.06, 2.25, 0.06, x, 0, z + s * 0.55); // uprights
    add(0.6, 0.05, 0.08, x, 0, z + s * 0.55); // feet
    add(0.07, 0.04, 0.12, x + 0.07, 1.35, z + s * 0.55); // J-hooks
  }
  add(0.06, 0.05, 1.3, x, 2.2, z); // pull-up bar
  add(0.05, 0.05, 1.1, x - 0.2, 0.05, z); // base rail
  // A barbell on the hooks, a plate each end.
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1.6, 10), new THREE.MeshStandardMaterial({ color: 0x9a9ea2, metalness: 0.9, roughness: 0.25 }));
  bar.rotation.x = Math.PI / 2;
  bar.position.set(x + 0.09, 1.42, z);
  g.add(bar);
  for (const s of [-1, 1]) {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 24), steel);
    plate.rotation.x = Math.PI / 2;
    plate.position.set(x + 0.09, 1.42, z + s * 0.68);
    g.add(plate);
  }
}

/** Reception's desk: a curved wall of pale wood slats with a white top, open towards the wall. */
function receptionDesk(g, x, z) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const k = c.getContext('2d');
  k.fillStyle = '#b48a5c';
  k.fillRect(0, 0, 256, 32);
  for (let i = 0; i < 256; i += 8) {
    k.fillStyle = i % 16 ? '#c9a072' : '#d4ad80';
    k.fillRect(i, 0, 6, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  const slats = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide });
  const R = 0.9;
  const arc = Math.PI * 1.25;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.05, 40, 1, true, -arc / 2 + Math.PI, arc), slats);
  body.position.set(x, 0.525, z);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  const top = new THREE.Mesh(new THREE.RingGeometry(R - 0.3, R + 0.04, 40, 1, -arc / 2 + Math.PI / 2, arc), new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.3, side: THREE.DoubleSide }));
  top.rotation.x = -Math.PI / 2;
  top.position.set(x, 1.06, z);
  g.add(top);
}

/** The tall black cabinet with the Comfy sign that you see through the front doors. */
function blackCabinet(g, x, z) {
  // Doors facing +x (into reception), against the pier on the west windows.
  const black = new THREE.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.0, 1.0), black);
  body.position.set(x, 1.0, z);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  const pull = new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.4 });
  for (const dz of [-0.06, 0.06]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.02), pull);
    p.position.set(x + 0.285, 1.15, z + dz);
    g.add(p);
  }
}

/** The Comfy sign on the front door's glass: yellow on black, readable from both sides. */
function comfySign(g, x, y, z) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 160;
  const k = c.getContext('2d');
  k.fillStyle = '#2a1d1a';
  k.fillRect(0, 0, 256, 160);
  k.fillStyle = '#f0ff41';
  k.font = 'bold 72px ui-rounded, "Arial Rounded MT Bold", Helvetica, sans-serif';
  k.textAlign = 'center';
  k.textBaseline = 'middle';
  k.fillText('Comfy', 128, 84);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  for (const side of [1, -1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.175), new THREE.MeshBasicMaterial({ map: t }));
    sign.position.set(x, y, z + side * 0.012);
    sign.rotation.y = side > 0 ? 0 : Math.PI;
    g.add(sign);
  }
}

/** A small room-name card beside a glass door, facing +z (rotY 0) or -z (rotY π). */
function roomLabel(g, text, x, y, z, rotY, dark = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const k = c.getContext('2d');
  k.fillStyle = dark ? '#f4f3f0' : '#ffffff';
  k.fillRect(0, 0, 256, 64);
  k.fillStyle = '#222';
  k.font = '28px Helvetica, Arial, sans-serif';
  k.textAlign = 'center';
  k.textBaseline = 'middle';
  k.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.06), new THREE.MeshBasicMaterial({ map: t }));
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  g.add(m);
}

/** The lift lobby's runner: charcoal, with fine darker stripes along it. */
function runnerTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const k = c.getContext('2d');
  k.fillStyle = '#2b2d33';
  k.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 128; i += 3) {
    k.fillStyle = `rgba(${Math.random() < 0.5 ? '15,16,20' : '70,72,80'},0.6)`;
    k.fillRect(i, 0, 1, 128);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function findMaterial(root, name) {
  let found = null;
  root.traverse((o) => {
    if (found || !o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m.name === name) found = m;
  });
  return found;
}

/** A square tile with a grout line (carpet tiles, concrete, ceiling tiles). */
function tileTexture(fill, line, lineWidth, noise) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = fill;
  x.fillRect(0, 0, 128, 128);
  // A little grain so big floors don't look like flat paint.
  const img = x.getImageData(0, 0, 128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 18 * (1 - noise + 0.3);
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  x.putImageData(img, 0, 0);
  x.strokeStyle = line;
  x.lineWidth = lineWidth;
  x.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** One 2'x2' acoustic ceiling tile in its T-bar: off-white, pin-holed and fissured, edges shadowed. */
function acousticTileTexture() {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  x.fillStyle = '#efede8';
  x.fillRect(0, 0, N, N);
  const img = x.getImageData(0, 0, N, N);
  for (let i = 0; i < img.data.length; i += 4) {
    let v = (Math.random() - 0.5) * 10;
    if (Math.random() < 0.02) v -= 35 + Math.random() * 30; // pinholes
    img.data[i] += v;
    img.data[i + 1] += v;
    img.data[i + 2] += v;
  }
  x.putImageData(img, 0, 0);
  // Fissures: short wandering grooves.
  x.strokeStyle = 'rgba(160,156,148,0.35)';
  x.lineCap = 'round';
  for (let k = 0; k < 70; k++) {
    let px = Math.random() * N;
    let py = Math.random() * N;
    let a = Math.random() * Math.PI * 2;
    x.lineWidth = 0.8 + Math.random() * 1.2;
    x.beginPath();
    x.moveTo(px, py);
    for (let j = 0; j < 5; j++) {
      a += (Math.random() - 0.5) * 1.4;
      px += Math.cos(a) * 4;
      py += Math.sin(a) * 4;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  // The tile sits a touch above the grid: a soft shadow inside its edge, then the white T-bar.
  const sh = x.createLinearGradient(0, 0, 0, 12);
  for (const [w, h, rot] of [[N, 12, 0], [N, 12, 1], [N, 12, 2], [N, 12, 3]]) {
    x.save();
    x.translate(N / 2, N / 2);
    x.rotate((rot * Math.PI) / 2);
    x.translate(-N / 2, -N / 2);
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(120,116,110,0.35)');
    gr.addColorStop(1, 'rgba(120,116,110,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, w, h);
    x.restore();
  }
  void sh;
  x.strokeStyle = '#f7f7f5';
  x.lineWidth = 6;
  x.strokeRect(0, 0, N, N);
  x.strokeStyle = 'rgba(150,150,146,0.7)';
  x.lineWidth = 1;
  x.strokeRect(3.5, 3.5, N - 7, N - 7);
  return canvasTex(c);
}

/** A 2'x4' troffer: white frame, glowing diffuser with a fine prismatic grid and two brighter tubes. */
function trofferTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#e9e8e4';
  x.fillRect(0, 0, 128, 256);
  const gr = x.createLinearGradient(10, 0, 118, 0);
  gr.addColorStop(0, '#f2f1ec');
  gr.addColorStop(0.3, '#ffffff');
  gr.addColorStop(0.5, '#f6f5f0');
  gr.addColorStop(0.7, '#ffffff');
  gr.addColorStop(1, '#f2f1ec');
  x.fillStyle = gr;
  x.fillRect(9, 9, 110, 238);
  x.strokeStyle = 'rgba(200,198,190,0.35)';
  x.lineWidth = 1;
  for (let i = 9; i < 119; i += 4) {
    x.beginPath();
    x.moveTo(i, 9);
    x.lineTo(i, 247);
    x.stroke();
  }
  for (let j = 9; j < 247; j += 4) {
    x.beginPath();
    x.moveTo(9, j);
    x.lineTo(119, j);
    x.stroke();
  }
  x.strokeStyle = '#d4d3ce';
  x.lineWidth = 2;
  x.strokeRect(8, 8, 112, 240);
  return canvasTex(c);
}

/** A return-air grille: a frame around parallel dark slots. */
function grilleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#e6e5e1';
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#5d5f62';
  for (let i = 14; i < 114; i += 7) x.fillRect(12, i, 104, 3.2);
  x.strokeStyle = '#cfceca';
  x.lineWidth = 3;
  x.strokeRect(8, 8, 112, 112);
  return canvasTex(c);
}

/** Sprayed-on fireproofing on an exposed deck: lumpy, grey-white, with darker pits. */
function sprayTexture() {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  x.fillStyle = '#cfccc6';
  x.fillRect(0, 0, N, N);
  // Lumps at a few sizes (wrapped so the texture tiles).
  for (const [count, r0, r1, a] of [[260, 6, 14, 0.18], [900, 2, 5, 0.22], [2500, 0.6, 1.6, 0.3]]) {
    for (let k = 0; k < count; k++) {
      const px = Math.random() * N;
      const py = Math.random() * N;
      const r = r0 + Math.random() * (r1 - r0);
      const light = Math.random() < 0.55;
      x.fillStyle = light ? `rgba(245,243,238,${a})` : `rgba(120,116,110,${a})`;
      for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) {
        x.beginPath();
        x.arc(px + ox, py + oy, r, 0, Math.PI * 2);
        x.fill();
      }
    }
  }
  return canvasTex(c);
}

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/**
 * Office carpet tiles: a dense, slightly flecked loop pile in slate blue-grey. One texture
 * holds a 2x2 block of 0.6 m tiles laid in alternating directions (the usual quarter-turn
 * install), which shows as a faint checker of grain at a distance.
 */
function carpetTexture() {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  const img = x.createImageData(N, N);
  const base = [86, 93, 104];
  for (let y = 0; y < N; y++) {
    for (let px = 0; px < N; px++) {
      const i = (y * N + px) * 4;
      // Rows of loops, running across or along depending on the tile.
      const across = ((px < N / 2) !== (y < N / 2));
      const row = across ? y : px;
      const loop = Math.sin(row * 1.9) * 7 + Math.sin((across ? px : y) * 0.7 + row) * 3;
      const grain = (Math.random() - 0.5) * 34;
      // The odd bright or dark fleck, as in real tufted yarn.
      const fleck = Math.random() < 0.015 ? (Math.random() < 0.5 ? -40 : 30) : 0;
      const v = loop + grain + fleck;
      img.data[i] = base[0] + v;
      img.data[i + 1] = base[1] + v * 1.02;
      img.data[i + 2] = base[2] + v * 1.08;
      img.data[i + 3] = 255;
    }
  }
  x.putImageData(img, 0, 0);
  // Faint seams between tiles.
  x.strokeStyle = 'rgba(40,44,52,0.35)';
  x.lineWidth = 1.5;
  x.strokeRect(0, 0, N, N);
  x.beginPath();
  x.moveTo(N / 2, 0);
  x.lineTo(N / 2, N);
  x.moveTo(0, N / 2);
  x.lineTo(N, N / 2);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Fallback backdrops (if bayview.json is missing): the bay to the north and west, a brick building to the east. */
function addViews(g) {
  const view = (draw, w, h, x, y, z, rotY) => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false }));
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    g.add(m);
  };
  // The backdrops sit ~14 m out; the horizon is drawn at canvas 52%, near eye height.
  const bay = (seed) => (x, w, h) => {
    const horizon = h * 0.52;
    const sky = x.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#8fb6d9');
    sky.addColorStop(1, '#e6eef2');
    x.fillStyle = sky;
    x.fillRect(0, 0, w, horizon);
    // Far hills.
    x.fillStyle = '#9aa9b4';
    x.beginPath();
    x.moveTo(0, horizon);
    for (let i = 0; i <= 40; i++) x.lineTo((i / 40) * w, horizon - 30 - 40 * Math.abs(Math.sin(i * 0.55 + seed)) - 20 * Math.sin(i * 1.7 + seed * 2));
    x.lineTo(w, horizon);
    x.fill();
    // A low skyline on the far shore.
    let r = seed * 99;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let px = 0; px < w; px += 18 + rnd() * 30) {
      const bh = 10 + rnd() * 60;
      x.fillStyle = `rgb(${120 + rnd() * 30},${132 + rnd() * 30},${145 + rnd() * 25})`;
      x.fillRect(px, horizon - bh, 14 + rnd() * 20, bh);
    }
    // The bay.
    const sea = x.createLinearGradient(0, horizon, 0, h);
    sea.addColorStop(0, '#7f9fb3');
    sea.addColorStop(1, '#3d6177');
    x.fillStyle = sea;
    x.fillRect(0, horizon, w, h - horizon);
    x.strokeStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 160; i++) {
      const yy = horizon + Math.pow(rnd(), 1.6) * (h - horizon);
      const len = 10 + ((yy - horizon) / (h - horizon)) * 60;
      x.lineWidth = 1 + ((yy - horizon) / (h - horizon)) * 2;
      const xx = rnd() * w;
      x.beginPath();
      x.moveTo(xx, yy);
      x.lineTo(xx + len, yy);
      x.stroke();
    }
  };
  const H = 24;
  const Y = 1.6 - H * 0.02; // canvas 52% from the top lands at ~eye height
  view(bay(1), 64, H, 2, Y, HALL.minZ - 14, 0);
  view(bay(4), 64, H, HALL.minX - 14, Y, -7, Math.PI / 2);
  view(bay(7), 48, H, 0, Y, SOUTH.maxZ + 14, Math.PI);
}
