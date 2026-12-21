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
  ['#302d37','#855e58','#53484a',2,2],
  ['#343946','#bbb2a4','#ccc1b5',3,2],
  ['#242532','#474449','#bab3a5',3,1],
  ['#25424a','#496270','#6e868e',1,1],
  ['#c9d5dd','#93a3a9','#ffffff',2,1],
  ['#122743','#7b97b1','#354863',1,1],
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
    for (let j=0; j<84; j++) {
      const y = style*512+j*6;
      for (let i=0; i<16; i++) {
        const x=i*16;
        rect(pane,x,y,16,6);
        const light = (i*37+j*17+(i^j)*11)%41;
        rect('rgba(185,209,232,'+(.002*light+.001*j)+')',x,y,16,6);
        if (light<3 && style!==louvers && style!==screen) rect('#79818a',x,y+4,15,2);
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
  return (a,b,c,d,style,bays,rows) => {
    batch.quad(mat,a,b,c,d);
    const u=bays/16, v=(style*512+2)/4096, top=v+6*rows/4096;
    uv.push(0,v,u,v,u,top,0,v,u,top,0,top);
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

  for (const b of street) {
    switch (b.id) {
      case 192026933: {
        const ring = block(b,granite,stone,4);
        // Hip above the square main shaft, clear of the projecting return.
        const hip = [ring[0],ring[1],ring[7],ring[8]];
        const peak = inset(hip,0)[0];
        hip.forEach((p,i)=>batch.triangle(dark,lift(p,b.h),lift(hip[(i+1)%4],b.h),lift(peak,b.h+8)));
        break;
      }
      case 192026938: block(b,bronze,dark); break;
      case 192026935: block(b,ribs,stone); break;
      case 192026939: block(b,silver,dark); break;
      case 288645261: block(b,granite,stone); break;
      case 693630045: block(b,blue,dark,6); break;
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
        let lower=course(28), y=0;
        for (const [h,r] of [[160,28],[236,26],[280,23],[302,21],[318,18.5],[324,16],[b.h,13]]) {
          const upper=course(r);
          skin(lower,upper,y,h,y>=302?screen:louvers,4.4,1.6);
          lower=upper; y=h;
        }
        batch.floor(stone,lower,b.h);
        break;
      }
      case '181 Fremont Tower': {
        const ring=footprint(b);
        // The indent on the southeast corner is at the base.
        const base=[ring[0],ring[1],ring[2],[ring[3][0],ring[5][1]]];
        const corners=inset(base,.73);
        const top=corners.map((p,i)=>lift(p,b.h-[11,23,23,11][i]));
        for (let i=0;i<4;i++) {
          const j=(i+1)%4;
          const a=lift(base[i],0), b0=lift(base[j],0);
          pane(a,b0,top[j],top[i],green,16,55);
          beam(batch,steel,a,top[i],1.15);
          beam(batch,steel,top[i],top[j],1.2);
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
        const ring=block(b,ribs,stone,3);
        const core=inset(ring,.42);
        skin(core,core,b.h,b.h+4,ribs);
        batch.floor(dark,core,b.h+4);
        beam(batch,dark,lift(core[0],b.h+4),lift(core[0],b.h+14),.8);
        break;
      }
      case '350 Mission Street':
      case '199 Fremont': block(b,blue,dark); break;
      case '50 Beale Street': block(b,silver,dark); break;
    }
  }
  return modeled;
}
