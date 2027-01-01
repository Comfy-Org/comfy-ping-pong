import { CircleGeometry, Group, Mesh } from 'three';
import { quality } from '../../render/Quality.js';
import { indexStaticRanges } from '../shared/IndexedRanges.js';
import { indexStaticTriangles } from '../shared/StaticTriangles.js';
import { StagedCityChunks } from '../shared/CityChunks.js';
import { meshTriangleRanges, nearbySegmentRanges, nearbyTriangleRanges } from '../shared/StaticRange.js';
import { WALK } from './frame.js';
import { Flat } from './geometry.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { gate, landing } from './landmarks/TownPointPaving.js';
import {
  aluminium, asphalt, avenuePaving, bayAsphalt, bowlLining, bronze, castStone, concrete, concreteDeep, coping, courtLimestone,
  domeSkin, entranceGlass, entranceInlay, entranceStone, entryTimber, epworthStone, flagCloth, foyerLight, freemasonStone,
  galleryMetal, galleryShrubs, garageConcrete, glazing, granbyPavers, granite, greenAggregate, greenFlags, greenTurf,
  hallScreenStone, inlay, kerb, lampGlass, lampIron, land, lawn, limewash, lot, paint, park, parkingStripe, PAVER, planterFinish, plaza,
  plazaTurf, poolMosaic, promenadeBrick, PROMENADE_TILE, ribbed, roofDeck, satinMetal, sidewalk, stairStone,
  streetBrick, terraceBrick, transitAluminium, travertine, water, yellow,
} from './materials.js';
import { building, plan, PLAZA, SCOPE_ARENA, CHRYSLER_HALL, EPWORTH, ANDREWS } from './plan.js';

// Count camera height so an aerial view can reuse vertices even on props
// directly below it. Hold each tier for 12 m on either side of a cut.
const midLOD = { midAt: 80, includeHeight: true, hysteresis: 12, returnHysteresis: 12 };
export const propLOD = { instanceLOD: { ...midLOD, farAt: 220 } };

// These opaque fittings can share a buffer between the sun and camera
// while leaving offscreen casters out of the camera draw.
export const streetProps = { ...propLOD, cullInstances: 'perPass' };

// Hold the wider vertex reuse through small zoom reversals. It changes
// only the index buffer, so keeping it down to 296 m loses no detail.
export const avenueProps = {
  ...streetProps,
  instanceLOD: { ...propLOD.instanceLOD, distantAt: 320, distantReturnHysteresis: 24 },
};

function filteredProps(props, filter, tiers) {
  return { ...props, instanceLOD: { ...props.instanceLOD, ...tiers, filter } };
}

// Turned metal profiles lose only collapsed faces at mid. Keep the
// original index up close and hold the compact one down to 20 m on return.
const castingLOD = { ...midLOD, midAt: 32, farAt: midLOD.midAt };
// The station and park repeat dense castings along long runs. Reuse
// corners sooner and cull shadow casters against the light independently.
const castingRows = {
  cullInstances: 'separate',
  instanceLOD: { ...avenueProps.instanceLOD, ...castingLOD, distantAt: 160 },
};

// The opal globes already share all reusable corners. Only the brass
// bands gain vertex reuse beyond the iron standards' mid tier.
const lampHardware = mesh => mesh.material === lampIron() ? 'mid' : mesh.material !== lampGlass();
// Sidewalk fittings share the closer casting thresholds. Individual castings
// can stop searching once no further corners can be reused.
export const sidewalkProps = filteredProps(castingRows, mesh => mesh.userData.lodLimit ?? true);

// Fully indexed parking hardware, trunks and shoots need no remapping.
const unindexedProps = filteredProps(avenueProps, mesh => mesh.userData.lodLimit ?? !mesh.geometry.index);
// Turned rails and well rims keep their compact index from 12 m out to 4 m on return.
const rimLOD = { midAt: 8, hysteresis: 4, returnHysteresis: 4, includeHeight: true };
// A single nearby site keeps the whole row at its finest selected tier.
// Share the closer cuts between dense planting and crossing hardware,
// but keep each kind of casting's own filter and hysteresis.
const denseTiers = { midAt: 16, farAt: 32, distantAt: 80 };
const plantingLOD = { ...unindexedProps.instanceLOD, ...denseTiers };

// Lamp bands finish sharing corners at far. Platform and crossing rows
// keep one more tier, with the same margin for small reversals.
const denseHardware = { ...midLOD, midAt: denseTiers.midAt, farAt: denseTiers.farAt, hysteresis: 8 };
const denseRows = { ...denseHardware, distantAt: denseTiers.distantAt };
const denseFittings = { ...sidewalkProps, instanceLOD: { ...sidewalkProps.instanceLOD, ...denseRows } };
// Each row gives a fixed surface, grouping radius and optional triangle cap.
// Measure the runs before sharing corners so camera and sun keep the same cuts.
function venueRanges(surfaces, build) {
  let size;
  return {
    // Keep one ordered index for the visible bays and their casters.
    cullRanges: 'compactUnion',
    rangeSize: mesh => size(mesh),
    build(module) {
      const venue = build(module);
      const ranges = new Map();
      for (const row of surfaces()) ranges.set(row[0], row);
      size = indexStaticRanges(venue.group, ranges, ({ geometry, material, castShadow }) => {
        const range = ranges.get(material);
        if (range) {
          const [, radius, maxTriangles] = range;
          return nearbyTriangleRanges(geometry.attributes.position.array, radius, maxTriangles, geometry.index?.array);
        }
        // Test remaining small glass batches a pane at a time.
        const triangles = (geometry.index?.count ?? geometry.attributes.position.count) / 3;
        if (material.transparent && !castShadow) return triangles <= 512 ? 2 : 48;
        return triangles <= 512 ? 12 : 192;
      });
      return venue;
    },
  };
}

// Both roofs use the same materials. Set the fabric span per venue
// so a fold at the eaves cannot pull the roof into an aisle-level draw.
const canopyRanges = (span, build) =>
  venueRanges(() => [[aluminium(), 6, 192], [flagCloth(), span, 60]], build);

const loadRoads = () => import('./StreetDistricts.js');
const loadGranby = () => import('./GranbyDistrict.js');
const loadDowntown = () => import('./DowntownLandmarks.js');
const loadBlocks = () => import('./DowntownBlocks.js');
const loadScope = () => import('./ScopeDistrict.js');
// Long rows of castings and trees often extend past the sun's frustum.
// Share the download and cull the shadow list independently of the camera.
const streetRows = { load: () => import('./props/StreetProps.js'), cullInstances: 'separate' };
const avenueTrees = { ...streetRows, instanceLOD: plantingLOD };

// All ground layers share one paint order. CityChunks
// tests their world bounds instead of the often city-wide mesh sphere.
function groundMesh(street, flat, material, name, tile = 1, y = STREET) {
  if (flat.empty) return new Group();
  const mesh = new Mesh(flat.geometry(tile), material);
  mesh.name = name;
  mesh.position.y = y;
  mesh.receiveShadow = true;
  // All ordered ground paint must follow the sky (-100) and finish
  // before contact shade (-1).
  mesh.renderOrder = -90 + (street._laid = (street._laid ?? 0) + 1);
  mesh.frustumCulled = false;
  return mesh;
}

// Share identical corners before CityChunks packs the visible runs.
// Groups and instanced rows keep their own buffers and distance tiers.
function packSurface(mesh) {
  if (mesh.isMesh && !mesh.isInstancedMesh) mesh.geometry = indexStaticTriangles(mesh.geometry, { wide: true });
  return mesh;
}

function packPanels(group) {
  // Only the direct panels are fixed. Nested vehicle LODs own their buffers.
  group.children.forEach(packSurface);
  return group;
}

// Collect in footprint order across all districts. Split at gaps between
// blocks and cap dense runs without adding a draw per facade.
function buildingSurface(id, name, material, bounds, radius, load = loadBlocks) {
  return {
    id, bounds, load, cullRanges: 'compactUnion',
    rangeSize: meshTriangleRanges(radius, 24),
    build: (_, parts) => {
      if (parts.empty) return { group: new Group() };
      const group = packSurface(parts.mesh(material(), name));
      group.position.y = STREET;
      return { group };
    },
  };
}

// The hall footprint closes part of the rim. Keep the height queries and
// colliders available even when all the podium draws are hidden.
function plazaPodium(shadows) {
  let size;
  return {
    id: 'plaza-podium', load: loadScope,
    bounds: { minX: -91, maxX: 127, minZ: -128, maxZ: 101, minY: -3.1, maxY: 4 },
    // Keep the visible flights and borders in one draw per surface.
    // The camera and sun share the same ordered index across gaps.
    cullRanges: 'compactUnion',
    rangeSize: mesh => size(mesh),
    build: ({ buildPodium, podiumRanges }, hallBox) => {
      const podium = buildPodium(PLAZA, plan.paths, hallBox, shadows);
      size = podiumRanges(podium.group);
      return podium;
    },
  };
}

// Include the two-metre flag sweep and the full fountain spray envelope.
// Keep the material lookups local to installation and the arena download.
function plazaGardens(shadows, benches) {
  let ranges;
  return {
    id: 'plaza-gardens',
    bounds: { minX: -85, maxX: 99, minZ: -130, maxZ: 97, minY: -4, maxY: 13 },
    // Share the closer crossing tiers across the short seat rows.
    ...denseFittings,
    load: loadScope,
    build: ({ buildScopePlaza, gardenRanges }, arena) => {
      const gardens = buildScopePlaza(PLAZA, arena, shadows, benches);
      if (gardens) ranges = gardenRanges(gardens);
      return { group: gardens?.group ?? new Group(), gardens };
    },
    cullRanges: mesh => ranges.cullRanges(mesh),
    rangePadding: mesh => ranges.rangePadding(mesh),
    rangeSize: mesh => ranges.rangeSize(mesh),
  };
}

// The plaza, lamps, railings and tree rows contribute to the initial reflection
// captures, contact shadows and collision index. Keep their full geometry
// anywhere the camera or the sun can see it.
export function streetChunks(street, shadows, benches, mass) {
  const arena = building(SCOPE_ARENA);
  const hall = building(CHRYSLER_HALL);
  const church = building(EPWORTH);
  const school = building(ANDREWS);
  let parkHardware;
  const parkSite = () => ({ mass, group: new Group(), colliders: street.colliders, shadows, street: STREET });
  // Each fountain's moving drops stay inside its eight-metre spray sphere.
  // Neither the water nor the spray casts a shadow.
  const fountain = (id, [x, z], builder) => ({
    id, load: loadRoads,
    bounds: { minX: x - 8, maxX: x + 8, minZ: z - 8, maxZ: z + 8, minY: STREET - 8, maxY: STREET + 9 },
    cameraOnly: true,
    cullRanges: mesh => mesh.isMesh || mesh.isPoints,
    // Each jet starts with 34 drops spanning at least half its nominal height.
    // Allow (1.08 - 0.5) × 3.48 m of extra rise on the tallest jet.
    rangePadding: mesh => mesh.isPoints ? 2.1 : 0,
    rangeSize({ geometry, isPoints }) {
      if (isPoints) return 34;
      if (geometry instanceof CircleGeometry) return 8; // North Gate pool sectors
      return nearbyTriangleRanges(geometry.attributes.position.array, 0.75);
    },
    build: module => {
      const site = parkSite();
      return { group: site.group, update: builder(module, site) };
    },
  });

  // The street and quay share post castings. Keep each run in its original
  // batches so intersecting panels and posts retain their draw order.
  let buildRails;
  const rails = (section, minX, maxX, minZ, maxZ) => ({
    id: `railings-${section}`,
    bounds: { minX, maxX, minZ, maxZ, minY: -2, maxY: 0 },
    ...streetRows,
    // Only the turned profiles have collapsed ends.
    instanceLOD: { ...rimLOD, filter: sidewalkProps.instanceLOD.filter },
    build: ({ railingSections }) => {
      buildRails ??= railingSections(shadows, street.colliders);
      return buildRails(section);
    },
  });
  // The street supplies the sites and the podium supplies their heights.
  function treeRow(name, sites, build, central) {
    const group = new Group();
    group.name = name;
    if (sites.length) {
      for (const mesh of build(sites, street.podium?.groundAt, shadows, central)) {
        mesh.castShadow = mesh.receiveShadow = true;
        group.add(mesh);
      }
    }
    return { group };
  }
  const fittings = { ...sidewalkProps, load: () => import('./props/SidewalkFittings.js') };
  // Any layer can install first. Build the shared mast layout and record
  // its contact shade and colliders only once.
  let signals;
  const junction = ({ buildSignals }) => signals ??= buildSignals(shadows, STREET);
  const dense = { ...denseFittings, load: fittings.load };
  // Mapped outlines can build their own layer at installation. The other
  // layers take the accumulated paint from their street or plaza builder.
  const pavingLayer = (load, y = STREET) => (id, name, material, tile, bounds, { radius, cap, rangeLOD, pack, areas }) => ({
    id, load, bounds: { minY: y, maxY: y, ...bounds },
    cameraOnly: true, rangeLOD, cullRanges: 'compact',
    rangeSize: cap === 1 ? 1 : meshTriangleRanges(radius, cap),
    build: (module, flat) => {
      if (areas && !flat) {
        flat = new Flat();
        for (const { ring, holes } of areas(module)) flat.shape(ring, holes);
      }
      const group = groundMesh(street, flat, material(), name, tile, y);
      if (pack && group.isMesh) packSurface(group);
      return { group };
    },
  });
  const roadLayer = pavingLayer(loadRoads);
  const granbyLayer = pavingLayer(loadGranby);
  const shopRanges = meshTriangleRanges(1.5, 12);
  const walkLayer = pavingLayer(fittings.load);
  // Share corners sooner on the way out and hold them longer on return.
  // The broad ground layers have a 24 m band for camera reversals.
  const rangeLOD = { midAt: 48, farAt: 128, includeHeight: true, hysteresis: 8, returnHysteresis: 16 };
  const walkRanges = { radius: 6, cap: 24, rangeLOD };
  const slabLOD = { ...rangeLOD, midAt: 32, farAt: 80, returnHysteresis: 12 };
  const crossingRanges = { ...walkRanges, radius: 4, cap: 12 };
  // The western brick courses and recessed borders are only a few
  // metres wide. Use the closer slab cuts even on long approaches.
  const brickRanges = { ...crossingRanges, rangeLOD: slabLOD };
  // Flat road ribbons, round joins and paired stripe triangles share
  // exact corners at every distance. Pack once before clipping the runs.
  const paintRanges = { radius: 6, cap: 24, pack: true };
  const roadBounds = { minX: -740, maxX: 848, minZ: -1476, maxZ: 1070 };
  // The rails turn at the plaza and continue past both boarding zones.
  // Split each parallel strip at bends and when it restarts at the far end.
  const trackBounds = { minX: -161, maxX: 86, minZ: 100, maxZ: 712 };
  const far = 3000;
  const courtLayer = pavingLayer(loadDowntown);
  // Keep survey order within each material. The Green has its own turf.
  const mapped = (kind, radius = 40, cap = 8) => ({
    radius, cap, rangeLOD: slabLOD,
    areas: ({ GREEN }) => plan.areas.filter(a => a.kind === kind && a.id !== GREEN),
  });
  const garageLayer = pavingLayer(loadBlocks);
  const plazaLayer = pavingLayer(loadScope, 0);
  const lawnLayer = pavingLayer(loadScope);
  // The gardens are built only around the rectangular pool opening.
  const hasGardens = PLAZA?.holes.some(h => h.length === 4);
  const plazaBounds = { minX: -85, maxX: 126, minZ: -126, maxZ: 96 };
  const arenaBounds = { minX: -85, maxX: 55, minZ: -107, maxZ: 33 };
  const plazaRanges = { radius: 4, cap: 48, rangeLOD: slabLOD };
  // Stone and joint ribbons share corners even at the closest tier.
  const entranceRanges = { radius: 2, cap: 24, pack: true };
  return new StagedCityChunks(street.group, [
    // Market adds curb returns and drains before the Green paths are laid.
    // Each inlay, trench and planting bed keeps its own camera and shadow range.
    {
      id: 'market-court',
      bounds: { minX: 246, maxX: 315, minZ: 332, maxZ: 430, minY: STREET, maxY: STREET + 1 },
      cullRanges: 'paged',
      rangeSize: ({ geometry }, { rangeSizes }) => {
        // Keep small drains whole. Split dense fans and beds within each
        // site so neither end of a long row holds the entire site in view.
        const xyz = geometry.attributes.position.array;
        let end = 0;
        return rangeSizes.flatMap(count => {
          const start = end;
          end += count * 9;
          return count <= 192 ? count : nearbyTriangleRanges(xyz.subarray(start, end), 1, 64);
        });
      },
      load: loadRoads,
      build: ({ marketStreet }, { avenues, kerbs, roadway, turf, shrubs, drains }) => {
        const { plates, details } = marketStreet(plan, avenues, kerbs, roadway, mass,
          { turf, shrubs, shadows, street: STREET, drains });
        return { group: details.mesh, rangeSizes: details.rangeSizes, plates };
      },
    },
    // The short boarding runs share the closer slab tiers. Keep each
    // rounded ribbon joint intact across the gaps between bays.
    {
      id: 'transit-boarding',
      bounds: { minX: 287, maxX: 423, minZ: 76, maxZ: 156, minY: STREET, maxY: STREET },
      cameraOnly: true, cullRanges: 'compact', rangeLOD: slabLOD,
      rangeSize: meshTriangleRanges(6, 12),
      load: fittings.load,
      build: ({ transitAprons }, { avenues, roadway, kerbs, shrubs }) => {
        const { concrete, plates, paveIsland } = transitAprons(avenues, plan, roadway, kerbs, mass, shrubs, shadows);
        return { group: concrete, plates, paveIsland };
      },
    },
    // Preserve the original island bounds. Three updates the parked buses'
    // LOD only while this parent is visible, even on a turn past the roof.
    {
      id: 'transit-platform', load: fittings.load,
      bounds: { minX: 293, maxX: 411, minZ: 84, maxZ: 141, minY: -2, maxY: 5.1 },
      cullRanges: 'compactUnion', rangeSize: meshTriangleRanges(4, 24),
      build: (_, group) => ({ group: packPanels(group) }),
    },
    // Both shelters use the same sheet material and street elevation.
    // Cull individual spans and submit the surviving panels in one draw.
    buildingSurface('transit-canopies', 'Silver canopy panels', transitAluminium,
      { minX: 265, maxX: 411, minZ: 84, maxZ: 146, minY: -2, maxY: 5.1 }, 4, fittings.load),
    // Install while the paths and slabs are open so the bays join the paving
    // and the colliders enter the street in their original order.
    {
      id: 'benches-green',
      bounds: { minX: -58, maxX: -4, minZ: 290, maxZ: 357, minY: STREET - 0.1, maxY: STREET + 1 },
      ...dense,
      build: ({ buildGreenBenches }, { avenues, paving }) => buildGreenBenches(plan.paths, avenues, shadows, paving),
    },
    {
      id: 'benches-saint-pauls',
      bounds: { minX: 109, maxX: 132, minZ: -121, maxZ: -60, minY: STREET - 0.1, maxY: STREET + 1 },
      ...dense,
      build: ({ boulevardBenches }, slabs) => boulevardBenches(plan.paths, slabs, shadows),
    },
    // Both the hall and the plaza contribute sites before installation.
    {
      id: 'benches-chrysler',
      bounds: { minX: 21, maxX: 53, minZ: 38, maxZ: 86, minY: -0.1, maxY: 1 },
      ...fittings,
      build: ({ buildChryslerBenches }) => ({
        group: benches?.length ? buildChryslerBenches(benches, shadows) : new Group(),
      }),
    },
    roadLayer('street-kerbs', 'kerbs', kerb, 1, roadBounds, paintRanges),
    roadLayer('street-asphalt', 'streets', asphalt, 1, roadBounds, paintRanges),
    // The scored slabs have distinct face normals. Reuse exact corners
    // within each visible stretch and release the far tier below 68 m.
    roadLayer('downtown-paving', 'Downtown sidewalk paving', avenuePaving, 1,
      { minX: -598, maxX: 593, minZ: -618, maxZ: 1082, minY: STREET - 0.01 },
      { radius: 12, cap: 48, rangeLOD: slabLOD }),
    // Wood and the east approaches share these paint layers with other
    // districts. Split the stripes at road bends and the bars by crossing.
    roadLayer('dividing-lines', 'Dividing lines', yellow, 1,
      { minX: -608, maxX: 553, minZ: -611, maxZ: 981 }, paintRanges),
    roadLayer('lane-lines', 'Lane lines', paint, 1,
      { minX: -608, maxX: 552, minZ: -613, maxZ: 1060 }, paintRanges),
    // Keep more shared sidewalk corners together for the far tier.
    // The painted bars can drop out in shorter runs of three stripes.
    roadLayer('edge-walks', 'sidewalks', sidewalk, 2.25,
      { minX: -710, maxX: 767, minZ: -676, maxZ: 1076 }, { ...walkRanges, radius: 9, cap: 36 }),
    roadLayer('crossing-bars', 'crossings', paint, 1,
      { minX: -613, maxX: 556, minZ: -599, maxZ: 1032 }, { ...paintRanges, radius: 2, cap: 6 }),
    // Let each shop apron choose its slab tier independently of the
    // waterfront. Compact the visible runs in the original paint order.
    granbyLayer('granby-promenade', 'Waterside walk herringbone', promenadeBrick, PROMENADE_TILE,
      { minX: -249, maxX: 136, minZ: 111, maxZ: 985 }, { ...walkRanges, rangeLOD: slabLOD }),
    // NorthWalks contributes to each of these citywide layers. Split at
    // gaps between aprons and cap the curved median and ramp returns.
    walkLayer('shop-aprons', 'Brick walks and shop aprons', granbyPavers, 1.92,
      { minX: -583, maxX: 576, minZ: -619, maxZ: 965 }, walkRanges),
    walkLayer('walk-verges', 'Medians and verges', lawn, 1,
      { minX: -570, maxX: 594, minZ: -612, maxZ: 980 }, walkRanges),
    walkLayer('crossing-beds', 'Downtown crossing beds', asphalt, 1,
      { minX: -595, maxX: 574, minZ: -608, maxZ: 987 }, crossingRanges),
    // The west walk batches also collect distant crossings and aprons.
    // Tier each visible stretch independently in the same ordered draw.
    walkLayer('historic-walks', 'Historic brick walks', promenadeBrick, PROMENADE_TILE,
      { minX: -597, maxX: 377, minZ: -606, maxZ: 653 }, brickRanges),
    walkLayer('freemason-setts', 'Freemason stone paving', freemasonStone, 3.6,
      { minX: -545, maxX: -412, minZ: 229, maxZ: 366 }, { ...brickRanges, radius: 2, cap: 6 }),
    walkLayer('brick-crossings', 'Brick crossings', promenadeBrick, PROMENADE_TILE,
      { minX: -576, maxX: -66, minZ: 144, maxZ: 753 }, brickRanges),
    walkLayer('freemason-trim', 'Freemason gutters and brick headers', avenuePaving, 1,
      { minX: -593, maxX: 256, minZ: 89, maxZ: 600, minY: STREET - 0.01 },
      brickRanges),
    // Only the land backdrop spans the horizon. The eastern water and
    // the lawns and parks in Young Terrace and Freemason cull separately.
    courtLayer('map-ground', 'land', land, 1,
      { minX: -far, maxX: far, minZ: -far, maxZ: far },
      { radius: 3 * far, areas: () => [{ ring: [[-far, -far], [far, -far], [far, far], [-far, far]] }] }),
    courtLayer('map-water', 'water', water, 1,
      { minX: 551, maxX: 776, minZ: 136, maxZ: 194 }, mapped('water', 16, 4)),
    courtLayer('map-lawns', 'lawns', lawn, 1,
      { minX: -234, maxX: 345, minZ: -450, maxZ: 712 }, mapped('grass')),
    courtLayer('map-parks', 'parks', park, 1,
      { minX: -488, maxX: 251, minZ: -446, maxZ: 151 }, mapped('park')),
    // The small lawn can share its exact corners once at every distance.
    courtLayer('green-turf', 'MacArthur Green', plazaTurf, 96,
      { minX: -71, maxX: 11, minZ: 283, maxZ: 372 },
      { radius: 6, pack: true, areas: ({ GREEN }) => plan.areas.filter(a => a.id === GREEN) }),
    // Keep the indexed terrace borders and diagonal walk in paint order.
    // Cap a run at the ten triangles of a bevelled four-sided paver.
    courtLayer('green-paths', 'MacArthur Green paths', greenAggregate, 3,
      { minX: -73, maxX: 13, minZ: 280, maxZ: 415, minY: -1.66, maxY: -1.61 },
      { radius: 1, cap: 10 }),
    // Keep each broad apron together across its 17 m width. The Green
    // and the distant hotel court share a draw but use local slab tiers.
    courtLayer('green-terraces', 'MacArthur Green terraces', greenFlags, 4.8,
      { minX: -68, maxX: -8, minZ: -235, maxZ: 371 }, { radius: 18, cap: 6, rangeLOD: slabLOD }),
    courtLayer('brambleton-mosaic', 'Brambleton court mosaic', poolMosaic, 2.4,
      { minX: -43, maxX: -15, minZ: -222, maxZ: -195 }, { radius: 0.5, pack: true }),
    // Keep the slope, tint and paint order. Tier each concrete pour
    // independently and share the stripe corners at every distance.
    garageLayer('scope-garage-ramp', 'Scope garage ramp', garageConcrete, 1,
      { minX: 37, maxX: 123, minZ: 3, maxZ: 30, minY: -3.1, maxY: STREET },
      { ...walkRanges, radius: 5, cap: 20 }),
    garageLayer('scope-garage-divider', 'Scope garage divider', yellow, 1,
      { minX: 53, maxX: 122, minZ: 9, maxZ: 24, minY: -3.1, maxY: STREET },
      { ...paintRanges, cap: 4 }),
    // The verge collects islands and courts far beyond the plaza itself.
    lawnLayer('scope-verge', 'Scope verge', greenTurf, 8,
      { minX: -610, maxX: 616, minZ: -606, maxZ: 1073 },
      { ...walkRanges, radius: 16, cap: 48 }),
    // Clip the bed and grooves in shorter runs through both bends.
    // Use the same lossless index tiers as the brick crossings.
    walkLayer('track-paving', 'Tide track paving', granbyPavers, 1.92, trackBounds, brickRanges),
    walkLayer('rail-grooves', 'Tide rail grooves', asphalt, 1, trackBounds, brickRanges),
    // Install the station while the shared paving and rail beds are open.
    // Pack the repeated deck panels and guards before selecting tiers.
    // Only the untinted edge and guard rows still gain from remapping.
    {
      id: 'monticello-platform', load: fittings.load,
      bounds: { minX: -87, maxX: -81, minZ: 201, maxZ: 266, minY: -2, maxY: 1.3 },
      cullInstances: 'separate',
      instanceLOD: { ...rimLOD, farAt: 16, filter: mesh => !mesh.instanceColor },
      build: ({ monticelloMedian, stationAprons }, { avenues, tracks, kerbs, roadway, shrubs }) => {
        const { boarding, screens, ...sites } =
          monticelloMedian(plan.roads, avenues, tracks, kerbs, roadway, mass, shadows, shrubs);
        for (const mesh of boarding.children) {
          if (!mesh.userData.lodLimit) mesh.geometry = indexStaticTriangles(mesh.geometry, { wide: true });
        }
        return { group: boarding, windbreaks: indexStaticTriangles(screens.geometry()), ...sites, stationAprons };
      },
    },
    // The flush track extends well beyond the island and never casts.
    {
      id: 'monticello-track', load: fittings.load,
      bounds: { minX: -91, maxX: -78, minZ: 142, maxZ: 282, minY: STREET - 0.1, maxY: STREET + 0.1 },
      cameraOnly: true, cullInstances: true,
      build: (_, group) => {
        for (const mesh of group.children) mesh.geometry = indexStaticTriangles(mesh.geometry, { wide: true });
        return { group };
      },
    },
    // Span wires cast even when the platform and rail beds are out of view.
    {
      id: 'monticello-overhead', load: fittings.load,
      bounds: { minX: -98, maxX: -65, minZ: 152, maxZ: 259, minY: 2, maxY: 9 },
      cullInstances: 'separate', cullRanges: 'compactUnion', rangeSize: 12,
      build: (_, group) => {
        group.traverse(packSurface);
        return { group };
      },
    },
    // Both stations share this transparent draw. Keep the panes in order
    // and test them independently of the central platform and the sun.
    {
      id: 'monticello-windbreaks', load: fittings.load,
      bounds: { minX: -86, maxX: 20, minZ: 238, maxZ: 693, minY: STREET, maxY: STREET + 3.5 },
      cameraOnly: true, cullRanges: 'compact', rangeSize: 2,
      build: (_, geometry) => {
        const group = new Mesh(geometry, entranceGlass());
        group.name = 'Monticello platform windbreaks';
        group.position.y = STREET;
        return { group };
      },
    },
    // The verge and platform share one globe batch along the station block.
    {
      id: 'lamps-monticello',
      bounds: { minX: -87, maxX: -72, minZ: 191, maxZ: 262, minY: STREET - 0.1, maxY: STREET + 5.1 },
      ...dense,
      build: ({ buildStationLamps }, sites) => ({ group: buildStationLamps(sites) }),
    },
    // The two etched screens occupy just the central bays of the platform.
    {
      id: 'benches-monticello',
      bounds: { minX: -86, maxX: -82, minZ: 238, maxZ: 246, minY: STREET, maxY: STREET + 3 },
      ...dense,
      build: ({ buildStationSeats }, sites) => ({ group: buildStationSeats(sites) }),
    },
    // Paint the map footprints before the streets. Only the fitted rows
    // and their stripes are confined to the smaller parking envelope.
    {
      id: 'parking-areas', load: fittings.load,
      bounds: { minX: -627, maxX: 806, minZ: -699, maxZ: 946, minY: STREET, maxY: STREET },
      cameraOnly: true, cullRanges: 'compact', rangeLOD,
      rangeSize: (_, { sizes }) => sizes,
      build: ({ parkingAreas }) => {
        const { flat, sizes } = parkingAreas(plan.areas);
        return { group: groundMesh(street, flat, lot(), 'car parks'), sizes };
      },
    },
    // Each textured bay reuses both diagonal corners even up close.
    // Pack once and cull whole bays independently of the hardware.
    {
      id: 'parking-fittings', load: fittings.load,
      bounds: { minX: -620, maxX: 620, minZ: -620, maxZ: 620, minY: STREET - 0.1, maxY: STREET + 7.5 },
      cameraOnly: true, cullRanges: 'compact', rangeSize: 2,
      instanceLOD: plantingLOD,
      build: ({ surfaceLots, paintBays }, { avenues, ...surfaces }) => {
        const { paving, fittings } = surfaceLots(plan, avenues, { ...surfaces, mass, shadows, colliders: street.colliders });
        if (!paving.empty) fittings.add(packSurface(groundMesh(street, paving, bayAsphalt(paintBays), 'Parking asphalt')));
        return { group: fittings };
      },
    },
    // Other streets contribute paint after the lot layout is complete.
    walkLayer('parking-stripes', 'Parking bays', parkingStripe, 1,
      { minX: -620, maxX: 620, minZ: -620, maxZ: 620 },
      { ...walkRanges, radius: 8, cap: 16 }),
    // Load with the lot fittings, but build after the facades so parked
    // bodies and contact shadows stay in order. The indexed wheel still
    // shares more corners at far. Distant would repeat the same indices.
    {
      id: 'parking-wheels',
      bounds: { minX: -620, maxX: 620, minZ: -620, maxZ: 620, minY: STREET - 0.01, maxY: STREET + 0.65 },
      // Near and mid are identical. Switch once, at the dense far cut.
      instanceLOD: { ...castingLOD, farAt: denseRows.farAt, hysteresis: denseRows.hysteresis },
      cullInstances: 'separate',
      load: fittings.load,
      build: ({ parkInLots }, bays) => ({
        group: bays.length ? parkInLots(mass, bays, shadows, street.colliders) : new Group(),
      }),
    },
    // The pedestrian castings occupy just the four eastern corners.
    // They share all matching corners by the dense hardware's far tier.
    {
      id: 'pedestrian-signals', load: fittings.load,
      bounds: { minX: 171, maxX: 217, minZ: 67, maxZ: 113, minY: STREET - 0.1, maxY: STREET + 3.1 },
      cullInstances: 'separate', instanceLOD: denseHardware,
      build: module => ({ group: junction(module).heads }),
    },
    {
      id: 'traffic-signals', load: fittings.load,
      bounds: { minX: -180, maxX: 218, minZ: -179, maxZ: 125, minY: STREET - 0.1, maxY: STREET + 7.5 },
      cullRanges: 'compactUnion',
      rangeSize: (mesh, signals) => signals.rangeSize(mesh),
      build: junction,
    },
    // Only the lit discs at Brambleton move. Each twelve-triangle disc
    // can travel one socket above or below its measured position.
    {
      id: 'signal-lenses', load: fittings.load,
      bounds: { minX: 54, maxX: 105, minZ: -176, maxZ: -126, minY: STREET + 5.4, maxY: STREET + 6.7 },
      cullRanges: 'compactUnion', rangeSize: 12,
      rangePadding: (_, signals) => signals.lensStep,
      build: module => {
        const { lights, lensStep } = junction(module);
        return { group: lights, lensStep };
      },
    },
    // Crown sizes vary. Keep each plant together so one range cannot
    // bridge two streets and force both into a camera or shadow draw.
    {
      id: 'street-planting', load: fittings.load,
      bounds: { minX: -620, maxX: 630, minZ: -620, maxZ: 1060, minY: -3, maxY: 4 },
      // Without shadows, skip long gaps between districts directly in
      // the static index. The two-pass path still compacts their union.
      cullRanges: quality.profile.shadows ? 'compactUnion' : 'paged',
      rangeSize: (_, { sizes }) => sizes,
      build: (_, shrubs) => {
        if (shrubs.empty) return { group: new Group() };
        const sizes = shrubs.list.map(g => (g.index?.count ?? g.attributes.position.count) / 3);
        const group = packSurface(shrubs.mesh(galleryShrubs(), 'Scope podium planting'));
        return { group, sizes };
      },
    },
    // One index keeps the stones in paint order. Choose the walk tier
    // independently at each crossing from the courtyard to the east edge.
    {
      id: 'crossing-flags', load: loadBlocks, rangeLOD,
      bounds: { minX: 65, maxX: 580, minZ: -380, maxZ: 380, minY: STREET - 0.1, maxY: STREET + 0.2 },
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: meshTriangleRanges(1, 64),
      build: ({ buildCrossingFlags }, paving) => buildCrossingFlags(paving),
    },
    // Covers, grates and warning plates extend beyond the walkable grid.
    {
      id: 'downtown-sidewalks',
      bounds: { minX: -610, maxX: 610, minZ: -630, maxZ: 900, minY: STREET - 0.1, maxY: STREET + 0.1 },
      // Share the seat tiers while keeping valve covers out of the remap.
      ...dense,
      build: ({ downtownFittings }, sites) => downtownFittings(sites),
    },
    // Cull the Brambleton kerbs and tree wells together, independently
    // of the citywide crossing plates and drains.
    {
      id: 'brambleton-fittings',
      bounds: { minX: -435, maxX: 435, minZ: -270, maxZ: 42, minY: STREET - 0.1, maxY: STREET + 1.2 },
      // Reuse the well rim cuts for the low kerbs and guards. Hold the
      // last tier on the long rows down to 24 m on approach.
      ...filteredProps(dense, sidewalkProps.instanceLOD.filter,
        { ...rimLOD, farAt: 16, distantAt: 32, distantReturnHysteresis: 8 }),
      build: ({ brambletonFittings }, sites) => brambletonFittings(sites),
    },
    // A narrow strip from the first bollards to the last tree grate.
    {
      id: 'granby-fittings',
      bounds: { minX: -185, maxX: -155, minZ: 68, maxZ: 695, minY: STREET - 0.1, maxY: STREET + 1 },
      ...dense,
      build: ({ granbyFittings }, sites) => granbyFittings(sites),
    },
    // From the Brambleton corner to the southernmost refuge island.
    // Build after the street layout, before the first reflection capture.
    {
      id: 'saint-pauls-fittings',
      bounds: { minX: 68, maxX: 342, minZ: -130, maxZ: 260, minY: STREET - 0.1, maxY: STREET + 1.3 },
      ...dense,
      build: ({ saintPaulsFittings }, sites) => saintPaulsFittings(sites),
    },
    // Only the river and base paint need the full shoreline envelope.
    {
      id: 'waterfront-ground', load: loadRoads,
      bounds: { minX: -2742, maxX: 1941, minZ: -218, maxZ: 2924, minY: STREET, maxY: STREET },
      // Neighbouring triangles in a shoreline fan can share their first
      // corner while reaching different piers. Clip them independently
      // and share exact corners once, across the whole paint layer.
      cameraOnly: true, cullRanges: 'compact', rangeSize: 1,
      build: (_, layers) => {
        const group = new Group();
        for (const [flat, material, name, tile] of layers) {
          if (!flat.empty) group.add(packSurface(groundMesh(street, flat, material, name, tile)));
        }
        return { group };
      },
    },
    // Clip the broad approach roads by face too. Keep the scored
    // garden walks and boarding pier on the closer slab tiers.
    roadLayer('waterfront-drives', 'Waterfront drives', asphalt, 1,
      { minX: -570, maxX: 41, minZ: 788, maxZ: 1047 }, { cap: 1, pack: true }),
    roadLayer('river-walk', 'River walk', granbyPavers, 1.92,
      { minX: -454, maxX: 148, minZ: 785, maxZ: 1085 }, paintRanges),
    roadLayer('garden-walks', 'Town Point garden walks', avenuePaving, 1,
      { minX: -428, maxX: -62, minZ: 864, maxZ: 1077, minY: STREET - 0.02 },
      { radius: 4, cap: 32, rangeLOD: slabLOD }),
    roadLayer('quay-decks', 'Quays and piers', sidewalk, 3.6,
      { minX: -661, maxX: 406, minZ: 654, maxZ: 1146 }, paintRanges),
    roadLayer('boarding-pier', 'Boarding pier', greenFlags, 3.6,
      { minX: -431, maxX: -409, minZ: 764, maxZ: 791 }, brickRanges),
    // The seating pads join the shared massing before the festival stage.
    {
      id: 'town-point-furniture',
      bounds: { minX: -440, maxX: -70, minZ: 930, maxZ: 1080, minY: -2, maxY: 4 },
      // Only the pendants benefit from remapping. Seats and globes
      // already share all reusable vertices at every distance.
      ...filteredProps(castingRows, mesh => mesh === parkHardware, denseRows),
      load: loadRoads,
      build: ({ parkFurniture, waterfront }) => {
        const site = parkSite();
        parkHardware = parkFurniture(site, waterfront);
        return { group: site.group };
      },
    },
    {
      id: 'town-point-stage', load: loadRoads,
      bounds: { minX: -259, maxX: -236, minZ: 1012, maxZ: 1037, minY: STREET, maxY: 12 },
      // Split the rigging between towers and the fabric at half-row intervals.
      ...canopyRanges(11, ({ bandShell }) => {
        const site = parkSite();
        bandShell(site);
        return { group: site.group };
      }),
    },
    fountain('north-gate-fountain', gate, ({ northGate }, site) => northGate(site)),
    fountain('waterside-landing-fountain', landing, ({ watersideLanding }, site) => watersideLanding(site)),
    PLAZA && plazaPodium(shadows),
    // Plaza paint sits at zero except for the lawn at the foot of the stairs.
    // Keep the broad base triangles separate from the short curves and seams.
    PLAZA && plazaLayer('plaza-paving', 'Scope Plaza', plaza, PAVER * 16, plazaBounds,
      { ...plazaRanges, radius: 36, cap: 12, areas: () => [PLAZA] }),
    PLAZA && plazaGardens(shadows, benches),
    hasGardens && lawnLayer('plaza-lawns', 'Monticello lawns', greenTurf, 8,
      { minX: -80, maxX: -61, minZ: 75, maxZ: 96 }, { ...plazaRanges, radius: 2 }),
    hasGardens && plazaLayer('plaza-bands', 'Plaza bands', inlay, 1, arenaBounds, plazaRanges),
    hasGardens && plazaLayer('pool-apron', 'Pool apron', terraceBrick, PAVER * 16, plazaBounds, plazaRanges),
    (hasGardens || arena) && plazaLayer('plaza-stone', 'Plaza stone bands', entranceStone, 1, plazaBounds, entranceRanges),
    (hasGardens || arena) && plazaLayer('plaza-joints', 'Plaza control joints', entranceInlay, 1, plazaBounds, entranceRanges),
    arena && {
      id: 'arena',
      // Split planting at gaps between beds and keep each canopy together.
      ...venueRanges(() => [
        [ribbed(), 6], [galleryShrubs(), 6],
        [planterFinish(), 6], [entryTimber(), 16],
        // Separate each banner's sleeves, then take half the cloth at a time
        // (19 columns of nine quads) without spanning gaps between bays.
        [flagCloth(), 4, 342],
        // Cut the indexed dome along each meridian, at most sixteen
        // quads at a time, splitting again at the jump back to the rim.
        [domeSkin(), 9, 32],
        // Group the lower bowl roughly one bay at a time. Cap the denser
        // sloping lining at four panels (half a bay) per range.
        [bowlLining(), 13, 40],
        // Clip the gallery at half-bay intervals. Shorter frame and rail
        // runs keep the opposite stair out of a close concourse view.
        [bronze(), 7, 72],
        // Split the curved glazing at gaps between banks of panes.
        // Cap each run at one row of eight upper panes (four quads each).
        [glazing(false), 8, 64],
        [galleryMetal(), 7, 96], [satinMetal(), 7, 96], [foyerLight(), 7, 96],
        // Keep the rim separate from the planters and split each
        // buttress shoe in half for close cuts along the concourse.
        [coping(), 12, 96], [castStone(), 8, 56],
        // Leave the concourse and soffit in separate depth-sorted draws.
        // Trim the stairs and curved spans independently in both passes.
        [granite(), 4, 48], [concreteDeep(), 4, 36],
      ], ({ buildScopeArena }) => buildScopeArena(arena.ring, shadows)),
      bounds: { minX: -84, maxX: 55, minZ: -107, maxZ: 32, minY: -2, maxY: 36 },
      load: loadScope,
    },
    // Boush and the terminal join the shared roof and brick draws. Pack
    // the visible bays and shadow casters together in footprint order.
    buildingSurface('roof-decks', 'St Pauls and MacArthur roof decks', roofDeck,
      { minX: -660, maxX: 620, minZ: -640, maxZ: 960, minY: -2, maxY: 100 }, 8),
    buildingSurface('downtown-masonry', 'Downtown street masonry', streetBrick,
      { minX: -660, maxX: 620, minZ: -640, maxZ: 1080, minY: -2, maxY: 100 }, 8),
    buildingSurface('monticello-limestone', 'Monticello limestone', courtLimestone,
      { minX: -340, maxX: 80, minZ: -90, maxZ: 940, minY: -2, maxY: 90 }, 24),
    buildingSurface('warehouse-masonry', 'Monticello warehouse masonry', limewash,
      { minX: -125, maxX: -95, minZ: 140, maxZ: 175, minY: -2, maxY: 25 }, 12, fittings.load),
    // Separate neighbouring window bays while keeping a single reflective mesh.
    {
      id: 'tower-glass', load: loadBlocks,
      bounds: { minX: -660, maxX: 620, minZ: -640, maxZ: 1080, minY: -2, maxY: 100 },
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: meshTriangleRanges(4, 12),
      build: ({ buildTowerGlass }, panes) => buildTowerGlass(panes),
    },
    // Both layers draw from the finished district massing. Seal the faces
    // before the outlines and keep the shared index in footprint order.
    {
      id: 'buildings', load: loadBlocks,
      bounds: { minX: -660, maxX: 630, minZ: -640, maxZ: 1080, minY: -5, maxY: 100 },
      cullRanges: 'paged',
      rangeSize: meshTriangleRanges(16, 256),
      build: ({ buildBlocks }) => buildBlocks(mass),
    },
    {
      id: 'outlines', load: loadBlocks,
      bounds: { minX: -660, maxX: 600, minZ: -640, maxZ: 960, minY: -2, maxY: 90 },
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: lines => nearbySegmentRanges(lines.geometry.attributes.position.array, 32, 32),
      build: ({ buildOutlines }) => buildOutlines(mass),
    },
    // The frontage batches reach the Main Street garage. Pack visible
    // runs after the street probe has captured the full shop windows.
    {
      id: 'granby-fronts', load: loadGranby,
      bounds: { minX: -460, maxX: 620, minZ: -470, maxZ: 960, minY: -2, maxY: 100 },
      cullRanges: 'compactUnion',
      // Keep a pane per range for reflections. Clip trim and lights
      // within each shop bay, at most one box per range.
      rangeSize: (mesh, shops) => mesh === shops.glass ? 2 : shopRanges(mesh),
      build: (_, fronts) => {
        const shops = fronts.build(STREET);
        packPanels(shops.group);
        return shops;
      },
    },
    {
      id: 'brambleton-fronts', load: loadDowntown,
      bounds: { minX: -400, maxX: 450, minZ: -625, maxZ: 420, minY: -2, maxY: 24 },
      cullRanges: 'compactUnion', rangeSize: 2,
      build: (_, fronts) => ({ group: packPanels(fronts.build(STREET)) }),
    },
    church?.ring.length === 9 && {
      id: 'epworth-stone', load: loadDowntown,
      bounds: { minX: -291, maxX: -254, minZ: 232, maxZ: 264, minY: STREET, maxY: 32 },
      // Split at gaps between the nave, tower and turrets, in a single draw per pass.
      ...venueRanges(() => [[epworthStone(), 4, 96]], ({ buildEpworth }) => buildEpworth(mass, church, shadows)),
    },
    school && {
      id: 'andrews-glazing', load: loadDowntown,
      bounds: { minX: -217, maxX: -176, minZ: 363, maxZ: 394, minY: STREET, maxY: 7 },
      // A view across a corner can miss entire rows between visible panes.
      cameraOnly: true, cullRanges: 'compact', rangeSize: 2,
      build: ({ buildAndrews }, surfaces) => buildAndrews(mass, school, shadows, surfaces),
    },
    {
      id: 'pavilion',
      ...canopyRanges(6, ({ buildPavilion }) => buildPavilion(shadows)),
      bounds: { minX: 15, maxX: 67, minZ: 130, maxZ: 158, minY: -2, maxY: 12 },
      load: loadDowntown,
    },
    hall && {
      id: 'hall',
      // Cut within each colonnade bay so a camera below the gallery
      // can skip the roof beam while the light still sees it.
      ...venueRanges(() => [
        [castStone(), 6, 96], [concrete(), 8, 48], [hallScreenStone(), 8, 96],
        [travertine(), 8, 96], [stairStone(), 44, 120],
        // Keep the hoods and recessed courses in separate depth-sorted draws.
        [granite(), 8, 72],
        // Leave the transparent panes intact and bound their frames,
        // light housings and curtain wall caps separately.
        [galleryMetal(), 8, 128], [aluminium(), 6, 128],
        [satinMetal(), 8, 96], [foyerLight(), 4, 128],
        // Split the wide terrace into shorter strips. Cap denser runs on
        // the upper roofs at the equivalent of two 72-quad terrace rows.
        [roofDeck(), 36, 288],
        // Split the podium and stage house at shorter gaps so the loading
        // dock and gallery soffits can leave the draw independently.
        [concreteDeep(), 10, 96],
        // Separate the roof hatches and vent banks from the ground-level trim.
        [coping(), 20],
      ], ({ buildChryslerHall }) => buildChryslerHall(hall.ring, shadows, benches)),
      bounds: { minX: 47, maxX: 131, minZ: 30, maxZ: 95, minY: -2, maxY: 30 },
      load: loadScope,
    },
    // The paving and railings use the same sites. Install the lamps first
    // to preserve the order of contact shadows and colliders.
    {
      id: 'lamps-downtown',
      bounds: { minX: -175, maxX: -5, minZ: 285, maxZ: 405, minY: -2, maxY: 3 },
      ...streetRows,
      instanceLOD: { ...denseHardware, filter: lampHardware },
      build: ({ buildWatersideLamps }) => {
        const result = buildWatersideLamps(shadows);
        street.colliders.push(...result.colliders);
        return result;
      },
    },
    rails('granby', -175, -161, 286, 403),
    rails('quay', -190, -140, 1011, 1081),
    rails('marine', -135, -25, 1081, 1089),
    rails('landing', -26, 85, 1082, 1098),
    // Confine the merged well and station beds to their own corridor.
    // Split the flowers from the mulch even when both ends are in view.
    {
      id: 'monticello-planters', load: streetRows.load,
      bounds: { minX: -97, maxX: -70, minZ: 7, maxZ: 261, minY: -2, maxY: 1 },
      cullRanges: 'compactUnion', rangeSize: meshTriangleRanges(0.25, 32),
      build: (_, mesh) => ({ group: mesh ? packSurface(mesh) : new Group() }),
    },
    {
      id: 'trees-downtown', bounds: WALK,
      ...unindexedProps, ...streetRows,
      build: (_, trees) => trees,
    },
    // Multi-stem clumps use the closer avenue tiers. The small citywide
    // crowns above keep their wider cuts and independent shadow list.
    {
      id: 'trees-plaza',
      bounds: { minX: 19, maxX: 46, minZ: 40, maxZ: 93, minY: 0, maxY: 9 },
      ...avenueTrees,
      build: (_, group) => ({ group }),
    },
    {
      id: 'trees-brambleton',
      bounds: { minX: -440, maxX: 440, minZ: -280, maxZ: 50, minY: -4, maxY: 16 },
      ...streetRows,
      build: ({ brambletonTrees }, sites) => treeRow('Brambleton trees', sites, brambletonTrees),
    },
    {
      id: 'trees-brambleton-centre',
      bounds: { minX: -300, maxX: 305, minZ: -235, maxZ: -15, minY: -2, maxY: 8 },
      ...streetRows,
      build: ({ brambletonTrees }, sites) => treeRow('Central Brambleton trees', sites, brambletonTrees, true),
    },
    {
      id: 'trees-saint-pauls',
      bounds: { minX: -100, maxX: 440, minZ: -440, maxZ: 440, minY: -4, maxY: 16 },
      ...avenueTrees,
      build: ({ boulevardTrees }, sites) => treeRow('Saint Pauls trees', sites, boulevardTrees),
    },
    // Keep the taller verge trees and court planting together, outside
    // the long paved rows. Only the crowns still need all three tiers.
    {
      id: 'verge-saint-pauls', ...streetRows,
      bounds: { minX: -90, maxX: 360, minZ: -105, maxZ: 375, minY: -2, maxY: 12 },
      instanceLOD: { ...plantingLOD, hysteresis: 8 },
      build: ({ vergeTrees }, sites) => treeRow('Saint Pauls verges', sites, vergeTrees),
    },
    // The low well hardware can leave both passes while the canopy is
    // still visible. Compact the turned rims at 12 m, returning at 4 m.
    {
      id: 'wells-saint-pauls', ...streetRows,
      bounds: { minX: -85, maxX: 420, minZ: -420, maxZ: 420, minY: STREET - 0.1, maxY: STREET + 1.2 },
      instanceLOD: { ...rimLOD, farAt: 16 },
      build: ({ boulevardWells }, sites) => treeRow('Saint Pauls paved wells', sites, boulevardWells),
    },
    // Seal the shared gradients after the last tree row adds its discs.
    // Compact whole patches in paint order, including the parking pads.
    {
      id: 'contact-shade', load: streetRows.load, bounds: roadBounds,
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: () => shadows.rangeSizes,
      build: () => ({ group: shadows.mesh() }),
    },
  ].filter(Boolean), { shareLoads: true });
}
