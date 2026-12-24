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

// One atlas for the two inland landmarks. Project the Pyramid onto a
// trapezoid so the bands remain horizontal and each pane keeps its width
// as the walls converge. The two widths of Maritime share the same bays.
function towerElevations(batch) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  const panes=['#273647','#3f4955','#273645','#333d49','#384653'];
  const rect=(colour,x,y,w,h)=>{
    ctx.fillStyle=colour;
    ctx.fillRect(x,y,w,h);
  };
  rect('#d0d0cc',0,0,384,1024);
  rect('#78818a',384,0,640,1024);
  for(let row=0;row<44;row++){
    const y=28+22*row;
    rect('#525969',0,y,384,2);
    rect('#faf9ef',0,y+13,384,1);
    // Let the sloping edges trim the outermost pane of each row.
    for(let j=0;j<26;j++)rect(panes[(j*3+row)%5],11+j*14,y+2,12,11);
  }
  for(let row=0;row<25;row++){
    for(let j=0;j<36;j++)rect(panes[(j+row*3+(j^row))%5],400+j*17,15+row*40,15,35);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const face=finish('#ffffff'),uv=[];
  face.map=face.emissiveMap=map;
  batch.surfaceUVs.set(face,uv);
  return (ring,upper,lo,hi)=>{
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length;
      const [x,z]=ring[i],[u,v]=ring[j],[a,b]=upper[j],[c,d]=upper[i];
      const width=Math.hypot(u-x,v-z);
      let left=399,right=left+(width>48?36:18)*17,topLeft=left,topRight=right,pad=12;
      if(width>Math.hypot(a-c,b-d)+1){
        left=10; right=374; pad=28;
        const half=182*Math.hypot(a-c,b-d)/width;
        topLeft=192-half; topRight=192+half;
      }
      batch.quad(face,[x,lo,z],[u,lo,v],[a,hi,b],[c,hi,d]);
      for(const [s,t] of [[left,pad],[right,pad],[topRight,1024-pad],
        [left,pad],[topRight,1024-pad],[topLeft,1024-pad]])uv.push(s/1024,t/1024);
    }
  };
}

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
  const band=finish('#d0d0cc');
  windows(lower,square(12.6),base+19,shoulder);

  // The metal cap reads as a folded, darker continuation of the tower.
  // Keep the surveyed tip and recess the observation band between collars.
  const crown=square(12.6),neck=square(11.8),tip=square(.65);
  shell(batch,crown,square(12.45),shoulder,shoulder+.8,band);
  shell(batch,square(12.45),neck,shoulder+.8,shoulder+4.1,m.steel);
  const start=shoulder+4.1;
  const dark=finish('#56606b'),light=finish('#a4aab1');
  for(let i=0;i<4;i++){
    const fold=(row,t,y,depth)=>{
      const [x,z]=row[i],[u,v]=row[(i+1)%4],len=Math.hypot(u-x,v-z);
      return [x+t*(u-x)+depth*(z-v)/len,y,z+t*(v-z)+depth*(u-x)/len];
    };
    const ribs=7;
    const foot=j=>fold(neck,j/(2*ribs),start,j%2*.29);
    const apex=j=>fold(tip,j/(2*ribs),top,j%2*.016);
    for(let k=0;k<ribs*2;k++){
      batch.quad(k%2 ? light : dark,foot(k),foot(k+1),apex(k+1),apex(k));
    }
  }
  batch.floor(m.aluminum,tip,top);
  const [cx, cz] = centroid(ring);
  const dx = ring[2][0]-ring[1][0], dz = ring[2][1]-ring[1][1];
  const length = Math.hypot(dx,dz), ux = dx/length, uz = dz/length;
  for (const side of [-1, 1]) {
    const wing = [[5,-3.6],[13.8,-3.6],[13.8,3.6],[5,3.6]].map(([u,v]) =>
      [cx + side*u*ux - v*uz, cz + side*u*uz + v*ux]);
    const ledge=shoulder-1.7;
    shell(batch, wing, wing, base+102, ledge, band);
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
  // Separate the upper window bank with a setback and a deep shadow
  // line. Keep the upper storeys inside the recorded envelope.
  const shoulder=roof-1.1-3*(roof-1.1-podium)/floors;
  const upper=inset(ring,hotel ? .88 : .92);
  const ledgeRing=inset(ring,hotel ? .91 : .95);
  windows(core,core,podium,shoulder-.7,floors-3,hotel?3.25:2.55);
  shell(batch,ring,ring,shoulder-.7,shoulder,ledge,m.roof);
  windows(upper,upper,shoulder,roof-1.1,3,hotel?3.25:2.55);
  shell(batch,upper,upper,roof-1.1,roof-.45,m.steel);
  shell(batch,ledgeRing,ledgeRing,roof-.45,roof,ledge,m.roof);
  const plant=inset(ring,hotel ? .64 : .71);
  shell(batch,plant,plant,roof,top-3.6,m.steel,m.roof);
  shell(batch,plant,plant,top-3.6,top-3,ledge,m.roof);
  const penthouse=inset(ring,.36);
  shell(batch,penthouse,penthouse,top-3,top,m.quartz,m.roof);
  // Separate broad window groups with pale full-height returns.
  for(let i=0;i<ring.length;i++){
    const j=(i+1)%ring.length;
    const [x,z]=ring[i],[u,v]=ring[j],length=Math.hypot(u-x,v-z);
    if(length<20)continue;
    const n=Math.round(length/(hotel?10:8));
    const point=(t,h)=>[x+(u-x)*t,h,z+(v-z)*t];
    for(let k=0;k<=n;k++){
      const a=Math.max(0,k/n-.80/length),b=Math.min(1,k/n+.80/length);
      batch.quad(ledge,point(a,podium),point(b,podium),point(b,shoulder-.7),point(a,shoulder-.7));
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
  const glass=['#49596b','#314054','#8292a1','#5d6774','#aab4bd','#4c576c','#667b8b'];
  for(let row=0;row<4;row++){
    const y=row*128;
    // Sunlit concrete returns and paired punched windows. A deep lintel
    // shadow separates the glass from the pale edge of the floor above.
    for(let i=0;i<2;i++){
      const a=256*i,x=a+(i?54:18),width=i?148:220;
      rect('#eeeae0',a,y,256,128);
      rect('#b5b3ad',a,y,256,10);
      rect('#404956',x,y+18,width,77);
      for(let j=0;j<3;j++)rect(glass[(row*2+j+i)%7],x+4+j*width/3,y+29,width/3-7,62);
      rect('#a4a3a0',x-3,y+95,width+6,6);
      rect('#fffcf4',x-3,y+95,width+6,3);
    }
    // Recessed door banks under the balcony soffits.
    rect('#293442',512,y,256,128);
    for(let j=0;j<3;j++){
      const x=520+j*82;
      rect(glass[(row*3+j)%7],x,y+16,75,102);
      rect('rgba(20,30,48,.56)',x,y+16,75,32);
      rect('rgba(20,30,48,.28)',x,y+48,75,68);
    }
    // Separate rail cutouts from the shadowed glazing. Alternate the
    // solid portions of the slab parapets across each adjoining pair.
    for(const x of [768,896]){
      for(let j=0;j<12;j++)rect('#636873',x+5+j*10,y+80,3,37);
      rect('#4e5360',x,y+78,128,5);
      if(x===768)rect('#f5f2e9',x+(row%2)*64,y+82,64,33);
      rect('#99999b',x,y+111,128,6);
      rect(x===768?'#fffdf3':'#cfccc7',x,y+117,128,11);
    }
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
  return (w,a,b,lo,hi,depth,stories,tile,reverse=false,phase=0)=>{
    const left=([0,256,512,768,896][tile]+2)/1024;
    const right=left+((tile<3?256:128)-4)/1024;
    batch.quad(face,w.point(a,lo,depth),w.point(b,lo,depth),w.point(b,hi,depth),w.point(a,hi,depth));
    const [u,v]=reverse?[right,left]:[left,right],start=phase/4,end=start+stories/4;
    uv.push(u,start,v,start,v,end,u,start,v,end,u,end);
  };
}

// Two Gateway profiles immediately below the spire in the Pier 7 view.
// The open roof frame, recessed corner stacks and staggered projecting
// balconies are estimated from the fishing platform and ferry photographs.
function gatewayTower(batch,ring,base,height,wall,inset,ivory,face,slab){
  const top=base+height,roof=top-(slab?3.2:3.7);
  const stories=slab?20:23,pitch=(roof-base)/stories;
  const shade=finish('#acaeb0'),frame=finish('#525963');
  const outward=THREE.ShapeUtils.area(ring.map(([x,z])=>new THREE.Vector2(x,z)))>0?ring.slice().reverse():ring;
  batch.floor(frame,ring,roof);
  // Retain the mapped maximum heights. Step back the service floor so
  // that daylight shows through the open concrete frame on the points.
  const cap=inset(ring,slab ? .67 : .45);
  shell(batch,cap,cap,roof,top-1.5,frame,shade);
  const core=inset(ring,slab ? .31 : .36);
  shell(batch,core,core,top-1.5,slab?top:top-.85,shade,ivory);
  for(let i=0;i<outward.length;i++){
    const w=wall(outward[i],outward[(i+1)%outward.length]),len=w.length;
    // Use open perimeter frames on the point towers, a projecting
    // cornice and a set-back plant room on the long slab.
    if(slab){
      w.box(frame,0,len,roof-.86,roof-.42,-.06,1.26);
      w.box(ivory,0,len,roof-.42,roof+.09,-.08,1.56);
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
    // Read the long slabs as three groups of projecting loggias with
    // broad concrete returns. The short chamfers close the point towers.
    const long=slab && len>40;
    const bays=len<8?1:long?15:4;
    const span=len/bays,edge=slab?1.42:.68,recess=-1.35;
    const balcony=j=>long ? j%5!==2 : !slab && bays>1 && (j===0 || j===bays-1);
    for(let j=0;j<bays;){
      if(!balcony(j)){
        face(w,j*span,(j+1)*span,base,roof,0,stories,slab?1:0,false,j%4);
        j++;
        continue;
      }
      const first=j;
      while(j<bays && balcony(j)){
        face(w,j*span,(j+1)*span,base,roof,recess,stories,2,false,(j+i)%4);
        face(w,j*span,(j+1)*span,base,roof,edge,stories,slab?3:4,j%2===1);
        j++;
      }
      // A continuous cantilever behind each run of balconies. Keep
      // intermediate fins recessed so the horizontal bands wrap past them.
      const a=first*span,b=j*span;
      for(let k=first;k<=j;k++){
        const x=k*span,end=k===first || k===j,d=end?edge+.08:edge-.45;
        const pier=end && slab?ivory:shade;
        batch.quad(pier,w.point(x,base,recess),w.point(x,base,d),
          w.point(x,roof,d),w.point(x,roof,recess));
        w.panel(pier,x-.14,x+.14,base,roof,d);
      }
      for(let row=0;row<stories;row++){
        const y=base+pitch*row;
        batch.quad(frame,w.point(a,y,recess),w.point(b,y,recess),w.point(b,y,edge),w.point(a,y,edge));
      }
    }
  }
}

// From the outer deck the upper truss stands clear of the glazed
// floors. Estimate bay count and the screen height from the Pier 7 view.
function maritime(batch,ring,base,height,m,wall,inset,windows){
  const top=base+height,cap=top-1.35,head=cap-8.5;
  const upright=finish('#bbb9af'),web=finish('#646c73'),screen=finish('#383f46');
  const core=inset(ring,.96);
  windows(core,core,base,head);
  const crown=inset(ring,.99);
  shell(batch,core,crown,head-.3,head,web);
  shell(batch,crown,crown,head,cap,screen,m.roof);
  const plant=inset(ring,.68);
  shell(batch,plant,plant,cap,top,m.steel,m.roof);
  if(THREE.ShapeUtils.area(ring.map(([x,z])=>new THREE.Vector2(x,z)))>0)ring=ring.slice().reverse();
  for(let i=0;i<ring.length;i++){
    const w=wall(ring[i],ring[(i+1)%ring.length]);
    const bays=Math.round(w.length/16),pitch=w.length/bays;
    // Set the louvred roof band behind the outer frame.
    for(let k=1;k<6;k++)w.panel(web,0,w.length,head+k*1.35,head+k*1.35+.19,-.11);
    w.panel(upright,0,w.length,cap-.58,cap,.24);
    for(let j=0;j<=bays;j++){
      const x=j*pitch;
      w.panel(web,x-.47,x+.47,base,cap,.26);
      w.panel(upright,x-.46,x+.04,base,cap,.28);
      if(j<bays)w.panel(web,x+pitch*.5-.18,x+pitch*.5+.18,head,cap,.02);
    }
    for(let row=0;row<5;row++){
      const h=(head-base)/5,y=base+row*h;
      w.panel(web,0,w.length,y+h-1,y+h,.22);
      w.panel(upright,0,w.length,y+h-.33,y+h,.24);
      for(let j=0;j<bays;j++){
        const a=j*pitch+.45,b=(j+1)*pitch-.45;
        for(const [l,r] of [[a,b],[b,a]]){
          const brace=(mat,lo,hi,d)=>batch.quad(mat,w.point(l,y+lo,d),w.point(r,y+h-2.75+lo,d),
            w.point(r,y+h-2.75+hi,d),w.point(l,y+hi,d));
          const depth=l<r?.05:-.06;
          brace(web,0,1.75,depth);
          brace(upright,.66,1.75,depth+.015);
        }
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
  const towerWindows=towerElevations(batch);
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
    else if (name === 'Transamerica Pyramid') pyramid(batch, ring, base,h,m,inset,towerWindows);
    else if (name==='Hilton San Francisco Financial District' ||
        (!name && points[0][0]===-1044.8 && points[0][1]===458.7)) {
      pierSevenBackdrop(batch,ring,base,h,!!name,m,inset,pierWindows);
    }
    else if (name === 'One Maritime Plaza') maritime(batch,ring,base,h,m,wall,inset,towerWindows);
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
