// OSM 659131332 and 659131334 locate the rear walk and its southern return.
// Wharf 661723975 supplies the water edge and the boarding recesses to the north.
import * as THREE from 'three';
import { addPottedShrubs } from './EntrancePlanters.js';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, finishPierTimber, parkBench, turned } from './WaterfrontFixtures.js';

const edge = [[-110.9,73.7],[-102.5,73.8],[-102.4,66.1],[-58.1,66.1],
  [-58.2,73.7],[-56,73.7],[-56,78.2],[-50.6,78.3],[-50.5,73.8],[-48.9,73.8],
  [-48.8,66.1],[17.1,66.1],[18.6,79],[21.6,103.7]];
const eastDeck = [[-110.5,55.6],...edge,[114,103.7],[114,55.6]];
const returns = [[-110.3,-100.81,-5.3,58.3],[100.81,111.2,-5.3,58.3]];
const waterfront = {id:'ferry-east-promenade',name:'Ferry Building · Bayside Promenade'};
const benches = [[-12.4,63.9],[-7.3,63.9],[5.9,63.7],[10.7,63.9]];
// The Perkins&Will bayside photograph locates a group of pale shades against
// the glazing. Table spacing, furniture dimensions and canopy colors are estimates.
const cafeTables = [[-25,58.75],[-30.3,58.89],[-35.7,58.73]];
const chairOffset = .77;
// The bayside project photograph shows metal troughs between the shades and
// the public walk. Box lengths and the access gap are estimated from the chairs.
const planterCenters=[-37.15,-35.35,-33.55,-30.62,-28.82,-27.02,-25.22];
export const planterV=60.24;
const planterHalf=.85, planterDepth=.20;
// Align the tapered gallery supports to the existing upper window bays. The
// architect’s promenade photo gives the profile and apparent rhythm.
export const galleryPostPitch=201.6/22;
export const galleryPostLine=59.00;
const galleryPosts=Array.from({length:22},(_,i)=>(i-10.5)*galleryPostPitch);
const bin = [-4.5,64];

export function promenadeZone(u,v) {
  if (u>=-110.5 && u<=111.2 && v>56.2 && v<=66.1) return waterfront;
  if (returns.some(([a,b,c,d])=>u>=a && u<=b && v>=c && v<=d)) return waterfront;
  return null;
}

export function allowBaysideWalk(rect,extend,colliders,block) {
  // The ferry boarding fingers have their own gates. Keep the public route
  // inside the rail, clear of ticketed areas and the water beside the wharf.
  allowFootprint(rect(-110.1,111.1,56.25,65.65),extend,.18);
  for(const bounds of returns) allowFootprint(rect(...bounds),extend,.18);
  allowFootprint(rect(-2.4,2.4,54.8,60),extend,.13);
  // Tie both returns back into Herb Caen Way at the mapped front walk.
  allowFootprint(rect(-106,-99,-5.65,-2.6),extend,.13);
  allowFootprint(rect(100,107,-5.65,-2.6),extend,.13);
  for(const [u,v] of benches) block(colliders,rect(u-1.18,u+1.18,v-.32,v+.32),'promenade bench');
  for (const u of galleryPosts) {
    block(colliders,rect(u-.16,u+.16,galleryPostLine-.16,galleryPostLine+.16),'bayside gallery column');
  }
  for (const [u,v] of cafeTables) {
    block(colliders,rect(u-.47,u+.47,v-.47,v+.47),'café table');
    for (const du of [-chairOffset,chairOffset]) {
      block(colliders,rect(u+du-.22,u+du+.22,v-.23,v+.23),'café chair');
    }
  }
  for(const u of planterCenters){
    // The wharf is diagonal in world space. Short slices keep the ends from
    // claiming the narrow walking space between the pots and café tables.
    for(let i=0;i<4;i++){
      const start=u-planterHalf+i*planterHalf/2;
      block(colliders,rect(start,start+planterHalf/2,planterV-planterDepth,planterV+planterDepth),'wharf café planter');
    }
  }
  block(colliders,rect(bin[0]-.26,bin[0]+.26,bin[1]-.26,bin[1]+.26),'litter bin');
}

function waterfrontRail(w,m) {
  const n=Math.ceil(w.length/2.1), pitch=w.length/n;
  for(let i=0;i<n;i++) {
    const u=i*pitch;
    const r=i%4===0?.12:.042;
    w.box(m,u-r,u+r,.07,1.12,-r,r);
    for(let j=1;j<10;j++) {
      const t=u+j*pitch/10;
      w.panel(m,t-.015,t+.015,.17,1.02);
    }
  }
  w.box(m,0,w.length,.15,.195,-.034,.034);
  w.box(m,0,w.length,1.04,1.10,-.044,.044);
}

function cafeWharfEdge(w,solid) {
  const core=solid('#7d7770'),cap=solid('#c4b6a4',.90);
  const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.anisotropy=4;
  cap.map=cap.emissiveMap=grain;cap.emissive.set('#6b655e');
  cap.userData.groundTiling=true;
  const runoff=new THREE.TextureLoader().load(new URL('./textures/ferry-coping-runoff.webp',import.meta.url).href);
  runoff.colorSpace=THREE.SRGBColorSpace;runoff.wrapS=THREE.RepeatWrapping;
  runoff.repeat.set(1/4.6,1/.623);runoff.offset.y=.58/.623;
  runoff.anisotropy=4;
  const outside=solid('#fff8ee',.88);
  outside.map=outside.emissiveMap=runoff;outside.emissive.set('#615b55');
  outside.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  const nosing=solid('#62534b',.58);
  // The waterside lip throws a fine dark line over the discolored face.
  // The coping joints are closer together than the joints in the fascia.
  w.box(core,0,w.length,-.58,.046,-.23,.15);
  const blocks=Math.ceil(w.length/2.58);
  for(let i=0;i<blocks;i++){
    const left=i*w.length/blocks+.006,right=(i+1)*w.length/blocks-.006;
    w.panel(outside,left,right,-.58,.043,-.235);
    const mid=(left+right)/2;
    for(const [a,b] of [[left,mid-.004],[mid+.004,right]]) {
      w.box(cap,a,b,.044,.073,-.250,.16);
      w.box(nosing,a,b,.019,.042,-.249,-.236);
    }
  }
}

// Perkins&Will's bayside view shows four iron panels between the broad
// patinated piers. Only the straight café frontage is visible in that view.
function cafeFrontRail(w,solid) {
  const iron=solid('#3f4947',.54), green=solid('#627771',.62);
  const bronze=solid('#b19763',.36), patina=solid('#ffffff',.54);
  const tarnish=new THREE.TextureLoader().load(new URL('./textures/ferry-rail-cap.webp',import.meta.url).href);
  tarnish.colorSpace=THREE.SRGBColorSpace;
  tarnish.wrapS=tarnish.wrapT=THREE.RepeatWrapping;
  tarnish.repeat.setScalar(2.6);
  patina.map=tarnish;patina.userData.groundTiling=true;
  patina.emissiveMap=tarnish;patina.emissive.set('#747469');
  bronze.emissive.set('#5e5035');bronze.metalness=.18;
  const count=Math.ceil(w.length/1.68), pitch=w.length/count;
  const lower=.17, waist=.88, head=1.09;
  w.box(iron,0,w.length,lower-.036,lower,-.024,.024);
  w.box(iron,0,w.length,waist-.019,waist+.018,-.025,.025);
  w.box(iron,0,w.length,head-.018,head+.015,-.030,.030);
  for(let i=0;i<count;i++){
    const pickets=18, start=i*pitch,step=pitch/pickets;
    for(let j=0;j<pickets;j++){
      const a=start+j*step,b=a+step;
      // Angled metal straps make an open diamond header above the pickets.
      for(const [y0,y1] of [[waist+.02,head-.02],[head-.02,waist+.02]]){
        w.batch.quad(iron,w.point(a,y0-.009,0),w.point(b,y1-.009,0),
          w.point(b,y1+.009,0),w.point(a,y0+.009,0));
      }
      const mid=(a+b)/2;
      w.panel(iron,mid-.009,mid+.009,lower,waist);
      w.batch.quad(iron,w.point(mid,lower,-.010),w.point(mid,lower,.010),
        w.point(mid,waist,.010),w.point(mid,waist,-.010));
    }
  }
  for(let i=0;i<=count;i++){
    const u=i*pitch,[x,,z]=w.point(u,0,0);
    if(i%4===0){
      turned(w.batch,green,x,z,[[.045,.153],[.068,.163],[.113,.163],[.124,.148],
        [.162,.148],[.17,.141],[1.125,.141],[1.143,.155],[1.17,.155]],8);
      // A rolled seat and eight shallow raised seams follow the dome.
      // Their radii and the finial profiles are estimated from the café view.
      const dome=[[1.168,.157],[1.177,.164],[1.195,.162],[1.200,.155],
        [1.220,.145],[1.247,.122],[1.270,.091],[1.285,.054],[1.291,.018],[1.292,0]];
      turned(w.batch,patina,x,z,dome,32);
      for(let rib=0;rib<8;rib++) {
        const angle=rib*Math.PI/4;
        const skin=(j,side)=>{
          const [y,r]=dome[j],a=angle+side*.022;
          return [x+(r+.0017)*Math.cos(a),y+.001,z+(r+.0017)*Math.sin(a)];
        };
        for(let j=4;j<dome.length-1;j++)
          w.batch.quad(patina,skin(j-1,-1),skin(j,-1),skin(j,1),skin(j-1,1));
      }
    }else{
      w.box(iron,u-.024,u+.024,.05,head+.015,-.027,.027);
      w.box(iron,u-.045,u+.045,.053,.084,-.048,.048);
      turned(w.batch,bronze,x,z,[[head+.015,.025],[head+.023,.032],[head+.030,.021],
        [head+.037,.020],[head+.045,.032],[head+.059,.038],[head+.076,.033],
        [head+.086,.021],[head+.093,0]],16);
    }
  }
}

// Open slats show a dark liner below the basket's flared mouth. The empty
// upper band, beaded lower ring and dark green finish follow the same photo.
function promenadeBasket(batch,solid,x,z) {
  const enamel=solid('#25372d',.45), worn=solid('#425044',.49);
  const liner=solid('#252a27',.80), interior=solid('#161b18',.96);
  // A rolled mouth stands clear of the liner, on narrow flared straps.
  // The reference fixes the silhouette. Rim height and liner depth are estimates.
  turned(batch,enamel,x,z,[[.049,.210],[.057,.251],[.078,.259],[.102,.255],[.116,.247]],32);
  turned(batch,enamel,x,z,[[.653,.249],[.662,.260],[.714,.260],[.725,.249]],32);
  turned(batch,worn,x,z,[[.904,.296],[.909,.308],[.921,.309],
    [.929,.301],[.927,.290],[.916,.288],[.904,.296]],32);
  const segments=32;
  const lip=(i,r,y)=>{
    const a=i*2*Math.PI/segments;
    const fold=.006*Math.sin(5*a+.6)+.003*Math.sin(9*a);
    return [x+(r+fold)*Math.cos(a),y+fold,z+(r+fold)*Math.sin(a)];
  };
  for(let i=0;i<segments;i++){
    const j=i+1, angle=i*2*Math.PI/segments,half=.043;
    batch.quad(liner,lip(i,.219,.11),lip(i,.237,.711),lip(j,.237,.711),lip(j,.219,.11));
    batch.quad(liner,lip(i,.237,.711),lip(i,.226,.724),lip(j,.226,.724),lip(j,.237,.711));
    batch.quad(interior,lip(i,.226,.724),lip(i,.189,.21),lip(j,.189,.21),lip(j,.226,.724));
    batch.triangle(interior,lip(i,.189,.21),[x,.19,z],lip(j,.189,.21));
    const point=(da,y,r)=>[x+r*Math.cos(angle+da),y,z+r*Math.sin(angle+da)];
    for(const [y0,r0,y1,r1] of [[.106,.244,.713,.250],[.713,.250,.849,.254],[.849,.254,.917,.298]]){
      batch.quad(enamel,point(-half,y0,r0),point(-half,y1,r1),
        point(half,y1,r1),point(half,y0,r0));
      batch.quad(worn,point(half,y0,r0),point(half,y1,r1),
        point(half,y1,r1-.006),point(half,y0,r0-.006));
    }
  }
}

function buildCafePlanters(batch,parent,solid,point) {
  const paint=solid('#4d6d6b',.61),lip=solid('#83918a',.46);
  const foot=solid('#384b48',.76),soil=solid('#413c31',.97);
  const plants=[],poses=[];
  const [x0,z0]=point(0,0),[x1,z1]=point(1,0);
  const yaw=-Math.atan2(z1-z0,x1-x0);
  for(const u of planterCenters){
    const [x,z]=point(u,planterV);
    poses.push(new THREE.Matrix4().makeRotationY(yaw).setPosition(x,.046,z));
    for(const [offset,dv] of [[-.52,.03],[0,-.04],[.53,.01]]){
      const [px,pz]=point(u+offset,planterV+dv);
      plants.push([px,.426,pz]);
    }
  }
  batch.instanceFixture(parent,'Ferry café planter boxes',poses,(b,f)=>{
    const w=planterHalf,d=planterDepth;
    f.box(foot,-w+.03,w-.03,0,.034,-d+.03,d-.03);
    f.box(paint,-w,w,.032,.396,-d,d);
    f.box(soil,-w+.018,w-.018,.396,.399,-d+.018,d-.018);
    for(const side of [-1,1]){
      f.box(lip,-w-.003,w+.003,.394,.409,side*d-.009,side*d+.009);
      f.box(lip,side*w-.009,side*w+.009,.394,.409,-d,d);
    }
  });
  addPottedShrubs(parent,plants,{branches:68,scale:.81,green:true,name:'Ferry café planter shrubs'});
}

function buildCafeTables(batch,solid,point,iron,wood) {
  const canvas = solid('#ece7d8'), seam = solid('#cfc8b8');
  const enamel = solid('#566460',.52);
  for (const [index,[u,v]] of cafeTables.entries()) {
    const [x,z] = point(u,v);
    const place = (du,y,dv) => {
      const [px,pz] = point(u+du,v+dv);
      return [px,y,pz];
    };
    turned(batch,iron,x,z,[[.05,.30],[.09,.32],[.14,.12],[.18,.06],[.76,.043]],16);
    turned(batch,wood,x,z,[[.76,.46],[.79,.48],[.811,.47],[.811,.017]],28);
    turned(batch,iron,x,z,[[.81,.021],[2.62,.021],[2.64,.049],[2.69,.035],[3.10,.016]],12);

    const hub = place(0,3.10,0);
    const canopy = (panel,r,y) => {
      const a = (panel + index*.27)*Math.PI/4;
      return place(r*Math.cos(a),y,r*Math.sin(a));
    };
    for (let j=0;j<8;j++) {
      const a = canopy(j,1.46,2.37), b = canopy(j+1,1.46,2.37);
      const hem = canopy(j+.5,1.345,2.325);
      const shoulder = canopy(j,.68,2.69), next = canopy(j+1,.68,2.69);
      batch.triangle(canvas,hub,shoulder,next);
      batch.triangle(canvas,shoulder,a,hem);
      batch.triangle(canvas,shoulder,hem,next);
      batch.triangle(canvas,next,hem,b);
      beam(batch,seam,shoulder,a,.015);
      beam(batch,iron,place(0,2.49,0),canopy(j,.80,2.63),.012);
    }
    for (const side of [-1,1]) {
      const cx = side*chairOffset;
      const [seatX,seatZ] = point(u+cx,v);
      turned(batch,enamel,seatX,seatZ,[[.48,.225],[.508,.23],[.516,.004]],16);
      for (const du of [-.15,.15]) for (const dv of [-.14,.14]) {
        beam(batch,iron,place(cx+du*1.23,.055,dv*1.26),place(cx+du,.49,dv),.024);
      }
      for (const dv of [-.185,.185]) {
        beam(batch,iron,place(cx+side*.14,.42,dv),place(cx+side*.20,.88,dv),.022);
      }
      for (const y of [.67,.80]) {
        const a = place(cx+side*.17,y,-.205), b = place(cx+side*.225,y,0);
        const c = place(cx+side*.17,y,.205);
        const up = ([px,py,pz])=>[px,py+.065,pz];
        batch.quad(enamel,a,b,up(b),up(a));
        batch.quad(enamel,b,c,up(c),up(b));
      }
    }
  }
}

export function promenadeAggregate() {
  const aggregate=new THREE.TextureLoader().load(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
  aggregate.colorSpace=THREE.SRGBColorSpace;
  aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.repeat.setScalar(.95);aggregate.anisotropy=4;
  return aggregate;
}

// Sample the same joints and canopy shade on the deck and in reflected rays.
export const promenadeFinishShader = `
    vec3 promenadeFinish(vec2 p) {
      float cover=(1.0-smoothstep(98.0,101.0,abs(p.x)))
          *(1.0-smoothstep(58.55,59.64,p.y));
      vec3 tintColor=mix(vec3(1.0),vec3(.25,.27,.30),cover);
      vec2 module=vec2(2.65,2.55);
      vec2 grid=(p-vec2(-109.,58.65))/module;
      vec2 slab=floor(grid);
      float tint=fract(sin(dot(mod(slab,31.0),vec2(14.73,36.52)))*1587.16);
      tintColor*=.92+.11*tint;
      // Fine sawn joints across the existing wharf slabs. Filter the joint
      // in screen space so distant seams do not shimmer at grazing angles.
      if(p.y>56.3 && p.y<65.90 && abs(p.x)<110.){
        vec2 jointDistance=abs(fract(grid+.5)-.5)*module;
        vec2 footprint=max(fwidth(p),vec2(.0005));
        vec2 joint=1.-smoothstep(vec2(.0015),vec2(.004)+footprint,jointDistance);
        joint*=min(vec2(1.),vec2(.007)/footprint);
        tintColor*=1.-.46*max(joint.x,joint.y);
      }
      if(abs(p.y-${planterV})<.45 && p.x>-39. && p.x< -23.){
        // Ambient shade below the recessed feet dissipates between the boxes.
        float du=100.;
        ${planterCenters.map(u=>`du=min(du,abs(p.x-(${u}))); `).join('')}
        vec2 edge=max(vec2(du,abs(p.y-${planterV}))-vec2(${planterHalf},${planterDepth}),vec2(0.));
        tintColor*=.67+.33*smoothstep(.0,.19,length(edge));
      }
      return tintColor;
    }`;

function finishPromenadeFloor(deck,point,aggregate) {
  deck.map=aggregate;
  deck.userData.groundTiling=true;
  const [x,z]=point(0,0), [tx,tz]=point(1,0);
  const dx=(tx-x).toFixed(8), dz=(tz-z).toFixed(8);
  deck.onBeforeCompile=shader=>{
    shader.uniforms.benchCenters={value:benches.map(([u,v])=>new THREE.Vector2(u,v))};
    shader.uniforms.basketCenter={value:new THREE.Vector2(...bin)};
    shader.vertexShader='varying vec2 deckCoords;\n'+shader.vertexShader.replace(
      '#include <project_vertex>', `#include <project_vertex>
      vec2 wharf=(modelMatrix*vec4(transformed,1.0)).xz-vec2(${x},${z});
      deckCoords=vec2(dot(wharf,vec2(${dx},${dz})),dot(wharf,vec2(${dz},-${dx})));`
    );
    shader.fragmentShader=`varying vec2 deckCoords;
      uniform vec2 benchCenters[${benches.length}], basketCenter;
      ${promenadeFinishShader}
      `+shader.fragmentShader.replace(
      '#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb*=promenadeFinish(deckCoords);
      // The open iron castings leave a narrow contact shadow on the paving.
      // Evaluate the furniture only on the small strip that contains the seats.
      if(abs(deckCoords.y-64.)<1. && abs(deckCoords.x)<15.){
        float shade=0.;
        for(int i=0;i<${benches.length};i++){
          vec2 local=abs(deckCoords-benchCenters[i]);
          vec2 underSeat=max(local-vec2(.86,.08),vec2(0.))/vec2(.43,.53);
          shade=max(shade,.23*(1.-smoothstep(.0,1.,length(underSeat))));
          vec2 foot=(local-vec2(1.08,.246))/vec2(.13,.105);
          shade=max(shade,.51*(1.-smoothstep(.26,1.,length(foot))));
        }
        shade=max(shade,.45*(1.-smoothstep(.23,.47,length(deckCoords-basketCenter))));
        diffuseColor.rgb*=1.-shade;
      }`
    );
  };
}

// The wharf photograph shows a dark, polished shaft above a lighter cast
// foot. The mouldings and their heights are fitted against the deck tiles.
function galleryColumns(parent,point){
  const surroundings=new THREE.TextureLoader().load(new URL('./textures/ferry-gallery-reflection.webp',import.meta.url).href);
  surroundings.colorSpace=THREE.SRGBColorSpace;
  surroundings.mapping=THREE.EquirectangularReflectionMapping;
  const shaft=new THREE.MeshStandardMaterial({color:'#645b57',envMap:surroundings,
    metalness:.86,roughness:.205,envMapIntensity:1.12});
  const foot=new THREE.MeshStandardMaterial({color:'#a08b6a',envMap:surroundings,
    metalness:.65,roughness:.38,envMapIntensity:.95});
  const footProfile=[[.046,.174],[.052,.182],[.073,.182],[.081,.176],
    [.104,.165],[.398,.154],[.416,.157],[.423,.163],[.436,.163],[.446,.154],
    [.454,.143],[.466,.139],[.471,.150],[.482,.152],[.492,.145],[.501,.127],[.510,.110]];
  const shaftProfile=[[.495,.114],[.510,.121],[.524,.119],[.536,.109],[.551,.107],
    [.578,.093],[.642,.087],[3.93,.066],[4.13,.076],[4.18,.093],[4.198,.097],
    [4.21,.089],[4.24,.097],[4.264,.115],[4.30,.115]];
  for(const [profile,finish,name] of [[footProfile,foot,'cast feet'],[shaftProfile,shaft,'polished shafts']]){
    const geometry=new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),32);
    const row=new THREE.InstancedMesh(geometry,finish,galleryPosts.length);
    row.name='Wharf gallery '+name;
    const pose=new THREE.Matrix4();
    galleryPosts.forEach((u,i)=>{
      const [x,z]=point(u,galleryPostLine);
      row.setMatrixAt(i,pose.makeTranslation(x,0,z));
    });
    row.receiveShadow=true;parent.add(row);
  }
}

export function buildBaysideWalk(batch,ground,wall,solid,point,rect,parent,aggregate) {
  const deck=solid('#fffdf9'), fascia=solid('#888980');
  const rail=solid('#668281',.50), wood=solid('#926c4d'), iron=solid('#4c5756');
  finishPromenadeFloor(deck,point,aggregate);
  galleryColumns(parent,point);
  ground.floor(deck,eastDeck.map(([u,v])=>point(u,v)),.046);
  for(const bounds of returns) ground.floor(deck,rect(...bounds),.046);
  for(let j=1;j<edge.length;j++) {
    const [u,v]=edge[j-1], [t,z]=edge[j], w=wall(point(u,v),point(t,z));
    const besideCafe=v===66.1 && z===66.1 && u===-48.8;
    if(besideCafe)cafeWharfEdge(w,solid);
    else w.box(fascia,0,w.length,-.58,.045,-.085,.085);
    for(let d=.65;d<w.length;d+=4.3) w.box(iron,d-.19,d+.19,-2.7,-.57,-.26,.10);
    // Leave the ends of the two mapped boarding fingers open at the water.
    if (besideCafe) cafeFrontRail(w,solid);
    else if (!(v>73.6 && z>73.6 && Math.abs(v-z)<.2)) waterfrontRail(w,rail);
  }
  // The café photograph shows waterside seats with timber slats and open
  // cast-iron end loops. Reuse the pier casting and fit the existing footprints.
  const slats=['#af8462','#ae7b54','#b49272'].map(tint=>solid(tint,.66));
  finishPierTimber({tx:1,tz:0},...slats);
  const benchFinish={slats,iron:solid('#3d4744',.50),rubbed:solid('#74746a',.39)};
  const [x0,z0]=point(0,0), [x1,z1]=point(0,1);
  const yaw=Math.atan2(x1-x0,z1-z0);
  const poses=benches.map(([u,v])=>{
    const [x,z]=point(u,v);
    return new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(1.16,1,1))
      .setPosition(x,.046,z);
  });
  batch.instanceFixture(parent,'Ferry Building waterfront benches',poses,
    (parts,frame)=>parkBench(parts,frame,benchFinish,true));
  buildCafeTables(batch,solid,point,iron,wood);
  buildCafePlanters(batch,parent,solid,point);
  const [x,z]=point(...bin);
  promenadeBasket(batch,solid,x,z);
}
