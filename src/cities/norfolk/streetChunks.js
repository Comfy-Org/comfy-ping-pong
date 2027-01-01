import { BufferAttribute, CircleGeometry, Group, Mesh } from 'three';
import { quality } from '../../render/Quality.js';
import { indexStaticRanges } from '../shared/IndexedRanges.js';
import { indexStaticTriangles } from '../shared/StaticTriangles.js';
import { chunkBounds, StagedCityChunks } from '../shared/CityChunks.js';
import { connectedTriangleRanges, meshTriangleRanges, nearbySegmentRanges, nearbyTriangleRanges } from '../shared/StaticRange.js';
import { WALK } from './frame.js';
import { Flat } from './geometry.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { gate, landing } from './landmarks/TownPointPaving.js';
import {
  aluminium, asphalt, avenuePaving, bayAsphalt, bowlLining, bronze, castStone, concrete, concreteDeep, coping, courtLimestone,
  domeSkin, entranceGlass, entranceInlay, entranceStone, entryTimber, epworthStone, flagCloth, foyerLight, freemasonStone,
  galleryMetal, galleryShrubs, garageConcrete, glazing, granbyPavers, granite, greenAggregate, greenFlags, greenTurf, groundPaint,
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
  instanceLOD: { ...castingLOD, distantAt: 160, distantReturnHysteresis: 24 },
};

// The opal globes already share all reusable corners. Only the brass
// bands gain vertex reuse beyond the iron standards' mid tier.
const lampHardware = mesh => mesh.material === lampIron() ? 'mid' : mesh.material !== lampGlass();
// Sidewalk fittings share the closer casting thresholds. Individual castings
// can stop searching once no further corners can be reused.
export const sidewalkProps = filteredProps(castingRows, mesh => mesh.userData.lodLimit ?? true);

// Turned rails and well rims keep their compact index from 12 m out to 4 m on return.
const rimLOD = { midAt: 8, hysteresis: 4, returnHysteresis: 4, includeHeight: true };
// A single nearby site keeps the whole row at its finest selected tier.
// Share the closer cuts between dense planting and crossing hardware,
// but keep each kind of casting's own filter and hysteresis.
const denseTiers = { midAt: 16, farAt: 32, distantAt: 80 };
const plantingLOD = {
  ...midLOD, ...denseTiers, distantReturnHysteresis: 24,
  // Fully indexed parking hardware, trunks and shoots need no remapping.
  filter: mesh => mesh.userData.lodLimit ?? !mesh.geometry.index,
};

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
const loadDowntown = () => import('./DowntownLandmarks.js');
// Prefetch the rows with the sidewalks. Install them after the podium,
// still culling the shadow list independently of the camera.
const streetRows = { load: loadRoads, cullInstances: 'separate' };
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

function surveySurface(areas) {
  const flat = new Flat();
  for (const { ring, holes } of areas) flat.shape(ring, holes);
  return flat;
}

// Combine solid ground layers in paint order. Add the colors before
// indexing so coincident corners keep their own tint.
function paintedGround(street, name, ...layers) {
  const flat = new Flat();
  flat.at = [].concat(...layers.map(([layer]) => layer.at));
  const group = groundMesh(street, flat, groundPaint(), name);
  if (flat.empty) return { group };
  const colors = new Float32Array(flat.at.length);
  let offset = 0;
  for (const [layer, material] of layers) {
    const end = offset + layer.at.length;
    for (; offset < end; offset += 3) material.color.toArray(colors, offset);
  }
  group.geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return { group: packSurface(group) };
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
function buildingSurface(id, name, material, bounds, radius, load = loadDowntown) {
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
    id: 'plaza-podium', load: loadDowntown,
    bounds: chunkBounds(-91, 127, -128, 101, -3.1, 4),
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
    bounds: chunkBounds(-85, 99, -130, 97, -4, 13),
    // Share the closer crossing tiers across the short seat rows.
    ...denseFittings,
    load: loadDowntown,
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
  const jetRanges = meshTriangleRanges(0.75);
  const fountain = (id, [x, z], builder) => ({
    id, load: loadRoads,
    bounds: chunkBounds(x - 8, x + 8, z - 8, z + 8, STREET - 8, STREET + 9),
    cameraOnly: true,
    // Compact indexed water in source order. The moving spray and
    // expanded jets keep their original contiguous draw windows.
    cullRanges: mesh => mesh.geometry.index ? 'compactUnion' : true,
    // Each jet starts with 34 drops spanning at least half its nominal height.
    // Allow (1.08 - 0.5) × 3.48 m of extra rise on the tallest jet.
    rangePadding: mesh => mesh.isPoints ? 2.1 : 0,
    rangeSize: mesh => mesh.isPoints ? 34 : mesh.geometry instanceof CircleGeometry ? 1 : jetRanges(mesh),
    build: module => {
      const site = parkSite();
      // Without antialiasing, indexing the translucent jets changes
      // pixel values where several streams cross.
      site.indexedJets = quality.profile.antialias;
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
  // Any layer can install first. Build the shared mast layout and record
  // its contact shade and colliders only once.
  let signals;
  const junction = ({ buildSignals }) => signals ??= buildSignals(shadows, STREET);
  const dense = { ...denseFittings, load: loadRoads };
  // Low sidewalk hardware shares the well rim cuts. Hold the last tier
  // down to 24 m on approach, respecting each casting's reuse limit.
  const lowTiers = { ...rimLOD, farAt: 16, distantAt: 32, distantReturnHysteresis: 8 };
  const lowFittings = filteredProps(dense, sidewalkProps.instanceLOD.filter, lowTiers);
  // Mapped outlines can build their own layer at installation. The other
  // layers take the accumulated paint from their street or plaza builder.
  const pavingLayer = (load, y = STREET) => (id, name, material, tile, bounds,
    { radius, cap, rangeLOD, pack, areas, splitDisconnected }) => ({
    id, load, bounds: { minY: y, maxY: y, ...bounds },
    cameraOnly: true, rangeLOD, cullRanges: 'compact',
    rangeSize: cap === 1 ? 1 : meshTriangleRanges(radius, cap, { splitDisconnected }),
    build: (module, flat) => {
      if (areas && !flat) flat = surveySurface(areas(module));
      const group = groundMesh(street, flat, material(), name, tile, y);
      if (pack && group.isMesh) packSurface(group);
      return { group };
    },
  });
  const roadLayer = pavingLayer(loadRoads);
  const shopRanges = meshTriangleRanges(1.5, 12);
  // Split the boarding loop and platform at the same short bends,
  // keeping up to a dozen adjacent faces together for vertex reuse.
  const bayRanges = meshTriangleRanges(2, 12);
  // Each visible run switches out at 40/88 m and back at 20/68 m.
  // Only the index changes on these layers.
  const rangeLOD = { midAt: 32, farAt: 80, includeHeight: true, hysteresis: 8, returnHysteresis: 12 };
  // Clip separate stones within a course. Switch to wider corner reuse
  // at 24/40 m on departure and back at 20/4 m on approach.
  const courseRanges = { radius: 4, cap: 12, rangeLOD: denseHardware, splitDisconnected: true };
  const roadBounds = chunkBounds(-740, 848, -1476, 1070);
  // The rails turn at the plaza and continue past both boarding zones.
  // Split each parallel strip at bends and when it restarts at the far end.
  const trackBounds = chunkBounds(-161, 86, 100, 712);
  const far = 3000;
  const courtLayer = pavingLayer(loadDowntown);
  // A single survey fan can span several streets. Pack its corners once
  // and cull each face independently. The Green has its own turf.
  const faceRanges = { cap: 1, pack: true };
  const mapped = (kind, green) => plan.areas.filter(a => a.kind === kind && a.id !== green);
  const plazaLayer = pavingLayer(loadDowntown, 0);
  // The gardens are built only around the rectangular pool opening.
  const hasGardens = PLAZA?.holes.some(h => h.length === 4);
  const plazaBounds = chunkBounds(-85, 126, -126, 96);
  const arenaBounds = chunkBounds(-85, 55, -107, 33);
  const plazaRanges = { radius: 4, cap: 48, rangeLOD: denseHardware };
  // Adjacent ribbons may have overlapping bounds but separate corners.
  const entranceRanges = { radius: 2, cap: 24, pack: true, splitDisconnected: true };
  return new StagedCityChunks(street.group, [
    // Market adds curb returns and drains before the Green paths are laid.
    // Pack scattered inlays, trenches and beds into one draw per pass.
    // Each run shares exact corners at the dense street hardware distances.
    {
      id: 'market-court',
      bounds: chunkBounds(246, 315, 332, 430, STREET, STREET + 1),
      cullRanges: 'compactUnion', rangeLOD: denseHardware,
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
    // Each boarding bay selects the dense street tiers independently.
    {
      id: 'transit-boarding',
      bounds: chunkBounds(287, 423, 76, 156, STREET, STREET),
      cameraOnly: true, cullRanges: 'compact', rangeLOD: denseHardware,
      rangeSize: bayRanges,
      load: loadRoads,
      build: ({ transitAprons }, { avenues, roadway, kerbs, shrubs }) => {
        const { concrete, plates, paveIsland } = transitAprons(avenues, plan, roadway, kerbs, mass, shrubs, shadows);
        return { group: concrete, plates, paveIsland };
      },
    },
    // Preserve the original island bounds. Three updates the parked buses'
    // LOD only while this parent is visible, even on a turn past the roof.
    {
      id: 'transit-platform', load: loadRoads,
      bounds: chunkBounds(293, 411, 84, 141, -2, 5.1),
      cullRanges: 'compactUnion', rangeSize: bayRanges,
      build: (_, group) => ({ group: packPanels(group) }),
    },
    // Both shelters use the same sheet material and street elevation.
    // Cull individual spans and submit the surviving panels in one draw.
    buildingSurface('transit-canopies', 'Silver canopy panels', transitAluminium,
      chunkBounds(265, 411, 84, 146, -2, 5.1), 2, loadRoads),
    // Install while the paths and slabs are open so the bays join the paving
    // and the colliders enter the street in their original order.
    {
      id: 'benches-green',
      bounds: chunkBounds(-58, -4, 290, 357, STREET - 0.1, STREET + 1),
      ...lowFittings,
      build: ({ buildGreenBenches }, { avenues, paving }) => buildGreenBenches(plan.paths, avenues, shadows, paving),
    },
    {
      id: 'benches-saint-pauls',
      bounds: chunkBounds(109, 132, -121, -60, STREET - 0.1, STREET + 1),
      ...lowFittings,
      build: ({ boulevardBenches }, slabs) => boulevardBenches(plan.paths, slabs, shadows),
    },
    // Both the hall and the plaza contribute sites before installation.
    {
      id: 'benches-chrysler',
      bounds: chunkBounds(21, 53, 38, 86, -0.1, 1),
      ...lowFittings,
      build: ({ buildChryslerBenches }) => ({
        group: benches?.length ? buildChryslerBenches(benches, shadows) : new Group(),
      }),
    },
    // Keep the original long street runs and short paint cuts even
    // though both layers now share one index and one draw.
    {
      id: 'street-asphalt', load: loadRoads, bounds: { ...roadBounds, minY: STREET, maxY: STREET },
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: ({ geometry }, { roadCount }) => {
        if (!geometry.index) return 1;
        const xyz = geometry.attributes.position.array, indices = geometry.index.array;
        const roads = nearbyTriangleRanges(xyz, 6, 24, indices.subarray(0, roadCount));
        const lines = nearbyTriangleRanges(xyz, 2, 6, indices.subarray(roadCount));
        return connectedTriangleRanges(geometry, (roads ?? []).concat(lines ?? []));
      },
      build: (_, { kerbs, roadway, yellow: dividers, white }) => ({
        ...paintedGround(street, 'streets', [kerbs, kerb()], [roadway, asphalt()], [dividers, yellow()], [white, paint()]),
        roadCount: (kerbs.at.length + roadway.at.length) / 3,
      }),
    },
    // The scored slabs have distinct face normals. Reuse exact corners
    // within each visible stretch and release the far tier below 68 m.
    roadLayer('downtown-paving', 'Downtown sidewalk paving', avenuePaving, 1,
      chunkBounds(-598, 593, -618, 1082, STREET - 0.01),
      { radius: 12, cap: 48, rangeLOD }),
    // A rail groove can pass through several junctions. Clip each face
    // independently, including the folded divider and boarding paint.
    {
      id: 'lane-lines', load: loadRoads,
      bounds: chunkBounds(-608, 553, -613, 1060, -3.1, STREET),
      cameraOnly: true, cullRanges: 'compact', rangeSize: 1,
      build: (_, { ramp, avenues, grooves }) => paintedGround(street, 'Lane lines',
        [ramp, yellow()], [avenues.yellow, yellow()], [avenues.white, paint()], [grooves, asphalt()]),
    },
    // Flat walks have uniform normals and world-aligned UVs. Pack
    // across range boundaries once so tight cuts still share corners.
    roadLayer('edge-walks', 'sidewalks', sidewalk, 2.25,
      chunkBounds(-710, 767, -676, 1076), { radius: 9, cap: 36, pack: true, splitDisconnected: true }),
    // Paint exposed beds before the stripes. Both can span a whole
    // view at a skew junction, so clip each triangle independently.
    {
      id: 'crossing-bars', load: loadRoads, bounds: chunkBounds(-613, 574, -608, 1032, STREET, STREET),
      cameraOnly: true, cullRanges: 'compact', rangeSize: 1,
      build: (_, { beds, bars }) => paintedGround(street, 'crossings', [beds, asphalt()], [bars, paint()]),
    },
    // The promenade tiers its brick courses independently of the aprons.
    roadLayer('granby-promenade', 'Waterside walk herringbone', promenadeBrick, PROMENADE_TILE,
      chunkBounds(-249, 136, 111, 985), { radius: 6, cap: 24, rangeLOD: denseHardware }),
    // Pack exact corners across adjoining shop aprons, then clip
    // individual faces just like the medians and crossing beds.
    roadLayer('shop-aprons', 'Brick walks and shop aprons', granbyPavers, 1.92,
      chunkBounds(-583, 576, -619, 965), faceRanges),
    roadLayer('walk-verges', 'Medians and verges', lawn, 1,
      chunkBounds(-570, 594, -612, 980), faceRanges),
    roadLayer('crossing-beds', 'Downtown crossing beds', asphalt, 1,
      chunkBounds(-595, 574, -608, 987), faceRanges),
    // The west walk batches also collect distant crossings and aprons.
    // Tier each visible stretch independently in the same ordered draw.
    roadLayer('historic-walks', 'Historic brick walks', promenadeBrick, PROMENADE_TILE,
      chunkBounds(-597, 377, -606, 653), courseRanges),
    roadLayer('freemason-setts', 'Freemason stone paving', freemasonStone, 3.6,
      chunkBounds(-545, -412, 229, 366), { ...courseRanges, radius: 2, cap: 6 }),
    roadLayer('brick-crossings', 'Brick crossings', promenadeBrick, PROMENADE_TILE,
      chunkBounds(-576, -66, 144, 753), courseRanges),
    roadLayer('freemason-trim', 'Freemason gutters and brick headers', avenuePaving, 1,
      chunkBounds(-593, 256, 89, 600, STREET - 0.01),
      courseRanges),
    // The market apron clears both water surfaces and the Green. Keep
    // it last in the solid draw and clip each face independently.
    {
      id: 'map-ground', load: loadDowntown, bounds: chunkBounds(-far, far, -far, far, STREET, STREET),
      cameraOnly: true, cullRanges: 'compact', rangeSize: 1,
      build: ({ GREEN, waterfront }) => paintedGround(street, 'land',
        [new Flat().shape([[-far, -far], [far, -far], [far, far], [-far, far]]), land()],
        [surveySurface(mapped('grass', GREEN)), lawn()],
        [surveySurface(mapped('park', GREEN)), park()],
        [surveySurface(mapped('parking', GREEN)), lot()],
        [waterfront.stone.reduce((flat, ring) => flat.shape(ring), new Flat()), kerb()]),
    },
    // The river clears the Green. Share the inlet's draw while testing
    // each long shoreline triangle separately against the camera.
    courtLayer('map-water', 'water', water, 1,
      chunkBounds(-2742, 1941, -218, 2924), {
        ...faceRanges,
        areas: ({ GREEN, outline, shore }) => [...mapped('water', GREEN), {
          ring: [...outline([[-2450, -1250], [-1340, -450], [-944, 300]]),
            ...shore, ...outline([[630, 1210], [1210, 2150], [-2450, 2150]])],
        }],
      }),
    // The small lawn can share its exact corners once at every distance.
    courtLayer('green-turf', 'MacArthur Green', plazaTurf, 96,
      chunkBounds(-71, 11, 283, 372),
      { ...faceRanges, areas: ({ GREEN }) => plan.areas.filter(a => a.id === GREEN) }),
    // Keep the indexed terrace borders and diagonal walk in paint order.
    // Split where a new paver starts, including short tapered stones.
    courtLayer('green-paths', 'MacArthur Green paths', greenAggregate, 3,
      chunkBounds(-73, 13, 280, 415, -1.66, -1.61),
      { radius: 1, cap: 10, splitDisconnected: true }),
    // Clip across the broad aprons and the curved mosaic border without
    // drawing the rest of a fan when only its outer edge is visible.
    courtLayer('green-terraces', 'MacArthur Green terraces', greenFlags, 4.8,
      chunkBounds(-68, -8, -235, 371), faceRanges),
    courtLayer('brambleton-mosaic', 'Brambleton court mosaic', poolMosaic, 2.4,
      chunkBounds(-43, -15, -222, -195), faceRanges),
    // Tier the sloped concrete pours independently at the stone cuts.
    courtLayer('scope-garage-ramp', 'Scope garage ramp', garageConcrete, 1,
      chunkBounds(37, 123, 3, 30, -3.1, STREET),
      { ...courseRanges, radius: 5, cap: 20 }),
    // Pack the islands and rail grooves once. Test long diagonals by
    // face and tier the paved strips independently at both bends.
    courtLayer('scope-verge', 'Scope verge', greenTurf, 8,
      chunkBounds(-610, 616, -606, 1073), faceRanges),
    roadLayer('track-paving', 'Tide track paving', granbyPavers, 1.92, trackBounds, courseRanges),
    roadLayer('rail-grooves', 'Tide rail grooves', asphalt, 1, trackBounds, faceRanges),
    // Install the station while the shared paving and rail beds are open.
    // Pack the repeated deck panels and guards before selecting tiers.
    // Only the untinted edge and guard rows still gain from remapping.
    {
      id: 'monticello-platform', load: loadRoads,
      bounds: chunkBounds(-87, -81, 201, 266, -2, 1.3),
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
      id: 'monticello-track', load: loadRoads,
      bounds: chunkBounds(-91, -78, 142, 282, STREET - 0.1, STREET + 0.1),
      cameraOnly: true, cullInstances: true,
      build: (_, group) => {
        for (const mesh of group.children) mesh.geometry = indexStaticTriangles(mesh.geometry, { wide: true });
        return { group };
      },
    },
    // Span wires cast even when the platform and rail beds are out of view.
    {
      id: 'monticello-overhead', load: loadRoads,
      bounds: chunkBounds(-98, -65, 152, 259, 2, 9),
      cullInstances: 'separate', cullRanges: 'compactUnion', rangeSize: 12,
      build: (_, group) => {
        group.traverse(packSurface);
        return { group };
      },
    },
    // Both stations share this transparent draw. Keep the panes in order
    // and test them independently of the central platform and the sun.
    {
      id: 'monticello-windbreaks', load: loadRoads,
      bounds: chunkBounds(-86, 20, 238, 693, STREET, STREET + 3.5),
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
      bounds: chunkBounds(-87, -72, 191, 262, STREET - 0.1, STREET + 5.1),
      ...dense,
      build: ({ buildStationLamps }, sites) => ({ group: buildStationLamps(sites) }),
    },
    // The two etched screens occupy just the central bays of the platform.
    {
      id: 'benches-monticello',
      bounds: chunkBounds(-86, -82, 238, 246, STREET, STREET + 3),
      ...dense,
      build: ({ buildStationSeats }, sites) => ({ group: buildStationSeats(sites) }),
    },
    // Each textured bay reuses both diagonal corners even up close.
    // Pack once and cull whole bays independently of the hardware.
    {
      id: 'parking-fittings', load: loadRoads,
      bounds: chunkBounds(-620, 620, -620, 620, STREET - 0.1, STREET + 7.5),
      cameraOnly: true, cullRanges: 'compact', rangeSize: 2,
      // The planted islands are curb height. Keep their own filter so
      // fully indexed lamps and wheel stops skip all remaps.
      instanceLOD: { ...lowTiers, filter: plantingLOD.filter },
      build: ({ surfaceLots, paintBays }, { avenues, ...surfaces }) => {
        const { paving, fittings } = surfaceLots(plan, avenues, { ...surfaces, mass, shadows, colliders: street.colliders });
        if (!paving.empty) fittings.add(packSurface(groundMesh(street, paving, bayAsphalt(paintBays), 'Parking asphalt')));
        return { group: fittings };
      },
    },
    // Share corners across the stripes before clipping individual
    // triangles, including diagonal markings at the end of each row.
    roadLayer('parking-stripes', 'Parking bays', parkingStripe, 1,
      chunkBounds(-620, 620, -620, 620), faceRanges),
    // Load with the lot fittings, but build after the facades so parked
    // bodies and contact shadows stay in order. The indexed wheel still
    // shares more corners at far. Distant would repeat the same indices.
    {
      id: 'parking-wheels',
      bounds: chunkBounds(-620, 620, -620, 620, STREET - 0.01, STREET + 0.65),
      // Near and mid are identical. Switch once, at the dense far cut.
      instanceLOD: { ...castingLOD, farAt: denseRows.farAt, hysteresis: denseRows.hysteresis },
      cullInstances: 'separate',
      load: loadRoads,
      build: ({ parkInLots }, bays) => ({
        group: bays.length ? parkInLots(mass, bays, shadows, street.colliders) : new Group(),
      }),
    },
    // The pedestrian castings occupy just the four eastern corners.
    // They share all matching corners by the dense hardware's far tier.
    {
      id: 'pedestrian-signals', load: loadRoads,
      bounds: chunkBounds(171, 217, 67, 113, STREET - 0.1, STREET + 3.1),
      cullInstances: 'separate', instanceLOD: denseHardware,
      build: module => ({ group: junction(module).heads }),
    },
    {
      id: 'traffic-signals', load: loadRoads,
      bounds: chunkBounds(-180, 218, -179, 125, STREET - 0.1, STREET + 7.5),
      cullRanges: 'compactUnion',
      rangeSize: (mesh, signals) => signals.rangeSize(mesh),
      build: junction,
    },
    // Only the lit discs at Brambleton move. Each twelve-triangle disc
    // can travel one socket above or below its measured position.
    {
      id: 'signal-lenses', load: loadRoads,
      bounds: chunkBounds(54, 105, -176, -126, STREET + 5.4, STREET + 6.7),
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
      id: 'street-planting', load: loadRoads,
      bounds: chunkBounds(-620, 630, -620, 1060, -3, 4),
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
      id: 'crossing-flags', load: loadDowntown, rangeLOD: courseRanges.rangeLOD,
      bounds: chunkBounds(65, 580, -380, 380, STREET - 0.1, STREET + 0.2),
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: meshTriangleRanges(1, 64, courseRanges),
      build: ({ buildCrossingFlags }, paving) => buildCrossingFlags(paving),
    },
    // Covers, grates and warning plates extend beyond the walkable grid.
    {
      id: 'downtown-sidewalks',
      bounds: chunkBounds(-610, 610, -630, 900, STREET - 0.1, STREET + 0.1),
      // Keep curb-height plates on the grate tiers and skip valve covers.
      ...lowFittings,
      build: ({ downtownFittings }, sites) => downtownFittings(sites),
    },
    // Cull the Brambleton kerbs and tree wells together, independently
    // of the citywide crossing plates and drains.
    {
      id: 'brambleton-fittings',
      bounds: chunkBounds(-435, 435, -270, 42, STREET - 0.1, STREET + 1.2),
      ...lowFittings,
      build: ({ brambletonFittings }, sites) => brambletonFittings(sites),
    },
    // A narrow strip from the first bollards to the last tree grate.
    {
      id: 'granby-fittings',
      bounds: chunkBounds(-185, -155, 68, 695, STREET - 0.1, STREET + 1),
      ...lowFittings,
      build: ({ granbyFittings }, sites) => granbyFittings(sites),
    },
    // From the Brambleton corner to the southernmost refuge island.
    // Build after the street layout, before the first reflection capture.
    {
      id: 'saint-pauls-fittings',
      bounds: chunkBounds(68, 342, -130, 260, STREET - 0.1, STREET + 1.3),
      ...lowFittings,
      build: ({ saintPaulsFittings }, sites) => saintPaulsFittings(sites),
    },
    // Only the textured forecourt, park and brickwork remain here.
    {
      id: 'waterfront-ground', load: loadRoads,
      bounds: chunkBounds(-576, 138, 768, 1095, STREET, STREET),
      cameraOnly: true, cullRanges: 'compact', rangeSize: 1,
      build: (_, layers) => {
        const group = new Group();
        for (const [flat, material, name, tile] of layers) {
          if (!flat.empty) group.add(packSurface(groundMesh(street, flat, material, name, tile)));
        }
        return { group };
      },
    },
    // A single fan can span several landings. Clip the hard surfaces by
    // face and let the scored walks reuse corners at the promenade cuts.
    roadLayer('waterfront-drives', 'Waterfront drives', asphalt, 1,
      chunkBounds(-570, 41, 788, 1047), faceRanges),
    roadLayer('river-walk', 'River walk', granbyPavers, 1.92,
      chunkBounds(-454, 148, 785, 1085), faceRanges),
    roadLayer('garden-walks', 'Town Point garden walks', avenuePaving, 1,
      chunkBounds(-428, -62, 864, 1077, STREET - 0.02),
      { radius: 4, cap: 32, rangeLOD: denseHardware }),
    roadLayer('quay-decks', 'Quays and piers', sidewalk, 3.6,
      chunkBounds(-661, 406, 654, 1146), faceRanges),
    roadLayer('boarding-pier', 'Boarding pier', greenFlags, 3.6,
      chunkBounds(-431, -409, 764, 791), courseRanges),
    // The seating pads join the shared massing before the festival stage.
    {
      id: 'town-point-furniture',
      bounds: chunkBounds(-440, -70, 930, 1080, -2, 4),
      // Only the pendants benefit from remapping. Seats and globes
      // already share all reusable vertices at every distance.
      ...filteredProps(castingRows, mesh => mesh === parkHardware, lowTiers),
      load: loadRoads,
      build: ({ parkFurniture, waterfront }) => {
        const site = parkSite();
        parkHardware = parkFurniture(site, waterfront);
        return { group: site.group };
      },
    },
    {
      id: 'town-point-stage', load: loadRoads,
      bounds: chunkBounds(-259, -236, 1012, 1037, STREET, 12),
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
      { ...faceRanges, areas: () => [PLAZA] }),
    PLAZA && plazaGardens(shadows, benches),
    hasGardens && courtLayer('plaza-lawns', 'Monticello lawns', greenTurf, 8,
      chunkBounds(-80, -61, 75, 96), { ...plazaRanges, radius: 2 }),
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
      bounds: chunkBounds(-84, 55, -107, 32, -2, 36),
      load: loadDowntown,
    },
    // Boush and the terminal join the shared roof and brick draws. Pack
    // the visible bays and shadow casters together in footprint order.
    buildingSurface('roof-decks', 'St Pauls and MacArthur roof decks', roofDeck,
      chunkBounds(-660, 620, -640, 960, -2, 100), 8),
    buildingSurface('downtown-masonry', 'Downtown street masonry', streetBrick,
      chunkBounds(-660, 620, -640, 1080, -2, 100), 8),
    buildingSurface('monticello-limestone', 'Monticello limestone', courtLimestone,
      chunkBounds(-340, 80, -90, 940, -2, 90), 24),
    buildingSurface('warehouse-masonry', 'Monticello warehouse masonry', limewash,
      chunkBounds(-125, -95, 140, 175, -2, 25), 12, loadRoads),
    // Separate neighbouring window bays while keeping a single reflective mesh.
    {
      id: 'tower-glass', load: loadDowntown,
      bounds: chunkBounds(-660, 620, -640, 1080, -2, 100),
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: meshTriangleRanges(4, 12),
      build: ({ buildTowerGlass }, panes) => buildTowerGlass(panes),
    },
    // Both layers draw from the finished district massing. Seal the faces
    // before the outlines and keep the shared index in footprint order.
    {
      id: 'buildings', load: loadDowntown,
      bounds: chunkBounds(-660, 630, -640, 1080, -5, 100),
      cullRanges: 'paged',
      rangeSize: meshTriangleRanges(16, 256),
      build: ({ buildBlocks }) => buildBlocks(mass),
    },
    {
      id: 'outlines', load: loadDowntown,
      bounds: chunkBounds(-660, 600, -640, 960, -2, 90),
      cameraOnly: true, cullRanges: 'compact',
      // Preserve the original roofline cuts, including edge pixels on
      // antialiased lines, while sharing endpoints across adjacent walls.
      rangeSize: ({ geometry: g }) => nearbySegmentRanges(g.attributes.position.array, 32, 32, g.index?.array),
      build: ({ buildOutlines }) => buildOutlines(mass),
    },
    // The frontage batches reach the Main Street garage. Pack visible
    // runs after the street probe has captured the full shop windows.
    {
      id: 'granby-fronts', load: loadRoads,
      bounds: chunkBounds(-460, 620, -470, 960, -2, 100),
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
      bounds: chunkBounds(-400, 450, -625, 420, -2, 24),
      cullRanges: 'compactUnion', rangeSize: 2,
      build: (_, fronts) => ({ group: packPanels(fronts.build(STREET)) }),
    },
    church?.ring.length === 9 && {
      id: 'epworth-stone', load: loadDowntown,
      bounds: chunkBounds(-291, -254, 232, 264, STREET, 32),
      // Split at gaps between the nave, tower and turrets, in a single draw per pass.
      ...venueRanges(() => [[epworthStone(), 4, 96]], ({ buildEpworth }) => buildEpworth(mass, church, shadows)),
    },
    school && {
      id: 'andrews-glazing', load: loadDowntown,
      bounds: chunkBounds(-217, -176, 363, 394, STREET, 7),
      // A view across a corner can miss entire rows between visible panes.
      cameraOnly: true, cullRanges: 'compact', rangeSize: 2,
      build: ({ buildAndrews }, surfaces) => buildAndrews(mass, school, shadows, surfaces),
    },
    {
      id: 'pavilion',
      ...canopyRanges(6, ({ buildPavilion }) => buildPavilion(shadows)),
      bounds: chunkBounds(15, 67, 130, 158, -2, 12),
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
      bounds: chunkBounds(47, 131, 30, 95, -2, 30),
      load: loadDowntown,
    },
    // The paving and railings use the same sites. Install the lamps first
    // to preserve the order of contact shadows and colliders.
    {
      id: 'lamps-downtown',
      bounds: chunkBounds(-175, -5, 285, 405, -2, 3),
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
      id: 'monticello-planters', load: loadRoads,
      bounds: chunkBounds(-97, -70, 7, 261, -2, 1),
      cullRanges: 'compactUnion', rangeSize: meshTriangleRanges(0.25, 32),
      build: (_, mesh) => ({ group: mesh ? packSurface(mesh) : new Group() }),
    },
    {
      id: 'trees-downtown', bounds: WALK,
      ...avenueTrees,
      build: (_, trees) => trees,
    },
    // The grove and scattered crowns use the same lossless tiers but
    // select them independently for their visible camera and sun rows.
    {
      id: 'trees-plaza',
      bounds: chunkBounds(19, 46, 40, 93, 0, 9),
      ...avenueTrees,
      build: (_, group) => ({ group }),
    },
    {
      id: 'trees-brambleton',
      bounds: chunkBounds(-440, 440, -280, 50, -4, 16),
      ...streetRows,
      build: ({ brambletonTrees }, sites) => treeRow('Brambleton trees', sites, brambletonTrees),
    },
    {
      id: 'trees-brambleton-centre',
      bounds: chunkBounds(-300, 305, -235, -15, -2, 8),
      ...streetRows,
      build: ({ brambletonTrees }, sites) => treeRow('Central Brambleton trees', sites, brambletonTrees, true),
    },
    {
      id: 'trees-saint-pauls',
      bounds: chunkBounds(-100, 440, -440, 440, -4, 16),
      ...avenueTrees,
      build: ({ boulevardTrees }, sites) => treeRow('Saint Pauls trees', sites, boulevardTrees),
    },
    // Keep the taller verge trees and court planting together, outside
    // the long paved rows. Only the crowns still need all three tiers.
    {
      id: 'verge-saint-pauls', ...streetRows,
      bounds: chunkBounds(-90, 360, -105, 375, -2, 12),
      instanceLOD: { ...plantingLOD, hysteresis: 8 },
      build: ({ vergeTrees }, sites) => treeRow('Saint Pauls verges', sites, vergeTrees),
    },
    // The low well hardware can leave both passes while the canopy is
    // still visible. Compact the turned rims at 12 m, returning at 4 m.
    {
      id: 'wells-saint-pauls', ...streetRows,
      bounds: chunkBounds(-85, 420, -420, 420, STREET - 0.1, STREET + 1.2),
      instanceLOD: { ...rimLOD, farAt: 16 },
      build: ({ boulevardWells }, sites) => treeRow('Saint Pauls paved wells', sites, boulevardWells),
    },
    // Seal the shared gradients after the last tree row adds its discs.
    // Compact whole patches in paint order, including the parking pads.
    {
      id: 'contact-shade', load: loadRoads, bounds: roadBounds,
      cameraOnly: true, cullRanges: 'compact',
      rangeSize: () => shadows.rangeSizes,
      build: () => ({ group: shadows.mesh() }),
    },
  ].filter(Boolean), { shareLoads: true });
}
