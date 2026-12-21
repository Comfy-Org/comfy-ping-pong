import * as THREE from 'three';
import {beam,turned} from './WaterfrontFixtures.js';

// Pier 29's truck entrances and roof section follow the ARG historical resources
// report (SF Planning, 2011, pp. 14–16). Eave, ridge and monitor heights are
// fitted to the April 2022 Pier 27 crossing panorama. Distances are metres.
export const freightEdge = [[-1156.48,31.86],[-1184.17,174.54]];
const eave = 6.86;
const roofProfile = [[-7,eave],[0,eave],[9.65,10.3],[19.3,eave],
  [24.85,10.85],[30.4,eave],[40,10.3],[49.6,eave],[52,eave]];

export function shedMaterials(solid) {
  function finish(color, bounce, intensity) {
    const material = solid(color);
    material.emissive.set(bounce);
    material.emissiveIntensity = intensity;
    return material;
  }
  const concrete = finish('#dfceb0','#ddc9a8',.62);
  const grain = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(1/11,1/5.5);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.anisotropy = 8;
  concrete.map = concrete.emissiveMap = grain;
  concrete.userData.wallTiling = true;
  // Filter the corrugated steel in the distance. A common vertical
  // repeat replaces dozens of nearly coplanar strips per door.
  const ribs=document.createElement('canvas');
  ribs.width=8; ribs.height=32;
  const ctx=ribs.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,32);
  for(const [t,color] of [[0,'#686868'],[.1,'#bbbbbb'],[.18,'#ffffff'],[.84,'#eaeaea'],[1,'#969696']])
    gradient.addColorStop(t,color);
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,8,32);
  const roll=new THREE.CanvasTexture(ribs);
  roll.wrapS=roll.wrapT=THREE.RepeatWrapping;
  roll.colorSpace=THREE.SRGBColorSpace;
  roll.repeat.set(1,1/.146);
  const shutter=finish('#aea997','#ada58e',.61);
  shutter.map=shutter.emissiveMap=roll;
  shutter.userData.wallTiling=true;
  const darkDoor=shutter.clone();
  darkDoor.color.set('#585950');
  darkDoor.emissive.set('#494c48');
  return { concrete, shutter, darkDoor, cornice: finish('#dbccaf','#c3ae8e',.55), reveal: solid('#554e43'),
    slat: finish('#827c68','#a09681',.50),
    frame: finish('#959483','#a89c89',.50), sash: finish('#f4f1e5','#edece4',.80),
    roof: finish('#cfc5b5','#d0c4a9',.48), cap: finish('#c0b8a5','#c6bca5',.71) };
}

function entrance(w, batch, m, glass, x, width, glazed, door, repaired) {
  const left = x - width / 2, right = x + width / 2;
  const head = 5.54, clip = .30, sill = .10, back = -.30, front = .09;
  // Pale cement repairs surround the wider truck bays. Both types
  // retain clipped shoulders in the garden crossing view.
  if(repaired){
    for(const a of [left-.24,right])w.panel(m.cap,a,a+.24,sill,head+.24,.11);
    w.panel(m.cap,left,right,head,head+.24,.11);
  }
  const corners = [[left,sill],[left,head-clip],[left+clip,head],
      [right-clip,head],[right,head-clip],[right,sill]];
  for (let i=1; i<corners.length; i++) {
    const a = corners[i-1], b = corners[i];
    batch.quad(m.reveal, w.point(...a,front), w.point(...b,front),
      w.point(...b,back), w.point(...a,back));
  }
  for (const [edge,inset] of [[left,clip],[right,-clip]]) {
    batch.triangle(repaired?m.cap:m.concrete, w.point(edge,head-clip,front),
      w.point(edge,head,front), w.point(edge+inset,head,front));
  }
  // The barrel and runners sit in shadow just inside the opening.
  w.box(m.slat,left,right,.022,sill,back-.04,front+.03);
  w.panel(door,left,right,sill,head,back);
  for(const u of [left,right-.09]) w.panel(m.reveal,u,u+.09,sill,head-clip,back+.04);
  w.panel(m.reveal,left+clip,right-clip,head-.18,head,back+.04);
  w.panel(m.slat,left,right,sill,sill+.13,back+.04);
  const glassHead = 2.59;
  if (!glazed) return;
  w.box(m.sash,left+.05,right-.05,sill,glassHead,back,back+.07);
  const pitch = (width-.20)/4;
  for (let i=0; i<4; i++) {
    const a = left+.10+i*pitch, span = [a+.055,a+pitch-.055];
    glass.addPanel(w,span,[.18,2.16],{columns:[i,i+1],rows:[0,1],depth:back+.081,filter:[.82,.81,.69]});
    if (i===1 || i===2) {
      const handle=i===1 ? span[1]-.09 : span[0]+.09;
      w.box(m.sash,handle-.022,handle+.022,.79,1.29,back+.09,back+.145);
    }
    glass.addPanel(w,span,[2.23,2.51],{columns:[i,i+1],rows:[1,2],depth:back+.081,filter:[.74,.77,.73]});
  }
}

function windowPanel(w, m, glass, centre, column, offset=0, slip=false) {
  // The report measures the wired-glass lights at 12 by 18 inches.
  // The slip lights are taller and narrower than the courtyard run.
  const cols=slip?7:9, rows=slip?5:4;
  const left=centre-cols*.159, right=centre+cols*.159, sill=slip?3.18:3.64, head=5.49;
  w.box(m.frame,left-.05,right+.05,sill-.06,head+.05,offset+.09,offset+.13);
  glass.addPanel(w,[left,right],[sill,head],{
    columns:[column,column+cols],rows:[0,rows],filter:slip?[.82,.91,.94]:[1.72,1.62,1.38],depth:offset+.142
  });
  for (let i=1; i<cols; i++) {
    const u=left+i*(right-left)/cols;
    w.panel(m.frame,u-.014,u+.014,sill,head,offset+.153);
  }
  for (let j=1; j<rows; j++) {
    const y=sill+j*(head-sill)/rows;
    w.panel(m.frame,left,right,y-.014,y+.014,offset+.153);
  }
  if (!offset) w.box(m.cornice,left-.09,right+.09,sill-.11,sill-.05,.09,.21);
}

export function freightWall(batch, w, m, glass, side) {
  const mainRun=side==='court', slip=side==='slip';
  if (slip) {
    // In the north-wall photograph the cast wall is much cooler than
    // the sunlit return. Retain the same concrete texture and scale.
    const concrete=m.concrete.clone();
    concrete.color.set('#a5a398');
    concrete.emissive.set('#87867b');
    m={...m,concrete,cornice:m.frame};
  }
  // For the north elevation (ARG p.16) and rear hall estimate the
  // pitch from the opposite wall and fit bays to the mapped lengths.
  const count=Math.max(2,Math.round(w.length/14.7));
  const centres = mainRun ? [10.7,26.5,38.9,52.6,64.5,80.0,96.2,110.4,124.6,138.8]
    : Array.from({length:count},(_,i)=>w.length*(i+.5)/count);
  w.box(m.concrete,0,w.length,5.54,eave,-.32,.09);
  w.panel(m.reveal,0,w.length,eave-.37,eave-.26,.103);
  w.box(m.cornice,0,w.length,eave-.26,eave-.16,-.12,.23);
  w.box(m.concrete,0,w.length,eave-.11,eave+.02,-.12,.27);
  for (let bay=0; bay<centres.length; bay++) {
    const x=centres[bay], glazed=mainRun && [1,3,5,7].includes(bay);
    const start=bay===0 ? 0 : (centres[bay-1]+x)/2;
    const end=bay===centres.length-1 ? w.length : (centres[bay+1]+x)/2;
    // The original 16-foot openings and the widened bays coexist on this wall.
    const repaired=glazed || (slip && [2,7,10].includes(bay));
    const width=repaired ? 5.85 : 4.88;
    for (const [a,b] of [[start,x-width/2],[x+width/2,end]]) {
      const centre=(a+b)/2;
      // Cast jambs around an actual opening. Keep the steel sash
      // behind the concrete plane on both long sides.
      const half=(slip?7:9)*.159+.05, sill=slip?3.12:3.58;
      const l=centre-half,r=centre+half;
      w.box(m.concrete,a,b,.055,sill,-.32,.09);
      w.box(m.concrete,a,l,sill,5.54,-.32,.09);
      w.box(m.concrete,r,b,sill,5.54,-.32,.09);
      windowPanel(w,m,glass,centre,Math.round(centre*9),-.35,slip);
      w.box(m.cornice,l-.1,r+.1,sill-.11,sill,-.32,.24);
      w.box(m.cornice,a+.27,b-.27,.10,.36,.09,.32);
    }
    entrance(w,batch,m,glass,x,width,glazed,slip ? m.darkDoor : m.shutter,repaired);
    if (mainRun && bay===2) {
      const edge=x+width/2-.22;
      w.box(m.sash,edge-1.10,edge,.10,2.28,-.31,-.20);
      w.panel(m.shutter,edge-1.02,edge-.08,.14,2.20,-.19);
      w.panel(m.reveal,edge-.94,edge-.83,1.02,1.07,-.18);
    }
    if (!slip && bay%3===1) {
      const u=(x+width/2+end)/2;
      beam(batch,m.frame,w.point(u,eave-.12,.18),w.point(u,eave+.28,.63),.065);
      w.box(m.frame,u-.25,u+.25,eave+.24,eave+.43,.52,.86);
      w.panel(m.sash,u-.21,u+.21,eave+.26,eave+.38,.868);
    }
    for (const u of [x-width/2-.35,x+width/2+.35]) {
      w.box(m.concrete,u-.085,u+.085,.055,.75,.43,.60);
    }
  }
}

// In shed coordinates u runs out along the quay and d across the pitches.
// Cut in both directions so different roof finishes meet without overlays.
function clip(ring, axis, edge, sign) {
  const result=[];
  for (let i=0; i<ring.length; i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    if (sign*(a[axis]-edge)>=0) result.push(a);
    if ((a[axis]-edge)*(b[axis]-edge)<0) {
      const t=(edge-a[axis])/(b[axis]-a[axis]);
      result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  return result;
}

// The corrugations drain across the pitches. Mipmaps blend the fine ribs
// into broad seams in the view from the garden crossing.
function roofSheets(w,base) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<512;i++){
    const value=Math.round(237+9*Math.cos(i*Math.PI/4)+6*Math.sin(Math.floor(i/64)*5));
    ctx.fillStyle=`rgb(${value},${value},${value})`;
    ctx.fillRect(i,0,1,256);
  }
  ctx.fillStyle='rgba(68,64,55,.25)';
  for(let i=0;i<512;i+=64)ctx.fillRect(i,0,2,256);
  ctx.fillRect(0,0,512,3);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.rotation=Math.atan2(-w.tz,w.tx);
  map.repeat.set(1/7.32,1/3.66);
  map.anisotropy=4;
  base.map=base.emissiveMap=map;
  base.userData.groundTiling=true;
  const green=base.clone();
  green.color.set('#637975');
  green.emissive.set('#516963');
  return green;
}

export function freightRoof(batch,w,ring,m) {
  const across=(x,z)=>(x-w.origin[0])*w.tz-(z-w.origin[1])*w.tx;
  const frame=ring.map(([x,z])=>[
    (x-w.origin[0])*w.tx+(z-w.origin[1])*w.tz,across(x,z)
  ]);
  // Esri World Imagery, aligned to the long wall. The replacement
  // section ends at the second monitor. The south pitch stops short
  // of the clipped corner, leaving a lower, dark service roof.
  const green=roofSheets(w,m.roof);
  const change=35.2, cut=164.5, valley=19.3;
  const north=green.clone();
  north.color.set('#77746d');
  north.emissive.set('#7c776d');
  const ends=[clip(frame,0,change,-1),clip(frame,0,change,1)];
  const low=clip(clip(ends[1],0,cut,1),1,valley,-1);
  const footprint=points=>points.map(([u,d])=>{
    const [x,,z]=w.point(u,0,-d);
    return [x,z];
  });
  batch.floor(m.frame,footprint(low),eave);
  for(let i=1;i<roofProfile.length;i++){
    const [lo,h0]=roofProfile[i-1], [hi,h1]=roofProfile[i];
    const height=d=>h0+(h1-h0)*(d-lo)/(hi-lo);
    for(const [j,section] of ends.entries()){
      const outline=hi<=valley ? clip(section,0,cut,-1) : section;
      const strip=clip(clip(outline,1,lo,1),1,hi,-1);
      if(strip.length<3)continue;
      // The outer strip of the slip pitch is dark sheet metal,
      // interrupted by two lighter patches in the aligned aerial.
      const material=j===0?green:m.roof;
      const surface=(x,z)=>height(across(x,z));
      if(j===1 && lo===40) {
        const breaks=[change,92,103,150,173,192];
        for(let k=1;k<breaks.length;k++) {
          const part=clip(clip(strip,0,breaks[k-1],1),0,breaks[k],-1);
          if(part.length>=3) batch.floor(k%2?north:material,footprint(part),surface);
        }
      } else batch.floor(material,footprint(strip),surface);
      for(let k=0;k<strip.length;k++){
        const [u,d]=strip[k],[v,f]=strip[(k+1)%strip.length];
        if(Math.abs(d-f)<.001 || (Math.abs(u-change)<.001 && Math.abs(v-change)<.001))continue;
        if(height(d)<=eave && height(f)<=eave)continue;
        const a=w.point(u,height(d),-d),b=w.point(v,height(f),-f);
        batch.quad(m.concrete,a,b,w.point(v,eave,-f),w.point(u,eave,-d));
        beam(batch,m.cap,a,b,.16);
      }
    }
  }

  // Eight shallow gabled monitors with a darker band of clerestory
  // glass. The inner pair share the green standing-seam finish.
  for(const u of [-12.2,14.5,41.4,68.8,96.4,123.7,151.4,178.8]){
    const half=5.35, radius=5.42, ridge=12.21, lip=11.16, d=24.85;
    const skin=u<change?green:m.roof;
    w.box(m.frame,u-half,u+half,eave,lip,-d-radius,-d+radius);
    for(const side of [-1,1]){
      const edge=-d+side*radius;
      w.panel(m.reveal,u-half,u+half,9.18,lip-.18,edge+side*.025);
      w.panel(m.cap,u-half,u+half,lip-.18,lip,edge+side*.04);
      for(let k=0;k<=8;k++){
        const post=u-half+k*half/4;
        w.panel(m.cap,post-.055,post+.055,9.15,lip-.15,edge+side*.06);
      }
      batch.quad(skin,w.point(u-half-.15,ridge,-d),w.point(u+half+.15,ridge,-d),
        w.point(u+half+.15,lip,edge+side*.18),w.point(u-half-.15,lip,edge+side*.18));
    }
    for(const sign of [-1,1]){
      const end=u+sign*half;
      batch.triangle(m.cap,w.point(end,lip,-d-radius),w.point(end,ridge,-d),w.point(end,lip,-d+radius));
      const face=(mat,a,b,y,h)=>{
        const p=(x,t)=>w.point(end+sign*.04,t,x-d);
        batch.quad(mat,p(a,y),p(b,y),p(b,h),p(a,h));
      };
      // Return the clerestory around the gable above the roof slopes.
      for(let j=-4;j<4;j++){
        const a=j*1.3;
        const bottom=10.94-Math.min(Math.abs(j),Math.abs(j+1))*.86;
        face(m.reveal,a+.05,a+1.25,bottom,lip-.06);
      }
    }
  }
}

// The vehicle court is outside the public walk. Distances here run out
// from the first straight bay, positive across the apron toward Pier 27.
// The curb, diagonal paint and turnaround follow the overhead photograph.
// Return grades and the height of the loading edge are estimates.
export function freightApron(batch,w,road,concrete,paint,edge) {
  const point=(u,d)=>{
    const [x,,z]=w.point(u,0,d);
    return [x,z];
  };
  const fill=(mat,ring,height)=>batch.floor(mat,ring.map(([u,d])=>point(u,d)),height);
  // Close the gap between the two surveyed aprons under the clipped end.
  // The slab terminates at the existing end wall and has no walk surface.
  fill(concrete,[[138,-2],[169,-2],[191,-16],[191,9],[139,44]],.031);
  // The street wing and the first angled bay sit inboard of the long run.
  fill(concrete,[[-41,-6.4],[-18,-6.4],[.5,-.4],[.5,10],[-41,10]],.043);
  // The drive descends behind the raised crossing. Tuck the high edge
  // under the existing island, with no change to its collision surface.
  const join=[[-25,13],[-21,10.89],[-18,9.3],[-12,7.7],[-6,6.9]];
  const grade=(x,z)=>{
    const u=(x-w.origin[0])*w.tx+(z-w.origin[1])*w.tz;
    return .088+.80*Math.max(0,Math.min(1,(-6-u)/15));
  };
  for(let i=1;i<join.length;i++){
    const [a,b]=join[i-1], [c,d]=join[i];
    fill(road,[[a,b],[c,d],[c,26],[a,26]],grade);
    const shoulder=u=>w.point(u,.046,6.42);
    batch.quad(concrete,shoulder(a),shoulder(c),
      w.point(c,grade(...point(c,d)),d),w.point(a,grade(...point(a,b)),b));
  }
  // Blend into the street grade underneath the existing pedestrian
  // approach. Its marked walking strip has an independent height.
  const crest=grade(...point(-25,13));
  const start=w.point(-41,.06,13), end=w.point(-25,crest,13);
  batch.quad(concrete,w.point(-41,.046,6.42),w.point(-25,.046,6.42),end,start);
  batch.quad(road,start,end,w.point(-25,crest,26),w.point(-41,.06,26));
  // Follow the inside of the turning lane around to the terminal
  // parking surface. Keep the painted stalls on asphalt all the way
  // to the kerb instead of ending the roadway under the stripes.
  fill(road,[[-6,6.9],[139,6.9],[151,6.6],[166,6.1],[183,-7.3],
    [187,7.5],[153,30],[129,30],[119,23],[4,23],[-6,26]],.088);

  const stripe=(mat,a,b,width,h)=>batch.strip(mat,[point(...a),point(...b)],width,h);
  // Carry the clipped curb around the transfer corner. Keep the
  // final curb parallel to the diagonal wall as it turns toward the bay.
  const lip=[[-6,6.9],[139,6.9],[151,6.6],[166,6.1],[183,-7.3]];
  for(let i=1;i<lip.length;i++){
    const [a,b]=lip[i-1], [c,d]=lip[i];
    // The loading slab slopes from the sill to a continuous raised
    // curb. The turn tapers into the cutback at the last door.
    const inset=(u,v)=>u<151 ? -.35 : v-6.95;
    batch.quad(concrete,w.point(a,.094,inset(a,b)),w.point(c,.094,inset(c,d)),
      w.point(c,.165,d),w.point(a,.165,b));
    batch.quad(edge,w.point(a,.035,b),w.point(c,.035,d),w.point(c,.165,d),w.point(a,.165,b));
    stripe(concrete,lip[i-1],lip[i],.31,.165);
  }
  // Join the slab to the angled shoulder below the existing crossing.
  batch.quad(concrete,w.point(-18,.047,-3.2),w.point(-6,.094,-.35),
    w.point(-6,.165,6.9),w.point(-18,.047,6.42));
  // The diagonal paint fans out with the approach instead of
  // abruptly ending at the level part of the delivery lane.
  const paintPoint=(u,d)=>w.point(u,grade(...point(u,d))+.018,d);
  for(let i=1;i<join.length;i++){
    const [a,b]=join[i-1],[c,d]=join[i];
    const width=1.8;
    batch.quad(paint,paintPoint(a,b+width),paintPoint(c,d+width),
      paintPoint(c,d+width+.13),paintPoint(a,b+width+.13));
    for(let j=0;j<3;j++){
      const t=j/3,u=a+(c-a)*t,v=b+(d-b)*t;
      batch.quad(paint,paintPoint(u,v+.12),paintPoint(u+.14,v+.12),
        paintPoint(u+1.17,v+1.35),paintPoint(u+1.03,v+1.35));
    }
  }
  for(let u=1;u<134;u+=6.3)stripe(paint,[u,9.65],[u+2.7,9.65],.12,.107);
  // The two arcs share a centre at the end of the parking rows.
  for(const radius of [7.4,10.8]){
    let last=[133,22-radius];
    stripe(paint,[5,22-radius],last,.12,.114);
    for(let j=1;j<=16;j++){
      const t=j*Math.PI/32;
      const next=[133+radius*Math.sin(t),22-radius*Math.cos(t)];
      stripe(paint,last,next,.12,.114);
      last=next;
    }
  }
  // The aerial shows two short tapered islands and a longer return
  // beside the loading lane. No collision surface in the service yard.
  for(const [a,b] of [[12,35],[51,72],[92,115]]){
    const island=[[a,17.4],[a+1,16.5],[b,16.5],[b+.65,17.45],[b-2.65,19.8],
      [b-3.3,19.8],[b-2,18.1],[a+1.4,18.1],[a+1.4,21.6],[a,21.6]];
    fill(concrete,island,.239);
    for(let i=0;i<island.length;i++){
      const from=island[i],to=island[(i+1)%island.length];
      const p=([u,d],h)=>w.point(u,h,d);
      batch.quad(edge,p(from,.088),p(to,.088),p(to,.239),p(from,.239));
      stripe(paint,from,to,.12,.246);
    }
    for(let u=a+1.55;u<b-3.2;u+=2.9)stripe(paint,[u,18.2],[u,22.9],.085,.114);
  }
}

// In the angled service bay the upper lights and low band continue
// round the corner. Their spacing is inferred from the adjoining run.
export function freightReturn(w,m,glass) {
  w.box(m.concrete,0,w.length,.035,eave,-.32,.09);
  w.box(m.cornice,0,w.length,.08,.36,.09,.31);
  w.panel(m.cornice,0,w.length,2.76,2.84,.11);
  w.panel(m.reveal,0,w.length,eave-.37,eave-.26,.103);
  w.box(m.cornice,0,w.length,eave-.26,eave-.16,-.12,.23);
  for(let j=0;j<4;j++)windowPanel(w,m,glass,w.length*(j+.5)/4,10*j);
}

// Recess the closure below the low, steel-framed roof at the cutback.
// Dimensions of the shaded panels and posts are estimated.
export function freightCutback(w,m) {
  const n=Math.max(1,Math.round(w.length/5));
  w.box(m.concrete,0,w.length,.025,.65,-1.32,.05);
  w.box(m.reveal,0,w.length,.65,eave-.34,-1.42,-1.26);
  w.box(m.cap,0,w.length,eave-.34,eave,-1.44,.15);
  for(let i=0;i<=n;i++){
    const u=w.length*i/n;
    if(i<n){
      const next=w.length*(i+1)/n;
      if (i%3===1) {
        w.panel(m.darkDoor,u+.12,next-.12,.68,5.78,-1.21);
        w.panel(m.frame,u+.12,next-.12,5.78,6.04,-1.19);
      } else {
        w.panel(m.slat,u+.12,next-.12,.68,5.78,-1.19);
      }
      for(let j=1;j<5 && i%3!==1;j++){
        const s=u+(next-u)*j/5;
        w.panel(m.frame,s-.04,s+.04,.68,5.78,-1.13);
      }
    }
    w.box(m.frame,Math.max(0,u-.13),Math.min(w.length,u+.13),.65,eave-.34,-1.4,0);
  }
}

// ARG pp. 13 and 16 identify the cylindrical concrete piles. The
// spacing and girder section below the working apron are estimates.
// Positive depth is inboard along the clockwise slip edge.
export function freightQuay(batch,w,m) {
  const n=Math.ceil(w.length/4.2);
  w.box(m.frame,0,w.length,-.42,.055,0,1.08);
  w.box(m.reveal,0,w.length,-.76,-.42,.16,1.15);
  w.panel(m.reveal,0,w.length,-2.4,-.72,2.4);
  for(let j=0;j<n;j++){
    const u=w.length*(j+.5)/n;
    const [x,,z]=w.point(u,0,.52);
    turned(batch,m.slat,x,z,[[-2.45,.4],[-.81,.4],[-.56,.58]],8);
  }
}
