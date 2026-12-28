// © OpenStreetMap contributors. Paths 32612161/76, shoreline 43008440/32648495,
// fence 1280748839, lawn 730336617 and memorial circle 730336616. The Port's
// historic district survey documents the 1981 dedication. The ironwork, posts
// and rail dimensions are estimates from Gianluca's 2013 waterfront photograph.
import * as THREE from 'three';
import plan from './EastMarinaPlan.json';
import {pierPoint as xy} from './PierOne.js';
import {allowFootprint} from './WalkableFootprint.js';
import {beam,turned} from './WaterfrontFixtures.js';
import {cutFacePoint,cutTimberGeometry} from './CutTimber.js';
import {StreetReflections} from './StreetReflections.js';
import {GroundSunMask} from './GroundSunMask.js';
import {mooredCabinCruiser,mooredSailboat} from './MarinaBoat.js';

const floor=.055,centre=[-1720.6,-189.01],angle=.49;
const at=(u,d)=>[centre[0]+u*Math.cos(angle)+d*Math.sin(angle),centre[1]+u*Math.sin(angle)-d*Math.cos(angle)];
// Approximate metres fitted to the rim and foot of each timber in the
// October 2013 photograph. Slopes are rise per metre in the memorial frame.
const dedicationTimbers=[
  {x:-.017,z:-.368,radius:.234,height:1.315,slopeX:.005,slopeZ:-1.235},
  {x:-.244,z:.049,radius:.211,height:.559,slopeX:.788,slopeZ:-1.04},
  {x:.184,z:.081,radius:.211,height:.738,slopeX:-.685,slopeZ:-.898},
];
const bitts=Array.from({length:5},(_,i)=>{
  const a=-Math.PI/2-.80+i*2*Math.PI/5;
  return {p:at(2.78*Math.cos(a),2.78*Math.sin(a)),tangent:i===0?angle+.20:angle-a-Math.PI/2};
});
const groveSites=plan.trees.concat([[-1643,-178],[-1658,-185],[-1672,-192],[-1686,-199],[-1701,-206],[-1716,-213],[-1729,-201]]);
const zone={id:'sidney-rudy-park',name:'Sidney Rudy Waterfront Park · East Marina'};
function inside([u,v],ring){
  let hit=false;
  for(let j=0,i=ring.length-1;j<ring.length;i=j++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>v)!==(d>v) && u<a+(c-a)*(v-b)/(d-b))hit=!hit;
  }
  return hit;
}
export function marinaParkZone(u,v){
  return u< -1553.30 && u> -1769 && inside([u,v],plan.publicApron)?zone:null;
}
export function allowMarinaPark(extend,colliders){
  allowFootprint(plan.publicApron.map(xy),extend,.21,.40);
  const block=(p,r,name)=>{
    const [x,z]=xy(p);colliders.push({name,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
  };
  for(const pile of dedicationTimbers)block(at(pile.x,pile.z),pile.radius*.88,'Dedication timber');
  for(const {p,tangent} of bitts)for(const x of [-.44,0,.44]){
    block([p[0]+x*Math.cos(tangent),p[1]+x*Math.sin(tangent)],.21,'Mooring bitt');
  }
  for(const p of groveSites)block(p,.17,'Park grove');
}

function materialMap(mat,url,repeat,vertical=false){
  const map=new THREE.TextureLoader().load(url);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(...repeat);map.anisotropy=8;mat.map=map;
  mat.userData[vertical?'wallTiling':'groundTiling']=true;return mat;
}

function memorial(batch,wall,solid,parent,stones){
  const w=wall(xy(centre),xy(at(1,0)));
  batch.floor(stones,plan.circle.map(xy),floor+.009);
  const wood=solid('#f4efea',.96);
  wood.map=new THREE.TextureLoader().load(new URL('./textures/marina-cut-timbers.webp',import.meta.url).href);
  wood.map.colorSpace=THREE.SRGBColorSpace;wood.map.anisotropy=8;
  wood.bumpMap=wood.map;wood.bumpScale=.007;
  const timbers=cutTimberGeometry(w,floor,dedicationTimbers);
  const sculpture=new THREE.Mesh(timbers,wood);
  sculpture.name='Sidney Rudy dedication timbers';
  sculpture.receiveShadow=true;parent.add(sculpture);

  // Both the dark bronze surround and the engraved panel lie on the rear cut.
  const rear=dedicationTimbers[0],bronze=solid('#685a54',.48);
  const face=(x,z,lift)=>cutFacePoint(w,floor,rear,x,z,lift);
  const positions=[],uvs=[];
  const ringPoint=(angle,lift)=>face(.229*Math.cos(angle),.228*Math.sin(angle),lift);
  const segments=48;
  for(let i=0;i<segments;i++){
    const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
    positions.push(...face(0,0,.008),...ringPoint(b,.008),...ringPoint(a,.008));
    uvs.push(.5,.5,.5+.5*Math.cos(b),.5-.5*Math.sin(b),.5+.5*Math.cos(a),.5-.5*Math.sin(a));
    batch.quad(bronze,ringPoint(a,.001),ringPoint(b,.001),ringPoint(b,.008),ringPoint(a,.008));
  }
  const patina=solid('#f4f2f0',.49);
  patina.map=new THREE.TextureLoader().load(new URL('./textures/marina-dedication.webp',import.meta.url).href);
  patina.map.colorSpace=THREE.SRGBColorSpace;patina.map.anisotropy=8;
  const panel=new THREE.BufferGeometry();
  panel.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  panel.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));panel.computeVertexNormals();
  const badge=new THREE.Mesh(panel,patina);badge.name='Sidney Rudy dedication plaque';parent.add(badge);
  const iron=solid('#34393c',.32);
  for(const {p,tangent} of bitts){
    const f=wall(xy(p),xy([p[0]+Math.cos(tangent),p[1]+Math.sin(tangent)]));
    f.box(iron,-.73,.73,floor+.012,floor+.098,-.19,.19);
    f.box(iron,-.43,.43,floor+.084,floor+.202,-.135,.135);
    for(const side of [-1,1]){
      const rings=[[.09,.18,.36],[.22,.15,.40],[.52,.157,.51],[.65,.189,.56],[.69,.198,.568],[.724,.183,.577],[.744,.13,.581],[.752,.001,.583]];
      const point=(i,[h,r,x])=>f.point((x+r*Math.cos(i*Math.PI/12))*side,floor+h-.29*r*Math.cos(i*Math.PI/12),r*Math.sin(i*Math.PI/12));
      for(let k=1;k<rings.length;k++)for(let i=0;i<24;i++)
        batch.quad(iron,point(i,rings[k-1]),point(i+1,rings[k-1]),point(i+1,rings[k]),point(i,rings[k]));
    }
  }
  const localOrigin=xy(at(-4.5,-4.5));
  const axis=(u,d)=>xy(at(u,d)).map((v,i)=>v-localOrigin[i]);
  const timberTriangles=timbers.toNonIndexed();
  const mask=GroundSunMask.fromTriangles([[timberTriangles.attributes.position.array,'#fff'],[batch.parts.get(iron),'#fff']],{
    origin:localOrigin,axisU:axis(-3.5,-4.5),axisV:axis(-4.5,-3.5),size:[9,9],
    throwPerMetre:[.66,-.69],referenceHeight:floor,shade:[.22,.27,.35],
  },52);
  timberTriangles.dispose();
  mask.apply(stones,new THREE.Vector3(1,0,0));
}

function buildSlips(batch,wall,solid){
  const dock=solid('#a59a89'),piles=solid('#6f6659');
  const harbor=new THREE.TextureLoader().load(new URL('./textures/east-marina-glass.webp',import.meta.url).href);
  harbor.colorSpace=THREE.SRGBColorSpace;harbor.mapping=THREE.EquirectangularReflectionMapping;
  const glazing=StreetReflections.tintedGlass(harbor,{
    color:'#25333c',reflectivity:.21,specular:'#4c5e69',side:THREE.DoubleSide,
  });
  const m={hull:solid('#f3f2e9'),deck:solid('#d8d2c0'),window:glazing,mast:solid('#eff0ea'),rig:solid('#b1b5b5')};
  const textiles=['#284970','#3a688c','#637e85','#c5c1b5'].map(c=>solid(c));
  const blueCanvas=solid('#2877a9',.91);
  // Broad sky and water fill on the white fiberglass and marine canvas.
  m.hull.emissive.set('#a9afb0');
  m.deck.emissive.set('#9fa5a4');
  blueCanvas.emissive.set('#114671');
  m.mast.emissive.set('#81878a');
  m.rig.emissive.set('#575d61');
  for(const [i,line] of plan.docks.entries()){
    for(let j=1;j<line.length;j++){
      const f=wall(xy(line[j-1]),xy(line[j])),wide=line.length>5?1.65:.96;
      f.box(dock,0,f.length,-1.93,-1.60,-wide/2,wide/2);
    }
    const a=line[0],b=line.at(-1),len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    if(line.length>3 || len<11 || len>33)continue;
    const [x,z]=xy(b);turned(batch,piles,x,z,[[-2.28,.12],[-.68,.12],[-.60,.06]],8);
  }
  // Root and tip distinguish each half of a finger crossing a main walkway.
  // Offsets and hull lengths keep each occupied slip clear of docks and neighbors.
  for(const [index,berth] of plan.berths.entries()){
    const line=plan.docks[berth.dock];
    const finger=wall(xy(line[berth.root]),xy(line[berth.tip]));
    const center=finger.length*.53;
    const point=distance=>{
      const [x,,z]=finger.point(distance,0,berth.offset);
      return [x,z];
    };
    const boatFrame=wall(point(center),point(center+1));
    if(berth.model==='flybridge'){
      mooredCabinCruiser(batch,boatFrame,m,berth.length,blueCanvas);
    }else{
      mooredSailboat(batch,boatFrame,m,berth.length,textiles[index%4],index%3!==0);
    }
  }
}

export function buildMarinaPark(batch,ground,wall,solid,parent,{roads,concrete,sea}){
  const fill=(ring,h,mat)=>ground.floor(mat,ring.map(xy),h);
  const front=plan.publicApron;
  const coast=solid('#6b6254'),rail=materialMap(solid('#d4c3b4'),new URL('./textures/marina-piling.webp',import.meta.url).href,[.42,1.6],true);
  const timber=materialMap(solid('#b6a99b'),new URL('./textures/pier-seven-deck.webp',import.meta.url).href,[.18,.22]);
  const stones=materialMap(solid('#eee5d7'),new URL('./textures/marina-cobbles.webp',import.meta.url).href,[.36,.36]);
  const grass=materialMap(solid('#acac76'),new URL('./textures/pier-31-gravel.webp',import.meta.url).href,[.25,.25]);
  // Continue underneath the Pier 43 timber deck, following the seawall on
  // its landward side so the water reaches the piles and promenade.
  batch.floor(sea,[[-1540,-126],[-1780,-231],[-1927.28,-362.03],[-1991.24,-436.25],[-2009.46,-462.18],[-2074.24,-543.68],[-2118.67,-554.76],[-2136.02,-576.25],[-2141.09,-601.50],[-2141.95,-608.41],[-2890,-430],[-3050,450],[-2130,190],[-1540,190]].map(xy),-2.2);
  fill(front,floor,roads);
  fill(plan.publicApron.slice(0,8).concat([[-1621.59,-175.49],[-1613.26,-171.49]],plan.street.slice(0,4).toReversed()),floor+.002,concrete);
  fill(plan.lawn,floor+.006,grass);
  for(const ring of [plan.wharf,plan.deck]){
    batch.floor(timber,ring.map(xy),floor+.15);
    for(let i=0;i<ring.length;i++){
      const f=wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
      f.box(coast,0,f.length,-2.22,.20,-.12,.12);
    }
  }
  const back=plan.street.map(([u,v])=>[u,v-48]);
  batch.floor(roads,[...plan.street,...back.reverse()].map(xy),-.09);
  // Pier 35 carries its profiled curb and cycleway through the bend.
  for(let i=3;i<plan.street.length;i++){
    const f=wall(xy(plan.street[i-1]),xy(plan.street[i]));f.box(coast,0,f.length,-.09,floor,-.07,.07);
  }
  const pilesSteel=solid('#667075');
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.strokeStyle='#828989';ctx.lineWidth=2.3;ctx.beginPath();
  ctx.moveTo(-32,32);ctx.lineTo(0,0);ctx.lineTo(64,64);ctx.lineTo(96,32);
  ctx.moveTo(0,64);ctx.lineTo(64,0);ctx.stroke();
  const wire=new THREE.CanvasTexture(canvas);wire.wrapS=wire.wrapT=THREE.RepeatWrapping;
  wire.repeat.set(11,10);wire.anisotropy=4;
  const mesh=new THREE.MeshLambertMaterial({map:wire,alphaTest:.19,side:THREE.DoubleSide});
  mesh.userData.wallTiling=true;
  for(const line of plan.tracks)for(let i=1;i<line.length;i++){
    const f=wall(xy(line[i-1]),xy(line[i]));
    for(const offset of [-.7175,.7175])f.box(pilesSteel,0,f.length,-.09,-.055,offset-.034,offset+.034);
    beam(batch,pilesSteel,f.point(0,5.78,0),f.point(f.length,5.78,0),.016);
  }
  for(let i=1;i<plan.rail.length;i++){
    const f=wall(xy(plan.rail[i-1]),xy(plan.rail[i])),n=Math.ceil(f.length/2.4);
    if(i<4){
      f.panel(mesh,0,f.length,.13,1.45,0);
      beam(batch,pilesSteel,f.point(0,1.46,0),f.point(f.length,1.46,0),.043);
    }else for(const h of [.12,.40,.68,.96])f.box(rail,0,f.length,h,h+.106,-.053,.053);
    for(let j=0;j<=n;j++)f.box(i<4?pilesSteel:rail,j*f.length/n-.051,j*f.length/n+.051,floor,i<4?1.48:1.08,-.063,.063);
  }
  const bark=solid('#706457');
  const canopy=new THREE.TextureLoader().load(new URL('./textures/telegraph-canopy.webp',import.meta.url).href);
  canopy.colorSpace=THREE.SRGBColorSpace;
  const leaves=new THREE.MeshBasicMaterial({map:canopy,side:THREE.DoubleSide,alphaTest:.35});
  const treeGeo=new THREE.BufferGeometry();
  treeGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0,0,0,-.5,0,0,.5,0,1,.5,0,1,-.5],3));
  treeGeo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,.5,0,.5,1,0,1,.5,0,1,0,1,1,.5,1],2));
  treeGeo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);treeGeo.computeVertexNormals();
  const grove=new THREE.InstancedMesh(treeGeo,leaves,groveSites.length),tree=new THREE.Object3D();
  groveSites.forEach((p,i)=>{
    const [x,z]=xy(p);turned(batch,bark,x,z,[[floor,.15],[2.12,.077],[2.52,.045]],9);
    tree.position.set(x,floor,z);tree.rotation.y=i*1.71;tree.scale.set(5.5+.76*Math.sin(i),5.4+.8*Math.cos(i),5.8);
    tree.updateMatrix();grove.setMatrixAt(i,tree.matrix);
  });
  parent.add(grove);
  buildSlips(batch,wall,solid);
  memorial(batch,wall,solid,parent,stones);
}
