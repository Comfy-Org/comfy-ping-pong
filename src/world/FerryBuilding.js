// West elevation and ground-floor public passage. Local metres follow the
// terminal outline (OSM 558731934) and indoor corridor (1189071474).
// Port of SF, Ferry Building SOIS memorandum (2024), fig. 2, gives the bay uses.
// Cornice, arch and glazing dimensions are estimates from the west elevation.
import * as THREE from 'three';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { promenadeAggregate, promenadeFinishShader, planterV, galleryPostPitch, galleryPostLine, promenadeZone, allowBaysideWalk, buildBaysideWalk } from './FerryPromenade.js';
import { addMarketCartCollisions, buildMarketplace, marketFinish, marketBounds, marketZone } from './FerryMarketplace.js';
import { northArcadeZone, allowNorthArcade, buildNorthArcade, restaurantBays, arcadePaving,
  portalHalf, portalHead, isPortalCenter, westOpeningGLSL } from './FerryNorthArcade.js';
import { sidePassages, allowSidePassages, buildSidePassages, outsideOpenings, passageZone } from './FerrySidePassages.js';
import { StreetReflections } from './StreetReflections.js';
import { beam, turned } from './WaterfrontFixtures.js';

const origin = [-415.1,-229.2];
const angle = Math.atan2(34.3,198.6);
const cs = Math.cos(angle), sn = Math.sin(angle);
function point(u,v) {
  return [origin[0]+u*cs+v*sn, origin[1]+u*sn-v*cs];
}
function rectangle(a,b,front,back) {
  return [point(a,front),point(b,front),point(b,back),point(a,back)];
}
const bays = [-21.9,-14.2,-4.9,4.9,14.2,21.9];
// Local wharf coordinates span the seven bays with six café lights apiece.
const cafeGalleryMin=-5*galleryPostPitch, cafeGalleryMax=2*galleryPostPitch;
// The central bay has open doors below a continuous transom. Use the same
// jamb line for the visible framing and the collision strips on either side.
const bayDoorHalf = 2.75;
// Estimated from the short elevation seen from Steuart Tower. Both ends
// open onto the existing paved apron between the front pier and rear jamb.
const returnStart = .77, returnEnd = 7.07, returnFace = 22.54;
const portico = {id:'ferry-portico',name:'Ferry Building · West Entrance'};
const passage = {id:'ferry-passage',name:'Ferry Building · Central Passage'};
const publicAreas = [
  [-22,22,-5.6,8.95],[-3.95,4.1,8.5,21.85],[-13.4,13.35,21.45,29.25],
  [-3.6,2.45,29,47.6],[-13.4,12.9,47.25,55.95],[-2.8,2.8,55.5,58.0]
];
export function ferryBuildingZone(x,z) {
  const dx=x-origin[0], dz=z-origin[1], u=dx*cs+dz*sn, v=dx*sn-dz*cs;
  const outside = promenadeZone(u,v);
  if (outside) return outside;
  if (u>=marketBounds[0] && u<=marketBounds[1] && v>=marketBounds[2] && v<=marketBounds[3]) return marketZone;
  const side=passageZone(u,v) || northArcadeZone(u,v);
  if(side)return side;
  if (Math.abs(u)>22 || v<0 || v>58) return null;
  return publicAreas.some(([a,b,c,d])=>u>=a && u<=b && v>=c && v<=d) ? (v<9 ? portico : passage) : null;
}
function block(colliders,ring,name) {
  const xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]);
  colliders.push({minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),name});
}
export function allowFerryBuilding(extend,colliders) {
  allowNorthArcade(rectangle,extend,colliders,block);
  allowSidePassages(rectangle,point,extend,colliders,block);
  addMarketCartCollisions(rectangle,block,colliders);
  allowFootprint(rectangle(...marketBounds),extend,.15);
  for(const u of [marketBounds[0],marketBounds[1]]){
    allowFootprint(rectangle(u-2.2,u+2.2,23.85,26.75),extend,.12);
    for(const [a,b] of [[21.3,23.85],[26.75,29.35]]){
      for(let v=a;v<b;v+=.65) block(colliders,rectangle(u-.1,u+.1,v,Math.min(b,v+.65)),'market entry sidelight');
    }
  }
  allowBaysideWalk(rectangle,extend,colliders,block);
  for (const area of publicAreas) allowFootprint(rectangle(...area),extend,.16);
  // Span the stepped ends of the controller's axis-aligned walk rectangles.
  // Each connector fits inside both adjoining rooms at their shared doorway.
  for (const [u0,u1,v] of [[-1,1,9],[-3.5,3.5,21.7],[-3.2,2.2,29.2],[-3.2,2.2,47.4],[-2.6,2.6,55.9]]) {
    allowFootprint(rectangle(u0,u1,v-2,v+2),extend,.05);
  }
  for (const [a,b] of [[-13.4,-bayDoorHalf],[bayDoorHalf,12.9]]) {
    for(let u=a;u<b;u+=.7) block(colliders,rectangle(u,Math.min(b,u+.7),56.10,56.25),'bayside glazing');
  }
  for (const u of bays) block(colliders,rectangle(u-.77,u+.77,-1,.77),'portico pier');
  // Bridge the narrow seams between the apron, portico and north arcade.
  for (const sign of [-1,1]) {
    allowFootprint(rectangle(sign*20,sign*27,returnStart+.4,returnEnd-.4),extend,.16);
    block(colliders,rectangle(sign*21.8,sign*(returnFace+.14),returnEnd,8.9),'portico return');
  }
  allowFootprint(rectangle(23.5,27,-5.6,returnEnd-.4),extend,.16);
  // Split the jamb collision along the rotated frame, leaving the centre doors open.
  for (const [a,b] of [[-21.8,-1.12],[1.12,21.8]]) {
    for (let u=a;u<b;u+=.7) block(colliders,rectangle(u,Math.min(b,u+.7),8.88,9.02),'entrance glazing');
  }
  // The office stairs and the bank of lifts have their own entrance bays.
  block(colliders,rectangle(5.7,13.3,2.8,8.95),'office stairs');
}

const archSegments=16;
function arch(batch,w,m,u,base,spring,r,top,depth,glazed,verticalBars=false) {
  // True opening with a recessed reveal. Upper windows have fanlights.
  const p=(x,y,d)=>w.point(x,y,-d);
  const arc=(a,radius,d)=>p(u+radius*Math.cos(a),spring+radius*Math.sin(a),d);
  const segments=archSegments;
  for(let i=0;i<segments;i++) {
    const a=i*Math.PI/segments,b=(i+1)*Math.PI/segments;
    const A=arc(a,r,depth), B=arc(b,r,depth);
    batch.quad(m.stone,A,B,p(u+r*Math.cos(b),top,depth),p(u+r*Math.cos(a),top,depth));
    batch.quad(m.reveal,A,B,arc(b,r,depth+.43),arc(a,r,depth+.43));
    batch.quad(m.trim,arc(a,r,depth-.06),arc(b,r,depth-.06),arc(b,r+.16,depth-.06),arc(a,r+.16,depth-.06));
    if(glazed) {
      batch.triangle(m.glass,p(u,spring,depth+.36),arc(a,r,depth+.36),arc(b,r,depth+.36));
      if(!verticalBars && i%2===0) batch.triangle(m.sash,p(u,spring,depth+.33),arc(a,r,depth+.33),arc(a+.025,r,depth+.33));
    }
  }
  if(glazed && base < spring) {
    w.panel(m.glass,u-r,u+r,base,spring,-depth-.35);
    for(const x of [-.5,0,.5]) {
      const head=verticalBars ? spring+r*Math.sqrt(1-x*x) : spring;
      w.panel(m.sash,u+x*r-.039,u+x*r+.039,base,head,-depth-.31);
    }
    w.panel(m.sash,u-r,u+r,spring-.09,spring,-depth-.32);
  }
}

// Stepped architrave and projecting keystone around the west entrance fanlights.
function westArchMolding(batch, wall, material, center, radius, spring) {
  const profile = [[.012,.065],[.036,.108],[.066,.115],[.087,.072],
    [.132,.072],[.153,.122],[.178,.138],[.206,.121],[.224,.018]];
  const sample = (angle, offset, projection) => wall.point(
    center + (radius + offset) * Math.cos(angle),
    spring + (radius + offset) * Math.sin(angle), projection
  );
  for (let i = 0; i < 32; i++) {
    const a = Math.PI * i / 32, b = Math.PI * (i + 1) / 32;
    for (let j = 1; j < profile.length; j++) {
      const inner = profile[j-1], outer = profile[j];
      batch.quad(material, sample(a,...inner), sample(a,...outer),
        sample(b,...outer), sample(b,...inner));
    }
  }
  const foot = spring + radius - .095, head = foot + .50;
  const face = [[-.105,foot],[.105,foot],[.16,head],[-.16,head]];
  const edge = (i, depth) => wall.point(center + face[i][0], face[i][1], depth);
  batch.quad(material,...face.map((_,i) => edge(i,.215)));
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    batch.quad(material,edge(i,.215),edge(j,.215),edge(j,.015),edge(i,.015));
  }
}

// Two overlapping rows of acanthus leaves curl out from each capital.
function capitalLeaves(batch, material, x, z) {
  for (let tier = 0; tier < 2; tier++) {
    for (let leaf = 0; leaf < 8; leaf++) {
      const bearing = (leaf + tier / 2) * Math.PI / 4;
      const foot = 11.61 + tier * .29;
      let previous;
      for (const [height, radius, width] of [
        [0, .263, .07], [.10, .288, .26], [.15, .315, .18],
        [.22, .324, .29], [.26, .35, .17], [.33, .39, .09], [.30, .405, .025]
      ]) {
        const row = [-1, 0, 1].map(side => {
          const a = bearing + side * width;
          const r = 1.28 * (radius + (side === 0 ? .024 : 0));
          return [x + r * Math.cos(a), foot + height * 1.36, z + r * Math.sin(a)];
        });
        if (previous) {
          for (let j = 0; j < 2; j++)
            batch.quad(material, previous[j], row[j], row[j+1], previous[j+1]);
        }
        previous = row;
      }
    }
  }
}

// Square cast grilles in the west fanlights. The broad arches share
// seven divisions with the sash below. The short arches have five.
// Clip both diagonal families to the curved rim above the spring line.
function fanlightGrid(batch,w,m,u,y,r,depth,columns,drop=0) {
  const rail=columns===6 ? .018 : .031;
  function bar(x1,y1,x2,y2,half=.018) {
    const len=Math.hypot(x2-x1,y2-y1);
    if (len<.03) return;
    const dx=-(y2-y1)*half/len, dy=(x2-x1)*half/len;
    const p=(x,h)=>w.point(u+x,y+h,-depth);
    batch.quad(m.sash,p(x1+dx,y1+dy),p(x2+dx,y2+dy),p(x2-dx,y2-dy),p(x1-dx,y1-dy));
  }
  const pitch=2*r/columns;
  for(let i=1;i<columns;i++){
    const x=-r+i*pitch;
    bar(x,-drop,x,Math.sqrt(r*r-x*x),rail);
  }
  for(let h=pitch-drop;h<r-.001;h+=pitch){
    const span=Math.sqrt(r*r-h*h);
    bar(-span,h,span,h,rail);
  }
  // y = x + k, mirrored about the centre of the arch. Where the
  // first row starts below the spring it also meets the straight jamb.
  for(let i=1;i<columns*1.5;i++){
    const k=i*pitch-r-drop;
    if(k>=Math.SQRT2*r)break;
    const half=Math.sqrt(2*r*r-k*k)/2;
    const x0=k<r ? Math.max(-r,-drop-k) : -k/2-half;
    const x1=-k/2+half;
    for(const sign of [-1,1])bar(sign*x0,x0+k,sign*x1,x1+k);
  }
}

// TEF's north arcade view shows a second stone arch set inside the
// opening. Carry its section down both jambs to a continuous sill.
// Depths, sash heights and blind drops are estimates from the plaza.
function westWingWindow(batch,w,m,u,r,d,index) {
  const sill=6.19, head=9.17, spring=10.55, face=-d, inner=r-.16;
  const left=u-inner, right=u+inner;
  // From the window out to the face of the wall, in radius and depth.
  const section=[[inner,-.62],[inner,-.32],[inner+.04,-.27],[r,-.27],[r,0]];
  for(let i=0;i<archSegments;i++) {
    const a=Math.PI*i/archSegments,b=Math.PI*(i+1)/archSegments;
    const at=(angle,[radius,z])=>w.point(u+radius*Math.cos(angle),
      spring+radius*Math.sin(angle),face+z);
    batch.triangle(m.glass,w.point(u,spring,face-.60),at(a,[inner,-.60]),at(b,[inner,-.60]));
    for(let k=1;k<section.length;k++)
      batch.quad(k===1?m.reveal:m.stone,at(a,section[k-1]),at(b,section[k-1]),
        at(b,section[k]),at(a,section[k]));
  }
  for(const side of [-1,1]){
    const jamb=([radius,z],y)=>w.point(u+side*radius,y,face+z);
    // The outside wall already closes the last, full-radius return.
    for(let k=1;k<section.length-1;k++)
      batch.quad(k===1?m.reveal:m.stone,jamb(section[k-1],sill),jamb(section[k],sill),
        jamb(section[k],spring),jamb(section[k-1],spring));
  }
  fanlightGrid(batch,w,m,u,spring,inner,d+.51,6);
  const bay=(2*inner-.12)/3;
  for(let j=0;j<3;j++) {
    const x=left+.06+j*bay;
    const drop=(index*3+j*2)%11<6 ? [.48,.77,1.14][(index+j)%3] : 0;
    w.panel(m.glass,x,x+bay,sill,head-drop,face-.60);
    if(drop)w.panel(m.wingBlind,x,x+bay,head-drop,head,face-.60);
    w.panel(m.stone,x,x+bay,head,spring,face-.54);
  }
  for(const y of [sill+1.78,head,spring-.06]) {
    const front=y<head ? face-.48 : face-.33;
    w.box(m.reveal,left,right,y-.062,y+.062,face-.61,front);
    w.panel(m.trim,left,right,y-.032,y+.043,front+.012);
  }
  for(let j=0;j<=3;j++) {
    const x=left+.06+j*bay;
    w.box(m.reveal,x-.073,x+.073,sill,spring,face-.62,face-.415);
    w.box(m.stone,x-.049,x+.049,sill,spring,face-.42,face-.365);
    for(const y of [head,spring-.10])
      w.box(m.plinth,x-.081,x+.081,y-.053,y+.053,face-.41,face-.32);
  }
  w.box(m.trim,u-r,u+r,6.06,sill,face-.65,face+.105);
}

// The arcade photograph shows a horizontal springing course on each pier
// and a second raised rim above the upper windows. Both follow the arch in 3D.
function westWingArch(batch,w,m,u,spring,r,top,d,upper) {
  // Use the opening's own facets for the intrados. A mismatched
  // subdivision leaves slivers of sky between the rim and the soffit.
  const profile=upper ? [[0,0],[0,.055],[.24,.055],[.27,.12],[.32,.12],[.36,0]]
    : [[0,-.66],[0,.035],[.095,.035],[.105,.018],[.39,.018],[.40,0]];
  const segments=archSegments;
  for(let i=0;i<segments;i++) {
    const a=Math.PI*i/segments,b=Math.PI*(i+1)/segments;
    const vertex=(angle,[rad,depth])=>w.point(u+(r+rad)*Math.cos(angle),
      spring+(r+rad)*Math.sin(angle),-d+depth);
    const head=(angle,z)=>w.point(u+r*Math.cos(angle),top,z);
    batch.quad(m.stone,vertex(a,[0,0]),vertex(b,[0,0]),head(b,-d),head(a,-d));
    for(let j=1;j<profile.length;j++) {
      const prev=profile[j-1],next=profile[j];
      // The lower ring is laid in broad radial stones with narrow
      // joints. Split the face itself so there is no overlay at distance.
      if(!upper && j===4) {
        const seam=a+.007;
        batch.quad(m.plinth,vertex(a,prev),vertex(seam,prev),vertex(seam,next),vertex(a,next));
        batch.quad(m.stone,vertex(seam,prev),vertex(b,prev),vertex(b,next),vertex(seam,next));
      } else {
        batch.quad(j===1 ? m.trim : m.stone,vertex(a,prev),vertex(b,prev),vertex(b,next),vertex(a,next));
      }
    }
    if(!upper) {
      // Close the spandrel above the walk on the gallery side too.
      batch.quad(m.stone,vertex(a,profile[0]),vertex(b,profile[0]),head(b,-d-.66),head(a,-d-.66));
    }
  }
}
// The west photograph shows cool dressed stone above a darker pier base.
// Course pitches, projections and the varying blind drops are photo estimates.
function westElevationFinishes(solid, base) {
  const stoneMap = new THREE.TextureLoader().load(new URL('./textures/ferry-west-stone.webp', import.meta.url).href);
  stoneMap.colorSpace = THREE.SRGBColorSpace;
  stoneMap.wrapS = stoneMap.wrapT = THREE.RepeatWrapping;
  stoneMap.repeat.set(1 / 4.48, 1 / 2.24);
  stoneMap.anisotropy = 4;
  const stone = solid('#e2ebf0', .89);
  stone.map = stoneMap;
  stone.emissive.set('#bac6cb');
  stone.emissiveIntensity=.18;
  stone.userData = { wallTiling: true, wallBasis: [cs + sn, sn - cs] };
  const reflection = new THREE.TextureLoader().load(new URL('./textures/ferry-west-plaza.webp', import.meta.url).href);
  reflection.colorSpace = THREE.SRGBColorSpace;
  reflection.mapping = THREE.EquirectangularReflectionMapping;
  const glass = StreetReflections.tintedGlass(reflection, {
    color: '#202a2f', reflectivity: .19, side: THREE.DoubleSide
  });
  const wingGlass=glass.clone();
  wingGlass.color.set('#171d23');
  wingGlass.specular.set('#20272c');
  wingGlass.reflectivity=.155;
  return { ...base, stone, glass, wingGlass, trim: solid('#aebcc2'), reveal: solid('#626f77'),
    sash: solid('#455055', .6), wingBlind: solid('#89959a'), plinth: solid('#717d82') };
}

// North end seen from the Embarcadero and the restaurant patio (Gott's
// Ferry Building exterior photographs). The six glazed street bays stop
// before the public north passage. Sash divisions and recesses are estimates.
function restaurantWindow(batch,w,m,u,r,d) {
  const spring=2.7, face=-d-.34;
  const at=a=>w.point(u+r*Math.cos(a),spring+r*Math.sin(a),face);
  for(let i=0;i<16;i++)
    batch.triangle(m.shop,w.point(u,spring,face),at(i*Math.PI/16),at((i+1)*Math.PI/16));
  w.panel(m.shop,u-r,u+r,.045,spring,face);
  for(const k of [-1,1]){
    const x=u+k*r/3, top=spring+r*Math.sqrt(8/9);
    w.box(m.sash,x-.063,x+.063,.045,top,face+.01,face+.13);
    w.box(m.trim,x-.035,x+.035,.045,top,face+.13,face+.15);
  }
  w.box(m.sash,u-r,u+r,spring-.13,spring+.035,face+.01,face+.14);
  w.box(m.trim,u-r,u+r,spring-.09,spring-.02,face+.14,face+.16);
  w.box(m.plinth,u-r,u+r,.034,.21,face-.04,face+.12);
}

// Gott's north patio view shows a pale projecting nave with a deep
// fanlight and a single recessed bay returning around the street corner.
// Estimate the obscured bay wing from the south end and gallery elevation.
function northMarketEnd(batch,wall,west,solid) {
  const [north,,front,back]=marketBounds;
  const w=wall(point(north,0),point(north,-1));
  const stone=west.stone.clone(),trim=solid('#c9c8bd');
  stone.emissive.set('#b6c0ca');
  stone.emissiveIntensity=.61;
  trim.emissive.set('#b9c1c6');
  trim.emissiveIntensity=.48;
  const glass=west.glass.clone();
  glass.color.set('#486376');
  glass.emissive.set('#3a4957');
  glass.reflectivity=.35;
  const m={...west,stone,trim,glass};
  marketGables(batch,wall,m,north,west.wingGlass);

  // The raised arch sits over a flush, unlettered transom. Keep both
  // jambs and the 2.9 m door on the original collision plane.
  const a=-back,b=-front,center=(a+b)/2;
  for(const [l,h] of [[-32,a],[b,-19]])w.box(stone,l,h,0,4.62,-.82,0);
  w.box(trim,a,b,4.62,6.18,0,.18);
  for(const x of [a,a+1.2,center,b-1.2,b]){
    w.box(m.sash,x-.048,x+.048,x===center ? 3.29 : .05,4.62,-.10,.024);
    w.box(m.reveal,x-.025,x+.025,4.62,6.18,.17,.19);
  }
  for(const y of [3.22,4.56])w.box(m.sash,a,b,y-.07,y+.07,-.14,.06);
  for(const [l,h] of [[a,-26.75],[-23.85,b]]){
    w.box(m.plinth,l,h,.04,.24,-.08,.02);
    w.box(m.sash,l,h,1.1,1.18,-.04,.03);
  }
  const x=-13.84,half=1.84,d=.40;
  for(const [l,h] of [[-19,x-half],[x+half,-9.48]])
    w.box(stone,l,h,0,14.85,-1,-d);
  arch(batch,w,m,x,0,2.70,half,5.25,d,false);
  restaurantWindow(batch,w,{...m,shop:glass},x,half,d);
  w.box(stone,x-half,x+half,5.25,6.19,-1,-d);
  westWingArch(batch,w,m,x,10.55,half,14.85,d,true);
  westWingWindow(batch,w,{...m,sash:trim},x,half,d,1);
  w.box(trim,-19,-9.48,14.76,14.95,-.97,-d+.04);
  w.box(stone,-19,-9.48,14.67,14.79,-d,-.008);

  // Continue the bay gallery under the lower roof with inset shop
  // glazing below and a pair of broad recessed lights above.
  const bays=[-56.2,-49.9,-43.6,-37.8,-32];
  for(let i=1;i<bays.length;i++){
    const l=bays[i-1],h=bays[i];
    const glazing=(base,top,mat)=>{
      w.panel(mat,l,h,base,top,-.42);
      for(let j=1;j<4;j++){
        const u=l+(h-l)*j/4;
        w.box(m.sash,u-.049,u+.049,base,top,-.43,-.24);
      }
      w.box(m.sash,l,h,top-1.28,top-1.15,-.42,-.21);
    };
    glazing(.34,4.62,i%2 ? glass : west.glass);
    w.box(m.plinth,l,h,.02,.34,-.46,0);
    w.box(stone,l,l+.19,0,4.62,-.52,0);
    w.box(stone,h-.19,h,0,4.62,-.52,0);
    if(h>-43.6)continue;
    glazing(5.08,7.93,west.wingGlass);
    w.box(stone,l,h,4.62,5.08,-.52,0);
    w.box(trim,l,h,7.93,8.14,-.52,.08);
    const mid=(l+h)/2,r=2.6;
    for(const [a,b] of [[l,mid-r],[mid+r,h]]){
      w.box(stone,a,b,5.08,7.93,-.52,0);
      w.box(stone,a,b,8.14,14.8,-.52,0);
    }
    arch(batch,w,m,mid,8.14,9.48,r,14.8,0,true,true);
    w.box(trim,l,h,14.56,14.91,-.53,.14);
  }
}

// Both nave roofs meet the last clerestory frame at |u| = 100.
// Face the wall outwards at either end so the same reveal section and
// glazing depths apply to both sets of arches.
function marketGables(batch,wall,m,end,sky) {
  const [,,a,b]=marketBounds,sign=Math.sign(end);
  const {stone,trim,sash,reveal,roof}=m;
  function gable(left,right,eave,peak,depth,center,r,spring,fan) {
    // Project the nave gable over the shop fascia, clear of the interior
    // gallery lights and trusses which run right up to the end plane.
    const face=end+sign*(fan ? .52 : 0);
    const w=wall(point(face,0),point(face,sign));
    const p=(x,y,d=0)=>w.point(x,y,d);
    const mid=(left+right)/2, l=center-r,h=center+r,sill=6.24;
    const ridge=p(mid,peak);
    // The street end steps down in front of the long nave. Join its
    // rake to the existing roof at the last clerestory frame.
    const rearPeak=fan ? 19.45 : peak,rearEave=fan ? 17.45 : eave;
    batch.triangle(stone,p(left,eave),p(right,eave),ridge);
    for(const x of [left,right]){
      batch.quad(roof,p(x,eave),ridge,p(mid,rearPeak,-depth),p(x,rearEave,-depth));
      batch.quad(trim,p(x,eave,.15),p(mid,peak,.15),p(mid,peak-.26,.15),p(x,eave-.26,.15));
      batch.quad(trim,p(x,eave,.15),p(mid,peak,.15),ridge,p(x,eave));
      batch.quad(reveal,p(x,eave-.26,.15),p(mid,peak-.26,.15),p(mid,peak-.26),p(x,eave-.26));
      // The lower roof abuts the existing nave wall at the shared valley.
      if(fan || x===(sign>0 ? right : left))
        batch.quad(stone,p(x,14.78),p(x,eave),p(x,rearEave,-depth),p(x,14.78,-depth));
    }
    if(!fan){
      w.panel(stone,left,right,14.78,eave,-depth);
      batch.triangle(stone,p(left,eave,-depth),p(right,eave,-depth),p(mid,peak,-depth));
    }
    for(const [from,to] of [[left,l],[h,right]]){
      w.box(stone,from,to,sill,eave,-.44,0);
      if(fan && sign>0)w.box(trim,from,to,spring-.13,spring+.08,-.12,.11);
    }
    w.box(stone,left,right,4.62,sill,-.64,0);
    if(fan){
      for(const x of [left,right]){
        // Return the exposed jamb to the recessed restaurant wall.
        const back=sign<0 && x===right ? -.92 : -.52;
        batch.quad(stone,p(x,sill,-.44),p(x,14.78,-.44),p(x,14.78,back),p(x,sill,back));
        if(back<-.64)
          batch.quad(stone,p(x,4.62,-.64),p(x,sill,-.64),p(x,sill,back),p(x,4.62,back));
      }
    }
    // The recessed arched lights have a broad stone lining and a
    // continuous sill. Close the straight jambs back to the glazing.
    const pane=fan ? m.glass : sky;
    const inner=r-.18;
    for(let i=0;i<archSegments;i++){
      const a=i*Math.PI/archSegments,b=(i+1)*Math.PI/archSegments;
      const arc=(t,radius,d)=>p(center+radius*Math.cos(t),spring+radius*Math.sin(t),d);
      batch.quad(stone,arc(a,r,0),arc(b,r,0),p(center+r*Math.cos(b),eave),p(center+r*Math.cos(a),eave));
      batch.quad(reveal,arc(a,r,0),arc(b,r,0),arc(b,r,-.09),arc(a,r,-.09));
      batch.quad(trim,arc(a,r,-.09),arc(b,r,-.09),arc(b,inner,-.09),arc(a,inner,-.09));
      batch.quad(stone,arc(a,inner,-.09),arc(b,inner,-.09),arc(b,inner,-.36),arc(a,inner,-.36));
      batch.triangle(pane,p(center,spring,-.36),arc(a,inner,-.36),arc(b,inner,-.36));
    }
    w.box(trim,l,l+.18,sill,spring,-.37,-.09);
    w.box(trim,h-.18,h,sill,spring,-.37,-.09);
    w.panel(pane,l,h,sill,spring,-.36);
    w.box(trim,l,h,sill,sill+.15,-.38,.07);
    w.box(trim,l,h,spring-.13,spring+.13,-.35,-.08);
    for(let i=1;i<6;i++){
      const x=l+i*r/3,half=i%2 ? .034 : .11;
      const top=fan?spring:spring+Math.sqrt(inner*inner-(x-center)**2);
      w.box(i%2?sash:trim,x-half,x+half,sill+.15,top,-.34,-.16);
    }
    for(const y of [sill+1.3,sill+2.6])w.panel(sash,l,h,y-.036,y+.036,-.28);
    if(!fan){
      for(const y of [1,2]){
        const half=Math.sqrt(inner*inner-y*y);
        w.panel(sash,center-half,center+half,spring+y-.04,spring+y+.04,-.27);
      }
    }else{
      const arc=(t,f)=>p(center+inner*f*Math.cos(t),spring+inner*f*Math.sin(t),-.16);
      for(let i=0;i<24;i++){
        const t=i*Math.PI/24,k=(i+1)*Math.PI/24;
        batch.quad(trim,arc(t,.46),arc(t,.53),arc(k,.53),arc(k,.46));
        if(i>0 && i%4===0)batch.quad(trim,arc(t-.052,.51),arc(t-.027,1),arc(t+.027,1),arc(t+.052,.51));
      }
    }
  }
  if(sign>0){
    gable(19,32,16.22,18.86,1.32,(a+b)/2,(b-a)/2,10.1,true);
    gable(32,43.6,14.94,17.05,10,37.8,3.04,10,false);
  }else{
    gable(-32,-19,16.54,18.92,1.32,-(a+b)/2,(b-a)/2,10.36,true);
    gable(-43.6,-32,15.02,16.87,10,-37.8,3.04,10,false);
  }
}

// South return seen from the WETA walkway in ROMA's terminal photographs.
// The two gables, fanlight and square-divided arch are visible there. The
// heights, depth of the second roof and obscured west bays are estimates.
function southMarketEnd(batch,wall,west,solid) {
  const [,south,a,b]=marketBounds;
  const w=wall(point(south,0),point(south,1));
  const stone=west.stone.clone(),trim=solid('#ded6c4'),shade=solid('#69483d');
  stone.color.set('#fff0db');
  // The shaded plaster in the terminal view picks up warm skylight.
  // Keep the cast trim distinct from the deeper window reveals.
  stone.emissive.set('#b6a69a');
  stone.emissiveIntensity=.64;
  trim.emissive.set('#c6b69d');
  trim.emissiveIntensity=.60;
  const sky=west.glass.clone();
  sky.color.set('#678786');
  sky.emissive.set('#536d6a');
  sky.reflectivity=.36;
  const m={...west,stone,trim};
  const {sash,plinth,reveal,shop,roof}=m;
  // Turn the west arcade around the corner. Each fanlight has only
  // one pane, behind the grille and both orders of the arch.
  const r=1.84,first=11.425,last=16.475;
  const upper={...m,glass:west.wingGlass,sash:trim};
  for(const [l,h] of [[8.94,first-r],[first+r,last-r],[last+r,19]]){
    w.box(stone,l,h,.04,13.55,-.62,.012);
    w.box(trim,l,h,10.38,10.52,-.02,.13);
  }
  w.box(plinth,8.94,19,.04,.55,-.17,.055);
  for(const x of [first,last]){
    westWingArch(batch,w,m,x,10.55,r,13.55,0,true);
    westWingWindow(batch,w,upper,x,r,0,x===first ? 0 : 1);
    // Keep the cases inside the stone base. The back of the arcade
    // stops short of the outer glass, including its projecting sill.
    const l=x-r,h=x+r;
    w.box(stone,l,h,4.72,6.06,-.46,.012);
    w.box(trim,l,h,.55,.70,-.16,.05);
    w.panel(shop,l,h,.70,4.72,-.15);
    for(let j=0;j<=4;j++){
      const u=l+j*r/2;
      w.box(sash,u-.048,u+.048,.7,4.72,-.16,-.022);
    }
    w.box(sash,l,h,3.39,3.52,-.16,-.01);
    w.box(reveal,l,h,4.59,4.72,-.16,.055);
  }
  w.box(stone,8.94,19,13.55,14.8,-.45,.012);
  for(const [mat,lo,hi,d] of [[reveal,5.34,5.48,.085],[trim,5.48,5.66,.24],
    [reveal,5.81,5.98,.045],[trim,5.98,6.08,.17],[trim,12.88,12.98,.12],
    [plinth,13.22,13.46,.04],[reveal,13.46,13.82,.10],[trim,13.82,14.04,.56],
    [stone,14.04,14.16,.63],[trim,14.74,14.88,.17]])
    w.box(mat,8.9,19,lo,hi,-.04,d);

  // Continue the west dentil course around the exposed corner.
  const pitch=10.1/32;
  for(let i=0;i<32;i++){
    const x=8.9+(i+.5)*pitch;
    w.box(trim,x-.086,x+.086,13.51,13.82,.09,.32);
  }

  marketGables(batch,wall,m,south,sky);

  // In the terminal photograph a narrow ventilated ridge rises above
  // the taller gable. Its length and pitch are estimates. Seat the
  // monitor on the two existing slopes, above the market trusses.
  for(const d of [-.8,-11]){
    w.panel(stone,23.4,27.6,19.45,19.88,d);
    batch.triangle(stone,w.point(23.4,19.88,d),w.point(27.6,19.88,d),w.point(25.5,20.68,d));
  }
  for(const x of [23.4,27.6]){
    const edge=19.45-2.1*2/6.5;
    const p=(y,d)=>w.point(x,y,d);
    batch.quad(reveal,p(edge,-.8),p(19.88,-.8),p(19.88,-11),p(edge,-11));
    for(const d of [-.8,-11])
      batch.triangle(stone,p(edge,d),p(19.45,d),w.point(25.5,19.45,d));
    batch.quad(roof,p(19.88,-.8),w.point(25.5,20.68,-.8),w.point(25.5,20.68,-11),p(19.88,-11));
    for(let j=0;j<5;j++){
      const y=edge+.1+j*.195;
      w.box(sash,x-.045,x+.045,y,y+.075,-11,-.8);
    }
    w.box(trim,x-.09,x+.09,19.80,19.91,-11,-.8);
  }

  // Keep the shop glazing behind the collision face. The shared market
  // door and sidelights fill [a,b] below the main fanlight.
  function glazing(left,right,base,head,count,glass) {
    w.panel(glass,left,right,base,head,-.26);
    for(let i=0;i<=count;i++){
      const x=left+(right-left)*i/count;
      w.box(sash,x-.052,x+.052,base,head,-.28,0);
    }
    w.box(plinth,left,right,base,base+.23,-.27,0);
    w.box(sash,left,right,head-1.22,head-1.08,-.25,0);
  }
  for(const [l,h] of [[19,a],[b,32]]){
    w.box(stone,l,h,0,4.62,-.44,.048);
    w.box(plinth,l,h,.04,.55,0,.065);
  }
  glazing(32,43.6,0,4.62,8,shop);
  glazing(43.6,56.2,0,4.62,9,shop);
  for(const x of [32,43.6,49.9,56]){
    w.box(stone,x-.19,x+.19,0,4.62,-.42,.015);
    w.box(plinth,x-.21,x+.21,.04,.54,-.35,.03);
  }
  w.box(sash,a,b,3.15,3.29,-.12,.085);
  w.box(sash,a,b,4.46,4.62,-.05,.12);
  for(const [l,h] of [[a,23.85],[26.75,b]]){
    w.box(plinth,l,h,.04,.28,0,.08);
    w.box(sash,l,h,1.09,1.16,0,.045);
  }
  for(const x of [a+1.2,b-1.2])w.box(trim,x-.047,x+.047,.05,4.62,-.1,.02);
  for(const [l,h] of [[19.2,31.85],[32.18,43.4]]){
    const p=(x,y,d=0)=>w.point(x,y,d);
    batch.quad(shade,p(l,5.95),p(h,5.95),p(h,5.02,1.64),p(l,5.02,1.64));
    w.box(shade,l,h,4.46,5.02,1.57,1.64);
    for(const x of [l,h])batch.triangle(shade,p(x,5.95),p(x,5.02,1.64),p(x,5.02));
  }
  w.box(stone,43.6,56.2,4.62,6.24,-.34,.22);
  glazing(43.6,56.2,6.24,10.28,9,sky);
  glazing(43.6,56.2,10.28,14.35,9,m.glass);
  w.box(trim,43.6,56.2,14.35,14.85,-.35,.2);
}

// Project the arcade openings onto the setback glass. The piers and
// ceiling interrupt the reflected plaza when seen obliquely from the walk.
function arcadeBackGlass(w,glass,first,pitch) {
  const pane=glass.clone();
  pane.reflectivity=.27;
  pane.onBeforeCompile=shader=>{
    shader.uniforms.arcadeAxis={value:new THREE.Vector2(w.tx,w.tz)};
    shader.uniforms.arcadeOrigin={value:new THREE.Vector2(...w.origin)};
    shader.uniforms.arcadeBays={value:new THREE.Vector2(first,pitch)};
    shader.vertexShader='varying vec3 arcadePos;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      arcadePos=(modelMatrix*vec4(position,1.)).xyz;`);
    shader.fragmentShader=westOpeningGLSL+'varying vec3 arcadePos; uniform vec2 arcadeAxis,arcadeOrigin,arcadeBays;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 street=vec2(-arcadeAxis.y,arcadeAxis.x);
        vec3 ray=arcadePos-cameraPosition;
        // Each screen has its own setback. Project the arch reflection
        // from the pane to the opening, and the shop light into the bay.
        float depth=-dot(arcadePos.xz-arcadeOrigin,street);
        float incidence=max(.01,-dot(ray.xz,street));
        float travel=(depth-9.30)/incidence;
        float h=arcadePos.y+travel*ray.y;
        float u=dot(arcadePos.xz-arcadeOrigin+travel*ray.xz,arcadeAxis);
        float span=arcadeBays.y;
        float offset=mod(u-arcadeBays.x,span)-span*.5;
        float edge=westOpening(u,h,offset,span);
        float light=(1.-smoothstep(-.09,.09,edge))*smoothstep(-.1,.15,h);
        float roomY=arcadePos.y+1.65*ray.y/incidence;
        float clerestory=smoothstep(2.88,3.16,roomY)*(1.-smoothstep(3.45,3.82,roomY));
        float lit=smoothstep(.55,1.32,roomY)*(1.-smoothstep(3.66,4.28,roomY));
        float bay=floor((dot(arcadePos.xz-arcadeOrigin,arcadeAxis)-arcadeBays.x)/span);
        vec3 warm=mix(vec3(.06,.047,.038),vec3(.25,.171,.098),fract(.38*bay));
        vec3 room=vec3(.018,.016,.014)+warm*(lit+clerestory*1.65);
        outgoingLight=mix(room,outgoingLight+.26*room,light*.68);
        #include <opaque_fragment>`);
  };
  return pane;
}

// TEF's north arcade views show bronze shop frames, high counters
// and deep transoms under the beams. Estimate the screened south bays
// from that section. Step back into the block, never into the aisle.
function arcadeBack(w,m,glass,left,right,pitch){
  const count=Math.max(1,Math.round((right-left)/pitch)),step=(right-left)/count;
  const {bronze,lining,counter}=m;
  const soffit=left<0 ? 4.61 : 4.78;
  const post=.15;
  w.box(m.reveal,left,right,3.79,soffit,-18.1,-17.04);
  w.box(lining,left,right,3.82,3.98,-17.08,-16.82);
  w.box(bronze,left,right,3.77,3.84,-17.12,-16.76);
  w.box(lining,left,right,soffit-.23,soffit,-17.05,-16.51);
  for(let i=0;i<=count;i++){
    const x=left+i*step;
    const a=Math.max(left,x-post),b=Math.min(right,x+post);
    w.box(m.stone,a,b,.05,3.8,-18.1,-16.9);
    w.box(m.plinth,a,b,.044,.32,-17.08,-16.87);
    if(i===count)break;
    const end=x+step-post,mid=(b+end)/2;
    // Recess a full-height pair between groups of counter windows.
    // These are closed shop doors, separate from the public passages.
    const pair=i%3===1, pane=pair ? -17.93 : -17.34;
    const sill=pair ? .16 : 1.01;
    w.panel(glass,b,end,sill,3.8,pane);
    for(const jamb of [b,end-.09]){
      w.box(bronze,jamb,jamb+.09,.05,3.81,pane-.03,-17.01);
    }
    if(pair){
      w.box(m.plinth,b,end,.045,.065,pane-.05,-17.02);
      w.box(bronze,b,end,.065,sill,pane-.03,pane+.09);
      w.box(bronze,mid-.05,mid+.05,sill,2.75,pane-.03,pane+.1);
      w.box(lining,b,end,2.75,2.9,pane-.03,-17.01);
    }else{
      w.box(m.plinth,b,end,.045,.21,pane-.05,-17.02);
      w.box(counter,b,end,.21,.93,pane-.03,-17.08);
      w.box(lining,b,end,.93,sill,pane-.05,-16.89);
      w.box(bronze,b,end,1.93,1.982,pane-.018,pane+.048);
    }
    for(const sign of [-1,1]){
      const u=mid+sign*(end-b)*(pair ? .29 : .24);
      w.box(bronze,u-.044,u+.044,sill,3.79,pane-.03,pane+.096);
    }
    w.box(bronze,b,end,2.64,2.76,pane-.04,pane+.14);
    w.box(bronze,b,end,3.66,3.79,pane-.04,-17.02);
    w.box(m.reveal,b,end,3.79,3.81,pane-.04,-17.04);
  }
}

// Full-depth lintels replace two ground arches. Keep the shoulders
// and projecting stepped cap above the walk, including the side returns.
function westPortal(w,m,u,pitch,d) {
  const a=u-pitch,b=u+pitch,face=-d;
  for(const [left,right] of [[a,u-portalHalf],[u+portalHalf,b]]) {
    w.box(m.stone,left,right,.04,portalHead,face-.66,face);
    // The kiosk arcade already wraps these jambs up to the spring course.
    if(u>0 || Math.abs(right-bays[0])<.01) {
      w.box(m.plinth,left,right,.035,.34,face-.72,face+.055);
      w.box(m.trim,left,right,.34,.41,face-.72,face+.078);
    }
    w.box(m.trim,left,right,3.27,3.43,face-.70,face+.12);
    w.box(m.stone,left,right,3.43,portalHead,face-.74,face+.23);
  }
  w.box(m.reveal,a,b,portalHead,3.89,face-.73,face+.25);
  w.box(m.stone,a,b,3.89,5.18,face-.66,face+.12);
  w.box(m.trim,a,b,3.89,4.02,face+.10,face+.31);
  w.box(m.stone,a,b,4.02,4.16,face+.10,face+.39);
  w.box(m.reveal,a,b,4.93,5.03,face+.10,face+.20);
  w.box(m.trim,a,b,5.03,5.17,face+.10,face+.32);
  w.box(m.stone,a,b,5.17,5.30,face+.02,face+.46);
}

// Keep the shadow cast by the long projecting cornice on the two
// arcade wings. Deep returns lose skylight towards the inner arch.
const wingDepth=8.9;
function wingStone(base) {
  const stone=base.clone();
  stone.onBeforeCompile=shader=>{
    shader.uniforms.wingFrame={value:new THREE.Vector4(...origin,cs,sn)};
    shader.vertexShader='uniform vec4 wingFrame; varying vec2 wingPos;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 p=(modelMatrix*vec4(position,1.)).xz-wingFrame.xy;
        wingPos=vec2(position.y,dot(p,vec2(-wingFrame.w,wingFrame.z))+${wingDepth});
      `);
    shader.fragmentShader='varying vec2 wingPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float h=wingPos.x, z=wingPos.y;
      float crown=smoothstep(12.65,13.83,h-z)*(1.-smoothstep(13.86,14.06,h));
      float sill=smoothstep(5.03,5.5,h-z)*(1.-smoothstep(5.48,5.67,h));
      float inset=(1.-smoothstep(-.61,.01,z))*smoothstep(6.1,6.4,h);
      float under=smoothstep(.05,.83,-z)*(1.-smoothstep(3.8,4.8,h));
      float shade=max(max(crown*.79,sill*.65),max(inset*.54,under*.58));
      outgoingLight*=mix(vec3(1.08,1.03,.98),vec3(.24,.27,.34),shade);
      #include <opaque_fragment>`);
  };
  return stone;
}

function westWing(batch,w,m,a,b) {
  const count=18, pitch=(b-a)/count, d=wingDepth;
  const firstOpen=a===marketBounds[0]?restaurantBays:0;
  const start=a+firstOpen*pitch;
  if(firstOpen){
    w.box(m.reveal,start-.18,start,.045,4.62,-17.27,-9.55);
    w.box(m.reveal,b-.18,b,.04,4.78,-17.25,-9.52);
  }
  const upper={...m,glass:m.wingGlass,sash:m.trim};
  const glass=arcadeBackGlass(w,m.glass,a,pitch);
  for(const [l,r] of outsideOpenings(start,firstOpen?b:b-.2,sidePassages.map(p=>p.west)))
    arcadeBack(w,m,glass,l,r,pitch);
  if(!firstOpen){
    // Close the exposed cut ends of the south recess. Keep the beam
    // soffits above the openings along the entire public walk.
    for(const [end,sign] of [[a,1],[b,-1]]){
      const back=end+sign*.18;
      const section=(mat,lo,hi,t)=>{
        const front=back+sign*t;
        w.box(mat,Math.min(back,front),Math.max(back,front),lo,hi,-17.25,-9.52);
      };
      section(m.stone,.04,4.8,.04);
      section(m.plinth,.04,.36,.11);
      section(m.trim,.36,.43,.15);
      section(m.trim,2.53,2.67,.105);
      section(m.lining,4.18,4.45,.23);
    }
    for(let j=1;j<count;j++){
      const x=a+j*pitch;
      w.box(m.lining,x-.12,x+.12,4.43,4.81,-17.24,-9.43);
      w.box(m.trim,x-.17,x+.17,4.38,4.46,-16.94,-9.48);
      for(const v of [9.61,16.47]){
        w.box(m.lining,x-.21,x+.21,4.14,4.42,-v-.22,-v+.22);
      }
    }
  }
  w.box(m.stone,a,b,5.18,6.06,-d-.62,-d);
  w.box(m.reveal,a,b,5.34,5.48,-d-.14,-d+.085);
  w.box(m.trim,a-.12,b+.12,5.48,5.66,-d-.6,-d+.24);
  w.box(m.stone,a-.08,b+.08,5.66,5.76,-d-.6,-d+.17);
  for(let i=0;i<count;i++) {
    const u=a+(i+.5)*pitch, r=pitch*.40;
    for(const [base,spring,radius,top,glazed] of [[0,2.7,r,5.18,false],[6.06,10.55,r*.945,13.55,true]]) {
      if(!glazed && isPortalCenter(u+pitch/2)){
        westPortal(w,m,u+pitch/2,pitch,d);
        continue;
      }
      if(!glazed && isPortalCenter(u-pitch/2))continue;
      w.box(m.stone,u-pitch/2,u-radius,base,top,-d-.66,-d);
      w.box(m.stone,u+radius,u+pitch/2,base,top,-d-.66,-d);
      // The lower rectangular sash has three openings and its own grid.
      westWingArch(batch,w,m,u,spring,radius,top,d,glazed);
      if(!glazed && i<firstOpen)restaurantWindow(batch,w,m,u,radius,d);
      if(glazed) westWingWindow(batch,w,upper,u,radius,d,i);
      // The springing courses stop at each opening, leaving the route under it clear.
      for(const [left,right] of [[u-pitch/2,u-radius],[u+radius,u+pitch/2]]) {
        // The north kiosk arcade supplies its own pale pier jackets.
        const pier=i+(left>u ? 1 : 0);
        if(!glazed && firstOpen && pier>=firstOpen && pier<count)continue;
        if(!glazed) {
          w.box(m.plinth,left,right,.035,.34,-d-.72,-d+.055);
          w.box(m.trim,left,right,.34,.41,-d-.72,-d+.078);
        }
        w.box(m.stone,left,right,spring-.17,spring-.105,-d-.06,-d+.087);
        w.box(m.trim,left,right,spring-.105,spring-.035,-d-.08,-d+.13);
      }
    }
  }
  // A continuous stone sill and shaded recess tie the two rows of
  // openings together (TEF north elevation, mirrored on the south).
  w.box(m.reveal,a,b,5.81,5.98,-d-.05,-d+.045);
  w.box(m.trim,a,b,5.98,6.08,-d-.5,-d+.17);
  // Project the crown above the recessed dentil course and carry the
  // coping back to the low roof. Depths estimated from the oblique view.
  w.box(m.trim,a,b,12.88,12.98,-d-.09,-d+.12);
  w.box(m.plinth,a,b,13.22,13.46,-d-.04,-d+.018);
  w.box(m.stone,a,b,13.55,14.8,-d-.7,-d);
  w.box(m.reveal,a,b,13.46,13.86,-d-.15,-d+.10);
  for(let i=0;i<count*14;i++){
    const x=a+(i+.5)*pitch/14;
    w.box(m.trim,x-.086,x+.086,13.51,13.82,-d+.09,-d+.32);
  }
  w.box(m.trim,a-.24,b+.24,13.82,14.04,-d-1,-d+.56);
  w.box(m.stone,a-.28,b+.28,14.04,14.16,-d-.87,-d+.63);
  w.box(m.trim,a-.12,b+.12,14.74,14.88,-d-.84,-d+.17);
}

function drawClock(batch,face,m) {
  // Twenty-two foot dial. The central window, open gap and numeral band
  // follow the exterior close-up by Tobias Kleinlercher, August 2016.
  const centerY=36.25, radius=3.35;
  const at=(x,y,d)=>face.point(x,centerY+y,d);
  const polar=(r,a,d)=>at(r*Math.sin(a),r*Math.cos(a),d);
  const panes=[m.paneBlue,m.paneMist,m.paneBlue,m.paneOlive];
  const outerPanes=[m.paneMist,m.paneOlive,m.paneMist,m.paneBlue,m.paneOlive,m.paneMist];
  const ring=(finish,r0,r1,a,b,depth)=>batch.quad(finish,polar(r0,a,depth),
    polar(r0,b,depth),polar(r1,b,depth),polar(r1,a,depth));
  for(let i=0;i<60;i++) {
    const a=i*Math.PI/30,b=(i+1)*Math.PI/30;
    batch.triangle(panes[Math.floor(i/15)],at(0,0,.118),polar(1.14,a,.118),polar(1.14,b,.118));
    ring(outerPanes[Math.floor(((i+5)%60)/10)],1.14,1.77,a,b,.118);
    ring(m.sash,1.73,1.84,a,b,.13);
    ring(m.clockEdge,1.096,1.168,a,b,.148);
    ring(m.clockSash,1.12,1.16,a,b,.16);
    ring(m.clockSash,1.75,1.83,a,b,.16);
    batch.quad(m.reveal,polar(2.34,a,.06),polar(2.34,b,.06),polar(2.34,b,.21),polar(2.34,a,.21));
    ring(m.reveal,2.29,3.20,a,b,.12);
    ring(m.clockEnamel,2.34,3.19,a,b,.21);
    ring(m.clockSash,2.31,2.35,a,b,.22);
    ring(m.clockEdge,3.18,3.21,a,b,.22);
    const wide=i%5===0?.027:.012;
    batch.quad(m.clockIron,polar(3.17,a-wide,.24),polar(radius,a-wide,.24),
      polar(radius,a+wide,.24),polar(3.17,a+wide,.24));
  }
  function glazingBar(angle,from,to) {
    const p=(r,s)=>at(r*Math.sin(angle)+s*Math.cos(angle),r*Math.cos(angle)-s*Math.sin(angle),.166);
    batch.quad(m.clockEdge,p(from,-.032),p(to,-.032),p(to,-.018),p(from,-.018));
    batch.quad(m.clockSash,p(from,-.018),p(to,-.018),p(to,.023),p(from,.023));
  }
  for(let i=0;i<4;i++)glazingBar(i*Math.PI/2,0,1.14);
  for(let i=0;i<6;i++)glazingBar((i+.5)*Math.PI/3,1.14,1.76);
  const numerals=['XII','I','II','III','IIII','V','VI','VII','VIII','IX','X','XI'];
  numerals.forEach((label,n)=>{
    const a=n*Math.PI/6, sc=.178;
    function ink(x1,y1,x2,y2) {
      // Raised strokes stand clear of the face and cast down across the dial.
      // Bake the offset into the dial treatment used in the distant view.
      const at=(x,y,depth,drop)=>face.point((2.76+y)*Math.sin(a)+x*Math.cos(a),
        centerY+(2.76+y)*Math.cos(a)-x*Math.sin(a)-drop,depth);
      for(const [material,depth,drop] of [[m.reveal,.226,.043],[m.clockIron,.275,0]]){
        const width=.041;
        batch.quad(material,at(x1-width,y1,depth,drop),at(x1+width,y1,depth,drop),
          at(x2+width,y2,depth,drop),at(x2-width,y2,depth,drop));
      }
    }
    [...label].forEach((ch,j)=>{
      const x=(j-(label.length-1)/2)*sc;
      if(ch==='I') ink(x,-.397,x,.397);
      else {
        ink(x-.10,.397,ch==='V'?x:x+.10,-.397);
        ink(x+.10,.397,ch==='V'?x:x-.10,-.397);
      }
    });
  });
  for(const [bearing,len,width] of [[Math.PI/2,2.30,.126],[-.055,3.08,.089]]) {
    const hand=(r,s,d)=>at(r*Math.sin(bearing)+s*Math.cos(bearing),r*Math.cos(bearing)-s*Math.sin(bearing),d);
    // Narrow counterpoise behind the arbor, then a tapered shaft, shoulder and pointed spade.
    batch.quad(m.trim,hand(-len*.89,-.015,.301),hand(0,-.015,.301),
      hand(0,.015,.301),hand(-len*.89,.015,.301));
    const sections=[[0,width],[len*.53,width*.57],[len*.57,width*.8],[len*.60,width*.55],
      [len*.64,width*1.34],[len*.72,width*1.40],[len*.84,width*.80],[len,.009]];
    for(let j=1;j<sections.length;j++) {
      const [r0,w0]=sections[j-1], [r1,w1]=sections[j];
      batch.quad(m.clockIron,hand(r0,-w0,.324),hand(r1,-w1,.324),hand(r1,w1,.324),hand(r0,w0,.324));
    }
  }
  for(let i=0;i<24;i++){
    const a=i*Math.PI/12,b=(i+1)*Math.PI/12;
    batch.triangle(m.clockIron,at(0,0,.349),polar(.169,a,.349),polar(.169,b,.349));
    ring(m.clockEdge,.038,.055,a,b,.354);
  }
}

// The Hyatt view shows two flanking slots above one low central light.
// Recess the three blind panels behind the dial. The inner and outer
// returns share jambs with the shaft, leaving solid stone at the corners.
function towerFace(batch,w,shaft,inset,m) {
  const foot=18.8, head=39.68;
  w.panel(shaft,-5.55,5.55,head,41.55);
  let start=-5.55;
  for(const x of [-3,0,3]){
    const a=x-1.18,b=x+1.18;
    w.panel(shaft,start,a,foot,head);
    start=b;
    // Two successive setbacks. Keep the top of the inner panel
    // below the crest of the dial, as in the low oblique view.
    for(const [half,top,d] of [[1.18,head,0],[.91,39.34,-.07]]){
      for(const sign of [-1,1]){
        const edge=x+sign*half;
        batch.quad(m.reveal,w.point(edge,foot,d),w.point(edge,top,d),
          w.point(edge,top,d-.07),w.point(edge,foot,d-.07));
        w.panel(shaft,Math.min(edge,edge-sign*.27),Math.max(edge,edge-sign*.27),foot,top,d-.07);
      }
      batch.quad(m.reveal,w.point(x-half,top,d),w.point(x+half,top,d),
        w.point(x+half,top,d-.07),w.point(x-half,top,d-.07));
      w.panel(shaft,x-half+.27,x+half-.27,top-.34,top,d-.07);
    }
    const windows=x===0 ? [19.53,29.36] : [24.48];
    for(const sign of [-1,1]){
      const edge=x+sign*.515;
      w.panel(inset,edge-.125,edge+.125,foot,39,-.14);
    }
    let y=foot;
    for(const sill of windows){
      const lintel=sill+2.02;
      w.panel(inset,x-.39,x+.39,y,sill,-.14);
      w.box(m.reveal,x-.39,x+.39,sill,lintel,-.49,-.43);
      w.panel(m.clockIron,x-.33,x+.33,sill,lintel,-.42);
      w.box(m.sash,x-.33,x+.33,sill+.69,sill+.75,-.42,-.36);
      for(const sign of [-1,1]){
        const jamb=x+sign*.36;
        w.box(shaft,jamb-.03,jamb+.03,sill,lintel,-.44,-.14);
      }
      w.box(shaft,x-.33,x+.33,lintel-.06,lintel,-.44,-.14);
      w.box(m.trim,x-.45,x+.45,sill-.11,sill,-.44,.015);
      y=lintel;
    }
    w.panel(inset,x-.39,x+.39,y,39,-.14);
  }
  w.panel(shaft,start,5.55,foot,head);
}

// Proportions estimated from the 2026 Hyatt Regency view, scaling the
// openings and setbacks against the known 22-foot clock dial.
function clockTower(batch,wall,m,west) {
  const v=13.93;
  const ring=r=>rectangle(-r,r,v-r,v+r);
  const shaft=west.stone.clone();
  shaft.color.set('#e3e8eb');
  shaft.emissive.set('#717a80');
  shaft.emissiveIntensity=.34;
  const tier=(r,lo,hi,mat)=>{
    const corners=ring(r);
    for(let i=0;i<4;i++) {
      const w=wall(corners[i],corners[(i+1)%4]);
      w.panel(mat,0,w.length,lo,hi);
    }
    batch.floor(mat,corners,hi);
  };
  // Close each overhang from below without doubling the adjoining roof.
  const ledge=(r,inner,lo,hi,mat)=>{
    if (!inner) {
      batch.floor(m.reveal,ring(r),lo);
      tier(r,lo,hi,mat);
      return;
    }
    const outer=ring(r), inset=ring(inner);
    const at=([x,z])=>[x,lo,z];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(m.reveal,at(outer[i]),at(outer[j]),at(inset[j]),at(inset[i]));
    }
    tier(r,lo,hi,mat);
  };
  tier(5.55,14.6,18.45,shaft);
  batch.floor(shaft,ring(5.55),41.55);
  ledge(5.68,5.55,18.45,18.80,m.trim);
  ledge(5.95,5.55,41.55,41.94,m.trim);
  tier(5.23,41.94,43.43,m.shade);
  ledge(6.02,5.23,43.43,43.79,m.reveal);
  ledge(6.16,6.02,43.79,44.27,m.trim);
  tier(5.62,44.27,45.24,shaft);
  const inset=shaft.clone();
  inset.color.multiplyScalar(.84);
  const corners=ring(5.55);
  for(let i=0;i<4;i++) {
    const a=corners[i],b=corners[(i+1)%4], mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const w=wall(mid,b);
    towerFace(batch,w,shaft,inset,m);
    drawClock(batch,w,m);
    for(let j=-4;j<=4;j++) {
      const x=j*1.25,half=Math.abs(j)===4 ? .59 : .19;
      w.box(shaft,x-half,x+half,41.94,43.43,-.38,.04);
    }
  }
  // Deep corner piers frame four free columns on the belfry and two on
  // the smaller lantern. Leave the sight lines through the corners open.
  function colonnade(r,lo,hi,jamb,columns,radius) {
    const square=ring(r);
    for(let i=0;i<4;i++) {
      const w=wall(square[i],square[(i+1)%4]);
      w.box(shaft,0,jamb,lo,hi,-jamb,0);
      w.box(m.trim,-.07,jamb+.07,lo,lo+.29,-jamb-.07,.07);
      w.box(m.trim,-.10,jamb+.10,hi-.36,hi,-jamb-.10,.10);
      for(let j=1;j<=columns;j++){
        const u=jamb+(2*r-2*jamb)*j/(columns+1);
        const [x,,z]=w.point(u,0,-radius*1.25);
        turned(batch,m.trim,x,z,[[lo,radius*1.38],[lo+.23,radius*1.38],
          [lo+.38,radius],[hi-.46,radius*.84],[hi-.18,radius*1.32],[hi,radius*1.32]],12);
      }
    }
  }
  colonnade(5.53,45.24,50.16,1.54,4,.225);
  const [x,z]=point(0,v);
  turned(batch,m.iron,x,z,[[46.1,1.74],[46.36,1.74],[46.66,1.37],
    [48.48,1.05],[48.88,.75],[49.11,.29],[50.16,.29]],20);
  ledge(5.78,0,50.16,50.48,m.reveal);
  tier(5.78,50.48,51.4,shaft);
  ledge(6.03,5.78,51.4,51.73,m.trim);
  tier(4.64,51.73,53.29,shaft);
  ledge(4.86,4.64,53.29,53.68,m.trim);
  tier(3.81,53.68,54.44,shaft);
  colonnade(3.26,54.44,58.83,1.28,2,.19);
  tier(1.37,54.44,58.83,m.shade);
  ledge(3.64,1.37,58.83,59.38,m.trim);
  // The top two stages are round, with a shallow dome behind the flag.
  for(const [r,lo,hi,count] of [[1.84,59.38,63.86,10],[1.12,64.45,66.89,8]]) {
    for(let j=0;j<count;j++){
      const a=2*Math.PI*j/count;
      turned(batch,m.trim,x+r*Math.cos(a),z+r*Math.sin(a),
        [[lo,.29],[lo+.32,.20],[hi-.25,.157],[hi,.25]],10);
    }
  }
  turned(batch,m.trim,x,z,[[59.38,1.92],[59.81,1.92],[60.09,1.05],[63.45,1.05],
    [63.86,2.28],[64.45,2.28],[64.45,0]],24);
  turned(batch,m.cap,x,z,[[66.89,0],[66.89,1.52],[67.23,1.52],
    [67.49,1.24],[68.13,1.08],[68.59,.69],[68.81,.27],[69,.13]],24);
  turned(batch,m.iron,x,z,[[69,.08],[74.7,.035]],8);
  const flag=wall([x,z],point(2.35,v+.18));
  // Stripes follow the same rippled cloth surface as the blue canton.
  const cloth=(u,t)=>flag.point(u*2.30,74.40-.39*u-.93*t,
    .16*Math.sin(u*8.3)*u+.07*t*u);
  for(let row=0;row<13;row++)for(let col=0;col<10;col++){
    const a=col/10,b=(col+1)/10,top=row/13,bottom=(row+1)/13;
    const fabric=row<7 && col<4 ? m.flagBlue : row%2 ? m.dial : m.flag;
    batch.quad(fabric,cloth(a,top),cloth(b,top),cloth(b,bottom),cloth(a,bottom));
  }
}

// Perkins&Will’s east elevation photo shows the low, warm wharf reflection
// below blue sky, with tiny discontinuities at the gallery sash. Project the
// bands in reflection space so they move with the player and tip up on open
// awning lights. The reflector depth and band heights are photographic estimates.
function galleryGlass(base) {
  const glass=base.clone();
  glass.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 galleryPosition;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n galleryPosition=(modelMatrix*vec4(transformed,1.0)).xyz;'
    );
    shader.fragmentShader='varying vec3 galleryPosition;\n'+shader.fragmentShader.replace(
      '#include <envmap_fragment>', `#include <envmap_fragment>
      vec2 galleryAxis=vec2(${cs.toFixed(8)},${sn.toFixed(8)});
      float along=dot(galleryPosition.xz-vec2(-415.1,-229.2),galleryAxis);
      float pane=floor(along / ${(201.6/88).toFixed(7)} + .001);
      vec3 galleryNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 ray=reflect(normalize(galleryPosition-cameraPosition),galleryNormal);
      float facing=dot(ray.xz,vec2(galleryAxis.y,-galleryAxis.x));
      if(facing>.035){
        float travel=32.0/max(facing,.035);
        float offset=dot(ray.xz,galleryAxis)*travel+along;
        float h=galleryPosition.y+ray.y*travel+.15*sin(pane*7.19);
        // In the east-elevation photograph the reflected pale cornice dips
        // inside each fixed café lite and steps at the mullions. Apply the
        // bow in reflection space so its height still follows the observer.
        float cafe=step(${cafeGalleryMin.toFixed(7)},along)*step(along,${cafeGalleryMax.toFixed(7)})*step(5.14,galleryPosition.y)*step(galleryPosition.y,8.08);
        float lite=(100.8-along)/${(201.6/(22*6)).toFixed(7)};
        float id=floor(lite), u=fract(lite)-.5;
        float tilt=sin(id*19.47+.83), bow=cos(id*4.32+1.09);
        float bend=(.145+.082*bow)*(1.-4.*u*u)+.17*u*tilt+.11*tilt;
        h+=cafe*bend*clamp(travel/32.,.65,1.8);
        offset+=cafe*(.38*bow+.27*sin(u*3.1+galleryPosition.y*.72));
        float blur=clamp(fwidth(h),mix(.055,.035,cafe),.85);
        float roof=5.25+.13*sin(offset*.47)+.09*sin(offset*1.3);
        float face=smoothstep(.5-blur,.5+blur,h)*(1.0-smoothstep(roof-blur,roof+blur,h));
        float panes=1.0-smoothstep(.37,.49,abs(fract(offset/4.15)-.5));
        float clerestory=smoothstep(3.75-blur,3.75+blur,h)*(1.0-smoothstep(4.45-blur,4.45+blur,h));
        vec3 image=mix(vec3(.22,.27,.34),vec3(.12,.18,.29),smoothstep(6.0,28.0,h));
        vec3 wharf=mix(vec3(.48,.405,.31),vec3(.13,.15,.16),panes*clerestory*.80);
        float lowerWindows=smoothstep(1.0-blur,1.0+blur,h)*(1.0-smoothstep(1.98-blur,1.98+blur,h));
        wharf=mix(wharf,vec3(.18,.17,.15),lowerWindows*panes*.64);
        float cap=1.0-smoothstep(.1,.23+blur,abs(h-roof));
        // The far arcade reads as narrow dark reveals between alternating
        // warm panels, with two bright courses mirrored below its roof.
        float reveal=abs(fract(offset/4.15)-.5)*4.15;
        float vertical=1.-smoothstep(.055,.075+fwidth(offset),reveal);
        float boards=.5+.5*sin(floor(offset/4.15)*9.31);
        wharf*=1.+cafe*(.105*(boards-.5)-.29*vertical);
        float upperBand=1.-smoothstep(.055,.095+blur,abs(h-roof+.51));
        float brightEdge=1.-smoothstep(.035,.075+blur,abs(h-roof+.29));
        float sillBand=1.-smoothstep(.045,.072+blur,abs(h-2.38));
        wharf=mix(wharf,vec3(.14,.13,.12),.84*cafe*upperBand);
        wharf=mix(wharf,vec3(.77,.73,.66),cafe*(.86*brightEdge+.40*sillBand));
        image=mix(image,wharf,face);
        image=mix(image,mix(vec3(.67,.61,.52),vec3(.84,.78,.69),cafe),cap);
        float water=1.0-smoothstep(.32-blur,.32+blur,h);
        image=mix(image,vec3(.13,.19,.21),water);
        image*=mix(vec3(1.0),vec3(.63,.70,.92),smoothstep(8.1,9.3,galleryPosition.y));
        image*=1.+cafe*(.066*tilt+.028*u);
        // Tilted awning lights pick up the deeper blue visible in the photo.
        float awning=cafe*smoothstep(.12,.22,abs(galleryNormal.y));
        image*=mix(vec3(1.),vec3(.63,.70,1.08),awning);
        float angleMix=smoothstep(.035,.23,facing);
        outgoingLight=mix(outgoingLight,image,.69*angleMix);
      }`
    );
  };
  return glass;
}

// Project the game-built wharf onto the recessed shopfronts. The rail,
// benches and basket occupy a narrow depth range in the bayside photograph.
function cafeShopGlass(base,aggregate) {
  const glass=base.clone();
  const wharf=new THREE.TextureLoader().load(new URL('./textures/ferry-cafe-wharf.webp',import.meta.url).href);
  // Game-rendered elevations of the shrubs and table settings share a transparent
  // atlas. Each row reflects at its own depth in front of the distant bay rail.
  const furnishings=new THREE.TextureLoader().load(new URL('./textures/ferry-cafe-furniture.webp',import.meta.url).href);
  furnishings.colorSpace=THREE.SRGBColorSpace;
  furnishings.anisotropy=4;
  wharf.colorSpace=THREE.SRGBColorSpace;
  wharf.anisotropy=4;
  glass.onBeforeCompile=shader=>{
    shader.uniforms.wharfStrip={value:wharf};
    shader.uniforms.cafeFurnishings={value:furnishings};
    shader.uniforms.pavementMap={value:aggregate};
    shader.uniforms.ferryOrigin={value:new THREE.Vector2(...origin)};
    shader.uniforms.ferryAxis={value:new THREE.Vector2(cs,sn)};
    shader.vertexShader='varying vec3 storefront;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\nstorefront=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=`varying vec3 storefront;
      uniform vec2 ferryOrigin, ferryAxis;
      uniform sampler2D wharfStrip, pavementMap, cafeFurnishings;
      vec3 reflectedFurniture(vec3 behind, vec2 uv, float base, float height){
        if(any(lessThan(uv,vec2(0.))) || any(greaterThan(uv,vec2(1.))))return behind;
        vec4 furniture=texture2D(cafeFurnishings,vec2(uv.x,(base+height*uv.y)/364.));
        return mix(behind,furniture.rgb,furniture.a);
      }
      ${promenadeFinishShader}
      `+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec2 towardBay=vec2(ferryAxis.y,-ferryAxis.x);
        vec2 local=storefront.xz-ferryOrigin;
        vec3 ray=reflect(normalize(storefront-cameraPosition),inverseTransformDirection(normal,viewMatrix));
        float facing=dot(ray.xz,towardBay);
        if(facing>.03){
          float travel=(65.5-dot(local,towardBay))/facing;
          float along=dot(local,ferryAxis)+travel*dot(ray.xz,ferryAxis);
          float h=storefront.y+travel*ray.y;
          vec2 uv=vec2((along+47.)/64.,clamp(h/8.,.002,.998));
          vec3 sceneColor=texture2D(wharfStrip,uv).rgb;
          if(h<.05){
            float floorHit=(.046-storefront.y)/min(-.001,ray.y);
            vec2 pavement=local+floorHit*ray.xz;
            vec2 deck=vec2(dot(pavement,ferryAxis),dot(pavement,towardBay));
            vec2 uvFloor=(pavement+ferryOrigin)*vec2(1.,-1.)*${aggregate.repeat.x};
            sceneColor=texture2D(pavementMap,uvFloor).rgb*promenadeFinish(deck);
          }
          float toPlanters=(${planterV}-dot(local,towardBay))/facing;
          vec2 planterHit=vec2(dot(local,ferryAxis)+toPlanters*dot(ray.xz,ferryAxis),
                               storefront.y+toPlanters*ray.y);
          vec2 planterUV=(planterHit+vec2(38.7,0.))/vec2(15.,1.2);
          sceneColor=reflectedFurniture(sceneColor,planterUV,264.,100.);
          // The gallery roof cuts off upward rays at its lip. Its nearer
          // columns pass in front of the reflected wharf as the viewer walks.
          float toColumn=(${galleryPostLine.toFixed(3)}-dot(local,towardBay))/facing;
          float columnY=storefront.y+toColumn*ray.y;
          float columnU=dot(local,ferryAxis)+toColumn*dot(ray.xz,ferryAxis);
          float pitch=${galleryPostPitch.toFixed(7)};
          float offset=(fract(columnU/pitch)-.5)*pitch*facing/max(length(ray.xz),.001);
          float radius=mix(.166,.082,smoothstep(.44,.64,columnY));
          float aa=max(fwidth(offset),.008);
          float column=(1.-smoothstep(radius-aa,radius+aa,abs(offset)))*step(.046,columnY)*step(columnY,4.28);
          float foot=1.-smoothstep(.49,.53,columnY);
          vec3 bronze=mix(vec3(.050,.043,.041),vec3(.22,.167,.102),foot);
          bronze+=vec3(.17,.16,.14)*(1.-smoothstep(.0,.82,abs(offset/radius+.36)));
          bronze+=vec3(.075,.058,.038)*(1.-smoothstep(.006,.018,abs(columnY-.48)));
          sceneColor=mix(sceneColor,bronze,column);
          float toTables=(58.8-dot(local,towardBay))/facing;
          vec2 tableHit=vec2(dot(local,ferryAxis)+toTables*dot(ray.xz,ferryAxis),
                             storefront.y+toTables*ray.y);
          sceneColor=reflectedFurniture(sceneColor,(tableHit+vec2(38.7,0.))/vec2(15.5,3.2),0.,256.);
          float atLip=storefront.y+(59.25-dot(local,towardBay))*ray.y/facing;
          sceneColor=mix(sceneColor,vec3(.11,.104,.097),smoothstep(4.25,4.31,atLip));
          float limits=smoothstep(0.,.07,uv.x)*(1.-smoothstep(.93,1.,uv.x));
          outgoingLight=mix(outgoingLight,sceneColor*vec3(.48,.49,.48),.67*limits);
        }
        #include <opaque_fragment>`);
  };
  return glass;
}

// The east storefront photograph shows paired glass leaves with dark stiles,
// slim pulls and a shallow grille under the gallery. Leaf widths and setbacks
// are fitted to the existing window bays and stay inside the façade line.
function cafeStorefront(w, left, right, pairedDoors, glass, frame, metal) {
  const center=(left+right)/2;
  w.panel(glass,left,right,2.71,4.22,-.08);
  w.box(frame,center-.022,center+.022,2.71,4.16,-.09,-.018);
  w.box(frame,left,right,2.63,2.71,-.18,.028);
  for (const y of [3.99,4.06,4.13]) {
    w.box(metal,left,right,y,y+.019,-.085,-.005);
  }
  const depth=pairedDoors ? -.18 : -.08;
  w.panel(glass,left,right,.28,2.63,depth);
  w.box(frame,left,right,.046,.283,depth-.02,depth+.038);
  w.box(frame,left-.05,left+.05,.046,4.24,-.20,.068);
  w.box(frame,right-.034,right+.034,.046,4.24,-.20,.052);
  if (!pairedDoors) return;
  w.box(frame,center-.046,center+.046,.27,2.63,depth-.02,depth+.053);
  w.box(frame,left,right,2.55,2.63,depth-.02,depth+.05);
  for (const x of [center-.11,center+.11]) {
    w.box(metal,x-.014,x+.014,.98,1.35,depth+.102,depth+.13);
    for (const y of [1.00,1.32]) w.box(metal,x-.014,x+.014,y,y+.025,depth+.025,depth+.11);
  }
}

// Along the photographed café run the gallery has tall fixed lights over
// smaller awning sashes. The folded metal apron below has a shallow upper row.
function cafeGalleryBay(batch,w,a,b,glass,{sash,edge,apron,reveal}) {
  const pane=(b-a)/6, sill=5.14, hinge=5.88;
  w.box(reveal,a,b,4.28,sill,-.16,3.03);
  for(let j=0;j<6;j++){
    const left=a+j*pane, right=left+pane;
    w.panel(apron,left+.012,right-.012,4.30,4.885,3.048);
    w.panel(apron,left+.012,right-.012,4.906,sill-.013,3.047);
    w.panel(edge,left+.016,right-.016,4.898,4.907,3.051);
    w.panel(edge,left+.012,left+.024,4.312,4.879,3.051);
    w.box(sash,left-.025,left+.025,sill,8.08,2.94,3.046);
    w.box(sash,left,right,hinge-.022,hinge+.022,2.95,3.044);
    w.panel(glass,left+.025,right-.025,hinge+.022,8.08,2.987);
    if(j!==1 && j!==4){
      w.panel(glass,left+.025,right-.025,sill,hinge-.022,2.987);
      continue;
    }
    // A dark cavity and narrow side cheeks are visible behind each tilted pane.
    w.panel(reveal,left+.026,right-.026,sill,hinge-.018,2.944);
    const top=3.035,foot=3.252,low=sill+.042;
    const at=(x,y)=>w.point(x,y,foot+(top-foot)*(y-low)/(hinge-low));
    const face=(mat,l,r,y0,y1)=>batch.quad(mat,at(l,y0),at(r,y0),at(r,y1),at(l,y1));
    face(glass,left+.064,right-.064,low+.029,hinge-.039);
    for(const [u,side] of [[left+.027,1],[right-.027,-1]]){
      batch.triangle(reveal,w.point(u,low,2.964),at(u,low),at(u,hinge));
      face(sash,Math.min(u,u+side*.037),Math.max(u,u+side*.037),low,hinge);
    }
    face(edge,left+.027,right-.027,low,low+.029);
    face(sash,left+.027,right-.027,hinge-.039,hinge);
  }
}

// The architects extended the second floor 10 feet over the plaza. The 22
// lunettes, continuous gallery sash and roof lettering follow bay-side photos.
function baysideElevation(parent,batch,wall,solid,m,glass,aggregate) {
  const east=wall(point(0,56.2),point(-1,56.2));
  const trim=solid('#868b8c',.44), shop=solid('#404b4d');
  const shadedGlass=glass.clone();
  shadedGlass.color.set('#29343a');
  shadedGlass.reflectivity=.16;
  const cafeGlass=cafeShopGlass(shadedGlass,aggregate);
  const cafeMetal={sash:solid('#a59e90',.48),edge:solid('#c2b7a4',.38),
    apron:solid('#8b8582',.56),reveal:solid('#494748',.81)};
  // The bay lights the face of the projecting apron, including the narrow
  // return on the folded edge, even where the gallery shades the storefront.
  cafeMetal.apron.emissive.set('#544f4a');
  cafeMetal.sash.emissive.set('#655f53');
  cafeMetal.edge.emissive.set('#898274');
  const gallery=galleryGlass(glass);
  const windowMaterials={...m,glass:gallery,sash:trim};
  // The east wall faces the opposite direction. Cut every public opening
  // out of the repeating storefront posts as well as the glass.
  const openings=sidePassages.map(p=>[-p.hall[1],-p.hall[0]]);
  openings.push([-bayDoorHalf,bayDoorHalf]);
  openings.sort((a,b)=>a[0]-b[0]);
  const halfWidth=100.8, pitch=halfWidth/11;
  for(let i=0;i<22;i++) {
    const a=-halfWidth+i*pitch, b=a+pitch, mid=(a+b)/2, r=pitch*.423;
    east.box(m.stone,a,mid-r,8.05,14.79,-.45,0);
    east.box(m.stone,mid+r,b,8.05,14.79,-.45,0);
    arch(batch,east,windowMaterials,mid,8.05,9.14,r,14.79,0,true,true);
    const besideCafe=-mid>=cafeGalleryMin && -mid<=cafeGalleryMax;
    if(besideCafe)cafeGalleryBay(batch,east,a,b,gallery,cafeMetal);
    for(let j=0;j<4;j++) {
      const u=a+j*pitch/4, end=u+pitch/4;
      if(!besideCafe){
        east.panel(gallery,u,end,4.63,8.08,2.94);
        east.box(trim,u-.049,u+.049,4.57,8.2,2.90,3.06);
        east.panel(trim,u,end,5.35,5.40,3.015);
        if ((i+j)%3===0) {
          // Lower awning lights tilt out below the fixed gallery panes.
          batch.quad(gallery,east.point(u+.06,4.65,3.18),east.point(end-.06,4.65,3.18),
            east.point(end-.06,5.35,3.01),east.point(u+.06,5.35,3.01));
          east.box(trim,u,end,4.62,4.68,3.01,3.19);
        }
      }
      if (u>=bayDoorHalf || end<=-bayDoorHalf) {
        for(const [l,r] of outsideOpenings(u,end,openings)){
          if (besideCafe) {
            const pairedDoors=j===1 && r-l>2.15;
            cafeStorefront(east,l,r,pairedDoors,cafeGlass,shop,trim);
            continue;
          }
          east.panel(shadedGlass,l,r,.43,4.22,-.08);
          east.box(shop,l-.054,l+.054,.05,4.25,-.12,.07);
          east.panel(shop,l,r,.045,.44,0);
          east.panel(trim,l,r,2.64,2.71,.012);
        }
      }
    }
    for(const [l,r] of outsideOpenings(a-.12,a+.12,openings))east.box(shop,l,r,.045,4.28,-.04,.24);
    if(!besideCafe)east.box(trim,a,b,4.28,4.64,-.16,3.05);
    east.box(trim,a,b,8.07,8.24,-.10,3.08);
    east.box(trim,a,b,14.78,14.96,-.24,.17);
  }
  // One warm metal hood is visible on the café apron in the Perkins&Will
  // wharf photograph. Its 43 cm diameter and bay position are estimates.
  const [hoodX,hoodZ]=point(-3*pitch+.40,56.2+3.048);
  const brass=solid('#c5aa82',.39);
  brass.metalness=.27;
  brass.emissive.set('#554736');
  turned(batch,brass,hoodX,hoodZ,[[4.578,.208],[4.585,.215],[4.598,.215],
    [4.603,.204],[4.640,.199],[4.684,.185],[4.722,.16],[4.754,.125],
    [4.778,.087],[4.795,.046],[4.80,.003]],32);
  turned(batch,cafeMetal.reveal,hoodX,hoodZ,[[4.577,.177],[4.577,.209]],32);
  turned(batch,m.light,hoodX,hoodZ,[[4.568,.002],[4.569,.120],[4.577,.177]],32);
  for(const u of [-halfWidth,halfWidth]) {
    const end=wall(point(u,56.2),point(u,59.25));
    end.panel(glass,0,end.length,4.63,8.08);
    end.box(trim,1.48,1.58,4.63,8.08,-.06,.06);
  }
  // Glazed sidelights frame the open central doors at the end of the passage.
  for(const [a,b] of [[-pitch/2,-bayDoorHalf],[bayDoorHalf,pitch/2]]) {
    east.panel(glass,a,b,.04,4.28,0);
    const jamb=a<0 ? b-.08 : a;
    east.box(shop,jamb,jamb+.08,.045,3.17,-.06,.05);
  }
  east.panel(glass,-bayDoorHalf,bayDoorHalf,3.22,4.28,0);
  east.box(trim,-bayDoorHalf-.08,bayDoorHalf+.08,3.17,3.23,-.06,.08);
  const roof=wall(point(0,32),point(-1,32));
  for(const [text,u,width] of [['PORT OF',-25.2,19.6],['SAN FRANCISCO',26.8,34.0]]) {
    for(let x=u-width/2+.4;x<u+width/2;x+=2.8) {
      roof.box(m.iron,x-.043,x+.043,17.45,21.68,-.08,.01);
      batch.quad(m.iron,roof.point(x,17.45,-.95),roof.point(x+.09,17.45,-.95),
        roof.point(x+.09,21.55,-.04),roof.point(x,21.55,-.04));
    }
    roof.box(m.iron,u-width/2,u+width/2,19.12,19.20,-.06,.02);
    const letters=facadeLettering(parent,roof,text,u,20.58,.08,width,3.85,'#fff8df','Arial, sans-serif');
    // Looking from the plaza, the back of the bay-facing letters reads in reverse.
    const back=letters.material.clone();
    back.side=THREE.BackSide;back.color.set('#403c34');
    letters.add(new THREE.Mesh(letters.geometry,back));
  }
}

// Keep the pale double course parallel to the facade all the way across
// Market. Its spacing and the shaded depth under the portico are estimates.
function westApron(ground,paving) {
  const border=paving.clone(), joint=paving.clone(), covered=paving.clone();
  border.color.setRGB(1.43,1.38,1.23);
  joint.color.set('#827a72');
  covered.onBeforeCompile=shader=>{
    shader.uniforms.apronOrigin={value:new THREE.Vector2(...origin)};
    shader.uniforms.apronAxis={value:new THREE.Vector2(cs,sn)};
    shader.vertexShader=`varying vec2 apron;
      uniform vec2 apronOrigin,apronAxis;
    `+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vec2 pos=(modelMatrix*vec4(position,1.)).xz-apronOrigin;
      apron=vec2(dot(pos,apronAxis),dot(pos,vec2(apronAxis.y,-apronAxis.x)));`);
    shader.fragmentShader='varying vec2 apron;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vec2(abs(apron.x),apron.y);
      float depth=min(22.55-p.x,p.y);
      float shade=smoothstep(-.45,2.8,depth);
      float pier=min(abs(p.x-4.9),min(abs(p.x-14.2),abs(p.x-21.9)));
      float foot=length(max(vec2(pier,abs(p.y+.115))-vec2(.77,.885),0.));
      outgoingLight*=mix(vec3(1.),vec3(.16,.19,.225),shade);
      outgoingLight*=1.-.59*exp(-foot*4.);
      float cheek=length(max(vec2(abs(apron.x-9.5),abs(p.y-6.))-vec2(3.8,2.9),0.));
      float rear=length(max(vec2(1.12-p.x,8.92-p.y),0.));
      outgoingLight*=1.-.55*exp(-min(cheek,rear)*3.8)*shade;
      #include <opaque_fragment>`);
  };
  for(const [a,b,finish] of [[-6.7,-4.77,paving],[-4.77,-4.18,border],
    [-4.18,-4.04,joint],[-4.04,-3.45,border],[-3.45,9.2,covered]]) {
    ground.floor(finish,rectangle(-103,103,a,b),.035);
  }
}

// Keep the deep cornice shade and window reveals local to the
// portico. The stepped ends cast the same band on the two returns.
function porticoStone(base) {
  const stone=base.clone();
  stone.onBeforeCompile=shader=>{
    shader.uniforms.porticoFrame={value:new THREE.Vector4(...origin,cs,sn)};
    shader.vertexShader='uniform vec4 porticoFrame; varying vec3 porticoPos;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 p=(modelMatrix*vec4(position,1.)).xz-porticoFrame.xy;
        porticoPos=vec3(dot(p,porticoFrame.zw),position.y,dot(p,vec2(-porticoFrame.w,porticoFrame.z)));
      `);
    shader.fragmentShader='varying vec3 porticoPos;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float u=abs(porticoPos.x), h=porticoPos.y;
      float depth=max(porticoPos.z,u-${returnFace});
      float pier=min(abs(u-4.9),min(abs(u-14.2),abs(u-21.9)));
      float projection=.19+.36*(1.-smoothstep(1.05,1.12,pier));
      float shadow=smoothstep(12.44,13.42,h+.94*(projection-depth))*(1.-smoothstep(13.93,14.36,h));
      float recess=(1.-smoothstep(-.4,.18,depth))*(1.-smoothstep(11.6,12.6,h));
      float shaft=(1.-smoothstep(.36,.64,abs(pier-.51)))*smoothstep(2.52,2.9,h)
                 *(1.-smoothstep(12.4,12.7,h))*(1.-smoothstep(.09,.49,depth));
      float cover=max(shadow*.92,max(recess*.64,shaft*.57));
      outgoingLight*=mix(vec3(1.04,.99,.94),vec3(.23,.25,.30),cover);
      #include <opaque_fragment>`);
  };
  return stone;
}

// The plaza reflection fades under the arch soffit. Each of the
// seven lights takes a slightly different reflection behind the grille.
// Only the three broad fanlights use this finish.
function westFanlightGlass(base, spring, bottom) {
  const glass=base.clone();
  const centerRadius=bays[3]-1.15, sideRadius=(bays[2]-bays[1])/2-1.15;
  glass.onBeforeCompile=shader=>{
    shader.uniforms.frame={value:new THREE.Vector4(...origin,cs,sn)};
    shader.uniforms.archSize={value:new THREE.Vector4(centerRadius,sideRadius,spring,bottom)};
    shader.vertexShader='uniform vec4 frame; varying vec2 archPos;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        vec3 pt=(modelMatrix*vec4(position,1.)).xyz;
        archPos=vec2(dot(pt.xz-frame.xy,frame.zw),pt.y);
      `);
    shader.fragmentShader='uniform vec4 archSize; varying vec2 archPos;\n'+
      shader.fragmentShader.replace('#include <opaque_fragment>',`
        float u=abs(archPos.x);
        float r=u<archSize.x+.01 ? archSize.x : archSize.y;
        float x=u<archSize.x+.01 ? archPos.x : (u-${-(bays[1]+bays[2])/2})*sign(archPos.x);
        float inset=r-length(vec2(x,max(0.,archPos.y-archSize.z)));
        float light=smoothstep(.02,.46,inset)*smoothstep(archSize.w,archSize.w+.21,archPos.y);
        float pane=floor(3.5+3.5*x/r);
        float reflection=.83+.21*cos(pane*4.5)+.08*cos(archPos.y*2.);
        outgoingLight*=mix(.18,reflection,light);
        #include <opaque_fragment>`);
  };
  return glass;
}

// From the Steuart Tower view the projecting cornice wraps both
// returns, with a low roof inside a raised parapet. Heights and offsets
// are estimated from the paired capitals in the 2026 Hyatt photograph.
function porticoCrown(batch,w,m) {
  const half=returnFace,back=-9.18;
  w.box(m.stone,-half,half,12.56,14.41,back,.19);
  w.box(m.roof,-half,half,14.41,14.52,back,.19);
  w.box(m.stone,-half,half,14.52,16.35,-.38,.22);
  for(const sign of [-1,1]){
    const x=sign*(half-.29);
    w.box(m.stone,x-.29,x+.29,14.52,16.35,back,-.38);
  }
  // Mitred corners and stepped breaks directly over the column pairs.
  // Each station gives x, depth and the outward direction of its profile.
  const path=[[-half,back,-1,0],[-half,.55,-1,1]];
  for(const u of bays){
    // Keep the breaks narrow above the capitals, with the full mitre
    // only where the cornice actually turns onto the side elevations.
    if(u!==bays[0])path.push([u-1.08,.19,-.23,1],[u-1.08,.55,-.23,1]);
    if(u!==bays.at(-1))path.push([u+1.08,.55,.23,1],[u+1.08,.19,.23,1]);
    const l=Math.max(-half,u-1.08),r=Math.min(half,u+1.08);
    w.box(m.stone,l,r,12.57,16.35,.18,.55);
    w.box(m.trim,l,r,12.57,12.74,.54,1.03);
  }
  path.push([half,.55,1,1],[half,back,1,0]);
  const course=profile=>{
    const section=([x,z,nx,nz])=>profile.map(([y,d])=>w.point(x+nx*d,y,z+nz*d));
    let prev=section(path[0]);
    for(const station of path.slice(1)){
      const next=section(station);
      for(let i=1;i<next.length;i++){
        batch.quad(profile[i][2],prev[i-1],next[i-1],next[i],prev[i]);
      }
      prev=next;
    }
  };
  // The projecting die over each column pair steps back above the
  // main cornice. Keep a continuous bed mould below the dark soffit.
  course([[12.45,0],[12.53,.09,m.reveal],[12.65,.11,m.trim],[12.71,0,m.stone]]);
  course([[12.79,0],[12.85,.16,m.reveal],[12.98,.16,m.trim],[13.03,0,m.stone]]);
  course([[13.70,0],[13.78,.17,m.plinth],[13.92,.18,m.reveal],[13.97,.35,m.trim],
    [14.02,.38,m.plinth],[14.11,.89,m.reveal],
    [14.19,.96,m.plinth],[14.36,.96,m.trim],[14.43,1.05,m.stone],
    [14.55,1.05,m.trim],[14.98,.16,m.stone],[15.12,.09,m.trim],[15.18,0,m.stone]]);
  course([[15.36,0],[15.39,.05,m.reveal],[15.46,.05,m.trim],[15.49,0,m.stone]]);
  course([[16.13,0],[16.2,.115,m.reveal],[16.41,.115,m.trim],[16.42,-.06,m.stone],[16.34,-.06,m.trim]]);
}

// The Hyatt and Steuart views show a deep, shaded porch with the entry
// centred under the middle arch. Fit the obscured rear elevation to the
// pier axes and the stair and lift bays in the Port plan. Depths and
// divisions below the lintel are estimates. Keep the jambs on the same
// line as the glazing colliders and the full centre pair open.
function westEntry(batch,w,west,solid,slab) {
  const stone=west.stone.clone(), plaster=solid('#ada99c');
  stone.color.set('#747a7a');
  stone.emissiveIntensity=.055;
  plaster.emissive.set('#4b4945');
  const bronze=solid('#504c42',.49), edge=solid('#928571',.4);
  const bed=solid('#333739'),base=solid('#5c5f5e');
  const glass=west.glass.clone();
  glass.color.set('#10181a');
  glass.specular.set('#141716');
  glass.reflectivity=.061;
  const high=glass.clone();
  high.color.set('#333633');
  high.reflectivity=.073;
  const lamp=solid('#e4ceb1');
  lamp.emissive.set('#ffdc9b');

  // Span the five bays with pale recessed ceiling fields. Deep beams
  // run from the street piers to matching stone responds at the doors.
  slab(plaster,-21.9,21.9,-.06,9.1,4.79);
  for(const u of bays.slice(1,-1)){
    w.box(stone,u-.39,u+.39,4.38,4.81,-8.95,-.73);
    w.box(plaster,u-.44,u+.44,4.29,4.39,-8.95,-.73);
  }
  w.box(base,-21.9,21.9,4.34,4.81,-9.16,-8.53);
  for(let i=1;i<bays.length;i++){
    const l=bays[i-1],r=bays[i],mid=(l+r)/2;
    for(const v of [.88,4.65,8.44]){
      w.box(stone,l+.39,r-.39,4.53,4.80,-v-.14,-v+.14);
      w.box(plaster,l+.39,r-.39,4.46,4.54,-v-.19,-v+.19);
    }
    for(const x of [l+.47,r-.47])w.box(plaster,x-.08,x+.08,4.54,4.8,-8.4,-.78);
    for(const v of [2.76,6.55]){
      w.box(bronze,mid-.33,mid+.33,4.59,4.8,-v-.33,-v+.33);
      w.box(lamp,mid-.27,mid+.27,4.55,4.60,-v-.27,-v+.27);
    }
  }

  function pier(a,b){
    w.box(stone,a,b,.035,4.35,-9.43,-8.92);
    w.box(base,a,b,.035,.56,-8.93,-8.88);
    w.box(stone,a-.07,b+.07,3.98,4.16,-8.95,-8.79);
    w.box(plaster,a-.13,b+.13,4.16,4.34,-8.95,-8.68);
  }
  // Separate glazed openings with deep returns. Keep the upper lights
  // across the doorway continuous and stop all lower framing at the jamb.
  function screen(a,b,divisions,floor,head,open=false){
    const pitch=(b-a)/divisions;
    const bar=(lo,hi)=>w.box(bronze,a,b,lo,hi,-9.22,-8.96);
    bar(head,head+.16);
    w.box(edge,a,b,head+.12,head+.17,-8.98,-8.91);
    for(let j=0;j<divisions;j++){
      const x=a+j*pitch;
      w.panel(high,x,x+pitch,head+.16,4.34,-9.16);
      if(j)w.box(bronze,x-.036,x+.036,head+.16,4.34,-9.18,-9.04);
    }
    const leaf=(l,r)=>{
      w.panel(glass,l,r,floor,head,-9.06);
      w.box(bronze,l,r,floor,floor+.24,-9.12,-8.98);
      w.box(bronze,l,r,floor+1.01,floor+1.10,-9.09,-8.98);
      w.box(edge,l,r,floor+.24,floor+.27,-9.08,-8.97);
    };
    const stile=x=>w.box(bronze,x-.052,x+.052,floor,head,-9.18,-8.90);
    stile(a+.052);stile(b-.052);
    for(let j=0;j<divisions;j++){
      const x=a+j*pitch;
      if(open && j>=2 && j<4)continue;
      leaf(x,x+pitch);
      if(j && !(open && j===4))stile(x);
    }
    if(open){
      for(const sign of [-1,1])stile(sign*1.172);
    }
  }
  // Six equal lights across the centre. The two middle ones give
  // the original 2.24 m clear opening below the bronze transom.
  screen(-3.36,3.36,6,.035,2.72,true);
  for(const sign of [-1,1]){
    const respond=(a,b)=>sign<0?pier(-b,-a):pier(a,b);
    respond(3.36,5.7);
    respond(13.3,15.1);
    respond(20.9,21.9);
    screen(sign*18-2.9,sign*18+2.9,5,.035,2.78);
  }
  screen(-13.3,-5.7,6,.035,2.78);
  // The stair bay has its own raised entrance and a level landing.
  // Keep the stair, sloping stone cheeks and rails inside its old bounds.
  const rise=.15,run=.385,count=13,front=3.1,top=.035+rise*count;
  const end=front+count*run;
  screen(5.7,13.3,6,top,4.03);
  w.box(base,6,13,.035,top,-9.15,-end);
  for(let i=0;i<count;i++){
    const v=front+i*run,h=.035+(i+1)*rise;
    w.box(base,6,13,0,h-.044,-v-run,-v);
    w.box(stone,6,13,h-.044,h,-v-run,-v+.022);
  }
  for(const x of [5.85,13.15]){
    const low=.36;
    const at=(dx,v,y)=>w.point(x+dx,y,-v);
    const endY=low+rise*count;
    for(const dx of [-.15,.15]){
      batch.quad(stone,at(dx,front,.035),at(dx,end,.035),at(dx,end,endY),at(dx,front,low));
    }
    batch.quad(stone,at(-.15,front,.035),at(.15,front,.035),at(.15,front,low),at(-.15,front,low));
    batch.quad(plaster,at(-.15,front,low),at(.15,front,low),at(.15,end,endY),at(-.15,end,endY));
    w.box(stone,x-.15,x+.15,.035,endY,-8.93,-end);
    for(const t of [.03,.5,.97]){
      const v=front+t*run*count,y=low+t*count*rise;
      w.box(bronze,x-.03,x+.03,y-.02,y+.72,-v-.03,-v+.03);
    }
    beam(batch,edge,at(0,front,low+.72),at(0,end,endY+.72),.068);
  }
}

// In the Hyatt view the long blue-grey roof light is narrower than
// the opaque slopes below. Keep the end cuts on the two market gables
// and let the clock shaft interrupt the west eave.
function westHallRoof(batch,w,west,solid){
  const sheet=solid('#978e82',.83),glass=west.wingGlass.clone();
  sheet.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  sheet.map.wrapS=sheet.map.wrapT=THREE.RepeatWrapping;
  sheet.map.colorSpace=THREE.SRGBColorSpace;
  sheet.map.repeat.setScalar(.094);
  sheet.userData.groundTiling=true;
  glass.color.set('#607b85');
  glass.emissive.set('#3c525e');
  glass.emissiveIntensity=.45;
  const half=100;
  const pitch=2*half/130;
  const at=(x,v,y)=>w.point(x,y,-v);
  // Fold up at the glazing curb. The raised cap and end cheeks seal
  // the existing 19.45 m ridge at the last pair of frames.
  const profile=[[19,17.45],[23.76,18.915],[23.76,19.09],[25.4,19.61],
    [25.6,19.61],[27.24,19.09],[27.24,18.915],[32,17.45],[32,14.78]];
  const finishes=[sheet,west.sash,glass,west.trim,glass,west.sash,sheet,west.glass];
  for(const [i,mat] of finishes.entries()){
    const a=profile[i],b=profile[i+1];
    batch.quad(mat,at(-half,...a),at(half,...a),at(half,...b),at(-half,...b));
    if(i>=1 && i<=5)for(const x of [-half,half]){
      batch.triangle(west.sash,at(x,...a),at(x,...b),at(x,25.5,19.44));
    }
  }
  for(let i=0;i<=130;i++){
    const x=-half+i*pitch;
    for(const sign of [-1,1]){
      const edge=25.5+sign*1.74,top=25.5+sign*.1;
      const width=i%5===0 ? .057 : .026;
      batch.quad(west.sash,at(x-width,edge,19.105),at(x+width,edge,19.105),
        at(x+width,top,19.625),at(x-width,top,19.625));
    }
    if(Math.abs(x)<5.55)continue;
    w.box(i%5===0 ? west.trim : west.sash,x-.055,x+.055,15.11,17.29,-19.18,-18.89);
  }
  for(const [a,b] of [[-half,-5.55],[5.55,half]]){
    w.panel(west.wingGlass,a,b,15.04,17.37,-19.13);
    w.box(west.reveal,a,b,17.26,17.46,-19.21,-18.62);
    w.box(west.trim,a,b,17.46,17.55,-19.38,-18.55);
    w.box(west.reveal,a,b,14.77,15.12,-19.15,-18.75);
    w.box(west.sash,a,b,16.57,16.65,-19.15,-18.98);
    // Shallow fall from the clerestory sill to the parapet gutter.
    batch.quad(sheet,at(a,9.64,14.79),at(b,9.64,14.79),at(b,18.86,15.04),at(a,18.86,15.04));
    for(const x of [a,b])batch.triangle(west.reveal,at(x,9.64,14.79),at(x,18.86,15.04),at(x,18.86,14.78));
  }
}

export function buildFerryBuilding(batch,ground,wall,solid,paving,parent,baysideGlass) {
  const m={stone:solid('#cbc8ba'),trim:solid('#dcd9cc'),reveal:solid('#a5a497'),shade:solid('#555951'),
    glass:solid('#687777',.35),sash:solid('#505952'),iron:solid('#414641'),dial:solid('#f0e6c9'),
    roof:solid('#767671'),cap:solid('#887c67'),flag:solid('#a34f48'),flagBlue:solid('#354963'),light:solid('#f6e6c1')};
  m.clockEnamel=solid('#cfd3d6',.70);m.clockEdge=solid('#707778',.54);
  m.clockSash=solid('#d9ded9',.53);
  m.clockIron=solid('#292928',.62);
  m.paneBlue=solid('#aab9b3',.37);m.paneMist=solid('#c4c5b6',.40);m.paneOlive=solid('#b6b4a0',.41);
  // One original frosted-glass wash across the four dials, with heavier
  // deposition at the bottom of the glazing in the close-up.
  const clockGlass=new THREE.TextureLoader().load(new URL('./textures/ferry-clock-glass.webp',import.meta.url).href);
  clockGlass.colorSpace=THREE.SRGBColorSpace;
  clockGlass.wrapS=clockGlass.wrapT=THREE.RepeatWrapping;
  clockGlass.repeat.set(1/3.54,1/3.54);
  clockGlass.offset.y=-(36.25-1.77)/3.54;
  for(const pane of [m.paneBlue,m.paneMist,m.paneOlive]){
    pane.map=clockGlass;
    pane.userData.wallTiling=true;
    pane.userData.wallBasis=[cs+sn,sn-cs];
  }
  m.stone.color.set('#b9babc');m.stone.emissive.set('#63686b');m.stone.emissiveIntensity=.32;
  m.trim.emissive.set('#8a887b');m.trim.emissiveIntensity=.43;
  m.light.emissive.set('#fff0c4');m.light.emissiveIntensity=.75;
  const w=wall(point(0,0),point(1,0));
  const slab=(material,a,b,front,back,y)=>batch.floor(material,rectangle(a,b,front,back),y);
  const wallAt=(u,a,b,lo,hi,mat)=>{
    const side=wall(point(u,a),point(u,b));side.panel(mat,0,side.length,lo,hi);
  };
  westApron(ground,paving);
  // Terminate the light hall paving behind the recessed screen so it
  // cannot leave a bright strip below the shaded west doorways.
  ground.floor(paving,rectangle(-14,14,9.18,58.5),.045);
  const west = westElevationFinishes(solid, m);
  west.shop=west.glass.clone();
  west.shop.color.set('#302927');
  west.shop.emissive.set('#644327');
  west.shop.emissiveIntensity=.17;
  west.shop.reflectivity=.31;
  const wings={...west,stone:wingStone(west.stone),bronze:solid('#473c34',.52),
    counter:solid('#634a3d'),lining:solid('#d5cbbc')};
  wings.lining.emissive.set('#998e81');
  wings.lining.emissiveIntensity=.32;
  wings.counter.map=new THREE.TextureLoader().load(new URL('./textures/ferry-seat-hardwood.webp',import.meta.url).href);
  wings.counter.map.colorSpace=THREE.SRGBColorSpace;
  wings.counter.map.wrapS=wings.counter.map.wrapT=THREE.RepeatWrapping;
  wings.counter.map.repeat.set(.42,1.36);
  wings.counter.userData={wallTiling:true,wallBasis:[cs,sn]};
  westWing(batch,w,wings,marketBounds[0],bays[0]);
  westWing(batch,w,wings,bays.at(-1),100.8);
  // Rear shell, raised centre roof and the long gabled skylight of the nave.
  northMarketEnd(batch,wall,west,solid);
  // Cover the inset return up to the edge of the existing promenade slab.
  slab(paving,marketBounds[0]-.02,marketBounds[0]+.88,9,19,.045);
  southMarketEnd(batch,wall,west,solid);
  for(const u of [marketBounds[0],marketBounds[1]]){
    const glass=u===marketBounds[1]?west.shop:baysideGlass;
    for(const [a,b] of [[marketBounds[2],23.85],[26.75,marketBounds[3]]]) wallAt(u,a,b,0,4.62,glass);
    wallAt(u,23.85,26.75,3.15,4.62,glass);
    const jambs=wall(point(u,0),point(u,1));
    for(const v of [23.85,26.75]){
      if(u===marketBounds[1])jambs.box(m.sash,v-.052,v+.052,0,4.62,-.045,.045);
      else jambs.panel(m.sash,v-.052,v+.052,0,4.62);
    }
  }
  const marketFloor=marketFinish(solid,false);
  buildNorthArcade(batch,ground,solid,wall,point,rectangle,parent,marketFloor,west);
  // One paving surface across the arches and passage. Only the ceiling steps down.
  const southPaving=arcadePaving(w,marketFloor,bays.at(-1));
  ground.floor(southPaving,rectangle(bays.at(-1),100.8,8.88,17.31),.047);
  for (const [left,right] of outsideOpenings(bays.at(-1),100.8,sidePassages.map(p=>p.west))) {
    slab(wings.lining,left,right,9.55,17.31,4.78);
    w.box(wings.lining,left,right,4.27,4.77,-10.12,-9.6);
  }
  for(const {west:[a,b]} of sidePassages){
    const top=a<0 ? 4.61 : 4.78;
    for(const x of [a,b])wallAt(x,9.55,17.3,portalHead,top,wings.lining);
    w.box(wings.lining,a,b,portalHead,top,-9.68,-9.55);
  }
  buildSidePassages(parent,batch,ground,solid,wall,point,rectangle,baysideGlass,marketFloor);
  buildMarketplace(batch,ground,wall,solid,point,rectangle,parent,marketFloor);
  const aggregate=promenadeAggregate();
  baysideElevation(parent,batch,wall,solid,m,baysideGlass,aggregate);
  buildBaysideWalk(batch,ground,wall,solid,point,rectangle,parent,aggregate);
  slab(m.roof,-100.8,100.8,8.85,19,14.78);
  slab(m.roof,-100.8,100.8,32,56.2,14.78);
  westHallRoof(batch,w,west,solid);
  // The west wings and clock tower have separate lighting.
  const porticoFinish={...west,stone:porticoStone(west.stone)};
  // The 2026 Hyatt elevation puts the pedestal shoulders about
  // one sixth of the way up the portico. Keep the entire base in the
  // existing 1.54 m collision width. The paired shafts spread above it.
  for(const u of bays) {
    w.box(porticoFinish.stone,u-.72,u+.72,0,12.56,-.77,.39);
    w.box(west.trim,u-.77,u+.77,.035,.33,-.77,1);
    w.box(porticoFinish.stone,u-.74,u+.74,.33,2.11,-.76,.87);
    w.box(west.plinth,u-.76,u+.76,2.11,2.21,-.76,.94);
    w.box(west.trim,u-.77,u+.77,2.21,2.35,-.77,1);
    w.box(porticoFinish.stone,u-.94,u+.94,2.35,2.57,-.77,1.04);
    w.box(west.trim,u-1.04,u+1.04,2.57,2.68,-.8,1.14);
    w.box(porticoFinish.stone,u-1.15,u+1.15,4.32,12.56,-.77,.09);
    w.box(west.trim,u-1.08,u+1.08,12.43,12.59,-.74,1.23);
    for(const offset of [-.51,.51]) {
      const [x,z]=point(u+offset,-.72);
      turned(batch,west.trim,x,z,[
        [2.68,.48],[2.77,.48],[2.83,.505],[2.89,.485],[2.95,.412],
        [3.00,.40],[3.06,.437],[3.12,.427],[3.16,.385],
        [11.52,.322],[11.57,.348],[11.63,.348],[11.66,.328],
        [12.04,.355],[12.25,.42],[12.35,.48],[12.43,.485]
      ],16);
      capitalLeaves(batch,west.trim,x,z);
    }
  }
  // Fraction covered by the pale blinds in each of the three west bays,
  // estimated from the 2026 elevated photograph looking across the tracks.
  const blinds = [
    [1,1,1,.49,.49,1,1],
    [.25,.27,.26,.27,.26,.27,.27],
    [.53,1,1,1,1,1,1]
  ];
  // The plaza photograph shows the diagonal grille continuing down
  // to the sash, with deep shadow behind the smaller triplets.
  const transomFrame=solid('#817e71',.53);
  const screen={...porticoFinish,sash:transomFrame,glass:west.glass.clone()};
  screen.glass.color.set('#16171a');
  screen.glass.reflectivity=.083;
  const springLine=8.12, sashHead=7.81;
  const mainScreen={...screen,glass:westFanlightGlass(screen.glass,springLine,sashHead)};
  const transomGlass = west.glass.clone();
  transomGlass.reflectivity=.052;
  const transomBlind = [solid('#9fabaa'),solid('#868e88'),solid('#b6b5a8')];
  // The same small arch and triplet turn the corner onto both short faces.
  function endBay(w,a,b) {
    const u=(a+b)/2,r=(b-a)/2;
    const spring=4.74;
    arch(batch,w,screen,u,spring,spring,r,8.35,.02,true,true);
    westArchMolding(batch,w,west.trim,u,r,spring);
    fanlightGrid(batch,w,screen,u,spring,r,.24,5);
    // A projecting sill separates the glazed semicircle from the open passage.
    w.box(west.reveal,a,b,spring-.39,spring-.25,-.68,.09);
    w.box(west.trim,a-.04,b+.04,spring-.25,spring-.10,-.70,.20);
    w.box(porticoFinish.stone,a,b,spring-.10,spring+.035,-.70,.25);
    // The end bays have three deep rectangular lights under a heavy lintel.
    const sill=8.82, head=11.53, margin=.40, post=.41;
    w.box(porticoFinish.stone,a,b,8.35,sill,-.73,.04);
    w.box(porticoFinish.stone,a,b,head,12.59,-.73,.04);
    w.box(west.trim,a,b,8.48,8.64,-.26,.20);
    w.box(west.plinth,a,b,sill-.27,sill-.16,-.74,.11);
    w.box(west.trim,a,b,sill-.16,sill,-.74,.26);
    w.box(porticoFinish.stone,a,a+margin,sill,head,-.73,.04);
    w.box(porticoFinish.stone,b-margin,b,sill,head,-.73,.04);
    const pane=(b-a-2*margin-2*post)/3;
    for(let j=0;j<3;j++){
      const left=a+margin+j*(pane+post), right=left+pane;
      w.panel(transomGlass,left,right,sill,head,-.72);
      w.box(west.reveal,left,right,head-.14,head,-.72,.05);
      // Two stacked crosses in each deep light on both returns.
      const mid=(sill+head-.14)/2;
      w.box(transomFrame,left,right,mid-.034,mid+.034,-.68,-.55);
      for(const h of [sill,mid]){
        const p=(x,y)=>w.point(x,y,-.57);
        const top=h+mid-sill;
        for(const [lo,hi] of [[h,top],[top,h]]){
          batch.quad(transomFrame,p(left,lo),p(left+.06,lo),p(right,hi),p(right-.06,hi));
        }
      }
      if(j<2) w.box(porticoFinish.stone,right,right+post,sill,head,-.73,.04);
    }
  }
  for(let i=0;i<5;i++) {
    const a=bays[i]+1.15,b=bays[i+1]-1.15,u=(a+b)/2,r=(b-a)/2;
    if (i===0 || i===4) {
      endBay(w,a,b);
    } else {
      const spring=springLine, bottom=5.71, head=sashHead;
      arch(batch,w,mainScreen,u,spring,spring,r,12.59,.02,true,true);
      westArchMolding(batch,w,west.trim,u,r,spring);
      const leaves=blinds[i-1],pitch=(b-a)/leaves.length;
      fanlightGrid(batch,w,screen,u,spring,r,.24,leaves.length,spring-head);
      // The lights and the arched glass share one recessed plane.
      // Return the stone down the sides to the projecting sill.
      w.panel(mainScreen.glass,a,b,head,spring,-.38);
      w.box(porticoFinish.stone,a,b,5.32,bottom,-.73,.01);
      w.box(west.trim,a,b,bottom-.15,bottom,-.48,.16);
      for(const x of [a,b-.105]){
        w.box(west.trim,x,x+.105,bottom,spring,-.42,.02);
        w.box(west.trim,x-.06,x+.165,spring-.19,spring,-.4,.15);
      }
      w.box(transomFrame,a,b,head-.045,head+.045,-.39,-.21);
      for (const [j,covered] of leaves.entries()) {
        const left=a+j*pitch,right=left+pitch;
        const hem=head-(head-bottom)*covered;
        if(hem>bottom)w.panel(transomGlass,left,right,bottom,hem,-.38);
        w.panel(transomBlind[i-1],left,right,hem,head,-.38);
        if(j)w.box(transomFrame,left-.033,left+.033,bottom,head,-.39,-.24);
        if(hem>bottom)w.panel(transomFrame,left,right,hem,hem+.035,-.37);
      }
      // A continuous pale lintel projects above the shaded opening.
      w.box(porticoFinish.stone,a-.44,b+.44,4.32,4.76,-.77,.08);
      w.box(west.trim,a-.44,b+.44,4.32,4.43,-.81,.16);
      w.box(west.reveal,a,b,4.76,4.91,-.76,.16);
      w.box(porticoFinish.stone,a,b,4.91,5.33,-.73,.14);
      w.box(west.trim,a,b,5.29,5.40,-.73,.27);
      w.box(west.trim,a,b,5.49,5.63,-.37,.08);
    }
  }
  porticoCrown(batch,w,porticoFinish);
  westEntry(batch,w,west,solid,slab);

  for (const sign of [-1,1]) {
    // Run the local axis in the opposite direction on the north side so
    // that the window recesses and exterior projections face outwards.
    const side=wall(point(sign*returnFace,0),point(sign*returnFace,sign));
    const [a,b]=sign>0 ? [returnStart,returnEnd] : [-returnEnd,-returnStart];
    endBay(side,a,b);
    side.box(porticoFinish.stone,a,b,12.59,13.85,-.74,.04);
    const [l,r]=sign>0 ? [returnEnd,8.96] : [-8.96,-returnEnd];
    side.box(porticoFinish.stone,l,r,0,13.85,-.74,.035);
    side.box(west.reveal,a,b,4.73,4.81,-.74,-.39);
    side.box(west.plinth,l,r,.035,.97,-.74,.095);
    side.box(west.trim,l,r,.97,1.17,-.74,.14);
    side.box(west.trim,l,r,4.49,4.71,-.74,.135);
  }
  // Open the central passage onto the marketplace aisle and east vestibule.
  const interior=solid('#d8d1bc'), soffit=solid('#c7c3b5'), floorTrim=solid('#868076');
  for(const [a,b,front,back] of publicAreas.slice(1,-1)) {
    if (front===21.45) continue; // The long marketplace now spans this crossing.
    // The walk rectangles overlap at the entrance. Stop the hall lining
    // behind the stone jambs so it cannot project into the portico.
    const start=Math.max(front,9.18);
    slab(soffit,a,b,start,back,4.62);
    for(const u of [a,b]) {
      wallAt(u,start,back,0,4.62,interior);
      const lining=wall(point(u,start),point(u,back));
      for(let t=1;t<lining.length-1;t+=3.7) {
        const end=Math.min(t+2.9,lining.length-.35);
        lining.box(m.sash,t,end,.60,3.18,-.04,.04);
        lining.box(m.glass,t+.08,end-.08,.69,3.08,-.06,.06);
      }
    }
  }
  for(const [v,left,right,innerL,innerR] of [[21.45,-7.75,7.75,-3.95,4.1],[29.15,-7.75,7.75,-3.6,2.45],[47.42,-13.4,12.9,-3.6,2.45]]) {
    w.panel(interior,left,innerL,0,4.62,-v);
    w.panel(interior,innerR,right,0,4.62,-v);
  }
  for(let v=9.3;v<55;v+=3.65) {
    slab(m.light,-.45,.45,v,v+.14,4.60);
    slab(floorTrim,-2.4,2.4,v,v+.032,.052);
  }

  clockTower(batch,wall,m,west);
}
