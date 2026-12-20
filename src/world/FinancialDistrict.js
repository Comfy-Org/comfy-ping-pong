import { broadwayBlocks } from './BroadwaySkyline.js';
import { basinTerrainCut } from './EmbarcaderoBasin.js';
// Street-level skyline looking inland from Pier 1. Horizontal geometry and heights
// come from bayview.json (© OpenStreetMap contributors). NASA's Transamerica spire
// drawing and USGS OFR 89-568 give the main sections. Other roof setbacks, window
// spacing and brace spacing are estimated from the June 2019 ferry photograph.
import * as THREE from 'three';
import { buildCoitTower, buildTelegraphCanopy } from './TelegraphHill.js';
import hillsideBuildings from './TelegraphHillBuildings.json';
import hillHeights from './TelegraphHillTerrain.json';
import heights from './FinancialDistrictTerrain.json';

function finish(color) {
  // The bay photograph looks into the shaded sides. Keep a little blue skylight
  // in the frames, including on the faces pointed away from the lobby sun.
  return new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color).multiply(new THREE.Color(.10,.20,.38)),
    side: THREE.DoubleSide, fog: false });
}

// A small repeat with mipmaps preserves the distinction between slender punched
// windows, horizontal office glazing and balconies at ferry-view distances.
function windowFinish(frame, panes, width, height, inset, sill) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = frame;
  ctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    for (let col = 0; col < 8; col++) {
      const k = (col * 17 + row * 11 + (row ^ col) * 3) % panes.length;
      ctx.fillStyle = panes[k];
      ctx.fillRect(col * 32 + inset, row * 32 + sill, 32 - 2 * inset, 30 - sill);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1 / (width * 8), 1 / (height * 8));
  const material = finish('#ffffff');
  material.map = material.emissiveMap = map;
  material.userData.wallTiling = true;
  // Sum of the two unit directions of the downtown street grid in game x/z.
  material.userData.wallBasis = [-0.20, -1.40];
  return material;
}

function centroid(ring) {
  return ring.reduce(([x, z], p) => [x + p[0] / ring.length, z + p[1] / ring.length], [0, 0]);
}


function shell(batch, ring, upper, lo, hi, facade, roof) {
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length;
    const [a, b] = ring[i], [c, d] = ring[j], [e, f] = upper[j], [g, h] = upper[i];
    batch.quad(facade, [a, lo, b], [c, lo, d], [e, hi, f], [g, hi, h]);
  }
  if (roof) batch.floor(roof, upper, hi);
}

function pyramid(batch, ring, base, height, m, inset) {
  const width = Math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]);
  const square = metres => inset(ring, metres / width);
  const lower = square(44.2), crown = square(12.6), top = base + height, shoulder = top - 64.6;
  shell(batch, square(34), lower, base, base+19, m.quartz);
  shell(batch, lower, crown, base+19, shoulder, m.pyramidWindows);
  shell(batch, crown, square(.55), shoulder, top, m.aluminum, m.aluminum);

  // Elevator and stair wings project east and west above the 29th floor.
  const [cx, cz] = centroid(ring);
  const dx = ring[2][0]-ring[1][0], dz = ring[2][1]-ring[1][1];
  const length = Math.hypot(dx,dz), ux = dx/length, uz = dz/length;
  for (const side of [-1, 1]) {
    const wing = [[5,-3.6],[13.8,-3.6],[13.8,3.6],[5,3.6]].map(([u,v]) =>
      [cx + side*u*ux - v*uz, cz + side*u*uz + v*ux]);
    shell(batch, wing, wing, base+112, shoulder-.9, m.quartz, m.aluminum);
  }
}

function maritime(batch, ring, base, height, m, wall, inset) {
  const top = base + height;
  shell(batch, ring, ring, base, top - 2.6, m.curtain, m.steel);
  const penthouse = inset(ring, .81);
  shell(batch, penthouse, penthouse, top-2.6, top, m.steel, m.steel);
  // The exposed steel stands proud of the glass. Use the outward-facing ring.
  if (THREE.ShapeUtils.area(ring.map(([x,z]) => new THREE.Vector2(x,z))) > 0) ring = ring.slice().reverse();
  for (let i = 0; i < ring.length; i++) {
    const w = wall(ring[i],ring[(i+1)%ring.length]);
    const bays = w.length > 45 ? 3 : 2;
    for (let row = 0; row < 5; row++) {
      const h = (height-2.6)/5, y = base + row*h;
      w.box(m.steel,0,w.length,y,y+.72,-.15,.65);
      for (let col = 0; col < bays; col++) {
        const a = col*w.length/bays, b = (col+1)*w.length/bays;
        for (const [lo,hi] of [[a,b],[b,a]]) {
          batch.quad(m.steel,w.point(lo,y,.62),w.point(hi,y+h-1.20,.62),
            w.point(hi,y+h,.62),w.point(lo,y+1.20,.62));
        }
        w.box(m.steel,a,a+.55,y,y+h,-.12,.67);
      }
    }
  }
}

// USGS 3DEP bare-earth DEM. Samples are 50 m apart, west to east and north
// to south, relative to the bayview.json origin. The local quay is about 2 m NAVD88.
const west = -2400, north = 1500, step = 50;
const hillWest=-1400, hillNorth=1450, hillStep=10;
const hillEast=hillWest+hillStep*(hillHeights[0].length-1);
const hillSouth=hillNorth-hillStep*(hillHeights.length-1);
function sampleGrid(grid,col,row) {
  const x=THREE.MathUtils.clamp(col,0,grid[0].length-1);
  const z=THREE.MathUtils.clamp(row,0,grid.length-1);
  const i = Math.floor(x), j = Math.floor(z);
  const k=Math.min(i+1,grid[0].length-1), l=Math.min(j+1,grid.length-1);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(grid[j][i],grid[j][k],x-i),
    THREE.MathUtils.lerp(grid[l][i],grid[l][k],x-i), z-j) - 2;
}

function terrainAt(e,n) {
  const coarse=sampleGrid(heights,(e-west)/step,(north-n)/step);
  const edge=Math.min(e-hillWest,hillEast-e,n-hillSouth,hillNorth-n);
  if(edge<=0)return coarse;
  const fine=sampleGrid(hillHeights,(e-hillWest)/hillStep,(hillNorth-n)/hillStep);
  return THREE.MathUtils.lerp(coarse,fine,Math.min(1,edge/hillStep));
}
function buildHills(batch, project, material) {
  function vertex(col,row) {
    const [x,z] = project([west+col*step,north-row*step]);
    return [x,heights[row][col]-2,z];
  }
  for (let row=1; row<heights.length; row++) {
    for (let col=1; col<heights[row].length; col++) {
      const e=west+(col-.5)*step, n=north-(row-.5)*step;
      if(e>hillWest && e<hillEast && n>hillSouth && n<hillNorth)continue;
      batch.quad(material,vertex(col-1,row-1),vertex(col,row-1),vertex(col,row),vertex(col-1,row));
    }
  }
  // USGS 3DEP 10 m sampling resolves the bluff and stepped foundations along
  // Montgomery. On the perimeter, vertices follow the neighboring 50 m edges.
  const fine=hillHeights.map((row,j)=>row.map((_,i)=>{
    const e=hillWest+i*hillStep, n=hillNorth-j*hillStep;
    const [x,z]=project([e,n]);
    return [x,terrainAt(e,n),z];
  }));
  for(let j=1;j<fine.length;j++)for(let i=1;i<fine[j].length;i++){
    batch.quad(material,fine[j-1][i-1],fine[j-1][i],fine[j][i],fine[j][i-1]);
  }
}

export function buildFinancialDistrict(batch, buildings, project, wall, inset, terrainCuts, parent) {
  const m = {
    quartz: finish('#c8c9c8'), aluminum: finish('#c5cfdb'), steel: finish('#43515c'),
    roof: finish('#868b92'),
    pyramidWindows: windowFinish('#bdc2c7',['#495969','#546679','#617184'],2.4,3.9,7,5),
    curtain: windowFinish('#384759',['#293b50','#2e4056','#2c3e52'],1.8,4.3,1,3),
    office: windowFinish('#89949e',['#475969','#526477','#58677a'],1.4,3.75,1,6),
    housing: windowFinish('#b4bec9',['#576a7c','#6e8597','#7e8e99','#5b7084'],3.2,3.15,5,8),
  };
  buildHills(batch,project,finish('#828c82'));
  // Replace the coarse 50 m terrain cells wherever the surveyed quay meets the street.
  batch.cutPlanes(basinTerrainCut);
  for(const cut of terrainCuts)batch.cutPlanes(cut);
  const blockFinishes = ['#aeb3b9','#bdc0ba','#c3b6a9','#96a4ac'].map(frame =>
    windowFinish(frame,['#8f9ca7','#7e8c99','#98a4ad'],2.25,3.3,6,9));
  buildTelegraphCanopy(parent,project,terrainAt);
  // The bay-facing homes alternate punched openings with broad horizontal
  // windows and light stucco spandrels visible in the Pier 7 reference.
  const hillsideWhite=windowFinish('#e7e4da',['#657783','#94a8ab','#415461','#778995'],3.65,3.05,2,12);
  hillsideWhite.emissive.set('#7b7e7c');
  function houseFinish(e,n) {
    const k=Math.abs(Math.round(e*.37+n*.91));
    return k%5<3 ? hillsideWhite : blockFinishes[k%blockFinishes.length];
  }
  // Supplement the sparse northern edge of bayview.json with mapped OSM houses
  // around Telegraph Hill. Untagged heights use three storeys (about 9 m).
  for (const [height,points] of hillsideBuildings) {
    const [e,n]=centroid(points), ring=points.map(project);
    const low=Math.min(...points.map(p=>terrainAt(...p)))-.4, top=terrainAt(e,n)+height;
    shell(batch,ring,ring,low,top,houseFinish(e,n),m.roof);
  }
  const broadway = broadwayBlocks(batch,wall,finish,shell,inset);
  const parts = buildings.filter(b=>b.part).map(b=>({building:b,center:centroid(b.p.slice(0,-1))}));
  for (const building of buildings) {
    if (building.part) continue;
    const name = building.n || '';
    if(name==='Pier 15' || name==='Pier 17') continue; // Both detailed sheds are built by PierFifteen.
    // The northernmost Gateway tower is unnamed in this OSM extract.
    const gateway = name.startsWith('the Gateway ') || (!name && building.p[0][0] === -645.9 && building.p[0][1] === 627.1);
    const embarcadero = /^Embarcadero Center [1-4]$/.test(name);
    const points = building.p.slice(0,-1);
    const [e,n] = centroid(points);
    const inland = e >= west+50 && e <= -490 && n >= 275 && n <= north-25;
    if (!inland && !gateway && !embarcadero && name !== 'Transamerica Pyramid' && name !== 'One Maritime Plaza') continue;
    // OSM 941869555 is rebuilt from the stepped Broadway footprint.
    if (!name && points[0][0]===-567 && points[0][1]===756.8) continue;
    // OSM 91913152 (both freight sheds) and 91913151 (Pier 23 Café)
    // now have surveyed ground-level shells along the promenade.
    if (!name && ((points[0][0]===-491.1 && points[0][1]===1363.1) ||
        (points[0][0]===-782.6 && points[0][1]===1336.8))) continue;
    const ring=points.map(project);
    const base=terrainAt(e,n),h=building.h;
    if (broadway(name,points[0],ring,base,h)) continue;
    if (name === 'Coit Tower') buildCoitTower(batch,project,m.quartz,m.steel,m.roof);
    else if (name === 'Transamerica Pyramid') pyramid(batch, ring, base,h,m,inset);
    else if (name === 'One Maritime Plaza') maritime(batch,ring,base,h,m,wall,inset);
    else if (embarcadero) {
      // The mapped building parts carry the separate heights of the stepped wings.
      const polygon = points.map(([x,y])=>new THREE.Vector2(x,y));
      const bounds = new THREE.Box2().setFromPoints(polygon);
      for (const part of parts) {
        if (!bounds.containsPoint(new THREE.Vector2(...part.center))) continue;
        const upper = part.building.p.slice(0,-1).map(project);
        shell(batch,upper,upper,base,base+part.building.h,m.office,m.roof);
      }
    } else if (gateway) {
      // Broad street elevations have full-height concrete piers. The returns
      // carry the projecting balcony slabs visible above the transit shed.
      const exterior = THREE.ShapeUtils.area(ring.map(([x,z]) => new THREE.Vector2(x,z))) > 0 ? ring.slice().reverse() : ring;
      for (let i=0; i<exterior.length; i++) {
        const w = wall(exterior[i], exterior[(i+1)%exterior.length]);
        if (w.length<8) continue;
        if (w.length>32) {
          const bays = Math.round(w.length/9.4);
          for (let j=0; j<=bays; j++) {
            const x = w.length*j/bays;
            w.box(m.quartz,Math.max(0,x-.31),Math.min(w.length,x+.31),base,base+h-1.5,-.05,.36);
          }
        } else {
          for (let y=base+3.15; y<base+h-1.5; y+=3.15) w.box(m.quartz,0,w.length,y,y+.27,-.06,.65);
        }
      }
      const cap = inset(ring,.87);
      shell(batch,ring,ring,base,base+h-1.5,m.housing,m.roof);
      shell(batch,cap,cap,base+h-1.5,base+h,m.roof,m.roof);
    } else {
      // Distant buildings step down with the land. Sink the uphill foundations
      // into the mesh so a steep block never leaves a floating corner.
      const low = Math.min(...points.map(p=>terrainAt(...p)))-.4;
      const palette = Math.abs(Math.round(e+n))%blockFinishes.length;
      const hillHouse=e>hillWest && e<hillEast && n>hillSouth && n<hillNorth && h<23;
      const facade=hillHouse ? houseFinish(e,n) : h>33 ? m.housing : blockFinishes[palette];
      shell(batch,ring,ring,low,base+h,facade,m.roof);
    }
  }
  packSkylineColours(batch);
}

// All untextured skyline colours share the same Lambert response and
// skylight multiplier. Index a single row of swatches so the new bands
// and window tints cost no additional material passes.
function packSkylineColours(batch) {
  const solids = [...batch.parts].filter(([mat]) => !mat.map);
  const rgb = new Uint8Array(solids.length*4);
  const positions = [], uv = [];
  for (const [i,[mat,points]] of solids.entries()) {
    const hex = mat.color.getHex();
    rgb.set([hex>>16,(hex>>8)&255,hex&255,255],i*4);
    for (let j=0;j<points.length;j+=3) {
      positions.push(points[j],points[j+1],points[j+2]);
      uv.push((i+.5)/solids.length,.5);
    }
    batch.parts.delete(mat);
  }
  const palette = new THREE.DataTexture(rgb,solids.length,1);
  palette.colorSpace = THREE.SRGBColorSpace;
  palette.needsUpdate = true;
  const material = finish('#ffffff');
  material.map = material.emissiveMap = palette;
  batch.parts.set(material,positions);
  batch.surfaceUVs = new Map([[material,uv]]);
}
