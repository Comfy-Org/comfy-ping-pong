import * as THREE from 'three';
import { buildInfinity } from './InfinityTowers.js';
import { beam } from './WaterfrontFixtures.js';

// Sighting inland from the Pier 14 overlook. The SF Business Times pier
// photograph fixes the order of the roofs and Heller Manus' bay elevation
// shows the Fremont braces. Profiles, glazing pitches and setbacks are
// estimates inside the mapped street.json and bayview.json silhouettes.
// © OpenStreetMap contributors (ODbL).
const blue = 0, silver = 1, bronze = 2, granite = 3, ribs = 4, green = 5, screen = 6, louvers = 7;
const finishes = [
  // pane, spandrel, vertical frame, frame width, sill height
  ['#25405c','#344e6b','#597188',1,1],
  ['#263547','#a4adb3','#727e83',1,2],
  ['#191925','#694f4b','#483939',2,1],
  ['#343946','#bbb2a4','#ccc1b5',3,2],
  ['#171b24','#353039','#b2a99f',2,1],
  ['#101d32','#243352','#40536c',1,1],
  ['#c9d5dd','#93a3a9','#ffffff',2,1],
  ['#0c1b37','#8da5c1','#3d566e',1,1],
];

// One row of the atlas per finish. Mipmaps average whole window bays
// in the distance, where individual room interiors were aliasing.
function glazing(batch) {
  const sheet = document.createElement('canvas');
  sheet.width = 256;
  sheet.height = 4096;
  const ctx = sheet.getContext('2d');
  function rect(color,x,y,w,h) {
    ctx.fillStyle = color;
    ctx.fillRect(x,sheet.height-y-h,w,h);
  }
  finishes.forEach(([pane,band,frame,post,sill],style) => {
    // Reserve the last eight pixels for filtering at each style boundary.
    for (let j=0; j<84; j++) {
      const y = style*512+j*6;
      for (let i=0; i<16; i++) {
        const x=i*16;
        // The curved tower samples the whole row around its circumference.
        // Increase the daylight through the open metal screen at the crown.
        if(style===louvers){
          for(let k=0;k<16;k++){
            const angle=2*Math.PI*(x+k)/256;
            const sun=Math.max(0,Math.cos(angle+.61));
            const crown=THREE.MathUtils.smoothstep(j,64,74);
            const glow=.01+.79*sun**9+crown*(.03+.35*sun**3);
            rect(pane,x+k,y,1,6);
            rect('rgba(181,216,249,'+glow+')',x+k,y,1,6);
            rect(band,x+k,y,1,1);
            if(k%8===0)rect(crown>.3 ? '#abc0d2' : frame,x+k,y+1,1,5);
          }
          continue;
        }
        rect(pane,x,y,16,6);
        const light = (i*37+j*17+(i^j)*11)%41;
        rect('rgba(185,209,232,'+(.002*light+.001*j)+')',x,y,16,6);
        if (light<2 && style!==screen && style!==ribs && style!==bronze) rect('#79818a',x,y+4,15,2);
        rect(band,x,y,16,sill);
        rect(frame,x,y,post,6);
        if (style===granite || style===bronze) rect('#171f28',x+8,y+sill,1,6-sill);
      }
    }
  });
  const map = new THREE.CanvasTexture(sheet);
  map.wrapS = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const mat = new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,emissiveMap:map,emissive:'#868a93'});
  const uv = [];
  batch.surfaceUVs = new Map([[mat,uv]]);
  return (a,b,c,d,style,bays,rows,column=0,floor=0) => {
    batch.quad(mat,a,b,c,d);
    const left=column/16, u=left+bays/16;
    const v=(style*512+floor*6)/4096, top=v+6*rows/4096;
    uv.push(left,v,u,v,u,top,left,v,u,top,left,top);
  };
}

function inset(ring, scale) {
  const center = [0,1].map(i=>ring.reduce((sum,p)=>sum+p[i],0)/ring.length);
  return ring.map(p=>p.map((x,i)=>THREE.MathUtils.lerp(center[i],x,scale)));
}

const lift = ([x,z],h) => [x,h,z];
const span = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);

// Hotel elevation behind the court palms. The view along Market Street
// (jutaku-sumai.jp, San Francisco photo 2) shows two unequal concrete
// blades, a narrow shaft and a single stack of inset windows. The plaza
// photographs establish the stepped balcony fronts. Heights above the
// parapet, recesses and the division of the shaded podium are estimates.
function courtHotel(batch,solid,base,pitch) {
  const cast=solid('#fffaf1');
  cast.map=new THREE.TextureLoader().load(new URL('./textures/pier-15-gallery-concrete.webp',import.meta.url).href);
  cast.map.colorSpace=THREE.SRGBColorSpace;
  cast.map.wrapS=cast.map.wrapT=THREE.RepeatWrapping;
  cast.map.repeat.set(.112,1/(4*pitch));
  cast.map.offset.y=-base/(4*pitch);
  cast.map.anisotropy=4;
  cast.userData.wallTiling=true;
  cast.userData.wallBasis=[1,-1];
  cast.emissive.set('#69655e');
  cast.emissiveMap=cast.map;
  const reveal=cast.clone();
  reveal.color.set('#88827d');
  reveal.emissive.set('#383736');

  // Each horizontal strip holds eight variations of one opening. Keep
  // the glass behind real slab edges so its reveal changes down the walk.
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  const rect=(color,x,y,w,h)=>{
    ctx.fillStyle=color;
    ctx.fillRect(x,512-y-h,w,h);
  };
  for(let row=0;row<4;row++)for(let col=0;col<8;col++){
    const x=col*64,y=row*128;
    const glass=ctx.createLinearGradient(0,512-y,0,384-y);
    glass.addColorStop(0,'#1b262f');
    glass.addColorStop(.52,['#526472','#435669','#354655','#536474'][col%4]);
    glass.addColorStop(1,'#172331');
    rect(glass,x,y,64,128);
    if(row===0 || row===1){
      // Sliding doors and the three lights in the fixed end windows.
      const curtain=[5,17,3,10,24,7,2,13][col];
      rect(['#d6cbbb','#a2a8a5','#bbb4a8'][col%3],x+1,y+4,curtain,111);
      for(let i=2;i<curtain;i+=3)rect('#74797a',x+i,y+4,1,111);
      rect('#1b232d',x,y,3,128);
      for(const u of row===0?[31]:[21,42])rect('#202833',x+u,y,2,128);
      rect('#18202a',x,y+112,64,16);
    }else if(row===2){
      // Open rail above the solid kick plate on the receding terraces.
      rect('#b5b3a7',x,y,64,12);
      for(let u=0;u<64;u+=4)rect('#b5b3a7',x+u,y+12,1,34);
      rect('#cbc7b9',x,y+46,64,3);
      rect('#1b232d',x+30,y+49,3,79);
    }else{
      // Warm shop interiors behind a cooler reflected street and sky.
      const shop=ctx.createLinearGradient(0,512-y,0,384-y);
      shop.addColorStop(0,'#293339');
      shop.addColorStop(.24,['#7f9196','#647881','#c2ab86','#858d89'][col%4]);
      shop.addColorStop(.3,'#546874');
      shop.addColorStop(.68,'#95acb3');
      shop.addColorStop(1,'#2d3940');
      rect(shop,x,y,64,128);
      for(let k=0;k<8;k++){
        const h=32+((k*13+col*11)%25);
        rect('rgba(27,43,51,.31)',x+8*k,y+11,8,h);
        rect('rgba(232,219,185,.21)',x+8*k,y+12,1,h);
      }
      for(const u of [0,16,32,48]){
        rect('#243038',x+u,y,1,128);
        rect('#acb5b3',x+u+1,y,1,128);
      }
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  map.anisotropy=4;
  const mat=new THREE.MeshLambertMaterial({map,emissiveMap:map,emissive:'#898f98',side:THREE.DoubleSide});
  const uv=[];
  batch.surfaceUVs.set(mat,uv);
  const between=(a,b,t)=>a.map((x,i)=>THREE.MathUtils.lerp(x,b[i],t));
  const face=(m,a,b,lo,hi)=>batch.quad(m,lift(a,lo),lift(b,lo),lift(b,hi),lift(a,hi));
  const glass=(a,b,lo,hi,row,count=1,start=0,bottom=1,top=127)=>{
    face(mat,a,b,lo,hi);
    const u=start/8,v=u+count/8;
    const s=(row*128+bottom)/512,t=(row*128+top)/512;
    uv.push(u,s,v,s,v,t,u,s,v,t,u,t);
  };
  const slab=(a,b,c,d,y,m=cast)=>batch.quad(m,lift(a,y),lift(b,y),lift(c,y),lift(d,y));
  const box=(a,b,c,d,lo,hi,side=cast)=>{
    face(cast,a,b,lo,hi);face(side,b,c,lo,hi);
    face(cast,c,d,lo,hi);face(side,d,a,lo,hi);
    slab(a,b,c,d,hi);slab(a,b,c,d,lo);
  };
  const recess=(a,b,depth)=>{
    const k=depth/span(a,b);
    return [a,b].map(([x,z])=>[x+(b[1]-a[1])*k,z-(b[0]-a[0])*k]);
  };
  function windows(a,b,h,row,depth,jambs){
    const [p,q]=jambs ?? recess(a,b,depth);
    if(!jambs){
      face(reveal,a,p,base,h);
      face(reveal,q,b,base,h);
    }
    for(let j=0;j<Math.round((h-base)/pitch);j++){
      const y=base+pitch*j;
      const sill=y+(row===1 ? .95 : 0),head=y+pitch-.24;
      if(sill>y)face(cast,a,b,y,sill);
      glass(p,q,sill,head,row,1,j*3);
      slab(a,b,q,p,sill);slab(a,b,q,p,head,reveal);
      face(cast,a,b,head,y+pitch);
    }
  }
  const metal=solid('#394147'),stone=solid('#aea89b');
  function podium(a,b){
    // Place the shopfront behind the colonnade. The transfer beam
    // steps back above the clerestory, then out to the balcony line.
    const width=span(a,b),n=Math.max(1,Math.round(width/7.8));
    const [p,q]=recess(a,b,1.82);
    const [beamL,beamR]=recess(a,b,.28);
    face(metal,beamL,beamR,5.84,6.31);
    slab(beamL,beamR,q,p,5.84,reveal);
    slab(a,b,beamR,beamL,6.31,reveal);
    face(cast,a,b,6.31,base);
    const [frontL,frontR]=recess(a,b,.64);
    for(let i=0;i<n;i++){
      const u=i/n,v=(i+1)/n;
      const l=between(p,q,u),r=between(p,q,v);
      // Sample both tiers from the same reflected skyline. Set the
      // pairs of doors behind the display windows at the wider bays.
      const display=(left,right)=>{
        const x=between(l,r,left),z=between(l,r,right);
        face(reveal,x,z,-.22,.36);
        glass(x,z,.36,3.38,3,right-left,i+left,1,73);
      };
      if(n>2 && i%4===2){
        display(0,.25);display(.75,1);
        const x=between(l,r,.25),z=between(l,r,.75);
        const [doorL,doorR]=recess(x,z,.38);
        face(metal,x,doorL,-.22,3.38);
        face(metal,doorR,z,-.22,3.38);
        slab(x,z,doorR,doorL,.02,stone);
        slab(x,z,doorR,doorL,3.38,reveal);
        glass(doorL,doorR,.02,2.74,3,.5,i+.25,1,62);
        face(metal,doorL,doorR,2.74,3.38);
      }else display(0,1);
      glass(l,r,3.83,5.84,3,1,i,83,127);
    }
    slab(frontL,frontR,q,p,3.38,reveal);
    face(metal,frontL,frontR,3.38,3.83);
    slab(frontL,frontR,q,p,3.83,stone);
    for(let i=0;i<=n;i++){
      const pier=(half,depth)=>{
        const u=Math.max(0,i/n-half/width),v=Math.min(1,i/n+half/width);
        const [l,r]=recess(a,b,depth);
        return [between(l,r,u),between(l,r,v),between(p,q,v),between(p,q,u)];
      };
      const foot=pier(.56,0),shaft=pier(.43,.14),head=pier(.85,0);
      box(...foot,-.22,.52,reveal);
      box(...shaft,.52,4.84,reveal);
      for(let k=0;k<4;k++){
        const next=(k+1)%4;
        batch.quad(k===0?cast:reveal,lift(shaft[k],4.84),lift(shaft[next],4.84),
          lift(head[next],5.64),lift(head[k],5.64));
      }
      box(...head,5.64,5.84,reveal);
    }
  }
  function wingRoof(roof,h){
    // Follow the notch beside the blades with a constant-width coping.
    // Intersect the two inward offsets at each corner.
    const normal=(a,b)=>[(b[1]-a[1])/span(a,b),(a[0]-b[0])/span(a,b)];
    const well=roof.map((v,i)=>{
      const prev=roof[(i+roof.length-1)%roof.length],next=roof[(i+1)%roof.length];
      const [x,z]=normal(prev,v),[u,w]=normal(v,next);
      const d=.42/(1+x*u+z*w);
      return [v[0]+(x+u)*d,v[1]+(z+w)*d];
    });
    for(let i=0;i<roof.length;i++){
      const j=(i+1)%roof.length;
      face(cast,roof[i],roof[j],h,h+.84);
      slab(roof[i],roof[j],well[j],well[i],h+.84);
      face(reveal,well[i],well[j],h+.08,h+.84);
    }
    batch.floor(stone,well,h+.08);
  }
  function marketWing(ring,h){
    const [,a,b,c,d,e,f]=ring;
    podium(a,b);
    // Stop the balcony grid at the broad end wall. Its two solid fins
    // rise independently above the level cap of the room wing.
    const end=between(a,b,.965),n=24;
    // Meet the side of the first blade at the final balcony reveal.
    const back=between(c,d,.48);
    const edge=depth=>[recess(a,end,depth)[0],between(end,back,depth/span(end,back))];
    const [p,q]=edge(1.84),[u,v]=edge(.32),[rail,corner]=edge(.18);
    for(let j=0;j<Math.round((h-base)/pitch);j++){
      const y=base+j*pitch;
      // The continuous pale balcony fascias stand clear of the
      // vertical partitions. Fold the lower edge back into the shade.
      glass(p,q,y+.14,y+pitch-.14,0,n,j*5);
      if(j===0)face(cast,a,end,base,y+.14);
      else batch.quad(reveal,lift(u,y-.14),lift(v,y-.14),lift(end,y+.14),lift(a,y+.14));
      face(cast,a,end,y+.14,y+1.06);
      slab(a,end,corner,rail,y+1.06);
      face(reveal,rail,corner,y+.14,y+1.06);
      slab(rail,corner,q,p,y+.14,stone);
      slab(u,v,q,p,y+pitch-.14,reveal);
    }
    for(let i=0;i<n;i++){
      const t=i/n,s=t+.27/span(a,end);
      box(between(u,v,t),between(u,v,s),between(p,q,s),between(p,q,t),base,h,reveal);
    }
    const l=between(b,c,.53),r=between(b,c,.65);
    const leftBack=between(end,back,.53),rightBack=between(end,back,.65);
    box(b,l,leftBack,end,base,h+5.2,reveal);
    box(r,c,back,rightBack,base,h+8.4);
    face(reveal,leftBack,rightBack,h,h+3.9);
    slab(l,r,rightBack,leftBack,h+3.9);
    windows(l,r,h,2,.45,[between(l,leftBack,.135),between(r,rightBack,.135)]);
    podium(b,c);
    face(cast,c,back,4.4,base);face(cast,back,d,4.4,h);
    face(cast,d,e,4.4,base);
    windows(d,e,h,1,.32);
    const split=between(e,f,.59);
    face(cast,e,split,4.4,h);
    face(cast,split,f,4.4,base);
    windows(split,f,h,2,.58);
    // The low infill below the end windows closes the notch at grade.
    glass(c,f,-.18,3.85,3,4);
    face(cast,c,f,3.85,4.4);
    batch.floor(cast,[c,d,e,f],4.4);
    // Cap the wing without running a second fascia through the blades.
    batch.quad(reveal,lift(u,h-.14),lift(v,h-.14),lift(end,h),lift(a,h));
    wingRoof([ring[0],a,end,back,d,e,f],h);
  }
  function terrace(a,b,h){
    const edge=between(a,b,.11);
    face(cast,a,b,-.18,base);
    face(cast,a,edge,base,h);
    windows(edge,b,h,2,.74);
  }
  // On the plaza elevation the balconies turn the corner of the
  // atrium. Each successive OSM terrace loses one room on the long
  // run. Estimate the lintel and sloping dividers from the QCon view.
  function atriumStep(ring,h){
    for(let i=0;i<2;i++){
      const a=ring[i],b=ring[i+1],c=ring[5-i],d=ring[4-i];
      const bays=i===0 ? 6 : Math.round(span(a,b)/5);
      const above=bays+i;
      glass(a,b,h-pitch,h-.58,0,bays);
      face(cast,a,b,h-.58,h+.16);
      face(reveal,a,b,h+.94,h+1.04);
      for(let j=0;j<=bays;j++){
        if(i===0 && j===bays)continue; // Shared corner blade.
        const p=between(a,b,j/bays),q=between(c,d,j/above);
        const edge=j===bays ? j-.04 : j+.04;
        const u=between(a,b,edge/bays),v=between(c,d,edge/above);
        // Rising party wall with an exposed precast edge and a
        // narrow sunlit cap. Keep both ends tied to the surveyed roofs.
        batch.quad(reveal,lift(p,h),lift(q,h),lift(q,h+pitch),lift(p,h+1.04));
        batch.quad(cast,lift(p,h+1.04),lift(q,h+pitch),lift(v,h+pitch),lift(u,h+1.04));
        face(cast,p,u,h+.16,h+.94);
      }
    }
  }
  function core(ring,top){
    // The last row of rooms continues around the inside corner at
    // the foot of the drum. The other three sides are solid.
    const head=base+17*pitch;
    for(let i=0;i<3;i++)face(cast,ring[i],ring[i+1],base,top);
    const [a,,,b]=ring;
    face(cast,a,b,base,head-pitch);
    glass(a,b,head-pitch,head-.58,0,6);
    face(cast,a,b,head-.58,top);
    batch.floor(cast,ring,top);
  }
  return {marketWing,terrace,atriumStep,core};
}

export function buildPierSkyline(batch, street, bay, project, solid) {
  if (!street.length && !bay.length) return new Set();
  const pane = glazing(batch);
  const stone = solid('#c3bfb8'), dark = solid('#454951'), steel = solid('#d4d8d8');
  // Street and bay copies retain the original point arrays. Use their
  // identity to omit precisely the shells replaced here from the fallback.
  const modeled = new Set();
  buildInfinity(batch,street,bay,project,solid,modeled);
  function footprint(b) {
    modeled.add(b.p);
    return b.p.slice(0,-1).map(project);
  }
  function skin(bottom,top,y,h,style,pitch=3.9,bayWidth=2.4) {
    const rows = Math.max(1,Math.round((h-y)/pitch));
    for (let i=0;i<bottom.length;i++) {
      const j=(i+1)%bottom.length;
      const bays=Math.max(1,Math.round(span(bottom[i],bottom[j])/bayWidth));
      pane(lift(bottom[i],y),lift(bottom[j],y),lift(top[j],h),lift(top[i],h),style,bays,rows);
    }
  }
  function block(b,style,trim,rise=2) {
    const ring = footprint(b), eave=b.h-rise;
    skin(ring,ring,b.m||0,eave,style,style===bronze?3.7:4.1,style===ribs?3:2.5);
    const crown = inset(ring,.99);
    batch.floor(trim,ring,eave);
    skin(crown,crown,eave,b.h,trim===stone?screen:style);
    batch.floor(dark,crown,b.h);
    return ring;
  }

  // Keep caps and setbacks closed even when seen obliquely from the ramp.
  function belt(ring,y,h,mat) {
    for(let i=0;i<ring.length;i++){
      const a=ring[i], b=ring[(i+1)%ring.length];
      batch.quad(mat,lift(a,y),lift(b,y),lift(b,h),lift(a,h));
    }
    batch.floor(mat,ring,h);
  }
  // Continuous recessed glazing behind the pale vertical piers on the
  // two ribbed shafts. Space the piers by facade length, including returns.
  function fins(ring,h,pitch,mat,width,corner) {
    for(let i=0;i<ring.length;i++){
      const a=ring[i], b=ring[(i+1)%ring.length];
      const bays=Math.max(1,Math.round(span(a,b)/pitch));
      for(let j=0;j<bays;j++){
        const foot=a.map((n,k)=>THREE.MathUtils.lerp(n,b[k],j/bays));
        beam(batch,mat,lift(foot,0),lift(foot,h),j===0?corner:width);
      }
    }
  }
  // The dark glass and pale structural fins behind the twin towers are
  // outside the generic shell cutoff. Use the mapped chamfers and returns.
  // Fin depths and rooftop screens are estimated from the bay elevation.
  function california(b, pitch, width) {
    const ring=footprint(b), cap=b.h-3.4;
    skin(ring,ring,0,cap,green,4,1.45);
    fins(ring,cap,pitch,steel,width,1.35);
    belt(ring,cap,b.h,steel);
    belt(inset(ring,.54),b.h,b.h+2.6,dark);
  }

  // The outline and individual parts share corners in bayview.json.
  function buildingParts(b) {
    const bounds=new THREE.Box2().setFromPoints(b.p.map(p=>new THREE.Vector2(...p)));
    return bay.filter(part=>part.part && part.p.every(([x,y])=>
      x>=bounds.min.x && x<=bounds.max.x && y>=bounds.min.y && y<=bounds.max.y));
  }

  // The hotel has two wings around a stepped triangular atrium.
  // Estimate the balcony section and shear walls from the plaza view
  // at qconsf.com/sf2016/sites/default/files/hyattoverview.png.
  // Use the surveyed wing and terrace polygons in the same OSM extract.
  // Model only exposed risers between adjacent strips of the atrium roof.
  function atrium(b) {
    modeled.add(b.p);
    const precast=solid('#e8dfcd');
    precast.emissive.set('#7b7469');
    const base=7.8, pitch=3.4;
    function podium(ring){
      skin(ring,ring,0,base-2.1,green,5.7,2.2);
      belt(ring,base-2.1,base,precast);
    }
    const hotel=courtHotel(batch,solid,base,pitch);
    for(const part of buildingParts(b)){
      const ring=footprint(part), h=part.h;
      if(h===b.h){
        // Round glazed crown above the square service core.
        const [cx,cz]=inset(ring,0)[0];
        const drum=Array.from({length:32},(_,i)=>{
          const angle=Math.PI*i/16;
          return [cx+13.7*Math.cos(angle),cz+13.7*Math.sin(angle)];
        });
        podium(ring);
        hotel.core(ring,h-9);
        skin(drum,drum,h-9,h-2,green,7,1.5);
        belt(drum,h-2,h,steel);
      }else if(ring.length===6 && h<65.6){
        hotel.atriumStep(ring,h);
        hotel.terrace(ring[2],ring[3],h);
        batch.quad(precast,lift(ring[5],0),lift(ring[0],0),lift(ring[0],h),lift(ring[5],h));
        batch.floor(stone,ring,h);
      }else if(h<12){
        // The plaza-facing infill shares the room wing's glazing.
        if(h!==4.4) belt(ring,0,h,precast);
      }else{
        const levels=Math.round((h-base)/pitch);
        const marketWing=ring.length===7;
        if(marketWing) hotel.marketWing(ring,h);
        else podium(ring);
        for(let i=0;i<ring.length;i++){
          const a=ring[i], c=ring[(i+1)%ring.length];
          if(marketWing && i>=1 && i<=5) continue;
          if(marketWing) batch.quad(precast,lift(a,0),lift(c,0),lift(c,base),lift(a,base));
          if(span(a,c)<14){
            batch.quad(precast,lift(a,base),lift(c,base),lift(c,h),lift(a,h));
          }else{
            pane(lift(a,base),lift(c,base),lift(c,h),lift(a,h),silver,Math.round(span(a,c)/3.4),levels);
          }
        }
        if(!marketWing) belt(ring,h,h+.84,precast);
      }
    }
  }

  // Park Tower, seen against Fremont from the end of Pier 14.
  // Goettsch Partners' elevations show five three-storey terraces
  // per stack. Estimate the cuts and fin spacing within the mapped
  // upper bar. The adjoining 39.6 m podium keeps its own footprint.
  function parkTower(b){
    const ring=footprint(b), podium=39.6, pitch=(b.h-podium)/34;
    const mix=(a,c,t)=>a.map((v,i)=>THREE.MathUtils.lerp(v,c[i],t));
    // Bilinear coordinates preserve the slight skew of all four walls.
    const at=(u,v)=>mix(mix(ring[3],ring[2],u),mix(ring[0],ring[1],u),v);
    const shell=[at(.012,.024),at(.988,.024),at(.988,.976),at(.012,.976)];
    const edge=solid('#8095a6'), shade=solid('#213348');
    const wall=(a,c,y,h,recessed,first)=>{
      const bays=Math.round(span(a,c)/1.55);
      const head=recessed?h-1.36:h;
      pane(lift(a,y),lift(c,y),lift(c,head),lift(a,head),recessed?green:blue,bays,3,0,first);
      // Carry the deep soffit shade down the top of the recessed glass.
      if(recessed)batch.quad(shade,lift(a,h-1.36),lift(c,h-1.36),lift(c,h),lift(a,h));
    };
    skin(shell,shell,0,podium,green,podium/9,1.55);
    belt(ring,podium-.84,podium,edge);
    const middle=podium+15*pitch, upper=middle+3*pitch, cap=b.h-pitch;
    skin(shell,shell,middle,upper,blue,pitch,1.55);
    // The lower cut faces inland. Its counterpart on the bay side
    // opens the silhouette along the left edge of the return view.
    for(const baySide of [false,true]){
      const corner=(u,v)=>baySide?at(1-u,v):at(u,1-v);
      const a=corner(.012,.024), c=corner(.30,.024), d=corner(.30,.47), e=corner(.012,.47);
      const floor=[a,c,d,e];
      const walls=[e,d,c,corner(.988,.024),corner(.988,.976),corner(.012,.976)];
      const start=baySide?upper:podium;
      for(let i=0;i<5;i++){
        const y=start+3*i*pitch, h=y+3*pitch;
        for(let j=0;j<walls.length;j++){
          wall(walls[j],walls[(j+1)%walls.length],y,h,j<2,9+(baySide?18:0)+3*i);
        }
        // Open corner between the shadowed underside and a glazed
        // parapet. The fascia wraps the short return at the same level.
        batch.floor(shade,floor,h-.72);
        for(const p of [c,e]){
          batch.quad(edge,lift(p,h-.72),lift(a,h-.72),lift(a,h),lift(p,h));
          batch.quad(shade,lift(p,y),lift(a,y),lift(a,y+1.1),lift(p,y+1.1));
        }
        // Only the first lower terrace already has a floor on the podium.
        if(baySide || i>0)batch.floor(edge,floor,y);
      }
      // Three-floor fins on the two long elevations die back against
      // the uninterrupted band between the stacks.
      for(let i=6;i<18;i++){
        const u=i/18;
        const x=corner(u,.024), tip=corner(u,0);
        for(let j=0;j<5;j++){
          const y=start+3*j*pitch;
          const lip=corner(u+.006,0);
          const lo=y+.12,hi=y+3*pitch-.12;
          batch.quad(edge,lift(x,lo),lift(tip,lo),lift(tip,hi),lift(x,hi));
          batch.quad(steel,lift(tip,lo),lift(lip,lo),lift(lip,hi),lift(tip,hi));
        }
      }
    }
    batch.floor(shade,shell,cap);
    // The blue glass continues up past the recessed mechanical roof.
    const well=inset(shell,.95);
    skin(shell,shell,cap,b.h-.42,green,pitch,1.1);
    belt(inset(well,.78),cap,b.h-1.3,dark);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      const rim=(k,h)=>lift(shell[k],h);
      batch.quad(edge,rim(i,b.h-.42),rim(j,b.h-.42),rim(j,b.h),rim(i,b.h));
      batch.quad(edge,rim(i,b.h),rim(j,b.h),lift(well[j],b.h),lift(well[i],b.h));
      batch.quad(dark,lift(well[i],cap),lift(well[j],cap),lift(well[j],b.h),lift(well[i],b.h));
    }
  }

  for (const b of street) {
    switch (b.id) {
      case 192026933: {
        const ring=footprint(b), eave=b.h-5;
        skin(ring,ring,0,eave,granite,3.7,2.75);
        belt(ring,eave,eave+1.4,stone);
        // The photograph shows two shoulders below the small dark hip.
        // Keep the side bay at the cornice and step the lantern in twice.
        const square=[ring[0],ring[1],ring[7],ring[8]];
        const drum=inset(square,.83), hip=inset(square,.59);
        skin(drum,drum,eave+1.4,b.h,green,4,2.6);
        belt(drum,b.h,b.h+.64,steel);
        belt(hip,b.h+.64,b.h+4.1,stone);
        const peak=lift(inset(hip,0)[0],b.h+11.2);
        hip.forEach((p,i)=>{
          const q=hip[(i+1)%4], a=lift(p,b.h+4.1), c=lift(q,b.h+4.1);
          batch.triangle(dark,a,c,peak);
          beam(batch,stone,a,peak,.32);
        });
        break;
      }
      case 192026938: {
        // Carry the bronze chamfers through the two upper setbacks.
        const ring=footprint(b), shoulder=inset(ring,.91), roof=inset(ring,.72);
        skin(ring,ring,0,b.h-9,bronze,3.75,3.25);
        belt(ring,b.h-9,b.h-8.2,dark);
        skin(shoulder,shoulder,b.h-8.2,b.h,bronze);
        belt(shoulder,b.h,b.h+.6,dark);
        belt(roof,b.h+.6,b.h+2.3,dark);
        break;
      }
      case 192026935: {
        // Behind the striped block, the upper glazing leans back
        // between pale rafters. The solid end bay rises past the glass.
        const r=footprint(b), ring=[r[0],r[3],r[4],r[5]];
        const mix=(a,c,t)=>a.map((v,i)=>THREE.MathUtils.lerp(v,c[i],t));
        const corner=mix(r[3],r[4],.13), rear=mix(r[0],r[5],.13);
        const end=[r[0],r[3],corner,rear];
        const sill=b.h-7;
        skin(ring,ring,0,sill,green,3.9,2.2);
        belt(ring,sill,sill+.9,steel);
        belt(end,sill+.9,b.h+1.2,stone);
        const base=[rear,corner,r[4],r[5]], top=inset(base,.85);
        const clerestory=solid('#376568',.4);
        clerestory.emissive.set('#183339');
        for(let i=0;i<4;i++){
          const j=(i+1)%4;
          batch.quad(clerestory,lift(base[i],sill+.9),lift(base[j],sill+.9),
            lift(top[j],b.h),lift(top[i],b.h));
          for(let k=0;k<8;k++){
            const a=mix(base[i],base[j],k/8), c=mix(top[i],top[j],k/8);
            beam(batch,steel,lift(a,sill+.9),lift(c,b.h),.82);
          }
        }
        belt(top,b.h,b.h+.78,steel);
        break;
      }
      case 192026939: {
        // Continuous projecting floor bands wrap the corners. Set
        // the dark ribbon windows back from the slab noses on all sides.
        const r=footprint(b), ring=[r[0],r[1],r[2],r[4]];
        const glass=inset(ring,.975), pitch=b.h/19;
        skin(glass,glass,0,b.h,green,pitch,1.85);
        for(let i=1;i<=19;i++){
          const h=i*pitch;
          belt(ring,h-1.84,h,steel);
          batch.floor(dark,ring,h-1.84);
        }
        const roof=inset(ring,.68);
        skin(roof,roof,b.h,b.h+4.2,ribs,5,1.7);
        belt(roof,b.h+4.2,b.h+4.9,stone);
        break;
      }
      case 288645261: block(b,granite,stone); break;
      case 693630045: parkTower(b); break;
    }
  }
  for (const b of bay) {
    // The small return of the ribbed tower is unnamed in bayview.json.
    if (b.p[0][0]===-330.4 && b.p[0][1]===91.7) {
      block(b,ribs,dark);
      continue;
    }
    switch (b.n) {
      case 'Hyatt Regency San Francisco': atrium(b); break;
      case 'One California Street Building': california(b,4.5,1.05); break;
      case '50 California Street': {
        // The shallow projection on the water side ends at podium height.
        modeled.add(b.p);
        for(const part of buildingParts(b)){
          if(part.h===b.h) california(part,2.15,.38);
          else belt(footprint(part),0,part.h,stone);
        }
        break;
      }
      case 'The Spear': {
        const ring=block(b,granite,stone,5);
        const penthouse=inset(ring,.69);
        skin(penthouse,penthouse,b.h,b.h+4,ribs);
        batch.floor(dark,penthouse,b.h+4);
        break;
      }
      case 'Salesforce Tower': {
        // The same distant landmark as BayView. Draw the curved upper
        // skyline behind the lower blocks, with no ground or walk surface.
        const ring = footprint(b);
        const bounds = new THREE.Box2().setFromPoints(ring.map(p=>new THREE.Vector2(...p)));
        const {x,y:z}=bounds.getCenter(new THREE.Vector2());
        const course = r=>Array.from({length:32},(_,i)=>{
          const theta=i*Math.PI/16;
          const radius=r*(1-.056*Math.cos(4*theta));
          return [x+radius*Math.cos(theta),z+radius*Math.sin(theta)];
        });
        // Continuous louver courses over the taper, with no hard white
        // cap or texture restart at the mechanical floors. The last few
        // rings roll over to form the rounded rim in the pier photograph.
        let lower=course(28), y=0, floor=0;
        for(const [h,r] of [[160,27.8],[236,26],[280,23.4],[302,21.6],
          [315,20],[321,18.9],[324,17.6],[b.h,15]]){
          const upper=course(r), rows=Math.max(1,Math.round((h-y)/4.1));
          for(let i=0;i<lower.length;i++){
            const j=(i+1)%lower.length;
            pane(lift(lower[i],y),lift(lower[j],y),lift(upper[j],h),lift(upper[i],h),
              louvers,.5,rows,i*.5,floor);
          }
          lower=upper; y=h; floor+=rows;
        }
        batch.floor(steel,lower,b.h);
        break;
      }
      case '181 Fremont Tower': {
        const ring=footprint(b);
        // The indent on the southeast corner is at the base.
        const base=[ring[0],ring[1],ring[2],[ring[3][0],ring[5][1]]];
        const corners=inset(base,.73);
        // The braced frame finishes on an inclined parapet. Keep the
        // mast on the high, north corner and expose the inset roof.
        const top=corners.map((p,i)=>lift(p,b.h-[12,12,23,23][i]));
        for (let i=0;i<4;i++) {
          const j=(i+1)%4;
          const a=lift(base[i],0), b0=lift(base[j],0);
          pane(a,b0,top[j],top[i],green,16,55);
          beam(batch,steel,a,top[i],1.15);
          beam(batch,steel,top[i],top[j],1.2);
          const rim=k=>lift(corners[k],b.h-24);
          beam(batch,steel,rim(i),rim(j),.92);
          beam(batch,steel,rim(j),top[i],.87);
          const at=(p,q,t)=>p.map((n,k)=>THREE.MathUtils.lerp(n,q[k],t));
          for (const [lo,hi] of [[0,.31],[.31,.66],[.66,1]]) {
            beam(batch,steel,at(a,top[i],lo),at(b0,top[j],hi),1.15);
            beam(batch,steel,at(b0,top[j],lo),at(a,top[i],hi),1.15);
          }
        }
        batch.quad(dark,...top);
        beam(batch,steel,top[0],lift(corners[0],b.h),1.1);
        break;
      }
      case 'Millennium Tower': {
        const ring=footprint(b), shoulder=inset(ring,.94);
        skin(ring,ring,0,b.h-18,blue);
        batch.floor(dark,ring,b.h-18);
        skin(shoulder,inset(ring,.80),b.h-18,b.h,blue);
        batch.floor(dark,inset(ring,.80),b.h);
        break;
      }
      case 'Pacific Gas & Electric Building': {
        const ring=footprint(b);
        // The bay face has a deep grid between the full-height ribs.
        const sill=b.h;
        skin(ring,ring,0,sill-1.35,ribs,4.25,4.75);
        fins(ring,sill,4.75,stone,.86,1.28);
        for(let i=1;i<36;i++){
          const h=(sill-1.35)*i/36;
          for(let j=0;j<ring.length;j++){
            const a=ring[j], c=ring[(j+1)%ring.length];
            if(span(a,c)>30)beam(batch,dark,lift(a,h),lift(c,h),.88);
          }
        }
        belt(ring,sill-1.35,sill,stone);
        const core=inset(ring,.46);
        belt(core,sill,b.h+2.5,dark);
        // The antenna breaks the skyline directly above the pier axis.
        const mast=inset(ring,0)[0];
        beam(batch,dark,lift(mast,b.h+2.5),lift(mast,b.h+16),.76);
        for(const i of [4,7,10]){
          beam(batch,steel,lift(core[i],b.h+2.5),lift(mast,b.h+11),.43);
        }
        break;
      }
      case '350 Mission Street':
      case '199 Fremont': block(b,blue,dark); break;
      case '50 Beale Street': block(b,silver,dark); break;
    }
  }
  return modeled;
}
