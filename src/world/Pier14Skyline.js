import * as THREE from 'three';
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

export function buildPierSkyline(batch, street, bay, project, solid) {
  if (!street.length && !bay.length) return new Set();
  const pane = glazing(batch);
  const stone = solid('#c3bfb8'), dark = solid('#454951'), steel = solid('#d4d8d8');
  // Street and bay copies retain the original point arrays. Use their
  // identity to omit precisely the shells replaced here from the fallback.
  const modeled = new Set();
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
  function fluted(ring,h,pitch=2.9) {
    skin(ring,ring,0,h,ribs,3.75,pitch);
    for(let i=0;i<ring.length;i++){
      const a=ring[i], b=ring[(i+1)%ring.length];
      const bays=Math.max(1,Math.round(span(a,b)/pitch));
      for(let j=0;j<bays;j++){
        const foot=a.map((n,k)=>THREE.MathUtils.lerp(n,b[k],j/bays));
        beam(batch,stone,lift(foot,0),lift(foot,h),j===0?.88:.38);
      }
    }
    belt(ring,h,h+.76,stone);
    return h+.76;
  }

  for (const b of street) {
    switch (b.id) {
      case 192026933: {
        const ring=footprint(b), eave=b.h-5;
        skin(ring,ring,0,eave,granite,3.7,2.75);
        belt(ring,eave,eave+1.4,stone);
        // A pale clerestory and a dark pyramidal cap rise above the
        // square shaft. Leave the attached side bay at the cornice.
        const hip=inset([ring[0],ring[1],ring[7],ring[8]],.91);
        skin(hip,hip,eave+1.4,b.h,screen,4,1.4);
        belt(hip,b.h,b.h+.75,steel);
        const peak=lift(inset(hip,0)[0],b.h+11.2);
        hip.forEach((p,i)=>{
          batch.triangle(dark,lift(p,b.h+.75),lift(hip[(i+1)%4],b.h+.75),peak);
          beam(batch,stone,lift(p,b.h+.75),peak,.42);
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
        const ring=footprint(b);
        const sill=fluted(ring,b.h-6);
        const crown=inset(ring,.82);
        skin(crown,crown,sill,b.h,screen,5,1.1);
        batch.floor(stone,crown,b.h);
        break;
      }
      case 192026939: {
        const ring=footprint(b);
        skin(ring,ring,0,b.h,silver,4.2,2.35);
        belt(ring,b.h,b.h+.8,steel);
        // Tall screened plant, set well back from the striped facade.
        const roof=inset(ring,.74);
        skin(roof,roof,b.h+.8,b.h+6,ribs,6,1.7);
        belt(roof,b.h+6,b.h+6.6,steel);
        break;
      }
      case 288645261: block(b,granite,stone); break;
      case 693630045: {
        // The mapped upper bar of Park Tower sits in front of Fremont.
        // The mechanical band steps back behind the upper glass line.
        const ring=footprint(b), crown=inset(ring,.87);
        skin(ring,ring,0,b.h-6,blue,4.4,2);
        belt(ring,b.h-6,b.h-5.3,dark);
        skin(crown,crown,b.h-5.3,b.h,green,5,1.1);
        batch.floor(dark,crown,b.h);
        break;
      }
    }
  }
  for (const b of bay) {
    // The small return of the ribbed tower is unnamed in bayview.json.
    if (b.p[0][0]===-330.4 && b.p[0][1]===91.7) {
      block(b,ribs,dark);
      continue;
    }
    switch (b.n) {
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
        const sill=fluted(ring,b.h-1,4.75);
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
