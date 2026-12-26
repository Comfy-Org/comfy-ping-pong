import * as THREE from 'three';

// Heller Manus and Arquitectonica, The Infinity. OSM 421816061/2 give four
// rounded lobes, eleven chords per side, starting at the southeast waist.
// Keep the surveyed heights inclusive of the drum. Floor breaks, balcony
// recesses and the framed wing on Spear are estimated from the elevations.
const towers = new Map([[421816061, 40], [421816062, 35]]);
const wing = 191861045;
const at = ([x,z], y) => [x,y,z];
const mix = (a,b,t) => [a[0]+t*(b[0]-a[0]), a[1]+t*(b[1]-a[1])];

// A continuous strip around the lobes avoids restarting the window grid
// at every survey vertex. Two lights per chord, with a dark sill, opaque
// spandrel and occasional paired blinds. Mipmaps keep distant frames quiet.
function curtain(batch) {
  const canvas = document.createElement('canvas');
  const cols = 88, rows = 40;
  canvas.width = cols*12;
  canvas.height = rows*24;
  const g = canvas.getContext('2d');
  const rect = (color,x,y,w,h) => {
    g.fillStyle = color;
    g.fillRect(x,y,w,h);
  };
  for (let i=0; i<cols; i++) {
    const x=i*12, u=(i%22+.5)/22;
    const light = .5+.5*Math.cos((u-.39)*Math.PI*2);
    const sheen = Math.exp(-((u-.28)**2)*110);
    for (let j=0; j<rows; j++) {
      const y=canvas.height-(j+1)*24;
      const blind = ((i>>1)*43+j*79+(j^(i>>1))*17)%97;
      const sky = .075+.23*j/rows+.17*light+.34*sheen;
      rect('#102e34',x,y,12,24);
      rect('rgba(136,216,211,'+sky+')',x,y,12,23);
      rect('#163e46',x,y+18,12,5);
      rect('rgba(138,185,196,'+(.05+.45*sky)+')',x,y+19,12,4);
      if (blind<18) rect('rgba(201,229,215,.48)',x,y+1,12,blind<10 ? 17 : 8);
      if (i%3===1) rect('rgba(9,31,41,.22)',x,y,12,18);
      rect('#19353d',x,y,12,1);
      rect('#19353d',x,y,1,23);
      rect('rgba(179,220,221,.4)',x+1,y,1,23);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const glass = new THREE.MeshLambertMaterial({
    map, emissiveMap:map, emissive:'#aaaeb2', side:THREE.DoubleSide,
  });
  const uv=[];
  batch.surfaceUVs.set(glass,uv);
  return (a,b,lo,hi,column,count,floors,first=0) => {
    batch.quad(glass,at(a,lo),at(b,lo),at(b,hi),at(a,hi));
    const u=column/cols, v=first/rows, r=u+count/cols, t=v+floors/rows;
    uv.push(u,v,r,v,r,t,u,v,r,t,u,t);
  };
}

export function buildInfinity(batch,street,bay,project,solid,modeled) {
  // The balcony indices refer to the detailed, closed 44-edge outline.
  const parts=street.filter(b=>b.id===wing || (towers.has(b.id) && b.p.length===45));
  if (!parts.length) return;
  const pane=curtain(batch);
  const rim=solid('#ecf2f0'), shadow=solid('#21383e'), rail=solid('#63878d');
  rail.emissive.set('#304045');
  rim.emissive.set('#767a79');
  const face=(mat,a,b,lo,hi)=>batch.quad(mat,at(a,lo),at(b,lo),at(b,hi),at(a,hi));
  const ledge=(mat,a,b,c,d,y)=>batch.quad(mat,at(a,y),at(b,y),at(c,y),at(d,y));

  function shaft(ring,h,floors) {
    const center=mix(ring[0],ring[22],.5);
    const base=4.8, roof=h-4.1, pitch=(roof-base)/(floors-1);
    const upper=roof-11*pitch;
    // The upper eleven balconies follow the concave glass between lobes.
    // Each recessed stack has two returns and a continuous silver edge.
    for (let i=0; i<ring.length; i++) {
      const a=ring[i], b=ring[(i+1)%ring.length];
      const local=i%11;
      // Narrow full-height stacks flank the broad upper balconies on
      // the street ends. Leave the long curved side lights uninterrupted.
      const end=i<11 || (i>=22 && i<33);
      const upperBay=local<2 || local>=9;
      const sideBay=end ? local===3 : local===7;
      const start=upperBay ? upper : base;
      const near=mix(a,center,.085), far=mix(b,center,.085);
      const columnEnd=local%2===0 ? mix(near,far,.18) : near;
      face(shadow,columnEnd,far,0,base);
      ledge(rim,a,b,far,near,base);
      if (columnEnd!==near) face(rim,near,columnEnd,0,base);
      if (!sideBay) {
        pane(a,b,base,upperBay ? upper : roof,i*2,2,upperBay ? floors-12 : floors-1);
      }
      if (!upperBay && !sideBay) continue;
      face(shadow,near,far,start,roof);
      if (sideBay || local===9) face(rim,a,near,start,roof);
      if (sideBay || local===1) face(rim,b,far,start,roof);
      if (local===9 || local===1) {
        const edge=local===9 ? a : b;
        const lip=mix(edge,center,-.014);
        face(rim,edge,lip,base,roof);
      }
      const count=upperBay ? 11 : floors-1;
      for (let j=0; j<count; j++) {
        const y=start+j*pitch;
        ledge(rail,a,b,far,near,y);
        face(rim,a,b,y,y+.32);
        face(rail,a,b,y+.32,y+1.07);
        face(rim,a,b,y+1.07,y+1.21);
      }
    }
    batch.floor(shadow,ring,roof);
    // Set the fluted mechanical screen behind the four glass shoulders.
    const drum=Array.from({length:48},(_,i)=>{
      const t=i*Math.PI/24;
      return [center[0]+13.2*Math.cos(t),center[1]+13.2*Math.sin(t)];
    });
    for (let i=0; i<drum.length; i++) {
      const a=drum[i], b=drum[(i+1)%drum.length], seam=mix(a,b,.93);
      face(rim,a,seam,roof,h);
      face(rail,seam,b,roof,h);
    }
    batch.floor(rim,drum,h);
  }

  // The low Spear wing has two scales of white frames. Step the top
  // storeys back behind the main cornice and shift the grid on the roof.
  function frontage(ring,h) {
    const base=4.2, terrace=h-5.2;
    const center=mix(ring[2],ring[9],.5);
    const upper=ring.map(p=>mix(p,center,.12));
    for (let i=0; i<ring.length; i++) {
      const a=ring[i], b=ring[(i+1)%ring.length];
      const dx=b[0]-a[0], dz=b[1]-a[1], length=Math.hypot(dx,dz);
      const bays=Math.max(1,Math.round(length/7.4));
      const inset=(p,d)=>[p[0]-dz*d/length,p[1]+dx*d/length];
      const A=inset(a,.62), B=inset(b,.62);
      pane(A,B,0,base-.68,0,bays*5,1);
      pane(A,B,base,terrace-.68,22,bays*5,4,11);
      face(rim,a,A,0,terrace);
      face(rim,b,B,0,terrace);
      for (let j=0; j<bays; j++) {
        const u=mix(a,b,j/bays), v=mix(a,b,j/bays+.82/length);
        face(rim,u,v,base,terrace-.68);
        if (j>0) face(rim,u,inset(u,.62),base,terrace-.68);
        face(rim,v,inset(v,.62),base,terrace-.68);
      }
      for (const y of [base,terrace]) {
        face(rim,a,b,y-.68,y);
        ledge(shadow,a,b,B,A,y-.68);
        if (y===base) ledge(rim,a,b,B,A,y);
      }
      const C=upper[i], D=upper[(i+1)%ring.length];
      const modules=Math.max(1,bays-1);
      pane(C,D,terrace,h-.52,44,modules*6,2,23);
      face(rim,C,D,h-.52,h);
      for (let j=0; j<modules; j++) {
        const u=mix(C,D,j/modules), v=mix(C,D,j/modules+.75/length);
        const left=inset(u,-.21), right=inset(v,-.21);
        face(rim,left,right,terrace,h);
        face(rim,right,v,terrace,h);
        face(rim,u,left,terrace,h);
      }
    }
    batch.floor(rail,ring,terrace);
    batch.floor(shadow,upper,h);
  }

  for (const building of parts) {
    const ring=building.p.slice(0,-1).map(project);
    if (building.id===wing) frontage(ring,building.h);
    else shaft(ring,building.h,towers.get(building.id));
    modeled.add(building.p);
    // The bay data also contains simplified copies of these same outlines.
    // Exclude them only when their detailed street geometry is installed.
    const [e,n]=building.p[0];
    for (const other of bay) {
      if (other.p[0][0]===e && other.p[0][1]===n) modeled.add(other.p);
    }
  }
}
