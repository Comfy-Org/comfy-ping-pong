import { Flat, Massing } from './geometry.js';
import { Parts } from './landmarks/parts.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { assemblyDrive, warehouseDrive } from './MonticelloLayout.js';
import { plan, PLAZA } from './plan.js';
import { junctionPhase, norfolkRoutes } from './Traffic.js';

// Only lane paint clear of both concrete layers can move into the road
// draw. If a future divider crosses either one, keep all white markings
// above it, including stripes extending beyond the concrete's bounds.
export function splitLanePaint(chunks, { yellow, white }) {
  const slabs = ['transit-boarding', 'scope-garage-ramp'];
  const early = { yellow: new Flat(), white: new Flat() };
  const late = { yellow: new Flat(), white: new Flat() };
  chunks.partitionGround(yellow.at, slabs, late.yellow.at, early.yellow.at);
  if (late.yellow.empty) chunks.partitionGround(white.at, slabs, late.white.at, early.white.at);
  else late.white = white;
  return { early, late };
}

// Keep the original order if a lane marking ever reaches the track bed.
// Otherwise move the markings past the brickwork into the rail draw.
export function trackLayers(chunks, ramp, avenues, tracks) {
  const overlap = [];
  for (const layer of [ramp, avenues.yellow, avenues.white]) {
    chunks.partitionGround(layer.at, ['track-paving'], overlap, []);
  }
  const bed = ['track-paving', tracks.bed];
  const empty = new Flat();
  const lines = ['lane-lines', { ramp, avenues, grooves: overlap.length ? empty : tracks.grooves }];
  const rails = ['rail-grooves', overlap.length ? tracks.grooves : empty];
  return overlap.length ? [lines, bed, rails] : [bed, lines, rails];
}

// Assemble the shared road surfaces behind the street download. Districts
// contribute geometry and colliders in survey order before the paint pass.
export async function installRoads(street, mass, shadows, districts) {
  const { roads, downtown } = districts;
  const { chunks, colliders } = street;
  const {
    AvenueSlabs, sidewalkSites, brambletonCrossings, inletSeat, saintPaulsCrossings, boulevardWalk,
    westWalks, northWalks, poseyCourts, granbyWalk,
  } = roads;
  // Load route sampling with the roads, before either walkers or cars start.
  street.trafficRoutes = norfolkRoutes;
  street.junctionPhase = junctionPhase;
  street._makeTraffic = roads.makeStreetTraffic;
  const {
    kindredStreet, poseyLane, southWalks, eastWalks, youngWalks,
    bankGarageDrive, bankStreet, marketDrives, marketApproach, greenPaving, memorialCourt,
    boushStreet, townPointLane, harbourDrive, bankLanes, exchangeLanes, greensLanes, mewsLanes,
    studioApproach, yorkAisle, yorkLoadingLane, boushGardens, charlottePaving, stationPlanting, academyGarden,
    collegeLaneId, eastWilsonId, granbyStreet, granbyDrive, granbyMainId, hotelLaneId, madisonId, wilsonId,
    financialWalk, hotelWalk, libraryRoad, libraryWalk, watersideDrive,
  } = roads;
  // The street approaches share their doorway and curb layouts with
  // the blocks. Read the road IDs before painting any generic asphalt.
  const {
    boulevardIslands, hallApproach, hallDrive, garageDrive, rotundaApproach, myersCourt,
    paveApproach, plazaApproach, plazaFork, garagePlanting,
    arenaGardens, arenaRoad, brambletonGround, brambletonStreet, hotelTerrace, courtDrive, hotelLoop, northCourt, poseyDrive,
    pressAisle, hotelAvenue, scopeAvenue, westboundApproach, scopeDrives, stationDrive,
    hotelVerge, monticelloNorth, olneyFork, starkeRoad, boulevards,
    garageLane, greenCrossing, greenLampSites, greenPaths, greenStreets, greenTerrace, terraceLawns,
  } = downtown;
  const kerbs = new Flat();
  const roadway = new Flat();
  for (const r of plan.roads) {
    // The short City Hall link lies wholly inside the Boush junction.
    // Its round end would extend beyond the new west gutter.
    if (r.id === 690929580) continue;
    // The five pairs of pump approaches share the concrete slab
    // under the Boush canopy. Leave the two through aisles intact.
    if (r.id >= 1348919698 && r.id <= 1348919707) continue;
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
  colliders.push(...crossings.colliders);
  // Lay the courts now. Their frontage batches stay open until the
  // last building has contributed its masonry and roof panels.
  brambletonGround(plan, avenues, shadows);
  const turf = new Flat(), shrubs = new Parts();
  charlottePaving(avenues, plan.roads, kerbs, roadway, mass, shadows, shrubs);
  const tracks = plazaApproach(avenues, kerbs, roadway, mass);
  greenPaving(avenues);
  const court = await chunks.preloadId('market-court', {
    avenues, kerbs, roadway, turf, shrubs, drains: crossings.drains,
  });
  const paths = greenPaths(plan.paths, avenues, shadows);
  for (const [x, z] of greenLampSites()) paths.lampCollar(x, z, shadows);
  const terrace = greenTerrace(avenues, paths, shadows);
  greenStreets(avenues, kerbs, roadway, mass, turf);
  bankStreet(plan, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET });
  terraceLawns(plan.buildings, avenues);
  const transit = await chunks.preloadId('transit-boarding', { avenues, roadway, kerbs, shrubs });
  const seats = await chunks.preloadId('benches-green', { avenues, paving: paths });
  colliders.push(...seats.colliders);
  const platform = await chunks.preloadId('monticello-platform', { avenues, tracks, kerbs, roadway, shrubs });
  await chunks.preloadLayers([
    ['monticello-track', platform.track],
    ['monticello-overhead', platform.overhead],
    ['monticello-windbreaks', platform.windbreaks],
  ]);
  colliders.push(...platform.colliders);
  await chunks.preloadId('lamps-monticello', platform.lamps);
  await chunks.preloadId('benches-monticello', platform.seats);
  monticelloNorth(plan, avenues, kerbs, roadway, mass, shrubs, shadows);
  boulevardIslands(plan.roads, avenues, kerbs, mass, shadows, roadway, turf);
  const ramp = hallApproach(plan.roads, avenues, roadway, kerbs, mass, shadows, turf);
  const cornerPaving = new Massing();
  myersCourt(cornerPaving, plan.buildings);
  rotundaApproach(plan, avenues, roadway, kerbs, mass, turf, { paving: cornerPaving, shadows });
  brambletonStreet(plan.roads, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET, colliders });
  kindredStreet(avenues, kerbs, roadway, mass);
  const west = westWalks(plan, avenues, mass, shrubs, shadows);
  platform.stationAprons(west.tables, mass);
  greenCrossing(avenues, west, mass);
  // Finish the north approaches while the adjoining gutter and landing
  // batches are still open. Their draws stay in the original paint order.
  const edgePlates = northWalks(plan, avenues, mass, west);
  const approachEnd = crossingBed.at.length;
  memorialCourt(plan, avenues, mass, west.clay, shrubs, shadows);
  edgePlates.push(...cornerPlates, ...court.plates, ...transit.plates, ...west.plates);
  edgePlates.push(...southWalks(plan, avenues, mass, shrubs, shadows, west.clay, crossings.drains));
  edgePlates.push(...eastWalks(plan, avenues, mass, shrubs, shadows, crossings.drains, cornerPaving));
  youngWalks(plan, avenues, mass, turf, shrubs, shadows);
  boushStreet(plan.roads, avenues, kerbs, roadway, mass, shadows, turf);
  edgePlates.push(...boushGardens(avenues, mass, turf, shrubs, shadows));
  granbyStreet(plan, avenues, kerbs, roadway, mass, { turf, shrubs, shadows, street: STREET, tables: west.tables });
  const granby = granbyWalk(plan.roads, avenues, shadows);
  colliders.push(...granby.colliders);
  await chunks.preloadId('parking-fittings', { avenues, turf, shrubs, kerbs, roadway });
  hotelVerge(plan, avenues, kerbs, roadway, mass);
  marketApproach(plan.roads, avenues, mass, kerbs, roadway, turf);
  roads.promenade(avenues, { mass, shrubs, shadows, street: STREET });
  hotelWalk(mass, avenues, kerbs, roadway);
  watersideDrive(avenues, mass, kerbs, roadway);
  libraryWalk(plan, avenues, mass, kerbs, roadway);
  financialWalk(plan, avenues, mass, kerbs, roadway);
  await chunks.preloadLayers([
    ['parking-stripes', avenues.stalls],
    ['shop-aprons', avenues.brick],
    ['granby-promenade', avenues.promenade],
    ['walk-verges', avenues.grass],
  ]);
  arenaGardens(turf, shrubs, mass, shadows, STREET);
  const mosaic = hotelTerrace(avenues.walks, terrace, shrubs, shadows, STREET);
  garagePlanting(shrubs);
  academyGarden(shrubs, shadows, STREET);
  stationPlanting(shrubs, shadows);
  poseyCourts(plan, avenues, kerbs, roadway, mass, turf, shrubs, shadows, STREET);
  const { early, late } = splitLanePaint(chunks, avenues);
  await chunks.preloadLayers([
    ['scope-verge', turf],
    ['street-planting', shrubs],
    ['street-asphalt', { kerbs, roadway, ...early }],
  ]);
  // Paint the boarding lanes just above the asphalt, below its markings.
  transit.group.renderOrder = chunks.get('street-asphalt').group.renderOrder + .5;
  // The sloping divider and boarding stripes stay above their slabs.
  await chunks.preloadLayers([
    ['scope-garage-ramp', ramp.slab],
    ...trackLayers(chunks, ramp.paint, late, tracks),
    ['edge-walks', avenues.walks],
    ['historic-walks', west.clay],
    // Finish the lamp and bench collars and both courts before installing the paving.
    ['green-paths', paths],
    ['green-terraces', terrace],
    ['brambleton-mosaic', mosaic],
  ]);
  const { brambleton, saintPauls } = avenues;
  const slabs = new AvenueSlabs([...brambleton.runs, ...brambleton.corners, ...brambleton.aprons,
    ...saintPauls.runs, ...crossings.aprons, ...avenues.downtown], saintPauls.margins, brambleton.plates,
    { corners: brambleton.corners, shadows, boulevard: saintPauls });
  const boulevardSeats = await chunks.preloadId('benches-saint-pauls', slabs);
  colliders.push(...boulevardSeats.colliders);
  for (const border of avenues.borders) slabs.curbBorder(border);
  transit.paveIsland(slabs);
  transit.paveIsland = null; // Release the temporary paving courses after the pour.
  for (const landing of avenues.landings) slabs.landing(landing);
  for (const plate of granby.plates) slabs.threshold(...plate);
  for (const plate of edgePlates) slabs.threshold(...plate);
  brambleton.plates.push(...edgePlates); // share the warning panel instances and contact shade
  await chunks.preloadId('downtown-paving', slabs);
  const boulevard = boulevardWalk(saintPauls, shadows);
  boulevard.drains.push(...west.drains, ...platform.drains);
  for (const drain of boulevard.drains) inletSeat(drain, crossingBed, mass, shadows);
  colliders.push(...boulevard.colliders);
  // The sidewalk build places the pads and colliders in street order.
  // Only the render meshes move to the separate district chunks.
  const sites = sidewalkSites(brambleton, crossings, shadows, boulevard, granby);
  // The western and northern approaches share curb returns and driveway
  // seams with the paving. Preserve their original paint order. For later
  // districts only the actual paving faces need a separate asphalt draw.
  const under = new Flat(), exposed = new Flat();
  chunks.partitionGround(crossingBed.at.slice(0, approachEnd),
    ['freemason-setts', 'brick-crossings', 'freemason-trim'], under.at, exposed.at);
  chunks.partitionGround(crossingBed.at.slice(approachEnd),
    [west.setts.at, west.tables.at, west.trim.at], under.at, exposed.at);
  // Install the prefetched fittings before the crossing stones and
  // signal heads to preserve material and shadow draw order.
  await chunks.preloadLayers([
    ['downtown-sidewalks', sites.downtown],
    ['crossing-flags', cornerPaving],
    // Trim skew sidewalk ends and lane paint back to the lowered sills.
    ['crossing-beds', under],
    // Lay the stone, then the brick tables and their recessed borders.
    ['freemason-setts', west.setts],
    ['brick-crossings', west.tables],
    ['freemason-trim', west.trim],
    ['crossing-bars', { beds: exposed, bars: avenues.bars }],
  ]);
  // Measure the circuits at amber before the first phase moves the discs.
  await chunks.preloadIds(['pedestrian-signals', 'traffic-signals', 'signal-lenses']);
  const signals = chunks.get('traffic-signals');
  street.showSignals = signals.show;
  street.trafficTime = 0;
  street.trafficSignals = junctionPhase(0);
  street.showSignals(street.trafficSignals);
  colliders.push(...signals.colliders);
  // Finish the individual rows after the signal heads, then release
  // the temporary site lists along with the other street inputs.
  await chunks.preloadLayers([
    ['brambleton-fittings', sites.brambleton],
    ['granby-fittings', sites.granby],
    ['saint-pauls-fittings', sites.saintPauls],
  ]);
  return { bays: avenues.bays, trees: avenues.trees };
}
