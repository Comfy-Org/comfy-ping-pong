import {warningPanel} from './CurbWarnings.js';
import { rinconPodium } from './RinconPodium.js';
import { buildPierSkyline } from './Pier14Skyline.js';
import { buildSpearSkyline } from './SpearSkyline.js';
import { courtPlazaPalms } from './BoccePlaza.js';
import { ANNEX_ID, buildRinconAnnex } from './RinconAnnex.js';
import {northPointPalms} from './NorthPointMedian.js';
import {alcatrazSlipReflections,buildNorthPointFront,northPointCut} from './PierTwentyNine.js';
import { buildCruisePlaza, cruiseMedianPalms, cruiseTerrainCut } from './CruiseTerminalPlaza.js';
import { buildPier23, cafeGardenPalms, pier23Palms, pier23TerrainCuts } from './PierTwentyThree.js';
import { pier19Reflections, pier23Reflections } from './PierTransitSheds.js';
import { buildPierNineteen, pierNineteenPalms, pier19TerrainCuts } from './PierNineteen.js';
import { pier17TerrainCut } from './PierSeventeen.js';
import { museumPlazaTerrainCut } from './ExploratoriumEntrance.js';
import { lagoonTerrainCut, lagoonReflectors } from './BayObservatory.js';
import { buildPierFifteen, pierFifteenPalms } from './PierFifteen.js';
import { buildPierNine, pierNinePalms } from './PierNine.js';
import { broadwayTerrainCuts, buildBroadwayWaterfront } from './BroadwayWaterfront.js';
import { buildPierSeven, pierSevenReflectors, pierNineReflectors } from './PierSeven.js';
import { buildPierFive, pierFivePalms } from './PierFive.js';
import { buildPierThree, pierThreePalms } from './PierThree.js';
import { createBayWater, bayHorizonColor } from './BayWater.js';
import { buildPierHalf, pierHalfReflectors } from './PierHalf.js';
import { buildPierOne, reflectionBox } from './PierOne.js';
import { addWaterfrontPalms } from './WaterfrontPalms.js';
import { plazaPalms } from './HarryBridgesPlaza.js';
import { buildMarketApproach, allowMarketApproach } from './MarketApproach.js';
import { buildOneMarketPlaza } from './OneMarketPlaza.js';
import { buildAgricultureBuilding } from './AgricultureBuilding.js';
import { buildSouthFerryTerminal, allowFerryWalk } from './SouthFerryTerminal.js';
import { apronEdge, allowPierWalk, buildPier14, waterfrontPavers } from './Pier14.js';
import { buildWaterbar, waterbarPaving } from './Waterbar.js';
import { piazzaPoint } from './RinconPiazza.js';
import { buildFinancialDistrict } from './FinancialDistrict.js';
import { buildAlcatrazIsland } from './AlcatrazIsland.js';
import { buildBayIslands, buildNorthBayTerrain, hasNorthBayTerrain } from './DistantBay.js';
import { buildWestBayBridge } from './WestBayBridge.js';
import { buildEpicSteak, EPIC_ID } from './EpicSteak.js';
import { allowParkWalk, buildRinconPark, PARK_PROMENADE_END } from './RinconPark.js';
import * as THREE from 'three';
import { allowMissionCrossing, buildMissionCrossing, MISSION_PALMS, PROMENADE_START, promenadeZ } from './MissionCrossing.js';
import { buildAudiffred } from './AudiffredBuilding.js';
import { HarborCourt } from './HarborCourt.js';
import { buildEmbarcaderoYMCA } from './EmbarcaderoYMCA.js';
import { buildOneHotel } from './OneHotel.js';
import { buildOneSteuartLane } from './OneSteuartLane.js';
import { buildSteuartSidewalk } from './SteuartSidewalk.js';
import { buildSteuartRow, steuartParcels } from './SteuartRow.js';
import { buildHotelGriffon } from './HotelGriffon.js';

// At Steuart the close-up street meshes meet the mapped waterfront streets.
export const HOWARD_JOIN = -78;
const RINCON_OUTLINE = 32862406;
const TOWERS = [944891683, 944891684];
const RINCON_IDS = [RINCON_OUTLINE, ...TOWERS, 944891685, 944891686, 944891687, 944891688, 1301393950, 1301393951];
const STEUART = 667097308;
const EMBARCADERO_188 = 32862467;
const YMCA = 32862485;
const HARBOR_COURT = 193054138;
const GRIFFON = 193054133;
// The building line and curb both angle gently northward along Steuart.
const STEUART_START_X = -36.4;
const STEUART_END_X = -203.95;
const MISSION_END_Z = -145.05;
const missionWallX = z => STEUART_END_X - (z + 102.8)*.019;
const missionCurbX = z => missionWallX(z) - 4.65;
export const AUDIFFRED = 'The Audiffred Building';
const steuartWallZ = x => -99.35 + (x + 37.4) * .022;
const steuartCurbZ = x => -91.1 + (x + 36.8) * .025;

const PODIUM = 21.6;

function openRing(points) {
  const p = points.filter((v, i) => !i || Math.hypot(v[0] - points[i - 1][0], v[1] - points[i - 1][1]) > 0.04);
  if (p.length > 1 && Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < 0.04) p.pop();
  return p;
}

function solid(color, roughness = 0.82) {
  return new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide });
}

function* stripPolygons(path, width) {
  let previousEnd;
  for (let i = 1; i < path.length; i++) {
    const [x, z] = path[i - 1],
      [u, v] = path[i];
    const len = Math.hypot(u - x, v - z);
    if (len < 0.01) continue;
    const dx = ((v - z) * width) / (2 * len),
      dz = ((x - u) * width) / (2 * len);
    const start = [[x - dx, z - dz], [x + dx, z + dz]];
    const end = [[u - dx, v - dz], [u + dx, v + dz]];
    yield [start[0], start[1], end[1], end[0]];
    // Close the wedges at bends for both the visible pavement and its walking surface.
    if (previousEnd) {
      for (let side = 0; side < 2; side++) {
        const p = previousEnd[side], q = start[side];
        if (Math.abs((p[0] - x) * (q[1] - z) - (p[1] - z) * (q[0] - x)) > 1e-9) yield [[x, z], p, q];
      }
    }
    previousEnd = end;
  }
}

// Bake fixed surfaces by material. A balcony, a window jamb, or a stone joint
// contributes vertices to the building without adding an object to the scene.
class SurfaceBatch {
  constructor() {
    this.parts = new Map();
    this.instanceFixture = instanceFixture;
  }

  triangle(mat, a, b, c) {
    if (!this.parts.has(mat)) this.parts.set(mat, []);
    this.parts.get(mat).push(...a, ...b, ...c);
  }

  quad(mat, a, b, c, d) {
    this.triangle(mat, a, b, c);
    this.triangle(mat, a, c, d);
  }

  floor(mat, ring, h) {
    const pts = openRing(ring);
    const lifted = pts.map(([x, z]) => [x, typeof h === 'function' ? h(x, z) : h, z]);
    for (const tri of THREE.ShapeUtils.triangulateShape(
      pts.map(([x, z]) => new THREE.Vector2(x, z)),
      [],
    )) {
      const [a, b, c] = tri.map(i => lifted[i]);
      this.triangle(mat, c, b, a);
    }
  }

  strip(mat, path, width, h) {
    for (const ring of stripPolygons(path, width)) this.floor(mat, ring, h);
  }

  // Subtract a rectangular interior from an exterior shell. Triangles wholly
  // outside the room retain their vertices; intersecting faces keep their winding.
  cutBox({minX,maxX,minZ,maxZ}, bottom, top) {
    const planes = [[0,minX,1],[0,maxX,-1],[2,minZ,1],[2,maxZ,-1],[1,bottom,1],[1,top,-1]];
    this.cutPlanes(planes.map(([axis,edge,sign])=>p=>sign*(p[axis]-edge)));
  }

  // Each plane returns a positive signed distance on the side to subtract.
  cutPlanes(planes) {
    for (const [material, vertices] of this.parts) {
      const kept = [];
      for (let i=0; i<vertices.length; i+=9) {
        let polygon = [vertices.slice(i,i+3),vertices.slice(i+3,i+6),vertices.slice(i+6,i+9)];
        if (planes.some(distance => polygon.every(p => distance(p)<=0))) {
          kept.push(...polygon[0],...polygon[1],...polygon[2]);
          continue;
        }
        for (const distance of planes) {
          const inside = [], outside = [];
          for (let j=0; j<polygon.length; j++) {
            const a=polygon[j], b=polygon[(j+1)%polygon.length];
            const da=distance(a), db=distance(b);
            (da>=0 ? inside : outside).push(a);
            if ((da>0 && db<0) || (da<0 && db>0)) {
              const t=da/(da-db);
              const cross=a.map((v,k)=>v+(b[k]-v)*t);
              inside.push(cross); outside.push(cross);
            } else if (da===0) outside.push(a);
          }
          for (let j=1;j+1<outside.length;j++) kept.push(...outside[0],...outside[j],...outside[j+1]);
          polygon=inside;
          if (polygon.length<3) break;
        }
      }
      this.parts.set(material, kept);
    }
  }

  finish(parent, name, shadow = true) {
    const group = new THREE.Group();
    group.name = name;
    for (const [mat, positions] of this.parts) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      if (this.surfaceUVs?.has(mat)) {
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.surfaceUVs.get(mat), 2));
      } else if (mat.map && (mat.userData.groundTiling || mat.userData.wallTiling)) {
        const uv = [];
        const [uX, uZ] = mat.userData.wallBasis ?? [.811, 1.159];
        for (let i = 0; i < positions.length; i += 3) {
          const x=positions[i], y=positions[i+1], z=positions[i+2];
          if(mat.userData.wallTiling)uv.push(uX*x+uZ*z,y);
          else uv.push(x,-z);
        }
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      }
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = shadow;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      group.add(mesh);
    }
    parent.add(group);
  }
}

// Rendering and foot placement share the same outlines, including the angled carriageways.
class WaterfrontGround {
  constructor(batch) {
    this.batch = batch;
    this.surfaces = [];
  }

  floor(mat, ring, height) {
    this.batch.floor(mat, ring, height);
    this.register(ring, height);
  }

  // The footprint and colliders still control access. Only the top supports feet.
  slab(wall, mat, a, b, lo, hi, back, front) {
    wall.box(mat, a, b, lo, hi, back, front);
    const ring = [[a, front], [b, front], [b, back], [a, back]].map(([u, d]) => {
      const [x, , z] = wall.point(u, hi, d);
      return [x, z];
    });
    this.register(ring, hi);
  }

  // Ramped ends and bevels can twist. Use SurfaceBatch.quad's exact diagonal.
  quad(mat, a, b, c, d) {
    this.batch.quad(mat, a, b, c, d);
    const plan = ([x, , z]) => [x, z];
    if (a[1] === b[1] && b[1] === c[1] && c[1] === d[1]) {
      this.register([a, b, c, d].map(plan), a[1]);
      return;
    }
    for (const tri of [[a, b, c], [a, c, d]]) {
      const [p, q, r] = tri.map(v => new THREE.Vector3(...v));
      const { x: nx, y: ny, z: nz } = new THREE.Plane().setFromCoplanarPoints(p, q, r).normal;
      if (Math.abs(ny) < 1e-8) continue;
      this.register(tri.map(plan), (x, z) => p.y - (nx * (x - p.x) + nz * (z - p.z)) / ny);
    }
  }

  register(ring, height) {
    const xs = ring.map(p => p[0]), zs = ring.map(p => p[1]);
    this.surfaces.push({ ring, height, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
  }

  strip(mat, path, width, height) {
    for (const ring of stripPolygons(path, width)) this.floor(mat, ring, height);
  }

  heightAt(x, z) {
    let height = -0.17;
    for (const s of this.surfaces) {
      if (x < s.x0 || x > s.x1 || z < s.z0 || z > s.z1) continue;
      const elevation = typeof s.height === 'function' ? s.height(x, z) : s.height;
      if (elevation <= height) continue;
      let inside = false;
      for (let i = 0, j = s.ring.length - 1; i < s.ring.length; j = i++) {
        const [ax, az] = s.ring[j], [bx, bz] = s.ring[i];
        if ((az > z) !== (bz > z) && x < ax + (bx - ax) * (z - az) / (bz - az)) inside = !inside;
      }
      if (inside) height = elevation;
    }
    return height;
  }
}

// u runs along a footprint edge, d out toward the street, and y is elevation.
class Wall {
  constructor(batch, left, right) {
    this.batch = batch;
    this.origin = left;
    this.length = Math.hypot(right[0] - left[0], right[1] - left[1]);
    this.tx = (right[0] - left[0]) / this.length;
    this.tz = (right[1] - left[1]) / this.length;
  }
  point(u, y, d) {
    return [this.origin[0] + this.tx * u - this.tz * d, y, this.origin[1] + this.tz * u + this.tx * d];
  }
  panel(mat, a, b, lo, hi, d = 0) {
    this.batch.quad(mat, this.point(a, lo, d), this.point(b, lo, d), this.point(b, hi, d), this.point(a, hi, d));
  }
  box(mat, a, b, lo, hi, back, front) {
    const p = (u, y, d) => this.point(u, y, d),
      q = (...v) => this.batch.quad(mat, ...v);
    this.panel(mat, a, b, lo, hi, front);
    q(p(b, lo, back), p(a, lo, back), p(a, hi, back), p(b, hi, back));
    q(p(a, hi, front), p(b, hi, front), p(b, hi, back), p(a, hi, back));
    q(p(a, lo, back), p(b, lo, back), p(b, lo, front), p(a, lo, front));
    q(p(a, lo, back), p(a, lo, front), p(a, hi, front), p(a, hi, back));
    q(p(b, lo, front), p(b, lo, back), p(b, hi, back), p(b, hi, front));
  }
}

// Batch the faces of a fixture once, then share them across all placements.
function instanceFixture(parent, name, placements, build) {
  const batch = new SurfaceBatch(), template = new THREE.Group();
  build(batch, new Wall(batch, [0,0], [1,0]));
  batch.finish(template, name, false);
  for (const part of template.children[0].children) {
    const mesh = new THREE.InstancedMesh(part.geometry, part.material, placements.length);
    mesh.name = name;
    placements.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.computeBoundingSphere();
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
}

function walls(batch, ring) {
  const p = openRing(ring);
  // In game x/z, clockwise runs left-to-right as seen from outdoors.
  if (THREE.ShapeUtils.area(p.map(([x, z]) => new THREE.Vector2(x, z))) > 0) p.reverse();
  return p.map((a, i) => new Wall(batch, a, p[(i + 1) % p.length]));
}

function inset(ring, scale) {
  const x = ring.reduce((sum, p) => sum + p[0], 0) / ring.length;
  const z = ring.reduce((sum, p) => sum + p[1], 0) / ring.length;
  return ring.map(([u, v]) => [x + (u - x) * scale, z + (v - z) * scale]);
}

export class HowardFrontage {
  static rinconIds = RINCON_IDS;
  static buildPierSkyline(parent, street, bay, project) {
    const batch = new SurfaceBatch();
    const replaced = buildPierSkyline(batch, street, bay, project, solid);
    batch.finish(parent, 'Pier 14 skyline', false);
    return replaced;
  }

  static buildSpearSkyline(parent, list, brickMap) {
    const batch = new SurfaceBatch();
    const modeled = buildSpearSkyline(parent, list, batch, ring => walls(batch, ring), solid, brickMap);
    if (modeled.size) batch.finish(parent, 'Spear Street skyline');
    return modeled;
  }

  static buildOneMarket(parent, buildings, project, reflections, brickMap) {
    const batch = new SurfaceBatch();
    const glass = reflections.glass('oneMarket', { color: '#1c374e', specular: '#1b3042', reflectivity: .105, side: THREE.DoubleSide });
    const modeled = buildOneMarketPlaza(parent, buildings, b => openRing(b.p.map(project)), batch,
      ring => walls(batch, ring), solid, glass, brickMap);
    if (modeled.size) batch.finish(parent, 'One Market Plaza');
    return modeled;
  }

  static buildWaterfrontHotel(parent, buildings, project, reflections, brickMap) {
    const batch = new SurfaceBatch();
    const glass = reflections.glass('steuart', { color: '#415768', reflectivity: .24, side: THREE.DoubleSide });
    const modeled = buildOneHotel(buildings, project, batch, ring => walls(batch, ring),
      (a,b) => new Wall(batch,a,b), solid, glass, brickMap);
    if (modeled.size) batch.finish(parent, '1 Hotel San Francisco');
    return modeled;
  }

  static models(id) {
    return steuartParcels.has(id) || id === ANNEX_ID || id === EPIC_ID || RINCON_IDS.includes(id) || id === STEUART || id === EMBARCADERO_188 || id === YMCA || id === GRIFFON || id === HARBOR_COURT;
  }

  constructor(parent, reflections, paving, asphalt) {
    this.baysideGlass = reflections.glass('ferryEast', { color: '#415968', reflectivity: .39, side: THREE.DoubleSide });
    this.paving = paving;
    this.asphalt = asphalt;
    this.parent = parent;
    this.stone = solid('#ccc7b9');
    this.trim = solid('#dad6ca');
    this.joint = solid('#827f76');
    this.dark = solid('#414747');
    this.frame = solid('#7f898b', 0.56);
    this.rail = solid('#586162', 0.55);
    this.travertineShade = solid('#bcb8ab');
    this.glass = reflections.glass('rincon', { color: '#263239', reflectivity: 0.18, side: THREE.DoubleSide });
    this.storefrontGlass = reflections.clearGlass('steuart', { color: '#66716d', opacity: .19, reflectivity: .30 });
    this.blueGlass = reflections.glass('rincon', { color: '#3f5567', reflectivity: 0.44, side: THREE.DoubleSide });
    this.clearGlass = reflections.glass('steuart', { color: '#53605d', reflectivity: 0.6, side: THREE.DoubleSide });
  }

  build(street, bay, project) {
    const byId = new Map((street?.buildings ?? []).map((b) => [b.id, b]));
    const footprint = (b) => openRing(b.p.map(project));
    const podium = byId.get(RINCON_OUTLINE);
    if (podium) {
      const batch = new SurfaceBatch();
      rinconPodium(batch, footprint(podium), walls, solid, this, PODIUM, wall => this.podiumFace(wall));
      batch.finish(this.parent, 'Rincon street frontage');
    }
    for (const id of TOWERS) {
      const b = byId.get(id);
      if (b) this.tower(footprint(b), b.h);
    }
    const annex=byId.get(ANNEX_ID);
    if(annex){
      const batch=new SurfaceBatch();
      buildRinconAnnex(this.parent,batch,(a,b)=>new Wall(batch,a,b),footprint(annex),solid,this.clearGlass);
    }
    const steuart = byId.get(STEUART);
    if (steuart) {
      const batch = new SurfaceBatch();
      const neighbors = [RINCON_OUTLINE, ...TOWERS, EMBARCADERO_188].filter(id => byId.has(id)).map(id => {
        const b = byId.get(id);
        return reflectionBox(footprint(b), id === RINCON_OUTLINE ? PODIUM : b.h);
      });
      buildOneSteuartLane(this.parent, batch, walls, solid, footprint(steuart), steuart.h, neighbors);
      batch.finish(this.parent, 'One Steuart Lane');
    }
    const offices = byId.get(EMBARCADERO_188);
    if (offices) this.embarcaderoOffices(footprint(offices), offices.h);
    const batchRow = new SurfaceBatch();
    buildSteuartRow(batchRow, this.parent, byId, footprint, walls,
      (a,b)=>new Wall(batchRow,a,b), solid, this);
    const griffon = byId.get(GRIFFON);
    if (griffon) {
      const ring = footprint(griffon), batch = new SurfaceBatch();
      this.griffonFront = buildHotelGriffon(this.parent, batch, walls(batch, ring), ring, griffon.h, this);
    }
    const harbor = byId.get(HARBOR_COURT);
    if (harbor) {
      const ring = footprint(harbor), batch = new SurfaceBatch(), sides = walls(batch, ring);
      const front = sides.reduce((best, wall) => wall.length > best.length ? wall : best);
      this.harborCourt = new HarborCourt(front, this);
      this.harborCourt.build(this.parent, sides, ring, harbor.h);
    }
    const ymca = byId.get(YMCA);
    if (ymca) this.ymca(footprint(ymca), ymca.h);
    const landmark = bay?.buildings?.find(b => b.n === AUDIFFRED);
    if (landmark) {
      const batch = new SurfaceBatch();
      buildAudiffred(this.parent, batch, walls(batch, footprint(landmark)), this, landmark.h);
    }
    buildEpicSteak(this.parent, this, solid);
    buildWaterbar(this.parent, this, solid);
    this.waterfront(street, bay, project);
  }

  podiumFace(w) {
    const L = w.length;
    // Ground-floor curtain wall and the deep arcade underneath the offices.
    w.panel(this.glass, 0, L, 0, 7.35, -1.15);
    w.box(this.stone, 0, L, 7.35, 8.12, -1.25, 0.18);
    const bays = Math.max(1, Math.round(L / 5.3));
    for (let i = 0; i < bays; i++) {
      const a = (i * L) / bays,
        b = ((i + 1) * L) / bays,
        pier = Math.min(0.83, (b - a) * 0.22);
      w.box(this.stone, a, a + pier, 0, 7.36, -1.17, 0.05);
      w.panel(this.joint, a, a + pier, 1.16, 1.23, 0.055);
      w.panel(this.dark, a + pier, b, 3.6, 3.74, -1.12);
      w.panel(this.frame, (a + b) / 2, (a + b) / 2 + 0.065, 0, 7.35, -1.11);
    }
    // The three occupied floors above the arcade have inset ribbon windows,
    // paired horizontal joints and occasional solid end panels.
    for (let i = 0; i < 3; i++) {
      const y = 8.12 + i * 4.32,
        recess = i === 2 ? -0.48 : -0.06;
      w.box(this.stone, 0, L, y, y + 1.68, -1.3, recess);
      w.panel(this.joint, 0, L, y + 0.68, y + 0.72, recess + 0.008);
      w.panel(this.joint, 0, L, y + 1.28, y + 1.32, recess + 0.008);
      w.panel(this.glass, 0, L, y + 1.68, y + 4.32, recess - 0.22);
      const panes = Math.max(1, Math.round(L / 1.55));
      for (let n = 0; n < panes; n++) {
        const u = (n * L) / panes;
        w.panel(this.frame, u, u + Math.min(0.065, L / panes), y + 1.68, y + 4.32, recess - 0.2);
      }
      if (L > 6) w.box(this.stone, 0, Math.min(1.1, L * 0.1), y + 1.68, y + 4.32, recess - 0.25, recess);
    }
    w.box(this.trim, 0, L, 21.08, PODIUM, -1.22, 0.15);
  }

  tower(ring, h) {
    const batch = new SurfaceBatch();
    const cap = h - 6.1,
      floors = 17,
      step = (cap - PODIUM) / floors;
    for (const w of walls(batch, ring)) {
      const L = w.length,
        curved = Math.abs(w.tx) > 0.3 && Math.abs(w.tz) > 0.3;
      w.panel(this.blueGlass, 0, L, PODIUM, cap, -0.18);
      const panes = Math.max(1, Math.round(L / 1.44));
      for (let n = 0; n < panes; n++) {
        const u = (n * L) / panes;
        w.panel(this.frame, u, u + Math.min(0.074, L / panes), PODIUM, cap, -0.15);
      }
      for (let f = 0; f < floors; f++) {
        const y = PODIUM + f * step;
        w.box(curved ? this.frame : this.stone, 0, L, y, y + (curved ? 0.3 : 0.83), -0.2, 0.03);
        if (curved) {
          w.panel(this.frame, 0, L, y + step * 0.67, y + step * 0.67 + 0.045, -0.14);
        } else if (L > 7) {
          // Stacked projecting balconies bookend the rounded, faceted window bays.
          const width = Math.min(4.65, L * 0.43),
            a = L * 0.13,
            b = a + width;
          w.box(this.trim, a, b, y + 0.1, y + 0.36, -0.2, 1.23);
          w.box(this.stone, a, b, y + 0.36, y + 1.12, 1.06, 1.23);
          w.box(this.stone, a, a + 0.14, y + 0.36, y + 1.12, 0, 1.2);
          w.box(this.stone, b - 0.14, b, y + 0.36, y + 1.12, 0, 1.2);
          w.box(this.rail, a, b, y + 1.19, y + 1.24, 1.09, 1.16);
        }
      }
    }
    batch.floor(this.trim, ring, cap);
    for (const [scale, low, high] of [
      [0.88, cap, h - 2.65],
      [0.65, h - 2.65, h],
    ]) {
      const crown = inset(ring, scale);
      for (const w of walls(batch, crown)) {
        w.panel(this.blueGlass, 0, w.length, low, high);
        w.box(this.trim, 0, w.length, high - 0.32, high, -0.15, 0.1);
        for (let u = 0; u < w.length - 0.1; u += 1.35) w.panel(this.frame, u, u + 0.09, low, high, 0.02);
      }
      batch.floor(this.trim, crown, high);
    }
    batch.finish(this.parent, 'Rincon residential tower');
  }

  embarcaderoOffices(ring, height) {
    const batch = new SurfaceBatch();
    // Bayside Plaza: deep storefront piers, punched mezzanine windows and a
    // band of stone roundels below the stepped ribbons of the upper floors.
    const stone = solid('#cbb5a7'), edge = solid('#e0cfc0'), relief = solid('#ac9589');
    const roundel = (wall, u, y, radius) => {
      for (let k = 0; k < 12; k++) {
        const angle = k * Math.PI / 6, next = angle + Math.PI / 6;
        const rim = (a, r, d) => wall.point(u + r * Math.cos(a), y + r * Math.sin(a), d);
        batch.quad(k < 6 ? edge : relief, rim(angle, radius, 0.17), rim(next, radius, 0.17),
          rim(next, radius * 0.72, 0.25), rim(angle, radius * 0.72, 0.25));
        batch.triangle(stone, rim(angle, radius * 0.72, 0.25), rim(next, radius * 0.72, 0.25), wall.point(u, y, 0.29));
      }
    };
    const base = height * 0.28;
    for (const w of walls(batch, ring)) {
      const bays = Math.max(1, Math.round(w.length / 4.4)), span = w.length / bays;
      w.panel(this.blueGlass, 0, w.length, 0, base, -0.46);
      w.box(stone, 0, w.length, base * 0.57, base * 0.74, -0.50, 0.16);
      w.box(stone, 0, w.length, base * 0.94, base, -0.50, 0.16);
      for (let i = 0; i < bays; i++) {
        const u = i * span, mid = u + span / 2, pier = Math.min(span * 0.22, 0.84);
        w.box(stone, u, u + pier, 0, base, -0.52, 0.15);
        w.panel(this.frame, mid, mid + 0.06, 0.1, base * 0.57, -0.43);
        w.panel(this.frame, u + pier, u + span, 2.36, 2.43, -0.43);
        if (span > 1.2) roundel(w, mid, base * 0.655, Math.min(0.32, span * 0.2));
      }
    }
    for (let level = 0; level < 5; level++) {
      const outline = inset(ring, 1 - level * 0.044);
      const pitch = (height - base) / 5, y = base + level * pitch, top = y + pitch;
      for (const w of walls(batch, outline)) {
        const L = w.length, bays = Math.max(1, Math.round(L / 1.6));
        w.panel(this.blueGlass, 0, L, y, top, -0.09);
        w.box(stone, 0, L, top - pitch * 0.48, top, -0.14, 0.16);
        w.panel(relief, 0, L, top - 0.22, top - 0.18, 0.17);
        for (let i = 0; i < bays; i++) {
          const u = i * L / bays;
          w.panel(this.frame, u, u + Math.min(0.05, L / bays), y, top - pitch * 0.48, -0.07);
          if (level === 4 && i % 2 === 0 && L / bays > 0.8)
            roundel(w, u + L / bays / 2, top - pitch * 0.24, 0.30);
        }
      }
      batch.floor(stone, outline, top);
    }
    batch.finish(this.parent, '188 The Embarcadero');
  }

  ymca(ring, height) {
    const batch = new SurfaceBatch();
    buildEmbarcaderoYMCA(batch, walls(batch, ring), ring, height, solid, this.glass);
    this.harborCourt?.robata.cutPartyWalls(batch);
    batch.finish(this.parent, 'Embarcadero YMCA');
  }

  addWalkingArea(rects, cameras, colliders, start) {
    const extend = (minX, maxX, minZ, maxZ) => {
      rects.push({ minX, maxX, minZ, maxZ });
      cameras.push({ minX: minX - 0.32, maxX: maxX + 0.32, minZ: minZ - 0.6, maxZ: maxZ + 0.6, top: 40 });
    };
    for (const r of this.ground.raisedWalk?.rects ?? []) {
      cameras.push({minX:r.minX-.32,maxX:r.maxX+.32,minZ:r.minZ-.6,maxZ:r.maxZ+.6,top:40});
    }
    extend(-36.9, -14.0, HOWARD_JOIN - 1, start + 1);
    extend(-36.7, -13.5, Math.max(this.shore(-36.7), this.shore(-13.5)) + 4, HOWARD_JOIN + 1);
    // Follow the surveyed slope of the seawall with overlapping strips of walkable pavement.
    for (let x = PROMENADE_START; x < PARK_PROMENADE_END; x += 4) {
      const a = this.shore(x), b = this.shore(x + 4);
      const inland = x < -26 ? Math.max(Math.min(a,b)+6.9, Math.min(promenadeZ(x),promenadeZ(x+4))+1.82) : Math.min(a,b)+6.9;
      extend(x, x + 4, Math.max(a, b) + 0.86, inland);
    }
    // Small overlapping rectangles follow the slant of the hotel block without
    // admitting the player behind the building line.
    for (let x = STEUART_END_X; x < STEUART_START_X; x += 3) {
      const end = Math.min(x + 3, STEUART_START_X);
      extend(x, end, steuartWallZ(end) + .29, steuartCurbZ(x) - .12);
    }
    // A turning area meets the two pavements inside the rounded curb.
    extend(missionCurbX(-101)+.4, STEUART_END_X+.45, -102.9, -99.1);
    for (let z = MISSION_END_Z; z < -102.5; z += 3) {
      const end = Math.min(z+3,-102.5);
      extend(missionCurbX(z)+.24, missionWallX(end)-.35, z, end);
    }
    allowMissionCrossing(extend);
    allowPierWalk(extend,colliders);
    allowFerryWalk(extend,colliders);
    allowMarketApproach(extend,colliders);
    allowParkWalk(extend);
    this.harborCourt?.addWalkingArea(rects, cameras, colliders);
    colliders.push(...this.streetFurniture, ...this.ground.shadowHouse.colliders);
  }

  // Complete the missing corner between the straight Howard curb and the
  // mapped Steuart Lane roadbed. The return radius and ramp run are estimates.
  howardLanding(batch, roads, paving, curb) {
    const west = -17.1, east = -13.4, lane = -82;
    const lip = -80.5, radius = 1.5;
    const slope = (x,z) => -.075 * (HOWARD_JOIN - z) / (HOWARD_JOIN - lip);
    // Continue the granite nose from Howard around the ramp and along
    // the mapped bend in Steuart Lane. Inset the paving to meet the inner
    // arris. Dimensions of the curb and drainage pan are estimates.
    const width = .17, blend = HOWARD_JOIN - 1.25;
    const patch = (x0,x1,z0,z1) => [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
    const toe = (x,z) => -.075 + (z - lip) * .025 / radius;
    const arc = [], sweep = [];
    let previous;
    const pan = solid('#908e88');
    const station = (x,z,nx,nz,grade,road,reach) => {
      const at = (d,h) => [x+d*nx,h,z+d*nz];
      const inner = [x+width*nx,z+width*nz], outer = [x,z];
      const height = grade(x,z);
      const bevel = Math.min(.024,Math.max(0,height-road));
      const face = at(-bevel,height-bevel);
      const foot = at(-bevel,road);
      const gutter = at(-reach,road+.006);
      if (previous) {
        // Register the curb top for feet as well as the inset sidewalk.
        this.ground.floor(curb,[previous.inner,previous.outer,outer,inner],grade);
        if (bevel || previous.bevel) batch.quad(curb,previous.top,previous.face,face,at(0,height));
        batch.quad(curb,previous.face,previous.bottom,at(-bevel,-.17),face);
        batch.quad(pan,previous.foot,previous.gutter,gutter,foot);
      }
      previous = {inner,outer,top:at(0,height),bevel,face,bottom:at(-bevel,-.17),foot,gutter};
      return inner;
    };
    this.ground.floor(paving,patch(west+width,east,HOWARD_JOIN,lip),slope);
    station(west,HOWARD_JOIN,1,0,slope,-.15,.44);
    station(west,blend,1,0,slope,-.075,.36);
    for (let i = 0; i <= 12; i++) {
      const angle = Math.PI * i / 24;
      const nx = Math.cos(angle), nz = Math.sin(angle);
      const x = west+radius*(1-nx), z = lip-radius*nz;
      arc.push(station(x,z,nx,nz,toe,toe(x,z),.36-.14*nz));
      sweep.push([x,z]);
    }
    this.ground.floor(paving,[...arc,[east,lane+width],[east,lip]],toe);
    station(east,lane,0,1,toe,-.10,.22);
    // Asphalt under the sweep also closes the height discontinuity at the
    // tapered edge of Howard. Keep markings on the asphalt side of the lip.
    const start = west-.36, turn = west+.37;
    this.ground.floor(roads,[[start,lip],[turn,lane],...sweep.reverse()],toe);
    // Ease back up to Howard on the street side of the curved drain.
    this.ground.floor(roads,[[start,lip],[start,lane],[turn,lane]],
      x => -.075-.025*(x-start)/(turn-start));
    this.ground.floor(roads,patch(start,east+1.35,lane,lane-.35),-.103);
    warningPanel(batch,patch(-16.21,-13.67,-81.15,-81.65),toe);
    warningPanel(batch,[[-16.91,-79.23],[-16.91,lip],[-16.33,lip],[-16.33,-79.23]],slope);

    // Flare back to the level pavement along the residential frontage.
    const flat = east + 1.35;
    const corner = [east,HOWARD_JOIN], heel = [east,lip], foot = [east,lane+width];
    const high = [flat,HOWARD_JOIN], low = [flat,lane+width];
    const side = x => -.1 * (flat-x)/(flat-east);
    this.ground.floor(paving,[corner,heel,high],slope);
    const flare = (x,z) => toe(x,z)-toe(...foot)*(x-east)/(flat-east);
    this.ground.floor(paving,[heel,foot,low],flare);
    this.ground.floor(paving,[high,heel,low],x => .75*side(x));
    const line = [station(flat,lane,0,1,(x,z) => toe(x,z)*(flat-x)/(flat-east),-.1,.41)];
    for (const [x,z] of [[13,-81.4],[20.9,-81.9],[27.3,-83.1]]) {
      line.push(station(x,z,0,1,()=>0,-.1,.41));
    }
    this.ground.floor(paving,[[flat,HOWARD_JOIN],...line,[27.3,HOWARD_JOIN]],0);
    return [[west,lip],[start,lip],[start,lane],[west,-83.1]];
  }

  // The piece of sidewalk beside the bayward crosswalk is bounded by Steuart
  // Lane on one end and the diagonal Embarcadero on the other.
  steuartSidewalk(batch, paving) {
    const west = -16.55, east = 25.0, rampEnd = west + 3.0;
    const steuart = x => -91.25 + (x - west) * 0.012;
    const embarcadero = x => -130.7 + (x - west) * 0.55;
    const patch = (x0, x1, near, far) =>
      [[x0, near(x0)], [x1, near(x1)], [x1, far(x1)], [x0, far(x0)]];
    const curb = solid('#afa99e'), scoring = solid('#928e83');
    const edge = (a, b, height) => batch.quad(curb, [a[0], -0.17, a[1]], [b[0], -0.17, b[1]],
      [b[0], height(...b), b[1]], [a[0], height(...a), a[1]]);
    const flat = () => 0;
    this.ground.floor(paving, patch(rampEnd, east, steuart, embarcadero), 0);
    this.ground.floor(paving, patch(west, rampEnd, x => steuart(x) - 1.5, x => embarcadero(x) + 1.5), 0);
    for (const [boundary, dir, roadY] of [[steuart, -1, -0.10], [embarcadero, 1, -0.085]]) {
      const lip = x => boundary(x);
      const top = x => boundary(x) + dir * 1.5;
      const height = (x, z) => roadY * (1 - dir * (z - lip(x)) / 1.5);
      this.ground.floor(paving, patch(west, rampEnd, lip, top), height);
      edge([west, lip(west)], [west, top(west)], height);
      edge([rampEnd, lip(rampEnd)], [rampEnd, top(rampEnd)], flat);
      edge([rampEnd, lip(rampEnd)], [east, lip(east)], flat);
      // Detectable warning panels follow the actual ramp slope.
      const pad = patch(west + 0.22, rampEnd - 0.22, x => lip(x) + dir * 0.22, x => lip(x) + dir * 0.81);
      warningPanel(batch,pad,height);
      // Butt each curb block against the flat landing. Stop at the
      // return so no raised granite extends across either ramp.
      const blocks = Math.round((east-rampEnd)/1.8);
      for(let i=0;i<blocks;i++){
        const at=t=>rampEnd+(east-rampEnd)*t/blocks;
        const a=at(i)+.006,b=at(i+1)-.006;
        batch.floor(curb,patch(a,b,lip,x=>lip(x)+dir*.18),.004);
        batch.strip(scoring,[[a,lip(a)+dir*.18],[b,lip(b)+dir*.18]],.014,.005);
      }
      batch.strip(scoring,[[west,top(west)],[rampEnd,top(rampEnd)]],.014,.003);
    }
    edge([west, steuart(west)-1.5], [west, embarcadero(west)+1.5], flat);
    edge([east, embarcadero(east)], [east, steuart(east)], flat);
    for (let z = -94.8; z > -128.5; z -= 1.8) {
      batch.strip(scoring, [[west, z], [rampEnd, z]], 0.017, 0.003);
    }
    batch.strip(scoring, [[rampEnd,-93.1],[rampEnd,embarcadero(rampEnd)+1.6]], 0.017, 0.003);
  }

  waterfront(street, bay, project) {
    const batch = new SurfaceBatch();
    const roads = solid('#555758'),
      concrete = solid('#b2afa5'),
      walk = solid('#c2b7a6');
    for (const [mat, map, tint] of [[roads, this.asphalt, '#f9fafb'], [concrete, this.paving, '#eeeae3'], [walk, this.paving, '#f5dfc5']]) {
      mat.map = map;
      mat.color.set(tint);
      mat.userData.groundTiling = true;
    }
    const white = solid('#e0ded6'),
      yellow = solid('#dcae4e'),
      green = solid('#62916b');
    const sea=createBayWater([
      {faces:alcatrazSlipReflections(),distance:100},
      {faces:pierHalfReflectors(),distance:110},
      {faces:pierSevenReflectors(),distance:55},
      {faces:lagoonReflectors(),distance:94},
      {faces:pier19Reflections(),distance:120},
      {faces:pier23Reflections(),distance:95},
      {faces:pierNineReflectors(bay?.buildings ?? [],project),distance:150},
    ]);
    this.waterTime = sea.uniforms.time;
    // Locate the section of mapped seawall directly in front of Howard.
    let edge = [
      [-138.2, -196.2],
      [232.9, -177.5],
    ];
    for (const coast of bay?.coast ?? []) {
      const pts = coast.map(project);
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1],
          b = pts[i];
        if (Math.min(a[0], b[0]) >= -23 || Math.max(a[0], b[0]) <= -23) continue;
        const z = a[1] + ((-23 - a[0]) * (b[1] - a[1])) / (b[0] - a[0]);
        if (z < -170 && z > -215) edge = [a, b];
      }
    }
    const shore = this.shore = (x) => edge[0][1] + ((x - edge[0][0]) * (edge[1][1] - edge[0][1])) / (edge[1][0] - edge[0][0]);
    this.streetFurniture = [];
    this.ground = new WaterfrontGround(batch);
    // OSM coastline 207781141 includes a short projecting finger beside the park.
    const bend = [[232.9,-177.5],[232.8,-175.7],[216.6,-175.9],[216.3,-169],
      [295.6,-135.9],[298,-134.9],[305.7,-153],[311.6,-150.4]];
    this.ground.floor(
      concrete,
      [
        [-310, HOWARD_JOIN],
        [310, HOWARD_JOIN],
        ...bend.slice().reverse(),
        [-310, shore(-310)],
      ],
      -0.17,
    );
    batch.quad(sea, [-1550,-2.2,HOWARD_JOIN], [1200,-2.2,HOWARD_JOIN],
      [1200,-2.2,-1200], [-1550,-2.2,-1200]);
    this.ground.strip(
      walk,
      [
        // Pier 14 supplies the surveyed paving north of Mission. The old
        // straight extension covered the bike track beside the terminal.
        [-209, shore(-209) + 3.5],
        [215, shore(215) + 3.5],
      ],
      7.0,
      0.02,
    );
    // Twin carriageways and park follow the local OSM geometry, including the
    // bend away from the straight Howard approach at the crossing.
    for (const road of street?.streets ?? []) {
      const path = road.p.map(project);
      if (road.name === 'The Embarcadero' && road.kind === 'primary') {
        this.ground.strip(roads, path, 10.8, -0.085);
      } else if (road.name === 'Steuart Street' || road.name === 'Steuart Lane') {
        if (path.some((p) => p[1] < HOWARD_JOIN)) this.ground.strip(roads, path, 8.8, -0.1);
      } else if (road.name?.startsWith('Herb Caen')) {
        this.ground.strip(walk, path, 4.1, 0.025);
      }
    }
    const waterfrontWall=(a,b)=>new Wall(batch,a,b);
    buildAgricultureBuilding(batch,waterfrontWall,solid);
    const paving=waterfrontPavers();
    buildMarketApproach(batch,this.ground,waterfrontWall,solid,{roads,concrete,walk,white,paving,parent:this.parent,baysideGlass:this.baysideGlass});
    buildPierOne(batch,this.ground,waterfrontWall,solid,this.parent,roads,concrete,bay?.buildings ?? [],project);
    buildPierHalf(batch,this.ground,waterfrontWall,solid,this.parent,this.baysideGlass,concrete);
    buildPierThree(batch,this.ground,waterfrontWall,solid,this.parent,this.baysideGlass,concrete,roads);
    buildPierFive(batch,this.ground,waterfrontWall,solid,this.parent,this.baysideGlass,concrete,roads,bay?.buildings ?? [],project);
    buildPierSeven(batch,this.ground,waterfrontWall,solid,this.parent,concrete,roads,bay?.buildings ?? [],project,instanceFixture);
    buildBroadwayWaterfront(batch,this.ground,waterfrontWall,solid,this.parent,concrete,roads,bay?.buildings ?? [],project,instanceFixture);
    buildPierNine(batch,this.ground,waterfrontWall,solid,this.parent,concrete,roads,bay?.buildings ?? [],project,paving);
    buildNorthPointFront(batch,this.ground,waterfrontWall,solid,this.parent,{roads,concrete,paving,sea});
    buildCruisePlaza(batch,this.ground,waterfrontWall,solid,this.parent,instanceFixture,{concrete,roads,paving});
    buildPier23(batch,this.ground,waterfrontWall,solid,this.parent,concrete,roads,paving,bay?.buildings ?? [],project);
    buildPierNineteen(batch,this.ground,waterfrontWall,solid,this.parent,concrete,roads,paving,bay?.buildings ?? [],project);
    buildPierFifteen(batch,this.ground,waterfrontWall,solid,this.parent,concrete,roads,paving,bay?.buildings ?? [],project,this.waterTime);
    buildSouthFerryTerminal(this.parent,batch,this.ground,waterfrontWall,solid,paving);
    buildPier14(batch,this.ground,waterfrontWall,{parent:this.parent,concrete,dark:this.dark,paving});
    buildMissionCrossing(batch, this.ground, shore, {roads,concrete,walk,white,yellow,green,dark:this.dark,frame:this.frame,joint:this.joint});
    buildRinconPark(this.parent,batch,this.ground,{
      stone: solid('#bfb596'), gravel: solid('#ffffff'), lawn: solid('#ffffff'),
      straw: solid('#b6a16b'), concrete,
    });
    // Pavement fills the waterfront side of Herb Caen Way, up to the rail.
    this.ground.floor(walk,[[145.2,-176],[159.7,-175.2],[181.8,-173.7],
      [193.6,-171.1],[207.8,-165.9],[213.4,-163.5],[271,-139.1],
      [272.5,-145.3],[216.3,-169],[216.6,-175.9],[216.6,shore(216.6)],[145.2,shore(145.2)]],.037);
    // The public passage skirts the bay terrace and turns inland between the restaurants.
    this.ground.floor(walk,[[16.8,10],[36.8,1],[43.2,-4.2],[42,27.4],[27.2,28],[19.8,29.8],[16.8,30.5]].map(([u,v])=>piazzaPoint(u,v)),.041);
    waterbarPaving(this.ground,walk);
    this.steuartSidewalk(batch, concrete);
    const west = STEUART_END_X, east = STEUART_START_X;
    buildSteuartSidewalk(batch, this.ground, waterfrontWall, solid, concrete, {
      west, east, asphalt: roads, curbZ: steuartCurbZ, wallZ: steuartWallZ,
      harbor: this.harborCourt, griffon: this.griffonFront, parent: this.parent, colliders: this.streetFurniture,
    });
    const curb = solid('#b3b0a8'), seam = solid('#a29f96');
    // The public face on Mission runs the length of the Audiffred parcel.
    const turnZ = -100, endZ = MISSION_END_Z, frontZ = steuartCurbZ(west);
    const curbLine = [[west,frontZ],[west-1.6,frontZ-.3],[west-3.1,frontZ-1.15],
      [missionCurbX(turnZ)+.35,turnZ+1.1],[missionCurbX(turnZ),turnZ],
      [missionCurbX(endZ),endZ]];
    const missionPaving = [...curbLine,[missionWallX(endZ)+.08,endZ],[west,-102.8]];
    this.ground.floor(concrete, missionPaving, 0);
    const roadStart = [missionCurbX(-88)-5.4,-88], roadEnd = [missionCurbX(endZ)-5.4,endZ-4];
    this.ground.strip(roads,[roadStart,roadEnd],10.85,-.10);
    for (let j=1;j<curbLine.length;j++) {
      const [x,z]=curbLine[j-1], [u,v]=curbLine[j];
      batch.quad(curb,[x,-.17,z],[u,-.17,v],[u,0,v],[x,0,z]);
    }
    batch.strip(curb,curbLine,.17,.003);
    for (let z=endZ+1;z<-101;z+=1.85)
      batch.strip(seam,[[missionCurbX(z)+.10,z],[missionWallX(z),z]],.014,.004);
    for (const area of street?.areas ?? []) {
      if (area.name === 'Rincon Park') this.ground.floor(solid('#8a9a66'), area.p.map(project), -0.015);
    }
    // Match the full-width foreground street at the join and taper slightly
    // toward the centreline mapped through the Embarcadero intersection.
    const landingEdge = this.howardLanding(batch, roads, concrete, curb);
    const end = -172.0;
    const blend = HOWARD_JOIN - 1.25;
    const grade = (x,z) => -.15 + .075 * (HOWARD_JOIN-z) / (HOWARD_JOIN-blend);
    this.ground.floor(roads, [[-35.2,HOWARD_JOIN],[-17.1,HOWARD_JOIN],[-17.1,blend],[-35.2,blend]], grade);
    // Keep the lane paint attached to the short change in road grade.
    batch.floor(green, [[-34.76,HOWARD_JOIN],[-32.88,HOWARD_JOIN],
      [-32.8,blend],[-34.9,blend]], (x,z) => grade(x,z)+.006);
    for (const dx of [-.11,.11]) {
      const x = -22.8 + dx;
      batch.floor(yellow, [[x-.06,HOWARD_JOIN],[x+.06,HOWARD_JOIN],
        [x+.06,blend],[x-.06,blend]], (x,z) => grade(x,z)+.006);
    }
    this.ground.floor(
      roads,
      [
        [-35.2, blend],
        [-17.1, blend],
        ...landingEdge,
        [-15.8, end],
        [-30.3, end],
      ],
      -0.075,
    );
    batch.strip(
      green,
      [
        [-33.85, blend],
        [-33.4, -81.2],
      ],
      2.1,
      -0.062,
    );
    // Continue the north-side westbound bike lane through Steuart. Crossings
    // use broken green paint and the midblock buffer carries flexible posts.
    const bikeX = z => -33.85 + (HOWARD_JOIN - z) * 0.052;
    const paint = (mat, offset, from, to, width, y) =>
      batch.strip(mat, [[bikeX(from) + offset, from], [bikeX(to) + offset, to]], width, y);
    for (let z = -82; z > -92; z -= 2.5) paint(green, 0, z, z - 1.45, 2.1, -0.062);
    paint(green, 0, -94, -129.5, 2.1, -0.062);
    for (const offset of [1.18, 2.05]) paint(white, offset, -94, -129.5, 0.12, -0.054);
    for (let z = -96; z > -129; z -= 4) {
      const x = bikeX(z);
      batch.strip(white, [[x + 1.18, z], [x + 2.05, z - 1.4]], 0.13, -0.054);
      const post = new Wall(batch, [x + 1.55, z], [x + 2.55, z]);
      post.box(this.dark, 0, 0.15, -0.07, 0.0, -0.10, 0.10);
      post.box(white, 0.04, 0.11, 0.0, 0.78, -0.035, 0.035);
      post.box(this.joint, 0.035, 0.115, 0.55, 0.62, -0.04, 0.04);
      this.streetFurniture.push({ minX: x + 1.55, maxX: x + 1.70, minZ: z - 0.1, maxZ: z + 0.1, name: 'delineator' });
    }
    for (const dx of [-0.11, 0.11]) {
      for (const [a, b] of [
        [blend, -81],
        [-92, -132],
      ]) {
        batch.strip(
          yellow,
          [
            [-22.8 + dx, a],
            [-22.8 + dx, b],
          ],
          0.12,
          -0.056,
        );
      }
    }
    for (const z of [-80.8, -92.2, -131.6, -177.2]) {
      for (let x = -30; x < (z === -80.8 ? -17.4 : -16); x += 1.03)
        batch.strip(
          white,
          [
            [x, z - 1.45],
            [x, z + 1.45],
          ],
          0.45,
          z === -80.8 ? -.069 : -.035,
        );
    }
    // Cross Howard at the corners or continue bayward across the two intersecting streets.
    for (const [start, end, x, y] of [[-90.7, -82.3, -15.0, -.094], [-176, -133, -14.4, -.029]]) {
      for (let z = start; z <= end; z += 1.25) {
        batch.strip(white, [[x - 1.35, z], [x + 1.35, z]], 0.55, y);
      }
    }
    // The median narrows away from Howard. The palm positions nearest it are
    // from the mapped tree points; trunks, fronds and lights are batched.
    const palmSites = (street?.points ?? [])
      .filter((p) => p.natural === 'tree' && p.leaf_type !== 'broadleaved')
      .map((p) => project(p.at))
      .filter(([x, z]) => x > -85 && x < 70 && z < -114 && z > shore(x) + 2);
    addWaterfrontPalms(this.parent, this.ground, this.streetFurniture, [
      ['Howard median palms', palmSites],
      ['Pier 3 median palms', pierThreePalms, 1.28],
      ['Pier 5 median palms', pierFivePalms, 1.28],
      ['Pier 23 Café potted palms', cafeGardenPalms, .43, .43, .77],
      ['Pier 31 median palms',northPointPalms,1.19,1.08,0,true],
      ['Cruise plaza median palms',cruiseMedianPalms,1.42],
      ['Greenwich median palms', pier23Palms, 1.42],
      ['Pier 19 median palms', pierNineteenPalms, 1.42],
      ['Pier 15 median palms', pierFifteenPalms, 1.42],
      ['Pier 9 median palms', pierNinePalms, 1.42],
      ['Mission median palms', MISSION_PALMS],
      ['Harry Bridges Plaza palms', plazaPalms],
      ['Bocce plaza palms',courtPlazaPalms,1.04,1.04,0,true],
    ]);
    const metal = solid('#697473');
    const quayRail = (a,b) => {
      const rail = new Wall(batch,a,b);
      rail.box(metal,0,rail.length,.92,.99,-.035,.035);
      rail.box(metal,0,rail.length,.46,.50,-.025,.025);
      const count=Math.ceil(rail.length/3);
      for(let i=0;i<count;i++) {
        const u=i*rail.length/count;
        rail.box(metal,u,u+.065,0,.97,-.035,.035);
      }
    };
    // The landside edge north of the Agriculture Building meets the granite terraces.
    quayRail(apronEdge[0],[-295.1,-219]);
    for(let i=2;i<apronEdge.length;i++) {
      const a=apronEdge[i-1],b=apronEdge[i];
      if(b[0]<=-181.7 || a[0]>=-177.6)quayRail(a,b);
    }
    quayRail([-138,-206.1],[-138.3,shore(-138.3)+.5]);
    quayRail([-138.3,shore(-138.3)+.5],[PARK_PROMENADE_END+10,shore(PARK_PROMENADE_END+10)+.5]);
    // Cast concrete posts, slotted guard panels and continuous coping seen from the piazza.
    const parapet = solid('#a8a399'), pickets = solid('#7c817a');
    const edgePath = [[159,shore(159)+.48],[215.9,shore(215.9)+.48],[215.9,-168.65],[295.5,-135.4]];
    for (let i=1;i<edgePath.length;i++) {
      const w = new Wall(batch,edgePath[i-1],edgePath[i]);
      const count = Math.max(1,Math.round(w.length/3.4)), pitch=w.length/count;
      w.box(parapet,0,w.length,-.18,.19,-.15,.15);
      w.box(parapet,0,w.length,.88,1.05,-.13,.13);
      for(let j=0;j<count;j++) {
        const a=j*pitch;
        w.box(parapet,a,a+.22,.19,.88,-.14,.14);
        for(let k=1;k<11;k++)w.box(pickets,a+pitch*k/11,a+pitch*k/11+.068,.19,.88,-.055,.055);
      }
    }
    const timber = solid('#997354');
    for (const x of [-60, -44, -7, 12, 36, 50]) {
      const z = shore(x) + 5.3;
      const bench = new Wall(batch, [x, z], [x + 2.25, z]);
      for (const u of [0.3, 1.9]) bench.box(metal, u, u + 0.11, 0.01, 0.76, -0.19, 0.22);
      for (let i = 0; i < 4; i++) bench.box(timber, 0, 2.25, 0.41, 0.47, -0.29 + i * 0.14, -0.17 + i * 0.14);
      for (const y of [0.59, 0.76]) bench.box(timber, 0, 2.25, y, y + 0.13, 0.22, 0.29);
      this.streetFurniture.push({ minX: x, maxX: x + 2.25, minZ: z - 0.29, maxZ: z + 0.29, name: 'bench' });
    }
    batch.finish(this.parent, 'Howard at Steuart and the Embarcadero', false);
    if (bay) this.bayHorizon(bay, project);
  }

  bayHorizon(bay, project) {
    const batch = new SurfaceBatch(),
      radius = 342;
    const hills = new THREE.MeshBasicMaterial({ color: '#a8b8bd', side: THREE.DoubleSide, fog: false });
    // Distant ridgelines retain their surveyed bearings along the promenade.
    hills.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        vec3 direction = transformed - vec3(-23.,1.65,1.5);
        gl_Position = projectionMatrix * vec4(mat3(viewMatrix * modelMatrix) * direction,1.);
        gl_Position.z = gl_Position.w * .99999994;
      `);
    };
    const eyeX = -23,
      eyeZ = 1.5;
    const peaks = bay.peaks
      // Telegraph Hill already has local terrain. A second copy on the sky ring
      // made it appear out in the bay once the player walked north of the hill.
      .filter(p => p.name !== 'Telegraph Hill' && !hasNorthBayTerrain(p))
      .map((p) => {
        const [x, z] = project([p.e, p.n]),
          d = Math.hypot(x - eyeX, z - eyeZ);
        return { angle: Math.atan2(x - eyeX, eyeZ - z), rise: (p.ele - (d * d) / 12742000) / d };
      })
      .filter((p) => Math.abs(p.angle) < 1.65 && p.rise > 0);
    const waterline = hills.clone();
    waterline.color.copy(bayHorizonColor);
    waterline.onBeforeCompile = hills.onBeforeCompile;
    let prev;
    for (let i = 0; i <= 180; i++) {
      const a = -Math.PI + i * 2*Math.PI/180;
      let h = 0.004;
      for (const p of peaks) h = Math.max(h, p.rise * Math.exp(-(((p.angle - a) / 0.073) ** 2)));
      const x = eyeX + Math.sin(a) * radius,
        z = eyeZ - Math.cos(a) * radius,
        top = 1.65 + h * radius;
      if (prev) {
        batch.quad(hills, [prev.x, 1.65, prev.z], [x, 1.65, z], [x, top, z], [prev.x, prev.top, prev.z]);
        batch.quad(waterline,[prev.x,-8,prev.z],[x,-8,z],[x,1.65,z],[prev.x,1.65,prev.z]);
      }
      prev = { x, z, top };
    }
    batch.finish(this.parent, 'Distant bay horizon', false);
    this.parent.getObjectByName('Distant bay horizon').children.forEach(mesh=>{ mesh.frustumCulled=false; });
    this.parent.add(buildNorthBayTerrain(project), buildBayIslands(project), buildAlcatrazIsland(project), buildWestBayBridge(project));
    const skyline = new SurfaceBatch();
    buildFinancialDistrict(skyline, bay.buildings, project, (a,b) => new Wall(skyline,a,b), inset, [...broadwayTerrainCuts,lagoonTerrainCut,museumPlazaTerrainCut,pier17TerrainCut,...pier19TerrainCuts,...pier23TerrainCuts,cruiseTerrainCut,northPointCut], this.parent);
    skyline.finish(this.parent, 'Financial District skyline', false);
  }
}
