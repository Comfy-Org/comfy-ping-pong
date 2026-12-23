import { centerTowers } from './EmbarcaderoCenter.js';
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

// Fit whole window modules to each face rather than projecting the
// world grid through the tapered walls. Share the tile with the two
// pale, stepped silhouettes just to the right in the Pier 7 photograph.
function pierSevenWindows(batch) {
  const material=windowFinish('#f1eee6',['#49515d','#606673','#424b59','#657180'],1,1,4,10);
  material.emissive.set('#a8adb5');
  const uv=[];
  batch.surfaceUVs.set(material,uv);
  return (lower,upper,y,top,stories,bayWidth)=>{
    for(let i=0;i<lower.length;i++){
      const j=(i+1)%lower.length;
      const [x,z]=lower[i],[u,v]=lower[j],[a,b]=upper[j],[c,d]=upper[i];
      const bays=Math.max(1,Math.round(Math.hypot(u-x,v-z)/bayWidth));
      batch.quad(material,[x,y,z],[u,y,v],[a,top,b],[c,top,d]);
      uv.push(0,0,bays,0,bays,stories,0,0,bays,stories,0,stories);
    }
  };
}

// Pier 7 views by Jason Vines and QT Luong. The white bands continue
// around the corners, with a recessed dark collar under the ribbed cap.
// Retain the mapped axes and tip height. Floor pitch and offsets estimated.
function pyramid(batch, ring, base, height, m, inset, windows) {
  const width = Math.hypot(ring[1][0] - ring[0][0], ring[1][1] - ring[0][1]);
  const square = metres => inset(ring, metres / width);
  const lower = square(44.2), top = base + height, shoulder = top - 64.6;
  const quartz=m.sunlit, seam=finish('#66707c');
  shell(batch, square(34), lower, base, base+19, quartz);
  const pitch=(shoulder-base-19)/44;
  const level=i=>square(44.2-(44.2-12.6)*i/44);
  // Refit the texture at four-storey intervals as the tower narrows.
  for(let i=0;i<44;i+=4){
    const y=base+19+i*pitch;
    windows(level(i),level(i+4),y,y+4*pitch,4,1.72);
  }

  const crown=square(12.6),neck=square(12.15),tip=square(.65);
  shell(batch,crown,neck,shoulder,shoulder+2.2,quartz);
  shell(batch,neck,square(11.8),shoulder+2.2,shoulder+4.1,m.steel);
  const start=shoulder+4.1;
  const section=(i,t,y)=>{
    const row=square(THREE.MathUtils.lerp(11.8,.65,(y-start)/(top-start)));
    const [x,z]=row[i],[u,v]=row[(i+1)%4];
    return [x+t*(u-x),y,z+t*(v-z)];
  };
  // Narrow folds catch the light on the shaded face of the spire.
  for(let i=0;i<4;i++){
    const strip=(a,b,y,h,mat)=>batch.quad(mat,section(i,a,y),section(i,b,y),
      section(i,b,h),section(i,a,h));
    strip(0,.09,start,top,quartz);
    strip(.91,1,start,top,quartz);
    strip(.09,.91,start,top,i%2?quartz:m.aluminum);
  }
  batch.floor(m.aluminum,tip,top);

  const [cx, cz] = centroid(ring);
  const dx = ring[2][0]-ring[1][0], dz = ring[2][1]-ring[1][1];
  const length = Math.hypot(dx,dz), ux = dx/length, uz = dz/length;
  for (const side of [-1, 1]) {
    const wing = [[5,-3.6],[13.8,-3.6],[13.8,3.6],[5,3.6]].map(([u,v]) =>
      [cx + side*u*ux - v*uz, cz + side*u*uz + v*ux]);
    const ledge=shoulder-1.7;
    shell(batch, wing, wing, base+112, ledge, quartz);
    shell(batch, wing, wing, ledge, ledge+.58, seam);
    shell(batch, wing, wing, ledge+.58, shoulder-.4, quartz, m.aluminum);
  }
}

// Shaded elevations behind the Gateway. The flat mapped extrusions used
// to merge into a single blue mass. Reserve the last metres of each
// recorded height for the setback plant rooms seen from the pier. Roof
// depths and the distribution of the vertical window banks are estimates.
function pierSevenBackdrop(batch,ring,base,height,hotel,m,inset,windows){
  const top=base+height,roof=top-(hotel?9:6.5),ledge=finish('#cfcdc6');
  const podium=base+12;

  const floors=hotel?24:22;
  const core=inset(ring,.98);
  shell(batch,core,core,base-4,podium,m.housing);
  windows(core,core,podium,roof-1.1,floors,hotel?3.25:2.55);
  shell(batch,core,core,roof-1.1,roof-.45,m.steel);
  shell(batch,ring,ring,roof-.45,roof,ledge,m.roof);
  const plant=inset(ring,hotel ? .64 : .71);
  shell(batch,plant,plant,roof,top-2,hotel?m.quartz:m.steel,m.roof);
  const penthouse=inset(ring,.36);
  shell(batch,penthouse,penthouse,top-2,top,m.quartz,m.roof);
  // Separate broad window groups with pale full-height returns.
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    const [x,z]=ring[i],[u,v]=ring[j],length=Math.hypot(u-x,v-z);
    if(length<20)continue;
    const n=Math.round(length/(hotel?10:8));
    const point=(t,h)=>[x+(u-x)*t,h,z+(v-z)*t];
    for(let k=0;k<=n;k++){
      const a=Math.max(0,k/n-.80/length),b=Math.min(1,k/n+.80/length);
      batch.quad(ledge,point(a,podium),point(b,podium),point(b,roof-.45),point(a,roof-.45));
    }
  }
}

// At Pier 7 distances a window is only a few pixels wide. One atlas
// carries four floors of each profile. Keep the slabs, corner recesses
// and open crowns in geometry and cut the rail silhouette out of tile 3.
function gatewayAtlas(batch){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const rect=(color,x,y,w,h)=>{
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  };
  for(let row=0;row<4;row++){
    const y=row*128;
    const light='#eee9df',glass=['#788699','#637181','#96a2ab','#586677'];
    // Paired windows of the point towers and narrow slab end windows.
    rect(light,0,y,512,128);
    for(let i=0;i<2;i++){
      const x=256*i+24+i*35,span=i?42:66;
      for(let j=0;j<3;j++)rect(glass[(row+j+i)%4],x+j*span,y+24,span-4,64);
      rect('#a6a4a1',x,y+18,3*span-4,7);
    }
    // Glazed balcony backs, then the two types of parapet.
    rect('#454d5a',512,y,256,128);
    for(let j=0;j<3;j++)rect(glass[(row+j)%4],518+j*82,y+21,76,103);
    // Carry the pale slab edges across the balcony and window tiles.
    for(const [x,w] of [[256,256],[768,128]]){
      rect('#a19c95',x,y+110,w,6);
      rect('#faf8f2',x,y+116,w,12);
    }
    rect('#f5f2e9',768+(row%2)*60,y+82,68,36);
    rect('#77797e',768,y+80,128,4);
    rect('#777479',896,y+88,128,40);
    rect('#b0afb0',896,y+119,128,9);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;
  const face=finish('#ffffff');
  face.map=face.emissiveMap=map;
  face.emissive.set('#a4a1a0');
  face.alphaTest=.47;
  const uv=[];
  batch.surfaceUVs.set(face,uv);
  return (w,a,b,lo,hi,depth,stories,tile)=>{
    const left=([0,256,512,768,896][tile]+2)/1024;
    const right=left+((tile<3?256:128)-4)/1024;
    batch.quad(face,w.point(a,lo,depth),w.point(b,lo,depth),w.point(b,hi,depth),w.point(a,hi,depth));
    uv.push(left,0,right,0,right,stories/4,left,0,right,stories/4,left,stories/4);
  };
}

// Two Gateway profiles immediately below the spire in the Pier 7 view.
// The open roof frame, recessed corner stacks and staggered projecting
// balconies are estimated from the fishing platform and ferry photographs.
function gatewayTower(batch,ring,base,height,wall,inset,ivory,face,slab){
  const top=base+height,roof=top-(slab?2.1:3.7);
  const stories=slab?20:23,pitch=(roof-base)/stories;
  const shade=finish('#c8c5bd'),frame=finish('#898383');
  const outward=THREE.ShapeUtils.area(ring.map(([x,z])=>new THREE.Vector2(x,z)))>0?ring.slice().reverse():ring;
  const cap=inset(ring,slab ? .49 : .57);
  shell(batch,cap,cap,roof,top-.5,frame,ivory);
  batch.floor(frame,ring,roof);
  for(let i=0;i<outward.length;i++){
    const w=wall(outward[i],outward[(i+1)%outward.length]),len=w.length;
    // Use open perimeter frames on the point towers, a projecting
    // cornice and a set-back plant room on the long slab.
    if(slab){
      w.box(ivory,0,len,roof-.43,roof,-.08,.64);
    }else{
      w.box(frame,0,len,roof-.18,roof+.2,-.35,.31);
      w.box(frame,0,len,top-.55,top,-.4,.31);
      const bays=Math.ceil(len/6.5);
      for(let j=0;j<bays;j++){
        const x=j*len/bays;
        // The horizontal beams close both ends of each upright.
        // Omit the buried caps from the skyline batch.
        const lo=roof+.2,hi=top-.55;
        for(const d of [-.39,.31])w.panel(frame,x,x+.61,lo,hi,d);
        for(const u of [x,x+.61])batch.quad(frame,w.point(u,lo,-.39),w.point(u,lo,.31),
          w.point(u,hi,.31),w.point(u,hi,-.39));
      }
    }
    // Keep the back wall and projecting rails on separate planes. Each
    // balcony floor needs only its horizontal face at this distance.
    const long=slab && len>40;
    const bays=len<8?1:long?Math.round(len/5.3):4;
    const span=len/bays;
    const balcony=j=>long ? (j%5!==1 && j%5!==2) : !slab && (j===0 || j===bays-1);
    for(let j=0;j<bays;j++){
      const a=j*span,b=a+span;
      if(!balcony(j)){
        face(w,a,b,base,roof,0,stories,slab?1:0);
        continue;
      }
      const edge=slab?1.12:.52;
      const pier=slab?ivory:shade;
      // Shared jambs close the ends of the inset glazing.
      for(const x of [a,b]){
        if(x===a && j>0 && balcony(j-1))continue;
        batch.quad(pier,w.point(x,base,-1.1),w.point(x,base,edge),
          w.point(x,roof,edge),w.point(x,roof,-1.1));
        w.panel(pier,x-.17,x+.17,base,roof,edge+.09);
      }
      face(w,a,b,base,roof,-1.1,stories,2);
      face(w,a,b,base,roof,edge,stories,slab?3:4);
      for(let row=0;row<stories;row++){
        const y=base+pitch*row;
        batch.quad(frame,w.point(a,y,-1.1),w.point(b,y,-1.1),w.point(b,y,edge),w.point(a,y,edge));
      }
    }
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
    sunlit: finish('#fff5e8'),
    quartz: finish('#c8c9c8'), aluminum: finish('#f3f2eb'), steel: finish('#43515c'),
    roof: finish('#868b92'),
    curtain: windowFinish('#384759',['#293b50','#2e4056','#2c3e52'],1.8,4.3,1,3),
    housing: windowFinish('#b4bec9',['#576a7c','#6e8597','#7e8e99','#5b7084'],3.2,3.15,5,8),
  };
  // The upper concrete catches the warm light seen above the shaded
  // podiums. Share one fill across the wings, balcony edges and piers.
  m.sunlit.emissive.set('#aaa39e');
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
  batch.surfaceUVs = new Map();
  const gatewayFace=gatewayAtlas(batch),pierWindows=pierSevenWindows(batch);
  const broadway = broadwayBlocks(batch,wall,finish,shell,inset);
  const buildCenter=centerTowers(batch,wall,project,finish,m.roof);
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
    else if (name === 'Transamerica Pyramid') pyramid(batch, ring, base,h,m,inset,pierWindows);
    else if (name==='Hilton San Francisco Financial District' ||
        (!name && points[0][0]===-1044.8 && points[0][1]===458.7)) {
      pierSevenBackdrop(batch,ring,base,h,!!name,m,inset,pierWindows);
    }
    else if (name === 'One Maritime Plaza') maritime(batch,ring,base,h,m,wall,inset);
    else if (embarcadero) {
      const id=Number(name.at(-1));
      buildCenter(id,id===4 ? 0 : base,id===4 ? 173.7 : h);
    } else if (gateway) {
      gatewayTower(batch,ring,base,h,wall,inset,m.sunlit,gatewayFace,name==='the Gateway East Tower' || name==='the Gateway vistaWest');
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
  packSkylineColours(batch,m.sunlit);
}

// The other untextured skyline colours share the same Lambert response and
// skylight multiplier. Index a single row of swatches so the new bands
// and window tints cost no additional material passes.
function packSkylineColours(batch,sunlit) {
  const solids = [...batch.parts].filter(([mat]) => !mat.map && mat!==sunlit);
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
  batch.surfaceUVs.set(material,uv);
}
