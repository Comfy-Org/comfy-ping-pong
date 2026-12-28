import { pierPoint } from './PierOne.js';
import { SPEAR_PAY_STATIONS, spearPayStations } from './SpearPayStations.js';
import { plantLiftCourt } from './LiftCourtPlanting.js';
import { entranceDoorControls, spearEntranceSigns } from './SpearEntranceSigns.js';
import { tenantLoungeConsole, tenantLoungeSideTable } from './TenantLoungeConsole.js';
import { windowLitterBin } from './WindowLitterBin.js';
import { makeReceptionChair } from './ReceptionChair.js';
import { addSnakePlanting, reflectLeafWindows } from './SnakePlanting.js';
import { contactPatches } from './CycleGeometry.js';
import { tenantArmchair } from './TenantArmchair.js';
import { LiftIdentification } from './LiftIdentification.js';
import { liftTerminal } from './LiftTerminal.js';
import { addParkedScooters } from './ParkedScooters.js';
import { spearPierLining } from './SpearPierLining.js';
import { gardenWing, spearApproach } from './SpearApproach.js';
import { spearCurbPost } from './SpearCurbPost.js';
import { dressCanopy, fitCanopyAddress } from './SpearCanopy.js';
import { addBicycleParking } from './BicycleParking.js';
import { receptionCounterAccessories } from './ReceptionCounter.js';
import { receptionLightStrands, dressLobbyTopiaries, planterGarlands, cafeDoorGlints, entranceWreath, liftHallWreath } from './ReceptionLights.js';
import { receptionParcels, staffChairMat } from './ReceptionParcels.js';
import { receptionChair } from './ReceptionTaskChair.js';
import { folgerArchBrickwork, folgerArchInfill } from './FolgerArch.js';
import { folgerHeights, folgerRoof, folgerSash, warehouseReturn, warehousePanels,
  folgerId, warehouseId, sharedBelt, upperBelt } from './FolgerWarehouse.js';
import { folgerCurbMarker } from './FolgerCurbMarker.js';
import { spearPaving, spearSetts, spearCurb, warehouseWalk, howardDivider, apronDepth, drainWidth, headerDepth, settWidth } from './SpearPaving.js';
import { entranceTreeWells } from './EntranceTreeWells.js';
import { receptionCart } from './ReceptionCart.js';
import { receptionOrchid } from './ReceptionOrchid.js';
import {chestnutCarGlass,northPointSignals} from './PierTwentyNine.js';
import { missionSteuartSignals, missionSteuartPedestrians } from './MissionSteuart.js';
import { broadwaySignals } from './BroadwayWaterfront.js';
import { marketApproachZone } from './MarketApproach.js';
import { AGRICULTURE_BUILDING } from './AgricultureBuilding.js';
import { ferryZone } from './SouthFerryTerminal.js';
import { promenadeVisibility } from './EmbarcaderoApproach.js';
import { pierSevenVisibility } from './PierSeven.js';
import { pierZone, pierVisibility } from './Pier14.js';
import { waterbarZone } from './Waterbar.js';
import { addEntrancePlanters } from './EntrancePlanters.js';
import { addSteuartStreetTree, griffonTrees, steuartStreetTrees } from './SteuartStreetTrees.js';
import { warningMaterial } from './CurbWarnings.js';
import { courtPlane, treeWellCasting } from './CourtTreeWells.js';
import { HowardPlanes } from './HowardPlanes.js';
import { PollardedPlanes } from './PollardedPlanes.js';
import { EntranceTrees } from './EntranceTree.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { applyRoomProbe, captureEnvironment } from './ReflectionProbe.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { SproCafe, SPRO_ENTRY, SPRO_REGISTER, loadSproChair } from './SproCafe.js';
import { StreetReflections } from './StreetReflections.js';
import { MISSION_SIGNALS, PROMENADE_START, promenadeZ } from './MissionCrossing.js';
import { PARK_ZONE } from './RinconPark.js';
import { ChestnutStreetcar } from './ChestnutStreetcar.js';
import { AUDIFFRED, HowardFrontage, HOWARD_JOIN } from './HowardFrontage.js';
import * as THREE from 'three';
import { RecessedDownlights } from './RecessedDownlights.js';
import { WALL_X, ELEVATOR_CAM_RECTS } from './Elevator.js';
import { Gulls } from './Gulls.js';
import { Seats } from './Seats.js';
import { withInteriors } from './interiorWindows.js';
import { Traffic } from '../vehicles/Traffic.js';
import { LANES, sanFranciscoRoutes, trafficSignals } from './SanFranciscoTraffic.js';
import { loadCars, makeCar, VehicleFinishes } from '../vehicles/Cars.js';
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
 *   Spear St (two way) ── 2 lanes, bike lane, parking both sides
 *   ─────────────── sidewalk, trees ─────── z 15
 *   Howard │ corner │ 201 Spear: café │ lobby glass, doors under the canopy │ shops   z 8.8
 *   St     │ x −13.7                  x −6                      x 12.6        x 42.6 │ plaza
 *   (two way, x −35 … −17)
 */
const RADIUS = 0.26;
/** An optional asset that hasn't come after `ms` isn't worth holding up the lobby for. */
const withDeadline = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error(`not loaded after ${ms} ms`)), ms))]);
const PODIUM_H = 8.95; // two-story base below the sawtooth tower
const BRICK_TILE = 2.56; // 32 brick courses at 80 mm in a repeat
const ENTRY_BRICK_WIDTH = 0.864; // four stretchers across the entrance texture
const SPEAR_PIERS = [-12.9, -5.5, 1.9, 9.3, 16.7, 24.1, 31.5, 38.9, 42.25];
// Ground-level brick faces, left to right as seen from Spear. Depth is measured out from the glass.
const LEFT_ENTRY = [[0.36, 1.06], [2.02, 0.56], [2.52, 0.90], [2.56, 0.0]];
const RIGHT_ENTRY = [[8.66, 0.0], [9.04, 1.08], [9.39, 1.08], [9.65, 0.02]];
const FRONT_Z = 8.8; // 201 Spear's glass line along Spear St
const ENTRY_PIER_BACK = FRONT_Z - .24;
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
const LIFTS = { minX: 4.6, maxX: WALL_X, minZ: -7.0, maxZ: 1.6, ceiling: 3.12, face: 0.26 };
// East of the lifts' line in front of the car: the reception desk and the tenant lounge.
const VEST = { minX: WALL_X, maxX: SPEAR_PIERS[4], minZ: 1.9, maxZ: FRONT_Z };
// Distance from the glass to the outside of the lintel. In IMG_0208 the
// outer 14 cm (estimated) is brick, with cream lining behind it.
const DISPLAY_HEAD_DEPTH=.579, DISPLAY_BRICK_RETURN=.14;
const SPEAR_DISPLAY_BAYS=[
  [SPEAR_PIERS[1]+.63,LEFT_ENTRY[0][0],[-3.25,-.35],[.25,.76]],
  [RIGHT_ENTRY.at(-1)[0],VEST.maxX-.63,[11.6,14.3],[.19,.79]],
];
const DOORS = { x0: 3.64, x1: 7.56, h: 2.90 };
const DOOR_MID = (DOORS.x0 + DOORS.x1) / 2;
// Spear St runs along x: curb lines and the building line across the street.
const SPEAR = { near: 15.0, far: 30.0, farWall: 34.5 };
const curbPostSite = [8.50, SPEAR.near-.36];
const entranceParking = [5.2, 12.55];
const outerWells = [-4,15.5], entranceWells = [2.5,7.6], wellZ = SPEAR.near-.9;
const cornerWell=-10.5, treePitch=6.5;
const gardenWells=Array.from({length:6},(_,i)=>22+i*treePitch);
const spearLights=[-7.2,18.8,45], spearMeters=[-7,18,36,48];
const hydrantSite=[-11.6,SPEAR.near-.45];
// Howard St runs along z: curb lines, the building line across it, its double yellow.
const HOWARD = { near: -17.1, far: -35.2, farWall: -40, yellow: -22.8 };
// You can walk this far each way (the sidewalks are barricaded beyond).
const WALK = { west: -44, east: 58, south: -28, north: 37.5 };
// The reception desk (it runs along z and faces west, the way in), in front of walnut fins.
const DESK = { x: 8.25, z: 5.65, len: 3.2 };
const RUG = { x: 0.82, z: 6.28, w: 4.35, d: 3.0 };
// The walnut divider between the sitting area and the corridor to the café.
// The reception end occludes the lounge chair in the registered IMG_0211
// view. Its position is estimated against the fixed glass opening at SPRO.
const DIVIDER = { x0: -3.3, x1: 3.83, z: 4.17, d: 0.39 };
// Frameless glass doors through the west wall into the café, at the corridor's end.
// IMG_0211: the two shoes on the moving leaves are flanked by short fixed
// lights. Estimate the width from the shoe joints against the 2.36 m header.
const CAFE_FRAME = { z0: 1.72, z1: 4.17 };
const CAFE_LINK = { z0: CAFE_FRAME.z0 + .26, z1: CAFE_FRAME.z1 - .26 };
// The tenant lounge, behind glass beyond the desk; its door near the lifts.
const TENANT = { minX: 9.9, maxX: VEST.maxX, minZ: 1.9, maxZ: FRONT_Z, door0: 2.35, door1: 3.45 };
// A dark runner down the lift lobby.
const RUNNER = { x: 6.05, z: -0.65, w: 1.62, d: 6.16 };
const ENTRY_MAT = { x:DOOR_MID, z:FRONT_Z-1.26, w:DOORS.x1-DOORS.x0+.60, d:2.40 };
const REAR_RUNNER = { x: (LIFTS.minX + LIFTS.maxX) / 2, z: LIFTS.minZ + 0.74, w: 2.0, d: 1.08 }; // in front of the back lifts
const REAR_STRIP = { x:LIFTS.maxX-.51, z:(LIFTS.minZ-4.14)/2, width:.07, length:1.54 };
const REAR_SPOTS = [-4.53,-5.78];
// The tenant lounge's rug, across the front half of the room.
const TENANT_RUG = { x: (TENANT.minX + TENANT.maxX) / 2, z: TENANT.maxZ - (TENANT.maxZ - TENANT.minZ) * 0.265, w: TENANT.maxX - TENANT.minX - 0.45, d: (TENANT.maxZ - TENANT.minZ) * 0.53 };
const onRug = (r, x, z) => Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2;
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
const HOWARD_ISLAND = { x: -32.4, radius: .4, from: HOWARD_JOIN, to: SPEAR.near - 4.4, resume: SPEAR.far + 4.4 };
// Estimated radius between the two perpendicular curb ramps. The gutter
// sweeps around the old square corner, clear of the signal pole footings.
const RETURN_RADIUS = 1.06;
const RETURNS = [HOWARD.near, HOWARD.far].flatMap(x => [SPEAR.near, SPEAR.far].map(z => {
  const sx = x === HOWARD.near ? 1 : -1, sz = z === SPEAR.near ? -1 : 1;
  return { x, z, sx, sz, cx: x + sx * RETURN_RADIUS, cz: z + sz * RETURN_RADIUS };
}));
const RAMP_D = 1.2;
const RAMP_FLARE = .32; // Estimated side return, clear of the rounded corner.
// Curb ramps where the crosswalks meet the curbs, kept clear of each corner's flat landing:
// [axis the curb runs along, curb line, the sidewalk's side (+1/−1), span along the curb].
const RAMPS = [
  ['x', 15.0, -1, -15.6, -12.8], ['x', 30.0, 1, -15.6, -12.8],
  ['x', 15.0, -1, -39.4, -36.7], ['x', 30.0, 1, -39.4, -36.7],
  ['z', -17.1, 1, 10.8, 13.6], ['z', -35.2, -1, 10.8, 13.6],
  ['z', -17.1, 1, 31.4, 34.2], ['z', -35.2, -1, 31.4, 34.2],
];
// Use the same spans for the jointed granite and the cuts in the
// background curb and gutter. Leave the full flares at all eight ramps.
const frontageCurbs = RAMPS.map(([axis,street,side,start,end]) => {
  const spear = axis === 'x';
  const span = start < (spear ? HOWARD.far : SPEAR.near)
    ? [spear ? WALK.west : HOWARD_JOIN, start - RAMP_FLARE]
    : [end + RAMP_FLARE, spear ? WALK.east : WALK.north];
  return { axis,street,side,span };
});
const spearFrontage=frontageCurbs.find(c=>c.street===SPEAR.near && c.span[1]===WALK.east).span;
const SPEAR_ZONE = { id: 'street', name: 'Spear St' };
// Poles at the ends of the bayward crossings. Signal heads and walk signs
// share the same phases and materials as the Spear intersection.
const HOWARD_CROSSINGS = [
  { x: -35.4, z: -80.0, direction: -1, streetName: 'Steuart' },
  { x: -15.0, z: -94.0, direction: 1, streetName: 'Steuart' },
  { x: -34.4, z: -130.0, direction: -1, streetName: 'Embarcadero' },
  { x: -13.1, z: -178.4, direction: 1, streetName: 'Embarcadero' },
];
const HOWARD_ZONE = { id: 'howard', name: 'Howard St' };
const MISSION_ZONE = { id: 'mission', name: 'Mission St' };
const STEUART_ZONE = { id: 'steuart', name: 'Steuart St' };
const EMBARCADERO_ZONE = { id: 'embarcadero', name: 'The Embarcadero' };
const PROMENADE_ZONE = { id: 'waterfront', name: 'Waterfront Promenade' };
const LOBBY_ZONE = { id: 'lobby', name: 'Lobby' };
const CAFE_ZONE = { id: 'cafe', name: 'SPRO Coffee Lab' };
// The café in the corner bays, behind the glass on both streets; entrances on Spear and Howard.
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
      { minX: LIFTS.minX + LIFTS.face + R, maxX: LIFTS.maxX - LIFTS.face - R, minZ: LIFTS.minZ + R, maxZ: LOBBY.minZ + R + 0.1 },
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
      { minX: LIFTS.minX + LIFTS.face + 0.1, maxX: LIFTS.maxX - LIFTS.face - 0.1, minZ: LIFTS.minZ + 0.1, maxZ: LOBBY.minZ + 0.3, top: LIFTS.ceiling - 0.15 },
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
      // Leave the historic Mission Street postal hall open inside the west edge.
      { minX: -193, maxX: -179, minZ: HOWARD_JOIN, maxZ: -4.9, name: 'building' },
      { minX: -179, maxX: HOWARD.farWall, minZ: HOWARD_JOIN, maxZ: 9.4, name: 'building' },
      { minX: -200, maxX: -193, minZ: HOWARD_JOIN, maxZ: -62, name: 'building' },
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
    return (this._built ??= Promise.all([loadJson('/assets/view/street.json').catch((e) => (console.warn('lobby', e), null)), loadJson('/assets/view/bayview.json').catch(() => null), loadCars(), withDeadline(loadSproChair(), 8000).catch(e => (console.warn('SPRO chair', e), null))])
      .then(([street, bay, , chair]) => this._build(street, bay, chair))
      .catch((e) => {
        console.error('lobby', e);
        this._built = null;
      }));
  }

  _inLobby(x, z) {
    return z >= LIFTS.minZ - 0.5 && z < FRONT_Z && x > LOBBY.minX - 0.5 && x < VEST.maxX + 0.5;
  }

  zoneAt(x, z) {
    if (x > CAFE.minX + 0.05 && x < CAFE.maxX && z > CAFE.minZ && z < CAFE.maxZ) return CAFE_ZONE;
    if (this._inLobby(x, z)) return LOBBY_ZONE;
    const market = marketApproachZone(x,z);
    if (market) return market;
    if (z < -206) {
      const pier = pierZone(x,z) || ferryZone(x,z);
      if (pier) return pier;
    }
    if (this.frontage && z <= this.frontage.shore(x) + 7.1) return PROMENADE_ZONE;
    if (x >= PROMENADE_START && x < -26 && z < promenadeZ(x)+1.95) return PROMENADE_ZONE;
    if (x >= 54 && x <= 172 && z < -135) return PARK_ZONE;
    const restaurant = this.frontage?.harborCourt?.zoneAt(x, z) || (x>230 && waterbarZone(x,z));
    if (restaurant) return restaurant;
    if (x < -203.2 && z < -99.1 && z > -146) return MISSION_ZONE;
    if (x < -36.7 && z < HOWARD_JOIN && z > -104) return STEUART_ZONE;
    if (z < -131.6) return EMBARCADERO_ZONE;
    // Beside the building on Howard, or up Howard past the Folger building; else Spear St.
    const howard = (z < FRONT_Z && x < EAST_X) || (z > SPEAR.farWall && x < -15);
    return howard ? HOWARD_ZONE : SPEAR_ZONE;
  }

  /** Ground height: sidewalks at 0, the roadway a curb below, ramps between at the crosswalks. */
  groundAt(x, z, character = this.game.players[this.game.localSide]) {
    const upperHeight = this.frontage?.ground.raisedWalk?.heightFor(character,x,z);
    if (upperHeight !== undefined) return upperHeight;
    if (this.frontage && (z < HOWARD_JOIN || marketApproachZone(x,z))) {
      const hotel = this.frontage.harborCourt;
      if (hotel?.zoneAt(x, z)) return hotel.heightAt(x, z);
      return this.frontage.ground.heightAt(x, z);
    }
    for (const [ax, c, side, a0, a1] of RAMPS) {
      const [u, v] = ax === 'x' ? [x, z] : [z, x];
      const t = ((v - c) * side) / RAMP_D;
      if (t >= 0 && t < 1) {
        // The two side triangles rise diagonally to the flat landing.
        const rise = t + Math.max(a0 - u, u - a1, 0) / RAMP_FLARE;
        if (rise < 1) return ROAD_Y * (1 - rise);
      }
    }
    const inSpear = z > SPEAR.near && z < SPEAR.far;
    const inHoward = x > HOWARD.far && x < HOWARD.near;
    if (inHoward && !inSpear && Math.abs(x - HOWARD_ISLAND.x) < HOWARD_ISLAND.radius) {
      const { x: center, radius, from, to, resume } = HOWARD_ISLAND;
      const dz = z > SPEAR.far ? Math.max(resume + radius - z, 0)
        : Math.max(from + radius - z, z - to + radius, 0);
      if ((x - center) ** 2 + dz ** 2 < radius ** 2) return ROAD_Y + 0.12;
    }
    if (inSpear || inHoward) return ROAD_Y;
    for (const {x: edgeX, z: edgeZ, cx, cz} of RETURNS) {
      if (Math.abs(x - edgeX) < RETURN_RADIUS && Math.abs(z - edgeZ) < RETURN_RADIUS &&
          (x - cx) ** 2 + (z - cz) ** 2 > RETURN_RADIUS ** 2) return ROAD_Y;
    }
    return 0;
  }

  surfaceAt(x, z) {
    if (x > CAFE.minX && x < CAFE.maxX && z > CAFE.minZ && z < CAFE.maxZ) return 'concrete';
    if ([RUG, RUNNER, REAR_RUNNER, TENANT_RUG, ENTRY_MAT].some((r) => onRug(r, x, z))) return 'carpet';
    return 'concrete';
  }

  // ------------------------------------------------------------------ build

  _build(street, bay, chair) {
    street = folgerHeights(street);
    this._lights();
    this._sky();
    this._downlights = new RecessedDownlights();
    this._merged(() => this._lobbyShell());
    this.reflections = new StreetReflections(street, toGame, {
      traffic: { position: { x: HOWARD.near - 1, y: ROAD_Y + 1, z: -17 } },
      spearCourt: { position: { x: EAST_X+1, y: 7, z: -6 }, exclude: [288645263, 1550628438, 1550628439, gardenWing.id] },
      spearTraffic: { position: { x: 5.2, y: ROAD_Y + 1, z: SPEAR.near + 1.2 } },
      spear: { position: { x: DOOR_MID, y: 8, z: FRONT_Z + 1 }, exclude: [288645263, 1550628438, 1550628439, 1550628440] },
      ferryEast: { position: { x: -405.0, y: 7, z: -286.5 } },
      oneMarket: { position: { x: -294, y: 58, z: -81 } },
      rincon: { position: { x: -38, y: 15, z: -10 }, exclude: HowardFrontage.rinconIds },
      steuart: { position: { x: -14, y: 13, z: -51 }, exclude: [667097308] },
    }, { isBrick: b => /Folger/.test(b.name ?? '') || b.id === warehouseId });
    this._entrance();
    this._reception();
    this._lounge();
    this._merged(() => this._divider());
    this._merged(() => this._lobbyDetail());
    this._merged(() => this._tenantLounge());
    this._cafeDoors();
    this._tenantChairs();
    this._merged(() => this._elevatorBank());
    this._spearBrick = new THREE.MeshStandardMaterial({ map: spearBrickTexture(), roughness: 0.91 });
    this._entryBrick = entryPierMaterial();
    this._solarGlass = this.reflections.glass('spear');
    this._merged(() => this._groundFloor());
    this._merged(() => this._cafe(chair));
    if (this.game.renderer) {
      this._roomReflection = captureEnvironment(this.game.renderer, this.group, new THREE.Vector3(4.9, 1.6, 2.65));
      for (const mat of [this._whiteGlass, this._satin, this._snakePlanting.leaf, this._snakePlanting.pebble, this._downlights.polish]) {
        mat.envMap = this._roomReflection.texture;
        mat.needsUpdate = true;
      }
      // Reproject the existing room capture at each walnut blade and at the
      // tabletop so the window highlights follow a walking viewer.
      for(const material of [this._finWood,this._loungeTableTop,this._snakePlanting.leaf,this._deskIvory,this._deskGraphite]){
        applyRoomProbe(material,this._roomReflection.texture,new THREE.Vector3(4.9,1.6,2.65),{
          min:new THREE.Vector3(LOBBY.minX,0,LOBBY.minZ),
          max:new THREE.Vector3(TENANT.minX,LOBBY.h,FRONT_Z),
        });
      }
      reflectLeafWindows(this._snakePlanting.leaf,SPEAR_DISPLAY_BAYS,FRONT_Z);
      const finProbe = this._finWood.onBeforeCompile;
      this._finWood.onBeforeCompile = (shader,renderer) => {
        finProbe(shader,renderer);
        // At the base of the varnished blades the narrow sunlit patches on
        // the actual aisle floor resolve more sharply than the room capture.
        // Trace the reflected sightline to that same floor light map.
        shader.uniforms.aisleDaylight={value:this._aisleDaylight};
        shader.fragmentShader='uniform sampler2D aisleDaylight;\n'+shader.fragmentShader.replace(
          '#include <lights_fragment_end>', `
          #include <lights_fragment_end>
          vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
          // The opposite white glass wall is a long pale return on the
          // narrow noses at grazing angles (IMG_0210, reverse in IMG_0211).
          float facing=clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
          if(ray.z<-.025 && vProbePosition.x<${DIVIDER.x1+.3}){
            float travel=(${(LOBBY.minZ+.022).toFixed(3)}-vProbePosition.z)/ray.z;
            vec2 wallHit=vProbePosition.xy+travel*ray.xy;
            float panel=smoothstep(-6.1,-5.7,wallHit.x)*(1.-smoothstep(4.35,4.75,wallHit.x))
                       *smoothstep(-.26,.55,wallHit.y)*(1.-smoothstep(4.12,4.83,wallHit.y));
            reflectedLight.indirectSpecular+=vec3(.89,.86,.76)*panel*(.018+.49*pow(1.-facing,2.7));
          }
          // Two openings admit low sunlight onto the deep cheek nearest
          // reception in IMG_0211. Project the slots in room coordinates so
          // their footprints stay on the wood as the observer moves.
          float cheekZ=vProbePosition.z-3.96;
          float across=vProbePosition.x+.42*cheekZ-3.067;
          float height=vProbePosition.y-.68*cheekZ;
          float slotDistance=min(abs(height-.42),abs(height-.157));
          float slots=(1.-smoothstep(.10,.19,abs(across)))
                     *(1.-smoothstep(.014,.055,slotDistance))
                     *(1.-smoothstep(.15,.25,abs(cheekZ)));
          vec3 roomNormal=inverseTransformDirection(normal,viewMatrix);
          float sunPatch=slots*smoothstep(.40,.89,roomNormal.x);
          reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(2.75,1.78,1.47)*sunPatch;
          reflectedLight.indirectSpecular+=vec3(.18,.095,.081)*sunPatch*(1.-.55*facing);
          if(ray.y<-.025 && vProbePosition.x<${DIVIDER.x1+.3}){
            vec2 floorHit=vProbePosition.xz-ray.xz*vProbePosition.y/ray.y;
            vec2 uv=(floorHit-vec2(${LOBBY.minX.toFixed(3)},${LOBBY.minZ.toFixed(3)}))
              /vec2(${(DIVIDER.x1+1.35-LOBBY.minX).toFixed(3)},${(DIVIDER.z-LOBBY.minZ).toFixed(3)});
            // Varnish blurs a more distant reflection over a wider area.
            float spread=clamp(vProbePosition.y/-ray.y,0.,4.);
            float band=textureLod(aisleDaylight,uv,2.4+.47*spread).r;
            float sheen=.13+.52*pow(1.-facing,3.);
            reflectedLight.indirectSpecular+=vec3(1.,.81,.69)*sheen*band;
          }`);
        shader.vertexShader = shader.vertexShader.replace('#include <uv_vertex>', `
          #include <uv_vertex>
          #ifdef USE_INSTANCING
            vec2 end = instanceMatrix[3].xz;
            vec2 offset = fract(end*vec2(.618,.382)+end.yx*vec2(.19,.57));
            vMapUv += offset;
            vBumpMapUv += offset;
          #endif`);
      };
      this._finWood.customProgramCacheKey = () => 'room-probe-walnut';
      applyRoomProbe(this._receptionFoil,this._roomReflection.texture,new THREE.Vector3(4.9,1.6,2.65),{
        min:new THREE.Vector3(LOBBY.minX,0,LOBBY.minZ),
        max:new THREE.Vector3(TENANT.minX,LOBBY.h,FRONT_Z),
      });
      for (const metal of [this._chairSteel,this._staffChairSteel,this._staffChairHide,this._receptionFoil,this._amberGlass,this._topiaryOrnaments,this._orchidOrnaments,this._standSteel,this._deskFoot,...this._windowPlanterFaces,...this._garlandMaterials]) {
        metal.envMap = this._satin.envMap;
        metal.needsUpdate = true;
      }
    }
    this._buildings(street, bay);
    const howardSurface = this._street();
    const waterfrontPaving = pavingTexture(), waterfrontAsphalt = asphaltTexture();
    waterfrontPaving.repeat.setScalar(1 / 1.5);
    waterfrontAsphalt.repeat.setScalar(1 / 10);
    this.frontage = new HowardFrontage(this.group, this.reflections, waterfrontPaving, waterfrontAsphalt, howardSurface);
    this.frontage.build(street, bay, toGame);
    this.frontage.addWalkingArea(this.rects, this.camRects, this.colliders, WALK.south);
    addEntrancePlanters(this.group, this.colliders, this.reflections.environment('spear'), mulberry(208));
    this.chestnutStreetcar = new ChestnutStreetcar(this.group, chestnutCarGlass(), this.colliders);
    this._streetFurniture(street);
    this._signals();
    this._details();
    const finishes = {
      spearTraffic: new VehicleFinishes(this.reflections, 'spearTraffic'),
      traffic: new VehicleFinishes(this.reflections, 'traffic'),
    };
    this._cars(finishes);
    if (this.game.renderer) {
      // Capture the parked cars, trees and opposite brick facade at pedestrian height.
      const entranceFinishes=[this._entranceGlass,this._windowGlass,this._transomGlass,this._doorSteel,this._kickSteel,this._headerBronze];
      const movingCars = this.traffic.vehicles.map(({ obj }) => obj);
      // Both probes are static. Keep traffic and the car at the Spear probe out of the captures.
      this._trafficProbes = Object.entries(finishes).map(([viewpoint, surface]) => {
        const position = this.reflections.viewpoints[viewpoint].position;
        const probe = captureEnvironment(this.game.renderer, this.group, new THREE.Vector3().copy(position), {
          resolution: 256, far: 160, exclude: viewpoint === 'spearTraffic' ? [this._curbSedan, ...movingCars] : movingCars,
        });
        surface.setEnvironment(probe.texture);
        if(viewpoint==='spearTraffic' && this._folgerArchGlass) {
          // The same street capture supplies the real trees and low entrance
          // opposite the arches. Reproject from the curb to the recessed glass.
          applyRoomProbe(this._folgerArchGlass,probe.texture,new THREE.Vector3().copy(position),{
            min:new THREE.Vector3(-18,ROAD_Y,FRONT_Z),max:new THREE.Vector3(42,17,36.4),
          });
        }
        return probe;
      });
      this._doorReflection = captureEnvironment(this.game.renderer, this.group,
        new THREE.Vector3(DOOR_MID, 1.65, FRONT_Z + 0.15), {
          resolution: 256, far: 160, exclude: [...entranceFinishes, ...movingCars],
        });
      for (const material of entranceFinishes) {
        material.envMap = this._doorReflection.texture;
        material.needsUpdate = true;
      }
    }
    this.gulls = new Gulls(this.game, this.group, this._perches, { count: 6, center: new THREE.Vector3(-6, 0, 18), radius: 26 });
    this.group.updateMatrixWorld(true);
    this.seats = new Seats(this.game, this.explore, this._seatProps ?? [], []);
    this.spots.push(...this.seats.spots({ rects: this.rects, colliders: this.colliders }));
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
      const inBank = z < LOBBY.minZ;
      const l = new THREE.SpotLight(inBank ? '#f4f3e9' : '#fff0dc', inBank ? 14 : 13, 10, 1.21, 0.85, 1.35);
      l.position.set(x, (inBank ? LIFTS.ceiling : LOBBY.h) - 0.12, z);
      l.target.position.set(x, 0.3, z);
      g.add(l, l.target);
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
    // Keep the existing tile grid continuous where the hall meets the lobby.
    // Only the rear landing has dark inserts alongside the elevator bank.
    const plain = stoneTexture(new URL('./textures/hall-honed-stone.webp',import.meta.url));
    const inlaid = stoneTexture(new URL('./textures/reception-inlaid-stone.webp',import.meta.url));
    const makeStone = map => {
      map.rotation = Math.PI / 2;
      map.repeat.set((FRONT_Z - Z0) / 3, (X1 - X0) / 3);
      return new THREE.MeshStandardMaterial({ map, roughness: 0.68, metalness: 0.02 });
    };
    const lobbyStone = makeStone(inlaid);
    const daylightBounds={minX:X0,maxX:DIVIDER.x1+1.35,minZ:L.minZ,maxZ:DIVIDER.z};
    this._aisleDaylight=corridorDaylight(daylightBounds,this._sunDir);
    lobbyStone.lightMap=this._aisleDaylight;
    const daylightDepth=daylightBounds.maxZ-daylightBounds.minZ;
    lobbyStone.lightMap.repeat.set((X1-X0)/(daylightBounds.maxX-X0),-(FRONT_Z-Z0)/daylightDepth);
    lobbyStone.lightMap.offset.y=(FRONT_Z-daylightBounds.minZ)/daylightDepth;
    lobbyStone.lightMapIntensity=5.0;
    const liftStone = makeStone(plain);
    const floorSection = (x0, x1, z0, z1, material) => {
      const floor = this._flat(x1 - x0, z1 - z0, material, (x0 + x1) / 2, (z0 + z1) / 2);
      const uv = floor.geometry.attributes.uv;
      for (let i = 0; i < uv.count; i++) {
        const x = x0 + uv.getX(i) * (x1 - x0);
        const z = z1 - uv.getY(i) * (z1 - z0);
        uv.setXY(i, (x - X0) / (X1 - X0), (FRONT_Z - z) / (FRONT_Z - Z0));
      }
    };
    const hallEnd = RUNNER.z + RUNNER.d / 2;
    // IMG_0213 shows two staggered runs of charcoal stone and a short
    // return at the entrance mat. Set the strips out from the runner corner.
    // The measured anchors are the two game mats. Slab lengths are estimates.
    const matEdge=ENTRY_MAT.z-ENTRY_MAT.d/2;
    const approachBasalt=new THREE.MeshStandardMaterial({
      name:'Reception charcoal stone',map:graniteInlay(),color:'#f8f5ee',roughness:.43,
    });
    // Looking towards SPRO in IMG_0211, all three bands meet the
    // planter side. Estimate their stations from the glass threshold and
    // the end of the walnut screen; the open limestone lane is continuous.
    const corridorStone=lobbyStone.clone();
    corridorStone.name='SPRO aisle limestone';corridorStone.map=plain;
    const corridorBand=corridorStone.clone();
    corridorBand.name='SPRO aisle charcoal inlays';corridorBand.map=graniteInlay();
    corridorBand.map.wrapS=corridorBand.map.wrapT=THREE.RepeatWrapping;
    corridorBand.map.repeat.set((X1-X0)/.35,(FRONT_Z-Z0)/.65);
    corridorBand.roughness=.48;
    const aisleEnd=4.5, aisleSide=DIVIDER.z;
    let station=X0;
    for(const [center,width,tip] of [[-4.78,.27,3.66],[-1.83,.30,3.59],[.94,.35,3.36]]){
      const lo=center-width/2,hi=center+width/2;
      floorSection(station,lo,L.minZ,aisleSide,corridorStone);
      const slab=(tip-L.minZ)/3, joint=.003;
      for(let i=0;i<3;i++){
        const z=L.minZ+i*slab;
        if(i)floorSection(lo,hi,z,z+joint,corridorStone);
        floorSection(lo,hi,z+(i?joint:0),z+slab,corridorBand);
      }
      floorSection(lo,hi,tip,aisleSide,corridorStone);
      station=hi;
    }
    floorSection(station,aisleEnd,L.minZ,aisleSide,corridorStone);
    floorSection(X0,aisleEnd,aisleSide,matEdge,lobbyStone);
    floorSection(7.5,X1,hallEnd,matEdge,lobbyStone);
    floorSection(X0,X1,matEdge,FRONT_Z,lobbyStone);
    let side=4.5;
    for(const [x0,x1,runs] of [[5.18,5.46,[[3.62,5.32,3]]],
      [6.53,6.81,[[hallEnd-.49,3.74,3],[6.03,matEdge,1]]]]) {
      floorSection(side,x0,hallEnd,matEdge,liftStone);
      let end=hallEnd;
      for(const [start,stop,count] of runs) {
        if(start>end)floorSection(x0,x1,end,start,liftStone);
        for(let i=0;i<count;i++) {
          const near=Math.max(hallEnd,start+(stop-start)*i/count);
          const far=start+(stop-start)*(i+1)/count;
          if(i)floorSection(x0,x1,near,near+.0025,liftStone);
          const joint=i ? .0025 : 0;
          this._flat(x1-x0,far-near-joint,approachBasalt,(x0+x1)/2,(near+joint+far)/2);
        }
        end=stop;
      }
      if(end<matEdge)floorSection(x0,x1,end,matEdge,liftStone);
      side=x1;
    }
    floorSection(side,7.5,hallEnd,matEdge,liftStone);
    floorSection(X0,aisleEnd,Z0,L.minZ,lobbyStone);
    floorSection(aisleEnd,LIFTS.minX,Z0,hallEnd,lobbyStone);
    floorSection(LIFTS.maxX, X1, Z0, hallEnd, lobbyStone);
    floorSection(LIFTS.minX, LIFTS.maxX, Z0, hallEnd, liftStone);
    // Approximate positions between the rear mat and the end of the runner.
    const basalt = new THREE.MeshStandardMaterial({ map: graniteInlay(), roughness: 0.55 });
    this._flat(0.23, 0.61, basalt, RUNNER.x + 0.42, -4.25, 0.001);
    this._flat(0.23, 0.61, basalt, RUNNER.x - 0.57, -5.10, 0.001);
    // The slab blocks direct sun. At its underside the white plaster picks up
    // cool light from Spear and a warmer wash near the glass-panelled wall.
    const ceilingSlab = new THREE.MeshStandardMaterial({ color: '#e6e3dc', emissive: '#797873', roughness: 0.94 });
    this._box(X1 - X0 + 0.4, 0.28, FRONT_Z - Z0 + 0.4, ceilingSlab,
      (X0 + X1) / 2, L.h + 0.02, (Z0 + FRONT_Z) / 2);
    const publicWidth = TENANT.minX - X0;
    const plaster = receptionPlaster(publicWidth, FRONT_Z - L.minZ);
    const finish = this._flat(publicWidth, FRONT_Z - L.minZ, plaster,
      X0 + publicWidth / 2, (L.minZ + FRONT_Z) / 2, L.h);
    finish.rotation.x = Math.PI / 2;
    // Recessed lights: square trims with three heads, and round pinholes between.
    const spots = [];
    const pins = [];
    for (let x = X0 + 1.0; x < TENANT.minX; x += 2.7) {
      spots.push([x, 2.84], [x, 6.72]);
      pins.push([x + 0.6, 5.10]);
    }
    this._downlights.place(g,spots,L.h,.34,.13);
    const m = new THREE.Matrix4().makeRotationX(Math.PI / 2);
    const pl = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 12), new THREE.MeshBasicMaterial({ color: '#fff6e6' }), pins.length);
    pins.forEach(([x, z], i) => pl.setMatrixAt(i, m.clone().setPosition(x, L.h - 0.005, z)));
    g.add(pl);
    // Small flush covers alternate with the triple lamps down the aisle in
    // both corridor views. The shadow under the rim is visible looking back.
    const covers=spots.filter(([x,z])=>z===2.84 && x+1.35<4.4);
    const rimProfile=[[.0345,-.001],[.038,-.0033],[.041,-.0025],[.043,-.0003]];
    const rims=new THREE.InstancedMesh(new THREE.LatheGeometry(
      rimProfile.map(([r,y])=>new THREE.Vector2(r,y)),28),
      new THREE.MeshStandardMaterial({color:'#adaba1',roughness:.76,side:THREE.DoubleSide}),covers.length);
    const plugs=new THREE.InstancedMesh(new THREE.CircleGeometry(.0345,28).rotateX(Math.PI/2),
      new THREE.MeshStandardMaterial({color:'#dfdcd2',emissive:'#73716a',roughness:.90}),covers.length);
    for(const [i,[x,z]] of covers.entries()){
      rims.setMatrixAt(i,m.makeTranslation(x+1.35,L.h-.001,z));
      plugs.setMatrixAt(i,m.makeTranslation(x+1.35,L.h-.002,z));
    }
    rims.name='Corridor ceiling cover rims';plugs.name='Corridor ceiling covers';
    g.add(rims,plugs);
    const wall = (this._wallMat = new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.85 }));
    this._satin = new THREE.MeshStandardMaterial({ color: '#c6c9cc', emissive: '#41413f', metalness: 0.52, roughness: 0.31, envMapIntensity: 0.90, map: brushedTexture() });
    const whiteGlass = (this._whiteGlass = new THREE.MeshPhysicalMaterial({
      color: '#ecece5', emissive: '#606059', roughness: 0.27, specularIntensity: 0.30, envMapIntensity: 0.48,
    }));
    // The wall opposite the walnut divider and the planter fronts reflect
    // the same narrow aisle. Both photographs show the reflection strengthening
    // at a grazing angle. The panorama is baked from that aisle in game.
    this._corridorProbe=new RoomReflectionProbe(new URL('./textures/spear-corridor-probe.webp',import.meta.url).href,{
      origin:[0,0],axis:[1,0],min:[L.minX,0,L.minZ],max:[TENANT.minX,L.h,DIVIDER.z+.12],
      capture:[0,1.55,3.03],
    });
    const corridorGlass=this._corridorProbe.apply(whiteGlass.clone(),{strength:.62,blur:1.6,normalWeight:.13});
    // The last panes toward SPRO look past the end of the fins to the shopfront
    // and street trees. Use the café threshold capture and project to the outer frontage.
    const cafeEndProbe=new RoomReflectionProbe(new URL('./textures/spear-cafe-end-probe.webp',import.meta.url).href,{
      origin:[0,0],axis:[1,0],min:[CAFE.minX,0,L.minZ],max:[DIVIDER.x0+2.5,L.h,FRONT_Z],
      capture:[-5.68,1.77,2.78],
    });
    // The strip of sky under the folded soffit spans only a few texels in the
    // room panorama. Project the higher-resolution street capture at the glass.
    const daylight=new THREE.TextureLoader().load(new URL('./textures/spro-howard-window-light.webp',import.meta.url).href);
    daylight.colorSpace=THREE.SRGBColorSpace;
    const cafeEndGlass=cafeEndProbe.apply(whiteGlass.clone(),{strength:.81,blur:.85,normalWeight:.22,
      westWindow:{map:daylight,exposure:1.66,rect:new THREE.Vector4(1.46,.56,4.38,3.91),
        portal:new THREE.Vector3(L.minX,CAFE_FRAME.z0,CAFE_FRAME.z1)},
    });
    const joint = new THREE.MeshStandardMaterial({ color: '#b9bcbc', roughness: 0.4 });
    const cove = ceilingWashMaterial(['#c7c6b9', '#ede7cf', '#fff6ce']);
    const coveLip = new THREE.MeshStandardMaterial({ color: '#e5e3d9', emissive: '#898980', roughness: 0.93 });
    const base = new THREE.MeshStandardMaterial({ color: '#3d3d3f', roughness: 0.4 });
    const C0 = CAFE_FRAME.z0;
    const C1 = CAFE_FRAME.z1;
    // White back-painted glass in tall panels, a joint between each; along a wall at `at`,
    // facing `dir` (+1/−1) on `axis` ('x': a wall along z at x = at; 'z': along x at z = at).
    const panels = (axis, at, dir, a0, a1) => {
      const n = Math.max(1, Math.round((a1 - a0) / 1.5));
      const w = (a1 - a0) / n;
      const o = at + dir * 0.012;
      for (let i = 0; i < n; i++) {
        const c = a0 + (i + 0.5) * w;
        if (axis === 'x') this._box(0.02, L.h - 0.45, w - 0.012, whiteGlass, o, 0.1, c, { cast: false });
        else this._box(w - 0.012, L.h - 0.45, 0.02, c < DIVIDER.x0+2.5 ? cafeEndGlass : corridorGlass, c, 0.1, o, { cast: false });
      }
      for (let i = 0; i <= n; i++) {
        const c = a0 + i * w;
        if (axis === 'x') this._box(0.016, L.h - 0.45, 0.012, joint, at + dir * 0.008, 0.1, c, { cast: false });
        else this._box(0.012, L.h - 0.45, 0.016, joint, c, 0.1, at + dir * 0.008, { cast: false });
      }
      const mid = (a0 + a1) / 2;
      const face = at + dir * 0.024;
      for (const y of [1.04, 2.76]) {
        this._box(axis === 'x' ? 0.006 : a1 - a0, 0.009, axis === 'x' ? a1 - a0 : 0.006,
          joint, axis === 'x' ? face : mid, y, axis === 'x' ? mid : face, { cast: false });
      }
      // Light from behind the glass head washes the inset wall above it.
      const run = a1 - a0;
      const pocketHeight = 0.35;
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(run, pocketHeight), cove);
      wash.rotation.y = axis === 'x' ? dir * Math.PI / 2 : (dir < 0 ? Math.PI : 0);
      wash.position.set(axis === 'x' ? at + dir * 0.005 : mid, L.h - pocketHeight / 2,
        axis === 'z' ? at + dir * 0.005 : mid);
      g.add(wash);
      if (axis === 'x') {
        this._box(0.035, 0.038, run, coveLip, at + dir * 0.24, L.h - 0.038, mid, { cast: false });
        this._box(0.02, 0.1, run, base, at + dir * 0.01, 0, mid, { cast: false });
      } else {
        this._box(run, 0.038, 0.035, coveLip, mid, L.h - 0.038, at + dir * 0.24, { cast: false });
        this._box(run, 0.1, 0.02, base, mid, 0, at + dir * 0.01, { cast: false });
      }
    };
    const wallX = (x, z0, z1, y0 = 0, h = L.h) => this._box(0.2, h, z1 - z0, wall, x, y0, (z0 + z1) / 2);
    const wallZ = (z, x0, x1, y0 = 0, h = L.h) => this._box(x1 - x0, h, 0.2, wall, (x0 + x1) / 2, y0, z);
    const block = (minX, maxX, minZ, maxZ) => this.colliders.push({ minX, maxX, minZ, maxZ, name: 'wall' });
    // West wall (the café behind it), round the café's glass doors.
    wallX(X0 - 0.1, L.minZ - 0.2, C0);
    wallX(X0 - 0.1, C1, FRONT_Z);
    // The full-height transom looks through to SPRO's folded soffit.
    const transom = new THREE.Mesh(new THREE.PlaneGeometry(C1 - C0, L.h - .105 - 2.65),
      new THREE.MeshPhongMaterial({ color: '#dee6e8', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide }));
    transom.rotation.y = Math.PI / 2;
    transom.position.set(X0 - 0.1, (2.65 + L.h - .105) / 2, (C0 + C1) / 2);
    g.add(transom);
    panels('x', X0, 1, L.minZ, C0 - 0.08);
    panels('x', X0, 1, C1 + 0.08, FRONT_Z - 0.15);
    block(X0 - 1, X0, L.minZ - 1, C0);
    // Stop at the café-side plaster face. The banquette has its own contact edge.
    block(CAFE.maxX - .04, X0, C1, FRONT_Z);
    // North wall of the hall: the corridor's white wall, from the café to the lift lobby.
    wallZ(L.minZ - 0.1, X0 - 0.2, LIFTS.minX);
    panels('z', L.minZ, 1, X0 + 0.05, LIFTS.minX - 0.05);
    block(X0 - 1, LIFTS.minX, L.minZ - 1, L.minZ);
    const address = new THREE.Mesh(new THREE.PlaneGeometry(1.15,0.16),
      new THREE.MeshBasicMaterial({map:textTexture('201 SPEAR','#5a5d59',null,512,80,46,3),alphaTest:0.4}));
    address.position.set(3.15,1.72,L.minZ+0.035);
    g.add(address);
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
    const width = LIFTS.maxX - LIFTS.minX;
    const glass = new THREE.MeshBasicMaterial({
      color: '#bbcde7', transparent: true, opacity: 0.065, depthWrite: false, side: THREE.DoubleSide,
    });
    // Trace the ceiling lights across the rear glass as the player walks.
    // Project onto the mirrored ceiling so glints stay inside the pane
    // and move independently of the stone and planting behind it.
    glass.onBeforeCompile = shader => {
      shader.vertexShader = 'varying vec3 rearPaneWorld;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n rearPaneWorld = (modelMatrix * vec4(position,1.0)).xyz;');
      shader.fragmentShader = 'varying vec3 rearPaneWorld;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>', `
          vec3 sight = rearPaneWorld-cameraPosition;
          float ceilingHeight = ${LIFTS.ceiling.toFixed(3)} - rearPaneWorld.y;
          vec2 hit = rearPaneWorld.xz + sight.xz * ceilingHeight / max(.001,sight.y);
          hit.y = ${(2*back).toFixed(3)} - hit.y;
          vec2 strip = abs(hit-vec2(${REAR_STRIP.x.toFixed(3)},${REAR_STRIP.z.toFixed(3)})) -
            vec2(${REAR_STRIP.width/2},${REAR_STRIP.length/2});
          float edge = max(strip.x,strip.y);
          vec2 spotDist = vec2(abs(abs(hit.x-${RUNNER.x.toFixed(3)})-.67),
            min(abs(hit.y-(${REAR_SPOTS[0].toFixed(3)})),abs(hit.y-(${REAR_SPOTS[1].toFixed(3)}))));
          edge = min(edge,length(spotDist)-.032);
          float blur = clamp(fwidth(edge),.006,.042);
          float glint = 1.0-smoothstep(-blur,blur,edge);
          glint *= step(.001,sight.y)*step(0.0,ceilingHeight)*step(sight.z,0.0);
          outgoingLight = mix(outgoingLight,vec3(.89,.91,.99),glint);
          diffuseColor.a = mix(diffuseColor.a,.56,glint);
          #include <opaque_fragment>`);
    };
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width, L.h), glass);
    pane.position.set(lm, L.h / 2, back);
    g.add(pane);
    const bronze = new THREE.MeshStandardMaterial({ color: '#534a3e', emissive: '#383434', metalness: 0.5, roughness: 0.34 });
    const gasket = new THREE.MeshBasicMaterial({ color: '#363a41' });
    const head = 2.12;
    // Butt-glazed sidelights and clear transom above the full-width bronze rail.
    this._box(width, 0.18, 0.095, bronze, lm, head, back + 0.015);
    this._box(1.68,.112,.15,bronze,lm,head-.025,back+.04);
    this._box(1.68,.037,.145,this._satin,lm,head-.062,back+.041);
    this._box(.12,.021,.012,gasket,lm,head+.025,back+.122,{cast:false});
    for (const x of [lm - 0.83, lm, lm + 0.83]) {
      this._box(0.013, head, 0.022, gasket, x, 0, back);
    }
    this._box(0.012, L.h - head - 0.18, 0.022, gasket, lm, head + 0.18, back);
    for (const side of [-1, 1]) {
      const x = lm + side * 0.415;
      this._box(0.82, 0.17, 0.045, this._satin, x, 0.012, back + 0.015);
      this._box(.166,.099,.006,gasket,x,1.30,back+.02,{cast:false});
      const pullX = lm + side * .082;
      this._box(.023,head-.29,.029,this._satin,pullX,.17,back+.08);
      for (const y of [.25,head-.20]) this._box(0.023, 0.025, 0.072, this._satin, pullX, y, back + 0.053);
    }
    block(LIFTS.minX - 1, LIFTS.maxX + 1, Z0 - 1, Z0 + 0.05);
    this._rearCourt(lm, back);
    this._entryMat=entryMatMaterial();
    this._boundEntryMat(REAR_RUNNER,this._entryMat,true);
  }

  /** Visible planting and pale cladding beyond the rear glazing, estimated from the lift-hall view. */
  _rearCourt(x, sill) {
    // The sill-to-planter distance is estimated from overlap in IMG_0215:
    // the coping passes behind the upper part of the wreath from the runner.
    const depth = 3.18;
    const wallZ = sill - depth;
    const [paving, sky] = canvas(256);
    const light = sky.createLinearGradient(0,0,0,256);
    light.addColorStop(0,'#858d9f');
    light.addColorStop(.26,'#b7c2d2');
    light.addColorStop(.55,'#cfdced');
    light.addColorStop(.85,'#d6e2f1');
    light.addColorStop(1,'#b7c0d2');
    sky.fillStyle=light;
    sky.fillRect(0,0,256,256);
    // Diffuse daylight and the soft contact shadow at the base of the tree.
    sky.save();
    sky.translate((4.5-.25)*256/9,81);
    sky.scale(1,.72);
    const shade=sky.createRadialGradient(0,0,1,0,0,20);
    shade.addColorStop(0,'rgba(62,74,83,.33)');
    shade.addColorStop(1,'rgba(62,74,83,0)');
    sky.fillStyle=shade;
    sky.fillRect(-20,-20,40,40);
    sky.restore();
    const pavement = new THREE.MeshBasicMaterial({ map: tex(paving) });
    const planter = new THREE.MeshBasicMaterial({ color: '#4b5362' });
    const planterLip = new THREE.MeshBasicMaterial({ color: '#737d88' });
    const recess = new THREE.MeshBasicMaterial({ color: '#323841' });
    const joint = new THREE.MeshBasicMaterial({ color: '#a3adc2' });
    const [stone, brush] = canvas(192);
    const fleck = mulberry(325);
    brush.fillStyle = '#c6ccdc';
    brush.fillRect(0, 0, stone.width, stone.height);
    for (let i = 0; i < 2800; i++) {
      brush.fillStyle = i % 3 ? 'rgba(248,246,238,0.07)' : 'rgba(69,75,94,0.06)';
      brush.fillRect(fleck() * 192, fleck() * 192, 0.6 + fleck() * 3, 0.5 + fleck() * 1.6);
    }
    const panel = new THREE.MeshBasicMaterial({ map: tex(stone) });
    const [cap, grain] = canvas(256);
    grain.fillStyle = '#c1c8da';
    grain.fillRect(0, 0, 256, 256);
    for (let i=0; i<550; i++) {
      grain.fillStyle = i%3 ? 'rgba(91,102,121,.075)' : 'rgba(248,246,236,.19)';
      grain.fillRect(fleck()*256, fleck()*256, 3+fleck()*53, .5+fleck()*1.4);
    }
    const parapet = new THREE.MeshBasicMaterial({ map: tex(cap) });
    const upperWall = new THREE.MeshBasicMaterial({ color: '#353c49' });
    this._flat(9, depth, pavement, x, sill - depth/2);
    this._box(9, 5.8, 0.16, upperWall, x, 0, wallZ - 0.52);
    this._box(9, 3.30, 0.15, joint, x, 0, wallZ);
    for (let col = 0; col < 8; col++) {
      for (const [y, h] of [[0, 1.45], [1.466, 1.24], [2.72, 0.58]]) {
        const capCourse = y === 2.72;
        this._box(1.116, h, capCourse ? .095 : .035, capCourse ? parapet : panel,
          x - 3.9375 + 1.125 * col, y, wallZ + (capCourse ? .10 : .08), { cast: false });
      }
    }
    this._box(9,.018,.08,planterLip,x,2.703,wallZ+.105);
    for (const offset of [-3.36,-1.12,1.12,3.36]) {
      const cx=x+offset;
      this._box(2.236,.415,.68,planter,cx,.012,wallZ+.47);
      this._box(2.236,.018,.67,recess,cx,.413,wallZ+.47);
      this._box(2.236,.017,.025,planterLip,cx,.426,wallZ+.799);
      for (const side of [-1,1]) this._box(.012,.017,.66,planterLip,cx+side*1.112,.426,wallZ+.47);
    }
    for (const offset of [-3.06,-1.45,.72,2.87]) {
      this._box(.016,2.50,.018,recess,x+offset,3.30,wallZ-.43,{cast:false});
    }
    for (const side of [-1, 1]) this._box(0.18, 4.5, depth + .2, panel, x + side * 4.5, 0, sill - depth/2);

    plantLiftCourt(this.group, x, wallZ, mulberry(215));
  }

  /** Two pairs of frameless doors share a fixed mullion under the glazed transom. */
  _entrance() {
    const L = LOBBY, z = FRONT_Z;
    this._glass = new THREE.MeshPhysicalMaterial({ color: '#d6e6ec', roughness: 0.04, transmission: 0.9,
      transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
    const glass = this._entranceGlass = this.reflections.clearGlass('spear', {
      color: '#b79d6c', reflectivity: 0.94, opacity: 0.28, backOpacityScale: .52,
    });
    // Under the canopy the fixed upper glass shows the grille through a faint
    // street reflection in IMG_0208. The swinging leaves reflect much more sky.
    const transomGlass=this._transomGlass=this.reflections.clearGlass('spear',{
      color:'#c6c5b4',reflectivity:.62,opacity:.12,backOpacityScale:.52,
    });
    const sideGlass = this._windowGlass = this.reflections.clearGlass('spear', {
      color: '#d0d6ca', shininess: 96, reflectivity: 0.83, opacity: 0.16, backOpacityScale: .52,
    });
    // Street-facing display bay in IMG_0208. The capture is from this window
    // so the opposite brick frontage and the curbside tree share its sightline.
    const street = new THREE.TextureLoader().load(new URL('./textures/spear-tenant-window-reflection.webp', import.meta.url).href);
    street.colorSpace = THREE.SRGBColorSpace;
    street.mapping = THREE.EquirectangularReflectionMapping;
    street.wrapS=THREE.RepeatWrapping;
    const capture=new THREE.Vector3(12.95,2.12,8.99);
    const displayGlass=opacity=>this.reflections.displayGlass('spear',street,capture,14.1,opacity);
    // The shop bays run beyond the useful range of the entrance tree
    // projection. Use the same street image at infinity on this stretch.
    this._shopGlass = this.reflections.clearGlass('spear', {
      color: '#65717a', opacity: .5, reflectivity: .83,
    });
    this._shopGlass.envMap = street;
    const steel = this._doorSteel = new THREE.MeshPhysicalMaterial({
      color: '#ddcdaa', emissive: '#312b20', metalness: .84, roughness: .105, envMapIntensity: 1.75,
      anisotropy: .34, anisotropyRotation: Math.PI / 2,
      normalMap: rolledSteelNormals(), normalScale: new THREE.Vector2(.12, .05),
      map: this._satin.map, envMap: this.reflections.environment('spear'),
    });
    // From inside, the close wall and ceiling move across the pressed metal
    // when the eye shifts. Outside, the reflected facade is across Spear.
    const doorCapture=new THREE.Vector3(DOOR_MID,1.65,z+.15);
    const doorBounds={min:new THREE.Vector3(L.minX,0,L.minZ),max:new THREE.Vector3(VEST.maxX,L.h,z+22)};
    const lightBands=doorLightBands();
    applyRoomProbe(steel,steel.envMap,doorCapture,doorBounds,lightBands);
    // The broad lower sheets reflect a dark, softly brushed band beneath
    // the bright pull rods in IMG_0212. Reuse the entrance capture on both.
    const kick=this._kickSteel=steel.clone();
    kick.name='Spear satin kick plates';kick.color.set('#b8af99');
    kick.roughness=.32;kick.envMapIntensity=.87;kick.anisotropy=.58;
    kick.normalScale.set(.04,.018);
    applyRoomProbe(kick,steel.envMap,doorCapture,doorBounds);
    // Both sides of the hairline below the closer reflect the same opening.
    // The broader faces show a muted window streak beside the brighter pulls.
    const header=this._headerBronze=steel.clone();
    header.name='Spear bronze door head';header.color.set('#bbaf95');
    header.roughness=.22;header.envMapIntensity=.99;header.normalScale.set(.066,.032);
    applyRoomProbe(header,steel.envMap,doorCapture,doorBounds,lightBands);
    const bronze = new THREE.MeshStandardMaterial({ color: '#302e2b', metalness: 0.36, roughness: 0.43 });
    const left = SPEAR_PIERS[2], right = SPEAR_PIERS[3];
    const portalTop = 4.28;
    const width = DOORS.x1 - DOORS.x0;
    this._merged(() => {
      // Eight dark passages are visible between the metal lands in IMG_0209.
      // The plenum sits above the blade noses so its depth reads at the transom.
      const grilleWidth = VEST.maxX - L.minX - .60, grilleX = (L.minX + VEST.maxX) / 2;
      const middle = FRONT_Z - .70, pitch = .034, total = 8 * pitch;
      const throat = new THREE.MeshStandardMaterial({name:'Spear ceiling grille recess',
        color:'#191a1b',emissive:'#0e1011',roughness:.94});
      const fins = new THREE.MeshStandardMaterial({name:'Spear ceiling grille blades',
        color:'#ada699',emissive:'#716b60',metalness:.54,roughness:.32,
        envMap:this.reflections.environment('spear')});
      this._box(grilleWidth,.006,total,throat,grilleX,L.h-.008,middle,{cast:false});
      for(let i=1;i<8;i++){
        const blade=this._box(grilleWidth,.022,.015,fins,grilleX,L.h-.032,
          middle-total/2+i*pitch,{cast:false});
        blade.rotation.x=-.14;
      }
      for(const side of [-1,1]){
        this._box(grilleWidth,.024,.011,fins,grilleX,L.h-.028,
          middle+side*(total/2+.001),{cast:false});
      }

      const pane = (x0, x1, y0, y1, material = glass) => {
        const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), material);
        mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, z);
        this.group.add(mesh);
      };
      pane(L.minX, left, 0, L.h, sideGlass);
      for(const [lo,hi] of [[left,DOORS.x0],[DOORS.x1,right]]){
        pane(lo,hi,0,DOORS.h);
        pane(lo,hi,DOORS.h,portalTop,transomGlass);
      }
      // IMG_0208: the last lite has a pale backing, with a horizontal
      // joint low down. The two central panes look into the tenant lounge.
      const [,bayEnd,bayMullions]=SPEAR_DISPLAY_BAYS[1];
      const panelStart=bayMullions.at(-1), panelWidth=bayEnd-panelStart;
      pane(right,panelStart,0,2.42,displayGlass(.22));
      pane(right,panelStart,2.42,L.h,displayGlass(.56));
      pane(panelStart,VEST.maxX,0,L.h,sideGlass);
      const liner=new THREE.MeshStandardMaterial({color:'#d7d4c6',emissive:'#645f53',roughness:.87});
      const pierStart=RIGHT_ENTRY[0][0],pierEnd=RIGHT_ENTRY.at(-1)[0];
      const innerPier=spearPierLining(pierEnd-pierStart,L.h,FRONT_Z-ENTRY_PIER_BACK,liner,this._satin);
      innerPier.rotation.y=Math.PI;
      innerPier.position.set((pierStart+pierEnd)/2,0,ENTRY_PIER_BACK+.010);
      this.group.add(innerPier);
      for(const [base,top] of [[.039,.52],[.524,L.h-.09]]){
        this._box(panelWidth,top-base,.018,liner,panelStart+panelWidth/2,base,z-.026,{cast:false});
      }
      pane(DOORS.x0, DOORS.x1, DOORS.h, portalTop,transomGlass);
      for (const x of [L.minX, -3.25, -0.35, 11.6, 14.3, VEST.maxX]) {
        this._box(0.065, L.h, 0.1, bronze, x, 0, z);
      }
      // IMG_0208: both windows are set behind the brick. The narrow dark
      // noses and recessed lights follow the two separate soffits.
      const gasket=new THREE.MeshStandardMaterial({color:'#1d211f',roughness:.88});
      // Light from the sidewalk lifts the pale paint under these two heads.
      // The same mottling softens both the diffuse finish and the bounced light.
      const paint=new THREE.TextureLoader().load(new URL('./textures/spear-window-lining.webp',import.meta.url).href);
      paint.colorSpace=THREE.SRGBColorSpace;paint.anisotropy=8;
      const soffitFace=new THREE.MeshStandardMaterial({color:'#e6e5e1',map:paint,
        emissive:'#aaa9a5',emissiveMap:paint,roughness:.87});
      const baffle=new THREE.LatheGeometry([[.077,.004],[.077,-.002],[.066,-.003],
        [.062,.004],[.049,.017],[.044,.021]].map(([r,y])=>new THREE.Vector2(r,y)),24);
      const well=new THREE.CircleGeometry(.045,24).rotateX(Math.PI/2);
      const reflector=new THREE.MeshStandardMaterial({name:'Spear display lamp recess',color:'#28292a',roughness:.75});
      const revealDepth=DISPLAY_HEAD_DEPTH-DISPLAY_BRICK_RETURN+.01;
      for(const [bayStart,bayEnd,mullions,cans] of SPEAR_DISPLAY_BAYS){
        const bayWidth=bayEnd-bayStart, bayMid=(bayStart+bayEnd)/2;
        this._box(bayWidth,.217,.108,bronze,bayMid,2.32,z+.042);
        this._box(bayWidth,.025,.019,gasket,bayMid,2.299,z+.056);
        this._box(bayWidth,.076,.142,bronze,bayMid,.015,z);
        this._box(bayWidth,.085,.134,bronze,bayMid,L.h-.160,z+.012);
        for(const jamb of [bayStart+.034,bayEnd-.034]){
          this._box(.068,L.h-.153,.137,bronze,jamb,.015,z+.014);
        }
        for(const mullion of mullions){
          for(const side of [-1,1])
            this._box(.011,L.h-.180,.012,gasket,mullion+side*.037,.072,z+.054);
        }
        const lining=new THREE.Shape();
        lining.moveTo(0,0);lining.lineTo(bayWidth,0);lining.lineTo(bayWidth,revealDepth);
        lining.lineTo(0,revealDepth);lining.closePath();
        const underside=L.h-.102;
        for(const u of cans){
          const inset=new THREE.Path();inset.absarc(u*bayWidth,.31,.075,0,2*Math.PI,true);
          lining.holes.push(inset);
          for(const [geometry,material,rise] of [[baffle,gasket,0],[well,reflector,.021]]){
            const part=new THREE.Mesh(geometry,material);
            part.position.set(bayStart+u*bayWidth,underside+rise,z+.30);this.group.add(part);
          }
        }
        const panel=new THREE.ShapeGeometry(lining,18),uv=panel.attributes.uv;
        for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/bayWidth,uv.getY(i)/revealDepth);
        const ceiling=new THREE.Mesh(panel.rotateX(Math.PI/2),soffitFace);
        ceiling.position.set(bayStart,underside,z-.01);this.group.add(ceiling);
        this._box(bayWidth,.009,.006,gasket,bayMid,underside-.0005,z+revealDepth-.010);
      }
      this._box(right - left, L.h - portalTop, 0.68, bronze, DOOR_MID, portalTop, z + 0.24);
      // The pale interior return in IMG_0213 continues from the side pier
      // across the glass head. Its folded bottom leaves a fine dark joint.
      this._box(right-left,L.h-portalTop-.012,.016,liner,
        DOOR_MID,portalTop+.012,z-.109,{cast:false});
      this._box(right-left,.012,.125,kick,DOOR_MID,portalTop,z-.054,{cast:false});
      this._box(right - left, 0.048, 0.105, kick, DOOR_MID, portalTop - 0.05, z);
      for (const x of [LEFT_ENTRY.at(-1)[0] + 0.024, RIGHT_ENTRY[0][0] - 0.024]) {
        this._box(0.048, portalTop, 0.09, steel, x, 0, z + 0.025);
      }
      for (const x of [DOORS.x0, DOORS.x1]) {
        this._box(0.048, portalTop, 0.08, steel, x, 0, z);
      }
      this._box(0.072, DOORS.h, 0.11, steel, DOOR_MID, 0, z);
      this._box(0.014, portalTop - DOORS.h, 0.022, bronze, DOOR_MID, DOORS.h, z);
      // Each double door has its own overhead housing. Leave a narrow shadow
      // joint between the fixed cover and the top rail of each swinging leaf.
      const pairWidth = (width - .072) / 2;
      for (const mid of [DOORS.x0 + pairWidth / 2, DOORS.x1 - pairWidth / 2]) {
        const cover = new THREE.Mesh(new RoundedBoxGeometry(pairWidth,.152,.13,2,.007),header);
        cover.position.set(mid,DOORS.h+.011,z);
        cover.castShadow = cover.receiveShadow = true;
        this.group.add(cover);
        this._box(pairWidth - .012, .012, .095, bronze, mid, DOORS.h - .077, z);
      }
      const closerCover = this._box(.145, .037, .027, steel,
        DOORS.x1 - pairWidth / 2, DOORS.h - .018, z - .077, { cast:false });
      closerCover.rotation.x = -.08;
      // The flush sill has cross joints at the door edges and a folded nose
      // against the dark mat. Profile and joint widths are photo estimates.
      const joint=.0024;
      this._box(width,.003,.18,bronze,DOOR_MID,0,z,{cast:false});
      const sillSection=new THREE.Shape();
      sillSection.moveTo(-.09,.003);sillSection.lineTo(-.09,.006);
      sillSection.lineTo(-.082,.0105);sillSection.lineTo(.077,.0105);
      sillSection.lineTo(.09,.004);sillSection.lineTo(.09,.003);sillSection.closePath();
      const joints=[DOORS.x0,DOORS.x0+pairWidth/2,DOOR_MID-.036,DOOR_MID+.036,
        DOORS.x1-pairWidth/2,DOORS.x1];
      for(let i=1;i<joints.length;i++){
        const slab=new THREE.ExtrudeGeometry(sillSection,{depth:joints[i]-joints[i-1]-joint,bevelEnabled:false});
        slab.rotateY(Math.PI/2);
        const sill=new THREE.Mesh(slab,kick);sill.position.set(joints[i-1]+joint/2,0,z);
        sill.receiveShadow=true;this.group.add(sill);
      }
      const leftJamb=LEFT_ENTRY.at(-1)[0]+.024, rightJamb=RIGHT_ENTRY[0][0]-.024;
      const outerFrame=new THREE.MeshStandardMaterial({name:'Spear exterior glazing channel',
        color:'#898980',metalness:.58,roughness:.44,envMap:steel.envMap});
      // From the street the fixed panes sit in a dark rubber bed above a
      // broad metal shoe. The narrower, warmer lip faces the lobby (IMG_0212).
      for(const [lo,hi] of [[leftJamb,DOORS.x0],[DOORS.x1,rightJamb]]){
        const span=hi-lo,mid=(hi+lo)/2;
        this._box(span,.051,.100,outerFrame,mid,0,z+.006,{cast:false});
        this._box(span,.011,.036,gasket,mid,.051,z+.006,{cast:false});
        this._box(span,.046,.014,kick,mid,.003,z-.049,{cast:false});
      }
      for(const x of [leftJamb,DOORS.x0,DOORS.x1,rightJamb]){
        const outer=x===leftJamb || x===rightJamb;
        this._box(.044,portalTop-.055,.009,outerFrame,x,.055,z+(outer ? .072 : .042),{cast:false});
      }
      for(const [lo,hi] of [[L.minX,leftJamb],[rightJamb,VEST.maxX]]){
        this._box(hi-lo,.055,.095,steel,(lo+hi)/2,0,z);
      }
    });
    const wreath=entranceWreath(steel.envMap);
    wreath.position.set(DOOR_MID,DOORS.h+.59,z-.28);
    this.group.add(wreath);
    // IMG_0215 shows the matching wreath above the two rear leaves. Its
    // diameter is estimated against their combined width.
    const rearWreath=liftHallWreath(wreath);
    rearWreath.scale.set(.68,.64,.68);
    rearWreath.rotation.y=Math.PI;
    rearWreath.position.set(REAR_RUNNER.x,2.78,LIFTS.minZ+.19);
    this.group.add(rearWreath);
    this._leaves = [];
    const leafWidth = (width - 0.072) / 4;
    const template = this._entranceLeaf(leafWidth, DOORS.h - 0.08, glass, steel, kick, header);
    const pushLabel = new THREE.MeshBasicMaterial({
      map: textTexture('PUSH', '#191811', '#d9d2b6', 256, 88, 68),
    });
    const labelGeometry = new THREE.PlaneGeometry(.094, .032);
    for (const [hingeX, direction] of [[DOORS.x0, 1], [DOOR_MID - 0.036, -1],
      [DOOR_MID + 0.036, 1], [DOORS.x1, -1]]) {
      const hinge = template.clone();
      hinge.scale.x = direction;
      const label = new THREE.Mesh(labelGeometry, pushLabel);
      label.name = 'Lobby-side PUSH label';
      label.rotation.y = Math.PI;
      label.scale.x = direction; // Keep the print legible on mirrored leaves.
      label.position.set(leafWidth - .064, 1.13, -.009);
      hinge.add(label);
      hinge.position.set(hingeX, 0, z);
      this.group.add(hinge);
      const blocks = Array.from({ length: 4 }, () => ({ name: 'door' }));
      this.colliders.push(...blocks);
      this._leaves.push({ hinge, direction, width: leafWidth, blocks });
    }
    this._poseEntrance(0);
    const mullion = { minX: DOOR_MID - 0.036, maxX: DOOR_MID + 0.036,
      minZ: z - 0.055, maxZ: z + 0.055, name: 'mullion' };
    this.colliders.push(mullion);
    this.camBlocks.push(mullion);
    // The glass wall blocks walking (except the doorway).
    this.colliders.push({ minX: L.minX, maxX: DOORS.x0, minZ: z - 0.08, maxZ: z + 0.08, name: 'wall' });
    this.colliders.push({ minX: DOORS.x1, maxX: VEST.maxX, minZ: z - 0.08, maxZ: z + 0.08, name: 'wall' });
    // The entrance mat inside the doors, with the building's 201 SPEAR mark woven in.
    this._boundEntryMat(ENTRY_MAT,this._entryMat);
    // In IMG_0213 the foot sits just inside the reception-side binding.
    const standX=DOOR_MID-.08, standZ=ENTRY_MAT.z-ENTRY_MAT.d/2+.16;
    this._sanitizerStand(standX,standZ);
    this.colliders.push({minX:standX-.22,maxX:standX+.22,minZ:standZ-.14,maxZ:standZ+.14,name:'stand'});
  }

  // IMG_0213 shows the rear of the dispenser from reception. Dimensions
  // are estimated against the glazed door leaves and the width of its foot.
  _sanitizerStand(x,z) {
    const metal = this._standSteel = this._satin.clone();
    metal.color.set('#d4d2cb');
    metal.roughness = .38;
    const trim=new THREE.MeshStandardMaterial({color:'#686a67',metalness:.5,roughness:.38});
    const baseHeight=.019, height=1.36, width=.181;
    // The foot has rounded plan corners even though its edge is very thin.
    const outline=new THREE.Shape();
    outline.moveTo(-.165,-.136);outline.lineTo(.165,-.136);
    outline.quadraticCurveTo(.216,-.136,.216,-.085);outline.lineTo(.216,.085);
    outline.quadraticCurveTo(.216,.136,.165,.136);outline.lineTo(-.165,.136);
    outline.quadraticCurveTo(-.216,.136,-.216,.085);outline.lineTo(-.216,-.085);
    outline.quadraticCurveTo(-.216,-.136,-.165,-.136);
    const baseGeometry=new THREE.ExtrudeGeometry(outline,{depth:.011,bevelEnabled:true,
      bevelSize:.004,bevelThickness:.004,bevelSegments:2,curveSegments:6});
    baseGeometry.rotateX(-Math.PI/2);
    const base=new THREE.Mesh(baseGeometry,metal);base.receiveShadow=true;
    base.position.set(x,.011,z);
    const column=new THREE.Mesh(new RoundedBoxGeometry(width,height,.093,2,.012),metal);
    column.position.set(x,height/2+baseHeight,z);
    column.name='Spear entrance sanitizer stand';
    column.castShadow=column.receiveShadow=true;
    this.group.add(base,column);
    // The warm brushed inset stops inside the narrow folded-metal rim. Only
    // a fine top joint breaks the perimeter in the reception-side photograph.
    const brushed = metal.map.clone();
    brushed.rotation = Math.PI/2;
    brushed.center.set(.5,.5);
    brushed.repeat.set(1,3);
    const face = new THREE.MeshStandardMaterial({map:brushed,color:'#b6b4ac',
      emissive:'#3d3a35',roughness:.58,metalness:.26});
    const insetHeight = height-.014;
    this._box(width-.015,insetHeight,.002,face,x,baseHeight+.005,z-.0468,{cast:false});
    const [c,ctx]=canvas(256,88);
    ctx.fillStyle='#191b32';
    ctx.beginPath();
    ctx.moveTo(3,84);
    ctx.bezierCurveTo(12,65,13,20,37,16);
    ctx.bezierCurveTo(108,4,177,26,252,3);
    ctx.bezierCurveTo(240,32,247,68,222,73);
    ctx.bezierCurveTo(154,83,64,64,3,84);
    ctx.fill();
    ctx.fillStyle='#963d53';
    ctx.beginPath();
    ctx.moveTo(93,14); ctx.quadraticCurveTo(158,25,206,12);
    ctx.quadraticCurveTo(170,34,93,14); ctx.fill();
    ctx.fillStyle='#faf7ef';
    ctx.font='italic bold 65px Georgia,serif';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillText('Purell',130,48,204);
    const label=new THREE.Mesh(new THREE.PlaneGeometry(.132,.047),
      new THREE.MeshBasicMaterial({map:tex(c,false),transparent:true,alphaTest:.24}));
    label.rotation.y=Math.PI;
    label.position.set(x,height-.101,z-.0485);
    this.group.add(label);

    // IMG_0208 shows the opposite face through the entrance. The ivory
    // dispenser and separate shallow drip dish sit within the base footprint.
    this._merged(()=>{
      const shell=new THREE.MeshStandardMaterial({name:'Entrance dispenser enamel',
        color:'#e4e2d6',roughness:.39});
      const inset=new THREE.MeshStandardMaterial({color:'#b9b9ae',roughness:.48});
      const nozzle=new THREE.MeshStandardMaterial({color:'#333737',roughness:.47});
      const part=(w,h,d,r,material,cy,cz)=>{
        const m=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,3,r),material);
        m.position.set(x,cy,z+cz);m.castShadow=m.receiveShadow=true;this.group.add(m);
        return m;
      };
      part(.136,.239,.025,.009,trim,1.227,.054);
      part(.154,.244,.081,.020,shell,1.232,.084);
      part(.128,.105,.026,.011,shell,1.192,.118);
      part(.043,.010,.012,.004,nozzle,1.113,.103);
      part(.068,.019,.005,.002,inset,1.269,.126);
      this._box(.043,.004,.002,nozzle,x,1.268,z+.129,{cast:false});
      part(.065,.024,.005,.002,inset,1.312,.126);
      const badge=label.clone();
      badge.rotation.set(0,0,0);badge.scale.setScalar(.51);
      badge.position.set(x,1.312,z+.131);this.group.add(badge);
      part(.049,.022,.053,.006,inset,.968,.065);
      const dish=new THREE.Mesh(new THREE.LatheGeometry([
        [.002,0],[.064,.003],[.074,.011],[.076,.022],[.072,.026],[.065,.014],[.002,.008],
      ].map(([r,y])=>new THREE.Vector2(r,y)),24),shell);
      dish.scale.z=.72;dish.position.set(x,.974,z+.084);this.group.add(dish);
    });
  }

  _entranceLeaf(width, height, glass, steel, kick, header) {
    const leaf = new THREE.Group();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.012, height - 0.02), glass);
    sheet.position.set(width / 2, height / 2, 0);
    leaf.add(sheet);
    // Batch each moving leaf's solid fittings together. The four leaves
    // share this geometry and can still pivot independently.
    const fittings = [];
    function part(geometry, x, y, z) {
      geometry.translate(x, y, z);
      fittings.push(geometry);
    }
    const kickTop = .232, railBottom = height - .098;
    const lower=new RoundedBoxGeometry(width-.008,kickTop-.019,.043,2,.003);
    const shoe=new THREE.Mesh(lower,kick);
    shoe.position.set(width/2,(kickTop+.019)/2,0);
    shoe.name='Spear door kick plate';shoe.castShadow=shoe.receiveShadow=true;leaf.add(shoe);
    const upper=new THREE.Mesh(new RoundedBoxGeometry(width-.008,height-railBottom,.051,1,.003),header);
    upper.position.set(width/2,(railBottom+height)/2,0);
    upper.castShadow=upper.receiveShadow=true;
    leaf.add(upper);
    const x = width - .078, low = kickTop - .012, high = railBottom + .009;
    for (const side of [-1, 1]) {
      const offset = side * .067;
      part(new THREE.CylinderGeometry(.014,.014,high - low,16), x, (high + low) / 2, offset);
      for (const y of [low + .12, high - .12]) {
        // Cylindrical standoffs and small washers against the glass.
        for (const [radius, length, distance] of [[.010,.060,.035],[.018,.006,.008]]) {
          const mount = new THREE.CylinderGeometry(radius,radius,length,12);
          mount.rotateX(Math.PI / 2);
          part(mount, x, y, side * distance);
        }
      }
    }
    const triangles = fittings.map(g => g.index ? g.toNonIndexed() : g);
    const hardware = new THREE.Mesh(mergeGeometries(triangles),steel);
    hardware.name = 'Swing door rails and pulls';
    hardware.castShadow = hardware.receiveShadow = true;
    leaf.add(hardware);
    for (const g of new Set([...fittings,...triangles])) g.dispose();
    return leaf;
  }

  /** Keep the walking colliders aligned with each swinging leaf. */
  _poseEntrance(open) {
    const angle = open * Math.PI * 0.48;
    for (const { hinge, direction, width, blocks } of this._leaves) {
      hinge.rotation.y = -direction * angle;
      const dx = direction * Math.cos(angle) * width / blocks.length;
      const dz = Math.sin(angle) * width / blocks.length;
      blocks.forEach((block, i) => {
        const x = hinge.position.x + i * dx, z = hinge.position.z + i * dz;
        Object.assign(block, { minX: Math.min(x, x + dx) - 0.018, maxX: Math.max(x, x + dx) + 0.018,
          minZ: z - 0.022, maxZ: z + dz + 0.022 });
      });
    }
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
    // Warm indirect light on the vertical ivory fascia below the brighter top.
    const white = this._deskIvory = new THREE.MeshPhysicalMaterial({ color:'#e0dacf', emissive:'#f4dfb8',
      emissiveIntensity:.29, roughness:.41, clearcoat:.24, clearcoatRoughness:.29 });
    const top = new THREE.MeshStandardMaterial({ color:'#e3dfd1', roughness:.29 });
    // A continuous plinth carries a white transaction counter and a lower
    // graphite display shelf at its street end (IMG_0209 and IMG_0213).
    const shelfWidth = .78, counterLength = len - shelfWidth;
    const counterX = -shelfWidth / 2, shelfX = counterLength / 2;
    const inset = new THREE.MeshStandardMaterial({ color: '#64615b', roughness: .47, metalness: .23 });
    const shadow = new THREE.MeshStandardMaterial({ color:'#373532', roughness:.78 });
    const foot = this._deskFoot = new THREE.MeshStandardMaterial({ color:'#aea89a', metalness:.53, roughness:.37 });
    this._box(len-.10,.014,1.12,shadow,x,0,z-.095);
    this._box(len-.07,.042,1.15,foot,x,.014,z-.095);

    // The graphite panel stops short of the solid ivory return at the lift
    // end. The narrow slot above it and the plinth setback are photo estimates.
    const left=-len/2, right=counterX+counterLength/2;
    const panelWidth=len*.46, panelStart=right-panelWidth;
    const face=new THREE.Shape();
    face.moveTo(left,.059);
    face.lineTo(panelStart,.059);
    face.lineTo(panelStart,.562);
    face.lineTo(right,.562);
    face.lineTo(right,1.117);
    face.lineTo(left,1.117);
    face.closePath();
    const raised=new THREE.Mesh(new THREE.ExtrudeGeometry(face,{
      depth:.534,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:.003,bevelThickness:.003,
    }),white);
    raised.position.z=z-.017;
    raised.castShadow=raised.receiveShadow=true;
    g.add(raised);
    const panelX=right-panelWidth/2;
    this._box(panelWidth,.506,.507,shadow,panelX,.056,z+.234);
    const graphite=this._deskGraphite=new THREE.MeshStandardMaterial({color:'#716e66',roughness:.55,
      metalness:.16,emissive:'#58544e',emissiveIntensity:.65});
    this._box(panelWidth-.005,.489,.023,graphite,panelX,.056,z+.4965);
    // From the lift corridor (IMG_0213) the near end is a full-height
    // ivory return. The lower staff work surface butts into its inner face.
    const endThickness=.034, backEdge=-.745, frontJoin=-.020;
    this._box(endThickness,1.061,frontJoin-backEdge,white,left+endThickness/2,
      .056,(frontJoin+backEdge)/2);
    const staffLength=counterLength-endThickness;
    this._box(staffLength,.704,.75,white,counterX+endThickness/2,.056,z-.35);
    this._box(staffLength,.03,.79,top,counterX+endThickness/2,.76,z-.35);
    this._box(shelfWidth, .695, 1.23, inset, shelfX, .056, z - .105);
    this._box(shelfWidth, .025, 1.24, inset, shelfX, .751, z - .105);
    this._orchidOrnaments = new THREE.MeshStandardMaterial({
      vertexColors:true, metalness:.79, roughness:.21, envMapIntensity:1.04,
    });
    const orchid = receptionOrchid(this._orchidOrnaments);
    orchid.position.set(shelfX, .776, z + .17);
    g.add(orchid);
    const accessories=receptionCounterAccessories();
    this._amberGlass=accessories.getObjectByName('Amber dish').material;
    accessories.position.y=1.120;
    g.add(accessories);
    // Staff monitors sit on the lower worktop behind the raised ledge.
    const black = new THREE.MeshStandardMaterial({ color: '#1b1c1e', roughness: 0.4 });
    for (const dx of [-0.9, 0.48]) {
      this._box(0.42, 0.23, 0.03, black, x + dx, 0.855, z - 0.25);
      this._box(0.06, 0.08, 0.06, black, x + dx, 0.79, z - 0.27);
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
    this._merged(()=>{
      const {cart,foil}=receptionCart();
      this._receptionFoil=foil;
      cart.position.set(DESK.x-1.03,0,DESK.z+.36);
      this.group.add(cart);
    });
    this.colliders.push({name:'reception handcart',minX:DESK.x-1.27,maxX:DESK.x-.79,
      minZ:DESK.z+.13,maxZ:DESK.z+.61,top:1.14});
    this._merged(() => {
      this._staffChairSteel = this._satin.clone();
      this._staffChairSteel.color.set('#c5c7c8');
      this._staffChairSteel.map=null;
      this._staffChairSteel.emissive.set('#222421');
      this._staffChairSteel.metalness=.9;this._staffChairSteel.roughness=.19;
      const {chair,shade:chairShade,hide} = receptionChair(this._staffChairSteel);
      this._staffChairHide=hide;
      chair.position.set(DESK.x + .56,0,DESK.z - len / 2 - .30);
      // Seen from the lift, the front seam falls between the two shoulders.
      chair.rotation.y = -1.54;
      this.group.add(chair);
      chairShade.position.add(chair.position);chairShade.rotation.copy(chair.rotation);
      real.add(chairShade);
      chair.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(chair,true);
      this.colliders.push({name:'office_chair_mesh',minX:b.min.x,maxX:b.max.x,
        minZ:b.min.z,maxZ:b.max.z,top:b.max.y});
      const {parcels,shade:parcelShade} = receptionParcels();
      parcels.position.set(9.37,0,3.60);
      parcels.rotation.y=-.84;
      this.group.add(parcels);
      parcelShade.position.copy(parcels.position);parcelShade.rotation.copy(parcels.rotation);
      real.add(parcelShade);
      parcels.updateMatrixWorld(true);
      const stack = new THREE.Box3().setFromObject(parcels,true);
      this.colliders.push({name:'reception parcels',minX:stack.min.x,maxX:stack.max.x,
        minZ:stack.min.z,maxZ:stack.max.z,top:stack.max.y});
      const mat=staffChairMat(.95,1.26);
      mat.position.set(8.75,.002,3.89);this.group.add(mat);
    });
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
    const { color, relief } = receptionRugTextures();
    for (const map of [color, relief]) {
      map.rotation=Math.PI/2;
      map.repeat.set(RUG.d/.46,RUG.w/.41);
    }
    const pile = new THREE.MeshStandardMaterial({ map: color, bumpMap: relief,
      bumpScale: .0028, roughness: .98 });
    // A separate UV set keeps contact under the fixed chairs and pedestal
    // while the cut-pile swatch repeats at its measured scale.
    pile.aoMap=new THREE.TextureLoader().load(new URL('./textures/reception-rug-contact.webp',import.meta.url).href);
    pile.aoMap.channel=1;
    // The edge in IMG_0209 has a thin dark backing and rounded cut yarn.
    // Estimate its total height at 5 mm. The pile rows run across each motif.
    pile.vertexColors=true;
    const hw=RUG.w/2-.002,hd=RUG.d/2-.002;
    const outline=new THREE.Shape();
    outline.moveTo(-hw,-hd);outline.lineTo(hw,-hd);outline.lineTo(hw,hd);
    outline.lineTo(-hw,hd);outline.closePath();
    const rugGeo=new THREE.ExtrudeGeometry(outline,{depth:.0019,bevelThickness:.0015,
      bevelSize:.002,bevelSegments:2,steps:1});
    const pos=rugGeo.attributes.position,uv=rugGeo.attributes.uv;
    const yarn=new Float32Array(pos.count*3);
    for(let i=0;i<pos.count;i++){
      uv.setXY(i,.5+pos.getX(i)/RUG.w,.5+pos.getY(i)/RUG.d);
      const shade=.32+.68*THREE.MathUtils.smoothstep(pos.getZ(i),0,.0034);
      yarn.fill(shade,3*i,3*i+3);
    }
    rugGeo.setAttribute('color',new THREE.BufferAttribute(yarn,3));
    rugGeo.setAttribute('uv1',uv.clone());
    const rug=new THREE.Mesh(rugGeo,pile);rug.name='Reception cut-pile rug';
    rug.rotation.x=-Math.PI/2;rug.position.set(RUG.x,.0016,RUG.z);
    rug.receiveShadow=true;g.add(rug);
    const { x, z } = RUG;
    // The chair feet reflect the rug at a low angle; these sleeves are
    // darker than the brushed metal on the elevator across the room.
    this._chairSteel=this._satin.clone();
    this._chairSteel.color.set('#807b75');
    this._chairSteel.emissive.set('#171715');
    this._chairSteel.metalness=.73;this._chairSteel.roughness=.30;
    const chair = makeReceptionChair(mulberry(209),this._chairSteel);
    this._loungeChair(x - 1.15, z - 0.45, Math.PI / 2, chair);
    this._loungeChair(x - 1.15, z + 0.75, Math.PI / 2, chair);
    this._loungeChair(x + 1.15, z - 0.45, -Math.PI / 2, chair);
    this._loungeChair(x + 1.15, z + 0.75, -Math.PI / 2, chair);
    // IMG_0209 shows a thin satin top over a dark, nearly cylindrical foot.
    // The seat cushion gives a scale for the thickness and pedestal taper.
    const dark=new THREE.MeshStandardMaterial({color:'#282723',metalness:.28,roughness:.53});
    this._loungeTableTop=new THREE.MeshStandardMaterial({color:'#373632',metalness:.43,
      roughness:.30,envMapIntensity:.84});
    const edge=[[0,-.012],[.480,-.012],[.497,-.007],[.501,-.002],[.501,.004],[.498,.008],[0,.008]];
    const t=new THREE.Mesh(new THREE.LatheGeometry(edge.map(([r,y])=>new THREE.Vector2(r,y)),64),this._loungeTableTop);
    t.position.set(x,.401,z+.15);
    const base=[[0,.006],[.228,.006],[.234,.011],[.235,.022],[.213,.357],[.219,.376],[.254,.383],[.254,.390],[0,.390]];
    const leg=new THREE.Mesh(new THREE.LatheGeometry(base.map(([r,y])=>new THREE.Vector2(r,y)),48),dark);
    leg.position.set(x,0,z+.15);
    t.castShadow=t.receiveShadow=leg.castShadow=leg.receiveShadow=true;
    g.add(t,leg);
    this.colliders.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.35, maxZ: z + 0.65, top: 0.45, name: 'table' });
    // IMG_0208 shows the warm openwork panel through the left display bay.
    // It occupies the window end of the wall, beyond the playable directory.
    const artwork=spearWindowRelief();
    artwork.position.set(LOBBY.minX+.051,1.93,7.57);
    artwork.rotation.y=Math.PI/2;
    g.add(artwork);
    // A building directory on the west wall.
    const dir = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), new THREE.MeshBasicMaterial({ map: directoryTexture() }));
    dir.position.set(LOBBY.minX + 0.03, 1.55, 6.0);
    dir.rotation.y = Math.PI / 2;
    g.add(dir);
    this.spots.push({ id: 'directory', label: 'Read the directory', x: LOBBY.minX + 0.9, z: 6.0, r: 0.8, act: () => this.game.hud.message('Directory', 'Comfy Org — 17th floor. The roof is “staff only”, which nobody has ever enforced.', 2.8) });
  }

  /** A freestanding screen of walnut fins from a0 to a1, along x at z = at (or along z at x = at). */
  _finWall(a0, a1, at, alongZ) {
    const g = this.group;
    const len = a1 - a0;
    const h = LOBBY.h - 0.1;
    const mid = (a0 + a1) / 2;
    const count = Math.max(2, Math.round(len / 0.35));
    const pitch = len / count;
    // IMG_0211 shows the pale corridor wall reflected in the satin varnish at grazing angles.
    const veneer = this._walnut ??= walnutTexture();
    const wood = this._finWood ??= new THREE.MeshStandardMaterial({
      map: veneer, bumpMap: veneer, bumpScale: .00036, vertexColors: true, roughness: .33, envMapIntensity: .82,
    });
    const blade = new RoundedBoxGeometry(.22, h, .43, 1, .004);
    const normal = blade.getAttribute('normal');
    const shade = [];
    for(let i=0;i<normal.count;i++){
      // The deep cheeks receive less bounce than the narrow exposed noses.
      const value = 1 - .43 * Math.abs(normal.getX(i));
      shade.push(value,value,value);
    }
    blade.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
    blade.scale(1 / .22, 1, 1 / .43);
    const toe = this._finToe ??= new THREE.MeshStandardMaterial({ color: '#282626', roughness: 0.62 });
    const fins = new THREE.InstancedMesh(blade, wood, count);
    const kick = new RoundedBoxGeometry(.22,.10,.43,1,.0025);
    kick.scale(1/.22,1,1/.43);
    const kicks = new THREE.InstancedMesh(kick, toe, count);
    const transform = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const centre = a0 + (i + 0.5) * pitch;
      const width = pitch * [0.63, 0.49, 0.72, 0.53, 0.67][i % 5];
      const depth = DIVIDER.d + [0.05, 0.18, 0, 0.11][i % 4];
      transform.position.set(alongZ ? at : centre, 0.1 + h / 2, alongZ ? centre : at);
      transform.rotation.y = alongZ ? Math.PI / 2 : 0;
      transform.scale.set(width, 1, depth);
      transform.updateMatrix(); fins.setMatrixAt(i, transform.matrix);
      transform.position.y = 0.05; transform.scale.z -= 0.016; transform.scale.x -= .008;
      transform.updateMatrix(); kicks.setMatrixAt(i, transform.matrix);
      fins.setColorAt(i, new THREE.Color().setScalar([0.92, 1.00, 0.76, 0.88, 0.97][i % 5]));
    }
    fins.castShadow = fins.receiveShadow = true;
    g.add(fins, kicks);
    const finLight = this._finLight ??= new THREE.MeshBasicMaterial({ color: '#e7dfca' });
    for (const s of [-1, 1]) {
      const [w, d] = alongZ ? [0.038, len] : [len, 0.038];
      this._box(w, 0.01, d, finLight, alongZ ? at + s * 0.38 : mid,
        LOBBY.h - 0.012, alongZ ? mid : at + s * 0.38, { cast: false });
    }
    const r = 0.27;
    this.colliders.push(alongZ ? { minX: at - r, maxX: at + r, minZ: a0, maxZ: a1, name: 'wall' } : { minX: a0, maxX: a1, minZ: at - r, maxZ: at + r, name: 'wall' });
  }

  /**
   * The long walnut divider between the sitting area and the corridor to the café: tall fins of
   * varying widths and depths, black kicks, a light slot washing down them; at its west end a
   * walnut ledge with two white stools.
   */
  _divider() {
    const { x0, x1, z } = DIVIDER;
    this._finWall(x0, x1, z, false);
    // Another behind the reception desk, between it and the tenant lounge's glass.
    this._finWall(DESK.z - DESK.len / 2 + 0.3, DESK.z + DESK.len / 2 + 0.68, DESK.x + 1.15, true);
    this.group.add(receptionLightStrands(DESK.x+.84,DESK.z-DESK.len/2+.86,DESK.z+DESK.len/2+.54,LOBBY.h-.045));
    const g = this.group;
    // The ledge: a walnut block with a white top, and two white stools on the sitting-area side.
    const lx = LOBBY.minX + 1.05;
    const wal = new THREE.MeshStandardMaterial({ map: this._walnut, roughness: 0.48 });
    // A diagonal shadow from the fins crosses the long face of the counter.
    wal.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 ledgePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',
        '#include <project_vertex>\nledgePoint=(modelMatrix*vec4(transformed,1.)).xyz;');
      shader.fragmentShader='varying vec3 ledgePoint;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',
        `#include <lights_fragment_end>
         float edge=.79-.48*(ledgePoint.z-${DIVIDER.z.toFixed(3)});
         float sun=(1.-smoothstep(edge-.055,edge+.055,ledgePoint.y))
                  *smoothstep(${(lx+.265).toFixed(3)},${(lx+.275).toFixed(3)},ledgePoint.x);
         reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.93,.76,.59)*sun;`);
    };
    const white = new THREE.MeshStandardMaterial({ color: '#f3f2ee', roughness: 0.3 });
    this._box(.55,1.028,1.1,wal,lx,0,z);
    const ledgeTop=this._corridorProbe.apply(new THREE.MeshStandardMaterial({
      color:'#d7d5cd',roughness:.27,metalness:.12,
    }),{strength:.55,blur:1.8,normalWeight:.16});
    const cap=new THREE.Mesh(new RoundedBoxGeometry(.59,.012,1.13,2,.004),ledgeTop);
    cap.position.set(lx,1.034,z);g.add(cap);
    const bag=cafeLedgeBag();
    bag.position.set(lx-.045,1.04,z+.23);bag.rotation.y=.14;g.add(bag);
    // IMG_0211 shows a white saddle on a bent wire sled beside the end
    // of the ledge. Estimate its height from the metre-high counter.
    const stool = cafeLedgeStool(white,this._satin);
    const places = [[lx+.02,z-.74,0],[lx+.60,z+.30,-Math.PI/2]];
    for(const [sx,sz,yaw] of places){
      const seat=stool.clone();
      seat.position.set(sx,0,sz);seat.rotation.y=yaw;
      g.add(seat);
      this.colliders.push({minX:sx-.205,maxX:sx+.205,minZ:sz-.213,maxZ:sz+.213,top:.83,name:'ledge stool'});
    }
    this.colliders.push({minX:lx-.31,maxX:lx+.31,minZ:z-.58,maxZ:z+.58,top:1.04,name:'ledge'});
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
    const trough = new THREE.MeshStandardMaterial({ color: '#484a49', roughness: 0.37, metalness: 0.32 });
    const stoneBed=new THREE.TextureLoader().load(new URL('./textures/lobby-pebble-bed.webp',import.meta.url).href);
    stoneBed.colorSpace=THREE.SRGBColorSpace;
    stoneBed.wrapS=stoneBed.wrapT=THREE.RepeatWrapping;
    stoneBed.anisotropy=4;
    const gravel = new THREE.MeshStandardMaterial({ map:stoneBed,color:'#dfded7',roughness:.81 });
    // Smaller stones show through gaps in the upper layer at the same scale in every trough.
    gravel.onBeforeCompile=shader=>{
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',
        '#include <uv_vertex>\n vMapUv=(modelMatrix*vec4(position,1.0)).xz*2.65;');
    };
    const beds = [];
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const corridorSteel=this._corridorProbe.apply(trough.clone(),{strength:.55,blur:2.5,normalWeight:.29});
    // The long wall of each bed is brushed graphite steel in IMG_0210.
    corridorSteel.color.set('#505357');
    corridorSteel.map=brushedTexture();
    corridorSteel.metalness=.55;
    corridorSteel.roughness=.37;
    const foldedSteel=new THREE.MeshStandardMaterial({name:'Folded trough rim',color:'#45464a',
      roughness:.33,metalness:.53,envMap:this.reflections.environment('spear')});
    const snakeTrough = (x, z, len, alongX = true, finish=trough) => {
      const [w, d] = alongX ? [len, 0.50] : [0.50, len];
      this._box(w, 0.57, d, finish, x, 0, z);
      const rim = 0.018;
      for (const side of [-1, 1]) {
        this._box(w, 0.055, rim, finish, x, 0.57, z + side * (d - rim) / 2);
        this._box(rim, 0.055, d - 2 * rim, finish, x + side * (w - rim) / 2, 0.57, z);
      }
      // IMG_0209/0210: a narrow, dark folded return separates the white
      // river stones from the reflecting steel. Estimate its hem at 4 mm.
      if(alongX){
        for(const side of [-1,1]){
          this._box(w,.004,rim+.003,foldedSteel,x,.625,z+side*(d-rim)/2,{cast:false});
          this._box(rim+.003,.004,d-2*rim-.003,foldedSteel,x+side*(w-rim)/2,.625,z,{cast:false});
        }
      }
      this._box(w - 2 * rim, 0.01, d - 2 * rim, gravel, x, 0.57, z, { cast: false });
      const bed={x,z,length:len,alongX};
      beds.push(bed);
      this.colliders.push({ minX: x - w / 2 - 0.02, maxX: x + w / 2 + 0.02, minZ: z - d / 2 - 0.02, maxZ: z + d / 2 + 0.02, name: 'planter' });
      return bed;
    };
    // IMG_0209 puts the end of the planting just in front of the bin.
    // Estimated from the chair and window bays: two 2.5 m troughs, 20 cm apart.
    const windowBeds=[-4.25,-1.55].map(x=>snakeTrough(x,FRONT_Z-.42,2.50));
    // In IMG_0209 the strand wraps the room side of each trough by the chairs.
    for(const bed of windowBeds)bed.garlandSide=-1;
    // Seen from the chairs in IMG_0209: the bin stands just past the troughs,
    // beside the painted inside return. Dimensions are estimated from the rim.
    const bin = windowLitterBin(this._satin,trough);
    bin.position.set(LEFT_ENTRY[0][0]-.30,0,FRONT_Z-.48);
    g.add(bin);
    const bx=bin.position.x,bz=bin.position.z;
    this.colliders.push({name:'window litter bin',minX:bx-.19,maxX:bx+.19,
      minZ:bz-.19,maxZ:bz+.19,top:.62});
    const pierStart=LEFT_ENTRY[0][0],pierEnd=LEFT_ENTRY.at(-1)[0];
    const lining=new THREE.MeshStandardMaterial({color:'#e8e4d6',emissive:'#79766b',roughness:.78});
    this._box(pierEnd-pierStart,L.h,.02,lining,(pierStart+pierEnd)/2,0,FRONT_Z-.247);
    this._box(.018,L.h,.255,lining,pierStart-.005,0,FRONT_Z-.122);
    const red=new THREE.MeshStandardMaterial({color:'#963c32',emissive:'#461a14',roughness:.46});
    const fittingX=pierStart+.20, fittingZ=FRONT_Z-.278;
    this._box(.10,.135,.037,red,fittingX,1.24,fittingZ);
    this._box(.066,.032,.012,red,fittingX,1.278,fittingZ-.023);
    this._box(.053,.006,.002,this._satin,fittingX,1.326,fittingZ-.0195,{cast:false});

    // The right window has a pair of end-to-end troughs behind the sidewalk fern.
    for (const x of [11.25, 13.36]) snakeTrough(x, FRONT_Z - 0.39, 2.05);
    const corridorBeds=[-2.4,.4,2.9].map(x=>snakeTrough(x,L.minZ+.27,1.8,true,corridorSteel));
    const decoratedBeds=[...corridorBeds,...windowBeds];
    const planterSteel=new THREE.MeshStandardMaterial({color:'#93928a',map:brushedTexture(),metalness:.73,roughness:.33});
    const garlands=planterGarlands(g,decoratedBeds,this.reflections.environment('spear'),mulberry(210),planterSteel);
    this._garlandMaterials=garlands.ornamentMaterials;
    this._windowPlanterFaces=garlands.faces;this._corridorLamps=garlands.corridorLamps;
    for(const bed of decoratedBeds){
      const garlandZ=bed.z+(bed.garlandSide ?? 1)*.30;
      this.colliders.push({minX:bed.x-bed.length/2-.10,maxX:bed.x+bed.length/2+.10,
        minZ:garlandZ-.11,maxZ:garlandZ+.11,name:bed.garlandSide===-1?'window garland':'corridor garland'});
    }
    // Two metal pots in profile in IMG_0215. Estimated 5 cm gap between
    // their rims, inside the footprint of the original hall-end trough.
    const hallPlanter=corridorSteel.clone();
    hallPlanter.color.set('#616164');
    for (const offset of [.62,1.22]) {
      snakeTrough(LIFTS.maxX-.30,LIFTS.minZ+offset,.55,false,hallPlanter);
    }
    this._snakePlanting=addSnakePlanting(g,beds,rnd);
    // Spiral topiaries in tall tapered black planters either side of the way into the lifts.
    const potMat = new THREE.MeshStandardMaterial({ color:'#413b37',roughness:.54,metalness:.16,emissive:'#27231f',emissiveIntensity:.32 });
    const {geometry:foliage,material:green}=topiarySprig();
    const twigs = new THREE.MeshStandardMaterial({color: '#504736', roughness: 0.92});
    const liftPlanters=[[4.24,L.minZ+.3],[9.38,VEST.minZ+.15]];
    // Folded, nearly square sides and a narrow lip catch the light around the batting.
    const potRings=[[.152,.012],[.156,.018],[.182,.925],[.183,.944],[.179,.950],[.171,.944]];
    const potPositions=[],potIndices=[];
    for(const [half,y] of potRings){
      const bevel=.006, near=half-bevel;
      for(const [px,pz] of [[half,near],[near,half],[-near,half],[-half,near],
        [-half,-near],[-near,-half],[near,-half],[half,-near]])potPositions.push(px,y,pz);
    }
    for(let j=0;j<potRings.length-1;j++)for(let i=0;i<8;i++){
      const a=j*8+i,b=j*8+(i+1)%8;
      potIndices.push(a,a+8,b,b,a+8,b+8);
    }
    const potShape=new THREE.BufferGeometry();
    potShape.setAttribute('position',new THREE.Float32BufferAttribute(potPositions,3));
    potShape.setIndex(potIndices);
    const potSides=potShape.toNonIndexed();potShape.dispose();potSides.computeVertexNormals();
    for (const [x,z] of liftPlanters) {
      const pot = new THREE.Mesh(potSides,potMat);
      pot.position.set(x,0,z);
      pot.castShadow = true;
      g.add(pot);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.032, 1.68, 7), twigs);
      stem.position.set(x,1.75,z); g.add(stem);
      const count = 180;
      const spiral = new THREE.InstancedMesh(foliage, green, count);
      const sprig = new THREE.Object3D();
      for (let k=0; k<count; k++) {
        const t=k/(count-1), a=t*Math.PI*6.5;
        const radius = 0.15*(1-t)+0.016;
        const spread = 0.075*(1-t)+0.023;
        sprig.position.set(x+Math.cos(a)*radius+(rnd()-0.5)*spread, 0.97+t*1.66,
          z+Math.sin(a)*radius+(rnd()-0.5)*spread);
        sprig.rotation.set(rnd()*0.4, a, rnd()*0.4);
        const size=(0.106-0.057*t)*(0.82+0.38*rnd());
        sprig.scale.set(size, size*1.03, size*0.88);
        sprig.updateMatrix(); spiral.setMatrixAt(k,sprig.matrix);
        spiral.setColorAt(k,new THREE.Color().setScalar(0.73+0.37*rnd()));
      }
      g.add(spiral);
      this.colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25, name: 'planter' });
    }
    this._topiaryOrnaments=dressLobbyTopiaries(g,liftPlanters);
    // The café's glass doors: a stainless header and jambs, two frameless leaves (see update).
    const steel = this._satin;
    const C0 = CAFE_FRAME.z0;
    const C1 = CAFE_FRAME.z1;
    const wx = L.minX - 0.1;
    this._box(0.3, .29, C1 - C0 + 0.05, steel, wx, 2.36, (C0 + C1) / 2);
    this._box(.12, .105, C1 - C0, steel, wx, L.h - .105, (C0+C1)/2, {cast:false});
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
    const clear=this._corridorProbe.apply(new THREE.MeshStandardMaterial({
      color:'#57616a',transparent:true,opacity:.20,depthWrite:false,
      side:THREE.DoubleSide,roughness:.09,
    }),{strength:.98,normalWeight:.89,blur:.68,backOpacity:.24});
    const screwRecess = new THREE.MeshStandardMaterial({ color: '#454641', roughness: .48 });
    const polish = this._corridorProbe.apply(new THREE.MeshStandardMaterial({
      color: '#b7b7b0', metalness: .76, roughness: .18, map: this._satin.map,
    }), { strength: .87, normalWeight: .76, blur: 1.18 });
    // The fixed lights stand one track behind the moving leaves.
    const jambX = LOBBY.minX - .21;
    for (const [lo,hi] of [[CAFE_FRAME.z0,C0],[C1,CAFE_FRAME.z1]]) {
      const z = (lo + hi) / 2;
      const sidelight = new THREE.Mesh(new THREE.PlaneGeometry(hi-lo-.009,2.33),clear);
      sidelight.name = 'SPRO fixed sidelight';
      sidelight.rotation.y = Math.PI / 2;
      sidelight.position.set(jambX,1.18,z);
      g.add(sidelight);
      this._box(.032,.245,hi-lo-.009,polish,jambX,.019,z,{cast:false});
      this.colliders.push({minX:jambX-.026,maxX:jambX+.026,minZ:lo,maxZ:hi,name:'café fixed glass'});
    }
    const leaves = [-1, 1].map((s) => {
      const leaf = new THREE.Group();
      const p = new THREE.Mesh(new THREE.PlaneGeometry(leafW - .015,2.30),clear);
      p.position.y = 1.17;
      p.rotation.y = Math.PI/2;
      leaf.add(p);
      this._box(0.05, 0.05, leafW - 0.02, this._satin, 0, 2.27, 0, { parent: leaf, cast: false });
      // IMG_0211: both shoes reflect a band of floor below the glass. The
      // fastener heads sit close to the bottom corners. Heights are estimated.
      const shoe = new RoundedBoxGeometry(.034, .245, leafW - .015, 1, .0025);
      shoe.translate(0, .1415, 0);
      const metal = [shoe];
      const pullZ = -s * (leafW / 2 - .092);
      for (const side of [-1, 1]) {
        const rod = new THREE.CylinderGeometry(.0125, .0125, 1.01, 12);
        metal.push(rod.translate(side * .067, 1.31, pullZ));
      }
      for (const y of [.83, 1.79]) {
        const mount = new THREE.CylinderGeometry(.010, .010, .134, 12);
        metal.push(mount.rotateZ(Math.PI / 2).translate(0, y, pullZ));
      }
      const sockets = [];
      for (const edge of [-1, 1]) {
        const z = edge * (leafW / 2 - .052);
        const plug = new THREE.CylinderGeometry(.012, .012, .039, 12);
        const recess = new THREE.CylinderGeometry(.0165, .0165, .036, 12);
        sockets.push(recess.rotateZ(Math.PI / 2).translate(0, .050, z));
        metal.push(plug.rotateZ(Math.PI / 2).translate(0, .050, z));
      }
      leaf.add(new THREE.Mesh(mergeGeometries(sockets), screwRecess));
      const fittings = new THREE.Mesh(mergeGeometries(metal.map(g => g.index ? g.toNonIndexed() : g)), polish);
      fittings.name = 'SPRO sliding door stainless shoe and pulls';
      leaf.add(fittings);
      leaf.position.set(LOBBY.minX - 0.1, 0, mid + (s * leafW) / 2);
      leaf.userData.side = s;
      g.add(leaf);
      return leaf;
    });
    this._slides ??= [];
    g.add(cafeDoorGlints(this._corridorLamps,leaves,leafW,jambX,[CAFE_FRAME.z0,C0,C1,CAFE_FRAME.z1]));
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
    // The chair group in IMG_0214 sits on gray, lengthwise heathered pile.
    // Size the repeat from the visible rug itself (roughly one metre).
    const pile=new THREE.TextureLoader().load(new URL('./textures/tenant-heathered-carpet.webp',import.meta.url).href);
    pile.colorSpace=THREE.SRGBColorSpace;pile.wrapS=pile.wrapT=THREE.RepeatWrapping;
    pile.repeat.set(TENANT_RUG.w/.87,TENANT_RUG.d/1.18);pile.anisotropy=8;
    this._flat(TENANT_RUG.w,TENANT_RUG.d,new THREE.MeshStandardMaterial({
      map:pile,bumpMap:pile,bumpScale:.0016,roughness:.96,
    }),TENANT_RUG.x,TENANT_RUG.z,.002);
    const ceiling = new THREE.MeshStandardMaterial({ color: '#eeefed', emissive: '#747779', roughness: 0.9 });
    const windowSetback = .72;
    const soffit = ceiling.clone();
    soffit.map = tenantCeilingPanels(W, D - windowSetback);
    soffit.emissiveMap = soffit.map;
    this._box(W, 0.05, D - windowSetback, soffit, cx, h, cz - windowSetback / 2, { cast: false });
    const ceilingLights=[];
    for(const z of [T.minZ+1.0,T.maxZ-1.15]){
      for(let x=T.minX+1.0;x<T.maxX;x+=2.25)ceilingLights.push([x,z]);
    }
    this._downlights.place(g,ceilingLights,h,.31,.115);
    // IMG_0214 shows one recessed round grille beyond the glazed entrance.
    // Its 19 cm diameter and offset from the first triple light are estimated.
    const grilleMap = tenantCeilingGrille();
    const grille = new THREE.Mesh(new THREE.CircleGeometry(.095, 48), new THREE.MeshStandardMaterial({
      map: grilleMap, emissiveMap: grilleMap, emissive: '#91928e', roughness: .83,
    }));
    grille.rotation.x = Math.PI / 2;
    grille.position.set(T.minX + 1.65, h - .003, T.minZ + 1.42);
    g.add(grille);
    // IMG_0214: a continuous brushed head rail over clear butt-jointed lites.
    // The film is bonded to individual panes. Its lettering reveals the room.
    const x = T.minX;
    const steel = this._satin;
    const glazingTop = 2.60, joint = .007, filmHeight = .16;
    // IMG_0214: the bright entrance and the walnut fins appear over the TV
    // and furniture through the clear portions of the reception-side glass.
    const paneProbe=new RoomReflectionProbe(new URL('./textures/tenant-reception-reflection.webp',import.meta.url).href,{
      origin:[0,0],axis:[1,0],min:[LOBBY.minX,0,LOBBY.minZ],max:[T.maxX,LOBBY.h,FRONT_Z],
      capture:[9.67,1.57,3.62],
    });
    const clear=paneProbe.apply(new THREE.MeshStandardMaterial({
      color:'#566069',roughness:.07,transparent:true,opacity:.30,side:THREE.DoubleSide,depthWrite:false,
    }),{strength:.99,blur:.42,normalWeight:.84,backOpacity:.15});
    const frost = new THREE.MeshBasicMaterial({
      color: '#d2d6d8', transparent: true, opacity: .63, side: THREE.DoubleSide, depthWrite: false
    });
    const signedFrost = frost.clone();
    const [filmCanvas, lettering] = canvas(1024, 96);
    lettering.fillStyle = '#fff';
    lettering.fillRect(0, 0, 1024, 96);
    lettering.globalCompositeOperation = 'destination-out';
    lettering.font = '400 39px Helvetica, Arial, sans-serif';
    lettering.textAlign = 'center';
    lettering.textBaseline = 'middle';
    lettering.fillText('201 TENANT LOUNGE', 402, 49);
    signedFrost.map = tex(filmCanvas, false);
    const pane = (z0, z1, offset, film) => {
      const mid = (z0+z1)/2, span = z1-z0-joint;
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(span, glazingTop), clear);
      sheet.rotation.y = -Math.PI/2;
      sheet.position.set(x+offset, glazingTop/2, mid);
      g.add(sheet);
      if (film) {
        const strip = new THREE.Mesh(new THREE.PlaneGeometry(span, filmHeight), film);
        strip.rotation.y = sheet.rotation.y;
        strip.position.set(x+offset-.004, 1.47, mid);
        g.add(strip);
      }
    };
    pane(T.minZ, T.door0, 0, frost);
    const fixedCount = 3, span = (T.maxZ - T.door1) / fixedCount;
    for (let i=0; i<fixedCount; i++) {
      pane(T.door1+i*span, T.door1+(i+1)*span, 0, i === 0 ? signedFrost : frost);
    }
    const leafWidth = T.door1 - T.door0;
    pane(T.door1, T.door1+leafWidth, .054);
    this._box(.026, .65, .026, steel, x+.102, .75, T.door1+.075, { cast: false });
    for (const y of [.78,1.34]) this._box(.052,.024,.024,steel,x+.08,y,T.door1+.075,{ cast:false });
    this._box(.115,.145,D,steel,x,glazingTop,cz);
    this._box(.085,h-glazingTop-.145,D,ceiling,x+.01,glazingTop+.145,cz,{ cast:false });
    this._box(.2, LOBBY.h-h, D, wall, x+.1,h,cz);
    this.colliders.push({ minX: x - 0.08, maxX: x + 0.08, minZ: T.minZ, maxZ: T.door0, name: 'glass' });
    this.colliders.push({ minX: x - 0.08, maxX: x + 0.08, minZ: T.door1, maxZ: T.maxZ, name: 'glass' });
    // A dark grey feature wall on the east wall with a TV on it.
    const dark = new THREE.MeshStandardMaterial({ color: '#45474a', emissive:'#25272a', roughness: 0.6 });
    const tz = cz + 0.9;
    this._box(0.06, h, 2.0, dark, T.maxX - 0.03, 0, tz, { cast: false });
    const bezel=new THREE.MeshStandardMaterial({color:'#222426',roughness:.32,metalness:.40});
    const housing=new THREE.Mesh(new RoundedBoxGeometry(.050,.738,1.278,2,.008),bezel);
    housing.position.set(T.maxX-.085,1.53,tz);g.add(housing);
    const program=new THREE.TextureLoader().load(new URL('./textures/tenant-lounge-program.webp',import.meta.url).href);
    program.colorSpace=THREE.SRGBColorSpace;program.anisotropy=4;
    const display=paneProbe.apply(new THREE.MeshPhysicalMaterial({color:'#191a24',roughness:.22,
      emissive:'#d1d1eb',emissiveMap:program,clearcoat:.42,clearcoatRoughness:.12}),
      {strength:.12,blur:1.1,normalWeight:.23});
    const tv=new THREE.Mesh(new THREE.PlaneGeometry(1.24,.698),display);
    tv.position.set(T.maxX-.111,1.533,tz);tv.rotation.y=-Math.PI/2;g.add(tv);
    // Low cabinet shelves and a recessed toe below the feature-wall screen.
    const cabinetDepth=.39, cabinetWidth=1.90;
    const cabinetX=T.maxX-cabinetDepth/2-.075;
    this._box(cabinetDepth-.075,.105,cabinetWidth-.10,dark,cabinetX+.035,0,tz);
    const cabinet = new THREE.MeshStandardMaterial({ color:'#535256', roughness:.56 });
    for (let i=0; i<3; i++) {
      this._box(cabinetDepth,.45,cabinetWidth/3-.008,cabinet,cabinetX,.105,
        tz+(i-1)*cabinetWidth/3);
    }
    this._box(cabinetDepth+.024,.024,cabinetWidth+.018,cabinet,cabinetX-.008,.555,tz);
    this.colliders.push({ minX:cabinetX-cabinetDepth/2-.020,maxX:T.maxX,
      minZ:tz-cabinetWidth/2-.010,maxZ:tz+cabinetWidth/2+.010,top:.58,name:'lounge cabinet' });
    const consoleTable = tenantLoungeConsole();
    consoleTable.position.set(cabinetX-cabinetDepth/2-.18, 0, tz+.14);
    g.add(consoleTable);
    const {x: tableX, z: tableZ} = consoleTable.position;
    this.colliders.push({minX:tableX-.16,maxX:tableX+.16,minZ:tableZ-.55,maxZ:tableZ+.55,
      top:.79,name:'lounge serving table'});
    // A table with wood shell swivel chairs, near the door.
    const top = new THREE.MeshStandardMaterial({ color: '#efede8', roughness: 0.35 });
    const chrome = this._satin;
    const bx = cx + 0.15;
    const bz = T.minZ + 1.2;
    this._box(1.3, .035, .8, top, bx, .725, bz);
    for (const dx of [-.56,.56]) {
      for (const dz of [-.32,.32]) this._box(.035,.725,.035,chrome,bx+dx,0,bz+dz);
      this._box(.035,.029,.675,chrome,bx+dx,.012,bz);
    }
    const swivel = tenantSwivelChair(chrome);
    for (const dx of [-.35,.35]) for (const side of [-1,1]) {
      const seat = swivel.clone();
      seat.rotation.y = side < 0 ? Math.PI : 0;
      seat.position.set(bx+dx, 0, bz+side*.62);
      g.add(seat);
    }
    this.colliders.push({ minX: bx - 0.8, maxX: bx + 0.8, minZ: bz - 0.95, maxZ: bz + 0.95, top: 0.76, name: 'table' });
    const side=tenantLoungeSideTable(this.reflections.environment('spear'),mulberry(1421));
    side.position.set(T.minX+1.86,0,tz+.79);
    g.add(side);
    this.colliders.push({minX:side.position.x-.412,maxX:side.position.x+.412,
      minZ:side.position.z-.412,maxZ:side.position.z+.412,top:.476,name:'lounge side table'});
  }

  /** The tenant lounge's armchairs (seats you can use; outside _merged, like the lobby's). */
  _tenantChairs() {
    const T = TENANT;
    const tz = (T.minZ + T.maxZ) / 2 + 0.9;
    const chair = tenantArmchair(mulberry(214));
    const contact=contactPatches([[0,0,.53,.49],
      ...[-1,1].flatMap(s=>[-1,1].map(f=>[s*.352,f*.309,.057,.041]))]);
    for(const [x,z,yaw] of [[T.minX+1.18,tz-.42,.70],[T.minX+2.88,tz+.59,-1.80]]){
      this._loungeChair(x,z,yaw,chair);
      const shade=contact.clone();shade.position.set(x,.004,z);shade.rotation.y=yaw;
      this.group.add(shade);
    }
  }

  /**
   * The lift lobby straight back from the doors, as photographed: two rows of three lifts facing
   * each other, each in a deep stainless portal, white back-painted glass between with reveals,
   * white blade signs with the lift's letter, black ★1 plaques, destination keypads, a light cove
   * along each row and a long dark runner. The front opening on the right lines up with the playable car.
   */
  _elevatorBank() {
    const g = this.group;
    const top = LIFTS.ceiling;
    // Baked from the rendered corridor. One capture serves all six portals, including the moving leaves of F.
    const probe = new RoomReflectionProbe(new URL('./textures/lift-hall-probe.webp', import.meta.url).href, {
      origin: [0, 0], axis: [1, 0], min: [LIFTS.minX, 0, LIFTS.minZ],
      max: [LIFTS.maxX + 0.20, top, LIFTS.maxZ + 1.2], capture: [RUNNER.x, 1.5, -1.5],
    });
    const grain = brushedTexture();
    grain.repeat.y = 2;
    const steel = probe.apply(new THREE.MeshStandardMaterial({
      map: grain, color: '#dcd1bc', emissive: '#817966', metalness: 0.68, roughness: 0.29,
    }), { strength: 0.81, normalWeight: 0.59, blur: 3.25 });
    const doorMat = probe.apply(new THREE.MeshStandardMaterial({
      map: grain, color: '#938d82', emissive: '#393632', metalness: 0.8, roughness: 0.36,
    }), { strength: 0.63, normalWeight: 0.47, blur: 3.85 });
    this.landingDoorMaterial = doorMat;
    const white = probe.apply(new THREE.MeshPhysicalMaterial({
      color: '#dce0d5', emissive: '#888d83', roughness: 0.24, clearcoat: 0.72, clearcoatRoughness: 0.13,
    }), { strength: 0.48, normalWeight: 0.18, blur: 1.8 });
    const reveal = new THREE.MeshStandardMaterial({ color: '#aaaca5', roughness: 0.48 });
    const signs = new LiftIdentification(probe, steel);
    // Cove light rolls across the narrow ceiling return. The underside picks up
    // cooler daylight as it approaches the rear doors in IMG_0215.
    const soffit = ceilingWashMaterial(['#817d72','#969389','#b6b6ae']);
    const daylit = ceilingWashMaterial(['#b6b6ae','#c8cad0','#d9dfeb']);
    const [washCanvas, washCtx] = canvas(8, 64);
    const gradient = washCtx.createLinearGradient(0, 0, 0, 64);
    gradient.addColorStop(0, '#fff9ed');
    gradient.addColorStop(0.42, '#fff3d1');
    gradient.addColorStop(1, '#cecab7');
    washCtx.fillStyle = gradient;
    washCtx.fillRect(0, 0, 8, 64);
    const coveReturn = new THREE.MeshBasicMaterial({ map: tex(washCanvas, false) });
    const P = 0.055;
    const face = LIFTS.face;
    const vestibuleEnd = -4.14;
    const length = LIFTS.maxZ - vestibuleEnd;
    const centerZ = (LIFTS.maxZ + vestibuleEnd) / 2;
    const rearLength = vestibuleEnd - LIFTS.minZ;
    const rearCenter = (vestibuleEnd + LIFTS.minZ) / 2;
    const recess = 0.70; // estimated from the visible setback above the steel portals
    const warmEdge = new THREE.MeshBasicMaterial({ color: '#f9f2df' });
    const width = LIFTS.maxX - LIFTS.minX - 2 * recess;
    this._box(width, .18, length, warmEdge, RUNNER.x, top + .01, centerZ);
    const underside = this._flat(width, length, soffit, RUNNER.x, centerZ, top);
    underside.rotation.x = Math.PI / 2;
    this._box(LIFTS.maxX - LIFTS.minX, LOBBY.h - top - 0.18, length, soffit, RUNNER.x, top + 0.18, centerZ);
    this._box(LIFTS.maxX - LIFTS.minX, LOBBY.h - top, rearLength, daylit, RUNNER.x, top, rearCenter);
    const strip = new THREE.MeshBasicMaterial({ color: '#fffaf0' });
    this._box(REAR_STRIP.width,.014,REAR_STRIP.length,strip,REAR_STRIP.x,top-.012,REAR_STRIP.z);
    this._downlights.place(g,[-2.02,-.32,1.38].map(z=>[RUNNER.x,z]),top,.29,.095);
    // Two small flush covers appear just beyond the fittings in the hall photo.
    const cover = new THREE.CylinderGeometry(.044,.050,.009,24);
    const plaster = new THREE.MeshStandardMaterial({ color:'#ccc8bd', emissive:'#555349', roughness:.86 });
    for(const z of [-.67,-2.37]){
      const disc=new THREE.Mesh(cover,plaster);
      disc.position.set(RUNNER.x,top-.005,z);
      g.add(disc);
    }
    const pinLight = new THREE.MeshBasicMaterial({ color: '#faf7ed' });
    for (const z of REAR_SPOTS) {
      for (const x of [RUNNER.x - .67, RUNNER.x + .67]) {
        const lens = new THREE.Mesh(new THREE.CircleGeometry(.032, 12), pinLight);
        lens.rotation.x = Math.PI / 2;
        lens.position.set(x, top - .003, z);
        g.add(lens);
      }
    }
    // Each row: the wall's x, which way it faces (+1: towards +x), where it ends, its lifts.
    const rows = [
      { x: WALL_X, s: -1, z1: VEST.minZ, lifts: [[0, 'F', true], [-2.13, 'E'], [-4.26, 'D']] },
      { x: LIFTS.minX, s: 1, z1: LOBBY.minZ, lifts: [[0, 'A'], [-2.13, 'B'], [-4.26, 'C']] },
    ];
    const dispatchTerminal = liftTerminal(steel);
    for (const { x, s, z1: end, lifts } of rows) {
      const at = (d) => x + s * d;
      for (const [z0, label, real] of lifts) {
        const z1 = z0 + 1.1;
        const mid = (z0 + z1) / 2;
        if (!real) for (const k of [-1, 1]) this._box(0.04, 2.2, 0.54, doorMat, at(0.02), 0, mid + k * 0.275);
        // The continuous head and narrow folded edges stand forward of the leaves.
        const depth = face - 0.04;
        this._box(depth, top + 0.18 - 2.2, 1.1 + 2 * P, steel, at(face - depth / 2), 2.2, mid);
        for (const zz of [z0 - P / 2, z1 + P / 2]) this._box(depth, 2.2, P, steel, at(face - depth / 2), 0, zz);
        if(real){
          // The folded steel cheeks run past the wall face to the two
          // moving leaves. Only a hairline of the track shows when closed.
          for(const edge of [z0,z1])this._box(.112,2.2,.005,steel,x+.050,0,edge,{cast:false});
          for(const offset of [.109,.167])this._box(.004,.001,1.093,reveal,x+offset,.0102,mid,{cast:false});
        }
        signs.add(this, label, at(face), s, mid, 1.1 + 2 * P);
        this._box(.11,.20,.004,reveal,at(.128),1.37,z0+.002,{cast:false});
        const pq = new THREE.Mesh(new THREE.PlaneGeometry(.11,.20),
          new THREE.MeshBasicMaterial({ map: plaqueTexture(label) }));
        pq.position.set(at(.128),1.47,z0+.0042);
        g.add(pq);
      }
      // White glass between the portals (and either end), with two horizontal reveals.
      const zs = lifts.map(([z0]) => z0).sort((a, b) => a - b);
      const spans = [[LIFTS.minZ + 0.1, zs[0] - P]];
      for (let i = 0; i < zs.length; i++) spans.push([zs[i] + 1.1 + P, i + 1 < zs.length ? zs[i + 1] - P : end]);
      for (const [a, b] of spans) {
        if (b - a < 0.05) continue;
        this._box(face, top + 0.18, b - a, white, at(face / 2), 0, (a + b) / 2, { cast: false });
        for (const y of [0.69, 2.2]) this._box(0.003, 0.005, b - a, reveal, at(face), y, (a + b) / 2, { cast: false });
      }
      const frontTerminalZ = (1.1 + P + end) / 2;
      // Another reader is visible between E and D on the right-hand bank.
      const terminalPositions = s < 0 ? [frontTerminalZ, (-3.16 - 2.13) / 2] : [frontTerminalZ];
      for (const z of terminalPositions) {
        const terminal = dispatchTerminal.clone();
        terminal.position.set(at(face), 1.20, z);
        terminal.rotation.y = s * Math.PI / 2;
        g.add(terminal);
      }
      if (s < 0) {
        const print = liftNoticeTexture();
        this._box(.006,.386,.246,steel,at(face+.003),1.277,-.53,{cast:false});
        const notice = new THREE.Mesh(new THREE.PlaneGeometry(.24,.38),
          new THREE.MeshStandardMaterial({map:print,emissiveMap:print,emissive:'#8b8980',
            metalness:.23,roughness:.48}));
        notice.position.set(at(face+.0065),1.47,-.53);
        notice.rotation.y = s * Math.PI / 2;
        g.add(notice);
      }
      const wash = new THREE.Mesh(new THREE.PlaneGeometry(length, 0.22), coveReturn);
      wash.rotation.y = s * Math.PI / 2;
      wash.position.set(at(face + 0.002), top + 0.07, centerZ);
      g.add(wash);
      const ledge = this._flat(length, recess - face, coveReturn,
        at((face + recess) / 2), centerZ, top + .178);
      ledge.rotation.set(Math.PI / 2, 0, s * Math.PI / 2);
    }
    this._boundRunner(RUNNER);
  }

  // The bound lip in IMG_0212 slopes down to the tile. Its 22 mm width
  // and the roughly 7 mm rise are estimates from the adjacent tile joints.
  _boundEntryMat(rug,material,reversed=false){
    const ring=[],indices=[];
    for(const [inset,height] of [[0,.001],[.004,.0037],[.008,.005],[.013,.0056],[.014,.0051],[.015,.0057],[.020,.0061],[.022,.006]]){
      for(const [sx,sz] of [[-1,-1],[1,-1],[1,1],[-1,1]])
        ring.push(sx*(rug.w/2-inset),height,sz*(rug.d/2-inset));
    }
    for(let row=0;row<ring.length/12-1;row++)for(let i=0;i<4;i++){
      const a=row*4+i,b=row*4+(i+1)%4;
      indices.push(a,a+4,b,b,a+4,b+4);
    }
    const geo=new THREE.BufferGeometry();
    geo.setIndex(indices);geo.setAttribute('position',new THREE.Float32BufferAttribute(ring,3));
    geo.computeVertexNormals();
    const binding=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color:'#403f3b',roughness:.68}));
    binding.position.set(rug.x,0,rug.z);binding.receiveShadow=true;this.group.add(binding);
    const fabric=this._flat(rug.w-.043,rug.d-.043,material,rug.x,rug.z,.0065);
    if(reversed)fabric.rotateZ(Math.PI);
  }

  _boundRunner(rug) {
    // IMG_0215 shows a smooth selvage around the slightly raised, closely
    // ribbed pile. The bay spacing gives a binding estimate of about 22 mm.
    const binding=.022;
    const rubber=new THREE.MeshStandardMaterial({color:'#393833',roughness:.76});
    this._box(rug.w,.004,rug.d,rubber,rug.x,.001,rug.z,{cast:false});
    const pile=new THREE.TextureLoader().load(new URL('./textures/lift-runner-rib.webp',import.meta.url).href);
    pile.colorSpace=THREE.SRGBColorSpace;pile.wrapS=pile.wrapT=THREE.RepeatWrapping;
    pile.anisotropy=8;
    const width=rug.w-2*binding,depth=rug.d-2*binding;
    // The rows in IMG_0213 and IMG_0215 run down the hall, roughly 4 mm apart.
    pile.repeat.set(width/.256,depth/.248);
    const fabric=new THREE.MeshPhysicalMaterial({name:'Lift bank ribbed runner',
      map:pile,bumpMap:pile,bumpScale:.0011,roughness:.96,
      sheen:.28,sheenRoughness:.88,sheenColor:'#77736c'});
    this._flat(width,depth,fabric,rug.x,rug.z,.006);

  }

  // ---------------------------------------------------------------- outside

  _facadeMesh(arr, mat, cast = true) {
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
  }

  _entryBrickwork(profile) {
    const back = ENTRY_PIER_BACK;
    const ring = profile.map(([x, depth]) => [x, FRONT_Z + depth]);
    ring.push([profile.at(-1)[0], back], [profile[0][0], back]);
    const walls = [], cap = [];
    extrude(ring, 0, LOBBY.h, ENTRY_BRICK_WIDTH, LOBBY.h, walls, cap);
    // Unroll the perimeter. A cut brick carries on around the corner and the
    // only UV seam falls on the buried back edge.
    let distance = 0;
    for (let i = 0; i < walls.length; i += 6 * 8) {
      const faceWidth = Math.hypot(walls[i + 8] - walls[i], walls[i + 10] - walls[i + 2]);
      const offset = distance / ENTRY_BRICK_WIDTH - walls[i + 6];
      for (let v = 0; v < 6; v++) walls[i + v * 8 + 6] += offset;
      distance += faceWidth;
    }
    this._facadeMesh([...walls, ...cap], this._entryBrick);
    // Explore resolves axis-aligned boxes. Narrow strips follow each diagonal up to the glass.
    for (let i = 1; i < profile.length; i++) {
      const [x0, z0] = profile[i - 1], [x1, z1] = profile[i];
      const steps = Math.max(1, Math.ceil(Math.abs(z1 - z0) / 0.08));
      for (let j = 0; j < steps; j++) {
        const t0 = j / steps, t1 = (j + 1) / steps;
        this.colliders.push({ minX: x0 + (x1 - x0) * t0, maxX: x0 + (x1 - x0) * t1,
          minZ: back, maxZ: FRONT_Z + Math.max(z0 + (z1 - z0) * t0, z0 + (z1 - z0) * t1), name: 'pier' });
      }
    }
  }

  // The street photographs show a two-story base. Broad, flat office windows
  // sit over the storefronts; the tower's narrow sawtooth bays start above them.
  _groundFloor() {
    const box = (w, h, d, mat, x, y, z) => this._box(w, h, d, mat, x, y, z);
    const dark = new THREE.MeshStandardMaterial({ color: '#302f2c', roughness: 0.58 });
    const soffit = new THREE.MeshStandardMaterial({ color: '#d4c6ac', roughness: 0.88 });
    const brick = this._spearBrick;
    // Give every visible box face UVs in metres. Courses wrap through a reveal
    // at the same height and retain their scale on both broad and narrow faces.
    const stone = (w, h, d, x, y, z) => {
      const m = box(w, h, d, brick, x, y, z);
      const { position, normal, uv } = m.geometry.attributes;
      for (let i = 0; i < position.count; i++) {
        const px = position.getX(i) + x, py = position.getY(i) + m.position.y, pz = position.getZ(i) + z;
        const u = Math.abs(normal.getX(i)) > 0.5 ? pz : px;
        uv.setXY(i, u / BRICK_TILE, (Math.abs(normal.getY(i)) > 0.5 ? pz : py) / BRICK_TILE);
      }
      return m;
    };
    const xMid = (EAST_X + CORNER_X) / 2, zMid = (FRONT_Z + BACK_Z) / 2;
    const width = EAST_X - CORNER_X, depth = FRONT_Z - BACK_Z;
    stone(width, PODIUM_H, 0.18, xMid, 0, BACK_Z);
    this._courtBrick = spearApproach({ group: this.group, box, stone, brick, brickTile: BRICK_TILE, display: this._shopGlass,
      reflections: this.reflections, piers: SPEAR_PIERS.slice(4),
      front: FRONT_Z, east: EAST_X, back: BACK_Z, height: PODIUM_H, dark, soffit });
    // Terminate the light soffit behind the court lintel. Dark flashing
    // fills only the triangular gaps to the folded windows above.
    // Stop the pale soffit behind the Howard lintel instead of cutting
    // a continuous stripe across the tops of the projecting piers.
    box(width - .10, .14, depth + .7, soffit, xMid-.12, PODIUM_H-.14, zMid);
    box(2.2, .04, depth, dark, EAST_X-1.28, PODIUM_H-.035, zMid);
    // The corner pier is shared by the two streets. The other piers extend to
    // the soffit and stand proud of both levels of glass.
    const pier = (w, h, d, x, z) => {
      stone(w, h, d, x, 0, z);
      this.colliders.push({ minX: x - w / 2, maxX: x + w / 2,
        minZ: z - d / 2, maxZ: z + d / 2, name: 'pier' });
    };
    const piers = (centres, alongSpear) => {
      for (const c of centres) {
        const first = alongSpear && c === SPEAR_PIERS[0];
        const w = alongSpear ? (first ? 1.8 : 1.26) : 0.92;
        const d = alongSpear ? (first ? 1.05 : 0.88) : 1.20;
        const x = alongSpear ? c : CORNER_X - 0.18, z = alongSpear ? FRONT_Z + 0.20 : c;
        if (alongSpear && (c === SPEAR_PIERS[2] || c === SPEAR_PIERS[3])) {
          this._entryBrickwork(c === SPEAR_PIERS[2] ? LEFT_ENTRY : RIGHT_ENTRY);
          stone(w, PODIUM_H - LOBBY.h, d, x, LOBBY.h, z);
        } else {
          pier(w, PODIUM_H, d, x, z);
        }
      }
    };
    piers(SPEAR_PIERS, true);
    const howardPiers = [-20.8, -13.6, -7.55, -0.15, 7.25];
    piers(howardPiers, false);

    // Capture looking across Howard between the street trees. The same
    // street reflection continues from the recessed bays over the café
    // to the outer face of the street-level glazing.
    const probe = this.howardProbe =  new RoomReflectionProbe(new URL('./textures/howard-ribbon.webp', import.meta.url).href, {
      origin: [CORNER_X,-3.3], axis: [0,1], capture: [0,7.36,1.18],
      min: [-49,0,-.6], max: [52,42,26.3],
    });
    // The actual lobby and café are visible through their ground-floor glass.
    // The short Howard return still uses interior-mapped glass.
    const shop = (span, x, z, ry) => {
      const t = glazingTexture();
      const n = Math.max(1, Math.round(span / 4));
      t.repeat.set(n, 1);
      const mat = withInteriors(new THREE.MeshStandardMaterial({ map: t, roughness: 0.26 }), {
        size: [span / n, LOBBY.h], rect: [0.004, 0.035, 0.996, 0.75], mull: [2, 1], pad: [0, 0.16, 0.9], depth: 7, lit: 0.58 });
      const m = new THREE.Mesh(new THREE.PlaneGeometry(span, LOBBY.h), mat);
      m.rotation.y = ry; m.position.set(x, LOBBY.h / 2, z);
      m.receiveShadow = true; this.group.add(m);
    };
    // Set the short display back between the last two brick piers.
    // Keep the existing interior visible behind the bronze frames.
    const shopBack = howardPiers[0]+.60;
    shop(CAFE.minZ-shopBack, CORNER_X+.13, (shopBack+CAFE.minZ)/2, -Math.PI/2);
    const outerGlass = probe.apply(new THREE.MeshStandardMaterial({
      color:'#232025', transparent:true, opacity:.61, depthWrite:false,
    }), {strength:.66,normalWeight:.54,blur:.65});
    for (const [a,b,count] of [[shopBack,howardPiers[1]-.6,3],[howardPiers[1]+.6,CAFE.minZ,2]]) {
      const span=b-a, mid=(a+b)/2;
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(span,LOBBY.h),outerGlass);
      pane.position.set(CORNER_X+.08,LOBBY.h/2,mid);
      pane.rotation.y=-Math.PI/2;
      this.group.add(pane);
      for (const y of [.08,2.5,LOBBY.h-.08]) box(.21,.13,span,dark,CORNER_X+.025,y-.065,mid);
      for (let i=0;i<=count;i++) box(.22,LOBBY.h,.07,dark,CORNER_X+.025,0,a+span*i/count);
    }
    const sillY = 5.92;
    const ribbon = (alongSpear, from, to) => {
      const length = to - from, mid = (from + to) / 2;
      const strip = (w, h, d, u, y, offset, mat) => {
        const [width, depth, x, z] = alongSpear ? [w, d, u, FRONT_Z + offset] : [d, w, CORNER_X - offset, u];
        if (mat === brick) return stone(width, h, depth, x, y, z);
        return box(width, h, depth, mat, x, y, z);
      };
      strip(length, sillY - LOBBY.h, 0.49, mid, LOBBY.h, 0.025, brick);
      strip(length, 0.07, 0.64, mid, LOBBY.h - 0.07, 0, soffit);
      if (!alongSpear) {
        // The Howard elevation has deep, dark ribbon bays under the
        // folded tower. Fit the returns to the existing brick piers.
        // Heights and reveals estimated from the corner street view.
        const glass = probe.apply(new THREE.MeshStandardMaterial({color:'#1c1919',roughness:.26}),
          {strength:.46,normalWeight:.55,blur:.5});
        const rail = new THREE.MeshStandardMaterial({color:'#352b28',roughness:.55});
        const head = PODIUM_H-.36;
        strip(length,.36,.82,mid,head,-.07,brick);
        strip(length,.095,.75,mid,head-.095,-.05,dark);
        strip(length,.11,.76,mid,sillY,-.07,rail);
        const stops=[from,...howardPiers,to];
        for (let i=1;i<stops.length;i++) {
          const a=stops[i-1]+(i===1 ? 0 : .60), b=stops[i]-(i===stops.length-1 ? 0 : .60);
          if (b-a<1) {
            strip(b-a,head-sillY,.74,(a+b)/2,sillY,-.08,brick);
            continue;
          }
          const span=b-a, center=(a+b)/2, panes=Math.max(1,Math.round(span/1.65));
          strip(span,head-sillY,.065,center,sillY,-.38,glass);
          for (const side of [-1,1]) {
            const edge=center+side*(span/2-.075);
            strip(.15,head-sillY,.74,edge,sillY,-.08,brick);
          }
          for (let j=1;j<panes;j++)
            strip(.064,head-sillY,.155,a+j*span/panes,sillY,-.295,rail);
        }
        return;
      }
      strip(length, PODIUM_H - sillY, 0.07, mid, sillY, -0.32, this._solarGlass);
      strip(length, 0.075, 0.12, mid, sillY, -0.25, dark);
      const panes = Math.round(length / 1.84);
      for (let j = 0; j <= panes; j++) strip(0.055, PODIUM_H - sillY, 0.105,
        from + j * length / panes, sillY, -0.26, dark);
    };
    ribbon(true, CORNER_X, EAST_X);
    ribbon(false, BACK_Z, FRONT_Z);

    // In IMG_0208 both display heads have a soldier course directly over
    // the cream lining. Running bond continues from it up to the ribbon sill.
    const lintelBase=LOBBY.h-.101, lintelHeight=sillY-lintelBase;
    for(const [start,end] of SPEAR_DISPLAY_BAYS){
      const width=end-start,depth=.35;
      // The stepped back leaves space above the four recessed lamp wells.
      // Extruding this profile also keeps the return and front in one piece.
      const section=new THREE.Shape();
      section.moveTo(0,0);section.lineTo(DISPLAY_BRICK_RETURN,0);
      section.lineTo(DISPLAY_BRICK_RETURN,.044);section.lineTo(depth,.044);
      section.lineTo(depth,lintelHeight);section.lineTo(0,lintelHeight);section.closePath();
      const geo=new THREE.ExtrudeGeometry(section,{depth:width,bevelEnabled:false});
      geo.rotateY(Math.PI/2);
      const {position,uv,normal}=geo.attributes;
      for(let i=0;i<uv.count;i++){
        const inset=-position.getZ(i),up=position.getY(i);
        const along=Math.abs(normal.getX(i))>.5?depth-inset:position.getX(i);
        const v=.183+up-(normal.getY(i)<-.5?inset:0);
        uv.setXY(i,along/ENTRY_BRICK_WIDTH,v/LOBBY.h);
      }
      const lintel=new THREE.Mesh(geo,this._entryBrick);
      lintel.position.set(start,lintelBase,FRONT_Z+DISPLAY_HEAD_DEPTH);
      lintel.castShadow=lintel.receiveShadow=true;this.group.add(lintel);
    }
    // Flush folded-metal panels line the recess above the doors. A separate glass
    // canopy projects past their fascia toward the street.
    const steel = new THREE.MeshStandardMaterial({ color: '#bdc7c9', metalness: 0.30, roughness: 0.34 });
    const panelMetal = new THREE.MeshStandardMaterial({ name: 'Spear canopy soffit', color: '#ada397',
      metalness: 0.50, roughness: 0.49, emissive: '#3a3229',
      envMap: this.reflections.environment('spear'), envMapIntensity: 0.50 });
    // The underside reflects open sky looking out (IMG_0212) and the
    // warmer entrance looking in (IMG_0208). The reflected direction on
    // a horizontal sheet keeps those two appearances on the same finish.
    panelMetal.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 canopyEye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
        vec3 canopyNormal=inverseTransformDirection(normal,viewMatrix);
        float undersideAmount=smoothstep(.55,.97,-canopyNormal.y);
        float skyWeight=1.-smoothstep(-.70,.40,canopyEye.z);
        vec3 reflectedWash=mix(vec3(.187,.144,.098),vec3(.22,.277,.347),skyWeight);
        outgoingLight=mix(outgoingLight,reflectedWash,undersideAmount*(.20+.60*skyWeight));
        #include <opaque_fragment>`);
    };
    const joint = new THREE.MeshStandardMaterial({ color: '#393631', roughness: 0.82 });
    const edge = new THREE.MeshStandardMaterial({ color: '#739397', roughness: 0.25 });
    const canopyGlass = this.reflections.glass('spear', { color: '#bad1d3',
      reflectivity: 0.38, transparent: true, opacity: 0.43, depthWrite: false, side: THREE.DoubleSide });
    const canopyW = 7.45, left = DOOR_MID - canopyW / 2;
    const backZ = FRONT_Z - 0.04, fasciaZ = FRONT_Z + 1.40, tipZ = FRONT_Z + 2.65;
    const underside = 4.255, y = 4.48, seam = 0.014;
    const soffitDepth = fasciaZ - backZ, soffitZ = (backZ + fasciaZ) / 2;
    const panelCount = 4, panelWidth = canopyW / panelCount;
    box(canopyW, 0.14, soffitDepth, joint, DOOR_MID, underside + 0.025, soffitZ);
    for (let i = 0; i < panelCount; i++) {
      const x = left + (i + 0.5) * panelWidth;
      // Folded edge strip, about 11 cm deep. The dark gasket and cross
      // joints can be followed continuously above the entrance transom.
      const fold=.11, gasket=.009;
      box(panelWidth-seam,.025,soffitDepth-fold-gasket,panelMetal,x,underside,soffitZ-(fold+gasket)/2);
      box(panelWidth-seam,.026,fold,panelMetal,x,underside-.001,fasciaZ-fold/2);
      box(panelWidth - seam, y - underside, 0.045, panelMetal, x, underside, fasciaZ + 0.0225);
    }
    // The glass extends over the brick piers beyond the narrower metal soffit.
    const glassLeft = .52, glassRight = 9.58, glassWidth = glassRight-glassLeft;
    const glassDepth = tipZ - fasciaZ, paneCount = 5, step = glassWidth / paneCount;
    box(glassWidth,.074,.083,steel,(glassLeft+glassRight)/2,y-.056,fasciaZ+.055);
    // IMG_0208 shows clear glass between small deposits at the joints. Map
    // the full run once so the positions of the trapped leaves do not repeat.
    const weathering=new THREE.TextureLoader().load(new URL('./textures/spear-canopy-glass.webp',import.meta.url).href);
    weathering.colorSpace=THREE.SRGBColorSpace;
    weathering.anisotropy=4;
    const sheet=canopyGlass.clone();
    sheet.map=weathering;sheet.opacity=1;sheet.forceSinglePass=true;
    dressCanopy(sheet,this.group,glassLeft,fasciaZ,tipZ,y+.035,glassWidth,paneCount);
    for (let i = 0; i < paneCount; i++) {
      const x = glassLeft + (i + 0.5) * step;
      const pane=new THREE.PlaneGeometry(step-.018,glassDepth);
      const uv=pane.getAttribute('uv');
      for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/paneCount);
      const glazing=new THREE.Mesh(pane,sheet);
      glazing.rotation.x=-Math.PI/2;
      glazing.position.set(x,y+.035,fasciaZ+glassDepth/2);
      this.group.add(glazing);
      box(step - 0.018, 0.027, 0.025, edge, x, y, tipZ);
      box(step - 0.018, 0.32, 0.023, canopyGlass, x, y + 0.035, tipZ).castShadow = false;
      box(step - 0.018, 0.014, 0.028, edge, x, y + 0.355, tipZ);
    }
    const washer=new THREE.CylinderGeometry(.035,.035,.008,12);
    const bolt=new THREE.CylinderGeometry(.021,.021,.022,6);
    for (let i = 0; i <= paneCount; i++) {
      const x = glassLeft + i * step;
      box(0.021, 0.12, glassDepth, canopyGlass, x, y + 0.035, fasciaZ + glassDepth / 2).castShadow = false;
      box(0.08, 0.13, 0.16, steel, x, y + 0.018, fasciaZ + 0.08);
      box(0.11, 0.029, 0.12, steel, x, y + 0.015, tipZ - 0.22);
      // Short steel shoes support the glass fins. The washers and bolt heads
      // below them are visible from the sidewalk, on both sides of the fin.
      box(.11,.028,.52,steel,x,y-.012,fasciaZ+.26);
      for(const inset of [.105,.42,glassDepth-.22]){
        for(const side of [-1,1]){
          const pad=new THREE.Mesh(washer,joint),head=new THREE.Mesh(bolt,steel);
          pad.position.set(x+side*.036,y-.018,fasciaZ+inset);
          head.position.copy(pad.position);head.position.y-=.012;
          this.group.add(pad,head);
        }
      }
    }
    const mount = (a, b, t, height) => {
      const panel = new THREE.Group();
      panel.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]);
      panel.position.set(THREE.MathUtils.lerp(a[0], b[0], t), height, FRONT_Z + THREE.MathUtils.lerp(a[1], b[1], t));
      this.group.add(panel);
      return panel;
    };
    const plaqueMount = mount(LEFT_ENTRY[0], LEFT_ENTRY[1], 0.68, 1.76);
    const signs=spearEntranceSigns(this.reflections.environment('spear'));
    signs.brand.position.z=.027;
    plaqueMount.add(signs.brand);
    const innerReturn=mount(RIGHT_ENTRY[0],RIGHT_ENTRY[1],.47,1.73);
    innerReturn.add(signs.medallion);
    // The bottom roundel sits near shin height on the glass.
    // Set the shared decal plane just onto the street face of the fixed lite.
    signs.glassMarks.position.set(DOORS.x1+.23,.605,FRONT_Z+.004);
    this.group.add(signs.glassMarks);
    const controls=mount(RIGHT_ENTRY[0],RIGHT_ENTRY[1],.185,0);
    controls.add(entranceDoorControls(this.reflections.environment('spear')));
    for(const face of [LEFT_ENTRY,RIGHT_ENTRY]){
      const mountPoint=mount(face[1],face[2],.5,1.55);
      this._box(.18,.197,.011,steel,0,-.0985,.009,{parent:mountPoint,cast:false});
      const sign=signs.notice.clone();
      sign.position.z=.015;
      mountPoint.add(sign);
    }
    fitCanopyAddress(this.group,glassLeft,glassRight,y,tipZ,FRONT_Z,steel);
    // Separate address at the Howard corner of the podium.
    const cornerAddress = new THREE.Mesh(new THREE.PlaneGeometry(1.33,.665),
      new THREE.MeshPhongMaterial({map:textTexture('201','#e0dbd2',null,256,128,112,0),alphaTest:.42,shininess:24}));
    cornerAddress.position.set(SPEAR_PIERS[0],3.83+.3325,FRONT_Z+.736);
    cornerAddress.castShadow = true;
    this.group.add(cornerAddress);
  }

  /**
   * Every building around the corner on its real footprint and at its real height (OSM), each
   * dressed by kind; and beyond them, the rest of the neighbourhood from the bay view's data.
   * One mesh per look, the walls' UVs in metres so the windows come out the right size.
   */
  _buildings(street, bay) {
    // `win`: where the windows are in each tile, for the rooms behind them (interiorWindows.js).
    const looks = {
      spear: { w: 2.9, h: 4.46 },
      masonry: { tex: brickTexture(), w: 2.8, h: 2.8 },
      ribbon: { tex: ribbonTexture(), w: 3, h: 3.3, win: { size: [3, 3.3], rect: [0, 0.303, 1, 0.788], mull: [2, 1], pad: [0, 1.0, 0.6], seed: 2 } },
      precast: { tex: towerTexture('#cdc5b6', '#4a545e'), w: 12, h: 17.6, win: { cells: [4, 4], size: [3, 4.4], rect: [0.156, 0.219, 0.844, 0.75], mull: [2, 1], pad: [0.5, 1.0, 0.9], seed: 3 } },
      glass: { tex: curtainTexture(), w: 9, h: 12, win: { cells: [3, 4], size: [3, 3], rect: [0, 0.04, 1, 1], mull: [2, 1], pad: [0, 0.1, 0.4], lit: 0.55, seed: 4 } },
      brick: { tex: brickWindowsTexture(), w: 9, h: 12, win: { cells: [3, 4], size: [3, 3], rect: [0.258, 0.219, 0.75, 0.781], mull: [2, 1], pad: [0.7, 0.7, 0.6], seed: 5 } },
    };
    const walls = Object.fromEntries(Object.keys(looks).map((k) => [k, []]));
    const roofs = [];
    const soffits = [];
    const tower = { brick: walls.spear, glass: [] };
    const garden = { brick: [], glass: [], parapet: gardenWing.parapet, rows: 3 };
    const bbox = (ring) => {
      const xs = ring.map((p) => p[0]);
      const zs = ring.map((p) => p[1]);
      return { minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs), cx: xs.reduce((a, b) => a + b) / xs.length, cz: zs.reduce((a, b) => a + b) / zs.length };
    };
    const inside = (b, x, z) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ;
    const add = (look, ring, y0, y1, soffit = false) => {
      const L = looks[look];
      extrude(ring, y0, y1, L.w, L.h, walls[look], roofs, soffit ? soffits : null,
        look === 'spear' ? tower : null, L.win?.cells ?? (L.win ? [1, 1] : null));
    };
    const pierSkyline = HowardFrontage.buildPierSkyline(this.group, street?.buildings ?? [], bay?.buildings ?? [], toGame);
    if (street) {
      const own = bbox(street.own.p.map(toGame));
      const list = street.buildings.map((b) => ({ ...b, ring: b.p.map(toGame) })).map((b) => ({ ...b, box: bbox(b.ring) }));
      const parts = list.filter((b) => b.part);
      const skyline = HowardFrontage.buildSpearSkyline(this.group, list, looks.masonry.tex, {
        base: PODIUM_H, brick: this._spearBrick,
      });
      for (const b of list) {
        if (pierSkyline.has(b.p) || skyline.has(b.id) || HowardFrontage.models(b.id)) continue;
        // 201 Spear itself: its parts, from the ground floor's top up.
        if (inside({ ...own, minX: own.minX - 0.5, maxX: own.maxX + 0.5, minZ: own.minZ - 0.5, maxZ: own.maxZ + 0.5 }, b.box.cx, b.box.cz)) {
          if (b.id === gardenWing.id) {
            extrude(b.ring, PODIUM_H, gardenWing.height, looks.spear.w, looks.spear.h,
              walls.spear, roofs, soffits, garden);
          } else if (b.part) add('spear', b.ring, PODIUM_H, b.h, true);
          continue;
        }
        // An outline drawn over by its own parts: just the parts.
        if (!b.part && parts.some((p) => p !== b && inside(b.box, p.box.cx, p.box.cz))) continue;
        const name = b.name ?? '';
        const folger = b.id === folgerId;
        const warehouse = b.id === warehouseId; // the attached, lower Spear St wing
        if (folger || warehouse) {
          const drop = warehouse ? 1.18 : .72;
          add('masonry', b.ring, 0, b.h-drop);
          this._merged(() => {
            folgerRoof(this, b.ring, b.h, drop);
            // The mapped rings include their closing vertex. Select the street
            // faces by outward direction relative to the footprint centre.
            for (let i = 1; i < b.ring.length; i++) {
              let a = b.ring[i - 1], c = b.ring[i];
              const onSpear = Math.abs(c[0] - a[0]) > Math.abs(c[1] - a[1]);
              const streetFace = onSpear
                ? Math.max(a[1], c[1]) < b.box.minZ + 1
                : !warehouse && Math.max(a[0], c[0]) < b.box.minX + 2;
              if (!streetFace) continue;
              if (onSpear ? a[0] < c[0] : a[1] > c[1]) [a, c] = [c, a];
              folgerFront(this, a, c, b, warehouse ? 3 : onSpear ? 6 : 9, warehouse, onSpear);
            }
          });
          continue;
        }
        // The Rincon towers and their podium across Howard are white concrete bands.
        const rincon = /Rincon|MIRA/.test(name);
        const look = rincon ? 'ribbon' : /Steuart/.test(name) ? 'glass' : b.h >= 60 ? (b.id % 2 ? 'glass' : 'precast') : b.h >= 25 ? 'precast' : 'brick';
        add(look, b.ring, b.m ?? 0, b.h);
      }
    }
    // The skyline beyond, out to the edge of the haze.
    if (bay) {
      const oneMarket = HowardFrontage.buildOneMarket(this.group, bay.buildings, toGame, this.reflections, looks.masonry.tex);
      const hotel = HowardFrontage.buildWaterfrontHotel(this.group, bay.buildings, toGame, this.reflections, looks.masonry.tex);
      const far = [];
      for (const b of bay.buildings) {
        if (pierSkyline.has(b.p) || oneMarket.has(b) || hotel.has(b) || b.h < 15 || b.n === AUDIFFRED || b.n === AGRICULTURE_BUILDING) continue;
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
    for (const [k, arr] of Object.entries(walls)) {
      const mat = k === 'spear' ? this._spearBrick : new THREE.MeshStandardMaterial({ map: looks[k].tex, roughness: 0.82 });
      this._facadeMesh(arr, looks[k].win ? withInteriors(mat, looks[k].win) : mat);
    }
    this._facadeMesh(tower.glass, this._solarGlass);
    if (garden.brick.length) {
      this._facadeMesh(garden.brick, this._courtBrick);
      this._facadeMesh(garden.glass, this.reflections.glass('spearCourt', { color: '#191617', reflectivity: .18 }));
    }
    this._facadeMesh(roofs, new THREE.MeshStandardMaterial({ color: '#6f6c68', roughness: 0.95 }));
    this._facadeMesh(soffits, new THREE.MeshStandardMaterial({ color: '#c7bca9', roughness: 0.9 }), false);
  }

  _street() {
    const Z = 300;
    // Concrete sidewalks everywhere, the streets laid over them.
    this._sidewalks(Z);
    const roadMaterial = (w, d, spear = false) => {
      const map = asphaltTexture(spear ? 'x' : 'z');
      map.repeat.set(spear ? w / 10 : 1, spear ? 1 : d / w);
      return new THREE.MeshStandardMaterial({ map, roughness: .95, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    };
    const road = (w,d,x,z,y,spear) => this._flat(w,d,roadMaterial(w,d,spear),x,z,y);
    const sw = SPEAR.far - SPEAR.near;
    const sz = (SPEAR.near + SPEAR.far) / 2;
    road(HOWARD.far + Z, sw, (HOWARD.far - Z) / 2, sz, ROAD_Y + 0.002, true);
    // Match the two parking strips to the sloping granite gutters.
    // Keep the stop, ramps, painted lanes and the road beyond the walk
    // on the original plane. Preserve the asphalt UVs across the joins.
    const width = Z - HOWARD.near;
    const asphalt = roadMaterial(width,sw,true);
    asphalt.vertexColors = true;
    const [start] = spearFrontage;
    const stations = [HOWARD.near, start, start+1.2, WALK.east-1.2, WALK.east, Z];
    // Metres in from each curb, height above the road, aggregate tone.
    // The dark saw cut sits just outside the concrete pan.
    const shoulder = [[0,.002,1],[.44,.003,.46],[.465,.008,.61],
      [.56,.009,.83],[1.65,.005,.94],[2.22,.002,1]];
    // The cold joint along the parking bay stops before the crosswalk.
    // Keep the stripe and green lane on the uninterrupted road plane.
    const parking = [...shoulder.slice(0,-1),[2.09,.004,.92],[2.12,.002,.56],
      [2.145,.002,.64],[2.17,.003,.89],shoulder.at(-1)];
    const section = [...shoulder,...parking.reverse().map(([d,y,t])=>[sw-d,y,t])];
    const bed = new THREE.PlaneGeometry(width,sw,stations.length-1,section.length-1);
    const { position, uv } = bed.attributes;
    const tones = [];
    for (const [j,[d,h,tone]] of section.entries()) {
      for (const [i,x] of stations.entries()) {
        const k = j*stations.length+i;
        const full = x>start && x<WALK.east;
        const shade = full ? tone : 1;
        position.setXYZ(k,x,ROAD_Y+(full?h:.002),SPEAR.near+d);
        uv.setXY(k,(x-HOWARD.near)/width,1-d/sw);
        tones.push(shade,shade,shade);
      }
    }
    bed.setAttribute('color',new THREE.Float32BufferAttribute(tones,3));
    bed.computeVertexNormals();
    const pavement = new THREE.Mesh(bed,asphalt);
    pavement.name='Spear road and parking strips';
    pavement.receiveShadow=true;
    this.group.add(pavement);
    const howardWidth = HOWARD.near - HOWARD.far;
    const howard = roadMaterial(howardWidth, Z - HOWARD_JOIN);
    this._flat(howardWidth, Z - HOWARD_JOIN, howard, (HOWARD.near + HOWARD.far) / 2,
      (Z + HOWARD_JOIN) / 2, ROAD_Y + 0.003);
    this._curbs(Z);
    // Paint: collected as [x, z, w, d] and drawn as one instanced mesh per colour.
    const white = [];
    const yellow = [];
    // Spear's centreline, bike lane and parking lines.
    // End the green lane and the dividers at the stop bars. The old
    // fixed offsets carried them through the outer crosswalk stripes.
    const stops = LANES.filter(lane => lane.axis === 'x').map(lane => lane.stop);
    for (const [x0, x1] of [[-Z, Math.min(...stops)], [Math.max(...stops), Z]]) {
      for (const z of [20.9, 21.1]) yellow.push([(x0 + x1) / 2, z, x1 - x0, 0.11]);
      for (const z of [17.4, 24.6, 26.4, 27.6]) white.push([(x0 + x1) / 2, z, x1 - x0, 0.12]);
      // Carry the aggregate through the painted strip between the lane lines.
      this._cyclePaint(x1 - x0, 1.68, (x0 + x1) / 2, 25.5);
    }
    // Howard: a double yellow, a dashed line between the northbound lanes, the green bike track
    // behind its concrete island on the far side.
    for (const [z0, z1] of [[HOWARD_ISLAND.from, HOWARD_ISLAND.to], [HOWARD_ISLAND.resume, Z]]) {
      for (const x of [HOWARD.yellow + 0.1, HOWARD.yellow - 0.1]) yellow.push([x, (z0 + z1) / 2, 0.11, z1 - z0]);
      for (const x of [-19.0, -29.6]) white.push([x, (z0 + z1) / 2, 0.12, z1 - z0]);
      this._howardCycleTrack(z0, z1);
    }
    for (let z = HOWARD_JOIN; z < Z; z += 9) {
      if (z + 3 < HOWARD_ISLAND.to || z > HOWARD_ISLAND.resume) white.push([-26.3, z + 1.5, 0.12, 3]);
    }
    // Centre the continental stripes between the two concrete gutters.
    // Leave the same clearance at both ramp toes on each crossing.
    for (const [ax, c, , a0, a1] of RAMPS) {
      const acrossSpear = ax === 'x';
      if (c !== (acrossSpear ? SPEAR.near : HOWARD.far)) continue;
      const mid = (a0 + a1) / 2;
      const span = (acrossSpear ? SPEAR.far : HOWARD.near) - c;
      const count = Math.round(span) - 1;
      for (let i = 0; i < count; i++) {
        const u = c + (span - count + 1) / 2 + i;
        white.push(acrossSpear ? [mid, u, 3.4, .5] : [u, mid, .5, 3.4]);
      }
    }
    for (const lane of LANES.filter(lane => lane.axis === 'x')) white.push([lane.stop, lane.c, 0.4, 3.6]);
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
    this._barricade((HOWARD.near + -15.4) / 2, WALK.north + 0.6, -15.4 - HOWARD.near);
    this._barricade((HOWARD.farWall + HOWARD.far) / 2, WALK.north + 0.6, HOWARD.far - HOWARD.farWall);
    this._barricade(CORNER_X + 0.3, (BACK_Z + -25.7) / 2, BACK_Z - -25.7, true); // the alley

    // Continue the same lane wear across the Howard join. SurfaceBatch
    // uses world (x,-z) instead of the foreground plane's unit UVs.
    const surface = howard.map.clone();
    surface.repeat.setScalar(1 / howardWidth);
    surface.offset.set(-HOWARD.far / howardWidth, Z / howardWidth);
    return surface;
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
      const [v0, v1] = [c, c + side * RAMP_D].sort((a, b) => a - b);
      const span = [a0 - RAMP_FLARE, a1 + RAMP_FLARE];
      return ax === 'x' ? [...span, v0, v1] : [v0, v1, ...span];
    });
    for (const {x, z, cx, cz} of RETURNS) {
      notches.push([Math.min(x,cx), Math.max(x,cx), Math.min(z,cz), Math.max(z,cz)]);
    }
    // The west end of this original block now carries the Mission roadbed.
    notches.push([-235,-201,HOWARD_JOIN,SPEAR.near]);
    const concrete = { pos: [], uv: [], mat };
    const granite = { pos: [], uv: [], mat: frontageGranite() };
    // Keep the original header and the granite in the courtyard.
    const left=SPEAR_PIERS[1], right=SPEAR_PIERS[4], curb=SPEAR.near-CURB_W;
    const fieldStart=FRONT_Z+apronDepth+drainWidth+headerDepth;
    // Stop at the Howard ramp flare and the existing east barricade.
    // Split the garden walk between pairs of trees for independent LODs.
    const [corner,end]=spearFrontage;
    notches.push([corner,end,fieldStart,curb]);
    const treeBay=(a,b,wells)=>spearSetts(this.group,granite.mat,a,b,fieldStart,curb,
      {wells,z:wellZ,east:EAST_X,anchor:left});
    treeBay(corner,left,[cornerWell]);
    let a=right;
    for(let i=0;i<gardenWells.length;i+=2){
      const b=i+2<gardenWells.length ? (gardenWells[i+1]+gardenWells[i+2])/2 : end;
      treeBay(a,b,gardenWells.slice(i,i+2));
      a=b;
    }
    spearSetts(this.group,granite.mat,left,right,fieldStart,curb);
    const edging=new THREE.MeshStandardMaterial({
      map:stoneTexture(new URL('./textures/transit-concrete.webp',import.meta.url)),
      color:0xd1d4d7,roughness:.82,vertexColors:true
    });
    edging.onBeforeCompile=granite.mat.onBeforeCompile;
    // Turn the same sloping gutter profile down Howard. Local +x
    // becomes world +z, with the sidewalk side reversed.
    const howardCurbs = new THREE.Group();
    howardCurbs.rotation.y = -Math.PI / 2;
    for (const {axis,street,side,span:[a,b]} of frontageCurbs) {
      if (axis === 'z') {
        spearCurb(howardCurbs,edging,a,b,-street,CURB_W,ROAD_Y,'Howard frontage curb',-side);
      } else if (a === WALK.west) {
        spearCurb(this.group,edging,a,b,street,CURB_W,ROAD_Y,'Spear west curb',side);
      } else if (street === SPEAR.far) {
        spearCurb(this.group,edging,a,b,street,CURB_W,ROAD_Y,'Spear warehouse curb',side);
        notches.push([a,b,street+CURB_W,SPEAR.farWall]);
        warehouseWalk(this.group,edging,a,b,street+CURB_W,SPEAR.farWall);
      } else {
        // Keep the joints registered with the entrance paving.
        spearCurb(this.group,edging,a,left,street,CURB_W,ROAD_Y,'Spear corner curb');
        spearCurb(this.group,edging,left,right,street,CURB_W,ROAD_Y);
        spearCurb(this.group,edging,right,b,street,CURB_W,ROAD_Y,'Spear garden curb');
      }
    }
    this.group.add(howardCurbs);
    const block = (x0, x1, z0, z1) => {
      // Cut the block into a grid at every notch edge; keep the cells outside the notches.
      const xs = [x0, x1];
      const zs = [z0, z1];
      for (const x of [CORNER_X, EAST_X, WALK.east]) if (x > x0 && x < x1) xs.push(x);
      for (const z of [BACK_Z, FRONT_Z]) if (z > z0 && z < z1) zs.push(z);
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
          const frontage = mx > HOWARD.near && mx < EAST_X && mz > BACK_Z && mz < SPEAR.near && (mx < CORNER_X || mz > FRONT_Z);
          // Carry the straight granite field into the courtyard shown in
          // The East Cut photo. Keep the sidewalk and curb on the same grade.
          const court = mx > EAST_X && mx < WALK.east && mz > BACK_Z && mz < SPEAR.near;
          const { pos, uv } = frontage || court ? granite : concrete;
          for (const [x, z] of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) {
            pos.push(x, -0.003, z); // a hair below the floors laid at 0 (lobby, café)
            // The long axes of the setts run down each sidewalk, then turn the corner.
            if (frontage && mz < FRONT_Z) uv.push(z, x);
            else if (frontage || court) {
              // Start a full row at the header. The map contains six setts
              // across and twelve staggered rows per 1.2 m repeat.
              uv.push((x-SPEAR_PIERS[1])*.2/settWidth, fieldStart-z);
            } else uv.push(x, -z);
          }
        }
    };
    const w = CURB_W;
    block(-Z, HOWARD.far - w, HOWARD_JOIN, SPEAR.near - w);
    block(HOWARD.near + w, Z, HOWARD_JOIN, SPEAR.near - w);
    block(-Z, HOWARD.far - w, SPEAR.far + w, Z);
    block(HOWARD.near + w, Z, SPEAR.far + w, Z);
    for (const { pos, uv, mat } of [concrete, granite]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.computeVertexNormals();
      const m = new THREE.Mesh(geo, mat);
      m.receiveShadow = true;
      this.group.add(m);
    }
  }

  _cyclePaint(width, length, x, z) {
    const map = asphaltTexture();
    map.repeat.set(width / 5, length / 5);
    const paint = new THREE.MeshStandardMaterial({
      map, color: '#8bd3a1', roughness: .93, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    });
    // Asphalt texture is already dark. Tint it in linear space.
    paint.color.multiplyScalar(3.5);
    this._flat(width, length, paint, x, z, ROAD_Y + .005);
  }

  _howardCycleTrack(from, to) {
    const { x, radius } = HOWARD_ISLAND;
    // The paint ends at the inside edge of the gutter. Leave a strip of
    // asphalt beside the divider and carry the aggregate through the green.
    const edge = HOWARD.far + .44;
    const width = x - radius - .08 - edge, length = to - from;
    this._cyclePaint(width, length, edge + width / 2, (from + to) / 2);

    const concrete = new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp', import.meta.url).href);
    concrete.colorSpace = THREE.SRGBColorSpace;
    concrete.wrapS = concrete.wrapT = THREE.RepeatWrapping;
    concrete.repeat.set(.32, .32);
    const finish = new THREE.MeshStandardMaterial({ map: concrete, roughness: .88, vertexColors: true });
    howardDivider(this.group, finish, x, radius, from, to, ROAD_Y);
  }

  /** Granite curbs a curb's height above the road, a concrete gutter, and the curb ramps. */
  _curbs(Z) {
    const granite = new THREE.MeshStandardMaterial({ color: '#a9a69f', roughness: 0.72 });
    const gutter = new THREE.MeshStandardMaterial({ color: '#8d8a84', roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
    const returns = [], gutters = [];
    // Longitudinal strips in the existing curb and gutter batches.
    const band = (out, axis, a, b, v0, y0, v1, y1) => {
      const p = (u, y, v) => axis === 'x' ? [u, y, v] : [v, y, u];
      const start = p(a, y0, v0), end = p(b, y1, v1);
      out.push(...start, ...p(a, y1, v1), ...end, ...start, ...end, ...p(b, y0, v0));
    };
    // Each curb line: [axis, line, sidewalk side, from, to].
    const r = RETURN_RADIUS;
    const lines = [
      ['x', SPEAR.near, -1, -Z, HOWARD.far - r], ['x', SPEAR.near, -1, HOWARD.near + r, Z],
      ['x', SPEAR.far, 1, -Z, HOWARD.far - r], ['x', SPEAR.far, 1, HOWARD.near + r, Z],
      ['z', HOWARD.near, 1, HOWARD_JOIN, SPEAR.near - r], ['z', HOWARD.near, 1, SPEAR.far + r, Z],
      ['z', HOWARD.far, -1, HOWARD_JOIN, SPEAR.near - r], ['z', HOWARD.far, -1, SPEAR.far + r, Z],
    ];
    for (const [ax, c, side, a, b] of lines) {
      // Split around the ramps on this line.
      const cuts = RAMPS.filter((r) => r[0] === ax && r[1] === c).map((r) => [r[3] - RAMP_FLARE, r[4] + RAMP_FLARE]);
      const [l,h] = frontageCurbs.find(f => f.axis === ax && f.street === c &&
        f.span[0] < b && f.span[1] > a).span;
      cuts.push([l,h]);
      let from = a;
      const spans = [];
      for (const [r0,r1] of cuts.sort((p,q) => p[0]-q[0])) {
        if (r1 <= a || r0 >= b) continue;
        spans.push([from,r0]);
        from = r1;
      }
      spans.push([from,b]);
      for (const [u0, u1] of spans) {
        if (u1 - u0 < 0.01) continue;
        // Carry the eased granite nose along both axes to the corner returns.
        const lip = c + side * .025;
        band(returns, ax, u0, u1, c, ROAD_Y, c, -.025);
        band(returns, ax, u0, u1, c, -.025, lip, 0);
        band(returns, ax, u0, u1, lip, 0, c + side * CURB_W, 0);
      }
      // The granite includes its own gutter. Keep the concrete pan
      // through the ramp mouths and along the distant continuation.
      for (const [start,end] of [[a,l],[h,b]]) {
        if (end > start) band(gutters, ax, start, end, c, ROAD_Y+.004, c-side*.44, ROAD_Y+.009);
      }
    }
    // Ramps: a slope from the sidewalk down to the road, closed at the sides, a yellow tactile
    // pad at the bottom.
    const rampMat = new THREE.MeshStandardMaterial({ color: '#b9b6af', roughness: 0.9, side: THREE.DoubleSide });
    const padMat = warningMaterial();
    const P = (ax, u, y, v) => (ax === 'x' ? [u, y, v] : [v, y, u]);
    const pos = [];
    for (const {cx, cz, sx, sz} of RETURNS) {
      const point = (i, radius, y) => {
        const a = i * Math.PI / 24;
        return [cx - sx * radius * Math.cos(a), y, cz - sz * radius * Math.sin(a)];
      };
      for (let i = 0; i < 12; i++) {
        const strip = (out, inner, y0, outer, y1) => {
          const a = point(i, inner, y0), b = point(i+1, inner, y0);
          const c = point(i+1, outer, y1), d = point(i, outer, y1);
          out.push(...a, ...b, ...c, ...a, ...c, ...d);
        };
        pos.push(cx, 0, cz, ...point(i, r - CURB_W, 0), ...point(i+1, r - CURB_W, 0));
        strip(returns, r - CURB_W, 0, r - .025, 0);
        strip(returns, r - .025, 0, r, -.025);
        strip(returns, r, -.025, r, ROAD_Y);
        strip(gutters, r, ROAD_Y + .004, r + .44, ROAD_Y + .009);
      }
    }
    for (const [data, mat] of [[returns, granite], [gutters, gutter]]) {
      mat.side = THREE.DoubleSide;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
    const pad = [];
    const padUv = [];
    for (const [ax, c, side, a0, a1] of RAMPS) {
      const top = c + side * RAMP_D;
      const q = (arr, pts) => [0, 1, 2, 0, 2, 3].forEach((i) => arr.push(...pts[i]));
      q(pos, [P(ax, a0, ROAD_Y, c), P(ax, a1, ROAD_Y, c), P(ax, a1, 0, top), P(ax, a0, 0, top)]);
      for (const [u, end] of [[a0, a0 - RAMP_FLARE], [a1, a1 + RAMP_FLARE]]) {
        const toe = P(ax, u, ROAD_Y, c), landing = P(ax, u, 0, top), lip = P(ax, end, 0, c);
        pos.push(...toe, ...landing, ...lip);
        pos.push(...lip, ...landing, ...P(ax, end, 0, top));
        pos.push(...toe, ...lip, ...P(ax, end, ROAD_Y, c));
      }
      // The pad: the lowest 0.6 m of the slope.
      const pv = c + side * 0.6;
      const py = ROAD_Y * (1 - 0.6 / RAMP_D);
      const lipY = ROAD_Y * (1 - 0.05 / RAMP_D) + 0.002;
      q(pad, [P(ax, a0 + 0.1, lipY, c + side * 0.05), P(ax, a1 - 0.1, lipY, c + side * 0.05), P(ax, a1 - 0.1, py + 0.002, pv), P(ax, a0 + 0.1, py + 0.002, pv)]);
      const n = Math.round((a1 - a0 - 0.2) / .6);
      [[0, 0], [n, 0], [n, 1], [0, 0], [n, 1], [0, 1]].forEach((t) => padUv.push(...t));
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

  /** SPRO at Spear and Howard. Both street doors connect to the existing walkable café. */
  _cafe(chair) {
    const C = CAFE, D = CAFE_DOOR, R = RADIUS;
    new SproCafe(this, C, CAFE_FRAME, D, chair).build();
    // Walking in: the café's floor and the doorway; the camera can follow you in.
    this.rects.push(
      { minX: SPRO_ENTRY.x0 + R, maxX: SPRO_ENTRY.x1 - R, minZ: FRONT_Z - 0.6, maxZ: FRONT_Z + 0.6 },
      { minX: C.minX + 0.1 + R, maxX: C.maxX - R, minZ: C.minZ + R, maxZ: C.maxZ - 0.1 - R },
      { minX: CORNER_X - 0.6, maxX: CORNER_X + 0.6, minZ: D.z0 + R, maxZ: D.z1 - R }
    );
    this.camRects.push(
      { minX: SPRO_ENTRY.x0 + 0.05, maxX: SPRO_ENTRY.x1 - 0.05, minZ: FRONT_Z - 0.6, maxZ: FRONT_Z + 0.7, top: 2.40 },
      { minX: C.minX + 0.05, maxX: C.maxX - 0.05, minZ: C.minZ + 0.05, maxZ: C.maxZ - 0.1, top: C.h - 0.2 },
      { minX: CORNER_X - 0.6, maxX: CORNER_X + 0.6, minZ: D.z0 + 0.05, maxZ: D.z1 - 0.05, top: 2.35 }
    );
    this.spots.push({ id: 'order', label: 'Order a coffee', ...SPRO_REGISTER, r: 0.9, act: () => this._order() });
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
    this.game.hud.message(CAFE_ZONE.name, `One ${d.replace(/^an? /, '')} for you. The barista spells your name almost right.`, 2.8);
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
    const wood = [], crowns = [];
    const cafeBoughs=[], cafeDistantBoughs=[];
    const ficusWood = [], ficusLeaves = [], ficusColors = [];
    const hangingSprays = { matrices: [], colors: [] };
    const pollards = new PollardedPlanes();
    const howard = new HowardPlanes();
    const colors = [];
    const rnd = mulberry(7);
    const up = new THREE.Vector3(0, 1, 0);
    const limb = (branches, a, b, radius) => {
      const direction = b.clone().sub(a);
      const scale = new THREE.Vector3(radius, direction.length(), radius);
      branches.push(new THREE.Matrix4().compose(a.clone().lerp(b, 0.5),
        new THREE.Quaternion().setFromUnitVectors(up, direction.normalize()), scale));
    };
    const entranceTrees = new EntranceTrees(mulberry(201));
    for (const [x, z, kind, side] of list) {
      const radius = courtPlane(x,kind) ? .29 : kind === 'entrancePlane' ? (side === 'right' ? 0.30 : 0.24) : kind === 'steuartBroadleaf' ? .29 : .2;
      this.colliders.push({ minX: x - radius, maxX: x + radius, minZ: z - radius, maxZ: z + radius, name: 'tree' });
      if (kind === 'londonPlane' || kind === 'pohutukawa') {
        const random=mulberry(1729+Math.round(x*17+z*31));
        addSteuartStreetTree(x,z,kind,random,wood,crowns,colors,limb);
        continue;
      }
      if (kind === 'ficus' || kind === 'steuartBroadleaf') {
        const random = mulberry(808 + Math.round(x));
        const scale = kind === 'steuartBroadleaf'
          ? new THREE.Vector3(1.32 + random()*.27, 1.46 + random()*.18, 1.14)
          : undefined;
        const spearFicus = kind==='ficus' && z===SPEAR.far+.9;
        addPrunedFicus(x, z, random, spearFicus ? ficusWood : wood, spearFicus ? ficusLeaves : crowns,
          spearFicus ? ficusColors : colors, limb, scale, spearFicus, hangingSprays);
        continue;
      }
      if (kind === 'entrancePlane') {
        const tree = entranceTrees.create(side, mulberry(side === 'right' ? 201 : 208));
        tree.position.set(x, 0, z);
        this.group.add(tree);
        continue;
      }
      if (kind === 'pollarded') {
        pollards.add(x,z,rnd,mulberry(196662083+Math.round(x)),limb);
        continue;
      }
      const frontage = x > HOWARD.near && x <= EAST_X && z < SPEAR.near && z >= BACK_Z;
      const crownHeight = frontage ? 10.5 + rnd() * 3.2 : 0;
      const lean = (rnd() - 0.5) * 0.7;
      const fork = new THREE.Vector3(x + (rnd() - 0.5) * 0.35, 3.0 + rnd(), z);
      const leader = fork.clone().add(new THREE.Vector3(lean, crownHeight * 0.46, -lean * 0.55));
      const plane=kind==='howardPlane' ? howard.stem(x,z,x>HOWARD.near,frontage,fork,
        frontage ? leader : null,mulberry(2701+Math.round(31*x+11*z))) : null;
      if(!plane){
        limb(wood, new THREE.Vector3(x, 0, z), fork, frontage ? 0.23 : 0.19);
        if (frontage) limb(wood, fork, leader, 0.15);
      }
      // Only the two near Howard planes enter the café window reflection.
      const cafeTwigs=x===HOWARD.near+.75 && (z===.5 || z===-6)
        ? mulberry(752+Math.round(z*2)) : null;
      if(cafeTwigs && z===.5) addCafeWindowFork(fork,leader,cafeBoughs,limb);
      const start = rnd() * Math.PI;
      const count = 7;
      for (let i = 0; i < count; i++) {
        const angle = start + i * Math.PI * 2 / count + rnd() * 0.6;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const spread = 2.2 * (0.50 + rnd() * 0.50);
        const origin = frontage ? fork.clone().lerp(leader, i / count) : fork;
        const elbow = origin.clone().add(new THREE.Vector3(dx * spread * 0.65, 0.8 + rnd(), dz * spread * 0.65));
        const tip = new THREE.Vector3(x + dx * spread, frontage ? crownHeight - 3 + i * 0.43 + rnd()
          : fork.y + 3.3 + rnd() * 1.4, z + dz * spread);
        if(plane && !cafeTwigs){
          howard.bough(plane,origin,elbow,tip,dz,wood,limb);
        }else{
          if(cafeTwigs) addHowardBough(origin,elbow,tip,cafeTwigs,cafeBoughs,limb);
          const scaffold=cafeTwigs ? cafeDistantBoughs : wood;
          limb(scaffold,origin,elbow,frontage ? .112 : .089);
          limb(scaffold,elbow,tip,.058);
        }
        if(plane && i%3!==1)howard.spray(plane,elbow,tip,crowns,colors);
        const radius = 1.85 + rnd() * 0.45;
        for (let layer = 0; layer < 3; layer++) {
          const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - 0.5) * 0.8, angle + layer * Math.PI / 3, (rnd() - 0.5) * 0.6, 'YXZ'));
          const tint=new THREE.Color().setHSL(.222,.31+rnd()*.08,.37+rnd()*.09,THREE.SRGBColorSpace);
          const size=plane ? radius*(.42+.26*plane.random()) : radius;
          const center=plane ? tip.clone().lerp(elbow,.26*layer) : tip;
          if(plane)tint.offsetHSL(-.045*plane.random(),-.02,.07+.10*plane.random());
          crowns.push(new THREE.Matrix4().compose(center,rot,new THREE.Vector3(2*size,1.65*size,1)));
          colors.push(tint);
        }
      }
    }
    const batch = (geo, mat, matrices, tint) => {
      const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
      matrices.forEach((m, i) => {
        mesh.setMatrixAt(i, m);
        if (tint) mesh.setColorAt(i, tint[i]);
      });
      mesh.castShadow = mesh.receiveShadow = true;
      this.group.add(mesh);
      return mesh;
    };
    const branchSection=new THREE.CylinderGeometry(.65,1,1,7);
    const branchWood=new THREE.MeshStandardMaterial({color:'#837565',roughness:.98});
    batch(branchSection,branchWood,wood);
    if(cafeBoughs.length){
      const lod=new THREE.LOD();
      lod.name='SPRO Howard plane branches';
      lod.position.set(HOWARD.near+.75,4.5,-2.75);
      for(const [matrices,distance] of [[cafeBoughs,0],[cafeDistantBoughs,27]]){
        const mesh=batch(branchSection,branchWood,matrices);
        mesh.position.copy(lod.position).multiplyScalar(-1);
        lod.addLevel(mesh,distance,.12);
      }
      this.group.add(lod);
    }
    if(ficusWood.length){
      const bark=entranceTrees.bark.clone();
      // The clipped trees opposite the entrance have pale smooth leaders.
      bark.bumpScale=.0015;
      bark.emissive.set('#81796c');bark.emissiveIntensity=.32;
      batch(new THREE.CylinderGeometry(.68,1,1,8),bark,ficusWood);
    }
    pollards.finish(this.group,entranceTrees.bark,batch);
    howard.finish(this.group,entranceTrees.bark);
    // Small groups of leaves build a broken silhouette and let daylight through.
    // All the trees share one alpha-tested texture and one foliage draw call.
    const [leaf, brush] = canvas(192);
    for (let cluster = 0; cluster < 60; cluster++) {
      const angle = rnd() * 2 * Math.PI, r = Math.sqrt(rnd()) * 73;
      const cx = 96 + Math.cos(angle) * r, cy = 96 + Math.sin(angle) * r;
      for (let i = 0; i < 46; i++) {
        const a = rnd() * Math.PI * 2, offset = Math.sqrt(rnd()) * 19;
        const light = Math.round(152 + rnd() * 90 - (cy - 96) * 0.36);
        brush.fillStyle = 'rgb(' + light + ',' + light + ',' + light + ')';
        brush.beginPath();
        brush.ellipse(cx + Math.cos(a) * offset, cy + Math.sin(a) * offset, 2 + rnd() * 2.6, 1.4 + rnd(), a, 0, 2 * Math.PI);
        brush.fill();
      }
    }
    const leafCard = new THREE.PlaneGeometry();
    const leafMaterial = new THREE.MeshLambertMaterial({ map: tex(leaf, false),
      side: THREE.DoubleSide, emissive: '#263019', emissiveIntensity: 0.40, alphaTest: 0.39 });
    batch(leafCard,leafMaterial,crowns,colors);
    if (hangingSprays.matrices.length) {
      const sprays = leafMaterial.clone();
      sprays.map = new THREE.TextureLoader().load(new URL('./textures/steuart-hanging-leaves.webp',import.meta.url).href);
      sprays.map.colorSpace = THREE.SRGBColorSpace;
      sprays.map.anisotropy = 4;
      sprays.alphaTest = .32;
      batch(leafCard,sprays,hangingSprays.matrices,hangingSprays.colors);
    }
    if(ficusLeaves.length){
      const sunlit=leafMaterial.clone();
      // IMG_0212 resolves narrow pointed leaves, with darker pockets below
      // the clipped top. Use the existing spray instances for this row.
      sunlit.map=new THREE.TextureLoader().load(new URL('./textures/spear-ficus-spray.webp',import.meta.url).href);
      sunlit.map.colorSpace=THREE.SRGBColorSpace;sunlit.map.anisotropy=4;
      // The high, clipped sprays catch sky above the opposite sidewalk.
      // Preserve the leaf texture and individual spray tint through self-shadow.
      sunlit.onBeforeCompile=shader=>{
        shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',
          `#include <lights_fragment_end>
           reflectedLight.indirectDiffuse += diffuseColor.rgb * (.19 + .40 * smoothstep(.15,.92,vMapUv.y));`);
      };
      batch(leafCard,sunlit,ficusLeaves,ficusColors);
    }
    // Along 201 Spear the tree wells are circular cast iron set flush into
    // the paving. Other frontages retain their square wells.
    const grate = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide });
    const entrance = list.filter(([, , kind]) => kind === 'entrancePlane');
    this.group.add(entranceTreeWells(entrance,this.reflections.environment('spear')));
    const otherTrees = list.filter(([x, , kind]) => kind !== 'entrancePlane' && kind !== 'howardPlane' && !courtPlane(x,kind));
    for (const round of [true, false]) {
      const wells = otherTrees.filter(([x, z]) => (x > HOWARD.near && x <= EAST_X && z < SPEAR.near && z >= BACK_Z) === round);
      if (!wells.length) continue;
      // Share the open casting across each row. Keep the existing footprints
      // and use fewer radial divisions on the long runs of street trees.
      const mesh = new THREE.InstancedMesh(treeWellCasting(round, false, 48), grate, wells.length);
      mesh.name = round ? 'Round street grates' : 'Square street grates';
      wells.forEach(([x,z], i) => {
        // Raised corner slabs can otherwise bury the recessed ironwork.
        // Beyond the mapped walking surfaces the tree beds sit at datum.
        const y = this.groundAt(x,z);
        mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y === -.17 ? 0 : y, z));
      });
      mesh.receiveShadow = true;
      this.group.add(mesh);
    }
  }

  _streetFurniture(street) {
    const g = this.group;
    // Trees, where Street View has them.
    const trees = [];
    for (const x of [cornerWell, outerWells[0], ...entranceWells, outerWells[1], ...gardenWells]) {
      const side = x === entranceWells[0] ? 'left' : x === entranceWells[1] ? 'right' : null;
      trees.push([x, wellZ, side ? 'entrancePlane' : 'plane', side]);
    }
    for (const x of [-12, -5, 2, 9, 16, 23, 30, 37, 44, 51]) trees.push([x, SPEAR.far + 0.9, 'ficus']);
    for (const z of [-24, -17.5, -6, 0.5]) trees.push([HOWARD.near + 0.75, z, 'howardPlane']);
    for (const z of [-24, -17, -10, -3]) trees.push([HOWARD.far - 0.8, z, 'howardPlane']);
    // Street survey points for the Steuart corners and the triangular waterfront block.
    for (const point of street?.points ?? []) {
      if (point.natural !== 'tree' || point.leaf_type !== 'broadleaved') continue;
      const [x, z] = toGame(point.at);
      if (x > -85 && x < 70 && z < -65 && z > this.frontage.shore(x) + 2) trees.push([x, z, 'plane']);
    }
    // Two curbside trees frame the Griffon canopy in the hotel's Steuart photo.
    trees.push(...griffonTrees);
    trees.push(...steuartStreetTrees);
    // In Dead.rabbit's April 2021 court view the pruned trees stand in front
    // of the greener building-side canopy. Positions and heights are estimates.
    for (const x of [-390,-378,-366,-354,-342,-331,-320,-309,-296,-282,-270,-258]) {
      trees.push([x,-102.1+(x+390)*.020,'pollarded']);
    }
    for (const x of [-393,-383,-373,-362,-352,-342,-333,-323,-313,-303,-290,-280,-271,-262,-252]) {
      trees.push([x,-86.7+(x+390)*.020,'steuartBroadleaf']);
    }
    trees.push([-247.1,-82.3,'steuartBroadleaf']);
    this._trees(trees);
    // In the lobby photograph the bikes sit southeast of the forked plane tree.
    const curbEnvironment = this.reflections.environment('spear');
    addBicycleParking(g,this.colliders,10.38,SPEAR.near-.70,curbEnvironment);
    addParkedScooters(g,this.colliders,curbEnvironment);
    const curbPost=spearCurbPost(curbEnvironment);
    curbPost.position.set(curbPostSite[0],0,curbPostSite[1]);
    g.add(curbPost);
    const post=curbPost.position;
    this.colliders.push({name:curbPost.name,minX:post.x-.075,maxX:post.x+.075,
      minZ:post.z-.075,maxZ:post.z+.075,top:.902});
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
    for (const x of spearLights) light(x, SPEAR.near - 0.5, 0, 1);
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
    hyd.position.set(hydrantSite[0], 0, hydrantSite[1]);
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
    const mast = (x, z, arms, height = 7) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, height, 12), pole);
      p.position.set(x, height / 2, z);
      p.castShadow = true;
      g.add(p);
      this.colliders.push({ minX: x - 0.2, maxX: x + 0.2, minZ: z - 0.2, maxZ: z + 0.2, name: 'pole' });
      for (const { dx, dz, len, heads, streetName } of arms) {
        const atHeight = t => 5.28 + 1.25 * (1 - (1 - t) ** 2);
        const path = new THREE.QuadraticBezierCurve3(new THREE.Vector3(x, atHeight(0), z),
          new THREE.Vector3(x + dx * len / 2, atHeight(1), z + dz * len / 2),
          new THREE.Vector3(x + dx * len, atHeight(1), z + dz * len));
        const arm = new THREE.Mesh(new THREE.TubeGeometry(path, 12, 0.067, 8, false), pole);
        arm.castShadow = true; g.add(arm);
        for (const [at, fx, fz, ph] of heads) head(x + dx * at, atHeight(at / len), z + dz * at, fx, fz, ph);
        if (len >= 9) {
          const bladeX = x + dx * len * 0.52, bladeZ = z + dz * len * 0.52;
          const street = blade(textTexture(streetName ?? (dz ? 'Howard' : 'Spear'), '#ffffff', '#24684b', 512, 112, 76, 2), streetName === 'Embarcadero' ? 2.4 : 1.64, 0.36);
          street.rotation.y = Math.atan2(dz, dx);
          street.position.set(bladeX, atHeight(0.52) - 0.24, bladeZ);
          g.add(street);
        }
      }
      // A pedestal head at eye level too, for the cross street.
    };
    // Our corner: an arm over Spear for traffic coming from the west, one over Howard's
    // southbound lane.
    const cx = HOWARD.near + 0.55;
    const cz = SPEAR.near - 0.55;
    mast(cx, cz, [
      { dx: 0, dz: 1, len: 9, heads: [[19.2 - cz, -1, 0, 'S'], [22.8 - cz, 1, 0, 'S']] },
      { dx: -1, dz: 0, len: 5, heads: [[cx - -20.8, 0, 1, 'H']] },
    ]);
    // The north-west corner: an arm over Howard's northbound lanes.
    const nx = HOWARD.far - 0.55;
    const nz = SPEAR.far + 0.55;
    mast(nx, nz, [{ dx: 1, dz: 0, len: 10, heads: [[-24.65 - nx, 0, -1, 'H'], [-27.95 - nx, 0, -1, 'H']] }]);
    head(nx + 0.22, 4.8, nz, 1, 0, 'S');
    for (const { x, z, direction, streetName } of HOWARD_CROSSINGS) {
      const dx = x < -24 ? 1 : -1;
      mast(x, z, [{ dx, dz: 0, len: 9, streetName, heads: [[6.9, 0, direction, 'H']] }]);
      head(x, 4.65, z, dx, 0, 'S');
    }
    for (const {x,z,direction} of MISSION_SIGNALS) {
      mast(x,z,[{dx:0,dz:direction,len:9,streetName:'Mission',heads:[[6.5,-direction,0,'S']]}]);
    }
    missionSteuartSignals(mast,head);
    broadwaySignals(mast,head);
    northPointSignals(mast,head);
    // Near-side heads on the other two corners.
    for (const [x, z, fx, fz, ph] of [[HOWARD.far - 0.55, SPEAR.near - 0.55, -1, 0, 'S'], [HOWARD.near + 0.55, SPEAR.far + 0.55, 0, 1, 'H']]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.6, 10), pole);
      p.position.set(x, 1.8, z);
      g.add(p);
      this.colliders.push({ minX: x - 0.12, maxX: x + 0.12, minZ: z - 0.12, maxZ: z + 0.12, name: 'pole' });
      head(x, 4.6, z, fx, fz, ph);
    }
    // Street-name blades on our corner's pole: each parallel to the street it names.
    for (const [txt, ry, y] of [['SPEAR', 0, 3.2], ['HOWARD', Math.PI / 2, 3.45]]) {
      const s = blade(textTexture(txt, '#292d31', '#e9e7df', 512, 110, 76, 4), 0.94, 0.21);
      s.position.set(cx + (ry ? 0 : 0.7), y, cz + (ry ? 0.7 : 0));
      s.rotation.y = ry;
      g.add(s);
    }
    this._setLamps(0);
  }

  /** The three rows of stone outside the doors end against a continuous slotted drain. */
  _entrancePaving() {
    const left=SPEAR_PIERS[1], right=SPEAR_PIERS[4];
    const stone=new THREE.MeshStandardMaterial({name:'Entrance paving',
      map:stoneTexture(new URL('./textures/spear-threshold-stone.webp',import.meta.url),
        THREE.ClampToEdgeWrapping),roughness:.78});
    const header=frontageGranite(true);
    header.name='Entrance granite header';
    const cover=entranceSocketMaterial();
    cover.name='Spear pier pavement socket';
    spearPaving(this.group,{left,right,front:FRONT_Z,doors:DOORS,piers:[LEFT_ENTRY,RIGHT_ENTRY],
      socket:{x:9.42,z:10.39,width:.147,depth:.151,material:cover},
      stone,grate:entranceGrateMaterial(),header});
  }

  /**
   * The limestone threshold and drain at 201 Spear, parking meters, red curbs, pedestrian signals and push
   * buttons on the crossings, a utility box, a fire-department connection.
   */
  _details() {
    const g = this.group;
    this._entrancePaving();
    this._merged(() => {
      const marker = folgerCurbMarker(this.reflections.environment('spear'));
      marker.position.set(18.20,0,SPEAR.far+.45);
      this.group.add(marker);
      const {x,z}=marker.position;
      this.colliders.push({name:'Folger curb marker',minX:x-.057,maxX:x+.057,minZ:z-.039,maxZ:z+.039,top:.785});
    });
    this._merged(() => this.group.add(spearPayStations(this.reflections.environment('spear'))));
    for (const {id,x,z,yaw} of SPEAR_PAY_STATIONS) {
      this.colliders.push({name:'Spear pay station '+id,minX:x-.158,maxX:x+.158,minZ:z-(yaw ? .194 : .183),maxZ:z+(yaw ? .183 : .194),top:1.359});
    }
    // Remaining curb meters outside the two mapped pay-station positions.
    const meterPost = new THREE.MeshStandardMaterial({ color: '#5d6266', metalness: 0.5, roughness: 0.5 });
    const meterHead = new THREE.MeshStandardMaterial({ color: '#2f3336', metalness: 0.4, roughness: 0.4 });
    const screen = new THREE.MeshBasicMaterial({ color: '#9fd6a0' });
    for (const [x, z, f] of [...spearMeters.map((x) => [x, SPEAR.near - 0.35, 1]), ...[-1, 12, 26, 33].map((x) => [x, SPEAR.far + 0.35, -1])]) {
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
    for (const [x0, x1, z] of [[-12.4, -9, SPEAR.near - 0.125], [-12.4, -9, SPEAR.far + 0.125], [-50, -39.8, SPEAR.near - 0.125], [-50, -39.8, SPEAR.far + 0.125]]) this._flat(x1 - x0, 0.26, red, (x0 + x1) / 2, z, 0.006);
    for (const [z0, z1, x] of [[4, 10.4, HOWARD.near + 0.125], [34.6, 40, HOWARD.near + 0.125], [4, 10.4, HOWARD.far - 0.125], [34.6, 40, HOWARD.far - 0.125]]) this._flat(0.26, z1 - z0, red, x, (z0 + z1) / 2, 0.006);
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
    for (const { x, z, direction } of HOWARD_CROSSINGS) {
      ped(x, z + 0.17 * direction, 0, direction, 'H');
    }
    missionSteuartPedestrians(ped);
    for (const {x,z,direction} of MISSION_SIGNALS) ped(x,z+.17*direction,0,direction,'H');
    // A green utility cabinet and a fire-department standpipe on the Howard side.
    this._box(0.7, 1.3, 0.45, new THREE.MeshStandardMaterial({ color: '#4d5a4a', roughness: 0.6 }), CORNER_X - 2.6, 0, -16.4);
    this.colliders.push({ minX: CORNER_X - 2.95, maxX: CORNER_X - 2.25, minZ: -16.65, maxZ: -16.15, name: 'cabinet' });
    const brass = new THREE.MeshStandardMaterial({ color: '#b08a3e', metalness: 0.85, roughness: 0.3 });
    const fdc = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12), brass);
    fdc.rotation.z = Math.PI / 2;
    // Mount the connection on the solid Howard pier beside the display bay.
    fdc.position.set(CORNER_X-.78,.60,-.15);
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

  _cars(finishes) {
    this.traffic = new Traffic(this.group, sanFranciscoRoutes(pierPoint, finishes, ROAD_Y, HOWARD_JOIN), {
      enabled: this.explore.trafficEnabled,
    });
    // Parked, along both curbs (as in Street View), clear of the entrance and the corners.
    const parked = [
      ...[...entranceParking, 21, 33, 39.5].map((x) => [x, SPEAR.near + 1.2, Math.PI / 2]),
      [-6,SPEAR.far-1.2,-Math.PI/2],
      [8.64,SPEAR.far-1.2,Math.PI/2,{kind:'workPickup',color:'#ecefea'}],
      [21.96,SPEAR.far-1.2,Math.PI/2,{kind:'pickup',color:'#e7e5de'}],
      ...[28.5, 41].map((x) => [x, SPEAR.far - 1.2, -Math.PI / 2]),
      ...[-26, -8, 2].map((z) => [HOWARD.near - 1.0, z, Math.PI]),
    ];
    // The two cars seen together from the entrance in Matt's curbside photo.
    const entranceCars = [
      { kind: 'sedan', color: '#677174', curbSedan: true },
      { kind: 'curbWagon', color: '#888077' },
    ];
    parked.forEach(([x, z, ry, model], i) => {
      const options = model ?? entranceCars[i] ?? {};
      const { obj: car, len, width, height } = makeCar(i * 3 + 20, { ...options, parked: true,
        finishes: ry === Math.PI ? finishes.traffic : finishes.spearTraffic });
      this.group.add(car);
      if (i === 0) this._curbSedan = car;
      car.position.set(x, ROAD_Y, z);
      car.rotation.y = ry;
      const [hx, hz] = Math.abs(ry) === Math.PI / 2 ? [len / 2, width / 2] : [width / 2, len / 2];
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

  /** Share the upholstered shell and keep each chair individually sittable. */
  _loungeChair(x, z, yaw, model) {
    const chair = model.clone();
    chair.position.set(x, 0, z);
    chair.rotation.y = yaw;
    this.group.add(chair);
    chair.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(chair);
    this.colliders.push({ minX: bounds.min.x, maxX: bounds.max.x, minZ: bounds.min.z,
      maxZ: bounds.max.z, top: bounds.max.y, name: 'lounge_chair', obj: chair });
    (this._seatProps ??= []).push({file: 'lounge_chair.glb', obj: chair});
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
    this._officeFar = g.camera.far;
    g.camera.far = Math.max(this._officeFar, 2200);
    g.camera.updateProjectionMatrix();
    this._fog = g.scene.fog;
    this._bg = g.scene.background;
    g.scene.fog = new THREE.Fog('#d3dde4', 70, 430);
    g.scene.background = new THREE.Color('#cfdbe4');
    ex.seats?.dropRemote(); // their pulled-out chair here is stale by the time we're back
    this._office = { colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats };
    Object.assign(ex, { colliders: this.colliders, rects: this.rects, camRects: this.camRects, camBlocks: this.camBlocks, spots: [...this.spots, ex.elevator.spot('lobby')], seats: this.seats });
    ex.world = 'lobby';
    ex.zoneAt = (x, z) => {
      const upper=this.frontage?.ground.raisedWalk;
      return upper?.walkers.has(g.players[g.localSide]) ? upper.zone : this.zoneAt(x,z);
    };
    ex.surfaceAt = (x, z) => this.surfaceAt(x, z);
    // Feet step down off the curbs and onto the ramps.
    this._groundFns = new Map();
    for (const p of g.players) if (p) {
      const sample = (x,z) => this.groundAt(x,z,p);
      this._groundFns.set(p,sample);
      p.groundAt = sample;
    }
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
    g.camera.far = this._officeFar;
    g.camera.updateProjectionMatrix();
    g.scene.fog = this._fog;
    g.scene.background = this._bg;
    this.seats?.dropRemote();
    if (this._office) Object.assign(ex, this._office);
    ex.world = 'office';
    ex.zoneAt = null;
    ex.surfaceAt = null;
    for (const [p,sample] of this._groundFns ?? []) {
      this.frontage?.ground.raisedWalk?.walkers.delete(p);
      if (p.groundAt === sample) p.groundAt = () => 0;
    }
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
    this.chestnutStreetcar?.update(dt,g.players,me);
    this.frontage?.ground.carousel?.update(this._t,pos);
    this.frontage?.ground.shadowHouse?.update(this._t);
    if (this.frontage?.waterTime) this.frontage.waterTime.value = this._t;
    this._skyMesh?.position.copy(g.camera.position);
    const eye = g.camera.position;
    g.scene.fog.far = 430 + Math.max(1450 * pierVisibility(eye),
      650 * pierSevenVisibility(eye), 1220 * promenadeVisibility(eye));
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
    if (want !== this.doorT) {
      this.doorT += Math.sign(want - this.doorT) * Math.min(Math.abs(want - this.doorT), dt / 0.55);
      this._poseEntrance(this.doorT * this.doorT * (3 - 2 * this.doorT));
    }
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
    if (this._lamps) this._setLamps(this._t);
    this.trafficSignals = trafficSignals(this._lightState, this.chestnutStreetcar?.u);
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
function extrude(ring, y0, y1, tw, th, walls, roofs, soffits, tower = null, cells = null) {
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
    if (tower) {
      spearTowerFace(L, R, nx, nz, y0, y1, tower);
      continue;
    }
    const columns = cells?.[0], rows = cells?.[1];
    const tiles = columns ? Math.max(1, Math.round(len / tw * columns)) / columns : len / tw;
    const u0 = columns ? 0 : 0.5 - tiles / 2, u1 = u0 + tiles;
    const topV = rows ? Math.max(1, Math.round(v1 * rows)) / rows : v1;
    const v = (p, y, u, vv) => walls.push(p[0], y, p[1], nx, 0, nz, u, vv);
    v(L, y0, u0, 0);
    v(R, y0, u1, 0);
    v(R, y1, u1, topV);
    v(L, y0, u0, 0);
    v(R, y1, u1, topV);
    v(L, y1, u0, topV);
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

// Joint positions are baked into these maps so the pale and inlaid fields
// register on either side of the lift bank, including the half-course bars.
function stoneTexture(url, wrapT=THREE.RepeatWrapping) {
  const map = new THREE.TextureLoader().load(url.href);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = wrapT;
  map.anisotropy = 8;
  return map;
}

function graniteInlay() {
  const [c, ctx] = canvas(64, 160);
  const random = mulberry(215);
  ctx.fillStyle = '#4b4946';
  ctx.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i < 1400; i++) {
    ctx.fillStyle = random() < 0.7 ? 'rgba(225,221,215,0.12)' : 'rgba(26,25,23,0.23)';
    ctx.fillRect(random() * c.width, random() * c.height, 1, 1.4);
  }
  return tex(c, false);
}

// The pebble shapes under the lobby chairs in IMG_0209 are cut into rows
// of charcoal pile. Wrap the impressions at both edges of the repeat.
function receptionRugTextures() {
  const loader = new THREE.TextureLoader();
  const color = loader.load(new URL('./textures/reception-cut-pile.webp', import.meta.url).href);
  const relief = loader.load(new URL('./textures/reception-cut-pile-relief.webp', import.meta.url).href);
  color.colorSpace = THREE.SRGBColorSpace;
  for (const map of [color,relief]) {
    map.wrapS = map.wrapT = THREE.RepeatWrapping;
    map.anisotropy = 8;
  }
  return { color, relief };
}

// Small dark fabric bag and slack strap on the ledge in IMG_0211.
function cafeLedgeBag() {
  const bag=new THREE.Group();
  const fabric=new THREE.MeshStandardMaterial({color:'#252527',roughness:.91});
  const trim=new THREE.MeshStandardMaterial({color:'#3e3d3c',roughness:.77});
  const body=new RoundedBoxGeometry(.162,.118,.225,4,.036);
  const vertex=body.attributes.position;
  for(let i=0;i<vertex.count;i++){
    const x=vertex.getX(i),y=vertex.getY(i),z=vertex.getZ(i),t=(y+.059)/.118;
    vertex.setXYZ(i,x*(1-.23*t)+.012*t*Math.cos(43*z),
      y+.059-.014*t*(1+Math.sin(40*z+.7)),z+.008*t*Math.sin(51*x));
  }
  body.computeVertexNormals();
  const shell=new THREE.Mesh(body,fabric);shell.castShadow=true;bag.add(shell);
  const cord=(coords,r,material)=>{
    const path=new THREE.CatmullRomCurve3(coords.map(p=>new THREE.Vector3(...p)));
    bag.add(new THREE.Mesh(new THREE.TubeGeometry(path,coords.length*4,r,5,false),material));
  };
  cord([[.027,.066,.092],[.043,.107,.05],[.043,.116,-.018],[.040,.082,-.088]],.007,trim);
  cord([[.077,.056,.07],[.079,.088,.021],[.080,.067,-.053],[.053,.042,-.102]],.0023,trim);
  cord([[.049,.05,-.095],[.065,.021,-.148],[.075,.004,-.215],
    [.042,.003,-.262],[.034,.003,-.278],[.053,.004,-.281],
    [.073,.003,-.242],[.109,.004,-.168],[.072,.033,-.094]],.0025,fabric);
  return bag;
}

function cafeLedgeStool(white,steel) {
  const stool=new THREE.Group();
  // Sections run from the raised back lip to the rounded leading edge.
  const sections=[[-.185,.812,.156],[-.157,.798,.177],[-.093,.753,.190],
    [.008,.737,.194],[.103,.741,.186],[.168,.747,.168],[.185,.739,.147]];
  const positions=[],indices=[],rows=sections.length;
  for(const underside of [false,true]){
    for(const [z,y,w] of sections){
      for(let k=0;k<=8;k++){
        const t=k/4-1;
        positions.push(w*t,y+.026*t*t-(underside?.014:0),z);
      }
    }
  }
  const skin=rows*9;
  const quad=(a,b,c,d)=>indices.push(a,b,d,b,c,d);
  for(let j=0;j<rows-1;j++){
    for(let k=0;k<8;k++){
      const i=j*9+k;
      quad(i,i+9,i+10,i+1);
      quad(skin+i+1,skin+i+10,skin+i+9,skin+i);
    }
    for(const k of [0,8]){
      const i=j*9+k;
      quad(i,i+skin,i+skin+9,i+9);
    }
  }
  for(const j of [0,rows-1])for(let k=0;k<8;k++){
    const i=j*9+k;quad(i,i+1,i+skin+1,i+skin);
  }
  const shell=new THREE.BufferGeometry();
  shell.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));shell.setIndex(indices);
  shell.computeVertexNormals();
  const enamel=white.clone();enamel.side=THREE.DoubleSide;
  stool.add(new THREE.Mesh(shell,enamel));
  const wire=(points,radius)=>{
    const path=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(x,y,z)),false,'centripetal');
    stool.add(new THREE.Mesh(new THREE.TubeGeometry(path,points.length*3,radius,7,false),steel));
  };
  for(const side of [-1,1]){
    const x=side*.161,foot=side*.196;
    wire([[x,.757,-.095],[x,.729,-.112],[foot,.057,-.212],[foot,.019,-.207],
      [foot,.012,-.173],[foot,.012,.173],[foot,.019,.201],[foot,.050,.205],
      [x,.718,.108],[x,.745,.088]],.008);
  }
  const glide=new THREE.MeshStandardMaterial({color:'#585756',roughness:.82});
  for(const x of [-.196,.196])for(const z of [-.135,.135]){
    const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.010,.010,.040,10),glide);
    sleeve.rotation.x=Math.PI/2;sleeve.position.set(x,.012,z);stool.add(sleeve);
  }
  wire([[-.184,.286,.17],[-.164,.286,.174],[.164,.286,.174],[.184,.286,.17]],.009);
  return stool;
}

// Bent plywood wraps around the grey seat pad in the tenant-lounge photograph.
function tenantSwivelChair(steel) {
  const chair = new THREE.Group();
  const veneer = new THREE.MeshStandardMaterial({ color:'#a2693e', emissive:'#392318',
    roughness:.43, side:THREE.DoubleSide });
  const cloth = new THREE.MeshStandardMaterial({ color:'#656663', emissive:'#252622',
    roughness:.92, side:THREE.DoubleSide });
  // Each station runs across the seat. Curl the outside edges forwards at the
  // back and round them up across the seat pan.
  const profile = [[.20,.424,-.236],[.233,.431,-.216],[.246,.431,-.09],
    [.248,.426,.095],[.245,.445,.170],[.244,.479,.202],[.246,.53,.212],
    [.251,.68,.237],[.243,.774,.251],[.218,.802,.251]];
  function skin(mat, inset, lift) {
    const vertices=[],indices=[];
    for (const [width,y,z] of profile) for (let j=0;j<=12;j++) {
      const t=(j-6)/6, edge=t*t;
      const rise=THREE.MathUtils.clamp((y-.44)/.13,0,1);
      vertices.push((width-inset)*t,y+lift*(1-rise)+.021*edge*(1-rise)-.023*edge*rise,
        z-.071*edge*rise-lift*rise);
    }
    for(let row=1;row<profile.length;row++) for(let j=0;j<12;j++) {
      const a=(row-1)*13+j,b=a+13;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,mat);mesh.castShadow=true;
    chair.add(mesh);
  }
  skin(veneer,0,0);
  skin(cloth,.014,.020);
  const post=new THREE.Mesh(new THREE.CylinderGeometry(.022,.029,.36,12),steel);
  post.position.y=.224;chair.add(post);
  for(let i=0;i<4;i++) {
    const arm = new THREE.Group();
    arm.rotation.y=Math.PI*(i+.5)/2;
    const foot=new THREE.Mesh(new THREE.BoxGeometry(.032,.025,.30),steel);
    foot.rotation.x=.24;foot.position.set(0,.054,.146);
    arm.add(foot);chair.add(arm);
  }
  return chair;
}

/** Rounded upholstered back and arms sweep continuously around a separate cushion. */
// Small overlapping sprays interrupt the silhouette of the clipped evergreen.
// One shared instance geometry serves both lift planters.
function topiarySprig() {
  // A dark inner cushion and short, cut-out branchlets preserve the open
  // helical silhouette without modeling every needle as a separate triangle.
  const [c,ctx]=canvas(256,256);
  const random=mulberry(214);
  ctx.fillStyle='#3f4d30';ctx.fillRect(0,222,256,34);
  for(let i=0;i<1200;i++){
    ctx.fillStyle=random()<.5?'#56603a':'#33432b';
    ctx.fillRect(random()*256,222+34*random(),2+5*random(),1+3*random());
  }
  const stroke=(x0,y0,x1,y1,width,color)=>{
    ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=width;
    ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
  };
  ctx.lineCap='round';
  stroke(126,215,133,13,4,'#606243');
  for(let rank=0;rank<13;rank++){
    const t=rank/13,base=204-184*t;
    for(const side of [-1,1]){
      const reach=(70-48*t)*(.77+.29*random()),rise=28+random()*15;
      const x=126+7*t;
      stroke(x,base,x+side*reach,base-rise,2.6,'#6b7048');
      for(let j=0;j<10;j++){
        const f=j/10,nx=x+side*reach*f,ny=base-rise*f;
        const length=(1-.49*f)*(.83+.30*random());
        stroke(nx,ny,nx+side*15*length,ny-17*length,3.2,'#677a48');
        stroke(nx,ny,nx+side*19*length,ny-4*length,3.1,'#4f663b');
      }
    }
  }
  // Split the ends of each side shoot into short pale scales. They break up
  // the dark, solid-looking edges under the small warm lights.
  for(let rank=0;rank<13;rank++){
    const t=rank/13;
    for(const side of [-1,1])for(let n=0;n<4;n++){
      const f=.40+n*.14,reach=(64-43*t)*f,x=126+7*t+side*reach,y=204-184*t-34*f;
      stroke(x,y,x+side*(11-3*f),y-9,1.5,'#88925b');
    }
  }
  const core=new THREE.IcosahedronGeometry(.50,1);
  const pos=Array.from(core.attributes.position.array), uv=[];
  for(let i=0;i<pos.length;i+=3)uv.push(.5+.52*pos[i],.065+.057*pos[i+1]);
  core.dispose();
  for(let i=0;i<26;i++){
    const y=2*(i+.5)/26-1, a=i*2.39996, w=.29+.12*random();
    const dir=new THREE.Vector3(Math.sqrt(1-y*y)*Math.cos(a),y,Math.sqrt(1-y*y)*Math.sin(a));
    const across=new THREE.Vector3(-Math.sin(a),.25*(random()-.5),Math.cos(a)).normalize();
    const start=dir.clone().multiplyScalar(.30),end=dir.clone().multiplyScalar(.93+.16*random());
    end.y+=.17;
    // A gently cupped spray opens across the branch, with its tip bending up.
    // Three stations give it a curved profile when seen edge-on.
    for(let j=0;j<2;j++)for(const [t,side] of [[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]]){
      const along=(j+t)*.5;
      const v=start.clone().lerp(end,along).addScaledVector(across,side*w);
      v.y+=.13*Math.sin(Math.PI*along);
      pos.push(v.x,v.y,v.z);uv.push(side<0?0:1,.153+.840*along);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({map:tex(c,false),alphaTest:.28,
    color:'#d9ddc5',roughness:.94,side:THREE.DoubleSide});
  return {geometry,material};
}

/** Walnut veneer, vertical grain (for the fins). */
function walnutTexture() {
  const veneer = new THREE.TextureLoader().load(new URL('./textures/lobby-walnut-veneer.webp', import.meta.url).href);
  veneer.colorSpace = THREE.SRGBColorSpace;
  veneer.wrapS = veneer.wrapT = THREE.RepeatWrapping;
  veneer.anisotropy = 8;
  return veneer;
}

// Angular distribution of the warm vertical glints seen from the lobby in
// IMG_0212. The groups are uneven and break up in elevation as the eye moves.
function doorLightBands() {
  const [field, ctx] = canvas(2048, 128);
  const random = mulberry(212);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, field.width, field.height);
  ctx.lineCap = 'round';
  for (let group = 0; group < 48; group++) {
    const origin = field.width * (.23 + .56 * random());
    const lean = (random() - .5) * 80;
    const count = 2 + Math.floor(random() * 7);
    for (let strand = 0; strand < count; strand++) {
      const x = origin + random() * 32;
      const tip = 1 + random() * 18, end = 76 + random() * 48;
      const glow = ctx.createLinearGradient(0, tip, 0, end);
      glow.addColorStop(0, 'transparent');
      glow.addColorStop(.28, `rgba(255,255,255,${.18 + random() * .68})`);
      glow.addColorStop(1, 'transparent');
      ctx.strokeStyle = glow;
      ctx.lineWidth = .8 + 1.8 * random();
      ctx.beginPath();
      ctx.moveTo(x, tip);
      ctx.quadraticCurveTo(x + lean * .65 + 7, (tip+end)/2, x + lean, end);
      ctx.stroke();
    }
  }
  const map = tex(field, false);
  map.colorSpace = THREE.NoColorSpace;
  return map;
}

/** Shallow undulations break up the reflection along rolled metal cladding. */
function rolledSteelNormals() {
  const width = 256, height = 32;
  const data = new Uint8Array(width * height * 4);
  for (let row = 0; row < height; row++) {
    const v = row * 2 * Math.PI / height;
    for (let col = 0; col < width; col++) {
      const u = col * 2 * Math.PI / width;
      const ripple = u + .018 * Math.sin(v) + .026 * Math.sin(3*u-v);
      const slope = .34 * Math.sin(2*u) + .24 * Math.sin(5*u + .4*Math.sin(v))
        + .17 * Math.sin(9*u + v) + .19 * Math.sin(23*ripple) + .12 * Math.sin(41*ripple);
      const i = 4 * (row * width + col);
      data[i] = 128 + Math.round(105 * slope);
      data[i+1] = 128 + Math.round(27 * Math.sin(v + u));
      data[i+2] = 255;
      data[i+3] = 255;
    }
  }
  const map = new THREE.DataTexture(data, width, height);
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.needsUpdate = true;
  return map;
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

/** A continuous painted surface over reception. The gradient approximates
 * indirect light from the window wall. The panel spacing is estimated from IMG_0209. */
function receptionPlaster(width, depth) {
  const [surface, ctx] = canvas(1024, 384);
  const wash = ctx.createLinearGradient(0, 0, 0, surface.height);
  // On the downward-facing plane, the top of the texture meets the street glass.
  for (const [stop, color] of [[0, '#c5c9c9'], [0.17, '#c0c0ba'],
    [0.57, '#aeaba0'], [0.86, '#a9a69d'], [1, '#cfccaf']]) {
    wash.addColorStop(stop, color);
  }
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, surface.width, surface.height);
  // Flush panel joints are only a few millimetres wide at this distance.
  ctx.fillStyle = 'rgba(49,52,51,0.33)';
  const sx = surface.width / width, sz = surface.height / depth;
  for (let x = 2.5; x < width; x += 3.25) {
    ctx.fillRect(x*sx, 0, 0.003*sx, surface.height);
  }
  for (const z of [2.64, 5.33]) ctx.fillRect(0, z*sz, surface.width, 0.003*sz);
  const map = tex(surface, false);
  return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#d0d0d0', roughness: 0.95 });
}

// IMG_0210/0211 show a broad patch adjacent to the café doors and thin
// slashes between the walnut blades. Estimate the openings and penumbra in
// metres. The light map uses the continuous room UVs across both finishes.
function corridorDaylight(bounds,sun) {
  const [sheet,ctx]=canvas(1024,288);
  const sx=sheet.width/(bounds.maxX-bounds.minX),sz=sheet.height/(bounds.maxZ-bounds.minZ);
  ctx.fillStyle='#000';ctx.fillRect(0,0,sheet.width,sheet.height);
  function band(x0,near,far,nearWidth,farWidth,level,slope=sun.x/sun.z){
    const x1=x0+(far-near)*slope;
    const at=(x,d)=>[(x-bounds.minX)*sx,d*sz];
    const a=at(x0,near),b=at(x1,far);
    const wash=ctx.createLinearGradient(...a,...b);
    for(const [t,strength] of [[0,0],[.08,.78],[.24,1],[.78,.95],[.98,.48],[1,0]]) {
      wash.addColorStop(t,'rgba(255,248,229,'+(strength*level)+')');
    }
    ctx.fillStyle=wash;ctx.filter='blur(1px)';
    ctx.beginPath();ctx.moveTo(...at(x0-nearWidth/2,near));ctx.lineTo(...at(x0+nearWidth/2,near));
    ctx.lineTo(...at(x1+farWidth/2,far));ctx.lineTo(...at(x1-farWidth/2,far));
    ctx.closePath();ctx.fill();
  }
  band(-5.13,.30,1.91,.33,.54,1);
  band(-2.94,.26,1.64,.025,.050,.88);
  // Project the ends of the near slash onto the walkway using the glass
  // opening for scale. Its skew and 2–4 cm width are photo estimates.
  band(3.77,.21,1.82,.018,.042,1,-.61);
  return tex(sheet,false);
}

function ceilingWashMaterial(colors) {
  const [plaster, brush] = canvas(8, 128);
  const gradient = brush.createLinearGradient(0, 0, 0, plaster.height);
  colors.forEach((color, index) => gradient.addColorStop(index / (colors.length - 1), color));
  brush.fillStyle = gradient;
  brush.fillRect(0, 0, plaster.width, plaster.height);
  const map = tex(plaster, false);
  return new THREE.MeshStandardMaterial({ map, emissiveMap: map, emissive: '#b9b8b3', roughness: .94 });
}

// The long joint beside the grille and the shorter cross joint are visible
// above the tenant door in IMG_0214. Course widths are approximate.
function tenantCeilingPanels(width, depth) {
  const [surface, ctx] = canvas(1024, 768);
  const wash = ctx.createLinearGradient(0, 0, 0, surface.height);
  wash.addColorStop(0, '#e3e5e7');
  wash.addColorStop(.55, '#f5f4f1');
  wash.addColorStop(1, '#ecebe7');
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, surface.width, surface.height);
  const sx = surface.width / width, sz = surface.height / depth;
  ctx.fillStyle = 'rgba(89,92,94,.31)';
  for (let z = 1.82; z < depth; z += 2.25) ctx.fillRect(0, z * sz, surface.width, .006 * sz);
  for (let x = 2.65; x < width; x += 3.05) ctx.fillRect(x * sx, 0, .004 * sx, surface.height);
  return tex(surface, false);
}

// A continuous face with a fine perforated centre. Mipmaps average the holes
// into the muted grey disc seen from the reception side of the glass.
function tenantCeilingGrille() {
  const size = 256, centre = size / 2;
  const [surface, ctx] = canvas(size);
  const rim = ctx.createRadialGradient(centre, centre, 0, centre, centre, centre);
  for (const [radius, colour] of [[0, '#c4c4bf'], [.88, '#c4c4bf'], [.91, '#a8a9a5'],
    [.925, '#cececa'], [.96, '#deded8'], [.985, '#b5b6b0'], [1, '#8e908b']]) {
    rim.addColorStop(radius, colour);
  }
  ctx.fillStyle = rim;
  ctx.fillRect(0, 0, size, size);
  ctx.fillStyle = '#676b69';
  ctx.beginPath();
  for (let row = -28; row <= 28; row++) {
    for (let col = -24; col <= 24; col++) {
      const x = (col + (row % 2) * .5) * 4.8, y = row * 4.15;
      if (x * x + y * y > 112 * 112) continue;
      ctx.moveTo(centre + x + 1.18, centre + y);
      ctx.arc(centre + x, centre + y, 1.18, 0, Math.PI * 2);
    }
  }
  ctx.fill();
  return tex(surface, false);
}

function entryMatMaterial() {
  const width = 1536, depth = 816;
  const [c, ctx] = canvas(width, depth);

  ctx.fillStyle = '#575958';
  ctx.fillRect(0, 0, width, depth);
  ctx.save();
  // IMG_0212, rectified against the mat binding. The zero has a break
  // at each side and the diagonal of the two runs straight into its foot.
  ctx.scale(width / 820, depth / 450);
  ctx.fillStyle = ctx.strokeStyle = '#a09b86';
  ctx.lineWidth = 7;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(261,164);
  ctx.bezierCurveTo(266,116,356,114,355,165);
  ctx.bezierCurveTo(354,188,337,198,317,212);
  ctx.lineTo(254,254);
  ctx.lineTo(354,254);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(455,192,80,63,0,Math.PI-.055,2*Math.PI+.25);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(455,192,80,63,0,.37,Math.PI-.16);
  ctx.stroke();
  ctx.fillRect(553,130,7,125);
  ctx.textAlign = 'center';
  ctx.font = '69px Georgia, serif';
  ctx.fillText('S P E A R',410,325,306);
  ctx.font = 'bold 20px Helvetica, Arial, sans-serif';
  ctx.fillText('S A N   F R A N C I S C O',410,356,295);
  ctx.restore();
  const print=tex(c,false);
  const yarn=new THREE.TextureLoader().load(new URL('./textures/entry-loop-yarn.webp',import.meta.url).href);
  yarn.wrapS=yarn.wrapT=THREE.RepeatWrapping;
  yarn.anisotropy=8;
  yarn.colorSpace=THREE.NoColorSpace;
  const material=new THREE.MeshStandardMaterial({name:'Woven 201 Spear mat',
    map:print,bumpMap:yarn,bumpScale:.0017,roughness:.98});
  material.onBeforeCompile=shader=>{
    // Both fixed mats carry the same 4.5 mm stitch pitch, independently of
    // the lettering UVs. The rear mat is batched into the lobby geometry.
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      vBumpMapUv=(modelMatrix*vec4(transformed,1.)).xz/.162;
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float yarn=texture2D(bumpMap,vBumpMapUv).r;
      diffuseColor.rgb*=.14+3.38*yarn*yarn;
    `);
  };
  return material;
}

/** A black lift plaque: floor over letter, a rule between. */
function plaqueTexture(letter) {
  const [c, ctx] = canvas(128,232);
  ctx.fillStyle = '#171818';
  ctx.fillRect(0,0,c.width,c.height);
  ctx.fillStyle = '#d9d5c9';
  ctx.fillRect(5,113,118,3);
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const a=i*Math.PI/5-Math.PI/2, r=i%2?13:33;
    const x=41+Math.cos(a)*r,y=55+Math.sin(a)*r;
    if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.textAlign='center';
  ctx.font='74px Helvetica, sans-serif';
  ctx.fillText('1',93,81);
  ctx.font='82px Helvetica, sans-serif';
  ctx.fillText(letter,64,202);
  return tex(c,false);
}

// IMG_0215 resolves the header, pictogram column, narrow floor diagram and
// two blocks of small print. Their fine marks are illustrative at this scale.
function liftNoticeTexture() {
  const [c,ctx]=canvas(240,380);
  const silver=ctx.createLinearGradient(0,0,240,145);
  silver.addColorStop(0,'#b1b0a7');silver.addColorStop(.59,'#cac9be');silver.addColorStop(1,'#aaa99f');
  ctx.fillStyle=silver;ctx.fillRect(0,0,240,380);
  ctx.fillStyle='#41433f';ctx.fillRect(0,0,240,49);
  ctx.fillStyle='#d0cfc4';ctx.font='19px Helvetica, sans-serif';
  ctx.fillText('EVACUATION PLAN',9,23);
  ctx.font='9px Helvetica, sans-serif';ctx.fillText('201 SPEAR STREET',10,39);
  const ink='#595b54';
  ctx.fillStyle=ctx.strokeStyle=ink;
  for(let i=0;i<6;i++){
    const y=71+i*25;
    ctx.fillRect(12,y,8,8);ctx.fillRect(27,y+1,30+i%3*9,2);
    ctx.fillRect(27,y+6,18+i%2*8,1);
  }
  ctx.lineWidth=1.6;
  ctx.strokeRect(128,60,74,154);
  for(const [x,y,w,h] of [[129,63,28,42],[169,64,31,39],[130,120,21,24],
      [178,119,21,32],[131,155,21,49],[169,170,31,37]])ctx.strokeRect(x,y,w,h);
  ctx.fillRect(158,112,12,36);
  ctx.lineWidth=.7;
  for(const y of [230,297,350]){
    ctx.beginPath();ctx.moveTo(7,y);ctx.lineTo(233,y);ctx.stroke();
    ctx.fillRect(9,y+8,7,7);ctx.fillRect(23,y+9,137,3);
    const rows=y===350?2:6;
    for(let i=0;i<rows;i++)ctx.fillRect(23,y+17+i*6,191-((i*17+y)%39),1.25);
  }
  return tex(c,false);
}

// A flush metal rim with a short bar visible inside the dark recess. Its
// purpose and exact depth are indistinct in the sidewalk photograph.
function entranceSocketMaterial() {
  const [c,ctx]=canvas(128,128);
  const rim=ctx.createLinearGradient(0,0,110,128);
  rim.addColorStop(0,'#b1ada1');rim.addColorStop(.48,'#797871');rim.addColorStop(1,'#aaa89b');
  ctx.fillStyle=rim;ctx.fillRect(0,0,128,128);
  ctx.strokeStyle='#454641';ctx.lineWidth=2;ctx.strokeRect(4,4,120,120);
  ctx.fillStyle='#41423d';ctx.fillRect(12,12,104,104);
  ctx.fillStyle='#232522';ctx.fillRect(19,18,91,92);
  ctx.fillStyle='#555650';ctx.fillRect(30,30,68,9);
  ctx.fillStyle='#898a80';ctx.fillRect(30,30,68,3);
  for(const x of [29,89]){
    ctx.fillStyle='#666760';ctx.fillRect(x,33,8,38);
    ctx.fillStyle='#30322e';ctx.fillRect(x+5,37,3,34);
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({map,roughness:.61,metalness:.18});
}

/** A trench drain's slotted steel grate, 0.12 m wide, along a run of `len` metres. */
// IMG_0208 resolves a narrow perforated sill and transverse slots in removable
// sections. The 0.5 m module and roughly 13 mm slot spacing are estimates.
function entranceGrateMaterial() {
  const [color, paint] = canvas(1080, 54);
  const [height, relief] = canvas(color.width, color.height);
  const random = mulberry(20817);
  const band = (x, y, w, h, tone, level) => {
    paint.fillStyle = tone;
    paint.fillRect(x,y,w,h);
    relief.fillStyle = 'rgb('+level+','+level+','+level+')';
    relief.fillRect(x,y,w,h);
  };
  band(0,0,1080,54,'#252727',36);
  // The edges of the stone channel carry two narrow steel angles.
  for (const y of [0,51]) {
    band(0,y,1080,3,'#666968',174);
    band(0,y,1080,1,'#a3a5a0',185);
  }
  for (let section=0; section<3; section++) {
    const start=section*360+2;
    band(start,4,356,46,'#444746',122);
    band(start,12,356,36,'#242728',40);
    for (let slot=0;slot<39;slot++) {
      const x=start+3+slot*9;
      band(x,12,3.9,36,'#565957',165);
      band(x,12,1.15,36,'#777a76',181);
      band(x+4,12,1.4,32,'#363b39',89);
      band(x+3,6,4.3,4.5,'#292c2c',61);
    }
    band(start,4,2,46,'#787a74',169);
    band(start+353,4,3,46,'#575a56',160);
    for (const x of [start+10,start+346]) {
      paint.fillStyle='#bab9ab';
      paint.beginPath();paint.arc(x,8.5,2.1,0,2*Math.PI);paint.fill();
      paint.fillStyle='#414441';paint.fillRect(x-1.2,8,2.4,1);
    }
  }
  for(let i=0;i<2500;i++) {
    paint.fillStyle=random()<.5?'rgba(202,201,183,.15)':'rgba(17,20,18,.15)';
    paint.fillRect(random()*color.width,random()*color.height,1.4,1);
  }
  const bump=tex(height);
  bump.colorSpace=THREE.NoColorSpace;
  return new THREE.MeshStandardMaterial({name:'Entrance channel drain',map:tex(color),
    bumpMap:bump,bumpScale:.0014,roughness:.59,metalness:.31});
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

// Build the visible faces of a sawtooth bay in its own horizontal coordinate
// system. A real lintel, sill and pair of jambs cast shadows on the inset pane.
function spearTowerFace(left, right, nx, nz, bottom, top, surfaces) {
  const length = Math.hypot(right[0] - left[0], right[1] - left[1]);
  const tx = (right[0] - left[0]) / length, tz = (right[1] - left[1]) / length;
  const quad = (points, target, normal) => {
    for (const i of [0, 1, 2, 0, 2, 3]) {
      const [u, y, inset] = points[i];
      target.push(left[0] + tx * u - nx * inset, y, left[1] + tz * u - nz * inset,
        ...normal, (u + inset) / BRICK_TILE, (y + inset) / BRICK_TILE);
    }
  };
  const panel = (x0, x1, y0, y1, d, target = surfaces.brick) =>
    quad([[x0,y0,d], [x1,y0,d], [x1,y1,d], [x0,y1,d]], target, [nx,0,nz]);
  if (length < 1.85) {
    panel(0, length, bottom, top, 0);
    return;
  }
  if (surfaces.parapet) {
    panel(0, length, top - surfaces.parapet, top, 0);
    top -= surfaces.parapet;
  }
  const floors = surfaces.rows ?? Math.max(1, Math.round((top - bottom) / 4.46));
  const pitch = (top - bottom) / floors;
  const bays = Math.max(1, Math.round(length / 2.9)), bayW = length / bays;
  const depth = surfaces.parapet ? .265 : .18;
  for (let b = 0; b < bays; b++) {
    const a = b * bayW, end = a + bayW, x0 = a + 0.20, x1 = end - 0.16;
    panel(a, x0, bottom, top, 0);
    panel(x1, end, bottom, top, 0);
    for (let f = 0; f < floors; f++) {
      const base = bottom + f * pitch, sill = base + pitch * 0.215, head = base + pitch * 0.94;
      panel(x0, x1, base, sill, 0); panel(x0, x1, head, base + pitch, 0);
      quad([[x0,sill,0], [x1,sill,0], [x1,sill,depth], [x0,sill,depth]], surfaces.brick, [0,1,0]);
      quad([[x0,head,depth], [x1,head,depth], [x1,head,0], [x0,head,0]], surfaces.brick, [0,-1,0]);
      quad([[x0,sill,0], [x0,sill,depth], [x0,head,depth], [x0,head,0]], surfaces.brick, [tx,0,tz]);
      quad([[x1,sill,depth], [x1,sill,0], [x1,head,0], [x1,head,depth]], surfaces.brick, [-tx,0,-tz]);
      panel(x0, x1, sill, head, depth, surfaces.glass);
    }
  }
}

// One full-height strip for both entrance piers. Low upright courses share
// their joints around the returns, then the wall switches to running bond.
// The height map includes both upright base courses and the upright course
// directly under the 4.255 m soffit. Keep V clamped across the full pier.
function entryPierMaterial() {
  const loader = new THREE.TextureLoader();
  const map = loader.load(new URL('./textures/entry-fired-clay.webp', import.meta.url).href);
  const bumpMap = loader.load(new URL('./textures/entry-fired-clay-relief.webp', import.meta.url).href);
  map.colorSpace = THREE.SRGBColorSpace;
  for (const layer of [map,bumpMap]) {
    layer.wrapS = THREE.RepeatWrapping;
    layer.anisotropy = 8;
  }
  return new THREE.MeshStandardMaterial({ map, bumpMap, bumpScale: .003, roughness: .93 });
}

function spearBrickTexture() {
  const [c, ctx] = canvas(512);
  const rnd = mulberry(201);
  ctx.fillStyle = '#997e6e';
  ctx.fillRect(0, 0, 512, 512);
  const h = 512 / 32, w = 512 / 12;
  for (let row = 0; row < 32; row++) {
    for (let x = -(row % 2) * w / 2; x < 512; x += w) {
      const tone = rnd() * 10;
      ctx.fillStyle = 'rgb(' + [140+tone,87+tone,68+tone].map(Math.round).join(',') + ')';
      ctx.fillRect(x+0.6, row*h+0.7, w-1.2, h-1.4);
      ctx.fillStyle = 'rgba(55,34,25,0.22)';
      ctx.fillRect(x+0.6, row*h+0.7, w-1.2, 0.9);
    }
  }
  for (let i=0;i<6500;i++) {
    ctx.fillStyle = rnd()<0.5 ? 'rgba(46,35,31,0.10)' : 'rgba(243,211,176,0.12)';
    ctx.fillRect(rnd()*512,rnd()*512,1+rnd()*2,1);
  }
  return tex(c);
}

// The low fork crossing the blue strip in IMG_0211 sweeps left, with
// open space above a fan of short twigs. Depth and thickness are estimated.
function addCafeWindowFork(fork,leader,wood,limb){
  const root=fork.clone().lerp(leader,(4.13-fork.y)/(leader.y-fork.y));
  const at=(x,y,z)=>root.clone().add(new THREE.Vector3(x,y,z));
  const main=new THREE.CatmullRomCurve3([root,at(-.36,.31,.55),at(-.64,.24,.98),
    at(-1.09,.03,1.46),at(-1.53,-.12,1.90),at(-1.84,.04,2.24)]);
  const trace=(curve,steps,radius)=>{
    let last=curve.getPoint(0);
    for(let i=1;i<=steps;i++){
      const end=curve.getPoint(i/steps);
      limb(wood,last,end,radius*(1-.88*(i-1)/steps));last=end;
    }
  };
  trace(main,10,.077);
  const random=mulberry(211);
  for(const [i,t] of [.19,.33,.47,.60,.72,.85,.96].entries()){
    const base=main.getPoint(t),sign=i%3===1 ? -1 : 1;
    const reach=.28+random()*.42,rise=sign*(.22+.35*random());
    const end=base.clone().add(new THREE.Vector3(-reach,rise,.28+random()*.38));
    const bend=base.clone().lerp(end,.52);
    bend.y-=.09;bend.z-=.06;
    const twig=new THREE.CatmullRomCurve3([base,bend,end]);
    trace(twig,4,.028-.009*t);
    for(let j=0;j<3;j++){
      const join=twig.getPoint(.33+j*.28),tip=join.clone();
      tip.x-=.10+random()*.16;tip.z+=(j%2 ? -.14 : .16)+.06*random();
      tip.y+=sign*(.09+.19*random());
      const kink=join.clone().lerp(tip,.54);kink.z+=.055;
      limb(wood,join,kink,.012);limb(wood,kink,tip,.007);
    }
  }
  // Pendulous laterals fill the lower edge of the reflected opening. Each
  // smaller fork leaves the wood at a different height, with sky between tips.
  for(const [i,t] of [.17,.39,.58,.78].entries()){
    const base=main.getPoint(t);
    const sign=i%2 ? -1 : 1;
    const points=[base];
    for(const [dx,dy,dz] of [[-.09,-.07,.09],[-.14,-.20,.28],
      [-.26,-.29,.47],[-.39,-.22,.63]]){
      points.push(base.clone().add(new THREE.Vector3(dx+sign*.15*dz,dy,dz)));
    }
    const lateral=new THREE.CatmullRomCurve3(points);
    trace(lateral,6,.0165);
    for(let j=0;j<6;j++){
      const start=lateral.getPoint((j+1)/7);
      const tip=start.clone().add(new THREE.Vector3(-.11-.19*random(),
        (j%2 ? -.13 : .08)+.14*random(),sign*(.08+.18*random())));
      const bend=start.clone().lerp(tip,.48);bend.y-=.04+random()*.04;
      limb(wood,start,bend,.0075);limb(wood,bend,tip,.0044);
      const bud=bend.clone().lerp(tip,.35);
      limb(wood,bud,bud.clone().add(new THREE.Vector3(-.06-.07*random(),
        .07+.06*random(),-.08*sign)),.0038);
    }
  }
  // The left end of the blue opening resolves two overlapping clusters below
  // the outgoing bough. Bent terminal shoots cross with sky between their tips.
  for(const [t,drop,reach] of [[.70,-.43,.81],[.91,-.57,.67]]){
    const base=main.getPoint(t);
    const local=(x,y,z)=>base.clone().add(new THREE.Vector3(x,y,z));
    const spray=new THREE.CatmullRomCurve3([base,local(-.21,.05,.11),
      local(-.37,drop*.48,.34),local(-.54,drop,.53),local(-reach,drop+.09,.68)]);
    trace(spray,7,.019);
    for(let j=0;j<7;j++){
      const join=spray.getPoint(.12+j*.136);
      const side=j%2 ? -1 : 1;
      const offset=(x,y,z)=>join.clone().add(new THREE.Vector3(x,y,z));
      const span=.17+.12*random();
      const tip=offset(-span,.07+.20*random(),side*(.15+.19*random()));
      const shoulder=offset(-.10,-.11+.07*random(),side*.12);
      const shoot=new THREE.CatmullRomCurve3([join,shoulder,tip]);
      trace(shoot,4,.010);
      for(const u of [.37,.72]){
        const start=shoot.getPoint(u),bud=start.clone().add(new THREE.Vector3(
          -.08-random()*.10,.04+random()*.13,-side*.10));
        const elbow=start.clone().lerp(bud,.46);elbow.y-=.045;
        limb(wood,start,elbow,.0055);limb(wood,elbow,bud,.0034);
      }
    }
  }
}

// Sparse sprays below the canopy, visible through SPRO in IMG_0211. Estimate
// the hidden depth from the parent limb and keep its irregular outer forks open.
function addHowardBough(origin,elbow,tip,random,wood,limb) {
  const heading=Math.atan2(elbow.z-origin.z,elbow.x-origin.x);
  const shoot=(start,angle,reach,rise)=>start.clone().add(
    new THREE.Vector3(Math.cos(angle)*reach,rise,Math.sin(angle)*reach));
  const crook=elbow.clone().lerp(tip,.46);
  crook.x+=Math.cos(heading+.45)*.27;crook.z+=Math.sin(heading+.45)*.27;
  const bough=new THREE.CatmullRomCurve3([origin,elbow,crook,tip]);
  let last=origin;
  for(let k=1;k<=8;k++){
    const end=bough.getPoint(k/8);
    limb(wood,last,end,.115*(1-.78*(k-1)/8));
    last=end;
  }
  for(const [tier,hand] of [[0,-1],[1,1],[2,-1]]){
    const base=bough.getPoint(.28+tier*.20+.09*random());
    const angle=heading+hand*(.58+.84*random());
    const span=.65+.52*random();
    const knuckle=shoot(base,angle,span*.49,.14+random()*.32);
    const end=shoot(knuckle,angle+hand*(random()-.25),span*.51,.15+random()*.33);
    limb(wood,base,knuckle,.040);limb(wood,knuckle,end,.026);
    for(const n of [0,1,2]){
      const side=n===1 ? -hand : hand;
      const root=knuckle.clone().lerp(end,n*.45+.08*random());
      const yaw=angle+side*(.45+random()*.72);
      const bend=shoot(root,yaw,.18+random()*.19,.10+random()*.21);
      const top=shoot(bend,yaw+.60*(random()-.5),.18+.23*random(),.17+.22*random());
      limb(wood,root,bend,.018);limb(wood,bend,top,.011);
      const fine=shoot(top,yaw+side*.7,.10+.16*random(),.10+.13*random());
      limb(wood,top,fine,.0075);
      const spur=bend.clone().lerp(top,.26+.32*random());
      limb(wood,spur,shoot(spur,yaw-side*1.12,.15+.15*random(),.06+.14*random()),.007);
    }
  }
}

// Clipped street ficus along the opposite curb. Keep the stems in the existing
// wood batch and the small leaf sprays in the same atlas as the other street trees.
function addPrunedFicus(x, z, random, wood, foliage, colors, limb, scale, spearFicus=false, hangingSprays) {
  const broadCrown = Boolean(scale);
  scale ??= new THREE.Vector3(1,1,1);
  const foot = new THREE.Vector3(x, 0, z);
  const fork = foot.clone().add(new THREE.Vector3(random() * 0.30 - 0.15, (1.35 + random() * 0.55)*scale.y, 0));
  limb(wood, foot, fork, 0.18*scale.x);
  const angle = random() * Math.PI * 2;
  const height = (5.05 + random() * 0.40)*scale.y;
  const width = (1.98 + random() * 0.48)*scale.x;
  for (let arm = 0; arm < 6; arm++) {
    const yaw = angle + arm * Math.PI / 3 + 0.28 * random();
    const dx = Math.cos(yaw), dz = Math.sin(yaw);
    // The Steuart crowns interlock along the curb, with individual limbs
    // showing below uneven curtains of leaves in the court photograph.
    const reach = broadCrown ? .88 + .36 * random() : 1;
    const droop = broadCrown ? .55 + 1.55 * random() : 0;
    const elbow = new THREE.Vector3(x + dx * 0.72, (3.05 + random() * 0.35)*scale.y, z + dz * 0.54);
    limb(wood, fork, elbow, 0.11 + random() * 0.025);
    for (const offset of [-0.45, 0.45]) {
      const tip = new THREE.Vector3(x + dx * width * reach - dz * offset, height + random() * 0.45, z + dz * 1.48 * scale.z + dx * offset);
      if(spearFicus){
        // IMG_0212: fine grey forks show through below the clipped canopy.
        const crook=elbow.clone().lerp(tip,.48);
        crook.x-=dz*offset*.66;crook.z+=dx*offset*.66;
        limb(wood,elbow,crook,.073);limb(wood,crook,tip,.049);
        const side=tip.clone().lerp(crook,.32);
        side.x+=dz*offset*1.5;side.z-=dx*offset*1.5;side.y+=.21;
        limb(wood,crook,side,.036);
        for(let layer=0;layer<6;layer++){
          const crown=tip.clone().lerp(elbow,layer===0?.36:.10*random());
          const top=layer>=3;
          const shift=(random()-.5)*(top?1.35:1.00);
          crown.x+=-dz*shift+dx*(top?.24:.05);
          crown.z+=dx*shift+dz*(top?.24:.05);
          crown.y+=top?.49+.58*random():-.31+.33*random();
          const rot=new THREE.Quaternion().setFromEuler(new THREE.Euler(
            (random()-.5)*1.05,yaw+layer*1.8,(random()-.5)*.86,'YXZ'));
          const size=top?1.72+random()*.72:2.66+random()*.61;
          foliage.push(new THREE.Matrix4().compose(crown,rot,new THREE.Vector3(size,size*(top?.70:.79),1)));
          colors.push(new THREE.Color().setHSL(top?.235:.275,top?.36:.28,
            (top?.52:.30)+random()*.12,THREE.SRGBColorSpace));
        }
        continue;
      }
      limb(wood, elbow, tip, 0.07);
      if (broadCrown) {
        // Overlapping leaf sprays follow each limb from the shaded interior
        // to its drooping tip. Smaller outer sprays break up the crown edge.
        for (let spray=0; spray<10; spray++) {
          const fringe = spray%3===0;
          const t = fringe ? .84+.36*random() : .38+.65*random();
          const center = elbow.clone().lerp(tip, t);
          const across = (random()-.5)*(fringe ? .95 : 1.9);
          center.x += dx*.48 - dz*across;
          center.z += dz*.48 + dx*across;
          center.y += fringe
            ? -droop - 2.40*(t-.84) - .80*Math.max(0,-dz) + (random()-.5)*1.10
            : .92 - 1.7*Math.abs(t-.83) + (random()-.5)*1.65;
          const sun = Math.max(0, (center.y-height)/2);
          const tilt = .3 + random()*.85, roll = (random()-.5)*.9;
          const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(
            fringe ? tilt*.43 : tilt, yaw + spray*2.4, fringe ? roll*.54 : roll, 'YXZ'));
          const size = fringe ? 1.76 + random()*1.15 : 1.95 + random()*1.50;
          const matrix = new THREE.Matrix4().compose(center, rot, new THREE.Vector3(
            size*scale.x*(fringe ? .74 : 1.12),size*(fringe ? 1.54 : .87),1));
          const color = new THREE.Color().setHSL(.34 + random()*.035, .18 + random()*.11,
            (fringe ? .34 : .36) + sun*.25 + random()*.14, THREE.SRGBColorSpace);
          (fringe ? hangingSprays.matrices : foliage).push(matrix);
          (fringe ? hangingSprays.colors : colors).push(color);
        }
        continue;
      }
      for (let layer = 0; layer < 4; layer++) {
        const center = tip.clone().lerp(elbow, layer === 3 ? 0.29 : 0.10 * random());
        const sunlit = layer === 2;
        if (sunlit) center.y += 0.48 + 0.24 * random();
        const rot = new THREE.Quaternion().setFromEuler(new THREE.Euler(
          0.38 * random() - 0.19, yaw + layer * 0.87, random() * 0.30 - 0.15, 'YXZ'));
        foliage.push(new THREE.Matrix4().compose(center, rot, new THREE.Vector3((sunlit ? 2.5 : 3.55)*scale.x, (sunlit ? 1.52 : 2.55)*scale.y, 1)));
        colors.push(new THREE.Color().setHSL(0.277 + random() * 0.025, 0.25 + random() * 0.09,
          (sunlit ? 0.54 : 0.33) + random() * 0.13, THREE.SRGBColorSpace));
      }
    }
  }
}

// Section through the cut-stone base, in metres from the brick face. Each
// course is swept along the street, with its UVs at a constant physical scale.
function folgerStoneCourse(root, material, left, right, relief, section) {
  const profile = new THREE.Shape();
  section.forEach(([y, depth], i) => {
    if (i === 0) profile.moveTo(-depth, y);
    else profile.lineTo(-depth, y);
  });
  profile.closePath();
  const geometry = new THREE.ExtrudeGeometry(profile, { depth: right - left, bevelEnabled: false });
  geometry.rotateY(Math.PI / 2);
  geometry.translate(left, 0, relief);
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
    uv.setXY(i, Math.abs(normal.getX(i)) > .9 ? z : x,
      Math.abs(normal.getY(i)) > .7 ? z : y);
  }
  const stone = new THREE.Mesh(geometry, material);
  stone.castShadow = stone.receiveShadow = true;
  root.add(stone);
}

function folgerGranite() {
  const [sheet, ctx] = canvas(128);
  const pixels = ctx.createImageData(128, 128), random = mulberry(210);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const fleck = 203 + (random() - .5) * 19 - (random() < .08 ? 29 : 0);
    pixels.data.set([fleck, fleck - 1, fleck - 3, 255], i);
  }
  ctx.putImageData(pixels, 0, 0);
  const map = tex(sheet);
  return new THREE.MeshStandardMaterial({ map, roughness: .9, emissiveMap: map,
    emissive: '#e3e5e7', emissiveIntensity: .49 });
}

// The recessed basement lights occupy only the run between the service entry
// and the main building. The outer cap and lower water table bridge the lights.
function folgerStoneBase(root, stone, trim, iron, lo, hi, relief, lights) {
  const course = (left, right, section) => folgerStoneCourse(root, stone, left, right, relief, section);
  course(lo, hi, [[0, .025], [0, .24], [.13, .24], [.17, .20], [.22, .20], [.24, .175], [.24, .025]]);
  course(lo, hi, [[.71, .025], [.71, .175], [.76, .205], [.79, .205], [.83, .29],
    [.90, .29], [.93, .33], [.97, .33], [1.0, .26], [1.0, .025]]);
  const body = [[.24, .025], [.24, .175], [.71, .175], [.71, .025]];
  let start = lo;
  for (const [left, right] of lights) {
    course(start, left, body);
    // A dark sash set back behind the cut stone jambs and the sloping sill.
    const x = (left + right) / 2;
    trim(x, .24, relief + .041, right - left, .47, .026, iron);
    trim(x, .255, relief + .063, right - left, .025, .026, iron);
    trim(x, .24, relief + .064, .027, .47, .03, iron);
    start = right;
  }
  course(start, hi, body);
}

// The National Register survey (96000679, section 7) describes six bays on Spear,
// nine on Howard, and a lower warehouse with a single opening per floor.
// The shallow bronze-glass entry in the low wing is visible through the
// 201 Spear doors. The tree hides the latch in Matt’s view.
function folgerServiceDoor(lobby,root,mid,span,top,trim) {
  const left=mid-span/2,right=mid+span/2,split=mid+.08;
  const bronze=StreetReflections.tintedGlass(lobby.reflections.environment('spear'),{
    color:'#625b45',emissive:'#343123',reflectivity:.055,specular:'#777466',shininess:48,
  });
  bronze.name='Folger bronze entrance glass';
  const frame=new THREE.MeshStandardMaterial({color:'#282927',metalness:.42,roughness:.46});
  const sill=new THREE.MeshStandardMaterial({color:'#c0b8ab',emissive:'#696159',roughness:.84});
  trim((left+split)/2,.21,.044,split-left-.06,top-.30,.024,bronze);
  trim((split+right)/2,.21,.044,right-split-.05,top-.30,.024,bronze);
  trim(mid,.028,.065,span,.187,.031,frame);
  trim(mid,.016,.115,span,.018,.14,sill);
  for(const x of [left+.026,split,right-.026])trim(x,.037,.066,.052,top-.06,.036,frame);
  trim(mid,top-.09,.065,span,.09,.037,frame);
  trim(mid,top,.155,span+.12,.067,.23,sill);
  // The narrow door and its transom fill one tall opening beneath
  // the common belt course. The entry itself keeps its original height.
  const head=sharedBelt-.60;
  trim(mid,top+.067,.049,span,head-top-.067,.034,bronze);
  for(const x of [left+.028,mid,right-.028])
    trim(x,top+.067,.088,.056,head-top-.067,.066,frame);
  for(const y of [top+.85,head-.07])trim(mid,y,.087,span,.07,.068,frame);
  const [sheet,ctx]=canvas(80,88);
  ctx.fillStyle='#355a84';ctx.fillRect(0,0,80,88);
  ctx.strokeStyle=ctx.fillStyle='#e4edf2';ctx.lineWidth=5;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(36,17,6,0,2*Math.PI);ctx.fill();
  ctx.beginPath();ctx.moveTo(36,28);ctx.lineTo(38,47);ctx.lineTo(51,47);ctx.lineTo(60,64);ctx.lineTo(66,61);
  ctx.moveTo(38,37);ctx.lineTo(50,37);ctx.stroke();
  ctx.beginPath();ctx.arc(34,53,17,.20,4.46);ctx.stroke();
  const badge=new THREE.Mesh(new THREE.PlaneGeometry(.089,.100),
    new THREE.MeshBasicMaterial({map:tex(sheet,false)}));
  badge.position.set(split-.105,.30,.061);
  root.add(badge);
}

function folgerFront(lobby, a, b, building, bays, warehouse, onSpear) {
  const height = building.h;
  const width = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const bay = width / bays;
  const streetArch = onSpear && !warehouse;
  const openingFraction = streetArch ? 0.68 : 0.79;
  const groundSpring = sharedBelt - 0.5 - bay * openingFraction * 0.10;
  const root = new THREE.Group();
  // a → b runs left to right as seen from the sidewalk.
  root.rotation.y = Math.atan2(a[1] - b[1], b[0] - a[0]);
  root.position.set(a[0], 0, a[1]);
  lobby.group.add(root);

  const pixelsPerMetre = onSpear ? 64 : 40;
  const W = Math.ceil(width * pixelsPerMetre), H = Math.ceil(height * pixelsPerMetre);
  const [sheet, ctx] = canvas(W, H);
  const random = mulberry(onSpear ? 101 : 201);
  // Draw in metres with y up. The entire elevation shares one sheet, including
  // its projecting brickwork, so joints stay aligned at the edges of the bays.
  ctx.setTransform(W / width, 0, 0, -H / height, 0, H);
  ctx.fillStyle = onSpear ? '#c8ac9f' : '#825547';
  ctx.fillRect(0, 0, width, height);
  const brickColors = onSpear ? ['#b9776d', '#c08a7c', '#aa6d64', '#b77d73', '#a6645e', '#bb8178'] : ['#914f3c', '#8c4938', '#864634', '#985740', '#884b3a', '#93533e'];
  for (let row = 0; row * 0.086 < height; row++) {
    for (let x = row % 2 ? -0.16 : 0; x < width; x += 0.34) {
      ctx.fillStyle = brickColors[Math.floor(random() * brickColors.length)];
      ctx.fillRect(x, row * 0.086, 0.22, 0.075);
      ctx.fillStyle = brickColors[Math.floor(random() * brickColors.length)];
      ctx.fillRect(x + 0.23, row * 0.086, 0.10, 0.075);
    }
  }

  // In IMG_0212 the stretchers alternate by half a brick above each dark
  // recessed course. A separate seed keeps the existing upper windows stable.
  const lowerBrick=['#955e60','#8c5457','#9e6563','#895a5a','#985f60','#925a57'];
  if (onSpear) {
    const sampleBrick=mulberry(2412);
    const lowerHeight=Math.floor((warehouse ? height : upperBelt)/.086)*.086;
    ctx.fillStyle='#d8c9c4';
    ctx.fillRect(0,0,width,lowerHeight);
    for(let row=0;row*.086+.075<=lowerHeight;row++){
      for(let x=row%2?-.116:0;x<width;x+=.232){
        ctx.fillStyle=lowerBrick[Math.floor(sampleBrick()*lowerBrick.length)];
        ctx.fillRect(x,row*.086,.219,.075);
      }
    }
    for (let y = 1.16; y < height * 0.47; y += 0.516) {
      ctx.fillStyle='#6e5553';
      ctx.fillRect(0,y,width,.083);
      for(let x=0;x<width;x+=.119){
        ctx.fillStyle=lowerBrick[Math.floor(sampleBrick()*lowerBrick.length)];
        ctx.fillRect(x,y+.002,.109,.075);
      }
      ctx.fillStyle='rgba(25,15,17,.48)';
      ctx.fillRect(0,y,width,.077);
      ctx.fillStyle='#c6b4af';
      ctx.fillRect(0,y+.083,width,.012);
    }
  }
  const atlas = tex(sheet, false);
  const masonry = new THREE.MeshStandardMaterial({ map: atlas, roughness: 0.89 });
  // Cool daylight bounced onto the north-facing brick and deep window reveals.
  if (onSpear) {
    masonry.emissiveMap = atlas;
    masonry.emissive.set('#e1e4ee');
    masonry.emissiveIntensity = 0.44;
  }
  const iron = new THREE.MeshStandardMaterial({ color: '#2c2927', roughness: 0.64 });
  const terra = new THREE.MeshStandardMaterial({ color: '#9a604c', roughness: 0.82 });
  const granite = onSpear ? folgerGranite() : new THREE.MeshStandardMaterial({ color: '#998e82', roughness: .91 });
  const archGlass=streetArch ? new THREE.MeshStandardMaterial({name:'Folger recessed Spear glazing',
    color:'#48494a',emissive:'#242322',metalness:.48,roughness:.11,
    transparent:true,opacity:.69,depthWrite:false,
    envMap:lobby.reflections.environment('spearTraffic'),envMapIntensity:1.14}) : null;
  if (archGlass) lobby._folgerArchGlass=archGlass;
  const archFrame=streetArch ? new THREE.MeshStandardMaterial({color:'#33312e',roughness:.52,
    metalness:.28,side:THREE.DoubleSide}) : null;
  const trim = (x, y, z, w, h, d, mat) => lobby._box(w, h, d, mat, x, y, z, { parent: root });

  // The back plane carries the glass. Real openings cut into each forward
  // masonry face expose it, including the thickness of the arches at grazing angles.
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), masonry);
  glass.position.set(width / 2, height / 2, 0.012);
  glass.receiveShadow = true;
  root.add(glass);
  const levels = warehouse ? [.36, sharedBelt, 7.45, upperBelt]
    : [.45, sharedBelt, upperBelt, 13.02, 16.29];
  const panes = StreetReflections.tintedGlass(lobby.reflections.environment('spear'), {
    color: '#444846', reflectivity: .47, transparent: true, opacity: .52, depthWrite: false,
  });
  if (warehouse) warehouseReturn(lobby,building.ring,height,masonry,width,terra,granite);
  for (let i = 0; i < bays; i++) {
    const left = i * bay, mid = left + bay / 2;
    const wall = new THREE.Shape();
    wall.moveTo(left, 0); wall.lineTo(left + bay, 0);
    wall.lineTo(left + bay, height); wall.lineTo(left, height); wall.closePath();
    const recessed = onSpear ? i < 3 : Math.abs(i - (bays - 1) / 2) <= 1;
    const relief = recessed ? 0.16 : 0.34;
    // On the warehouse frontage only the middle panel has openings.
    if (!warehouse || i === Math.floor(bays / 2)) {
      for (let floor = 0; floor < levels.length; floor++) {
        const service = warehouse && floor === 0;
        const bottom = service ? 0.025 : levels[floor];
        const top = service ? sharedBelt-.60 : (levels[floor + 1] ?? (height - (warehouse ? 1.44 : .80))) - (floor === 0 ? .5 : .36);
        const span = service ? 1.40 : warehouse ? 1.02 : bay * (floor === 0 ? openingFraction : .69);
        const radius = span / 2;
        const rise = warehouse ? 0 : streetArch && floor === 0 ? top - groundSpring
          : floor === levels.length - 1 ? radius * .91 : floor < 2 ? radius * .32 : 0;
        const spring = top - rise;
        // A shallow segmental arch on the Spear storefront springs from
        // angled skewbacks. Its bricks radiate from below the opening.
        const segment = streetArch && floor === 0;
        const arcRadius = segment ? (radius * radius + rise * rise) / (2 * rise) : 0;
        const arcCenter = top - arcRadius;
        const arcStart = segment ? Math.atan2(spring - arcCenter, radius) : 0;
        const opening = new THREE.Path();
        opening.moveTo(mid - radius, bottom);
        opening.lineTo(mid - radius, spring);
        if (segment) opening.absarc(mid, arcCenter, arcRadius, Math.PI - arcStart, arcStart, true);
        else if (rise) opening.absellipse(mid, spring, radius, rise, Math.PI, 0, true);
        opening.lineTo(mid + radius, spring);
        opening.lineTo(mid + radius, bottom); opening.closePath();
        wall.holes.push(opening);

        // Splayed bricks over each arch. Their mortar lines follow the arch.
        if (segment) {
          folgerArchBrickwork(ctx,mid,arcCenter,arcRadius,arcStart,Math.PI-2*arcStart,.46,lowerBrick);
        } else if (warehouse && floor!==2) {
          // Splayed brick heads at the entry, second and fourth levels.
          const h=service ? .46 : .32;
          for(let k=0;k<15;k++){
            const t=k/15,v=(k+.94)/15;
            ctx.fillStyle=lowerBrick[k%lowerBrick.length];
            ctx.beginPath();
            ctx.moveTo(mid+span*(t-.5),top);
            ctx.lineTo(mid+span*(v-.5),top);
            ctx.lineTo(mid+(span+.32)*(v-.5),top+h);
            ctx.lineTo(mid+(span+.32)*(t-.5),top+h);
            ctx.closePath();ctx.fill();
          }
        } else if (rise) {
          const ring = 0.27;
          const start = 0, sweep = Math.PI;
          const rx = radius, ry = rise;
          const cy = spring;
          const count = 19;
          for (let j = 0; j < count; j++) {
            const t0 = start + j * sweep / count, t1 = start + (j + .94) * sweep / count;
            ctx.beginPath();
            ctx.ellipse(mid, cy, rx + ring, ry + ring, 0, t0, t1);
            ctx.ellipse(mid, cy, rx, ry, 0, t1, t0, true);
            ctx.closePath();
            ctx.fillStyle = brickColors[j % brickColors.length]; ctx.fill();
          }
        }
        ctx.save();
        ctx.beginPath(); ctx.moveTo(mid - radius, bottom); ctx.lineTo(mid - radius, spring);
        if (segment) ctx.arc(mid, arcCenter, arcRadius, Math.PI - arcStart, arcStart, true);
        else if (rise) ctx.ellipse(mid, spring, radius, rise, 0, Math.PI, 0, true);
        ctx.lineTo(mid + radius, spring); ctx.lineTo(mid + radius, bottom); ctx.closePath(); ctx.clip();
        const reflection = ctx.createLinearGradient(0, bottom, 0, top);
        reflection.addColorStop(0, floor ? '#5c6261' : '#44403a');
        reflection.addColorStop(0.56, floor ? '#48545a' : '#393d3c');
        reflection.addColorStop(1, '#899599');
        ctx.fillStyle = reflection; ctx.fillRect(mid - radius, bottom, span, top - bottom);
        // Reflections vary continuously across adjacent panes of a window.
        const edge = mid - radius + random() * span;
        ctx.fillStyle = 'rgba(35,40,42,0.39)';
        ctx.fillRect(edge, bottom, span, top - bottom);
        if (floor > 0 && random() < 0.38) {
          ctx.fillStyle = 'rgba(196,181,154,0.58)';
          ctx.fillRect(mid - radius, top - 0.45 - random() * 0.9, span, 1.5);
        }
        if (random() < 0.42) {
          ctx.fillStyle = '#c6bda3';
          ctx.fillRect(mid - radius + 0.29, top - 0.56, span * 0.35, 0.055);
        }
        ctx.fillStyle = '#272c2e';
        ctx.fillRect(mid - 0.035, bottom, 0.07, top - bottom);
        ctx.fillRect(mid - radius, top - Math.max(0.66, rise), span, 0.075);
        if (floor === 0) {
          const head = bottom + 2.28;
          ctx.fillRect(mid - radius, head, span, 0.09);
          ctx.fillStyle = 'rgba(157,145,123,0.40)';
          ctx.fillRect(mid - radius, bottom + 0.12, span, 0.32);
          if (warehouse || recessed) {
            ctx.fillStyle = '#262c2d';
            for (const side of [-1, 1]) ctx.fillRect(mid + side * span * 0.31, bottom, 0.07, 2.28);
            ctx.fillStyle = '#b0aca1';
            for (const side of [-1, 1]) ctx.fillRect(mid + side * 0.11, bottom + 0.82, 0.035, 0.48);
          }
        }
        if (floor > 0) folgerSash(root,trim,opening,panes,iron,mid,radius,bottom,spring,top,warehouse);
        if (segment) {
          folgerArchInfill(root,trim,archGlass,archFrame,mid,radius,arcCenter,arcRadius,arcStart,bottom,relief,i===0);
        }
        if (service && onSpear) folgerServiceDoor(lobby,root,mid,span,2.38,trim);
        if (service) {
          ctx.fillStyle = '#655d50';
          ctx.fillRect(mid - radius, bottom, span, top - bottom);
          ctx.fillStyle = '#34332e';
          ctx.fillRect(mid - radius, bottom, 0.085, top - bottom);
          ctx.fillRect(mid - radius, top - 0.11, span, 0.11);
          ctx.fillStyle = '#b5b1a0';
          ctx.fillRect(mid + radius - 0.16, 0.93, 0.055, 0.19);
        }
        ctx.restore();
        if (floor) trim(mid, bottom - 0.105, relief, span + 0.22, 0.105, 0.22, terra);
      }
    }
    const addRelief = (shape, depth, setback) => {
      const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8 });
      const pos = geo.getAttribute('position'), uv = geo.getAttribute('uv');
      for (let j = 0; j < pos.count; j++) uv.setXY(j, pos.getX(j) / width, pos.getY(j) / height);
      geo.translate(0, 0, setback);
      const face = new THREE.Mesh(geo, masonry);
      face.castShadow = face.receiveShadow = true;
      root.add(face);
    };
    addRelief(wall, relief, 0.025);
    if (!warehouse) {
      // One continuous arch frames the top three floors and their brick spandrels.
      const base = levels[2] - 0.20, cap = height - 0.25;
      const radius = bay * 0.395, spring = height - .80 - 0.36 - bay * 0.345 * 0.91;
      const surround = new THREE.Shape();
      surround.moveTo(left, base); surround.lineTo(mid - radius, base);
      surround.lineTo(mid - radius, spring);
      surround.absellipse(mid, spring, radius, radius * 0.91, Math.PI, 0, true);
      surround.lineTo(mid + radius, base); surround.lineTo(left + bay, base);
      surround.lineTo(left + bay, cap); surround.lineTo(left, cap); surround.closePath();
      addRelief(surround, 0.13, relief + 0.025);
      // Recessed brick spandrels separate the stacked windows, inside
      // the continuous high arch. Keep the sills independent of its frame.
      for(const y of levels.slice(3)){
        const half=bay*.326;
        const panel=new THREE.Shape();
        panel.moveTo(mid-half,y-.33);
        panel.lineTo(mid+half,y-.33);
        panel.lineTo(mid+half,y-.135);
        panel.lineTo(mid-half,y-.135);
        panel.closePath();
        addRelief(panel,.061,relief+.025);
      }
    }
    if (onSpear) {
      // Only solid masonry gets a plinth. Stop the mouldings at the door jambs.
      const gap = warehouse ? (i === Math.floor(bays / 2) ? 1.40 : 0) : bay * openingFraction;
      const intervals = gap ? [[left, mid - gap / 2], [mid + gap / 2, left + bay]] : [[left, left + bay]];
      for (const [lo, hi] of intervals) {
        const cx = (lo + hi) / 2;
        if (!warehouse) {
          folgerStoneBase(root, granite, trim, iron, lo, hi, relief, []);
        } else if (i === Math.floor(bays / 2)) {
          // The warehouse has one continuous footing on each side of its door.
          if (hi < mid) {
            folgerStoneBase(root, granite, trim, iron, 0, hi, relief, []);
          } else {
            const span = width - lo;
            const lights = [.22, .44, .66].map(f => [lo + span * f, lo + span * (f + .17)]);
            folgerStoneBase(root, granite, trim, iron, lo, width, relief, lights);
          }
        }
        // A projecting brick lip casts a narrow shadow between each band.
        // Use the elevation UVs so its brickwork registers with the wall.
        const stop = warehouse ? levels[1] - 0.5 : groundSpring;
        for (let y = 1.16; y < stop; y += 0.516) {
          const lip = trim(cx, y + 0.083, relief + 0.04, hi - lo, 0.065, 0.095, masonry);
          const { position, uv } = lip.geometry.attributes;
          for (let n = 0; n < position.count; n++) {
            uv.setXY(n, (position.getX(n) + cx) / width, (position.getY(n) + lip.position.y) / height);
          }
        }
      }
    }
    // Rusticated pilasters rise from a light granite plinth. Fine grooves keep
    // their courses distinct from the recessed spandrels between the windows.
    for (const x of [left + 0.02, left + bay - 0.29]) {
      if (!onSpear) trim(x + 0.135, 0, relief, 0.27, 1.05, 0.18, granite);
      ctx.fillStyle = 'rgba(49,30,25,0.44)';
      for (let y = 1.05; y < height - 0.5; y += 0.52) ctx.fillRect(x, y, 0.27, 0.035);
    }
    const balconyBay = onSpear ? bays - 4 : Math.floor(bays / 2);
    if (i === (warehouse ? 1 : balconyBay)) {
      for (const f of levels.slice(1)) {
        const y = f - 0.10, w = warehouse ? 1.74 : bay * 0.78;
        trim(mid, y, 0.62, w, 0.10, 0.98, iron);
        trim(mid, y + 0.90, 1.09, w, 0.055, 0.055, iron);
        for (const side of [-1, 1]) trim(mid + side * w / 2, y + 0.90, 0.62, 0.055, 0.055, 0.98, iron);
        for (let j = 0; j <= 14; j++) trim(mid + (j / 14 - 0.5) * w, y + 0.10, 1.09, 0.033, 0.80, 0.033, iron);
      }
    }
  }
  for (const y of [sharedBelt,upperBelt]) trim(width / 2, y - .23, .20, width, .15, .56, terra);
  if (warehouse) {
    warehousePanels(trim,masonry,terra,width,height);
    return;
  }
  trim(width / 2, height - 0.58, 0.17, width, 0.17, 0.50, terra);
  trim(width / 2, height - 0.23, 0.32, width + 0.12, 0.23, 0.80, terra);
  for (let x = 0.3; x < width; x += 0.58) trim(x, height - 0.42, 0.49, 0.20, 0.21, 0.25, terra);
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

function asphaltTexture(axis) {
  const size = axis === 'z' ? 512 : 256;
  const [c, x] = canvas(size);
  x.fillStyle = '#4a4b4d';
  x.fillRect(0, 0, size, size);
  for (let i = 0; i < 4000 * (size / 256) ** 2; i++) {
    const v = 50 + Math.random() * 60;
    x.fillStyle = `rgba(${v},${v},${v + 2},0.5)`;
    x.fillRect(Math.random() * size, Math.random() * size, 1.5, 1.5);
  }
  for (let i = 0; i < 6; i++) {
    x.strokeStyle = 'rgba(20,20,20,0.35)';
    x.lineWidth = 1.2;
    x.beginPath();
    x.moveTo(Math.random() * size, Math.random() * size);
    x.lineTo(Math.random() * size, Math.random() * size);
    x.stroke();
  }
  if (axis) {
    // Map one full section across the street. Keep the worn bands aligned
    // with traffic and darken the asphalt seam where the gutter pan ends.
    // Transpose the cross section for Howard, with the first texel
    // at the far curb. Use the same lane centres as the moving cars.
    const howard = axis === 'z';
    if (howard) x.setTransform(0,1,1,0,0,0);
    const [start,end] = howard ? [HOWARD.far,HOWARD.near] : [SPEAR.near,SPEAR.far];
    const scale = size / (end-start);
    const stripe = (z, radius, color) => {
      const y = (z - start) * scale, r = radius * scale;
      const gradient = x.createLinearGradient(0, y - r, 0, y + r);
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(.5, color);
      gradient.addColorStop(1, 'transparent');
      x.fillStyle = gradient;
      x.fillRect(0, y - r, c.width, 2 * r);
    };
    for (const lane of LANES) {
      if (lane.axis !== axis) continue;
      stripe(lane.c, 1.85, 'rgba(177,173,163,.15)');
      for (const side of [-1, 1]) stripe(lane.c + side * .78, .55, 'rgba(28,30,32,.24)');
    }
    for (const edge of [start + .44, end - .44]) stripe(edge, .19, 'rgba(21,22,24,.62)');
  }
  return tex(c);
}

// IMG_0208: flamed, speckled granite with a recessed sand joint. The
// estimated 13 × 10 cm Spear setts turn end-on at the straight entrance drain.
function frontageGranite(header = false) {
  const color = header ? new URL('./textures/spear-sett-header.webp',import.meta.url)
    : new URL('./textures/spear-setts.webp',import.meta.url);
  const relief = header ? new URL('./textures/spear-sett-header-relief.webp',import.meta.url)
    : new URL('./textures/spear-setts-relief.webp',import.meta.url);
  const wrap = header ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  const map=stoneTexture(color,wrap), bumpMap=stoneTexture(relief,wrap);
  bumpMap.colorSpace=THREE.NoColorSpace;
  if (!header) {
    map.repeat.setScalar(1/1.2);
    bumpMap.repeat.copy(map.repeat);
  }
  const granite=new THREE.MeshStandardMaterial({map,bumpMap,bumpScale:.0055,roughness:.89});
  // The open curb in IMG_0212 picks up cool skylight. The canopy still shades
  // the header and the band against the entrance in the reverse sidewalk view.
  const kiosk=SPEAR_PAY_STATIONS[0];
  granite.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 settPosition;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nsettPosition=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader='varying vec2 settPosition;\n'+shader.fragmentShader.replace('#include <lights_fragment_end>',
      `#include <lights_fragment_end>
       // The outer setts already see most of the sky a step beyond the canopy.
       float openSky=smoothstep(9.8,13.2,settPosition.y);
       float frontage=smoothstep(-7.,-4.,settPosition.x)*(1.-smoothstep(13.,16.,settPosition.x));
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.94,1.29,1.68)*frontage*openSky;
       // Reflected sky across the plaza and contact shade along the return.
       float court = smoothstep(42.5,43.8,settPosition.x)*(1.-smoothstep(56.,58.,settPosition.x));
       reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.37,.40,.43)*court;
       // A tight contact line and a wider soft falloff outside the stone
       // collars and smaller iron grates. Keep the shade circular across joints.
       vec2 dx=abs(settPosition.x-vec2(${entranceWells.join(',')}));
       vec2 outer=abs(settPosition.x-vec2(${outerWells.join(',')}));
       float dz=settPosition.y-${wellZ};
       float gap=min(length(vec2(min(dx.x,dx.y),dz))-.86,
                     length(vec2(min(outer.x,outer.y),dz))-.68);
       // Repeat the falloff on the garden side, changing to a square
       // distance field where the iron castings meet the courtyard.
       float station=round((settPosition.x-${gardenWells[0]}.0)/${treePitch});
       float treeX=clamp(station,0.,${gardenWells.length-1}.0)*${treePitch}+${gardenWells[0]}.0;
       float ax=abs(settPosition.x-treeX);
       gap=min(gap,treeX<=${EAST_X} ? length(vec2(ax,dz))-.675 : max(ax,abs(dz))-.8);
       gap=min(gap,length(vec2(settPosition.x-(${cornerWell}),dz))-.675);
       // Match the contact to the fixture footprints on both sides
       // of the joint between the last course and the curb cap.
       if(abs(dz)<1.1){
         vec3 lamps=abs(settPosition.x-vec3(${spearLights.map(x=>x.toFixed(2)).join(',')}));
         gap=min(gap,length(vec2(min(lamps.x,min(lamps.y,lamps.z)),settPosition.y-${SPEAR.near-.5}))-.12);
         vec4 meters=abs(settPosition.x-vec4(${spearMeters.map(x=>x.toFixed(1)).join(',')}));
         float nearest=min(min(meters.x,meters.y),min(meters.z,meters.w));
         gap=min(gap,length(vec2(nearest,settPosition.y-${SPEAR.near-.35}))-.04);
         gap=min(gap,distance(settPosition,vec2(${hydrantSite.join(',')}))-.15);
         vec2 cabinet=abs(settPosition-vec2(${kiosk.x},${kiosk.z}))-vec2(.14,.15);
         gap=min(gap,length(max(cabinet,0.))-.015);
       }
       float contact=mix(.43,1.,smoothstep(-.004,.028,gap))
                    *mix(.65,1.,smoothstep(.0,.16,gap));
       // Continue the shade of the two parked cars across the last course
       // and the curb nose, with a narrow bedding seam at the back edge.
       float postGap=distance(settPosition,vec2(${curbPostSite.join(',')}))-.075;
       contact*=mix(.22,1.,smoothstep(-.003,.025,postGap))*mix(.66,1.,smoothstep(0.,.11,postGap));
       vec2 cars=abs(settPosition.x-vec2(${entranceParking.join(',')}));
       float body=1.-smoothstep(1.83,2.64,min(cars.x,cars.y));
       contact*=1.-.36*body*smoothstep(14.38,15.,settPosition.y);
       float approach=smoothstep(16.7,17.,settPosition.x)*(1.-smoothstep(57.8,58.,settPosition.x));
       float wallGap=abs(settPosition.x-42.6);
       contact*=1.-.54*(1.-smoothstep(.01,.7,wallGap))*(1.-smoothstep(8.8,9.45,settPosition.y));
       contact*=1.-.32*max(frontage,approach)*(1.-smoothstep(0.,.035,abs(settPosition.y-${SPEAR.near-CURB_W})));
       reflectedLight.directDiffuse*=contact;
       reflectedLight.indirectDiffuse*=contact;`);
  };
  return granite;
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

// The panorama resolves the dark open field, long loops and flashes of rust.
// Its individual marks and the estimated 1.78 × 1.92 m dimensions are approximate.
function spearWindowRelief(){
  const group=new THREE.Group(),random=mulberry(208);
  group.name='Spear lounge window relief';
  const width=1.78,height=1.92,cols=21,rows=11;
  // Two cutout planes give the overlapping strands a little depth from the
  // sidewalk without tessellating the outline of every opening.
  const sheet=new THREE.PlaneGeometry(width,height);
  for(const [color,offset] of [['#794f40',0],['#513832',.016]]){
    const [c,ctx]=canvas(768,640);
    ctx.fillStyle=color;ctx.fillRect(0,0,c.width,c.height);
    for(let i=0;i<180;i++){
      ctx.fillStyle=i%3?'#67453b':'#95563f';
      ctx.fillRect(random()*c.width,random()*c.height,1+random()*9,8+random()*56);
    }
    ctx.globalCompositeOperation='destination-out';
    const pitch=(c.width-8)/cols;
    for(let col=0;col<cols;col++){
      let y=4;
      while(y<c.height-17){
        const h=Math.min(c.height-4-y,c.height/rows*(.46+random()*1.32));
        const wave=Math.sin(col*.83+y*.017+offset*156)*.16*pitch;
        const x=4+pitch*(col+.5)+wave,r=pitch*(.27+.20*random()),bend=(random()-.5)*.39*pitch;
        ctx.beginPath();ctx.moveTo(x-r,y+.22*h);
        ctx.quadraticCurveTo(x-r+bend,y,x-.04*r,y);
        ctx.quadraticCurveTo(x+r,y,x+r,y+.28*h);
        ctx.bezierCurveTo(x+r-bend,y+.44*h,x+r,y+.86*h,x+.48*r,y+h);
        ctx.quadraticCurveTo(x-r*.74,y+h,x-r,y+.74*h);
        ctx.closePath();ctx.fill();y+=h+2+random()*4;
      }
    }
    const material=new THREE.MeshStandardMaterial({map:tex(c,false),alphaTest:.39,
      roughness:.75,side:THREE.DoubleSide});
    const layer=new THREE.Mesh(sheet,material);
    layer.position.z=offset;layer.castShadow=layer.receiveShadow=true;group.add(layer);
  }
  return group;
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
