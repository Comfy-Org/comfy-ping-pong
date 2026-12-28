import * as THREE from 'three';
import { pierPoint } from './PierOne.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';

function tiledFinish(url) {
  const texture = new THREE.TextureLoader().load(url);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

// North elevation from the September 2025 NorCal Aerial Vision views of Pier 17,
// checked against the street-height TEF Swissnex photo. Distances run from the
// bay corner toward the city. Panel depths and roof plant sizes are estimates.
export function buildObservatoryExterior(batch, wall, width, solid) {
  const origin = pierPoint([-583.90,244]);
  const probe = new RoomReflectionProbe(new URL('./textures/observatory-lagoon-reflection.webp', import.meta.url).href, {
    origin, axis:[1,0], min:[-55,-2.2,-65], max:[55,31,65], capture:[0,5.95,0],
  });
  function glass(tint, opacity) {
    const material = solid(tint,.23);
    material.name = 'Observatory corner glazing';
    material.transparent = true;
    material.opacity = opacity;
    material.depthWrite = false;
    material.forceSinglePass = true;
    probe.apply(material,{strength:.82, blur:.24, normalWeight:.76, backOpacity:.16});
    return material;
  }
  const vision = glass('#254752',.90), transom = glass('#3d6571',.96);
  const lowerGlass = glass('#162b34',.95);
  const sash = solid('#293037'), fascia = solid('#576d7c',.46);
  const finish = tiledFinish(new URL('./textures/observatory-panel-finish.webp', import.meta.url).href);
  finish.repeat.set(.42,.48);
  const panels = ['#41586a','#465c6d','#495f70','#293f50','#304759'].map(color=>{
    const mat = solid(color,.62);
    mat.name = 'Observatory charcoal cladding';
    mat.map = finish;
    mat.userData = {wallTiling:true, wallBasis:[wall.tx,wall.tz]};
    return mat;
  });
  const end = wall.length, east = 5.60, west = 20.07;
  const rows = [.11,3.24,4.12,4.47,8.05,8.94,10.115];
  wall.box(sash,east,west,.07,10.15,-.15,-.026);
  // Open joints divide the flat rainscreen into leaves aligned with the
  // transoms. A dark backing closes the joints when viewed from indoors.
  for(let i=0;i<10;i++){
    const a=east+(west-east)*i/10, b=east+(west-east)*(i+1)/10;
    for(let j=1;j<rows.length;j++){
      if(j===3)continue; // continuous silver slab cover
      const tone = j<=2 ? 3+(i%2) : (i+Math.floor(i/3)+j)%3;
      wall.panel(panels[tone],a+.008,b-.008,rows[j-1]+.008,rows[j]-.008,0);
    }
  }
  // Closed service leaves in the lower solid section, just behind the trim.
  for(const [a,b] of [[6.18,8.15],[19.35,20.04]]) {
    wall.panel(sash,a,b,.075,3.25,.012);
    wall.panel(panels[4],a+.026,b-.026,.10,3.215,.024);
  }
  function cornerWindows(a,b) {
    const columns=4, pitch=(b-a)/columns;
    for(const [lo,hi,mat] of [[.10,4.12,lowerGlass],[4.47,8.05,vision],[8.05,8.94,transom],[8.94,10.12,transom]]){
      wall.panel(mat,a,b,lo,hi,-.045);
    }
    for(let i=0;i<=columns;i++){
      const x=a+i*pitch;
      wall.box(sash,x-.025,x+.025,.08,10.13,-.13,.025);
    }
    for(const h of [.10,3.24,8.05,8.94])
      wall.box(sash,a,b,h-.022,h+.022,-.11,.026);
  }
  cornerWindows(.08,east);
  cornerWindows(west,end-.08);
  for(const x of [0,end])wall.box(sash,x-.075,x+.075,.07,10.15,-.11,.026);
  wall.box(fascia,0,end,4.12,4.47,-.14,.064);
  wall.box(sash,0,end,4.105,4.132,-.10,.068);

  buildRoof(batch,wall,width,solid,fascia);
  return vision;
}

function buildRoof(batch,wall,width,solid,fascia) {
  const roof = solid('#a5aaac'), curb = solid('#536066');
  roof.name = 'Observatory roof membrane';
  roof.map = tiledFinish(new URL('./textures/observatory-roof-membrane.webp', import.meta.url).href);
  roof.map.repeat.set(.22,.22);
  roof.map.rotation=-Math.atan2(wall.tz,wall.tx);
  roof.userData.groundTiling = true;
  const end = wall.length;
  wall.box(roof,0,end,10.105,10.17,-width,0);
  for(const offset of [0,-width])
    wall.box(fascia,-.035,end+.035,10.12,10.225,offset-.048,offset+.048);
  for(const x of [0,end])
    wall.box(fascia,x-.035,x+.035,10.12,10.225,-width,0);

  const zinc=solid('#b9cbd2',.5), body=solid('#91acba'), grille=solid('#485a64');
  // The air handler stands back from the north parapet. The intake hood
  // pitches down toward the bay and feeds a low rectangular duct beside it.
  wall.box(curb,12.2,17.8,10.17,10.40,-6.3,-3.14);
  wall.box(body,13.32,17.70,10.40,12.22,-6.22,-3.20);
  wall.box(zinc,13.28,17.74,12.22,12.30,-6.28,-3.15);
  const hood=(x,y,d)=>wall.point(x,y,d);
  for(const d of [-6.20,-3.23])
    batch.quad(body,hood(12.20,10.42,d),hood(13.34,10.42,d),hood(13.34,12.22,d),hood(12.20,11.46,d));
  batch.quad(zinc,hood(12.16,11.46,-3.19),hood(13.34,12.26,-3.19),hood(13.34,12.26,-6.24),hood(12.16,11.46,-6.24));
  wall.box(grille,12.22,12.26,10.44,11.44,-6.16,-3.26);
  for(let i=0;i<8;i++){
    const y=10.49+i*.112;
    wall.box(zinc,12.178,12.24,y,y+.026,-6.13,-3.29);
  }
  // The supply duct turns back across the roof; short sleepers carry it
  // above the membrane. A second, lower cabinet faces the north parapet.
  wall.box(body,3.20,13.40,10.39,11.02,-5.71,-4.75);
  wall.box(body,2.27,3.23,10.39,11.02,-9.50,-4.75);
  for(let s=3.22;s<12.20;s+=1.48)
    wall.box(zinc,s,s+.046,10.38,11.04,-5.73,-4.73);
  for(const s of [2.46,5.52,8.60,11.68])
    wall.box(curb,s,s+.22,10.17,10.40,-5.80,-4.66);
  wall.box(curb,2.46,2.68,10.17,10.40,-9.36,-8.45);
  wall.box(curb,6.32,7.65,10.17,10.36,-2.14,-.82);
  wall.box(zinc,6.29,7.68,10.36,11.55,-2.18,-.79);
  wall.box(grille,6.26,6.30,10.48,11.36,-2.05,-.94);
  wall.box(body,12.98,15.67,10.39,11.52,-3.22,-1.91);
  wall.box(zinc,12.94,15.71,11.52,11.58,-3.25,-1.87);
  wall.box(curb,13.20,15.40,10.17,10.40,-3.15,-2.02);
  for(let s=14.38;s<17.65;s+=1.06)
    wall.box(zinc,s,s+.028,10.42,12.22,-3.23,-3.18);
}

// The bay gallery drops from the high glass room to the shed eave.
// Fit the narrower roof and both terrace setbacks to the aerial and
// EHDD section C. The framing depths and rake are estimates. The front
// wall's inward normal runs along the pier, toward the bay.
export function buildBayTerrace(batch,front,tower,shed,depth,m){
  const {frame,cap,ceiling,glass,cornerGlass,slab}=m;
  const near=8.66,far=22.44;
  const point=(x,d,h)=>front.point(x,h,-d);
  const box=(mat,x1,x2,d1,d2,lo,hi)=>front.box(mat,x1,x2,lo,hi,-d2,-d1);
  const height=x=>9.18-1.20*(x-tower)/(shed-tower);
  const at=(x,d,y)=>point(x,d,height(x)+y);
  function plane(mat,x1,x2,d1,d2,y){
    batch.quad(mat,at(x1,d1,y),at(x1,d2,y),at(x2,d2,y),at(x2,d1,y));
  }
  function rake(mat,d,lo,hi){
    batch.quad(mat,at(tower,d,lo),at(shed,d,lo),at(shed,d,hi),at(tower,d,hi));
  }
  // Fold the zinc roof over the glass. Close the high end above the
  // passage and seat the low end on the shed's concrete wall.
  const lip=.24;
  plane(cap,tower,shed,near-lip,far+lip,0);
  plane(ceiling,tower,shed,near-lip,far+lip,-.37);
  box(frame,tower-.10,tower+.02,near,far,height(tower)-.37,10.16);
  box(slab,shed-.22,shed+.05,near-lip,far+lip,4.46,height(shed));
  for(let j=1;j<22;j++){
    const d=near-lip+(far-near+2*lip)*j/22;
    plane(slab,tower,shed,d-.018,d+.018,.035);
    rake(frame,d-.018,0,.035);
    rake(frame,d+.018,0,.035);
  }
  for(const [d,sign,pane] of [[near,-1,glass],[far,1,cornerGlass]]){
    const edge=d+sign*lip;
    rake(frame,edge,-.37,0);
    rake(cap,edge+sign*.018,-.27,-.055);
    const pitch=(shed-tower)/14;
    for(let i=0;i<14;i++){
      const a=tower+i*pitch,b=a+pitch;
      // The reflection probe makes back faces nearly transparent.
      const [l,r]=sign<0?[a,b]:[b,a];
      batch.quad(pane,point(l,d,4.54),point(r,d,4.54),at(r,d,-.37),at(l,d,-.37));
      box(frame,a-.034,a+.034,d-.064,d+.064,4.46,height(a)-.35);
      if(i%3===0)box(cap,a-.085,a+.085,d-.10,d+.10,4.46,height(a)-.37);
    }
    box(frame,tower,shed,d-.065,d+.065,4.46,4.6);
    rake(frame,d+sign*.04,-1.09,-1.03);
    // Exposed slab edge, recessed guard and clear terrace on each side.
    const rim=sign<0?0:depth,rail=rim-sign*.14;
    box(cap,tower,shed,rim-.05,rim+.05,4.18,4.55);
    box(frame,tower,shed,rail-.05,rail+.05,4.46,4.62);
    box(cap,tower,shed,rail-.035,rail+.035,5.53,5.60);
    for(let i=0;i<14;i++){
      const x=tower+i*pitch;
      box(frame,x,x+.04,rail-.034,rail+.034,4.59,5.54);
      front.panel(glass,x+.04,x+pitch,4.62,5.53,-rail);
    }
  }
  return [near,far];
}
