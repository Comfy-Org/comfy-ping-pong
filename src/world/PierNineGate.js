import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// Rivera's elevation and Tfinc's oblique view show a raised slatted door
// and flared guards at the arch feet. Retain the game's glazed closure at
// the back of the recess. Sections and small hardware are estimates.
const floor=.054, gate=-4.55;
const stiles=[-4.52,-2.33,-.97,0,.97,2.33,4.52];
const rails=[.26,2.46,3.89,5.16];
const casting={width:.16,halfLength:.37,center:-.20};
const shoeHalfWidth=x=>x===0 ? .14 : .074;

// The waterfront sits outside the dynamic shadow camera. One local mask
// shades the original paving and its joints without changing foot height.
function gateShade(batch,w,r){
  const width=512,height=256,reach=1.25;
  const pixels=new Uint8Array(width*height*4);
  for(let j=0;j<height;j++){
    const d=gate+(reach-gate)*(j+.5)/height;
    const light=THREE.MathUtils.smoothstep(d,gate,reach);
    for(let i=0;i<width;i++){
      const x=(2*(i+.5)/width-1)*(r+.45);
      const edge=r-Math.abs(x);
      const jamb=Math.hypot(Math.max(0,edge),Math.max(0,d));
      // Follow the skirt's footprint, including the two clipped corners.
      const along=Math.abs(d-casting.center);
      const taper=THREE.MathUtils.smoothstep(along,.71*casting.halfLength,casting.halfLength);
      const foot=Math.hypot(Math.max(0,edge-casting.width*(1-.32*taper)),
        Math.max(0,along-casting.halfLength));
      let transmission=1-.76*(1-light)*(1-THREE.MathUtils.smoothstep(-edge,0,.4));
      transmission*=1-.6*Math.exp(-jamb*5.5);
      transmission*=1-.86*Math.exp(-foot*17)-.12*Math.exp(-foot*3.4);
      const sill=d-gate;
      if(sill<.65){
        transmission*=1-.86*Math.exp(-Math.max(0,sill-.11)*11);
        for(const x0 of stiles){
          const offset=Math.hypot(Math.max(0,Math.abs(x-x0)-shoeHalfWidth(x0)),Math.max(0,sill-.16));
          transmission*=1-.8*Math.exp(-offset*16);
        }
      }
      pixels[4*(j*width+i)+3]=Math.round(255*(1-transmission));
    }
  }
  const map=new THREE.DataTexture(pixels,width,height);
  map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  const shade=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  batch.surfaceUVs ??= new Map();
  batch.surfaceUVs.set(shade,[0,0,0,1,1,1,0,0,1,1,1,0]);
  const p=(x,d)=>w.point(x,floor+.006,d);
  batch.quad(shade,p(-r-.45,gate),p(-r-.45,reach),p(r+.45,reach),p(r+.45,gate));
}

// A low cast wheel guard with a flared skirt and radiused shoulders.
// The skirt sits inside the gate foot colliders in allowPierNine.
function guard(batch,w,side,r,iron,edge){
  const {width,halfLength,center}=casting;
  const profile=[[floor,width,halfLength],[.096,width,halfLength],[.113,.154,.36],
    [.128,.138,.34],[.164,.133,.31],[.214,.13,.25],[.26,.125,.206],
    [.30,.12,.178],[.34,.114,.166],[.50,.106,.16],[.532,.113,.169],
    [.55,.113,.169],[.568,.10,.15],[.59,.078,.134]];
  const rings=profile.map(([y,x,d])=>{
    const at=(u,v)=>w.point(side*(r-u),y,center+v);
    return [at(0,-d),at(x*.68,-d),at(x*.9,-d*.91),at(x,-d*.71),
      at(x,d*.71),at(x*.9,d*.91),at(x*.68,d),at(0,d)];
  });
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    for(let k=0;k<a.length-1;k++)
      batch.quad(i===2||i===10||i===12?edge:iron,a[k],a[k+1],b[k+1],b[k]);
  }
  const top=rings.at(-1);
  for(let i=1;i<top.length-1;i++)batch.triangle(iron,top[0],top[i],top[i+1]);
  // A pair of web stiffeners ties the broad foot into the guide socket.
  for(const sign of [-1,1]){
    const rib=x=>[[.114,.346],[.114,.15],[.444,.15],[.22,.234]]
      .map(([y,d])=>w.point(side*(r-x),y,center+sign*d));
    const a=rib(.058),b=rib(.089);
    batch.quad(iron,...a);
    batch.quad(iron,...b);
    for(const k of [2,3])batch.quad(edge,a[k],b[k],b[(k+1)%4],a[(k+1)%4]);
  }
}

// Keep the shader's pane boundaries on the actual bars. The narrow
// centre pair and the wide fixed lights catch the skyline differently.
function glazedBays(batch,w,glass,iron,edge,rubber){
  for(let i=1;i<stiles.length;i++){
    const left=stiles[i-1],right=stiles[i];
    const a=left+(left===0 ? .064 : .046),b=right-(right===0 ? .064 : .046);
    for(let j=1;j<rails.length;j++){
      const lo=rails[j-1]+(j===1?0:.097),hi=rails[j];
      glass.addPanel(w,[a,b],[lo,hi],{columns:[i-1,i],rows:[j-1,j],
        depth:gate,filter:[.045,.054,.061],interiorGlow:.002});
      // Mitred glazing stops with a recessed rubber seal. The lower
      // bevel catches daylight from the pavement below the vault.
      const ring=(inset,d)=>[[a+inset,lo+inset],[b-inset,lo+inset],
        [b-inset,hi-inset],[a+inset,hi-inset]].map(([x,y])=>w.point(x,y,gate+d));
      const lip=ring(0,.075),slope=ring(.024,.032),seal=ring(.037,.007);
      for(let k=0;k<4;k++){
        const n=(k+1)%4;
        batch.quad(k===0?edge:iron,lip[k],lip[n],slope[n],slope[k]);
        batch.quad(rubber,slope[k],slope[n],seal[n],seal[k]);
      }
    }
    // Recessed sill sections stay inside the existing post shoes.
    const x0=left+shoeHalfWidth(left),x1=right-shoeHalfWidth(right);
    const at=(x,y,d)=>w.point(x,y,gate+d);
    w.box(rubber,x0,x1,floor,.098,gate-.01,gate+.115);
    batch.quad(iron,at(x0,.091,.115),at(x1,.091,.115),at(x1,.064,.148),at(x0,.064,.148));
    w.box(edge,x0,x1,floor,.064,gate+.113,gate+.148);
  }
  for(const x of stiles){
    const half=shoeHalfWidth(x);
    w.box(iron,x-half,x+half,floor,.096,gate-.03,gate+.16);
    for(const sign of [-1,1]){
      const [u,,v]=w.point(x+sign*(half-.027),0,gate+.135);
      turned(batch,edge,u,v,[[.096,.019],[.10,.019],[.101,.014],[.112,.014],[.113,0]],6);
    }
  }
}

export function buildPierNineGate(batch,w,solid,glass,r,spring,rise){
  const steel=solid('#20272a',.52),iron=solid('#333a3d',.56);
  const edge=solid('#818989',.44),rubber=solid('#171b1e',.86);
  const slat=solid('#44484e',.65);
  gateShade(batch,w,r);

  // Folded shutter courses run into the vault. Each lip narrows with
  // the arch, and the bottom channel projects ahead of the dark transom.
  w.panel(steel,-r,r,5.16,9.48,gate-.02);
  for(let y=6.48;y<spring+rise-.08;y+=.092){
    const span=r*Math.sqrt(1-((y+.08-spring)/rise)**2);
    w.panel(iron,-span,span,y,y+.078,gate+.04);
    batch.quad(steel,w.point(-span,y,gate+.04),w.point(span,y,gate+.04),
      w.point(span,y+.022,gate+.074),w.point(-span,y+.022,gate+.074));
  }
  w.box(steel,-r,r,5.37,6.48,gate-.02,gate+.28);
  // Fold the projecting rail back under the raised shutter. Clip the
  // ends to the curve of the lining so the folds die into both jambs.
  const spanAt=height=>r*Math.sqrt(1-((height-spring)/rise)**2)+.01;
  const section=[[6.49,.28],[6.46,.38],[6.43,.38],[6.42,.35],
    [6.16,.35],[6.12,.31],[6.12,.28]];
  for(let i=1;i<section.length;i++){
    const [h,d]=section[i-1],[y,t]=section[i];
    const top=spanAt(h),bottom=spanAt(y);
    batch.quad(i===2?edge:slat,w.point(-top,h,gate+d),w.point(top,h,gate+d),
      w.point(bottom,y,gate+t),w.point(-bottom,y,gate+t));
  }
  w.box(iron,-r,r,5.37,5.49,gate+.25,gate+.34);
  w.box(edge,-r,r,5.47,5.49,gate+.34,gate+.355);
  w.box(rubber,-r,r,5.29,5.38,gate+.23,gate+.31);
  // The underside is visible from directly beneath the beam.
  w.box(iron,-r,r,5.285,5.33,gate+.052,gate+.224);
  w.box(steel,-r,r,5.32,5.38,gate+.018,gate+.064);
  w.box(steel,-.13,.13,6.37,6.49,gate+.35,gate+.4);

  // Set the glass back from the frame and keep the centre seam closed.
  w.panel(rubber,-r,r,floor,5.18,gate-.04);
  glazedBays(batch,w,glass,iron,edge,rubber);
  for(const x of stiles){
    if(!x)continue;
    w.box(steel,x-.046,x+.046,floor,5.24,gate-.025,gate+.096);
    w.box(iron,x-.025,x+.025,.17,5.21,gate+.096,gate+.112);
  }
  for(const y of rails.slice(1)){
    w.box(steel,-r,r,y,y+.097,gate-.036,gate+.081);
    w.box(iron,-r,r,y+.076,y+.097,gate+.081,gate+.102);
  }
  for(const side of [-1,1]){
    const span=(a,b)=>side===1?[a,b]:[-b,-a];
    const bar=(mat,a,b,y,h,back,front)=>w.box(mat,...span(a,b),y,h,gate+back,gate+front);
    guard(batch,w,side,r,iron,edge);
    bar(iron,4.53,r,floor,5.32,0,.17);
    bar(edge,4.52,4.55,.15,5.26,.17,.19);
    // Turn the seal back against the shaded lining at each jamb.
    bar(rubber,4.604,r,floor,4.8,.17,.207);
    bar(steel,4.55,4.61,floor,.29,.17,.19);
    bar(steel,.009,.064,.09,2.46,0,.12);
    bar(steel,.009,4.53,.09,.25,0,.097);
    bar(iron,.009,4.53,.23,.26,.097,.115);
    bar(iron,.009,.97,.94,1.035,0,.105);
    bar(edge,.064,.92,1.028,1.039,.105,.114);
    // Fold the kick plates under the glass, with a separate leaf at
    // each side of the centre seam and a dark drain below the lip.
    bar(steel,.074,.916,.114,.213,.097,.112);
    bar(iron,.087,.903,.125,.202,.112,.119);
    bar(edge,.065,.92,.25,.26,.115,.123);
    for(const y of [.32,1.17,2.15]){
      bar(iron,.857,.99,y,y+.085,.096,.133);
      const [hx,,hz]=w.point(side*.947,y,gate+.145);
      turned(batch,edge,hx,hz,[[y-.024,.016],[y-.012,.024],[y,.019],
        [y+.085,.019],[y+.089,.022],[y+.099,.022],[y+.105,0]],8);
    }
    const point=(y,offset)=>w.point(side*.145,y,gate+offset);
    const [px,,pz]=point(1,.185);
    turned(batch,edge,px,pz,[[.977,0],[.98,.015],[.99,.019],
      [1.39,.019],[1.399,.015],[1.401,0]],10);
    for(const y of [1,1.38]){
      bar(rubber,.096,.194,y-.049,y+.049,0,.116);
      bar(iron,.101,.189,y-.044,y+.044,.116,.126);
      bar(edge,.122,.168,y-.023,y+.023,.126,.139);
      beam(batch,edge,point(y,.12),point(y,.185),.035);
    }
    // A slim shutter guide follows each jamb down to the flared casting.
    w.box(steel,...span(r-.055,r),.55,4.88,-.33,-.19);
    for(const d of [-.33,-.22]){
      w.box(iron,...span(r-.084,r-.054),.55,4.85,d,d+.04);
      w.box(edge,...span(r-.085,r-.079),.55,4.85,d+.035,d+.042);
    }
    for(const y of [.84,2.02,3.20,4.38]){
      w.box(iron,...span(r-.09,r),y,y+.074,-.41,-.13);
      w.box(edge,...span(r-.089,r-.03),y+.074,y+.083,-.41,-.13);
      for(const d of [-.37,-.165])w.box(edge,...span(r-.097,r-.09),y+.022,y+.052,d-.015,d+.015);
    }
  }
  w.box(steel,-.064,.064,2.46,5.23,gate,gate+.12);
}
