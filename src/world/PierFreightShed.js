import * as THREE from 'three';
import {beam} from './WaterfrontFixtures.js';

// Pier 29's truck entrances and roof section follow the ARG historical resources
// report (SF Planning, 2011, pp. 14–16). Eave, ridge and monitor heights are
// fitted to the April 2022 Pier 27 crossing panorama. Distances are metres.
const eave = 6.86;
const roofProfile = [[-7, eave], [0, eave], [8.2, 10.30], [16.4, eave],
  [24.6, 10.85], [32.8, eave], [41, 10.30], [49.2, eave], [52, eave]];

export function shedMaterials(solid) {
  function finish(color, bounce, intensity) {
    const material = solid(color);
    material.emissive.set(bounce);
    material.emissiveIntensity = intensity;
    return material;
  }
  const concrete = finish('#ecdcc4','#e4d5bb',.72);
  const grain = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(1/11,1/5.5);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.anisotropy = 8;
  concrete.map = concrete.emissiveMap = grain;
  concrete.userData.wallTiling = true;
  return { concrete, cornice: finish('#dbccaf','#c3ae8e',.55), reveal: solid('#554e43'),
    shutter: finish('#a39b82','#a39c87',.61), slat: finish('#827c68','#a09681',.50),
    frame: finish('#84897d','#8b8d7e',.43), sash: finish('#f4f1e5','#edece4',.80),
    roof: finish('#cfc5b5','#d0c4a9',.48), cap: finish('#c0b8a5','#c6bca5',.71) };
}

function entrance(w, batch, m, glass, x, width, glazed) {
  const left = x - width / 2, right = x + width / 2;
  const head = 5.54, clip = .30, sill = .10, back = -.30, front = .09;
  const corners = [[left,sill],[left,head-clip],[left+clip,head],
    [right-clip,head],[right,head-clip],[right,sill]];
  for (let i=1; i<corners.length; i++) {
    const a = corners[i-1], b = corners[i];
    batch.quad(m.reveal, w.point(...a,front), w.point(...b,front),
      w.point(...b,back), w.point(...a,back));
  }
  for (const [edge,inset] of [[left,clip],[right,-clip]]) {
    batch.triangle(m.concrete, w.point(edge,head-clip,front),
      w.point(edge,head,front), w.point(edge+inset,head,front));
  }
  w.panel(m.shutter,left,right,sill,head,back);
  const glassHead = 2.59;
  for (let y=glazed ? glassHead+.16 : sill+.14; y<head-.055; y+=.146) {
    const cut = Math.max(0, y-(head-clip));
    w.panel(m.slat,left+cut,right-cut,y,y+.018,back+.012);
  }
  if (!glazed) return;
  w.box(m.sash,left+.05,right-.05,sill,glassHead,back,back+.07);
  const pitch = (width-.20)/4;
  for (let i=0; i<4; i++) {
    const a = left+.10+i*pitch, span = [a+.055,a+pitch-.055];
    glass.addPanel(w,span,[.18,2.16],{columns:[i,i+1],rows:[0,1],depth:back+.081,filter:[.61,.65,.61]});
    if (i===1 || i===2) {
      const handle=i===1 ? span[1]-.09 : span[0]+.09;
      w.box(m.sash,handle-.022,handle+.022,.79,1.29,back+.09,back+.145);
    }
    glass.addPanel(w,span,[2.23,2.51],{columns:[i,i+1],rows:[1,2],depth:back+.081,filter:[.74,.77,.73]});
  }
}

function windowPanel(w, m, glass, centre, column) {
  // The report measures the wired-glass lights at 12 by 18 inches.
  const left=centre-1.42, right=centre+1.42, sill=3.64, head=5.49;
  w.box(m.frame,left-.05,right+.05,sill-.045,head+.045,.09,.13);
  glass.addPanel(w,[left,right],[sill,head],{
    columns:[column,column+9],rows:[0,4],filter:[1.25,1.20,1.08],depth:.142
  });
  for (let i=1; i<9; i++) {
    const u=left+i*(right-left)/9;
    w.panel(m.frame,u-.014,u+.014,sill,head,.153);
  }
  for (let j=1; j<4; j++) {
    const y=sill+j*(head-sill)/4;
    w.panel(m.frame,left,right,y-.014,y+.014,.153);
  }
  w.box(m.cornice,left-.09,right+.09,sill-.11,sill-.05,.09,.21);
}

export function freightWall(batch, w, m, glass, mainRun) {
  // Distances along the surveyed main wall, sighted from the garden crossing.
  const centres = mainRun ? [10.7,26.5,38.9,52.6,64.5,80.0,96.2,110.4,124.6,138.8]
    : [w.length*.25,w.length*.75];
  w.box(m.concrete,0,w.length,5.54,eave,-.32,.09);
  w.box(m.cornice,0,w.length,eave-.26,eave-.16,-.12,.23);
  w.box(m.concrete,0,w.length,eave-.11,eave+.02,-.12,.27);
  for (let bay=0; bay<centres.length; bay++) {
    const x=centres[bay], glazed=mainRun && [1,3,5,7].includes(bay);
    const start=bay===0 ? 0 : (centres[bay-1]+x)/2;
    const end=bay===centres.length-1 ? w.length : (centres[bay+1]+x)/2;
    // The original 16-foot openings and the widened bays coexist on this wall.
    const width=glazed ? 5.85 : 4.88;
    for (const [a,b] of [[start,x-width/2],[x+width/2,end]]) {
      const centre=(a+b)/2;
      w.box(m.concrete,a,b,.055,5.54,-.32,.09);
      windowPanel(w,m,glass,centre,Math.round(centre*9));
      w.box(m.cornice,a+.27,b-.27,.10,.36,.09,.32);
    }
    entrance(w,batch,m,glass,x,width,glazed);
    if (mainRun && bay===2) {
      const edge=x+width/2-.22;
      w.box(m.sash,edge-1.10,edge,.10,2.28,-.31,-.20);
      w.panel(m.shutter,edge-1.02,edge-.08,.14,2.20,-.19);
      w.panel(m.reveal,edge-.94,edge-.83,1.02,1.07,-.18);
    }
    if (bay%3===1) {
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

// In the shed frame, u runs along the quay and depth is positive inland
// across the roof. Clip each pitch to the surveyed walls at the angled end.
function halfRoof(ring, depth, sign) {
  const result=[];
  for (let i=0; i<ring.length; i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    if (sign*(a[1]-depth)>=0) result.push(a);
    if ((a[1]-depth)*(b[1]-depth)<0) {
      const t=(depth-a[1])/(b[1]-a[1]);
      result.push([a[0]+t*(b[0]-a[0]),depth]);
    }
  }
  return result;
}

export function freightRoof(batch, w, ring, m) {
  const frame=ring.map(([x,z])=>{
    const dx=x-w.origin[0], dz=z-w.origin[1];
    return [dx*w.tx+dz*w.tz,dx*w.tz-dz*w.tx];
  });
  for (let i=1; i<roofProfile.length; i++) {
    const [lo,h0]=roofProfile[i-1], [hi,h1]=roofProfile[i];
    const height=d=>h0+(h1-h0)*(d-lo)/(hi-lo);
    const strip=halfRoof(halfRoof(frame,lo,1),hi,-1);
    const point=([u,d])=>w.point(u,height(d),-d);
    const roofRing=strip.map(p=>{const [x,,z]=point(p);return [x,z]});
    if (roofRing.length<3) continue;
    batch.floor(m.roof,roofRing,(x,z)=>height((x-w.origin[0])*w.tz-(z-w.origin[1])*w.tx));
    for (let j=0; j<strip.length; j++) {
      const a=strip[j], b=strip[(j+1)%strip.length];
      if (a[1]===b[1] && (a[1]===lo || a[1]===hi)) continue;
      batch.quad(m.concrete,point(a),point(b),w.point(b[0],eave,-b[1]),w.point(a[0],eave,-a[1]));
    }
  }
  // Square monitors over the central ridge, spaced from the orthophoto.
  for (const u of [-7.0,14.8,42.3,69.2,96.8,124.3,151.8,179.3]) {
    const radius=4.88, ridge=12.21, lip=11.16, d=24.6;
    w.box(m.frame,u-radius,u+radius,8.48,lip,-d-radius,-d+radius);
    for (const side of [-1,1]) {
      const edge=-d+side*radius;
      w.panel(m.cap,u-radius,u+radius,lip-.18,lip,edge+side*.04);
      for (let k=0; k<=8; k++) {
        const post=u-radius+k*radius/4;
        w.box(m.cap,post-.046,post+.046,9.15,lip-.15,edge-.06,edge+.06);
      }
      batch.quad(m.cap,w.point(u-radius-.12,ridge,-d),w.point(u+radius+.12,ridge,-d),
        w.point(u+radius+.12,lip,edge+side*.15),w.point(u-radius-.12,lip,edge+side*.15));
    }
    for (const end of [u-radius,u+radius]) batch.triangle(m.cap,
      w.point(end,lip,-d-radius),w.point(end,ridge,-d),w.point(end,lip,-d+radius));
  }
}
