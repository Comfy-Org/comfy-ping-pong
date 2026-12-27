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
  rect('#fffaf1',0,0,384,1024);
  rect('#292a2d',384,0,640,1024);
  for(let row=0;row<44;row++){
    const y=28+22*row;
    // From the outer platform the light quartz webs separate banks
    // of narrow punched lights even high up the taper. Set the heads
    // in shadow and leave a solid margin at each raking corner.
    const margin=10+Math.round((43-row)*130/44);
    rect('#e0dcd4',margin,y,384-2*margin,2);
    const bays=Math.floor((384-2*margin)/14);
    for(let j=0;j<bays;j++){
      const x=192+(j-bays/2)*14;
      rect('#bdbab5',x,y+2,12,12);
      rect('#283139',x+1,y+2,10,11);
      rect(panes[(j*3+row)%5],x+2,y+4,9,9);
      rect('#8e979e',x+2,y+12,9,1);
    }
  }
  // Six storeys to each large steel cross. Keep the dark bronze
  // spandrels and reflected window banks in the same filtered tile.
  const bronze=['#3a3637','#414147','#4c5058','#2b3038','#363c45'];
  for(let row=0;row<24;row++){
    const y=12+row*1000/24;
    for(let j=0;j<36;j++){
      const x=400+j*17;
      rect(bronze[(Math.floor(j/3)*7+row+(j^row)%2)%5],x,y+3,16,31);
      rect('#696361',x,y+3,1,31);
      if((j*17+row*23)%37<2)rect('#9a8970',x,y+11,16,20);
    }
    rect('#201f24',399,y,612,5);
    rect('#5f5955',399,y+34,612,1);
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

// Paired, deeply shaded lights between continuous pale piers. Keep
// the relief in the mipmapped repeat at this distance. Each elevation
// starts and ends on a full pier, including the short hotel returns.
function pierSevenWindows(batch) {
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const rect=(colour,x,y,w,h)=>{
    ctx.fillStyle=colour;
    ctx.fillRect(x,y,w,h);
  };
  rect('#f6f2ea',0,0,256,512);
  const panes=['#435163','#364356','#516073','#374152','#596578'];
  for(let col=0;col<3;col++){
    const x=23+col*72;
    rect('#dedad0',x-5,0,62,512);
    rect('#555457',x+3,0,50,512);
    rect('#fffdf5',x+57,0,5,512);
    for(let row=0;row<8;row++){
      const y=row*64;
      rect('#938f87',x+3,y,50,13);
      rect('#242933',x+3,y+13,50,46);
      for(let j=0;j<2;j++)
        rect(panes[(row*3+col+j)%5],x+6+j*23,y+19,21,38);
      rect('#d4d1c6',x,y+59,56,5);
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  const material=finish('#ffffff');
  material.map=material.emissiveMap=map;
  material.emissive.set('#a8adb5');
  const uv=[];
  batch.surfaceUVs.set(material,uv);
  return (ring,y,top,stories,width)=>{
    for(let i=0;i<ring.length;i++){
      const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length];
      const w=Math.max(1,Math.round(Math.hypot(u-x,v-z)/width)),h=stories/8;
      batch.quad(material,[x,y,z],[u,y,v],[u,top,v],[x,top,z]);
      uv.push(0,0,w,0,w,h,0,0,w,h,0,h);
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
  const dark=finish('#424957'),light=finish('#c4c6c4');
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
    // The exposed shaft rises cleanly through the sloping wall,
    // ending in a shadowed step below the metal crown. Side returns
    // are in shade in the landward Pier Fishing photograph. Estimate
    // the projection and width from the adjacent window modules.
    const plan=(reach,half)=>[[5,-half],[reach,-half],[reach,half],[5,half]].map(([u,v]) =>
      [cx + side*u*ux - v*uz, cz + side*u*uz + v*ux]);
    const shaft=plan(14.4,4.12),lip=plan(14.78,4.38);
    const ledge=shoulder-2.5;
    // Start inside the taper. The intersection supplies the sloping
    // bottom of the returns without a horizontal shelf in the glass.
    const foot=base+84;
    for(const i of [0,1,2]){
      const [x,z]=shaft[i],[a,b]=shaft[i+1];
      batch.quad(i===1?quartz:band,[x,foot,z],[a,foot,b],[a,ledge,b],[x,ledge,z]);
    }
    shell(batch,shaft,lip,ledge,ledge+.55,seam);
    shell(batch,lip,lip,ledge+.55,shoulder-.83,quartz,m.aluminum);
    const step=plan(13.95,3.84);
    shell(batch,step,step,shoulder-.83,shoulder-.3,band,m.steel);
  }
}

// The Vines and Pier Fishing views separate the pale elevations just
// north of the Pyramid. Retain both mapped heights and the hotel's
// irregular base. The upper setbacks and plant silhouettes are estimates.
function pierSevenBackdrop(batch,ring,base,height,hotel,m,inset,windows){
  const top=base+height,podium=base+12,roof=top-(hotel?11:7);
  const ledge=finish('#dedbd3'),shade=finish('#696b6a');
  shell(batch,ring,ring,base-4,podium,m.housing,m.roof);
  // The hotel broadens at its inland end. Set back the entire upper
  // slab from the podium and leave the service returns below its roof.
  const slab=hotel ? [ring[0],ring[1],ring[9],ring[10]] : ring;
  const core=inset(slab,.98),upper=inset(slab,hotel ? .76 : .88);
  const shoulder=roof-(hotel?15:9);
  const width=hotel?10:8;
  windows(core,podium,shoulder-1.5,hotel?19:18,width);
  shell(batch,core,core,shoulder-1.5,shoulder-.8,shade);
  shell(batch,core,slab,shoulder-.8,shoulder-.6,shade);
  shell(batch,slab,slab,shoulder-.6,shoulder,ledge,m.roof);
  windows(upper,shoulder,roof-1,hotel?4:2,width);
  const coping=inset(slab,hotel ? .79 : .91);
  shell(batch,upper,coping,roof-1,roof-.8,shade);
  shell(batch,coping,coping,roof-.8,roof,ledge,m.roof);

  // Two unequal roof volumes, aligned to the local facade axes. Use
  // the four surveyed corners so the skew carries up to the parapets.
  const point=(s,t)=>upper[0].map((_,i)=>THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(upper[0][i],upper[1][i],s),
    THREE.MathUtils.lerp(upper[3][i],upper[2][i],s),t));
  function room(a,b,c,d,h,mat){
    const outline=[point(a,c),point(b,c),point(b,d),point(a,d)];
    const screen=inset(outline,.92);
    shell(batch,outline,outline,roof,h-2,mat,m.roof);
    shell(batch,screen,screen,h-2,h-.65,shade);
    shell(batch,screen,screen,h-.65,h,m.sunlit,m.roof);
  }
  if(hotel){
    room(.09,.32,.46,.89,top,ledge);
    room(.34,.51,.53,.84,top-3,m.quartz);
    room(.54,.94,.12,.84,top-4,m.quartz);
  }else{
    room(.08,.37,.13,.77,top,m.quartz);
    room(.39,.90,.32,.83,top-2.5,ledge);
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
    // Pale concrete spines read continuously between balcony stacks.
    // Pair a broad room window with a smaller punched opening, using
    // narrower lights on the long slab buildings.
    for(let i=0;i<2;i++){
      const a=256*i;
      rect(['#e6e3dd','#dddcd9','#e7e5e1','#dfddd5'][row],a,y,256,128);
      rect('#b5b3ad',a,y,256,8);
      rect('#fffaf1',a,y+123,256,5);
      for(const [offset,width] of i ? [[36,48],[158,48]] : [[18,122],[168,62]]){
        const x=a+offset;
        rect('#4a4c56',x,y+23,width,67);
        rect(glass[(row*2+i+offset)%7],x+4,y+33,width-8,53);
        if(width>80)rect('#dedad2',x+width/2,y+23,5,67);
        rect('#a4a3a0',x-3,y+90,width+6,5);
        rect('#fffcf4',x-3,y+90,width+6,2);
      }
    }
    // Recessed door banks under the balcony soffits.
    rect('#293442',512,y,256,128);
    for(let j=0;j<3;j++){
      const x=520+j*82;
      rect(glass[(row*3+j)%7],x,y+16,75,102);
      rect('rgba(20,30,48,.56)',x,y+16,75,32);
      rect('rgba(20,30,48,.16)',x,y+48,75,68);
    }
    // Separate rail cutouts from the shadowed glazing. Alternate the
    // solid portions of the slab parapets across each adjoining pair.
    for(const x of [768,896]){
      for(let j=0;j<12;j++)rect('#636873',x+5+j*10,y+80,3,37);
      rect('#4e5360',x,y+78,128,5);
      if(x===768){
        rect('#efede6',x+(row%2)*53,y+80,75,36);
        rect('#cccac4',x+1,y+9,10,104);
      }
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
  const cap=inset(ring,slab ? .75 : .45);
  shell(batch,cap,cap,roof,top-1.5,frame,shade);
  const core=inset(ring,slab ? .31 : .36);
  shell(batch,core,core,top-1.5,slab?top:top-.85,shade,ivory);

  // Mitre the folded roof bands around the chamfered corners. Each
  // vertex moves along the bisector of the adjacent wall normals.
  const sides=outward.map((a,i)=>wall(a,outward[(i+1)%outward.length]));
  const corners=sides.map((w,i)=>{
    const prev=sides[(i+sides.length-1)%sides.length];
    const scale=1/(1+prev.tx*w.tx+prev.tz*w.tz);
    return [-(prev.tz+w.tz)*scale,(prev.tx+w.tx)*scale];
  });
  const offset=d=>outward.map(([x,z],i)=>[x+d*corners[i][0],z+d*corners[i][1]]);
  const ledge=(mat,lo,hi,back,front)=>{
    const inner=offset(back),outer=offset(front);
    shell(batch,inner,outer,lo,lo,mat);
    shell(batch,outer,outer,lo,hi,mat);
    shell(batch,outer,inner,hi,hi,mat);
    shell(batch,inner,inner,hi,lo,mat);
  };
  if(slab){
    ledge(frame,roof-.70,roof-.32,-.06,1.26);
    ledge(ivory,roof-.32,roof+.09,-.08,1.56);
  }else{
    ledge(frame,roof-.18,roof+.2,-.35,.31);
    ledge(frame,top-.55,top,-.4,.31);
  }
  for(const [i,w] of sides.entries()){
    const len=w.length;
    if(!slab){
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
    // In the One Maritime Plaza aerial, four narrow balconies make a
    // stack, with a broader wall of paired lights separating the groups.
    const bays=len<8 ? 1 : long ? 21 : slab ? 6 : 4;
    const span=len/bays,edge=slab ? 1.42 : 1.06,recess=slab ? -.62 : -1.08;
    const balcony=j=>long ? j%7>=1 && j%7<=4 : !slab && bays>1 && (j===0 || j===bays-1);
    for(let j=0;j<bays;){
      if(!balcony(j)){
        face(w,j*span,(j+1)*span,base,roof,0,stories,slab?1:0,j%2===1,j%4);
        j++;
        continue;
      }
      const first=j;
      while(j<bays && balcony(j)){
        face(w,j*span,(j+1)*span,base,roof,recess,stories,2,false,(j+i)%4);
        face(w,j*span,(j+1)*span,base,roof,edge,stories,slab?3:4,false,i%4);
        j++;
      }
      // A continuous cantilever behind each run of balconies. Keep
      // intermediate fins recessed so the horizontal bands wrap past them.
      const a=first*span,b=j*span;
      for(let k=first;k<=j;k++){
        const x=k*span,end=k===first || k===j,d=end ? edge-.22 : .08;
        const pier=end && slab?ivory:shade;
        batch.quad(pier,w.point(x,base,recess),w.point(x,base,d),
          w.point(x,roof,d),w.point(x,roof,recess));
        if(end)w.panel(pier,x-.14,x+.14,base,roof,d);
      }
      for(let row=0;row<stories;row++){
        const y=base+pitch*row;
        batch.quad(frame,w.point(a,y,recess),w.point(b,y,recess),w.point(b,y,edge),w.point(a,y,edge));
      }
    }
  }
}

// The One Maritime Plaza aerial and the view inland along Pier 7 show
// four tiers of exposed crosses, two across the end and four on the long
// elevation. The service block and depths of the steel are estimates.
function maritime(batch,ring,base,height,m,wall,inset,windows){
  const top=base+height,cap=top-3.6,head=cap-7.2,foot=base+4.2;
  const upright=finish('#c4bcb0'),web=finish('#504c4b'),screen=finish('#242327');
  const core=inset(ring,.94),crown=inset(ring,.965);
  shell(batch,core,core,base,foot,screen);
  windows(core,core,foot,head);
  shell(batch,core,crown,head-.3,head,web);
  shell(batch,crown,crown,head,cap,screen,m.roof);
  // Shallow rectangular equipment room, with a clear strip of roof on
  // every side. Keep the survey maximum on the recessed cap.
  const plant=inset(ring,.65);
  shell(batch,plant,plant,cap,top,m.quartz,m.roof);
  if(THREE.ShapeUtils.area(ring.map(([x,z])=>new THREE.Vector2(x,z)))>0)ring=ring.slice().reverse();
  for(let i=0;i<ring.length;i++){
    const w=wall(ring[i],ring[(i+1)%ring.length]);
    const bays=Math.round(w.length/16),pitch=w.length/bays,back=bays===2 ? -2 : -1;
    for(let k=1;k<6;k++)w.panel(web,0,w.length,head+k*1.16,head+k*1.16+.18,-.35);
    w.panel(upright,0,w.length,cap-.48,cap,.24);
    for(let j=0;j<=bays;j++){
      const x=j*pitch;
      w.panel(web,x-.57,x+.57,base,cap,.26);
      w.panel(upright,x-.56,x-.16,base,cap,.28);
      // Box the posts back into the curtain wall. The short face has
      // twice the glass setback of the long one.
      for(const u of [x-.57,x+.57])
        batch.quad(web,w.point(u,base,back),w.point(u,base,.26),w.point(u,cap,.26),w.point(u,cap,back));
      if(j<bays)w.panel(web,x+pitch*.5-.18,x+pitch*.5+.18,foot,cap,.02);
    }
    // Full-depth belt girders and recessed glazing. Give each diagonal
    // a narrow lit flange over a much darker web, especially from the bay.
    const tier=(head-foot)/4;
    for(let row=0;row<=4;row++){
      const y=foot+row*tier;
      w.panel(web,0,w.length,y-.57,y+.57,.22);
      w.panel(upright,0,w.length,y+.33,y+.57,.24);
      batch.quad(web,w.point(0,y-.57,back),w.point(w.length,y-.57,back),
        w.point(w.length,y-.57,.22),w.point(0,y-.57,.22));
      if(row===4)break;
      for(let j=0;j<bays;j++){
        const a=j*pitch+.3,b=(j+1)*pitch-.3;
        for(const [l,r] of [[a,b],[b,a]]){
          const brace=(mat,lo,hi,d)=>batch.quad(mat,w.point(l,y+lo,d),w.point(r,y+tier-1.1+lo,d),
            w.point(r,y+tier-1.1+hi,d),w.point(l,y+hi,d));
          const depth=l<r ? .08 : -.09;
          brace(web,-.35,1.45,depth);
          brace(upright,.86,1.45,depth+.015);
          batch.quad(web,w.point(l,y-.35,depth),w.point(r,y+tier-1.45,depth),
            w.point(r,y+tier-1.45,depth-.55),w.point(l,y-.35,depth-.55));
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
