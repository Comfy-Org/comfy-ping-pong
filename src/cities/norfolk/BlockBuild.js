import { WALK } from './frame.js';
import { Massing } from './geometry.js';
import { Parts } from './landmarks/parts.js';
import { STREET } from './landmarks/PodiumLevels.js';
import { FRONTAGE, TONES as T } from './materials.js';
import * as layout from './plan.js';
import { isTransitCenter } from './TransitLayout.js';

// Collect the shared facade batches in footprint order. Keep their builders
// and material choices behind the street download, with the district layouts.
export async function installBuildings(ground, mass, shadows, parkingBays, districts) {
  const { roads, scope, blocks, fittings, promenade, downtown } = districts;
  const { chunks, colliders } = ground;
  const { plan, SCOPE_ARENA, CHRYSLER_HALL, ANDREWS, EPWORTH, MEWS } = layout;
  const { canopyId, exhibitionCanopy } = scope;
  const {
    cinemaFootprint, greenFront, marketFront, macArthurMemorial, fountainId, fountainPark,
    addCharlotte, academyId, buildAcademy, bankFootprint, bankId, hotelFootprint, residenceInn,
    eastEdge, marinerReturn, marinerFootprint, isKindred, kindred,
  } = roads;
  const { Granby, addAutoRow, addGranbyApproach, addGranbyRow, granbyCorners, granbyStudios, southRow } = promenade;
  const { Brambleton, addEastBrambleton, eastCorner, southEdge, addBoulevard, bendFront, olneyFront } = downtown;
  const { addMonticello, transitCenter } = fittings;
  const {
    addSkyline, westEdge, customHouse, customHouseId,
    addDowntown, broadcastBlock, westOffice, martin, martinsLane, addBoush, addExchangeBlock, northEdge,
    addFrontage, distantFront, facesPlaza, wallTones, bendFootprint, hagueCenter, hagueId, parishFootprint, parishId,
  } = blocks;
  const streetBrick = new Parts(), washedBrick = new Parts(), limestone = new Parts();
  // Collect the running bond with the adjoining blocks in footprint order.
  const granby = new Granby(mass, streetBrick);
  const roofDecks = new Parts(), transitPanels = new Parts();
  const towerPanes = new Massing();
  roads.watersideBuildings(mass, streetBrick, towerPanes, shadows);
  const brambleton = new Brambleton(mass, limestone);
  const eastSurfaces = { glass: towerPanes, formwork: granby.formwork, shingles: brambleton.shingles, decks: roofDecks };
  const pick = (list, id) => list[(Math.imul(id, 2654435761) >>> 0) % list.length];
  let n = 0;
  for (const b of plan.buildings) {
    if (b.id === SCOPE_ARENA || b.id === CHRYSLER_HALL) continue;
    n++;
    if (isTransitCenter(b.id)) {
      // Preserve the order of shared masonry, glazing and collider writes.
      const platform = transitCenter(mass, b, towerPanes, shadows, colliders, transitPanels);
      if (platform) await chunks.preloadId('transit-platform', platform);
      continue;
    }
    if (b.id === customHouseId) {
      ground.customHouse = customHouse(mass, b.ring, limestone, towerPanes);
      continue;
    }
    if (b.id === academyId) {
      ground.academy = buildAcademy(mass, b, granby, towerPanes, shadows, STREET);
      colliders.push(...ground.academy.colliders);
      continue;
    }
    if (b.id === ANDREWS) {
      ground.andrews = await chunks.preloadId('andrews-glazing', { streetBrick, towerPanes, roofDecks });
      continue;
    }
    if (b.id === canopyId) {
      colliders.push(...exhibitionCanopy(mass, b, shadows, granby.glass, STREET, roofDecks));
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
        b.id === bankId ? bankFootprint(b.ring) : street?.shadowWalls ?? bendFootprint(b);
      for (let i = 0; i < walls.length; i++) {
        const [x, z] = walls[i], [u, v] = walls[(i + 1) % walls.length];
        const length = Math.hypot(u - x, v - z);
        if (length > 4) shadows.pad((x + u) / 2, STREET, (z + v) / 2, length, 0.16, Math.atan2(z - v, u - x), 2.5);
      }
    }
    if (b.id === EPWORTH && b.ring.length === 9) {
      await chunks.preloadId('epworth-stone');
      continue;
    }
    if (b.id === 722606829) {
      marketFront(mass, streetBrick, b, roofDecks, towerPanes, shadows);
      continue;
    }
    if (street || brambleton.add(b, granby, streetBrick, towerPanes, roofDecks) || addSkyline(mass, b, towerPanes, streetBrick, shadows, granby.formwork, roofDecks, limestone)) continue;
    if (westEdge(mass, streetBrick, b, towerPanes, roofDecks, colliders)) continue;
    const tones = b.use === 'parking' ? T.parking : ['school', 'university', 'church', 'fire_station'].includes(b.kind) || b.use === 'post_office' ? T.civic : (T[b.kind] ?? T.plain);
    // (A roof with nothing under it, a canopy, is its slab alone.)
    const base = b.kind === 'roof' ? Math.max(b.base, b.top - 0.6) : b.base;
    const nearby = facesPlaza(b);
    const tone = pick(nearby ? wallTones(b, tones) : tones, b.id);
    const distant = !nearby && b.area > 110 && b.top >= 5 && !base && b.kind !== 'roof';
    const roof = nearby || distant ? pick(FRONTAGE.roofs, b.id) : null;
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
  // Finish the shared surfaces in paint order after the last block.
  await chunks.preloadId('transit-canopies', transitPanels);
  await chunks.preloadId('roof-decks', roofDecks);
  await chunks.preloadId('downtown-masonry', streetBrick);
  await chunks.preloadId('monticello-limestone', limestone);
  await chunks.preloadId('warehouse-masonry', washedBrick);
  const towers = await chunks.preloadId('tower-glass', towerPanes);
  ground._towerGlass = towers.glass;
  const shops = await chunks.preloadId('granby-fronts', granby);
  ground._shopGlass = shops.glass;
  await chunks.preloadId('brambleton-fronts', brambleton);
  // Finish the parked bodies in the shared massing before sealing it.
  await chunks.preloadId('parking-wheels', parkingBays);
  await chunks.preloadIds(['buildings', 'outlines']);
  ground.massing = chunks.get('buildings').group;
  return n;
}

// Walk the same footprints only after the landmarks and tree rows have
// supplied their colliders. The camera index is built from this final order.
export function collectWalls(ground, { roads, blocks }) {
  const { chunks, colliders } = ground;
  const { plan, EPWORTH, MEWS, strips } = layout;
  const { bendFootprint, parishFootprint, parishId, watersideDeckId, garageWalls } = blocks;
  const { isKindred, kindredFootprint, academyId, bankFootprint, bankId, hotelFootprint, memorialWalls } = roads;
  const inSquare = (b) => b.maxX > WALK.minX - 2 && b.minX < WALK.maxX + 2 && b.maxZ > WALK.minZ - 2 && b.minZ < WALK.maxZ + 2;
  for (const b of plan.buildings) {
    // Canopies and the academy's open porticoes have their own supports.
    if (b.id === academyId || isTransitCenter(b.id) || b.kind === 'roof' || !inSquare(b.box)) continue;
    if (b.id === 407402840) continue; // Boush has pump islands beneath an open roof.
    if (b.id === EPWORTH && b.ring.length === 9) {
      colliders.push(...chunks.get('epworth-stone').colliders);
      continue;
    }
    if (b.id === 407402659) {
      colliders.push(...memorialWalls(b.ring));
      continue;
    }
    if (isKindred(b.id)) {
      colliders.push(...strips(kindredFootprint(b), { step: 0.75 }));
      continue;
    }
    if (b.id === 407402895) {
      // The oblique press annex comes right up to the Brambleton
      // sidewalk. Subdivide only the rows touching its street face.
      const step = 1.25, seam = Math.floor(b.ring[1][1] / step) * step;
      colliders.push(...strips(b.ring, { step }).filter(box => box.maxZ <= seam),
        ...strips(b.ring, { step: step / 8 }).filter(box => box.minZ >= seam));
      continue;
    }
    const walls = b.id === parishId ? parishFootprint(b.ring) :
      b.id === bankId ? bankFootprint(b.ring) :
      // Only the two columns of the Brambleton pickup roof reach grade.
      b.id === 407403104 ? [...b.ring.slice(0, 3), ...b.ring.slice(5)] :
      b.id === 407402930 ? hotelFootprint(b.ring) : bendFootprint(b);
    for (const box of b.id === watersideDeckId ? garageWalls(walls) : strips(walls)) {
      if (!inSquare(box)) continue;
      if (b.id === MEWS.building && box.maxZ > MEWS.north && box.minZ < MEWS.south) {
        // Clip just the ground-floor opening, including partial strips at both jambs.
        if (box.minZ < MEWS.north) colliders.push({ ...box, maxZ: MEWS.north });
        if (box.maxZ > MEWS.south) colliders.push({ ...box, minZ: MEWS.south });
      } else colliders.push(box);
    }
  }
  colliders.push(...(ground.arena?.colliders ?? []), ...(ground.hall?.colliders ?? []), ...(ground.podium?.colliders ?? []), ...(ground.gardens?.colliders ?? []), ...ground.trees.colliders);
  for (const ring of roads.waterfront.buildings) colliders.push(...strips(ring, { step: 0.75 }));
}
