// Historic L-shaped public lobby. SF Landmark 107 records the Mission arm as
// 208 ft long × 25 ft high. Width and fixture sizes are estimates from the plan
// and The wub’s July 2023 gallery photographs on Wikimedia Commons.
import * as THREE from 'three';
import { dressExhibitRack } from './RinconExhibitRack.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { turned } from './WaterfrontFixtures.js';
import { allowFootprint } from './WalkableFootprint.js';

export const missionEnds = [[-201.2,-78.3],[-203.4,4.5]];
const length = Math.hypot(-2.2,82.8), tx = -2.2/length, tz = 82.8/length;
const start = 17.25, end = start+63.3984, front = -.68, back = -7.43;
const floorY = .272, ceiling = floorY+7.62;
const missionSashStart=25.22, sashSpacing=9.49, spearSashD=-10.43;
const doors = [25.22,63.18];
// OSM corridor 1589887166 turns toward the Spear door at its southwest end.
const wingWidth=6.48, wingEnd=-23.48, wingCorner=end-wingWidth;
// Scaled from the L-shaped mural plan. The Spear threshold falls beyond
// the mural wall, down the short passage visible beneath the railroad scene.
const muralEndD=-17.04, passageDepth=1.82;
const caseD=-11.15, palmD=-14.35;
const spearDoorD=-19.92, spearFaceU=82.85;
export const spearEnds=[missionEnds[1],[-112.9,7]];
const benches = [37.3,65.7];
const cases = [22.1,32.2,42.9,52.5,69.4];
const zone = {id:'rincon-annex-lobby',name:'Rincon Annex · Historic postal lobby'};

function ring(a,b,near,far) {
  return [[a,near],[b,near],[b,far],[a,far]].map(([u,d])=>
    [missionEnds[0][0]+tx*u-tz*d,missionEnds[0][1]+tz*u+tx*d]);
}
export function postalLobbyZone(x,z) {
  if(x < -204 || x > -177 || z < -62 || z > 10)return null;
  const dx=x-missionEnds[0][0], dz=z-missionEnds[0][1];
  const u=dx*tx+dz*tz,d=-dx*tz+dz*tx;
  if(u>=wingCorner && u<=end && d>=wingEnd && d<=front)return zone;
  if(u>=end && u<=spearFaceU+.45 && Math.abs(d-spearDoorD)<=1.11)return zone;
  return u>=start && u<=end && d>=back && d<=.42 ? zone : null;
}
export function postalFloor(ground,stone) {
  ground.floor(stone,ring(start,end,front,back),floorY);
  ground.floor(stone,ring(wingCorner,end,back+.02,wingEnd),floorY);
  ground.floor(stone,ring(end-.06,spearFaceU+.35,spearDoorD+1.1,spearDoorD-1.1),floorY);
  // The surveyed Spear link is a concrete footway. Its small grade is estimated.
  ground.floor(stone,ring(spearFaceU+.32,spearFaceU+3.3,spearDoorD+1.45,spearDoorD-1.45),
    spearApronHeight);
  for(const u of doors)ground.floor(stone,ring(u-1.1,u+1.1,.56,front-.08),floorY);
}
function spearApronHeight(x,z) {
  const u=(x-missionEnds[0][0])*tx+(z-missionEnds[0][1])*tz;
  return .014+(floorY-.014)*Math.min(1,Math.max(0,(spearFaceU+3.25-u)/2.9));
}
export function allowPostalLobby(extend,colliders) {
  allowFootprint(ring(start,end,front,back),extend,.28,2);
  allowFootprint(ring(wingCorner,end,back+1.15,muralEndD),extend,.28,2);
  const center=end-wingWidth/2;
  allowFootprint(ring(center-.96,center+.96,muralEndD+.85,muralEndD-passageDepth-.8),extend,.26);
  allowFootprint(ring(wingCorner,end,muralEndD-passageDepth,wingEnd),extend,.28,2);
  allowFootprint(ring(end-.9,spearFaceU+4.5,spearDoorD+1.05,spearDoorD-1.05),extend,.25);
  for(const u of doors)allowFootprint(ring(u-1.07,u+1.07,1.55,front-.85),extend,.26);
  const fixtures=[[ring(end-3.0,end-3.68,caseD+1,caseD-1),'Spear gallery display'],
    [ring(end-3.11,end-3.85,palmD+.37,palmD-.37),'Spear gallery palm'],...benches.map(u=>[ring(u-.57,u+.57,-3.75,-4.61),'postal lobby bench']),
    ...cases.map(u=>[ring(u-1.17,u+1.17,front,front-.65),'postal exhibit case'])];
  for(const [corners,name] of fixtures){
    const xs=corners.map(p=>p[0]),zs=corners.map(p=>p[1]);
    colliders.push({minX:Math.min(...xs),maxX:Math.max(...xs),minZ:Math.min(...zs),maxZ:Math.max(...zs),name});
  }
}

// Original artwork by Anton Refregier. Atlas cropped/resized from Carol M.
// Highsmith's Jon B. Lovelace Collection, Library of Congress.
// See public/rincon-mural-credits.txt for image IDs, creators and licenses.
// https://www.loc.gov/pictures/collection/highsm/item/2013630284/
function murals(w,parent) {
  const positions=[],uv=[];
  function panel(i,corners){
    const x=i%4/4,y=1-Math.floor(i/4)/6;
    const coords=[[x+.001,y-1/6+.001],[x+.249,y-1/6+.001],[x+.249,y-.001],[x+.001,y-.001]];
    for(const k of [0,1,2,0,2,3]){positions.push(...corners[k]);uv.push(...coords[k])}
  }
  function side(i,u,width,d,reverse=false){
    const half=width*(reverse?0.5:-0.5), a=u-half,b=u+half;
    panel(i,[w.point(a,4.25,d),w.point(b,4.25,d),w.point(b,6.48,d),w.point(a,6.48,d)]);
  }
  // Centers follow the numbered Rincon Annex Lobbies plan, measured from its
  // northeast end. Paintings face the aisle on opposite sides of the hall.
  for(const [i,u,width] of [[16,18.7,2.1],[17,22.2,4.98],[18,27.7,2.1],[0,32,4.98],[1,36.5,2.1],[2,41,4.98],[3,45.7,2.1],
    [4,50.1,4.98],[5,54.8,2.1],[6,59.2,4.98],[9,63.7,2.1],[7,68.3,4.98],[8,72.9,2.1]])side(i,u,width,back+.05,true);
  for(const [i,u,width] of [[10,75.93,4.35],[11,67.9,2.29],[12,58.4,5.64],
    [19,48.95,5.0],[20,20.48,4.9],[13,39.45,4.9],[14,29.97,4.9]])side(i,u,width,front-.05);
  panel(15,[w.point(start+.15,4.25,front-.2),w.point(start+.15,4.25,back+.2),
    w.point(start+.15,6.48,back+.2),w.point(start+.15,6.48,front-.2)]);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const map=new THREE.TextureLoader().load(new URL('./textures/rincon-murals.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
  mesh.name='Refregier mural gallery';parent.add(mesh);
}

function openPostalDoor(w,u,nickel) {
  const along=p=>(p[0]-w.origin[0])*w.tx+(p[2]-w.origin[1])*w.tz;
  const depth=p=>-(p[0]-w.origin[0])*w.tz+(p[2]-w.origin[1])*w.tx;
  w.batch.cutPlanes([p=>along(p)-u+1.08,p=>u+1.08-along(p),p=>p[1]-.269,p=>2.5-p[1],
    p=>depth(p)+1.3,p=>.5-depth(p)]);
  for(const side of [-1,1]){
    const jamb=u+side*1.08;
    w.box(nickel,jamb-.035,jamb+.035,.27,2.51,-.69,.38);
    // Park the glass leaves against the jambs, inside the opening.
    const leaf=jamb-side*.06;
    w.box(nickel,leaf-.019,leaf+.019,.29,.61,-.64,.34);
    w.box(nickel,leaf-.019,leaf+.019,2.41,2.47,-.64,.34);
    for(const d of [-.64,.31])w.box(nickel,leaf-.019,leaf+.019,.61,2.42,d,d+.031);
    w.box(nickel,leaf-.035,leaf+.035,1.18,1.22,-.60,.27);
  }
  w.box(nickel,u-1.12,u+1.12,2.50,2.58,-.69,.38);
}

// The two rows of windows are at right angles. Keep the diffuse sky wash
// fixed to the sashes as the viewer moves and the polished floor reflects.
function galleryDaylight(material) {
  const finish=material.onBeforeCompile;
  const baseKey=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>baseKey+'-rincon-daylight';
  material.onBeforeCompile=function(shader,renderer) {
    finish.call(this,shader,renderer);
    shader.uniforms.galleryBasis={value:new THREE.Vector4(...missionEnds[0],tx,tz)};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>', `#include <common>
        varying vec3 vGalleryPosition;
        uniform vec4 galleryBasis;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 delta = position.xz - galleryBasis.xy;
        vGalleryPosition = vec3(dot(delta, galleryBasis.zw), position.y,
          dot(delta, vec2(-galleryBasis.w, galleryBasis.z)));`);
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vGalleryPosition;
        float sashWash(float along, float depth, float height) {
          float spread = 1.7 + 0.42 * depth;
          vec3 offset = vec3(max(0.0, abs(along)-1.5)/spread, depth/5.1,
            max(0.0, abs(height-3.85)-2.6)/3.4);
          return exp2(-dot(offset, offset));
        }`)
      .replace('#include <opaque_fragment>', `
        float along = vGalleryPosition.x - ${missionSashStart};
        float bay = clamp(floor(along/${sashSpacing}+0.5), 0.0, 5.0);
        float mission = sashWash(along-bay*${sashSpacing},
          abs(vGalleryPosition.z-(${front})), vGalleryPosition.y);
        float spear = sashWash(vGalleryPosition.z-(${spearSashD}),
          abs(vGalleryPosition.x-${end}), vGalleryPosition.y);
        // The partition ends the spill before the public connector.
        spear *= smoothstep(${muralEndD-1}, ${muralEndD+1}, vGalleryPosition.z);
        float wash = min(1.0, mission+spear);
        outgoingLight *= mix(vec3(0.68,0.66,0.64),vec3(1.64,1.85,2.10),wash);
        #include <opaque_fragment>`);
  };
  return material;
}

// One textured quad per ceiling bay keeps the indirect light fixed to each
// pendant, including the shorter bays at the ends of the two galleries.
function galleryCeiling() {
  const positions=[], uv=[], lensVertices=[], lensColors=[];
  const lensProfile=[
    [.82,-.707,new THREE.Color('#c6c5ab')], [.72,-.728,new THREE.Color('#e3dfc4')],
    [.46,-.739,new THREE.Color('#fff8df')], [0,-.742,new THREE.Color('#fffcef')],
  ];
  const map=new THREE.TextureLoader().load(new URL('./textures/rincon-ceiling-wash.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return {
    bay(w,a,b,near,far) {
      const corners=[[a,near],[b,near],[b,far],[a,far]];
      const coords=[[0,0],[1,0],[1,1],[0,1]];
      for(const i of [0,1,2,0,2,3]){
        positions.push(...w.point(corners[i][0],ceiling,corners[i][1]));
        uv.push(...coords[i]);
      }
    },
    diffuser(w,u,d,outline) {
      // Opal glass has a luminous middle and a cooler, shaded lip beneath
      // the nickel frame. The corners of the lens follow the metal casting.
      const vertex=(i,[scale,h,color])=>{
        lensVertices.push(...w.point(u+scale*outline[i][0],ceiling+h,d+scale*outline[i][1]));
        lensColors.push(color.r,color.g,color.b);
      };
      for(let k=1;k<lensProfile.length;k++){
        const outer=lensProfile[k-1],inner=lensProfile[k];
        for(let i=0;i<outline.length;i++){
          const j=(i+1)%outline.length;
          vertex(i,outer);vertex(j,outer);vertex(j,inner);
          if(inner[0]){vertex(i,outer);vertex(j,inner);vertex(i,inner);}
        }
      }
    },
    finish(parent) {
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      const mesh=new THREE.Mesh(geometry,galleryDaylight(new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide})));
      mesh.name='Rincon gallery ceiling bays';
      parent.add(mesh);
      const lenses=new THREE.BufferGeometry();
      lenses.setAttribute('position',new THREE.Float32BufferAttribute(lensVertices,3));
      lenses.setAttribute('color',new THREE.Float32BufferAttribute(lensColors,3));
      const glass=new THREE.Mesh(lenses,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}));
      glass.name='Rincon opal pendant lenses';
      parent.add(glass);
    },
  };
}

// Recessed glazing below the gallery murals has a broad metal kick plate,
// narrow meeting stiles and two rails near the foot of each opening.
function serviceGlazing(w,u,width,d,glass,frame,reveal) {
  const a=u-width/2,b=u+width/2;
  w.panel(reveal,a-.05,b+.05,.48,3.66,d);
  w.panel(glass,a,b,.55,3.57,d+.012);
  w.panel(frame,a,b,.55,.81,d+.018);
  for(const f of [0,1/3,2/3,1]){
    const bar=a+f*width;
    w.panel(frame,bar-.018,bar+.018,.60,3.57,d+.024);
  }
  for(const y of [.97,1.28,3.53])w.panel(frame,a,b,y,y+.028,d+.029);
}

export function buildPostalLobby(w,spear,wall,parent,solid) {
  const plaster=solid('#b0aaa0'),green=solid('#839696',.36),dark=solid('#405653',.38);
  const brass=solid('#aa9871',.42), nickel=solid('#969b98',.31), terrazzo=solid('#96a08a',.26);
  const satin=solid('#8baba2',.35), joint=solid('#78877f',.42), foot=solid('#546461',.4);
  // Diffuse bounce and wall wash under the opaque roof.
  for(const [material,color,strength] of [[plaster,'#e9e4dc',.35],[green,'#bed2c9',.31],
    [nickel,'#d7ded9',.36],[brass,'#ccb68b',.34],[terrazzo,'#b7c4b6',.29],[dark,'#8d9d91',.19],
    [satin,'#bfd3c8',.32],[joint,'#9daea2',.26],[foot,'#929e94',.19]]){
    material.emissive.set(color);material.emissiveIntensity=strength;
  }
  const ceilingBays=galleryCeiling();
  const glaze=new THREE.TextureLoader().load(new URL('./textures/rincon-glazed-courses.webp',import.meta.url).href);
  glaze.colorSpace=THREE.SRGBColorSpace;
  glaze.wrapS=glaze.wrapT=THREE.RepeatWrapping;
  glaze.repeat.set(1/6.2,1/4.16);
  glaze.anisotropy=4;
  green.map=green.emissiveMap=glaze;
  // Both perpendicular wall runs project one horizontal texture metre per metre.
  green.userData.wallTiling=true;
  green.userData.wallBasis=[tx-tz,tz+tx];
  const chips=new THREE.TextureLoader().load(new URL('./textures/rincon-terrazzo-chip.webp',import.meta.url).href);
  chips.colorSpace=THREE.SRGBColorSpace;
  chips.wrapS=chips.wrapT=THREE.RepeatWrapping;
  chips.anisotropy=4;
  terrazzo.map=terrazzo.emissiveMap=chips;
  terrazzo.userData.groundTiling=true;
  const border=terrazzo.clone();
  border.color.set('#384338');
  border.emissive.set('#66715d');
  border.emissiveIntensity=.16;
  const probe=new RoomReflectionProbe(new URL('./textures/rincon-postal-probe.webp',import.meta.url).href,{
    origin:missionEnds[0],axis:[tx,tz],min:[start,floorY,back],max:[end,ceiling,front],capture:[50,2,-4.1],
  });
  probe.apply(terrazzo,{strength:.41,blur:2.1,normalWeight:.24});
  probe.apply(border,{strength:.39,blur:1.2,normalWeight:.16});
  probe.apply(green,{strength:.39,blur:1.5,normalWeight:.26});
  probe.apply(satin,{strength:.40,blur:2.2,normalWeight:.24});
  const counterGlass=solid('#45605d',.22);
  counterGlass.emissive.set('#526d6a');counterGlass.emissiveIntensity=.18;
  probe.apply(counterGlass,{strength:.42,blur:1.8,normalWeight:.25});
  const milk=new THREE.MeshBasicMaterial({color:0xfff1cb}),day=new THREE.MeshBasicMaterial({color:0xd9e8ed});
  const box=(m,a,b,lo,hi,d1,d2)=>w.box(m,a,b,lo,hi,d1,d2);
  const flat=(m,a,b,d1,d2,y)=>w.batch.floor(m,ring(a,b,d1,d2),y);
  // Subtract both walk-through openings from the exterior shell and its glazing.
  for(const u of doors){
    openPostalDoor(w,u,nickel);
  }
  flat(terrazzo,start,end,front,back,floorY+.004);
  for(const d of [back+.32,front-.32])flat(border,start,d===back+.32?wingCorner:end,d-.12,d+.12,floorY+.009);
  for(let u=start+1.55;u<end;u+=1.55)flat(joint,u,u+.012,front,back,floorY+.006);
  for(let d=back+1.35;d<front;d+=1.35)flat(joint,start,end,d,d+.012,floorY+.006);
  for(const u of doors)flat(border,u-.34,u+.34,front,back,floorY+.008);
  box(plaster,start,start+.13,floorY,ceiling,back,front);
  for(const d of [front,back]){
    const sign=d===front?-1:1;
    const surface=(m,a,b,lo,hi,offset)=>w.panel(m,a,b,lo,hi,d+sign*offset);
    const wallEnd=d===back?wingCorner:end;
    surface(plaster,start,wallEnd,2.51,ceiling,0);
    const spans=d===back?[[start,wallEnd]]:[[start,doors[0]-1.08],[doors[0]+1.08,doors[1]-1.08],[doors[1]+1.08,end]];
    for(const [a,b] of spans){
      surface(green,a,b,floorY,4.18,.014);
      surface(dark,a,b,floorY,.52,.02);
    }
    surface(nickel,start,wallEnd,4.12,4.18,.031);
    surface(brass,start,wallEnd,6.54,6.59,.026);
  }
  for(let i=0;i<6;i++){
    const u=missionSashStart+sashSpacing*i;
    if(u>end-2)break;
    const door=doors.some(v=>Math.abs(v-u)<.1);
    const lo=door?2.58:1.23;
    w.panel(day,u-1.49,u+1.49,lo,6.49,front-.064);
    for(let j=-1;j<=1;j++)w.panel(nickel,u+j*.75-.029,u+j*.75+.029,lo,6.49,front-.07);
    for(let y=lo+.80;y<6.48;y+=.82)w.panel(nickel,u-1.49,u+1.49,y,y+.03,front-.073);
    const counter=u+1.15;
    if(counter+1.53>wingCorner)continue;
    serviceGlazing(w,counter,3,back+.057,counterGlass,nickel,dark);
  }
  for(let bayStart=start;bayStart<end-.7;bayStart+=6.3){
    const bayEnd=bayStart+6.3>=end-.7?end:bayStart+6.3;
    const a=bayStart+.12,b=bayEnd-.12,u=(a+b)/2,d=(front+back)/2;
    ceilingBays.bay(w,bayStart,bayEnd,front,back);
    for(const edge of [front-.23,back+.23])flat(brass,a,b,edge-.048,edge+.048,ceiling-.018);
    for(const edge of [a,b])flat(brass,edge,edge+.067,back+.23,front-.23,ceiling-.018);
    galleryPendant(w,u,d,nickel,dark,milk,ceilingBays);
  }
  for(const u of benches){
    for(const v of [u-.50,u+.50])box(nickel,v-.03,v+.03,.275,.56,-4.59,-3.78);
    box(dark,u-.58,u+.58,.50,.68,-4.62,-3.74);
  }
  for(const u of doors)flat(dark,u-1.38,u+1.38,front,-3.32,floorY+.012);
  const paper=solid('#eee9d9'), photo=solid('#666e6d');
  for(const u of cases){
    const near=front-.65;
    box(foot,u-1.07,u+1.07,.28,.65,near+.13,front);
    box(nickel,u-1.17,u+1.17,.65,.81,near,front);
    // The slanted display surface rises toward the window.
    const lid=(v,d,lift=0)=>w.point(v,.85+(d-near)*.48+lift,d);
    const sheet=(mat,a,b,d1,d2,h)=>w.batch.quad(mat,lid(a,d1,h),lid(b,d1,h),lid(b,d2,h),lid(a,d2,h));
    sheet(satin,u-1.17,u+1.17,near,front,0);
    for(const offset of [-.83,-.42,0,.49,.84]){
      sheet(paper,u+offset-.14,u+offset+.14,near+.06,front-.09,.007);
      sheet(photo,u+offset-.11,u+offset+.07,near+.17,front-.15,.012);
    }
    sheet(nickel,u-1.17,u+1.17,near,near+.033,.018);
  }
  const farDoor=(mat,a,b,lo,hi,offset)=>w.batch.quad(mat,w.point(start+offset,lo,a),
    w.point(start+offset,lo,b),w.point(start+offset,hi,b),w.point(start+offset,hi,a));
  farDoor(dark,-6.6,-1.5,.28,3.31,.15);
  for(let d=-6.6;d< -1.4;d+=1.27)farDoor(nickel,d,d+.045,.28,3.31,.17);
  farDoor(nickel,-6.6,-1.5,1.18,1.25,.17);
  const toXZ=([x,,z])=>[x,z];
  const wing=wall(toXZ(w.point(end,0,front)),toXZ(w.point(end,0,wingEnd)));
  openPostalDoor(spear,-spearDoorD,nickel);
  buildSpearGallery(wing,parent,{plaster,green,dark,brass,nickel,joint,foot,milk,day,terrazzo,border,counterGlass},solid,ceilingBays);
  for(const material of [plaster,green,dark,brass,nickel,terrazzo,border,satin,joint,foot,counterGlass])galleryDaylight(material);
  ceilingBays.finish(parent);
  murals(w,parent);
}

function galleryPendant(w,u,d,nickel,edge,milk,ceilingBays) {
  for(const side of [-1,1])for(const end of [-1,1]){
    const [x,,z]=w.point(u+side*.58,ceiling,d+end*.35);
    turned(w.batch,nickel,x,z,[[ceiling-.465,.018],[ceiling-.064,.018],
      [ceiling-.046,.042],[ceiling-.034,.073],[ceiling-.007,.073]],10);
    turned(w.batch,edge,x,z,[[ceiling-.758,.017],[ceiling-.754,.031],[ceiling-.73,.031],
      [ceiling-.72,.019],[ceiling-.697,.012]],10);
  }
  const outline=[[-.68,-.6],[.68,-.6],[.88,-.4],[.88,.4],[.68,.6],[-.68,.6],[-.88,.4],[-.88,-.4]];
  const at=(i,h,scale)=>w.point(u+outline[i][0]*scale,ceiling+h,d+outline[i][1]*scale);
  const profile=[[-.46,.90],[-.50,1],[-.56,1],[-.58,.94],[-.63,.94],[-.65,.89],[-.72,.86]];
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    for(let k=1;k<profile.length;k++){
      const a=profile[k-1],b=profile[k];
      w.batch.quad(k===6?milk:(k===2||k===4)?edge:nickel,at(i,...a),at(j,...a),at(j,...b),at(i,...b));
    }
    w.batch.quad(nickel,at(i,-.72,.86),at(j,-.72,.86),at(j,-.707,.82),at(i,-.707,.82));
  }
  ceilingBays.diffuser(w,u,d,outline);
}

// The two arms meet between panels 13 and 14 in the July 2023 interior photograph.
function buildSpearGallery(w,parent,m,solid,ceilingBays) {
  const corner=front-back, width=wingWidth, limit=front-muralEndD;
  const entrance=front-spearDoorD, sill=spearFaceU-end;
  const quad=(mat,...p)=>w.batch.quad(mat,...p.map(([u,y,d])=>w.point(u,y,d)));
  const flat=(mat,a,b,d,e,y)=>quad(mat,[a,y,d],[b,y,d],[b,y,e],[a,y,e]);
  const box=(...args)=>w.box(...args);
  const floor=m.terrazzo.clone(), tile=m.green.clone();
  tile.color.set('#708b83');tile.emissive.set('#9aaea6');tile.emissiveIntensity=.21;
  const probe=new RoomReflectionProbe(new URL('./textures/rincon-spear-probe.webp',import.meta.url).href,{
    origin:missionEnds[0],axis:[tx,tz],min:[wingCorner,floorY,muralEndD],max:[end,ceiling,front],capture:[77.42,2,-10.7],
  });
  probe.apply(floor,{strength:.38,blur:2.1,normalWeight:.23});
  const border=m.border.clone();
  probe.apply(border,{strength:.37,blur:1.2,normalWeight:.18});
  probe.apply(tile,{strength:.42,blur:1.6,normalWeight:.28});
  flat(floor,corner,w.length,-width,0,floorY+.004);
  // The dark border turns around the projecting mural wall. Two cross bands
  // frame the exhibit on the Spear side in the photograph.
  for(const side of [-width+.27,-.27])flat(border,corner,limit,side-.24,side+.24,floorY+.010);
  for(const v of [corner+.37,front-caseD+.80,limit-.37]){
    flat(border,v-.37,v+.37,-width,0,floorY+.012);
  }
  for(let v=corner+1.45;v<limit;v+=1.55)flat(m.joint,v,v+.012,-width,0,floorY+.007);
  for(let d=-width+1.35;d<0;d+=1.35)flat(m.joint,corner,limit,d,d+.012,floorY+.007);

  function wallBand(a,b,depth,sign,bottom=floorY) {
    const face=(mat,lo,hi,offset)=>w.panel(mat,a,b,lo,hi,depth+sign*offset);
    face(m.plaster,Math.max(bottom,4.12),ceiling,0);
    face(tile,bottom,4.18,.014);
    if(bottom<.52)face(m.foot,bottom,.52,.02);
    face(m.nickel,4.12,4.18,.032);face(m.brass,6.54,6.59,.025);
  }
  wallBand(corner,w.length,-width,1);
  wallBand(0,entrance-1.08,0,-1);
  wallBand(entrance+1.08,w.length,0,-1);
  wallBand(entrance-1.08,entrance+1.08,0,-1,2.5);
  // Short vestibule between the gallery and the Spear facade.
  for(const v of [entrance-1.11,entrance+1.08])box(m.green,v,v+.03,floorY,2.52,0,sill+.18);
  flat(m.plaster,entrance-1.1,entrance+1.1,0,sill+.18,2.52);
  flat(floor,entrance-1.08,entrance+1.08,0,sill+.32,floorY+.005);

  const nearJamb=-(width+1.92)/2, farJamb=nearJamb+1.92;
  const endFace=(mat,d,e,lo,hi,v)=>quad(mat,[v,lo,d],[v,lo,e],[v,hi,e],[v,hi,d]);
  endFace(m.plaster,-width,0,4.14,ceiling,limit);
  endFace(tile,-width,nearJamb,floorY,4.18,limit);
  endFace(tile,farJamb,0,floorY,4.18,limit);
  endFace(m.joint,nearJamb,farJamb,2.99,4.18,limit);
  // Dark metal lining and green illuminated exit sign below the railroad
  // mural. The surround sits outside the documented passage opening.
  const casing=solid('#343e3c',.44);
  for(const [a,b] of [[nearJamb-.095,nearJamb],[farJamb,farJamb+.095]])
    box(casing,limit-.085,limit+.075,floorY,3.075,a,b);
  box(casing,limit-.085,limit+.075,2.99,3.075,nearJamb-.095,farJamb+.095);
  const doorMid=(nearJamb+farJamb)/2, signY=3.31;
  box(casing,limit-.112,limit,signY-.123,signY+.123,doorMid-.243,doorMid+.243);
  const lettering=document.createElement('canvas');lettering.width=256;lettering.height=112;
  const pen=lettering.getContext('2d');
  pen.fillStyle='#263830';pen.fillRect(0,0,256,112);
  pen.textAlign='center';pen.textBaseline='middle';pen.font='bold 86px Arial, sans-serif';
  pen.shadowBlur=7;pen.shadowColor='#81dc8c';pen.fillStyle='#9aeea7';pen.fillText('EXIT',128,59);
  const print=new THREE.CanvasTexture(lettering);print.colorSpace=THREE.SRGBColorSpace;
  const exitSign=new THREE.Mesh(new THREE.PlaneGeometry(.443,.200),
    new THREE.MeshBasicMaterial({map:print,toneMapped:false}));
  exitSign.position.fromArray(w.point(limit-.115,signY,doorMid));
  exitSign.lookAt(...w.point(limit-1,signY,doorMid));
  exitSign.name='Rincon Spear passage sign';parent.add(exitSign);
  // Both faces of the partition bound the public connector.
  endFace(tile,-width,0,floorY,4.18,w.length);
  endFace(m.plaster,-width,0,4.18,ceiling,w.length);
  for(let y=.92;y<4.17;y+=.52)endFace(m.joint,-width,0,y,y+.016,w.length-.012);
  endFace(m.foot,-width,0,floorY,.52,w.length-.02);
  endFace(tile,-width,nearJamb,floorY,ceiling,limit+passageDepth);
  endFace(tile,farJamb,0,floorY,ceiling,limit+passageDepth);
  endFace(m.plaster,nearJamb,farJamb,2.99,ceiling,limit+passageDepth);
  for(const d of [nearJamb,farJamb])w.panel(m.foot,limit,limit+passageDepth,floorY,3.01,d);
  flat(m.foot,limit,limit+passageDepth,nearJamb,farJamb,floorY);
  flat(m.foot,limit,limit+passageDepth,nearJamb,farJamb,3.01);

  const counterGlass=m.counterGlass.clone();
  probe.apply(counterGlass,{strength:.42,blur:1.8,normalWeight:.25});
  serviceGlazing(w,corner+4.82,2.72,-width+.053,counterGlass,m.nickel,m.dark);
  const sash=front-spearSashD;
  w.panel(m.day,sash-1.5,sash+1.5,1.23,6.48,-.069);
  for(const dv of [-.75,0,.75])w.panel(m.nickel,sash+dv-.03,sash+dv+.03,1.23,6.48,-.074);
  for(let y=2;y<6.48;y+=.82)w.panel(m.nickel,sash-1.50,sash+1.50,y,y+.035,-.077);
  for(let a=corner;a<w.length-.6;a+=6.3){
    const b=Math.min(w.length-.14,a+6.12);
    ceilingBays.bay(w,a,Math.min(a+6.3,w.length),0,-width);
    for(const d of [-width+.24,-.24])flat(m.brass,a,b,d-.045,d+.045,ceiling-.018);
    for(const edge of [a,b])flat(m.brass,edge,edge+.065,-width+.24,-.24,ceiling-.018);
    galleryPendant(w,(a+b)/2,-width/2,m.nickel,m.dark,m.milk,ceilingBays);
  }
  galleryGrilles(w,parent,[corner+2.26,corner+7.98],-width+.055);
  const board=front-caseD,center=-3.34;
  // The freestanding interpretive rack has open rectangular feet joined by a
  // low stretcher. The dark folded edges are visible against the terrazzo.
  const rack=solid('#504e47',.46), edge=solid('#848176',.45);
  for(const u of [board-.86,board+.86]){
    for(const offset of [-.22,.22]){
      box(rack,u-.028,u+.028,.30,1.36,center+offset-.025,center+offset+.025);
    }
    box(rack,u-.04,u+.04,.28,.315,center-.30,center+.30);
    box(edge,u-.026,u+.026,.36,.392,center-.22,center+.22);
  }
  box(rack,board-.86,board+.86,.36,.395,center-.022,center+.022);
  const exhibit=dressExhibitRack(w,parent,board,center,rack,edge,probe);
  galleryDaylight(exhibit);
  const palm=front-palmD, potD=-3.48;
  // A low dark bowl with underplanting sits beyond the rack in the Spear
  // gallery photograph. Rim, roots and lower planting fit its existing bed.
  const pot=solid('#2d342e',.43),soil=solid('#494033');
  const ringPoint=(i,r,h)=>[palm+.39*r*Math.cos(i*Math.PI/12),h,potD+.37*r*Math.sin(i*Math.PI/12)];
  const potProfile=[[.63,floorY],[.68,floorY+.035],[.91,.395],[1,.495],[.98,.52],[.89,.52],[.88,.478]];
  for(let i=0;i<24;i++){
    for(let k=1;k<potProfile.length;k++)
      quad(pot,ringPoint(i,...potProfile[k-1]),ringPoint(i+1,...potProfile[k-1]),
        ringPoint(i+1,...potProfile[k]),ringPoint(i,...potProfile[k]));
    w.batch.triangle(soil,w.point(palm,.475,potD),w.point(...ringPoint(i,.88,.475)),w.point(...ringPoint(i+1,.88,.475)));
  }
  const foliage=[solid('#365039'),solid('#526b3e'),solid('#788147')],stalk=solid('#776a47');
  for(let i=0;i<12;i++){
    const angle=2.40*i,dx=Math.cos(angle),dz=Math.sin(angle);
    const rootX=palm+.085*Math.cos((i%3)*2.1),rootZ=potD+.09*Math.sin((i%3)*2.1);
    const reach=.91+.20*Math.sin(i*3.18),rise=1.68+.33*Math.cos(i*2.13);
    const branch=t=>[rootX+dx*(.045+reach*t*t),.49+rise*(2.75*t-1.93*t*t),rootZ+dz*(.045+reach*t*t)];
    for(let j=0;j<24;j++){
      const t=j/24,b=branch(t),c=branch((j+1)/24);
      quad(stalk,b,[b[0]-.012*dz,b[1],b[2]+.012*dx],[c[0]-.010*dz,c[1],c[2]+.010*dx],c);
      if(j<7)continue;
      const length=.08+.31*Math.sin(Math.PI*(j-6)/18);
      for(const sign of [-1,1]){
        const leaf=foliage[(j+i)%7<4?0:1];
        const tip=[b[0]-dz*sign*length+dx*.13,b[1]-.13-.53*length,b[2]+dx*sign*length+dz*.13];
        const mid=[(b[0]+tip[0])*.5,(b[1]+tip[1])*.5+.055,(b[2]+tip[2])*.5];
        const left=[mid[0]-.015*dx,mid[1],mid[2]-.015*dz];
        const right=[mid[0]+.015*dx,mid[1]-.008,mid[2]+.015*dz];
        quad(leaf,b,left,tip,right);
      }
    }
  }
  for(let i=0;i<74;i++){
    const a=2.40*i,dx=Math.cos(a),dz=Math.sin(a),r=.30*Math.sqrt((i+.5)/74);
    const x=palm+r*dx,z=potD+r*dz,len=.105+.075*(.5+.5*Math.sin(i*4.59));
    const y=.52+.095*(1-r/.31)+.028*Math.sin(i*1.57);
    const base=[x,y,z],ridge=[x+dx*len*.55,y+.080,z+dz*len*.55];
    const tip=[x+dx*len,y+.055-.105*r/.30,z+dz*len];
    for(const side of [-1,1]){
      const shoulder=[ridge[0]-dz*.042*side,ridge[1]-.018,ridge[2]+dx*.042*side];
      quad(foliage[(i+(side===1?1:0))%3],base,shoulder,tip,ridge);
    }
  }
  for(const material of [floor,border,tile,counterGlass])galleryDaylight(material);
  spearMurals(w,parent,corner,limit,width);
}

// The 2023 Spear gallery view shows three columns of recessed eight-point
// openings with a second row of little square perforations around each star.
function galleryGrilles(w,parent,centers,d) {
  const c=document.createElement('canvas');c.width=240;c.height=540;
  const g=c.getContext('2d');
  g.fillStyle='#c5c7c4';g.fillRect(0,0,c.width,c.height);
  g.strokeStyle='#e0dfd8';g.lineWidth=3;g.strokeRect(3,3,c.width-6,c.height-6);
  function star(x,y,r,color){
    g.beginPath();
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,rad=i%2 ? r*.73 : r;
      const px=x+rad*Math.cos(a),py=y+rad*Math.sin(a);
      if(i)g.lineTo(px,py);else g.moveTo(px,py);
    }
    g.closePath();g.fillStyle=color;g.fill();
  }
  for(let row=0;row<7;row++)for(let col=0;col<3;col++){
    const x=58+col*62,y=58+row*70;
    star(x,y,24,'#9e9f9b');star(x+2,y+2,21,'#383b39');star(x+4,y+5,17,'#262927');
    for(const dx of [-25,25])for(const dy of [-25,25]){
      g.fillStyle='#8d908b';g.fillRect(x+dx-4,y+dy-4,8,8);
      g.fillStyle='#505451';g.fillRect(x+dx-2,y+dy-2,6,6);
    }
  }
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const pos=[],uv=[];
  for(const u of centers){
    const points=[[u-.38,4.25],[u+.38,4.25],[u+.38,6.48],[u-.38,6.48]];
    for(const i of [0,1,2,0,2,3]){
      pos.push(...w.point(...points[i],d));uv.push(i===1||i===2?1:0,i>=2?1:0);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const grilles=new THREE.Mesh(geometry,galleryDaylight(new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide})));
  grilles.name='Spear gallery ornamental grilles';parent.add(grilles);
}

function spearMurals(w,parent,corner,limit,width) {
  const positions=[],uv=[];
  function panel(i,bl,br,from=0,to=1){
    const x=i%3/3,y=1-Math.floor(i/3)/2;
    const left=x+(from+.001)/3,right=x+(to-.001)/3;
    const corners=[w.point(bl[0],4.25,bl[1]),w.point(br[0],4.25,br[1]),
      w.point(br[0],6.48,br[1]),w.point(bl[0],6.48,bl[1])];
    const coords=[[left,y-.499],[right,y-.499],[right,y-.001],[left,y-.001]];
    for(const k of [0,1,2,0,2,3]){positions.push(...corners[k]);uv.push(...coords[k]);}
  }
  const inner=-width+.053;
  panel(0,[corner+.03,inner],[corner+1.77,inner]);
  panel(1,[corner+2.67,inner],[corner+7.47,inner]);
  // Building the Railroad wraps from the inner wall across the end and back
  // onto the street wall. Its image continues around both corners.
  const wrap=.94/(width+1.88);
  panel(2,[limit-.96,inner],[limit-.025,inner],0,wrap);
  panel(2,[limit-.025,inner],[limit-.025,-.052],wrap,1-wrap);
  panel(2,[limit-.025,-.052],[limit-.96,-.052],1-wrap,1);
  panel(3,[limit-1.02,-.053],[limit-7.27,-.053]);
  panel(4,[6.9,-.053],[4.5,-.053]);
  // The Sand Lot Riots is on the Mission wall beside the outside corner.
  panel(5,[.06,-.028],[.06,-2.16]);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const map=new THREE.TextureLoader().load(new URL('./textures/rincon-spear-murals.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const mesh=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,side:THREE.DoubleSide}));
  mesh.name='Spear Street mural gallery';parent.add(mesh);
}
