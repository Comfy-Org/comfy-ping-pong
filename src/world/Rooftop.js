import * as THREE from 'three';
import { loadBayView, realDirToGame } from './BayView.js';
import { WALL_X, ELEVATOR_SPOT, ELEVATOR_CAM_RECTS } from './Elevator.js';
import { Robot } from './Robot.js';
import { Gulls } from './Gulls.js';
import { Fireworks } from './Fireworks.js';
import { Seats } from './Seats.js';
import { BURN } from '../characters/Character.js';
import { breathe } from '../render/Backstage.js'; // (the build stops for breath between its steps)

/**
 * The roof of 201 Spear, at sunset. It shares the game's coordinates with the office (the
 * elevator car is in the same place in both), and the two are swapped while the elevator's
 * doors are shut: only one is ever visible.
 *
 *  x -13                                                    20
 *   z -20.5 ┌──────────────────── glass railing ───────────────┐  (the bay)
 *           │ hot tub        fire pit + lounge   bar (Rivet) lookout│
 *           │                                       red button   │
 *           │                                    ┌──────┐ HVAC   │
 *           │      helipad                       │ lift │        │
 *      8.5  └────────────────────────────────────┴──────┴────────┘
 */
const DECK = { minX: -13, maxX: 20, minZ: -20.5, maxZ: 8.5 };
const RADIUS = 0.26;
const ROOF_EYE = 3 + 81 + 1.6; // the street is 3 m above the bay; 201 Spear is 81 m tall
const PENTHOUSE = { minX: WALL_X, maxX: 11.6, minZ: -2.2, maxZ: 3.6, h: 3.5 };
const FIRE = { x: -3, z: -9 };
const TUB = { x: -9, z: -16, r: 1.35 };
const BAR = { x: 8.5, z: -15.4, len: 5 };
const SCOPE = { x: 18, z: -18.6 };
const BUTTON = { x: 15, z: -9 };
const PAD = { x: -6, z: 3, r: 4.4 };
const ZONES = [
  { id: 'roof-bar', name: 'Sky Bar', minX: 4.5, maxX: 13, minZ: -20.5, maxZ: -12.5 },
  { id: 'roof-fire', name: 'Fire Pit', minX: -8, maxX: 1.5, minZ: -13.5, maxZ: -4.5 },
  { id: 'roof-tub', name: 'Hot Tub', minX: -13, maxX: -8, minZ: -20.5, maxZ: -12.5 },
  { id: 'roof-pad', name: 'Helipad', minX: -11, maxX: -1, minZ: -2, maxZ: 8.5 },
  { id: 'roof-lookout', name: 'Lookout', minX: 14, maxX: 20, minZ: -20.5, maxZ: -14 },
];
const ROOF_ZONE = { id: 'roof', name: 'The Roof' };
/** The office models the roof's furniture is copied from (_furniture). */
const FROM_OFFICE = ['sofa.glb', 'lounge_chair.glb', 'beanbag.glb', 'potted_tree.glb', 'high_top_table.glb', 'shop_stool.glb'];

export class Rooftop {
  constructor(game, explore) {
    this.game = game;
    this.explore = explore;
    this.group = new THREE.Group();
    this.group.name = 'rooftop';
    this.group.visible = false;
    this.colliders = [];
    this.spots = [];
    this.rects = [{ minX: DECK.minX + 0.35 + RADIUS, maxX: DECK.maxX - 0.35 - RADIUS, minZ: DECK.minZ + 0.35 + RADIUS, maxZ: DECK.maxZ - 0.35 - RADIUS }];
    this.camRects = [{ minX: DECK.minX - 3, maxX: DECK.maxX + 3, minZ: DECK.minZ - 3, maxZ: DECK.maxZ + 3, top: 40 }, ...ELEVATOR_CAM_RECTS];
    // The penthouse is solid to the camera (except the doorway and the car, in camRects above).
    this.camBlocks = [{ minX: PENTHOUSE.minX + 0.2, maxX: PENTHOUSE.maxX, minZ: PENTHOUSE.minZ, maxZ: PENTHOUSE.maxZ }];
    this.night = 0;
    this._nightWant = 1;
    this._t = 0;
    this._built = null;
    this.active = false;
    game.scene.add(this.group);
  }

  /** Builds it the first time (the view takes a moment); resolves when it's ready. */
  ready() {
    // (Its furniture is copied from the office's, which may not be in yet if you began on the street: Game.borrow.)
    return (this._built ??= Promise.resolve(this.game.borrow?.(FROM_OFFICE)).then(() => this._build()).catch((e) => {
      console.error('rooftop', e);
      this._built = null;
    }));
  }

  zoneAt(x, z) {
    return ZONES.find((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) ?? ROOF_ZONE;
  }

  surfaceAt(x, z) {
    if (Math.hypot(x - PAD.x, z - PAD.z) < PAD.r + 0.4) return 'concrete';
    return 'wood';
  }

  // ------------------------------------------------------------------ build

  async _build() {
    const g = this.group;
    this.view = await loadBayView(g, {
      eye: ROOF_EYE,
      center: { x: 2, y: 1.6, z: -13.6 },
      near: 30, // the deck reaches 28 m from the middle: keep the neighbours beyond the railing
      dusk: true,
      breathe,
    });
    await breathe();
    this.sunDir = realDirToGame(this.view.view.sun);
    this._lights();
    this._deck();
    await breathe();
    this._penthouse();
    await breathe();
    this._stringLights();
    this._firePit();
    await breathe();
    this._hotTub();
    await breathe();
    this._bar();
    this._telescope();
    this._redButton();
    await breathe();
    this._helipad();
    this._ball();
    await breathe();
    this._furniture();
    await breathe();
    this.gulls = new Gulls(this.game, g, this._perches, { count: 11, center: new THREE.Vector3(2, 0, -8), radius: 26 });
    this.fireworks = new Fireworks(this.game, g);
    await breathe();
    g.updateMatrixWorld(true);
    await breathe();
    this.seats = new Seats(this.game, this.explore, this._seatProps, []);
    await breathe();
    this.spots.push(...this.seats.spots({ rects: this.rects, colliders: this.colliders }));
    this.setNight(0);
    await breathe();
  }

  _lights() {
    const g = this.group;
    this.hemi = new THREE.HemisphereLight('#9fb2e6', '#5a4048', 0.9);
    g.add(this.hemi);
    const sun = (this.sun = new THREE.DirectionalLight('#ffad66', 2.6));
    const d = this.sunDir.clone().setY(0).normalize();
    sun.position.set(3 + d.x * 40, 9, -6 + d.z * 40);
    sun.target.position.set(3, 0, -6);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 });
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.03;
    g.add(sun, sun.target);
  }

  _deck() {
    const g = this.group;
    const W = DECK.maxX - DECK.minX;
    const D = DECK.maxZ - DECK.minZ;
    const cx = (DECK.minX + DECK.maxX) / 2;
    const cz = (DECK.minZ + DECK.maxZ) / 2;
    const deckTex = plankTexture();
    deckTex.repeat.set(W / 2.4, D / 2.4);
    const deck = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.85 }));
    deck.rotation.x = -Math.PI / 2;
    deck.position.set(cx, 0, cz);
    deck.receiveShadow = true;
    g.add(deck);
    // The building below: its top floors falling away under the railing, windows and all.
    const facade = facadeTexture();
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(W + 0.6, 110, D + 0.6),
      [0, 1, 2, 3, 4, 5].map((i) => {
        const m = new THREE.MeshStandardMaterial({ color: '#c9c1b5', roughness: 0.8, map: facade.map, emissiveMap: facade.lit, emissive: '#ffd9a0', emissiveIntensity: 0 });
        m.map = facade.map.clone();
        m.emissiveMap = facade.lit.clone();
        const across = i < 2 ? D : W;
        for (const t of [m.map, m.emissiveMap]) {
          t.repeat.set(across / 12, 110 / 17.6);
          t.needsUpdate = true;
        }
        return m;
      })
    );
    body.position.set(cx, -55.15, cz);
    body.name = 'building';
    this._facade = body.material;
    g.add(body);
    // Parapet curb, glass panels and a steel top rail all the way round.
    const curb = new THREE.MeshStandardMaterial({ color: '#b7b1a7', roughness: 0.9 });
    const steel = new THREE.MeshStandardMaterial({ color: '#8c939a', metalness: 0.8, roughness: 0.35 });
    const glass = new THREE.MeshPhysicalMaterial({ color: '#cfe6ee', roughness: 0.05, metalness: 0, transmission: 0.85, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });
    const edge = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const ang = Math.atan2(x1 - x0, z1 - z0);
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      const add = (geo, mat, y, shadow = true) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(mx, y, mz);
        m.rotation.y = ang;
        m.castShadow = shadow;
        m.receiveShadow = true;
        g.add(m);
      };
      add(new THREE.BoxGeometry(0.3, 0.3, len + 0.3), curb, 0.15);
      add(new THREE.BoxGeometry(0.02, 0.8, len), glass, 0.7, false);
      add(new THREE.BoxGeometry(0.08, 0.05, len + 0.08), steel, 1.12);
      // Posts every 1.5 m.
      const n = Math.round(len / 1.5);
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.85, 0.05), steel);
        p.position.set(x0 + (x1 - x0) * t, 0.72, z0 + (z1 - z0) * t);
        p.castShadow = true;
        g.add(p);
      }
    };
    const i = 0.15;
    edge(DECK.minX + i, DECK.minZ + i, DECK.maxX - i, DECK.minZ + i);
    edge(DECK.maxX - i, DECK.minZ + i, DECK.maxX - i, DECK.maxZ - i);
    edge(DECK.maxX - i, DECK.maxZ - i, DECK.minX + i, DECK.maxZ - i);
    edge(DECK.minX + i, DECK.maxZ - i, DECK.minX + i, DECK.minZ + i);
    // Gulls sit on the top rail along the bay side and the west side.
    this._perches = [];
    for (let x = DECK.minX + 2; x < DECK.maxX - 2; x += 2.6) this._perches.push({ pos: new THREE.Vector3(x + Math.random() * 0.8, 1.145, DECK.minZ + i), yaw: Math.PI + (Math.random() - 0.5) * 0.8 });
    for (let z = DECK.minZ + 3; z < DECK.maxZ - 2; z += 3.2) this._perches.push({ pos: new THREE.Vector3(DECK.minX + i, 1.145, z), yaw: -Math.PI / 2 + (Math.random() - 0.5) * 0.8 });
  }

  _penthouse() {
    const g = this.group;
    const P = PENTHOUSE;
    const mat = new THREE.MeshStandardMaterial({ color: '#d9d3c8', roughness: 0.85 });
    const trim = new THREE.MeshStandardMaterial({ color: '#3b3f45', roughness: 0.6, metalness: 0.3 });
    const box = (w, h, d, m, x, y, z) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(x, y + h / 2, z);
      b.castShadow = b.receiveShadow = true;
      g.add(b);
      return b;
    };
    // West wall with the doorway (z 0 … 1.1, 2.2 high), and the rest of the box.
    const wx = WALL_X + 0.1;
    box(0.2, P.h, 0 - P.minZ, mat, wx, 0, (P.minZ + 0) / 2);
    box(0.2, P.h, P.maxZ - 1.1, mat, wx, 0, (1.1 + P.maxZ) / 2);
    box(0.2, P.h - 2.2, 1.1, mat, wx, 2.2, 0.55);
    box(P.maxX - P.minX, P.h, 0.2, mat, (P.minX + P.maxX) / 2, 0, P.minZ + 0.1);
    box(P.maxX - P.minX, P.h, 0.2, mat, (P.minX + P.maxX) / 2, 0, P.maxZ - 0.1);
    box(0.2, P.h, P.maxZ - P.minZ, mat, P.maxX - 0.1, 0, (P.minZ + P.maxZ) / 2);
    box(P.maxX - P.minX + 0.3, 0.25, P.maxZ - P.minZ + 0.3, trim, (P.minX + P.maxX) / 2, P.h, (P.minZ + P.maxZ) / 2);
    // A wall lamp either side of the doors.
    for (const z of [-0.5, 1.6]) {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 16), new THREE.MeshBasicMaterial({ color: '#ffe0a8' }));
      lamp.position.set(WALL_X - 0.08, 2.35, z);
      g.add(lamp);
      this._lamps ??= [];
      this._lamps.push(lamp.material);
    }
    const doorLight = new THREE.PointLight('#ffcf8a', 0, 6, 1.8);
    doorLight.position.set(WALL_X - 0.6, 2.4, 0.55);
    g.add(doorLight);
    this._doorLight = doorLight;
    // A sign.
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.3), new THREE.MeshBasicMaterial({ map: textTexture('ROOF DECK', '#e9e4da', '#2b2e33', 512, 140, 74), transparent: true }));
    sign.position.set(WALL_X - 0.005, 2.95, 0.55);
    sign.rotation.y = -Math.PI / 2;
    g.add(sign);
    this.colliders.push({ minX: P.minX, maxX: P.maxX, minZ: P.minZ, maxZ: 0, name: 'wall' });
    this.colliders.push({ minX: P.minX, maxX: P.maxX, minZ: 1.1, maxZ: P.maxZ, name: 'wall' });
    this.colliders.push({ minX: P.minX + 0.2, maxX: P.maxX, minZ: P.minZ, maxZ: P.maxZ, name: 'wall' });
    // HVAC units beside it, fans spinning.
    const unitMat = new THREE.MeshStandardMaterial({ color: '#a7adb2', roughness: 0.6, metalness: 0.4 });
    this._fans = [];
    for (const [x, z] of [[14, -1.2], [14, 2.4], [17.4, -1.2], [17.4, 2.4]]) {
      box(2.6, 1.4, 2.8, unitMat, x, 0, z);
      const grille = new THREE.Mesh(new THREE.CircleGeometry(0.85, 24), new THREE.MeshStandardMaterial({ color: '#2d3034', roughness: 0.8 }));
      grille.rotation.x = -Math.PI / 2;
      grille.position.set(x, 1.405, z);
      g.add(grille);
      const fan = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.02, 0.16), unitMat);
        blade.position.x = 0.38;
        const arm = new THREE.Group();
        arm.rotation.y = (k * Math.PI) / 2;
        arm.add(blade);
        fan.add(arm);
      }
      fan.position.set(x, 1.42, z);
      g.add(fan);
      this._fans.push(fan);
      this.colliders.push({ minX: x - 1.3, maxX: x + 1.3, minZ: z - 1.4, maxZ: z + 1.4, name: 'hvac' });
    }
    this._hum = 0;
  }

  _stringLights() {
    const g = this.group;
    const poles = [
      [-9, -14],
      [3, -14],
      [3, -3.5],
      [-9, -3.5],
    ];
    const poleMat = new THREE.MeshStandardMaterial({ color: '#2e2a27', roughness: 0.7 });
    for (const [x, z] of poles) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.4, 10), poleMat);
      p.position.set(x, 1.7, z);
      p.castShadow = true;
      g.add(p);
      this.colliders.push({ minX: x - 0.08, maxX: x + 0.08, minZ: z - 0.08, maxZ: z + 0.08, name: 'pole' });
    }
    const strands = [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 0],
      [0, 2],
      [1, 3],
    ];
    const bulbs = [];
    const wire = [];
    for (const [a, b] of strands) {
      const [x0, z0] = poles[a];
      const [x1, z1] = poles[b];
      const len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.round(len / 0.55);
      let prev = null;
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        const p = new THREE.Vector3(x0 + (x1 - x0) * t, 3.3 - Math.sin(t * Math.PI) * len * 0.06, z0 + (z1 - z0) * t);
        if (prev) wire.push(prev, p);
        prev = p;
        if (i > 0 && i < n) bulbs.push(p.clone().setY(p.y - 0.06));
      }
    }
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(wire), new THREE.LineBasicMaterial({ color: '#1d1b1a' })));
    const bulbMat = (this._bulbMat = new THREE.MeshBasicMaterial({ color: '#ffd59a' }));
    const inst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 10, 8), bulbMat, bulbs.length);
    const m = new THREE.Matrix4();
    bulbs.forEach((p, i) => inst.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)));
    g.add(inst);
    // A soft glow around each bulb (one Points draw).
    const glowGeo = new THREE.BufferGeometry().setFromPoints(bulbs);
    this._bulbGlow = new THREE.Points(glowGeo, new THREE.PointsMaterial({ map: glowTexture(), color: '#ffc477', size: 0.26, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }));
    g.add(this._bulbGlow);
    // A few real lights so the strands light the deck.
    this._stringLightsL = [
      [-3, -8.7],
      [-6.5, -12],
      [1, -5],
    ].map(([x, z]) => {
      const l = new THREE.PointLight('#ffc98a', 0, 11, 1.6);
      l.position.set(x, 2.9, z);
      g.add(l);
      return l;
    });
  }

  _firePit() {
    const g = this.group;
    const { x, z } = FIRE;
    const stone = new THREE.MeshStandardMaterial({ color: '#6d6761', roughness: 0.95, map: stoneTexture() });
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.42, 32, 1, true), stone);
    ring.position.set(x, 0.21, z);
    ring.castShadow = ring.receiveShadow = true;
    g.add(ring);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.93, 0.09, 8, 32), stone);
    lip.rotation.x = Math.PI / 2;
    lip.position.set(x, 0.42, z);
    g.add(lip);
    const bed = new THREE.Mesh(new THREE.CircleGeometry(0.92, 32), new THREE.MeshStandardMaterial({ color: '#1c1714', roughness: 1 }));
    bed.rotation.x = -Math.PI / 2;
    bed.position.set(x, 0.3, z);
    g.add(bed);
    const logMat = new THREE.MeshStandardMaterial({ color: '#4a3220', roughness: 0.9 });
    for (let i = 0; i < 4; i++) {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.9, 10), logMat);
      log.rotation.set(Math.PI / 2 - 0.35, (i * Math.PI) / 2 + 0.3, 0);
      log.position.set(x, 0.42, z);
      g.add(log);
    }
    // Flames: additive cones that flicker; embers rising above.
    this._flames = [];
    const flameMat = (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.22 + Math.random() * 0.2;
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.16 + Math.random() * 0.08, 0.7, 10, 1, true), flameMat(i % 3 === 0 ? '#ffd07a' : '#ff7a2a'));
      f.position.set(x + Math.cos(a) * r, 0.75, z + Math.sin(a) * r);
      f.userData = { base: f.position.clone(), seed: Math.random() * 10, h: 0.6 + Math.random() * 0.5 };
      g.add(f);
      this._flames.push(f);
    }
    const n = 60;
    const pos = new Float32Array(n * 3);
    this._embers = { n, pos, life: new Float32Array(n), vel: new Float32Array(n * 3) };
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: glowTexture('#ffd08a'), color: '#ffb35a', size: 0.09, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false }));
    pts.frustumCulled = false;
    g.add(pts);
    this._emberGeo = geo;
    this._fireLight = new THREE.PointLight('#ff8a3a', 4, 9, 1.7);
    this._fireLight.position.set(x, 1.1, z);
    g.add(this._fireLight);
    this.colliders.push({ minX: x - 1.05, maxX: x + 1.05, minZ: z - 1.05, maxZ: z + 1.05, name: 'firepit' });
    this.spots.push({
      id: 'fire', label: 'Warm your hands', x, z: z + 1.6, r: 1.0, act: () => this._warm(),
      alt: { code: 'KeyT', label: 'Touch the fire', act: () => this._touchFire() },
    });
  }

  _warm() {
    const lines = ['Toasty.', 'The best seat in the house is the one next to the fire.', 'You hold your hands out. Very cinematic.', 'Marshmallows sold separately.'];
    this.game.hud.message('Fire pit', lines[(this._warmN = (this._warmN ?? -1) + 1) % lines.length], 2.2);
    this.game.sfx._noise(0.6, { gain: 0.08, freq: 1800, q: 0.6 });
    this._fireBoost = 1;
  }

  /**
   * Touch the fire. Why would you. Step up to the pit, reach in, scream, then the burnt-hand
   * routine (Character.touchFire): yank it back with a hop away, shake it out, blow on it.
   * Movement is held for the few seconds it takes; the camera keeps following.
   */
  _touchFire() {
    const g = this.game;
    const ex = g.explore;
    const me = g.players[g.localSide];
    const w = me.walk;
    if (!w || ex.cinematic || me.burning) return;
    const out = new THREE.Vector3(w.pos.x - FIRE.x, 0, w.pos.z - FIRE.z);
    if (out.lengthSq() < 1e-4) out.set(0, 0, 1);
    out.normalize();
    const at = (d) => ({ x: FIRE.x + out.x * d, z: FIRE.z + out.z * d });
    const stand = at(1.22);
    const recoil = at(1.65);
    const face = Math.atan2(-out.x, -out.z);
    const flame = new THREE.Vector3(FIRE.x + out.x * 0.5, 0.85, FIRE.z + out.z * 0.5);
    ex._vel?.set(0, 0, 0);
    g.hud.setPrompt('');
    let phase = 'approach';
    let t = 0;
    const lines = ['Ow. OW. Yes, it was hot.', 'Fire: still hot. Science confirmed.', 'You touched the fire. The fire won.', 'Who could have seen that coming.'];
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
    ex.cinematic = {
      update: (dt) => {
        t += dt;
        w.yaw = face;
        if (phase === 'approach') {
          const left = moveToward(dt, stand, 1.1);
          const turned = Math.abs(Math.atan2(Math.sin(face - (w._body ?? face)), Math.cos(face - (w._body ?? face)))) < 0.12;
          if ((left < 0.02 && turned && w.speed < 0.2) || t > 3) {
            phase = 'burn';
            t = 0;
            me.touchFire(flame);
          }
        } else {
          // The scream on contact, a flare and a hiss from the pit, a hop back off the heat.
          if (t >= BURN.touch && !this._screamed) {
            this._screamed = true;
            g.sfx.scream(flame);
            g.sfx._noise(0.5, { gain: 0.07, freq: 4500, q: 0.7 });
            this._fireBoost = 1.4;
          }
          if (t >= BURN.yank - 0.04 && t < BURN.yank + 0.45) moveToward(dt, recoil, 2.4);
          else moveToward(dt, w.pos, 0);
          if (t >= BURN.blow && !this._burnLine) {
            this._burnLine = true;
            g.hud.message('Fire pit', lines[(this._burnN = (this._burnN ?? -1) + 1) % lines.length], 2.4);
          }
          if (!me.burning) {
            this._screamed = this._burnLine = false;
            ex.cinematic = null;
            g.emit('touchFire');
          }
        }
        ex._updateCamera(dt, w.pos);
      },
    };
  }

  _hotTub() {
    const g = this.group;
    const { x, z, r } = TUB;
    const wood = new THREE.MeshStandardMaterial({ color: '#7a5034', roughness: 0.75, map: staveTexture() });
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.12, r + 0.16, 0.85, 40, 1, true), wood);
    shell.position.set(x, 0.425, z);
    shell.castShadow = shell.receiveShadow = true;
    g.add(shell);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r + 0.08, 0.07, 8, 40), new THREE.MeshStandardMaterial({ color: '#5a3a26', roughness: 0.6 }));
    rim.rotation.x = Math.PI / 2;
    rim.position.set(x, 0.86, z);
    g.add(rim);
    const inner = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.8, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#d8e4e6', side: THREE.BackSide, roughness: 0.4 }));
    inner.position.set(x, 0.45, z);
    g.add(inner);
    this._waterMat = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uNight: { value: 0 } },
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        varying vec2 vUv; uniform float uTime; uniform float uNight;
        void main() {
          vec2 p = vUv - 0.5; float d = length(p);
          float w = sin(d * 40.0 - uTime * 3.0) * 0.5 + sin((p.x + p.y) * 30.0 + uTime * 2.1) * 0.5;
          float caustic = pow(0.5 + 0.5 * sin(p.x * 52.0 + w * 2.0 + uTime) * sin(p.y * 47.0 - w * 2.0 - uTime * 1.3), 4.0);
          vec3 deep = mix(vec3(0.05, 0.35, 0.45), vec3(0.03, 0.55, 0.72), uNight);
          vec3 c = mix(deep, vec3(0.55, 0.95, 1.0), caustic * 0.55 + (1.0 - d * 2.0) * 0.15);
          float bubble = step(0.985, fract(sin(dot(floor(vUv * 60.0), vec2(12.9898, 78.233)) + floor(uTime * 4.0)) * 43758.5453));
          c += bubble * 0.5;
          gl_FragColor = vec4(c, 0.92);
        }`,
      transparent: true,
    });
    const water = new THREE.Mesh(new THREE.CircleGeometry(r, 48), this._waterMat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(x, 0.74, z);
    g.add(water);
    const glow = new THREE.PointLight('#5fe0ff', 0, 4, 2);
    glow.position.set(x, 0.95, z);
    g.add(glow);
    this._tubLight = glow;
    // Steam.
    const tex = glowTexture('#ffffff');
    this._steam = Array.from({ length: 16 }, () => {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
      s.userData.t = Math.random() * 4;
      g.add(s);
      return s;
    });
    // Steps up to it.
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.3, 0.45), wood);
    step.position.set(x + r + 0.45, 0.15, z + 0.3);
    step.castShadow = true;
    g.add(step);
    this.colliders.push({ minX: x - r - 0.16, maxX: x + r + 0.16, minZ: z - r - 0.16, maxZ: z + r + 0.16, name: 'hottub' });
    this.spots.push({ id: 'tub', label: 'Test the water', x: x + r + 0.75, z, r: 1.0, act: () => this._dip() });
  }

  _dip() {
    const lines = ['104°F. Perfect.', 'You dip a hand in. Your jeans suggest you stop there.', 'Bubbly.', 'Someone left a rubber duck in here. It looks familiar.'];
    this.game.hud.message('Hot tub', lines[(this._dipN = (this._dipN ?? -1) + 1) % lines.length], 2.4);
    for (let i = 0; i < 5; i++) setTimeout(() => this.game.sfx._noise(0.12, { gain: 0.07, freq: 900 + Math.random() * 1500, q: 2 }), i * 90);
  }

  _bar() {
    const g = this.group;
    const { x, z, len } = BAR;
    const top = new THREE.MeshStandardMaterial({ color: '#e9e6df', roughness: 0.25, metalness: 0.05 });
    const front = new THREE.MeshStandardMaterial({ color: '#33302c', roughness: 0.6, map: slatTexture() });
    const box = (w, h, d, m, bx, y, bz) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      b.position.set(bx, y + h / 2, bz);
      b.castShadow = b.receiveShadow = true;
      g.add(b);
      return b;
    };
    box(len, 1.04, 0.55, front, x, 0, z);
    box(len + 0.1, 0.05, 0.7, top, x, 1.04, z - 0.04);
    // An LED strip under the top lip.
    const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.02, 0.02), new THREE.MeshBasicMaterial({ color: '#ff9e5e' }));
    strip.position.set(x, 1.0, z + 0.29);
    g.add(strip);
    this._barStrip = strip.material;
    // The back bar: shelves of glowing bottles.
    box(len, 2.1, 0.4, front, x, 0, z - 2.2);
    const shelfMat = new THREE.MeshStandardMaterial({ color: '#d8c3a5', roughness: 0.4 });
    for (const y of [1.15, 1.6]) box(len - 0.3, 0.04, 0.32, shelfMat, x, y, z - 1.9);
    this._bottles = [];
    for (const y of [1.19, 1.64])
      for (let bx = x - len / 2 + 0.35; bx < x + len / 2 - 0.3; bx += 0.24) {
        const h = 0.22 + Math.random() * 0.12;
        const c = new THREE.Color().setHSL(Math.random(), 0.75, 0.45);
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, h, 10), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.2, roughness: 0.15, transparent: true, opacity: 0.85 }));
        b.position.set(bx + Math.random() * 0.05, y + h / 2, z - 1.9 + (Math.random() - 0.5) * 0.1);
        g.add(b);
        this._bottles.push(b.material);
      }
    // A neon sign above.
    const neon = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: neonTexture('SKY BAR'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
    neon.position.set(x, 2.45, z - 1.98);
    g.add(neon);
    this._neon = neon.material;
    const barLight = new THREE.PointLight('#ff9d6b', 0, 7, 1.7);
    barLight.position.set(x, 2.3, z - 0.8);
    g.add(barLight);
    this._barLight = barLight;
    // Stools.
    for (let i = 0; i < 4; i++) this._seatClone('shop_stool.glb', x - len / 2 + 0.8 + i * 1.15, z + 0.75, Math.PI);
    this.colliders.push({ minX: x - len / 2 - 0.05, maxX: x + len / 2 + 0.05, minZ: z - 0.35, maxZ: z + 0.3, name: 'bar' });
    this.colliders.push({ minX: x - len / 2, maxX: x + len / 2, minZ: z - 2.45, maxZ: z - 1.7, name: 'backbar' });
    // Rivet works between them.
    this.robot = new Robot(this.game, g, { x, z: z - 1.05, yaw: 0, barTop: 1.065 });
    this.spots.push(this.robot.spot());
  }

  _telescope() {
    const g = this.group;
    const { x, z } = SCOPE;
    const brass = new THREE.MeshStandardMaterial({ color: '#b48a3c', metalness: 0.85, roughness: 0.3 });
    const black = new THREE.MeshStandardMaterial({ color: '#1f2124', metalness: 0.5, roughness: 0.4 });
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.35, 8), black);
      leg.position.set(x + Math.cos(a) * 0.22, 0.64, z + Math.sin(a) * 0.22);
      leg.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
      leg.castShadow = true;
      g.add(leg);
    }
    const head = (this._scopeHead = new THREE.Group());
    head.position.set(x, 1.32, z);
    g.add(head);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.95, 20), brass);
    tube.rotation.x = Math.PI / 2;
    tube.castShadow = true;
    head.add(tube);
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 20), black);
    lens.rotation.x = Math.PI / 2;
    lens.position.z = 0.48;
    head.add(lens);
    // Aimed out over the open bay, where the boats are (and where the fireworks go up).
    const target = new THREE.Vector3(38, 2, -125);
    this._scopeAim = target.clone();
    head.lookAt(target);
    this.colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, name: 'telescope' });
    const back = new THREE.Vector3(0, 0, -1).applyQuaternion(head.quaternion).setY(0).normalize();
    this.spots.push({ id: 'scope', label: 'Look through the telescope', x: x + back.x * 0.8, z: z + back.z * 0.8, r: 0.9, act: () => this._lookThrough() });
  }

  _lookThrough() {
    const ex = this.explore;
    const g = this.game;
    const head = this._scopeHead;
    const eye = head.getWorldPosition(new THREE.Vector3());
    const dir = this._scopeAim.clone().sub(eye).normalize();
    const base = { yaw: Math.atan2(dir.x, dir.z), pitch: Math.asin(dir.y) };
    const start = { yaw: ex.yaw, pitch: ex.pitch, fov: g.camera.fov };
    const vignette = document.createElement('div');
    Object.assign(vignette.style, {
      position: 'absolute', inset: '0', pointerEvents: 'none', zIndex: 5,
      background: 'radial-gradient(circle at 50% 50%, transparent 0, transparent 32vmin, rgba(0,0,0,0.85) 34vmin, #000 40vmin)',
    });
    g.container.appendChild(vignette);
    g.hud.message('', '', 0);
    let zoom = 0;
    const self = this;
    ex.cinematic = {
      allowLook: true,
      onF() {
        head.visible = true;
        g.camera.fov = start.fov;
        g.camera.updateProjectionMatrix();
        vignette.remove();
        ex.yaw = start.yaw;
        ex.pitch = start.pitch;
        ex.cinematic = null;
        return true;
      },
      update(dt) {
        zoom = Math.min(1, zoom + dt * 1.5);
        const k = ex.keys;
        const ax = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
        const ay = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
        ex.yaw -= ax * dt * 0.25;
        ex.pitch -= ay * dt * 0.15;
        const yaw = base.yaw + (ex.yaw - start.yaw) * 0.35;
        const pitch = THREE.MathUtils.clamp(base.pitch - (ex.pitch - start.pitch) * 0.35, -0.5, 0.6);
        const look = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
        head.lookAt(eye.clone().add(look));
        head.visible = false; // you're looking through it, not at it
        g.camera.position.copy(eye).addScaledVector(look, 0.55);
        g.camera.lookAt(eye.clone().add(look));
        g.camera.fov = THREE.MathUtils.lerp(start.fov, 7, zoom * zoom);
        g.camera.updateProjectionMatrix();
        g.hud.setPrompt('<kbd>F</kbd> Step back · drag or WASD to look around');
        self._scoping = true;
      },
    };
  }

  _redButton() {
    const g = this.group;
    const { x, z } = BUTTON;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.0, 24), new THREE.MeshStandardMaterial({ color: '#d8d4cc', roughness: 0.5 }));
    ped.position.set(x, 0.5, z);
    ped.castShadow = true;
    g.add(ped);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 24), new THREE.MeshStandardMaterial({ color: '#f2c200', roughness: 0.5 }));
    ring.position.set(x, 1.02, z);
    g.add(ring);
    const btn = (this._button = new THREE.Mesh(new THREE.SphereGeometry(0.13, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d4141c', emissive: '#ff1a1a', emissiveIntensity: 0.35, roughness: 0.25 })));
    btn.position.set(x, 1.04, z);
    btn.scale.y = 0.7;
    g.add(btn);
    // The sign, on a little stand facing you as you walk up.
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.22), new THREE.MeshBasicMaterial({ map: textTexture('DO NOT PRESS', '#1a1a1a', '#f2c200', 512, 180, 62), side: THREE.DoubleSide }));
    sign.position.set(x, 0.75, z + 0.31);
    g.add(sign);
    this.colliders.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, name: 'button' });
    this.spots.push({ id: 'button', label: 'Press the button', x, z: z + 0.95, r: 0.85, act: () => this._press() });
    this._presses = 0;
  }

  _press() {
    const g = this.game;
    this._buttonT = 0.25;
    g.sfx._blip(220, 0.12, { type: 'square', gain: 0.08 });
    if (this.fireworks.busy) {
      g.hud.message('', 'It’s already doing the thing.', 1.6);
      return;
    }
    this._presses++;
    const lines = [
      ['You pressed it.', 'shock'],
      ['Again?! Fine. FINE.', 'shock'],
      ['At this point it’s really more of a “do press” button.', 'happy'],
    ];
    const [line, mood] = lines[Math.min(this._presses - 1, lines.length - 1)];
    setTimeout(() => this.robot.say(line, mood), 400);
    // Lights down for the show.
    this._nightWant = 1;
    this._nightRate = 0.25;
    setTimeout(() => {
      this.fireworks.show(this._presses === 1 ? 26 : 16);
      setTimeout(() => this.gulls.scare(new THREE.Vector3(2, 0, -30)), 2400);
    }, 1500);
    g.emit('spot', { id: 'button' });
  }

  _helipad() {
    const g = this.group;
    const { x, z, r } = PAD;
    const pad = new THREE.Mesh(new THREE.CircleGeometry(r, 64), new THREE.MeshStandardMaterial({ map: helipadTexture(), roughness: 0.8 }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(x, 0.012, z);
    pad.receiveShadow = true;
    g.add(pad);
    const n = 20;
    const geo = new THREE.SphereGeometry(0.06, 10, 6);
    this._padLights = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#3a2a12' }));
      m.position.set(x + Math.cos(a) * (r + 0.15), 0.05, z + Math.sin(a) * (r + 0.15));
      g.add(m);
      this._padLights.push(m.material);
    }
    // A windsock on the corner.
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), new THREE.MeshStandardMaterial({ color: '#d0d0d0', metalness: 0.6 }));
    mast.position.set(-12.2, 1.2, 7.6);
    g.add(mast);
    const sock = (this._sock = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.9, 16, 4, true), new THREE.MeshStandardMaterial({ color: '#ff6a1f', side: THREE.DoubleSide, map: sockTexture() })));
    sock.geometry.rotateZ(Math.PI / 2);
    sock.geometry.translate(0.45, 0, 0);
    sock.position.set(-12.2, 2.3, 7.6);
    g.add(sock);
    this.colliders.push({ minX: -12.3, maxX: -12.1, minZ: 7.5, maxZ: 7.7, name: 'mast' });
  }

  _ball() {
    const g = this.group;
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.33, 32, 20), new THREE.MeshStandardMaterial({ map: beachBallTexture(), roughness: 0.4 }));
    mesh.castShadow = true;
    mesh.position.set(-1, 0.33, -1.5);
    g.add(mesh);
    this.ball = { mesh, vel: new THREE.Vector3(), r: 0.33 };
  }

  /** Lounge furniture round the fire, planters along the rail (borrowed from the office's models). */
  _furniture() {
    const { x, z } = FIRE;
    this._seatClone('sofa.glb', x, z - 2.6, 0);
    this._seatClone('lounge_chair.glb', x - 2.5, z - 0.2, Math.PI / 2);
    this._seatClone('lounge_chair.glb', x + 2.5, z - 0.2, -Math.PI / 2);
    this._seatClone('beanbag.glb', x - 1.2, z + 2.3, Math.PI);
    this._seatClone('beanbag.glb', x + 1.2, z + 2.3, Math.PI);
    this._seatClone('lounge_chair.glb', TUB.x + 2.6, TUB.z + 2.4, Math.PI * 0.8);
    for (const [px, pz] of [[-12, -19.4], [-5, -19.4], [1.5, -19.4], [13.5, -19.4], [19, -12], [19, -6], [-12, -8], [-12, 0.5], [3, 7.5], [19, 7.5]]) this._prop('potted_tree.glb', px, pz, Math.random() * 6, true);
    this._prop('high_top_table.glb', 15.8, -15.5, 0, true);
    this._seatClone('shop_stool.glb', 15.8, -14.9, Math.PI);
    this._seatClone('shop_stool.glb', 15.8, -16.1, 0);
  }

  _prop(file, x, z, rot, solid) {
    const src = this.game.arena.props?.find((p) => p.file === file) ?? this.game.arena.lent?.get(file); // (lent: Game.borrow)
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

  _seatClone(file, x, z, rot) {
    const obj = this._prop(file, x, z, rot, true);
    if (obj) (this._seatProps ??= []).push({ file, obj });
  }

  // ------------------------------------------------------------------ in and out

  /** Swap the office out and the roof in (the elevator's doors are shut). */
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
    g.scene.fog = null;
    g.scene.background = new THREE.Color('#1c2340');
    ex.seats?.dropRemote(); // their pulled-out chair here is stale by the time we're back
    this._office = { colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats };
    Object.assign(ex, { colliders: this.colliders, rects: this.rects, camRects: this.camRects, camBlocks: this.camBlocks, spots: [...this.spots, ex.elevator.spot('roof')], seats: this.seats });
    ex.world = 'roof';
    ex.zoneAt = (x, z) => this.zoneAt(x, z);
    ex.surfaceAt = (x, z) => this.surfaceAt(x, z);
    ex.zone = 'elevator';
    this.active = true;
    this._stopWind = g.sfx.wind();
    this._firstVisit ??= true;
  }

  leave() {
    const g = this.game;
    const ex = this.explore;
    for (const c of this._hidden ?? []) c.visible = true;
    this._hidden = null;
    this.group.visible = false;
    g.scene.fog = this._fog;
    g.scene.background = this._bg;
    this.seats?.dropRemote();
    if (this._office) Object.assign(ex, this._office);
    ex.world = 'office';
    ex.zoneAt = null;
    ex.surfaceAt = null;
    ex.zone = 'elevator';
    this.active = false;
    this._stopWind?.();
    this._stopWind = null;
  }

  // ------------------------------------------------------------------ per frame

  setNight(k) {
    this.night = k;
    this.view?.setNight(k);
    const day = 1 - k;
    if (this.sun) {
      this.sun.intensity = 2.6 * Math.max(0, 1 - k * 1.6);
      this.hemi.intensity = 0.9 - 0.5 * k;
      this.hemi.color.set('#9fb2e6').lerp(_night.set('#3c4a7a'), k);
      this.hemi.groundColor.set('#5a4048').lerp(_night.set('#1a1620'), k);
    }
    const on = THREE.MathUtils.smoothstep(k, 0.05, 0.5);
    for (const l of this._stringLightsL ?? []) l.intensity = 0.4 + 5 * on;
    if (this._bulbGlow) this._bulbGlow.material.opacity = 0.25 + 0.6 * on;
    if (this._bulbMat) this._bulbMat.color.set('#a8865c').lerp(_night.set('#ffd59a'), 0.4 + 0.6 * on);
    if (this._doorLight) this._doorLight.intensity = 2.5 * on;
    if (this._barLight) this._barLight.intensity = 1 + 5 * on;
    if (this._tubLight) this._tubLight.intensity = 0.5 + 2.5 * on;
    if (this._waterMat) this._waterMat.uniforms.uNight.value = on;
    for (const m of this._facade ?? []) m.emissiveIntensity = 1.4 * on;
    for (const m of this._bottles ?? []) m.emissiveIntensity = 0.2 + 1.2 * on;
    void day;
  }

  update(dt) {
    if (!this.active) return;
    const g = this.game;
    const me = g.players[g.localSide];
    const pos = me.walk?.pos;
    this._t += dt;
    const t = this._t;
    // Sunset into night: a minute and a half for the sun to go, unless the show hurries it.
    if (this.night < this._nightWant) this.setNight(Math.min(this._nightWant, this.night + dt * (this._nightRate ?? 1 / 95)));
    this.view?.update(dt);
    // Flames and embers.
    const boost = (this._fireBoost = Math.max(0, (this._fireBoost ?? 0) - dt * 0.7));
    for (const f of this._flames) {
      const s = f.userData.seed;
      const h = f.userData.h * (0.75 + 0.25 * Math.sin(t * 9 + s * 3) + 0.15 * Math.sin(t * 23 + s)) * (1 + boost * 0.6);
      f.scale.set(1 + 0.15 * Math.sin(t * 13 + s), h, 1 + 0.15 * Math.cos(t * 11 + s));
      f.position.y = 0.42 + 0.35 * h;
      f.position.x = f.userData.base.x + Math.sin(t * 5 + s) * 0.03;
    }
    this._fireLight.intensity = 3.5 + Math.sin(t * 17) * 0.6 + Math.sin(t * 7.3) * 0.5 + boost * 3;
    const E = this._embers;
    for (let i = 0; i < E.n; i++) {
      E.life[i] -= dt;
      if (E.life[i] <= 0) {
        E.life[i] = 1 + Math.random() * 2;
        E.pos[i * 3] = FIRE.x + (Math.random() - 0.5) * 0.6;
        E.pos[i * 3 + 1] = 0.6;
        E.pos[i * 3 + 2] = FIRE.z + (Math.random() - 0.5) * 0.6;
        E.vel[i * 3] = (Math.random() - 0.5) * 0.3;
        E.vel[i * 3 + 1] = 0.6 + Math.random() * 1.0;
        E.vel[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
      }
      E.pos[i * 3] += (E.vel[i * 3] + Math.sin(t * 2 + i) * 0.2) * dt;
      E.pos[i * 3 + 1] += E.vel[i * 3 + 1] * dt;
      E.pos[i * 3 + 2] += E.vel[i * 3 + 2] * dt;
    }
    this._emberGeo.attributes.position.needsUpdate = true;
    // Hot tub.
    this._waterMat.uniforms.uTime.value = t;
    for (const s of this._steam) {
      s.userData.t += dt;
      const k = (s.userData.t % 4) / 4;
      if (k < dt / 4 || !s.userData.a) s.userData.a = [Math.random() * Math.PI * 2, Math.random() * TUB.r * 0.8];
      const [a, r] = s.userData.a;
      s.position.set(TUB.x + Math.cos(a) * r + k * 0.4, 0.8 + k * 1.6, TUB.z + Math.sin(a) * r);
      s.scale.setScalar(0.4 + k * 1.1);
      s.material.opacity = Math.sin(k * Math.PI) * 0.16;
    }
    // Fans, helipad lights, windsock, neon flicker, the red button.
    for (const [i, f] of this._fans.entries()) f.rotation.y += dt * (9 + i);
    const chase = Math.floor(t * 8) % this._padLights.length;
    this._padLights.forEach((m, i) => m.color.set((i - chase + 40) % 5 === 0 ? '#ffe27a' : this.night > 0.3 ? '#6b5020' : '#3a2a12'));
    this._sock.rotation.y = 0.6 + Math.sin(t * 0.7) * 0.25;
    this._sock.rotation.z = -0.15 + Math.sin(t * 2.3) * 0.08;
    this._neon.opacity = Math.random() < 0.01 ? 0.3 : 0.6 + 0.4 * THREE.MathUtils.smoothstep(this.night, 0, 0.4);
    this._buttonT = Math.max(0, (this._buttonT ?? 0) - dt);
    this._button.position.y = 1.04 - (this._buttonT > 0 ? 0.04 : 0);
    this._button.material.emissiveIntensity = 0.3 + 0.4 * (0.5 + 0.5 * Math.sin(t * 3));
    // Characters.
    this.robot.update(dt, pos);
    this.gulls.update(dt, pos, g.camera.position);
    this.fireworks.update(dt, (flash) => {
      // A burst lights the roof up in its colour for a moment.
      this.hemi.intensity = 0.9 - 0.5 * this.night + flash.intensity;
      this.hemi.color.set('#9fb2e6').lerp(_night.set('#3c4a7a'), this.night).lerp(flash.color, Math.min(1, flash.intensity) * 0.6);
    });
    this._updateBall(dt, me);
    if (this._scoping && this.explore.cinematic?.allowLook !== true) this._scoping = false;
    if (this._firstVisit && pos && Math.hypot(pos.x - ELEVATOR_SPOT.x, pos.z - ELEVATOR_SPOT.z) > 3) {
      this._firstVisit = false;
      g.emit('roofFirstSteps');
    }
  }

  _updateBall(dt, me) {
    const b = this.ball;
    const p = b.mesh.position;
    const w = me.walk;
    // Walk into it: a kick, harder the faster you were going.
    if (w && !w.sit) {
      const dx = p.x - w.pos.x;
      const dz = p.z - w.pos.z;
      const d = Math.hypot(dx, dz);
      const min = b.r + RADIUS;
      if (d < min && p.y < 0.9) {
        const nx = dx / (d || 1);
        const nz = dz / (d || 1);
        p.x = w.pos.x + nx * min;
        p.z = w.pos.z + nz * min;
        const kick = 1.5 + w.speed * 1.6;
        const along = b.vel.x * nx + b.vel.z * nz;
        if (along < kick) {
          b.vel.x += nx * (kick - along);
          b.vel.z += nz * (kick - along);
          b.vel.y = Math.max(b.vel.y, 1.2 + w.speed * 0.9);
          this.game.sfx.boing(kick);
        }
      }
    }
    b.vel.y -= 9.8 * dt;
    p.addScaledVector(b.vel, dt);
    if (p.y < b.r) {
      p.y = b.r;
      if (b.vel.y < -0.8) this.game.sfx.boing(-b.vel.y * 0.6);
      b.vel.y = Math.abs(b.vel.y) > 0.8 ? -b.vel.y * 0.62 : 0;
      b.vel.x *= Math.max(0, 1 - dt * 0.9);
      b.vel.z *= Math.max(0, 1 - dt * 0.9);
    }
    // Off the railing, and off anything solid.
    const lim = { minX: DECK.minX + 0.35 + b.r, maxX: DECK.maxX - 0.35 - b.r, minZ: DECK.minZ + 0.35 + b.r, maxZ: DECK.maxZ - 0.35 - b.r };
    if (p.x < lim.minX || p.x > lim.maxX) (p.x = THREE.MathUtils.clamp(p.x, lim.minX, lim.maxX)), (b.vel.x *= -0.6);
    if (p.z < lim.minZ || p.z > lim.maxZ) (p.z = THREE.MathUtils.clamp(p.z, lim.minZ, lim.maxZ)), (b.vel.z *= -0.6);
    for (const c of this.colliders) {
      if (c.top !== undefined && p.y - b.r > c.top) continue;
      const cx = THREE.MathUtils.clamp(p.x, c.minX, c.maxX);
      const cz = THREE.MathUtils.clamp(p.z, c.minZ, c.maxZ);
      const dx = p.x - cx;
      const dz = p.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 >= b.r * b.r || d2 < 1e-8) continue;
      const d = Math.sqrt(d2);
      const nx = dx / d;
      const nz = dz / d;
      p.x = cx + nx * b.r;
      p.z = cz + nz * b.r;
      const vn = b.vel.x * nx + b.vel.z * nz;
      if (vn < 0) {
        b.vel.x -= 1.6 * vn * nx;
        b.vel.z -= 1.6 * vn * nz;
      }
    }
    // Roll.
    const sp = Math.hypot(b.vel.x, b.vel.z);
    if (sp > 1e-3) {
      _axis.set(b.vel.z, 0, -b.vel.x).normalize();
      b.mesh.rotateOnWorldAxis(_axis, (sp * dt) / b.r);
    }
  }
}

const _night = new THREE.Color();
const _axis = new THREE.Vector3();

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

/** Weathered ipe decking: planks along x with staggered butt joints. */
function plankTexture() {
  const [c, x] = canvas(512);
  const rows = 8;
  const h = 512 / rows;
  for (let r = 0; r < rows; r++) {
    let u = -Math.random() * 300;
    while (u < 512) {
      const len = 180 + Math.random() * 260;
      const l = 30 + Math.random() * 10;
      x.fillStyle = `hsl(${22 + Math.random() * 8}, ${28 + Math.random() * 12}%, ${l}%)`;
      x.fillRect(u, r * h, len, h);
      for (let k = 0; k < 14; k++) {
        x.fillStyle = `rgba(30,18,10,${0.06 + Math.random() * 0.08})`;
        x.fillRect(u, r * h + Math.random() * h, len, 1 + Math.random());
      }
      x.fillStyle = 'rgba(20,12,6,0.7)';
      x.fillRect(u, r * h, 2, h);
      u += len;
    }
    x.fillStyle = 'rgba(10,6,3,0.85)';
    x.fillRect(0, r * h + h - 3, 512, 3);
  }
  return tex(c);
}

/** The building's facade below the roof: a day texture and a night one (which windows are lit). */
function facadeTexture() {
  // One tile is 4 × 4 window bays (12 m × 17.6 m); about half the windows are lit at night.
  const [c, x] = canvas(256);
  const [c2, y] = canvas(256);
  x.fillStyle = '#d9d2c6';
  x.fillRect(0, 0, 256, 256);
  y.fillStyle = '#000';
  y.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const u = i * 64;
      const v = j * 64;
      x.fillStyle = '#56606a';
      x.fillRect(u + 5, v + 11, 54, 40);
      x.fillStyle = '#7b8792';
      x.fillRect(u + 5, v + 11, 54, 9);
      if (Math.random() < 0.5) {
        y.fillStyle = Math.random() < 0.8 ? '#ffd9a0' : '#cfe0ff';
        y.fillRect(u + 5, v + 11, 54, 40);
      }
    }
  return { map: tex(c), lit: tex(c2) };
}

function stoneTexture() {
  const [c, x] = canvas(256, 64);
  x.fillStyle = '#7a736b';
  x.fillRect(0, 0, 256, 64);
  for (let r = 0; r < 3; r++)
    for (let u = (r % 2) * -20; u < 256; u += 40 + Math.random() * 20) {
      x.fillStyle = `hsl(30, 6%, ${35 + Math.random() * 20}%)`;
      x.fillRect(u + 2, r * 21 + 2, 38, 18);
    }
  return tex(c);
}

function staveTexture() {
  const [c, x] = canvas(256, 64);
  for (let u = 0; u < 256; u += 16) {
    x.fillStyle = `hsl(24, 40%, ${30 + Math.random() * 10}%)`;
    x.fillRect(u, 0, 16, 64);
    x.fillStyle = 'rgba(0,0,0,0.5)';
    x.fillRect(u, 0, 1, 64);
  }
  x.fillStyle = '#2a2a2a';
  x.fillRect(0, 10, 256, 4);
  x.fillRect(0, 50, 256, 4);
  const t = tex(c);
  t.repeat.set(4, 1);
  return t;
}

function slatTexture() {
  const [c, x] = canvas(128);
  for (let u = 0; u < 128; u += 8) {
    x.fillStyle = `hsl(28, 25%, ${18 + Math.random() * 8}%)`;
    x.fillRect(u, 0, 7, 128);
  }
  const t = tex(c);
  t.repeat.set(4, 1);
  return t;
}

function glowTexture(color = '#ffffff') {
  const [c, x] = canvas(64);
  const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, color);
  g.addColorStop(0.25, 'rgba(255,255,255,0.5)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 64, 64);
  return tex(c, false);
}

function textTexture(text, fg, bg, w, h, size) {
  const [c, x] = canvas(w, h);
  x.fillStyle = bg;
  x.fillRect(0, 0, w, h);
  x.fillStyle = fg;
  x.font = `800 ${size}px ui-sans-serif, Helvetica, Arial, sans-serif`;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  x.fillText(text, w / 2, h / 2 + 4);
  return tex(c, false);
}

function neonTexture(text) {
  const [c, x] = canvas(1024, 256);
  x.font = 'italic 700 150px "Brush Script MT", "Snell Roundhand", cursive';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  for (const [blur, col] of [[40, '#ff4f9a'], [18, '#ff7ab8'], [0, '#ffe6f2']]) {
    x.shadowColor = '#ff2d8a';
    x.shadowBlur = blur;
    x.fillStyle = col;
    x.fillText(text, 512, 132);
  }
  return tex(c, false);
}

function helipadTexture() {
  const [c, x] = canvas(512);
  x.fillStyle = '#4b4d50';
  x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 4000; i++) {
    x.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`;
    x.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  x.strokeStyle = '#f2c200';
  x.lineWidth = 16;
  x.beginPath();
  x.arc(256, 256, 230, 0, Math.PI * 2);
  x.stroke();
  x.strokeStyle = '#ffffff';
  x.lineWidth = 10;
  x.beginPath();
  x.arc(256, 256, 160, 0, Math.PI * 2);
  x.stroke();
  x.fillStyle = '#ffffff';
  x.fillRect(176, 146, 40, 220);
  x.fillRect(296, 146, 40, 220);
  x.fillRect(176, 236, 160, 40);
  return tex(c, false);
}

function sockTexture() {
  const [c, x] = canvas(64);
  for (let i = 0; i < 5; i++) {
    x.fillStyle = i % 2 ? '#ffffff' : '#ff5a14';
    x.fillRect((i * 64) / 5, 0, 64 / 5 + 1, 64);
  }
  return tex(c, false);
}

function beachBallTexture() {
  const [c, x] = canvas(512, 256);
  const cols = ['#e8333a', '#ffffff', '#2f7de1', '#ffffff', '#ffcc1f', '#ffffff'];
  cols.forEach((col, i) => {
    x.fillStyle = col;
    x.fillRect((i * 512) / 6, 0, 512 / 6 + 1, 256);
  });
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 512, 22);
  x.fillRect(0, 234, 512, 22);
  return tex(c, false);
}
