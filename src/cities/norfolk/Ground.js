import * as THREE from 'three';
import { breathe } from '../../render/Backstage.js'; // (the build stops for breath between its steps)
import { quality } from '../../render/Quality.js';
import { CityMap } from '../CityMap.js';
import { nearbyPartRanges, nearbySegmentRanges, nearbyTriangleRanges, packedTriangleRanges } from '../shared/StaticRange.js';
import { Traffic } from '../../vehicles/Traffic.js';
import { makeCar } from '../../vehicles/Cars.js';
import { junctionPhase, norfolkRoutes } from './Traffic.js';
import { BEARING, WALK, toward } from './frame.js';
import { plan, MEWS, PLAZA, strips, lay, counts, SCOPE_ARENA, CHRYSLER_HALL } from './plan.js';
import { boulevardIslands, hallApproach, hallDrive, garageDrive, rotundaApproach } from './SaintPauls.js';
import { paveApproach } from './Median.js';
import { arenaGardens, arenaRoad, brambletonStreet, hotelTerrace, courtDrive, hotelLoop, northCourt, poseyDrive,
  pressAisle, hotelAvenue, scopeAvenue, westboundApproach, scopeDrives, stationDrive } from './BrambletonStreet.js';
import { hotelVerge, monticelloNorth, olneyFork, starkeRoad } from './MonticelloNorth.js';
import { boushGardens } from './props/BoushGardens.js';
import { bankStreet, bankGarageDrive } from './BankStreet.js';
import { collegeLaneId, eastWilsonId, granbyStreet, granbyDrive, granbyMainId, hotelLaneId, madisonId, wilsonId } from './GranbyStreet.js';
import { kindredStreet, poseyLane } from './KindredStreet.js';
import { poseyCourts } from './PoseyLane.js';
import { boushStreet, townPointLane, harbourDrive, bankLanes, exchangeLanes, greensLanes, mewsLanes, studioApproach, yorkAisle, yorkLoadingLane } from './BoushStreet.js';
import { GREEN, garageLane, greenCrossing, greenPaths, greenStreets, greenTerrace } from './MacArthurGreen.js';
import { plazaApproach, plazaFork } from './PlazaApproach.js';
import { boulevards } from './Boulevards.js';
import { Shadows } from './Shadows.js';
import { Flat, Massing } from './geometry.js';
import * as surface from './materials.js';
import { Parts } from './landmarks/parts.js';
import { assemblyDrive, monticelloMedian, platformRise, stationAprons, warehouseDrive } from './MonticelloMedian.js';
import { addMonticello } from './landmarks/Monticello.js';
import { stationPlanting } from './landmarks/FireStation.js';
import { addCharlotte, charlottePaving } from './landmarks/Charlotte.js';
import { streetChunks, streetProps, avenueProps, stationProps, gardenSeats } from './streetChunks.js';
import { isTransitCenter, transitCenter } from './landmarks/TransitShelters.js';
import { transitAprons } from './landmarks/TransitCenter.js';
import { andrews } from './landmarks/Andrews.js';
import { bendFootprint } from './landmarks/FreemasonBend.js';
import { myersCourt } from './landmarks/FreemasonCorner.js';
import { fountainId, fountainPark } from './landmarks/FountainPark.js';
import { addDowntown } from './landmarks/Downtown.js';
import { marketDrives, marketStreet } from './MarketStreet.js';
import { cinemaFootprint, greenFront, greenPaving, marketFront } from './landmarks/MacArthur.js';
import { isKindred, kindred, kindredFootprint } from './landmarks/Kindred.js';
import { broadcastBlock, westOffice } from './landmarks/BroadcastBlock.js';
import { hotelFootprint, residenceInn } from './landmarks/BoushGateway.js';
import { granbyStudios } from './landmarks/GranbyStudios.js';
import { martin } from './landmarks/Martin.js';
import { addBoush } from './landmarks/Boush.js';
import { bankFootprint, bankId } from './landmarks/BoushBank.js';
import { epworth, epworthId, epworthWalls } from './landmarks/Epworth.js';
import { addExchangeBlock } from './landmarks/Exchange.js';
import { addSkyline } from './landmarks/Skyline.js';
import { watersideDrive } from './WatersideDrive.js';
import { garageId as watersideDeckId, garageWalls } from './landmarks/WatersideHall.js';
import { hotelWalk } from './landmarks/MainHotel.js';
import { financialWalk, libraryRoad, libraryWalk } from './AtlanticStreet.js';
import { addFrontage, distantFront, facesPlaza, wallTones } from './landmarks/Frontage.js';
import { hagueCenter, hagueId } from './landmarks/HagueCenter.js';
import { westEdge } from './landmarks/WestEdge.js';
import { parishFootprint, parishId } from './landmarks/ParishHall.js';
import { northEdge } from './landmarks/NorthEdge.js';
import { southEdge } from './landmarks/SouthEdge.js';
import { eastEdge, marinerReturn } from './landmarks/EastEdge.js';
import { marinerFootprint } from './landmarks/MarinerShops.js';
import { macArthurMemorial, memorialWalls } from './landmarks/MacArthurMemorial.js';
import { westWalks } from './props/WestWalks.js';
import { memorialCourt } from './props/MemorialCourt.js';
import { northWalks } from './props/NorthWalks.js';
import { youngWalks } from './props/YoungWalks.js';
import { eastWalks } from './props/EastWalks.js';
import { southWalks } from './props/SouthWalks.js';
import { customHouse, customHouseId } from './landmarks/CustomHouse.js';
import { martinsLane } from './landmarks/MartinsLane.js';
import { academyId, academyGarden, buildAcademy } from './landmarks/NorfolkAcademy.js';
import { canopyId, exhibitionCanopy } from './landmarks/ExhibitionCanopy.js';
import { addBoulevard, bendFront, olneyFront, terraceLawns } from './landmarks/Boulevard.js';
import { addEastBrambleton, eastCorner } from './landmarks/EastBrambleton.js';
import { Brambleton, brambletonGround } from './landmarks/Brambleton.js';
import { addGranbyApproach } from './landmarks/GranbyApproach.js';
import { addAutoRow } from './landmarks/AutoRow.js';
import { southRow } from './landmarks/GranbySouth.js';
import { granbyCorners } from './landmarks/GranbyCorners.js';
import { addGranbyRow } from './landmarks/GranbyRow.js';
import { Granby } from './landmarks/Granby.js';
import { buildPodium, STREET } from './landmarks/Podium.js';
import { garagePlanting } from './landmarks/ScopeGarage.js';
import { buildScopePlaza } from './landmarks/ScopePlaza.js';
import { FLAG_COUNT, SEAT_PITCH } from './landmarks/Terrace.js';
import { surfaceLots } from './props/SurfaceLots.js';
import { parkInLots } from './props/Parking.js';
import { buildSignals } from './props/Signals.js';
import { buildChryslerBenches } from './props/ChryslerBenches.js';
import { buildGreenBenches } from './props/GreenBenches.js';
import { brambletonCrossings } from './props/BrambletonCrossings.js';
import { inletSeat, saintPaulsCrossings } from './props/SaintPaulsCrossings.js';
import { boulevardBenches } from './props/BoulevardBenches.js';
import { boulevardWalk } from './props/BoulevardWalk.js';
import { granbyWalk } from './props/GranbyWalk.js';
import { AvenueSlabs, sidewalkSites } from './props/BrambletonWalk.js';
import { promenade, waterfrontFloor, waterfrontZone } from './Promenade.js';
import { townPointFestival } from './landmarks/TownPointDetails.js';
import { marketApproach } from './props/MarketApproach.js';
import { waterfront, watersideWaterfront, watersideBuildings } from './landmarks/WatersideWaterfront.js';
import { greenLampSites } from './props/LampSites.js';
import { chart } from './chart.js';
import { STOPS } from './tour.js';

/**
 * Norfolk at street level: Scope Plaza and downtown round it.
 *
 * It's the game's street, as world/Lobby.js is San Francisco's: the same few things are asked of
 * it (`ready`, `enter`, `leave`, `update`, the lists a walker keeps to, the ground's height and its
 * names), so everything that walks a street walks this one: Explore and its camera, your
 * character, the edge pegs, the stream's walker and its map. It's still called 'lobby' where the
 * game says which world you're in; here that only means the ground.
 *
 * The scene starts with the map (plan.js: OpenStreetMap's data, kept in the repo):
 *
 *   the ground     pale land; lawns, car parks and the plaza's paving as their outlines; every
 *                  street as a ribbon of asphalt between two kerb lines; sidewalks; crossings
 *   the buildings  each footprint drawn up to its height as a plain block, in a few quiet tones,
 *                  with windows and cornices around the plaza
 *   the landmarks  Norfolk Scope's arena and Chrysler Hall, the pool and its gardens, made by hand (landmarks/)
 *   the light      a summer evening's sun from a little north of west, low enough to throw every
 *                  block's shadow across the street; a clear sky, warm toward the sun
 */
/**
 * Where the sun is: its compass bearing and how high (degrees). About seven on an evening in June:
 * it's come round north of west, so it lights the arena and Chrysler Hall's front across the plaza,
 * and the bank's tower south of the plaza throws its shadow along Charlotte Street and not over them.
 */
const SUN = { bearing: 285, elevation: 26 };
/** The haze far-off things go into, and the sky's colour at the horizon (the same, so the land has no edge). */
const HAZE = '#d2dce3';
/** How far round you shadows are drawn (m), on foot. (A picture from further off asks for more: photo.) */
const SHADOWS = 120;
/** The camera never needs to know of a wall further from you than this (m). */
const NEAR = 18;
const CELL = 24;
// Test the two triangles of each glass face together. Trim the ends of the
// draw in panel order, or skip it entirely when only the gaps are in view.
const SCREEN_RANGES = { cameraOnly: true, cullRanges: true, rangeSize: 2 };
// A paving batch can jump between blocks or circle a single tree well.
// Split at those jumps and cap dense runs without reordering the slabs.
function slabRanges(slabs) {
  return { cullRanges: 'compact', rangeSize: nearbyTriangleRanges(slabs.at, 32, 192) };
}
// Capture the option before the game tidies the address, so ?npcs=0 skips the download.
const WITH_PEDESTRIANS = new URLSearchParams(globalThis.location?.search ?? '').get('npcs') !== '0';

export class Ground {
  constructor(game, explore) {
    this.game = game;
    this.explore = explore;
    this.group = new THREE.Group();
    this.group.name = 'norfolk';
    this.group.visible = false;
    /** What a walker's pushed out of: every building's footprint, a row at a time (plan.js: strips). */
    this.colliders = [];
    this.spots = [];
    /** The original downtown floor and its extension to the public quays. */
    this.rects = waterfrontFloor();
    this.camRects = [{ minX: WALK.minX - 30, maxX: WALK.maxX + 30, minZ: WALK.minZ - 30, maxZ: WALK.maxZ + 30, top: 160 }];
    /** The walls near you, for the camera: a few dozen of `colliders`, chosen again as you move (_nearby). */
    this.camBlocks = [];
    this.active = false;
    this._built = null;
    this._focus = null;
    game.scene.add(this.group);
  }

  /** Builds it the first time; resolves when it's ready. */
  ready() {
    return (this._built ??= this._build().catch((e) => {
      console.error('norfolk', e);
      this._built = null;
    }));
  }

  zoneAt(x, z) {
    return waterfrontZone(x, z) ?? this.laid.zone(x, z);
  }

  /** Steps from the street to the plaza, the pool terrace, hall, academy and Andrews. */
  groundAt(x, z) {
    const platform = platformRise(x, z);
    if (platform) return STREET + platform;
    const step = this.customHouse?.groundAt(x, z);
    if (step != null) return step;
    return this.andrews?.groundAt(x, z) || this.academy?.groundAt(x, z) || this.hall?.groundAt(x, z) ||
      this.gardens?.groundAt(x, z) || this.podium?.groundAt(x, z) || 0;
  }

  surfaceAt() {
    return 'concrete';
  }

  /** Is this roadway? (The stream's walker keeps to the sidewalk where it can, and its map draws the streets from this.) */
  roadAt(x, z) {
    return this.laid.road(x, z);
  }

  // ------------------------------------------------------------------ build

  async _build() {
    const shadows = new Shadows(), benches = [], mass = new Massing();
    this.chunks = streetChunks(this, shadows, benches, mass);
    const [people] = await Promise.all([
      WITH_PEDESTRIANS ? import('./Pedestrians.js') : null,
      this.chunks.prefetch(),
      breathe(),
    ]);
    this._makePedestrians = people?.norfolkPedestrians;
    this._lights();
    this._sky();
    await breathe();
    this._land();
    await breathe();
    watersideWaterfront(mass, this._lay.bind(this));
    await this._streets(shadows, mass);
    await this.chunks.preloadIds(['brambleton-fittings', 'granby-fittings', 'saint-pauls-fittings', 'town-point-furniture']);
    this._sidewalkSites = null;
    const festival = new THREE.Group();
    this.parkSpray = townPointFestival({ mass, group: festival, colliders: this.colliders, shadows, street: STREET });
    // Use each fountain's full spray envelope when CityChunks measures the group.
    festival.traverse(({ isPoints, geometry }) => {
      if (isPoints && geometry.boundingSphere) {
        geometry.boundingBox = geometry.boundingSphere.getBoundingBox(new THREE.Box3());
      }
    });
    // Keep translucent jets in draw order. Split the stage rigging at gaps
    // between towers and cap dense runs along the canopy cables.
    const foam = surface.foam(), rigging = surface.aluminium(), canopy = surface.flagCloth(), mist = surface.spray();
    this.chunks.addStatic('town-point-festival', festival, {
      cullRanges: mesh => mesh.isMesh || mesh.material === mist,
      // Each jet starts with 34 drops spanning the nozzle and at least
      // half its nominal height. Allow (1.08 - 0.5) × 3.48 m of extra
      // rise on the tallest jet. Lateral drift adds less than a metre.
      rangePadding: mesh => mesh.isPoints ? 2.1 : 0,
      rangeSize({ material, geometry, isPoints }) {
        if (isPoints) return 34;
        if (geometry instanceof THREE.CircleGeometry) return 8; // North Gate pool sectors
        const xyz = geometry.attributes.position.array;
        if (material === foam) return nearbyTriangleRanges(xyz, 0.75);
        if (material === rigging) return nearbyTriangleRanges(xyz, 6, 192);
        // Follow the fabric indices so a range ends when the next row
        // starts across the canopy. Cap each run at half a row.
        if (material === canopy) return nearbyTriangleRanges(xyz, 11, 60, geometry.index?.array);
        return 36;
      },
    });
    await breathe();
    this._buildings(shadows, mass);
    await breathe();
    await this.chunks.preloadIds(['arena', 'pavilion', 'hall']);
    this._landmarks(shadows, benches);
    await breathe();
    await this.chunks.preloadIds(['lamps-downtown', 'railings-granby', 'railings-quay']);
    await this.chunks.preloadIds(['trees-downtown', 'trees-brambleton', 'trees-saint-pauls']);
    // Keep each pad or disc together so a range never bridges distant
    // streets. Overlapping gradients still draw in their original order.
    this.chunks.addStatic('contact-shade', shadows.mesh(), {
      cameraOnly: true, cullRanges: 'compact', rangeSize: shadows.rangeSizes,
    });
    await breathe();
    this._walls();
    await breathe();
    /** The ground by the metre: what's roadway, and what each place is called (plan.js: lay). */
    this.laid = lay(waterfront.drives);
    await breathe();
    this.group.updateMatrixWorld(true);
    /** What it's made of, for the checks and anyone looking from the console. */
    this.stats = { ...counts(), massed: this._massed, colliders: this.colliders.length, landmarks: ['Scope Arena', 'Chrysler Hall'].filter((name) => this.group.getObjectByName(name)) };
  }

  _lights() {
    const g = this.group;
    // (A low sun lights a wall three times as much as it lights the ground. The sky's own light is what keeps the ground from going dim under it.)
    this.hemi = new THREE.HemisphereLight('#d8e6f8', '#c4b5a6', 1.23);
    g.add(this.hemi);
    const sun = (this.sun = new THREE.DirectionalLight('#ffead4', 3.15));
    this._sunDir = new THREE.Vector3(...toward(SUN.bearing, SUN.elevation)).normalize();
    sun.castShadow = true;
    const size = quality.name === 'high' ? 4096 : 2048;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.bias = -0.0004;
    g.add(sun, sun.target);
    this._aim(0, 0, SHADOWS);
  }

  /**
   * The sun's shadows are drawn for a square of ground round (x, z), `span` to each side. It moves
   * with you, a whole dot of the shadow's picture at a time, so the edges of shadows don't crawl.
   */
  _aim(x, z, span) {
    const sun = this.sun;
    const dot = (span * 2) / sun.shadow.mapSize.x;
    const at = this._aimed;
    if (at && at.span === span && Math.abs(at.x - x) < 6 && Math.abs(at.z - z) < 6) return;
    const fx = Math.round(x / dot) * dot;
    const fz = Math.round(z / dot) * dot;
    this._aimed = { x: fx, z: fz, span };
    sun.target.position.set(fx, 0, fz);
    sun.position.copy(sun.target.position).addScaledVector(this._sunDir, 900);
    Object.assign(sun.shadow.camera, { left: -span, right: span, top: span, bottom: -span, near: 100, far: 1900 });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = dot * 1.7;
    sun.target.updateMatrixWorld();
    sun.updateMatrixWorld();
    sun.shadow.updateMatrices(sun); // make the new shadow frustum available before the next draw
  }

  _sky() {
    const mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: { uSun: { value: this._sunDir.clone() }, uHaze: { value: new THREE.Color(HAZE).convertLinearToSRGB() } },
      vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      // A clear sky an hour or two before sunset: blue overhead, paling to haze at the horizon, and warm toward the sun.
      fragmentShader: `
        varying vec3 vDir; uniform vec3 uSun; uniform vec3 uHaze;
        // Project one fixed bank of high clouds onto the sky. Value noise
        // in the horizontal plane keeps it continuous at the azimuth seam.
        float hash(vec2 p) {
          vec3 t = fract(p.xyx * vec3(0.1031, 0.1030, 0.0973));
          t += dot(t, t.yzx + 33.33);
          return fract((t.x + t.y) * t.z);
        }
        float noise2d(vec2 p) {
          vec2 q = floor(p), f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          return mix(mix(hash(q), hash(q + vec2(1,0)), f.x),
                     mix(hash(q + vec2(0,1)), hash(q + vec2(1,1)), f.x), f.y);
        }
        void main() {
          vec3 d = normalize(vDir);
          float h = max(d.y, 0.0);
          float toSun = max(dot(normalize(vec3(d.x, 0.0, d.z)), normalize(vec3(uSun.x, 0.0, uSun.z))), 0.0);
          vec3 low = mix(uHaze, vec3(1.0, 0.86, 0.66), pow(toSun, 3.0) * (1.0 - smoothstep(0.0, 0.5, h)));
          vec3 c = mix(low, vec3(0.15, 0.43, 0.79), pow(h, 0.4));
          if (h > 0.015) {
            vec2 p = d.xz * vec2(1.7, 3.1) / (h + 0.04);
            float field = 0.51 * noise2d(p) + 0.26 * noise2d(2.1*p) + 0.13 * noise2d(4.4*p)
                        + 0.07 * noise2d(9.3*p) + 0.03 * noise2d(18.9*p);
            float cloud = smoothstep(0.5, 0.78, field) * smoothstep(0.015, 0.14, h);
            c = mix(c, vec3(1.0, 0.97, 0.94), cloud * (0.43 + 0.33 * toSun));
          }
          float s = max(dot(d, uSun), 0.0);
          c += vec3(1.0, 0.86, 0.62) * (pow(s, 900.0) * 2.4 + pow(s, 14.0) * 0.26);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    // It follows the camera (see update), inside the camera's far plane.
    const sky = (this._skyMesh = new THREE.Mesh(new THREE.SphereGeometry(2400, 32, 16), mat));
    sky.name = 'sky';
    sky.renderOrder = -100;
    sky.frustumCulled = false;
    this.group.add(sky);
  }

  /**
   * One flat thing of one surface. They're drawn in the order they're laid, each over the last and
   * before anything that stands up (materials.js says why): `_laid` counts them.
   */
  _lay(flat, material, name, tile = 1, y = STREET, ranges = flat instanceof AvenueSlabs ? slabRanges(flat) : {}) {
    if (flat.empty) return null;
    const { radius, rangeSize = radius && nearbyTriangleRanges(flat.at, radius), cullRanges = true } = ranges;
    const mesh = new THREE.Mesh(flat.geometry(tile), material);
    mesh.name = name;
    mesh.position.y = y;
    mesh.receiveShadow = true;
    // All ordered ground paint must follow the sky (-100) and finish
    // before contact shade (-1). Layer 50 is already the arena inlay.
    mesh.renderOrder = -90 + (this._laid = (this._laid ?? 0) + 1);
    // Test the flat layer's world box instead of its often city-wide
    // sphere. Keep its paint order even when other layers are offscreen.
    mesh.frustumCulled = false;
    this.chunks.addStatic(`surface-${this._laid}`, mesh, { cameraOnly: true, cullRanges, rangeSize });
    return mesh;
  }

  /** The land, and what the map says lies on it in patches: water, grass, car parks, the plaza. */
  _land() {
    const far = 3000;
    this._lay(new Flat().shape([[-far, -far], [far, -far], [far, far], [-far, far]]), surface.land(), 'land');
    const patch = (kind, material, name, { radius, compactByArea } = {}) => {
      const flat = new Flat();
      const areas = compactByArea ? packedTriangleRanges(flat.at) : null;
      for (const a of plan.areas) {
        if (a.kind !== kind || a.id === GREEN) continue;
        flat.shape(a.ring, a.holes);
        areas?.finish();
      }
      const ranges = areas
        ? { cullRanges: 'compact', rangeSize: areas.sizes }
        : { radius };
      this._lay(flat, material, name, 1, STREET, ranges);
    };
    patch('water', surface.water(), 'water', { radius: 16 });
    // Group nearby faces along park edges, with shorter runs for narrow lawns.
    // Keep the gaps between Farragut Park and the other parks out of each box.
    patch('grass', surface.lawn(), 'lawns', { radius: 12 });
    const parkRanges = { radius: 20 };
    patch('park', surface.park(), 'parks', parkRanges);
    const green = plan.areas.find(a => a.id === GREEN);
    this._lay(new Flat().shape(green.ring, green.holes), surface.plazaTurf(), 'MacArthur Green', 96, STREET, parkRanges);
    // Consecutive lots can be blocks apart. Keep each triangulated footprint together.
    patch('parking', surface.lot(), 'car parks', { compactByArea: true });
  }

  /** Every street as asphalt between two kerb lines, then the sidewalks and paths, then the crossings' bars. */
  async _streets(shadows, mass) {
    const kerbs = new Flat();
    const roadway = new Flat();
    for (const r of plan.roads) {
      // The short City Hall link lies wholly inside the Boush junction.
      // Its round end would extend beyond the new west gutter.
      if (r.id === 690929580) continue;
      // The Boush carriageway follows the kerb from City Hall to Plume.
      if (r.id === townPointLane) continue;
      if (libraryRoad(r, kerbs, roadway)) continue;
      if (r.id === scopeAvenue || r.id === hotelAvenue) {
        arenaRoad(r, kerbs, roadway, mass);
        continue;
      }
      if (r.id === bankGarageDrive) continue; // The crossing and garage apron are laid together on Bank.
      if (marketDrives.has(r.id) || r.id === harbourDrive || r.id === granbyDrive || r.id === granbyMainId ||
          r.id === studioApproach || r.id === yorkAisle || r.id === yorkLoadingLane ||
          bankLanes.has(r.id) || exchangeLanes.has(r.id) || greensLanes.has(r.id) || mewsLanes.has(r.id) ||
          r.id === madisonId || r.id === wilsonId || r.id === eastWilsonId ||
          r.id === poseyLane || r.id === assemblyDrive || r.id === warehouseDrive || r.id === garageLane) continue; // shaped with the sidewalks
      if (r.id === westboundApproach || r.id === pressAisle || r.id === hallDrive || r.id === garageDrive || r.id === northCourt || r.id === courtDrive || r.id === hotelLoop || r.id === poseyDrive || scopeDrives.has(r.id) || r.id === stationDrive || r.id === hotelLaneId || r.id === collegeLaneId) continue; // laid with their sidewalks
      if (r.id === starkeRoad || plazaFork.has(r.id) || olneyFork.has(r.id) || paveApproach(r, kerbs, roadway)) continue;
      // (A driveway or a car park's aisle has no kerb of its own.)
      if (r.kind !== 'service') kerbs.ribbon(r.pts, r.width + 0.56);
      roadway.ribbon(r.pts, r.width);
    }
    const avenues = boulevards(plan, PLAZA);
    const cornerPlates = brambletonCrossings(avenues, roadway, mass, shadows);
    const { crossingBed } = avenues;
    const crossings = saintPaulsCrossings(plan.paths, avenues, crossingBed, mass, shadows);
    this.colliders.push(...crossings.colliders);
    brambletonGround(plan, avenues, shadows);
    const turf = new Flat(), shrubs = new Parts();
    charlottePaving(avenues, plan.roads, kerbs, roadway, mass, shadows, shrubs);
    const tracks = plazaApproach(avenues, kerbs, roadway, mass);
    greenPaving(avenues);
    const market = marketStreet(plan, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET, drains: crossings.drains });
    this.chunks.addStatic('market-court', market.details.mesh, { cullRanges: true, rangeSize: market.details.rangeSizes });
    const paths = greenPaths(plan.paths, avenues, shadows);
    for (const [x, z] of greenLampSites()) paths.lampCollar(x, z, shadows);
    const terrace = greenTerrace(avenues, paths, shadows);
    greenStreets(avenues, kerbs, roadway, mass, turf);
    bankStreet(plan, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET });
    terraceLawns(plan.buildings, avenues);
    const transit = transitAprons(avenues, plan, roadway, kerbs, mass, shrubs, shadows);
    const seats = buildGreenBenches(plan.paths, avenues, shadows, paths);
    this.chunks.addStatic('benches-green', seats.group, avenueProps);
    this.colliders.push(...seats.colliders);
    const platform = monticelloMedian(plan.roads, avenues, tracks, kerbs, roadway, mass, shadows, shrubs);
    this.colliders.push(...platform.colliders);
    const screens = new THREE.Mesh(platform.screens.geometry(), surface.entranceGlass());
    screens.name = 'Monticello platform windbreaks';
    screens.position.y = STREET;
    this.chunks.addStatic('monticello-windbreaks', screens, SCREEN_RANGES);
    // Pair nearby suspension fittings, keeping distant anchors separate.
    // Long overhead wires still trim one 12-triangle rod at a time.
    const suspension = surface.aluminium();
    this.chunks.addStatic('monticello-platform', platform.paving, {
      ...stationProps, cullRanges: true,
      rangeSize: ({ material, geometry }) => material === suspension
        ? nearbyTriangleRanges(geometry.attributes.position.array, 1.5, 24) : 12,
    });
    monticelloNorth(plan, avenues, kerbs, roadway, mass, shrubs, shadows);
    boulevardIslands(plan.roads, avenues, kerbs, mass, shadows, roadway, turf);
    const ramp = hallApproach(plan.roads, avenues, roadway, kerbs, mass, shadows, turf);
    const cornerPaving = new Massing();
    myersCourt(cornerPaving, plan.buildings);
    rotundaApproach(plan, avenues, roadway, kerbs, mass, turf, { paving: cornerPaving, shadows });
    brambletonStreet(plan.roads, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET, colliders: this.colliders });
    kindredStreet(avenues, kerbs, roadway, mass);
    const west = westWalks(plan, avenues, mass, shrubs, shadows);
    stationAprons(west.tables, mass);
    greenCrossing(avenues, west, mass);
    const edgePlates = northWalks(plan, avenues, mass, west);
    memorialCourt(plan, avenues, mass, west.clay, shrubs, shadows);
    edgePlates.push(...cornerPlates, ...market.plates, ...transit.plates, ...west.plates);
    edgePlates.push(...southWalks(plan, avenues, mass, shrubs, shadows, west.clay, crossings.drains));
    edgePlates.push(...eastWalks(plan, avenues, mass, shrubs, shadows, crossings.drains, cornerPaving));
    youngWalks(plan, avenues, mass, turf, shrubs, shadows);
    boushStreet(plan.roads, avenues, kerbs, roadway, mass, shadows, turf);
    edgePlates.push(...boushGardens(avenues, mass, turf, shrubs, shadows));
    granbyStreet(plan, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET, tables: west.tables });
    const granby = granbyWalk(plan.roads, avenues, shadows);
    this.colliders.push(...granby.colliders);
    const lots = surfaceLots(plan, avenues, { mass, turf, shrubs, shadows, colliders: this.colliders, kerbs, roadway });
    const layNearby = (radius, maxTriangles) => (flat, material, name, tile = 1) =>
      this._lay(flat, material, name, tile, STREET, {
        cullRanges: 'compact', rangeSize: nearbyTriangleRanges(flat.at, radius, maxTriangles),
      });
    // Separate distant blocks even on sparse layers. Dense kerb bends
    // and sidewalk returns also need a cap on triangles per range.
    const laySurface = layNearby(96, 128);
    laySurface(lots.paving, surface.bayAsphalt(), 'Parking asphalt');
    // Use the avenue distance tiers without a shadow pass for these small fittings.
    this.chunks.addStatic('parking-fittings', lots.fittings, { instanceLOD: avenueProps.instanceLOD, cameraOnly: true });
    hotelVerge(plan, avenues, kerbs, roadway, mass);
    marketApproach(plan.roads, avenues, mass, kerbs, roadway, turf);
    promenade(avenues, { mass, shrubs, shadows, street: STREET });
    hotelWalk(mass, avenues, kerbs, roadway);
    watersideDrive(avenues, mass, kerbs, roadway);
    libraryWalk(plan, avenues, mass, kerbs, roadway);
    financialWalk(plan, avenues, mass, kerbs, roadway);
    this._streetTrees = avenues.trees;
    this._parkingBays = avenues.bays;
    // Paint density varies from solid lines to rows of crossing bars.
    // Start a new range 48 m from the first mark, keeping paint order.
    const layMarkings = layNearby(48);
    layMarkings(avenues.stalls, surface.parkingStripe(), 'Parking bays');
    laySurface(avenues.brick, surface.granbyPavers(), 'Brick walks and shop aprons', 1.92);
    // Group tight paving corners but keep separate courts out of the
    // same box. Trim these sparse layers in place without index uploads.
    const courtRanges = flat => ({ rangeSize: nearbyTriangleRanges(flat.at, 1.5) });
    this._lay(avenues.promenade, surface.promenadeBrick(), 'Waterside walk herringbone', surface.PROMENADE_TILE,
      STREET, courtRanges(avenues.promenade));
    laySurface(avenues.grass, surface.lawn(), 'Medians and verges');
    arenaGardens(turf, shrubs, mass, shadows, STREET);
    const mosaic = hotelTerrace(avenues.walks, terrace, shrubs, shadows, STREET);
    garagePlanting(shrubs);
    academyGarden(shrubs, shadows, STREET);
    stationPlanting(shrubs, shadows);
    poseyCourts(plan, avenues, kerbs, roadway, mass, turf, shrubs, shadows, STREET);
    laySurface(turf, surface.greenTurf(), 'Scope verge', 8);
    const planting = shrubs.mesh(surface.galleryShrubs(), 'Scope podium planting');
    // Keep each shrub or trailing vine intact. Group short rows within
    // a bed but start a fresh range across gaps between plantings.
    this.chunks.addStatic('street-planting', planting, {
      cullRanges: true,
      rangeSize: nearbyPartRanges(planting.geometry.attributes.position.array, {
        trianglesPerPart: 80, radius: 5, maxParts: 6,
      }),
    });
    laySurface(kerbs, surface.kerb(), 'kerbs');
    const streets = laySurface(roadway, surface.asphalt(), 'streets');
    transit.concrete.renderOrder = streets.renderOrder + .5;
    // Split at jumps between bays and the south apron. Keep each rounded
    // ribbon joint's 12 triangles together without reordering the paving.
    this.chunks.addStatic('transit-boarding', transit.concrete, {
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: nearbyTriangleRanges(transit.concrete.geometry.attributes.position.array, 11, 12),
    });
    // Cap dense concrete pours and limit how far a run spans the approach.
    // The narrow divider can follow the bend in shorter runs.
    this._lay(ramp.slab, surface.garageConcrete(), 'Scope garage ramp', 1, STREET,
      { rangeSize: nearbyTriangleRanges(ramp.slab.at, 38, 96) });
    this._lay(ramp.paint, surface.yellow(), 'Scope garage divider', 1, STREET,
      { rangeSize: nearbyTriangleRanges(ramp.paint.at, 8) });
    layMarkings(avenues.yellow, surface.yellow(), 'Dividing lines');
    layMarkings(avenues.white, surface.paint(), 'Lane lines');
    // Each parallel strip restarts at the other end of the corridor.
    // Split at those jumps and cap dense curves without reordering the paint.
    const layTrack = layNearby(16, 80);
    layTrack(tracks.bed, surface.granbyPavers(), 'Tide track paving', 1.92);
    layTrack(tracks.grooves, surface.asphalt(), 'Tide rail grooves');
    laySurface(avenues.walks, surface.sidewalk(), 'sidewalks', 2.25);
    // Split at jumps between the west and north walks and the Memorial
    // court, with a cap for closely spaced brick details.
    layNearby(20, 24)(west.clay, surface.promenadeBrick(), 'Historic brick walks', surface.PROMENADE_TILE);
    // Follow the shared stone corners in draw order. Split at jumps between
    // spokes and keep the cap for dense inlays around the roundel.
    this._lay(paths, surface.greenAggregate(), 'MacArthur Green paths', 3, STREET,
      { cullRanges: 'compact', rangeSize: nearbyTriangleRanges(paths.at, 8, 128, paths.indices) });
    // The small flagstone batch also includes the Brambleton hotel court.
    // A range crossing the join would span both districts.
    this._lay(terrace, surface.greenFlags(), 'MacArthur Green terraces', 4.8, STREET, courtRanges(terrace));
    this._lay(mosaic, surface.poolMosaic(), 'Brambleton court mosaic', 2.4, STREET, courtRanges(mosaic));
    const { brambleton, saintPauls } = avenues;
    const slabs = new AvenueSlabs([...brambleton.runs, ...brambleton.corners, ...brambleton.aprons,
      ...saintPauls.runs, ...crossings.aprons, ...avenues.downtown], saintPauls.margins, brambleton.plates,
      { corners: brambleton.corners, shadows, boulevard: saintPauls });
    const boulevardSeats = boulevardBenches(plan.paths, slabs, shadows);
    this.chunks.addStatic('benches-saint-pauls', boulevardSeats.group, avenueProps);
    this.colliders.push(...boulevardSeats.colliders);
    for (const border of avenues.borders) slabs.curbBorder(border);
    transit.paveIsland(slabs);
    for (const landing of avenues.landings) slabs.landing(landing);
    for (const plate of granby.plates) slabs.threshold(...plate);
    for (const plate of edgePlates) slabs.threshold(...plate);
    brambleton.plates.push(...edgePlates); // share the warning panel instances and contact shade
    this._lay(slabs, surface.avenuePaving(), 'Downtown sidewalk paving');
    const boulevard = boulevardWalk(saintPauls, shadows);
    boulevard.drains.push(...west.drains, ...platform.drains);
    for (const drain of boulevard.drains) inletSeat(drain, crossingBed, mass, shadows);
    this.colliders.push(...boulevard.colliders);
    // The sidewalk build places the pads and colliders in street order.
    // Only the render meshes move to the separate district chunks.
    this._sidewalkSites = sidewalkSites(brambleton, crossings, shadows, boulevard, granby);
    // Install the prefetched fittings before the crossing stones and
    // signal heads to preserve material and shadow draw order.
    await this.chunks.preloadIds(['downtown-sidewalks']);
    // The building depth bias hides flush stonework at walking height.
    const flags = new THREE.Mesh(cornerPaving.geometry(), surface.planterFinish());
    flags.name = 'Saint Pauls crossing flags';
    flags.receiveShadow = true;
    flags.position.y = STREET;
    // Only the camera draws these stones. Skip gaps between visible
    // corners without submitting the intervening paving.
    this.chunks.addStatic('crossing-flags', flags, {
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: nearbyTriangleRanges(cornerPaving.at, 3, 256),
    });
    // Trim skew sidewalk ends and lane paint back to the lowered sills.
    layMarkings(crossingBed, surface.asphalt(), 'Downtown crossing beds');
    // Keep the long stone strips separate and test each rounded joint in
    // halves. The brick apron and crossings can use wider runs in paint order.
    this._lay(west.setts, surface.freemasonStone(), 'Freemason stone paving', 3.6, STREET,
      { rangeSize: nearbyTriangleRanges(west.setts.at, 2, 6) });
    this._lay(west.tables, surface.promenadeBrick(), 'Brick crossings', surface.PROMENADE_TILE, STREET,
      { rangeSize: nearbyTriangleRanges(west.tables.at, 12) });
    this._lay(west.trim, surface.avenuePaving(), 'Freemason gutters and brick headers');
    layMarkings(avenues.bars, surface.paint(), 'crossings');
    const signals = buildSignals(shadows);
    this.showSignals = signals.show;
    this.trafficTime = 0;
    this.trafficSignals = junctionPhase(0);
    signals.group.position.y = signals.lights.position.y = STREET;
    // The indexed pedestrian heads reuse all matching corners by the far tier.
    this.chunks.addStatic('traffic-signals', signals.group, {
      ...streetProps, cullRanges: true, rangeSize: signals.rangeSize,
    });
    // Measure each moving disc at amber before setting the initial phase.
    // Red and green sit one socket above and below that position.
    this.chunks.addStatic('signal-lenses', signals.lights, {
      cullRanges: true, rangeSize: 12, rangePadding: signals.lensStep,
    });
    this.showSignals(this.trafficSignals);
    this.colliders.push(...signals.colliders);
  }

  /** Every footprint but the two landmarks', drawn up to its height: one mesh, and its outlines over it. */
  _buildings(shadows, mass) {
    const granby = new Granby(mass);
    const streetBrick = new Parts(), washedBrick = new Parts(), limestone = new Parts();
    const roofDecks = new Parts();
    const towerPanes = new Massing();
    watersideBuildings(mass, streetBrick, towerPanes, shadows);
    const brambleton = new Brambleton(mass, limestone);
    const eastSurfaces = { glass: towerPanes, formwork: granby.formwork, shingles: brambleton.shingles, decks: roofDecks };
    const pick = (list, id) => list[(Math.imul(id, 2654435761) >>> 0) % list.length];
    const T = surface.TONES;
    let n = 0;
    for (const b of plan.buildings) {
      if (b.id === SCOPE_ARENA || b.id === CHRYSLER_HALL) continue;
      n++;
      if (isTransitCenter(b.id)) {
        const shelter = transitCenter(mass, b, towerPanes, shadows, this.colliders);
        // Split at jumps between canopy vaults and cap dense panel runs.
        // Nested bus meshes keep the default range size.
        this.chunks.addStatic(`transit-shelter-${b.id}`, shelter, {
          cullRanges: true,
          rangeSize: mesh => mesh.parent === shelter
            ? nearbyTriangleRanges(mesh.geometry.attributes.position.array, 6, 64) : undefined,
        });
        continue;
      }
      if (b.id === customHouseId) {
        this.customHouse = customHouse(mass, b.ring, limestone, towerPanes);
        continue;
      }
      if (b.id === academyId) {
        this.academy = buildAcademy(mass, b, granby, towerPanes, shadows, STREET);
        this.colliders.push(...this.academy.colliders);
        continue;
      }
      if (b.id === 408624596) {
        this.andrews = andrews(mass, streetBrick, towerPanes, roofDecks, b, shadows);
        this.chunks.addStatic('andrews-glazing', this.andrews.screens, SCREEN_RANGES);
        continue;
      }
      if (b.id === canopyId) {
        this.colliders.push(...exhibitionCanopy(mass, b, shadows, granby.glass, STREET, roofDecks));
        continue;
      }
      if (eastEdge(granby, eastSurfaces, b)) continue;
      if (isKindred(b.id)) {
        kindred(granby, b, towerPanes, roofDecks, shadows);
        continue;
      }
      if (b.id === 407402901) {
        westOffice(granby, b.ring, towerPanes, roofDecks, shadows);
        continue;
      }
      if (b.id === 407403094) {
        broadcastBlock(granby, b.ring, towerPanes, roofDecks, shadows);
        continue;
      }
      if (b.id === 407403019) {
        granbyStudios(granby, b.ring, towerPanes, roofDecks, shadows);
        continue;
      }
      if (b.id === 407246559) {
        eastCorner(mass, streetBrick, eastSurfaces, b.ring, shadows);
        continue;
      }
      if (b.id === hagueId) {
        hagueCenter(mass, streetBrick, b.ring, towerPanes, roofDecks, shadows);
        continue;
      }
      if (b.id === 407402659) {
        macArthurMemorial(mass, b.ring, shadows, towerPanes);
        continue;
      }
      // Martin straddles the map edge. Use its cut walls for the
      // contact shadows too, keeping the surveyed colliders intact.
      if (b.id === 407401929) {
        martin(mass, streetBrick, towerPanes, b, shadows, roofDecks);
        continue;
      }
      const street = martinsLane(mass, b, streetBrick, towerPanes, roofDecks) ||
        addBoush(mass, b, streetBrick, eastSurfaces) ||
        northEdge(mass, streetBrick, roofDecks, b, towerPanes) ||
        southEdge(mass, streetBrick, roofDecks, b, towerPanes, brambleton.shingles) ||
        addMonticello(mass, b, streetBrick, towerPanes, washedBrick, roofDecks, limestone) ||
        addCharlotte(mass, b, streetBrick, eastSurfaces) || addDowntown(mass, b, streetBrick, eastSurfaces) ||
        addExchangeBlock(mass, b, towerPanes, streetBrick, granby.formwork, roofDecks) ||
        addGranbyApproach(granby, b, towerPanes, roofDecks) ||
        granbyCorners(granby, b, towerPanes, roofDecks) || southRow(granby, b, towerPanes, roofDecks) ||
        addGranbyRow(granby, b, towerPanes, roofDecks, limestone) || addAutoRow(granby, b, towerPanes, roofDecks) ||
        addEastBrambleton(mass, b, streetBrick, eastSurfaces) || addBoulevard(mass, b, streetBrick);
      if (b.id === MEWS.building) {
        shadows.pad(-283, STREET, (MEWS.north + MEWS.south) / 2, 14, MEWS.south - MEWS.north, 0, 2.1);
      }
      if (street || (b.top > 6 && !b.base && b.kind !== 'roof' && Math.abs(b.box.minX) < 235 && Math.abs(b.box.minZ) < 300)) {
        const walls = b.id === parishId ? parishFootprint(b.ring) :
          b.id === bankId ? bankFootprint(b.ring) : bendFootprint(b);
        for (let i = 0; i < walls.length; i++) {
          const [x, z] = walls[i], [u, v] = walls[(i + 1) % walls.length];
          const length = Math.hypot(u - x, v - z);
          if (length > 4) shadows.pad((x + u) / 2, STREET, (z + v) / 2, length, 0.16, Math.atan2(z - v, u - x), 2.5);
        }
      }
      if (b.id === epworthId && b.ring.length === 9) {
        shadows.pad(-286.97, STREET, 256.4, 5.58, 5.58, 0, 0.55);
        const church = new THREE.Mesh(epworth(mass, b), surface.epworthStone());
        church.name = 'Epworth granite';
        church.position.y = STREET;
        church.castShadow = church.receiveShadow = true;
        // Split at jumps between the nave, tower and turrets while
        // keeping the granite in one draw for each pass.
        this.chunks.addStatic('epworth-stone', church, {
          cullRanges: true, rangeSize: nearbyTriangleRanges(church.geometry.attributes.position.array, 6, 384),
        });
        continue;
      }
      if (b.id === 722606829) {
        marketFront(mass, streetBrick, b, roofDecks, towerPanes, shadows);
        continue;
      }
      if (street || brambleton.add(b, granby, streetBrick, towerPanes, roofDecks) || addSkyline(mass, b, towerPanes, streetBrick, shadows, granby.formwork, roofDecks, limestone)) continue;
      if (westEdge(mass, streetBrick, b, towerPanes, roofDecks)) continue;
      const tones = b.use === 'parking' ? T.parking : ['school', 'university', 'church', 'fire_station'].includes(b.kind) || b.use === 'post_office' ? T.civic : (T[b.kind] ?? T.plain);
      // (A roof with nothing under it, a canopy, is its slab alone.)
      const base = b.kind === 'roof' ? Math.max(b.base, b.top - 0.6) : b.base;
      const nearby = facesPlaza(b);
      const tone = pick(nearby ? wallTones(b, tones) : tones, b.id);
      const distant = !nearby && b.area > 110 && b.top >= 5 && !base && b.kind !== 'roof';
      const roof = nearby || distant ? pick(surface.FRONTAGE.roofs, b.id) : null;
      const fountain = b.id === fountainId && fountainPark(mass, b, eastSurfaces);
      const outline = fountain ? fountain.outline : b.id === 407402658 ? cinemaFootprint(b.ring) :
        b.id === 407402930 ? hotelFootprint(b.ring) : b.id === 407401930 ? marinerFootprint(b.ring) : b.ring;
      mass.block(outline, { holes: b.holes, base, top: b.top, tone, roof, soffit: b.kind === 'roof' });
      if (b.id === 407401930) {
        bendFront(mass, streetBrick, b, towerPanes);
        marinerReturn(mass, streetBrick, roofDecks, b, towerPanes);
      } else if (distant) {
        const covered = fountain ? fountain.covered : olneyFront(mass, streetBrick, b);
        distantFront(mass, b, 0, covered);
      }
      if (b.id === 407402930) {
        residenceInn(mass, streetBrick, b, eastSurfaces);
      } else if (b.id === 407402658) {
        addFrontage(mass, b, granby, 14);
        greenFront(granby, streetBrick, b, roofDecks, shadows);
      } else if (nearby) addFrontage(mass, b, granby);
    }
    // Split shared materials at jumps between blocks. Cap dense runs so
    // the camera and sun can still trim long stretches of a single facade.
    const surfaceRanges = (mesh, radius) => nearbyTriangleRanges(mesh.geometry.attributes.position.array, radius, 96);
    const addSurface = (id, mesh, radius = 96) => {
      mesh.position.y = STREET;
      this.chunks.addStatic(id, mesh, { cullRanges: true, rangeSize: surfaceRanges(mesh, radius) });
    };
    if (!roofDecks.empty) {
      addSurface('roof-decks', roofDecks.mesh(surface.roofDeck(), 'St Pauls and MacArthur roof decks'));
    }
    const brickMaterial = surface.streetBrick();
    if (!streetBrick.empty) {
      addSurface('downtown-masonry', streetBrick.mesh(brickMaterial, 'Downtown street masonry'));
    }
    if (!limestone.empty) {
      addSurface('monticello-limestone', limestone.mesh(surface.courtLimestone(), 'Monticello limestone'));
    }
    if (!washedBrick.empty) {
      addSurface('warehouse-masonry', washedBrick.mesh(surface.limewash(), 'Monticello warehouse masonry'), 32);
    }
    if (!towerPanes.empty) {
      const panes = new THREE.Mesh(towerPanes.geometry(), surface.towerGlass());
      panes.name = 'Monticello, Granby and Rotunda glazing';
      panes.receiveShadow = true;
      panes.position.y = STREET;
      this._towerGlass = panes;
      // Split at gaps between towers, keeping dense rows of panes together.
      this.chunks.addStatic('tower-glass', panes, {
        cameraOnly: true, cullRanges: 'compact', rangeSize: nearbyTriangleRanges(towerPanes.at, 64, 192),
      });
    }
    const shops = granby.build(STREET);
    this._shopGlass = shops.glass;
    // A pair of triangles can cover a whole storefront or roof slope.
    // Keep those faces separate. Group Granby's denser cast panels,
    // arches and marquee lamps by proximity across storefronts.
    const panelRanges = { cullRanges: true, rangeSize: 2 };
    this.chunks.addStatic('granby-fronts', shops.group, {
      cullRanges: true,
      rangeSize: mesh => mesh === shops.glass || mesh.material === brickMaterial
        ? panelRanges.rangeSize : surfaceRanges(mesh, 64),
    });
    this.chunks.addStatic('brambleton-fronts', brambleton.build(STREET), panelRanges);
    const wheels = parkInLots(mass, this._parkingBays, shadows, this.colliders);
    if (wheels.count) this.chunks.addStatic('parking-wheels', wheels, streetProps);
    this._massed = n;
    if (mass.empty) return;
    const blocks = (this.massing = new THREE.Mesh(mass.geometry(), surface.massing()));
    blocks.name = 'buildings';
    blocks.castShadow = blocks.receiveShadow = true;
    blocks.frustumCulled = false;
    const lines = new THREE.LineSegments(mass.edges(), surface.outline());
    lines.name = 'building outlines';
    lines.renderOrder = 1;
    lines.frustumCulled = false;
    blocks.position.y = lines.position.y = STREET;
    // Split at jumps between blocks and cap dense facade runs. Keep the
    // original vertex order so the camera and sun can trim independently.
    this.chunks.addStatic('buildings', blocks, {
      cullRanges: true, rangeSize: nearbyTriangleRanges(blocks.geometry.attributes.position.array, 80, 1024),
    });
    // Keep roof and corner lines in source order across gaps between blocks.
    this.chunks.addStatic('outlines', lines, {
      cameraOnly: true, cullRanges: 'compact', rangeSize: nearbySegmentRanges(mass.lines, 64, 64),
    });
  }

  _landmarks(shadows, benches) {
    this.arena = this.chunks.get('arena');
    this.hall = this.chunks.get('hall');
    this.colliders.push(...this.chunks.get('pavilion').colliders);
    if (PLAZA) {
      this.podium = buildPodium(PLAZA, plan.paths, this.hall?.box, shadows);
      // Each material spans separate entrances. Test one landing panel or
      // folded stair slab at a time, keeping longer runs for rails and walls.
      const stairRanges = new Map([
        [surface.landingBrick(), 2], [surface.landingStone(), 2], [surface.stairStone(), 10],
      ]);
      // Split the rails, piers, walls and trim where a run jumps to
      // another flight or parapet, keeping nearby fittings together.
      const groupedSurfaces = new Set([
        surface.bronze(), surface.coping(), surface.concrete(), surface.ribbed(), surface.granite(),
      ]);
      const border = surface.planterFinish(), hedge = surface.hedge(), shell = surface.castStone();
      this.chunks.addStatic('plaza-podium', this.podium.group, {
        cullRanges: true,
        rangeSize({ material, geometry }) {
          const xyz = geometry.attributes.position.array;
          // Split planting at gaps between beds and cap dense runs within each bed.
          if (material === border) return nearbyTriangleRanges(xyz, 4, 240);
          if (material === hedge) return nearbyTriangleRanges(xyz, 4, 160);
          // Take two radial sections per range and split at the gap
          // between each exhibition column and the next canopy shell.
          if (material === shell) return nearbyTriangleRanges(xyz, 10, 212);
          if (groupedSurfaces.has(material)) return nearbyTriangleRanges(xyz, 20);
          return stairRanges.get(material) ?? 128;
        },
      });
      // Split where triangulation jumps across the plaza and cap dense
      // runs along the perimeter without reordering the paving.
      const paving = new Flat().shape(PLAZA.ring, PLAZA.holes);
      this._plaza = this._lay(paving, surface.plaza(), 'Scope Plaza', surface.PAVER * 16, 0,
        { rangeSize: nearbyTriangleRanges(paving.at, 176, 32) });
    }
    this.gardens = PLAZA && buildScopePlaza(PLAZA, this.arena, shadows, benches);
    if (benches.length) {
      this.chunks.addStatic('benches-chrysler', buildChryslerBenches(benches, shadows), avenueProps);
    }
    // Keep long plaza seams together but split the shorter inlays between
    // arena entrances. Cap dense curves without reordering the ribbons.
    const panels = { rangeSize: 2 };
    const layJoints = (flat, name, radius) => this._lay(flat, surface.entranceInlay(), name, 1, 0, {
      cullRanges: 'compact', rangeSize: nearbyTriangleRanges(flat.at, radius, 96),
    });
    if (this.gardens) {
      // Keep nearby triangles on each rounded corner of the stair lawn together.
      const { lawns } = this.gardens;
      this._lay(lawns, surface.greenTurf(), 'Monticello lawns', 8, STREET,
        { rangeSize: nearbyTriangleRanges(lawns.at, 2) });
      this._lay(this.gardens.bands, surface.inlay(), 'Plaza bands', 1, 0, panels);
      const { brick, slabs, seams } = this.gardens.paving;
      // Group nearby paving around the pool and tree wells without
      // spanning the gaps between aprons or changing the paint order.
      const apronRanges = flat => ({ rangeSize: nearbyTriangleRanges(flat.at, 5) });
      this._lay(brick, surface.terraceBrick(), 'Pool apron', surface.PAVER * 16, 0, apronRanges(brick));
      this._lay(slabs, surface.entranceStone(), 'Plaza stone bands', 1, 0, apronRanges(slabs));
      layJoints(seams, 'Plaza control joints', 40);
      // Split at gaps between planting beds and tree wells. Cap dense
      // foliage runs at 288 triangles.
      const groupedSurfaces = new Set([
        surface.concrete(), surface.bronze(),
        surface.ribbed(), surface.galleryShrubs(), surface.planting(), surface.planterFinish(),
        // Successive coping stones alternate between opposite sides of the pool.
        surface.poolRim(),
      ]);
      const lightStandard = surface.castStone(), globe = surface.globe();
      const terrace = surface.terraceStone(), fascia = surface.poolFascia(), granite = surface.granite();
      const pool = this.gardens.surface, apron = surface.poolApron();
      const cloth = surface.flagCloth(), ripples = surface.ripples();
      const froth = surface.aeration(), plume = surface.poolPlume(), flagpoles = surface.aluminium();
      this.chunks.addStatic('plaza-gardens', this.gardens.group, {
        // Use the street furniture tiers for the seat walls' opaque fittings.
        // Transparent ripples keep their live buffers.
        ...gardenSeats,
        // A whole flag includes its fixed hoist. Its 1.94 m of cloth can
        // never reach farther than 2 m from that edge, even at full gust.
        cullRanges({ geometry, material, isPoints, userData }) {
          if (material === ripples) return 'bounds';
          if (isPoints) return !!userData.airborneCount;
          return (material === cloth || geometry.attributes.position.usage === THREE.StaticDrawUsage) &&
            (!geometry.index || geometry.index.usage === THREE.StaticDrawUsage);
        },
        // The initial high arcs span the nozzles and crest to within
        // 1 cm. Low drops can travel up to 0.78 m from their landing.
        rangePadding: mesh => mesh.isPoints ? 0.8 : mesh.material === cloth ? 2 : 0,
        rangeSize({ material, geometry, isPoints, userData }) {
          if (isPoints) return userData.airborneCount;
          if (material === cloth) return geometry.index.count / (3 * FLAG_COUNT);
          // Take a quarter of each 52-quad water row. Each brick course
          // wraps all four sides, so stop at each corner of the apron.
          if (geometry === pool.geometry) return 26;
          if (material === apron) return 2;
          if (geometry.index) return 36;
          const xyz = geometry.attributes.position.array;
          // Keep each globe intact. Its 20 sectors have 22 triangles each.
          if (material === globe) return 440;
          // The foot, shaft and arms share a 12-triangle stride. Split at
          // gaps between posts and cap runs at the size of a rib and arm.
          if (material === lightStandard) return nearbyPartRanges(xyz, {
            trianglesPerPart: 12, radius: 4, maxParts: 10,
          });
          // Each facing stone spans four quads per profile row, including
          // the bevels. Split after two bays and cap short corner runs.
          if (material === fascia) return nearbyPartRanges(xyz, {
            trianglesPerPart: 8, radius: 2 * SEAT_PITCH, maxParts: 12,
          });
          if (material === terrace) return nearbyTriangleRanges(xyz, 26, 240);
          // Cap granite basin and wall runs at 96 triangles, the size of one pool nozzle.
          if (material === granite) return nearbyTriangleRanges(xyz, 26, 96);
          // Split the white water at gaps between jets without reordering transparent faces.
          if (material === froth) return nearbyTriangleRanges(xyz, 15);
          // Four rows of six quads per range keep each jet's three fans separate.
          if (material === plume) return 48;
          // Three runs cover the mount and cleats. Keep the shaft and finial
          // together, then split at the jump down to the next pole's base.
          if (material === flagpoles) return nearbyTriangleRanges(xyz, 10.8, 104);
          return groupedSurfaces.has(material) ? nearbyTriangleRanges(xyz, 6, 288) : 36;
        },
      });
    }
    if (this.arena) {
      this._lay(this.arena.apron, surface.entranceStone(), 'Arena entry paving', 1, 0, panels);
      layJoints(this.arena.joints, 'Arena entry inlays', 12);
    }
  }

  treeSites() {
    return [...plan.trees, ...this._streetTrees, ...(this.arena?.trees ?? []), ...(this.gardens?.trees ?? [])];
  }

  /** What stops a walker, and (sorted by where it is) what stops the camera. */
  _walls() {
    const inSquare = (b) => b.maxX > WALK.minX - 2 && b.minX < WALK.maxX + 2 && b.maxZ > WALK.minZ - 2 && b.minZ < WALK.maxZ + 2;
    for (const b of plan.buildings) {
      // Canopies and the academy's open porticoes have their own supports.
      if (b.id === academyId || isTransitCenter(b.id) || b.kind === 'roof' || !inSquare(b.box)) continue;
      if (b.id === epworthId && b.ring.length === 9) {
        this.colliders.push(...epworthWalls(b.ring));
        continue;
      }
      if (b.id === 407402659) {
        this.colliders.push(...memorialWalls(b.ring));
        continue;
      }
      if (isKindred(b.id)) {
        this.colliders.push(...strips(kindredFootprint(b), { step: 0.75 }));
        continue;
      }
      if (b.id === 407402895) {
        // The oblique press annex comes right up to the Brambleton
        // sidewalk. Subdivide only the rows touching its street face.
        const step = 1.25, seam = Math.floor(b.ring[1][1] / step) * step;
        this.colliders.push(...strips(b.ring, { step }).filter(box => box.maxZ <= seam),
          ...strips(b.ring, { step: step / 8 }).filter(box => box.minZ >= seam));
        continue;
      }
      const walls = b.id === parishId ? parishFootprint(b.ring) :
        b.id === bankId ? bankFootprint(b.ring) :
        b.id === 407402930 ? hotelFootprint(b.ring) : bendFootprint(b);
      for (const box of b.id === watersideDeckId ? garageWalls(walls) : strips(walls)) {
        if (!inSquare(box)) continue;
        if (b.id === MEWS.building && box.maxZ > MEWS.north && box.minZ < MEWS.south) {
          // Clip just the ground-floor opening, including partial strips at both jambs.
          if (box.minZ < MEWS.north) this.colliders.push({ ...box, maxZ: MEWS.north });
          if (box.maxZ > MEWS.south) this.colliders.push({ ...box, minZ: MEWS.south });
        } else this.colliders.push(box);
      }
    }
    this.colliders.push(...(this.arena?.colliders ?? []), ...(this.hall?.colliders ?? []), ...(this.podium?.colliders ?? []), ...(this.gardens?.colliders ?? []), ...this.trees.colliders);
    for (const ring of waterfront.buildings) this.colliders.push(...strips(ring, { step: 0.75 }));
    this._cells = new Map();
    for (const c of this.colliders)
      for (let i = Math.floor(c.minX / CELL); i <= Math.floor(c.maxX / CELL); i++)
        for (let j = Math.floor(c.minZ / CELL); j <= Math.floor(c.maxZ / CELL); j++) {
          const key = `${i},${j}`;
          let cell = this._cells.get(key);
          if (!cell) this._cells.set(key, (cell = []));
          cell.push(c);
        }
  }

  /**
   * The camera's kept out of walls by asking every one of `camBlocks` about every step of its line
   * of sight (world/Explore.js: _clearTo), which is a few dozen boxes in San Francisco and would be
   * thousands here. It only ever looks a few metres from you, so it's given the walls near you.
   */
  _nearby(x, z) {
    const at = this._nearAt;
    if (at && Math.abs(at.x - x) < 4 && Math.abs(at.z - z) < 4) return;
    this._nearAt = { x, z };
    const reach = NEAR + 4;
    const seen = new Set();
    for (let i = Math.floor((x - reach) / CELL); i <= Math.floor((x + reach) / CELL); i++)
      for (let j = Math.floor((z - reach) / CELL); j <= Math.floor((z + reach) / CELL); j++) for (const c of this._cells.get(`${i},${j}`) ?? []) if (c.name === 'wall') seen.add(c);
    this.camBlocks.length = 0;
    for (const c of seen) if (c.maxX > x - reach && c.minX < x + reach && c.maxZ > z - reach && c.minZ < z + reach) this.camBlocks.push(c);
  }

  // Capture the surroundings once at each centre. A view from the pool
  // includes the arena itself, which would appear in its own north glass.
  _reflections() {
    if (!this.gardens || this._probe) return;
    const capture = (position, omit) => {
      const probe = new THREE.WebGLCubeRenderTarget(256, { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      const camera = new THREE.CubeCamera(0.1, 3000, probe);
      camera.position.copy(position);
      const visible = omit.visible;
      omit.visible = false;
      try {
        camera.update(this.game.renderer, this.group);
      } finally {
        omit.visible = visible;
      }
      return probe;
    };
    if (this.arena) {
      const { x, z } = this.arena.centre;
      this._arenaProbe = capture(new THREE.Vector3(x, 5, z), this.arena.group);
      this.arena.reflect(this._arenaProbe.texture);
    }
    // Capture once at street height between the two rows of shop windows.
    this._streetProbe = capture(new THREE.Vector3(-168.6, STREET + 1.65, 188), this._shopGlass);
    this._shopGlass.material = surface.shopGlass(this._streetProbe.texture);
    this._probe = capture(this.gardens.surface.position, this.gardens.group);
    this.gardens.surface.material = surface.pool(this._probe.texture);
    // The pool sees the whole hall, including the very glass that
    // would reflect it. Capture the street and dome from the gallery
    // instead, with the near colonnade handled by the glazing shader.
    if (this.hall) {
      this._hallProbe = capture(this.hall.galleryView, this.hall.group);
      this.hall.reflect(this._hallProbe.texture);
    }
    if (this._towerGlass) this._towerGlass.material = surface.towerGlass(this._probe.texture);
  }

  // ------------------------------------------------------------------ in and out

  /** Whatever's showing goes out and Norfolk comes in. (As world/Lobby.js: enter, without a building to have come down from.) */
  enter() {
    const g = this.game;
    const ex = this.explore;
    const me = g.players[g.localSide];
    const keep = new Set([this.group, me.root, me.paddle.group, me.arm]);
    this._hidden = g.scene.children.filter((c) => c.visible && !keep.has(c));
    for (const c of this._hidden) c.visible = false;
    this.group.visible = true;
    this._reflections();
    this._stopWatching = this.chunks.watch(g.scene, g.camera, this.sun);
    // Keep moving cars out of the static reflection probes. Reuse the fleet on re-entry.
    if (!this.traffic) {
      const finishes = surface.trafficFinishes(this._streetProbe.texture);
      this.traffic = new Traffic(this.group, norfolkRoutes, {
        enabled: ex.trafficEnabled ?? (new URLSearchParams(location.search).get('traffic') !== '0'),
        makeVehicle: (i, model) => makeCar(i, { ...model, finishes }),
      });
    }
    this.pedestrians ??= this._makePedestrians?.(this) ?? null;
    this._far = g.camera.far;
    g.camera.far = Math.max(this._far, 5200);
    g.camera.updateProjectionMatrix();
    this._fog = g.scene.fog;
    this._bg = g.scene.background;
    g.scene.fog = new THREE.Fog(HAZE, 230, 1650);
    g.scene.background = new THREE.Color(HAZE);
    this._was = { colliders: ex.colliders, rects: ex.rects, camRects: ex.camRects, camBlocks: ex.camBlocks, spots: ex.spots, seats: ex.seats };
    Object.assign(ex, { colliders: this.colliders, rects: this.rects, camRects: this.camRects, camBlocks: this.camBlocks, spots: [...this.spots], seats: null });
    ex.world = 'lobby';
    ex.zoneAt = (x, z) => this.zoneAt(x, z);
    ex.surfaceAt = (x, z) => this.surfaceAt(x, z);
    this._groundFns = new Map();
    for (const p of g.players) {
      const sample = (x, z) => this.groundAt(x, z);
      this._groundFns.set(p, sample);
      p.groundAt = sample;
    }
    ex.zone = ''; // (so the place you begin in is said, as you arrive)
    this.active = true;
    this._city = g.sfx.city?.();
    this._cityK = 0;
    // The map in the corner, when it's you that's walking. (The stream has its own, in its overlay: stream/Stream.js.)
    if (!g.stream && !this.map) this.map = new CityMap({ explore: ex, stops: STOPS, north: BEARING, chart: chart(), road: { ...WALK, is: (x, z) => this.roadAt(x, z) } });
    this.map?.show(true);
  }

  leave() {
    const g = this.game;
    const ex = this.explore;
    for (const c of this._hidden ?? []) c.visible = true;
    this._hidden = null;
    this._stopWatching();
    this.group.visible = false;
    g.camera.far = this._far;
    g.camera.updateProjectionMatrix();
    g.scene.fog = this._fog;
    g.scene.background = this._bg;
    if (this._was) Object.assign(ex, this._was);
    ex.world = 'office';
    ex.zoneAt = null;
    ex.surfaceAt = null;
    for (const [p, sample] of this._groundFns ?? []) if (p.groundAt === sample) p.groundAt = () => 0;
    this.active = false;
    this._city?.stop();
    this._city = null;
    this.map?.show(false);
  }

  // ------------------------------------------------------------------ per frame

  update(dt) {
    if (!this.active) return;
    const g = this.game;
    const w = g.players[g.localSide].walk;
    this._skyMesh.position.copy(g.camera.position);
    if (this.traffic.enabled) {
      this.trafficTime += Math.min(dt, .25);
      this.trafficSignals = junctionPhase(this.trafficTime);
      this.showSignals(this.trafficSignals);
      // Explore takes over this tick in builds with the shared traffic controls.
      if (!this.explore._updateTraffic) {
        this.traffic.update(dt, { signals: this.trafficSignals, pedestrians: g.players.map((p) => p.walk?.pos) });
      }
    }
    this.pedestrians?.frame(dt);
    if (!this._photo) {
      this._time = (this._time ?? 0) + dt;
      this.parkSpray?.(this._time, g.camera.position);
      if (this.gardens && g.camera.position.distanceToSquared(this.gardens.surface.position) < 250 ** 2) this.gardens.update(this._time);
    }
    if (w) this._nearby(w.pos.x, w.pos.z);
    // Shadows where you are; or where a picture's being taken of.
    const f = this._focus;
    if (f) this._aim(f.x, f.z, f.span);
    else if (w) this._aim(w.pos.x, w.pos.z, SHADOWS);
    if (this._city) {
      this._cityK += (0.8 - this._cityK) * Math.min(1, dt * 2);
      this._city.set(this._cityK);
    }
    if (w) this.map?.update(w.pos.x, w.pos.z, w.yaw);
  }

  // ------------------------------------------------------------------ pictures

  /**
   * Holds the camera at one of the city's fixed views (cities/norfolk/index.js: `shots`, by name;
   * or a shot of your own: { from, to, fov, span, stand }), with nothing over the picture, until
   * it's called again with nothing. Resolves once the view's been drawn a few times: it's then the
   * same picture every time it's asked for, which is what scripts/norfolk-timelapse.mjs is for.
   */
  async photo(shot = null) {
    const g = this.game;
    const ex = this.explore;
    const cam = g.camera;
    if (typeof shot === 'string') shot = g.city?.shots?.[shot] ?? null;
    const was = this._photo;
    if (!shot) {
      if (!was) return false;
      this._photo = this._focus = null;
      this.traffic.setEnabled(was.traffic);
      this.showSignals(this.trafficSignals);
      if (ex.cinematic === was.hold) ex.cinematic = null;
      Object.assign(cam, { fov: was.fov, near: was.near });
      cam.updateProjectionMatrix();
      g.edgeHints.on = was.hints;
      g.resolution.configure(quality.profile);
      document.body.classList.remove('photo');
      return true;
    }
    const w = g.players[g.localSide].walk;
    if (!this.active || !w) return false;
    const { from, to, fov = 50, span = SHADOWS, stand = null } = shot;
    if (stand) {
      Object.assign(w.pos, { x: stand.x, z: stand.z });
      Object.assign(w, { yaw: stand.yaw, speed: 0, _body: undefined });
      ex._vel?.set(0, 0, 0);
    }
    const look = new THREE.Vector3(...to);
    const hold = {
      photo: true,
      update: () => {
        cam.position.set(...from);
        cam.lookAt(look);
      },
    };
    this.parkSpray?.(0);
    this.gardens?.update(0); // Hold the water at the same instant in every fixed view.
    this._photo = {
      hold, fov: was?.fov ?? cam.fov, near: was?.near ?? cam.near, hints: was?.hints ?? g.edgeHints.on,
      traffic: was?.traffic ?? this.traffic.enabled,
    };
    this.traffic.setEnabled(false);
    this.showSignals(junctionPhase(0));
    ex.cinematic = hold;
    // (A long lens from far off: nothing's nearer than a few metres, and the depth is better spent further out.)
    Object.assign(cam, { fov, near: Math.max(0.05, Math.min(4, look.distanceTo(new THREE.Vector3(...from)) / 120)) });
    cam.updateProjectionMatrix();
    this._focus = { x: to[0], z: to[2], span };
    g.edgeHints.on = false;
    // Every dot of the picture, however long a frame takes (render/DynamicResolution.js draws fewer when frames are slow).
    g.resolution.configure({ pixelRatio: Math.max(1, Math.min(2, window.devicePixelRatio || 1)), floor: 1 });
    document.body.classList.add('photo');
    await new Promise((done) => {
      let n = 8;
      const tick = () => (--n > 0 ? requestAnimationFrame(tick) : done());
      requestAnimationFrame(tick);
    });
    return true;
  }
}
