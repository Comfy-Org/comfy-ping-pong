import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// IMG_0214 shows parallel fine cords over the guest-facing walnut blades.
// Fine amber pin lights alternate with larger, unlit pearly drops. All lengths
// are estimates from that view. These are static decorations above the desk.
export function receptionLightStrands(x,start,end,top) {
  const count=23;
  const group=new THREE.Group();
  group.name='Reception hanging lights';
  const lamps=[], drops=[], pearls=[], cords=[];
  const transform=new THREE.Object3D();
  let seed=201;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  for(let i=0;i<count;i++){
    const z=start+(end-start)*(i+.5)/count;
    const bottom=top-2.73-.11*Math.sin(i*.64)-.14*random();
    const face=x-.012*random();
    const point=y=>new THREE.Vector3(face-.008*Math.sin(y*10+i),y,
      z+.012*Math.sin(y*6+i*4)+.004*Math.sin(y*18+i));
    // The fine cable changes direction at each crimp. Each diode sits to
    // one side on a short tail; the larger beads hang with the cable.
    let previous=point(top);
    for(let y=top-.04-random()*.05;y>bottom+.04;y-=.113+random()*.068){
      const here=point(y),side=random()>.5?1:-1;
      const bulb=here.clone().add(new THREE.Vector3(-.005,.012+random()*.008,side*(.008+random()*.007)));
      cords.push([previous,here],[here,bulb]);
      lamps.push([...bulb.toArray(),.004+random()*.003]);
      previous=here;
    }
    cords.push([previous,point(bottom)]);
    for(let y=bottom;y<top-.11;y+=.37+random()*.30){
      const tint=random();
      drops.push([...point(y).toArray(),(y===bottom?.019:.013)+random()*.006]);
      pearls.push(new THREE.Color(y===bottom?'#f6f2e9':tint<.22?'#bd984c':tint<.66?'#e3dac5':'#edeae1'));
    }
  }
  const wires=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,4),
    new THREE.MeshStandardMaterial({color:'#bda988',roughness:.53,metalness:.24}),cords.length);
  const up=new THREE.Vector3(0,1,0),dir=new THREE.Vector3();
  for(const [i,[a,b]] of cords.entries()){
    dir.subVectors(b,a);
    transform.position.addVectors(a,b).multiplyScalar(.5);
    transform.scale.set(.0016,dir.length(),.0016);
    transform.quaternion.setFromUnitVectors(up,dir.normalize());
    transform.updateMatrix();wires.setMatrixAt(i,transform.matrix);
  }
  group.add(wires);
  addBeads(group,lamps,new THREE.MeshBasicMaterial({color:'#fff2c6',toneMapped:false}));
  const facets=new THREE.MeshStandardMaterial({color:'#ffffff',metalness:.12,roughness:.28,
    flatShading:true,emissive:'#443f35',emissiveIntensity:.34});
  const crystal=new THREE.LatheGeometry([[.01,-1],[.57,-.81],[.90,-.47],
    [1,.08],[.82,.59],[.37,.90],[.14,1]].map(([r,y])=>new THREE.Vector2(r,y)),9);
  addBeads(group,drops,facets,pearls,9,crystal);

  const discs=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),warmHaloMaterial(),lamps.length);
  transform.rotation.set(0,-Math.PI/2,0);
  for(const [i,[bx,by,bz,r]] of lamps.entries()){
    transform.position.set(bx-.007,by,bz);
    transform.scale.set(8*r,10*r,1);
    transform.updateMatrix();discs.setMatrixAt(i,transform.matrix);
  }
  group.add(discs);
  return group;
}

function warmHaloMaterial() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d'),halo=ctx.createRadialGradient(16,16,0,16,16,16);
  halo.addColorStop(0,'rgba(255,248,204,.82)');
  halo.addColorStop(.22,'rgba(255,218,131,.42)');
  halo.addColorStop(.56,'rgba(245,167,75,.10)');
  halo.addColorStop(1,'rgba(235,153,66,0)');
  ctx.fillStyle=halo;ctx.fillRect(0,0,32,32);
  const glowMap=new THREE.CanvasTexture(canvas);
  glowMap.colorSpace=THREE.SRGBColorSpace;
  const glow=new THREE.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,side:THREE.DoubleSide,toneMapped:false});
  glow.forceSinglePass=true;
  return glow;
}

function addBeads(group,points,material,tints,segments=8,shape=null,verticalScale=1.14) {
  const transform=new THREE.Object3D();
  // At this scale a pin light covers a few pixels. Reserve the rounder
  // silhouette for the larger polished baubles.
  const geometry=shape ?? (material.isMeshBasicMaterial?new THREE.IcosahedronGeometry(1,0):new THREE.SphereGeometry(1,segments,Math.ceil(segments*.75)));
  const mesh=new THREE.InstancedMesh(geometry,material,points.length);
  for(const [i,[bx,by,bz,radius]] of points.entries()){
    transform.position.set(bx,by,bz);
    transform.scale.set(radius,radius*verticalScale,radius);
    transform.updateMatrix();
    mesh.setMatrixAt(i,transform.matrix);
    if(tints)mesh.setColorAt(i,tints[i]);
  }
  group.add(mesh);
  return mesh;
}

// The batting in IMG_0214 drapes over the square rim, with a few thin
// places showing the pot beneath it. Model the folds on a single surface.
function topiaryBatting(){
  const positions=[],uv=[],indices=[];
  const steps=64, rings=8;
  for(let j=0;j<=rings;j++){
    const r=j/rings;
    for(let i=0;i<steps;i++){
      const a=2*Math.PI*i/steps, u=Math.cos(a),v=Math.sin(a);
      const distance=.197/Math.pow(u**8+v**8,1/8);
      const folds=Math.sin(9*a+.7*r)*.39+Math.sin(17*a-2*r)*.26+Math.cos(5*a)*.35;
      const edge=r*(distance+.006*folds);
      const y=.981+.016*(1-r)+.014*r*folds-.040*r**11;
      positions.push(edge*u,y,edge*v);uv.push(.5+edge*u*2.1,.5+edge*v*2.1);
      if(j){
        const lo=(j-1)*steps+i,hi=j*steps+i,next=(i+1)%steps;
        indices.push(lo,(j-1)*steps+next,hi,hi,(j-1)*steps+next,j*steps+next);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  return geometry;
}

// IMG_0214 resolves the green flex and short bulb holders between the
// clipped branches. Cable routing behind the foliage is estimated.
function topiaryLightString(){
  const points=[],ends=[],parts=[];
  const point=(t)=>{
    const a=t*Math.PI*6.5, outer=.235-.17*t;
    const r=outer*(.85+.13*Math.sin(5*a+.6))+.011*Math.sin(2*a);
    return new THREE.Vector3(r*Math.cos(a),.973+t*1.66+.012*Math.sin(3*a),r*Math.sin(a));
  };
  for(let i=0;i<=96;i++)points.push(point(i/96));
  const cable=new THREE.CatmullRomCurve3(points);
  parts.push(new THREE.TubeGeometry(cable,144,.003,5,false));
  const tail=new THREE.CatmullRomCurve3([
    new THREE.Vector3(-.149,.055,-.145),new THREE.Vector3(-.171,.12,-.159),
    new THREE.Vector3(-.156,.165,-.172),new THREE.Vector3(-.14,.108,-.178),
    new THREE.Vector3(-.141,.17,-.170),new THREE.Vector3(-.153,.72,-.179),
    new THREE.Vector3(-.142,.948,-.177),new THREE.Vector3(.015,.960,-.114),points[0]]);
  parts.push(new THREE.TubeGeometry(tail,80,.0028,5,false));
  const up=new THREE.Vector3(0,1,0);
  for(let i=0;i<75;i++){
    const t=(i+.24*Math.sin(i*2.1))/75,a=t*Math.PI*6.5;
    const start=point(t), angle=a+.8*Math.sin(i*1.91);
    const dir=new THREE.Vector3(Math.cos(angle),.82*Math.sin(i*1.33)+.17,Math.sin(angle)).normalize();
    const end=start.clone().addScaledVector(dir,.014+.028*(.5+.5*Math.sin(i*2.37)));
    const center=start.clone().lerp(end,.5);
    const lead=new THREE.CylinderGeometry(.0025,.0025,end.distanceTo(start),5);
    lead.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,dir)).translate(center.x,center.y,center.z);
    const base=new THREE.CylinderGeometry(.0037,.0046,.009,6);
    base.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,dir)).translate(end.x,end.y,end.z);
    parts.push(lead,base);
    ends.push(end.addScaledVector(dir,.007));
  }
  const geometry=mergeGeometries(parts);
  for(const part of parts)part.dispose();
  return {geometry,ends};
}

export function dressLobbyTopiaries(group,planters) {
  const lamps=[], polished=[],tints=[],pearl=[];
  const fibers=document.createElement('canvas');
  fibers.width=fibers.height=256;
  const ctx=fibers.getContext('2d');
  ctx.fillStyle='#e6e2da';ctx.fillRect(0,0,256,256);
  let seed=214;
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(let i=0;i<5200;i++){
    const x=random()*256,y=random()*256,a=random()*Math.PI;
    ctx.strokeStyle=i%4?'#f4f1ea':'#c5c1b9';ctx.lineWidth=.48+random()*.6;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+4*Math.cos(a),y+5*Math.sin(a),x+8*Math.cos(a+.45),y+7*Math.sin(a+.45));
    ctx.stroke();
  }
  const map=new THREE.CanvasTexture(fibers);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const batting=new THREE.MeshStandardMaterial({map,bumpMap:map,bumpScale:.0008,roughness:1,
    emissive:'#736d67',emissiveIntensity:.22,side:THREE.DoubleSide});
  const folds=topiaryBatting();
  const metal=new THREE.MeshStandardMaterial({color:'#fff7e5',metalness:.93,roughness:.105});
  // Close to the stem the ornaments sit two and three deep. Coordinates
  // and finishes are estimated from the balls seen above the front lip.
  const balls=[
    [-.118,.125,.039,0,'#e6e6df'],[-.041,.141,.032,0,'#d9c18c'],[.075,.132,.046,0,'#ead7a5'],
    [-.144,.050,.036,.015,'#d0b185'],[-.148,-.043,.033,.004,null],[.144,.054,.041,.020,null],
    [-.074,.065,.042,.055,'#d9dad7'],[.024,.075,.036,.048,null],[.101,.066,.038,.068,'#d8be79'],
    [-.085,-.057,.042,.081,'#ddc689'],[.032,-.062,.035,.114,null],[.083,-.041,.043,.13,'#d6d4cc'],
  ];
  const string=topiaryLightString();
  const flex=new THREE.MeshStandardMaterial({color:'#26352a',roughness:.53});
  for(const [x,z] of planters){
    const harness=new THREE.Mesh(string.geometry,flex);
    harness.position.set(x,0,z);group.add(harness);
    const fabric=new THREE.Mesh(folds,batting);
    fabric.position.set(x,0,z);fabric.receiveShadow=true;group.add(fabric);
    for(const [dx,dz,r,dy,tint] of balls){
      (tint?polished:pearl).push([x+dx,.968+r+dy,z+dz,r]);
      if(tint)tints.push(new THREE.Color(tint));
    }
    for(const [i,end] of string.ends.entries()){
      lamps.push([x+end.x,end.y,z+end.z,.0048+.0015*Math.cos(i)]);
    }
  }
  addBeads(group,lamps,new THREE.MeshBasicMaterial({color:'#fff1c9',toneMapped:false}),null,6,
    new THREE.SphereGeometry(1,8,5));
  addBulbHalos(group,lamps);
  addBeads(group,polished,metal,tints,22);
  addBeads(group,pearl,new THREE.MeshStandardMaterial({color:'#dbc7ad',metalness:.21,roughness:.34}),null,18);
  return metal;
}

function addBulbHalos(group,lamps) {
  // A small camera-facing glow softens the bright tips through the green sprays.
  const glow=warmHaloMaterial();
  glow.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
      vec4 mvPosition=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
      mvPosition.xy+=position.xy*length(instanceMatrix[0].xyz);
      gl_Position=projectionMatrix*mvPosition;`);
  };
  const halos=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),glow,lamps.length);
  const placement=new THREE.Object3D();
  for(const [i,[x,y,z,r]] of lamps.entries()){
    placement.position.set(x,y,z);placement.scale.setScalar(7*r);
    placement.updateMatrix();halos.setMatrixAt(i,placement.matrix);
  }
  group.add(halos);
}

// A short flat fir spray, with needles diverging from its central twig.
function firSprays(poses,color='#797d52', layered=false) {
  const vertices=[],colors=[];
  for(let i=0;i<13;i++){
    const t=i/13, y=-.5+t, reach=.33*(1-.78*t);
    for(const side of [-1,1]){
      vertices.push(-.024,y,0, .024,y+.07,0, side*reach,y+.20,.05*Math.sin(i*1.9));
      colors.push(.27,.34,.18, .39,.46,.19, .59,.63,.34);
      if (layered) {
        // A second rank grows obliquely out from the centre of the bough.
        vertices.push(-.036,y-.02,0, .036,y+.08,0, side*reach*.72,y+.14,reach*.65);
        colors.push(.23,.31,.14, .38,.45,.20, .51,.62,.30);
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({vertexColors:true,color,side:THREE.DoubleSide,roughness:.85});
  const mesh=new THREE.InstancedMesh(geo,mat,poses.length);
  const transform=new THREE.Object3D();
  for(const [i,[x,y,z,rx,ry,rz,size]] of poses.entries()){
    transform.position.set(x,y,z);
    transform.rotation.set(rx,ry,rz);
    transform.scale.setScalar(size);
    transform.updateMatrix();mesh.setMatrixAt(i,transform.matrix);
  }
  return mesh;
}

// The gold wreath sits inside the central transom in both IMG_0212 and IMG_0213.
export function entranceWreath(environment) {
  const group=new THREE.Group();
  group.name='Spear transom wreath';
  const backing=new THREE.Mesh(new THREE.TorusGeometry(.302,.098,10,56),
    new THREE.MeshStandardMaterial({color:'#3d4026',roughness:.9}));
  backing.scale.set(1,1.12,.90);
  group.add(backing);
  const gold=new THREE.MeshStandardMaterial({color:'#e6ad3c',metalness:.86,roughness:.17,envMap:environment,envMapIntensity:1.38});
  const champagne=new THREE.MeshStandardMaterial({color:'#d3bb85',metalness:.73,roughness:.30,envMap:environment});
  const polished=[],satin=[],lights=[];

  // Follow the curved front of the ring. Small ornaments fill the interstices
  // between the larger ones, including the inner and outer returns.
  let seed=212;
  const sample=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  for(let row=0;row<5;row++){
    const count=21+row*5;
    for(let i=0;i<count;i++){
      const a=2*Math.PI*(i+.47*row+.30*(sample()-.5))/count;
      const r=.192+row*.053+.017*(sample()-.5);
      const x=r*Math.cos(a),y=1.12*r*Math.sin(a);
      const z=-Math.sqrt(Math.max(0,.135**2-(r-.302)**2));
      const size=.022+.032*sample();
      (sample()<.21?satin:polished).push([x,y,z,size]);
      polished.push([x-.028*Math.sin(a),y+.028*Math.cos(a),z-.025,.012+.011*sample()]);
      lights.push([x+.018*Math.sin(a),y-.013*Math.cos(a),z-size,.005+.005*sample()]);
    }
  }
  // The street panorama shows ornaments on the outward curve too. Set
  // them into the form so the silhouette is full from the side as well.
  for(let row=0;row<4;row++){
    const count=22+row*6;
    for(let i=0;i<count;i++){
      const a=2*Math.PI*(i+.52*row+.28*(sample()-.5))/count;
      const r=.191+row*.072+.016*(sample()-.5);
      const x=r*Math.cos(a),y=1.12*r*Math.sin(a);
      const z=Math.sqrt(Math.max(0,.135**2-(r-.302)**2));
      const size=.031+.020*sample();
      (sample()<.19?satin:polished).push([x,y,z,size]);
      lights.push([x+.016*Math.sin(a),y-.008*Math.cos(a),z+size,.005+.004*sample()]);
    }
  }
  // Round the returns at both edges. These baubles cover the wire form
  // when the wreath is seen from below on the walk in.
  for(const [radius,count] of [[.415,53],[.163,25]]){
    for(let i=0;i<count;i++){
      const a=(i+.2*sample())*2*Math.PI/count;
      polished.push([radius*Math.cos(a),1.12*radius*Math.sin(a),.028*(sample()-.5),.025+.017*sample()]);
    }
  }
  const tips=[];
  for(let i=0;i<220;i++){
    const a=i*2.39996, r=.17+.245*sample();
    const z=-Math.sqrt(Math.max(0,.139**2-(r-.302)**2));
    tips.push([r*Math.cos(a),1.12*r*Math.sin(a),z+.015,
      sample()*.8,sample()*2,a-1.57+.65*sample(),.079+.04*sample()]);
  }
  group.add(firSprays(tips));
  addBeads(group,polished,gold).name='Gold ornaments';
  addBeads(group,satin,champagne);
  addBeads(group,lights,new THREE.MeshBasicMaterial({color:'#fff1af',toneMapped:false}));

  // The warm points in the photograph bleed a few millimetres beyond the
  // diode. A single batch of soft discs keeps the effect local to the ring.
  const glow=warmHaloMaterial();
  const discs=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),glow,lights.length);
  const placement=new THREE.Object3D();
  for(const [i,[x,y,z,r]] of lights.entries()){
    placement.position.set(x,y,z+Math.sign(z)*r);
    placement.scale.set(6*r,6*r,1);placement.updateMatrix();
    discs.setMatrixAt(i,placement.matrix);
  }
  group.add(discs);

  // The stiff ribbon bunches at the knot, then opens into wide, creased
  // loops. Offset the folds across its width so ridges run diagonally.
  const ribbon=[],uv=[],triangles=[];
  function strip(curve,width,twist,phase) {
    const start=ribbon.length/3;
    const steps=28,pleats=8;
    for(let i=0;i<=steps;i++){
      const t=i/steps, center=curve.getPoint(t), tangent=curve.getTangent(t);
      const angle=twist*Math.sin(t*Math.PI)+.42*Math.sin(4*Math.PI*t+phase);
      const across=new THREE.Vector3(-tangent.y,tangent.x,0).normalize();
      across.multiplyScalar(Math.cos(angle));across.z=Math.sin(angle);

      for(let j=0;j<=pleats;j++){
        const u=j/pleats-.5;
        const spread=width*(.50+.50*Math.min(1,t*8));
        const p=center.clone().addScaledVector(across,u*spread);
        p.z+=.018*Math.sin(24*t+7*u+phase)+.012*Math.sin(20*u-8*t)
          +.010*Math.abs(u)*Math.sin(53*t+phase);
        ribbon.push(p.x,p.y,p.z);
        uv.push(u+.5,t);
        if(i>0 && j>0){
          const k=start+i*(pleats+1)+j;
          triangles.push(k-pleats-2,k-1,k,k-pleats-2,k,k-pleats-1);
        }
      }
    }
  }
  const v=(x,y,z)=>new THREE.Vector3(x,y,z);
  const fold=(a,b,c,d,width,twist,phase)=>strip(new THREE.CubicBezierCurve3(a,b,c,d),width,twist,phase);
  fold(v(-.01,.34,-.18),v(-.17,.74,-.10),v(-.32,.47,-.23),v(.015,.33,-.21),.145,1.14,.3);
  fold(v(.015,.33,-.16),v(.32,.65,-.22),v(.26,.32,-.28),v(-.015,.32,-.22),.143,-1.05,1.8);
  fold(v(0,.33,-.21),v(-.09,.25,-.28),v(-.045,.04,-.19),v(-.15,-.15,-.24),.117,.76,.8);
  fold(v(.02,.33,-.19),v(.16,.24,-.29),v(.13,.12,-.17),v(.24,.035,-.22),.134,-1.17,2.1);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(ribbon,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  const weave=champagne.clone();
  const cloth=document.createElement('canvas');cloth.width=128;cloth.height=256;
  const threads=cloth.getContext('2d');
  threads.fillStyle='#ede5d3';threads.fillRect(0,0,128,256);
  threads.fillStyle='rgba(113,90,50,.20)';
  for(let i=0;i<256;i+=3)threads.fillRect(0,i,128,1);
  threads.fillStyle='rgba(250,240,201,.46)';
  for(let j=0;j<128;j+=4)threads.fillRect(j,0,1,256);
  threads.fillStyle='#cbb687';
  for(const edge of [1,125])threads.fillRect(edge,0,2,256);
  weave.map=new THREE.CanvasTexture(cloth);
  weave.map.colorSpace=THREE.SRGBColorSpace;weave.map.anisotropy=4;
  weave.side=THREE.DoubleSide;weave.roughness=.34;
  const face=new THREE.Mesh(geo,weave),reverse=face.clone();
  face.name='Lobby-facing ribbon folds';
  reverse.name='Street-facing ribbon folds';
  reverse.scale.set(-.94,.96,-.79);
  group.add(face,reverse);
  return group;
}

// The rear transom in IMG_0215 has the same warm lights but a broad
// pewter bow with two hanging tails, open fir tips and scattered silver balls.
export function liftHallWreath(entrance) {
  const group = entrance.clone();
  group.name = 'Lift hall transom wreath';
  const ornaments = group.getObjectByName('Gold ornaments');
  const pose = new THREE.Object3D(), matrix = new THREE.Matrix4();
  const sprigs = [];
  const finish = new THREE.Color();
  ornaments.material = ornaments.material.clone();
  ornaments.material.color.set('#ddcb95');
  for (let i=0; i<ornaments.count; i++) {
    ornaments.getMatrixAt(i,matrix);
    matrix.decompose(pose.position,pose.quaternion,pose.scale);
    const {x,y,z}=pose.position;
    const fraction = (i*.61803398875)%1;
    if (fraction < .62) {
      pose.scale.multiplyScalar(.34+.32*fraction);
      pose.updateMatrix();
      ornaments.setMatrixAt(i,pose.matrix);
      sprigs.push([x,y,z+.032*Math.sign(z),.4*Math.sin(i),i*.81,Math.atan2(y,x)-1.13,.086+.022*Math.cos(i)]);
    }
    ornaments.setColorAt(i,finish.set(fraction>.82 ? '#f2f4ee' : '#e8ca87'));
  }
  group.add(firSprays(sprigs,'#526145',true));
  const front = group.getObjectByName('Lobby-facing ribbon folds');
  const reverse = group.getObjectByName('Street-facing ribbon folds');
  const pewter = front.material.clone();
  pewter.map = null;
  pewter.color.set('#d4d6d5');
  pewter.emissive.set('#676870');
  pewter.metalness = .38;
  pewter.roughness = .37;
  const ribbon = front.geometry.clone();
  const position = ribbon.attributes.position;
  // Four separate folded strips, each running from the central tie.
  const stripLength = position.count / 4;
  for (let i = 0; i < position.count; i++) {
    const strip = Math.floor(i / stripLength);
    const row = Math.floor((i % stripLength) / 9) / 28;
    const across = (i % 9) / 8;
    let y = position.getY(i);
    if (strip >= 2) {
      const notch = 1 - Math.abs(2*across-1);
      y -= (strip === 3 ? .235 : .066)*row*row;
      y += .048*notch*Math.max(0, 1-(1-row)*10);
    }
    position.setXYZ(i, position.getX(i)*(strip<2 ? 1.38 : 1.17), y, position.getZ(i)*1.10);
  }
  ribbon.computeVertexNormals();
  ribbon.computeBoundingSphere();
  front.geometry = reverse.geometry = ribbon;
  front.material = reverse.material = pewter;
  return group;
}

// IMG_0209: polished steel picks up the ornaments and tiny bulbs just in
// front of it. A shallow virtual image shifts with the eye. The horizontally
// brushed finish spreads the highlights; both planters share the room probe.
function windowPlanterFace(bed,lamps,ornaments,tints,steel){
  const height=.625;
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=160;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='black';ctx.fillRect(0,0,canvas.width,canvas.height);
  function glint(x,y,rx,ry,center,fringe){
    ctx.save();
    ctx.translate((.5-(x-bed.x)/bed.length)*canvas.width,(1-y/height)*canvas.height);
    ctx.scale(rx/bed.length*canvas.width,ry/height*canvas.height);
    const glow=ctx.createRadialGradient(0,0,0,0,0,1);
    glow.addColorStop(0,center);glow.addColorStop(.36,fringe);
    glow.addColorStop(1,'rgba(0,0,0,0)');
    ctx.fillStyle=glow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
  ctx.globalCompositeOperation='lighter';
  for(const [i,[x,y,,r]] of ornaments.entries()){
    glint(x,y,2.2*r,1.2*r,tints[i].getStyle(),'rgba(141,116,67,.25)');
  }
  for(const [i,[x,y,,r]] of lamps.entries()){
    // Fir tips and ornaments hide some bulbs from the steel face.
    if(i%5===1 || i%7===2)continue;
    // In the grazing view past the chairs the gold reflection spreads up
    // the face, away from the contact point. Retain a bright core at the bulb.
    const spread = (.064 + 5*r) * (.72 + .28*Math.cos(i*2.4));
    glint(x,y+.20*spread,.078+4*r,1.10*spread,'rgba(239,200,109,.53)','rgba(215,175,85,.29)');
    glint(x,y+.10*spread,.038+3*r,.71*spread,'rgba(247,213,125,.71)','rgba(228,190,91,.48)');
    glint(x,y,.019+3*r,.012+2*r,'#fff6ba','rgba(255,219,120,.79)');
  }
  const image=new THREE.CanvasTexture(canvas);
  image.colorSpace=THREE.SRGBColorSpace;image.anisotropy=4;
  const mat=steel.clone();
  mat.emissive.set('#ffe5b4');mat.emissiveMap=image;mat.emissiveIntensity=.63;
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 vPlinthWorld;\n'+shader.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n vPlinthWorld=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader='varying vec3 vPlinthWorld;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      vec3 eye=normalize(cameraPosition-vPlinthWorld);
      vec2 reflectedUv=vEmissiveMapUv+vec2(eye.x,-eye.y)*.045 /
        (max(.09,abs(eye.z))*vec2(${bed.length.toFixed(3)},${height.toFixed(3)}));
      float visible=step(0.,reflectedUv.x)*step(reflectedUv.x,1.)*
        step(0.,reflectedUv.y)*step(reflectedUv.y,1.);
      float grazing=1.-smoothstep(.08,.85,abs(eye.z));
      totalEmissiveRadiance*=visible*mix(.47,1.,grazing)*texture2D(emissiveMap,reflectedUv).rgb;
    `);
  };
  mat.customProgramCacheKey=()=>'planter-glints-'+bed.length;
  const plane=new THREE.Mesh(new THREE.PlaneGeometry(bed.length,height),mat);
  plane.rotation.y=Math.PI;plane.position.set(bed.x,height/2,bed.z-.251);
  plane.receiveShadow=true;
  return plane;
}

// Reflect each corridor bulb behind the steel face that it illuminates.
// The long brush marks spread its image sideways at grazing angles.
function corridorPlanterGlints(beds, lamps, ornaments) {
  const frames=[], bulbs=[], widths=[], blockers=[];
  const pose=new THREE.Object3D();
  const bounds=new THREE.Box3();
  const halfHeight=.625/2;
  function face(x,z,angle,halfWidth,bulb) {
    const [bx,by,bz,r]=bulb;
    const nx=Math.sin(angle), nz=Math.cos(angle);
    const depth=(bx-x)*nx+(bz-z)*nz;
    const along=(bx-x)*nz-(bz-z)*nx;
    if(depth<.002 || depth>.21 || Math.abs(along)>halfWidth+.14)return;
    pose.position.set(x,halfHeight,z);
    pose.rotation.y=angle;
    pose.updateMatrix();
    frames.push(pose.matrix.clone());
    bulbs.push(along,by-halfHeight,depth,r);
    // The nearest ornament often hides a lamp from the metal. Store the
    // sphere in face coordinates and test the actual reflection ray below.
    const nearest=ornaments.reduce((best,ball)=>{
      const gap=Math.hypot(ball[0]-bx,ball[1]-by,ball[2]-bz)-ball[3];
      return gap<best.gap ? {gap,ball} : best;
    },{gap:Infinity}).ball;
    const [ox,oy,oz,radius]=nearest;
    blockers.push((ox-x)*nz-(oz-z)*nx,oy-halfHeight,(ox-x)*nx+(oz-z)*nz,radius);
    widths.push(halfWidth);
    bounds.expandByPoint(pose.position);
  }
  for(const bed of beds){
    for(const bulb of lamps){
      if (Math.abs(bulb[0]-bed.x)>bed.length/2+.21)continue;
      face(bed.x,bed.z+.25,0,bed.length/2,bulb);
      for(const side of [-1,1])face(bed.x+side*bed.length/2,bed.z,side*Math.PI/2,.25,bulb);
    }
  }
  const quad=new THREE.PlaneGeometry(2,2);
  quad.setAttribute('bulb',new THREE.InstancedBufferAttribute(new Float32Array(bulbs),4));
  quad.setAttribute('blocker',new THREE.InstancedBufferAttribute(new Float32Array(blockers),4));
  quad.setAttribute('halfWidth',new THREE.InstancedBufferAttribute(new Float32Array(widths),1));
  const steel=new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`
      attribute vec4 bulb,blocker;
      attribute float halfWidth;
      varying vec2 spotUv,facePoint;
      varying float width,strength;
      void main(){
        mat4 frame=modelViewMatrix*instanceMatrix;
        vec3 eye=transpose(mat3(frame))*(-frame[3].xyz);
        float front=max(eye.z,.001);
        vec2 image=mix(bulb.xy,eye.xy,bulb.z/(bulb.z+front));
        float grazing=1.-front/max(length(eye),front);
        spotUv=position.xy;
        // Brushing spreads a lamp over nearby horizontal sightlines.
        // At grazing incidence those sightlines meet the steel at different
        // heights. Project the lobe onto the face at its elevation angle.
        vec2 toEye=vec2(eye.x-image.x,front);
        float elevationSlope=(eye.y-image.y)*toEye.x/max(dot(toEye,toEye),.01);
        float run=spotUv.x*(.044+.16*grazing+2.5*bulb.w);
        facePoint=image+vec2(run,run*clamp(elevationSlope,-2.,2.)+spotUv.y*(.016+2.1*bulb.w));
        width=halfWidth;
        vec3 bounce=vec3(image,0.)-bulb.xyz;
        float t=clamp(dot(blocker.xyz-bulb.xyz,bounce)/max(dot(bounce,bounce),.00001),0.,1.);
        float clearance=length(bulb.xyz+t*bounce-blocker.xyz);
        float exposed=smoothstep(.86*blocker.w,1.12*blocker.w,clearance);
        strength=step(.001,eye.z)*(.43+.88*grazing)*exposed/(1.+12.*bulb.z);
        gl_Position=projectionMatrix*frame*vec4(facePoint,.0013,1.);
      }`,
    fragmentShader:`
      varying vec2 spotUv,facePoint;
      varying float width,strength;
      void main(){
        if(abs(facePoint.x)>width || abs(facePoint.y)>.3125)discard;
        float r=dot(spotUv,spotUv);
        float glow=.70*exp(-4.*r)+.30*exp(-24.*r);
        gl_FragColor=vec4(vec3(1.,.61,.157),strength*glow*(1.-smoothstep(.64,1.,r)));
        #include <colorspace_fragment>
      }`});
  const reflections=new THREE.InstancedMesh(quad,steel,frames.length);
  frames.forEach((matrix,i)=>reflections.setMatrixAt(i,matrix));
  reflections.boundingSphere=bounds.expandByScalar(1.2).getBoundingSphere(new THREE.Sphere());
  reflections.name='Corridor planter bulb reflections';
  return reflections;
}

// Warm pools under the bulbs are visible on both the limestone and its dark
// inlays in IMG_0209. One instanced mesh lights the floor underneath all beds.
function garlandFloorLight(lamps) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  const glow=ctx.createRadialGradient(32,32,0,32,32,31);
  glow.addColorStop(0,'rgba(255,218,135,.48)');
  glow.addColorStop(.23,'rgba(255,201,94,.25)');
  glow.addColorStop(.61,'rgba(233,180,82,.08)');
  glow.addColorStop(1,'rgba(230,175,80,0)');
  ctx.fillStyle=glow;ctx.fillRect(0,0,64,64);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.MeshBasicMaterial({map,blending:THREE.AdditiveBlending,
    transparent:true,depthWrite:false,toneMapped:false,opacity:.23});
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),mat,lamps.length);
  const pose=new THREE.Object3D();
  pose.rotation.x=-Math.PI/2;
  lamps.forEach(([x,y,z,r],i)=>{
    const reach=.08+.35*y+6*r;
    pose.position.set(x,.003,z);
    pose.scale.set(reach,reach,1);
    pose.updateMatrix();
    mesh.setMatrixAt(i,pose.matrix);
  });
  return mesh;
}

// IMG_0209, foreground of the window trough. These loose ornaments rest
// in the fir, with the rolled caps pointing in different directions.
function ornamentCaps(points, material) {
  const collar = new THREE.LatheGeometry([
    [.185,.955],[.17,1.020],[.16,1.095],[.126,1.114],[.055,1.118]
  ].map(([r,y])=>new THREE.Vector2(r,y)),12);
  const loop = new THREE.TorusGeometry(.103,.018,5,14).translate(0,1.208,0);
  const mesh = new THREE.InstancedMesh(mergeGeometries([collar,loop]),material,points.length);
  const pose = new THREE.Object3D();
  points.forEach(([x,y,z,r],i)=>{
    pose.position.set(x,y,z);
    pose.scale.setScalar(r);
    pose.rotation.set(.76*Math.sin(i*2.28),i*1.79,.98*Math.cos(i*1.34));
    pose.updateMatrix();
    mesh.setMatrixAt(i,pose.matrix);
  });
  mesh.name = 'Garland ornament caps';
  return mesh;
}

// The room probe carries the broad window reflection. Two nearby bulbs
// add small moving reflections on each polished ball. Their positions are
// stored per instance, so this costs no point lights or extra draw calls.
function reflectStringLights(mesh,points,lamps,roughness) {
  const nearest=[[],[]];
  for(const [x,y,z] of points){
    let first=null,second=null,firstDist=Infinity,secondDist=Infinity;
    for(const lamp of lamps){
      const d=(lamp[0]-x)**2+(lamp[1]-y)**2+(lamp[2]-z)**2;
      if(d<firstDist){second=first;secondDist=firstDist;first=lamp;firstDist=d;}
      else if(d<secondDist){second=lamp;secondDist=d;}
    }
    nearest[0].push(...first);
    nearest[1].push(...second);
  }
  for(let i=0;i<2;i++)mesh.geometry.setAttribute('bulb'+i,new THREE.InstancedBufferAttribute(new Float32Array(nearest[i]),4));
  mesh.material.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec4 bulb0,bulb1; varying vec4 vBulb0,vBulb1;\n'+shader.vertexShader.replace(
      '#include <project_vertex>',`#include <project_vertex>
      vBulb0=vec4((modelViewMatrix*vec4(bulb0.xyz,1.)).xyz,bulb0.w);
      vBulb1=vec4((modelViewMatrix*vec4(bulb1.xyz,1.)).xyz,bulb1.w);`);
    shader.uniforms.bulbSpread={value:roughness};
    shader.fragmentShader=`varying vec4 vBulb0,vBulb1;
      uniform float bulbSpread;
      float lampSpot(vec4 lamp,vec3 ray,vec3 eye){
        vec3 delta=lamp.xyz+eye;
        float distanceToLamp=max(length(delta),.01);
        float width=lamp.w/distanceToLamp+bulbSpread;
        return (1.-smoothstep(width*.35,width*2.,length(ray-delta/distanceToLamp)))
          / (1.+38.*distanceToLamp*distanceToLamp);
      }
`+shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 ray=reflect(-normalize(vViewPosition),normal);
        outgoingLight+=vec3(1.0,.62,.22)*1.8*(lampSpot(vBulb0,ray,vViewPosition)+lampSpot(vBulb1,ray,vViewPosition));
        #include <opaque_fragment>`);
  };
}

function garlandFir(poses) {
  const map=new THREE.TextureLoader().load(new URL('./textures/window-garland-fir.webp', import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const bough=new THREE.PlaneGeometry(.70,1,2,4);
  const pos=bough.attributes.position;
  for(let i=0;i<pos.count;i++){
    const y=pos.getY(i),x=pos.getX(i);
    pos.setZ(i,.09*(.5+y)**2-.20*Math.abs(x));
  }
  bough.computeVertexNormals();
  const cross=bough.clone().scale(.83,.94,1).rotateY(1.26);
  const geometry=mergeGeometries([bough,cross]);
  const material=new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,alphaTest:.34,roughness:.84});
  const mesh=new THREE.InstancedMesh(geometry,material,poses.length);
  mesh.name='Fir along lobby planters';
  const pose=new THREE.Object3D();
  poses.forEach(([x,y,z,rx,ry,rz,size],i)=>{
    pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz);pose.scale.setScalar(size*1.08);
    pose.updateMatrix();mesh.setMatrixAt(i,pose.matrix);
  });
  return mesh;
}

// The garlands in IMG_0210 and IMG_0211 run on the floor and curl around
// the ends of the snake-plant troughs, leaving a break between planters.
export function planterGarlands(group,beds,environment,random,windowSteel) {
  const faces=[],corridorLamps=[];
  const tips=[],ornaments=[],lamps=[],tints=[];
  const flakeLoader = new THREE.TextureLoader();
  const flakes = flakeLoader.load(new URL('./textures/garland-flakes.webp', import.meta.url).href);
  flakes.colorSpace = THREE.SRGBColorSpace;
  const facets = flakeLoader.load(new URL('./textures/garland-flake-normals.webp', import.meta.url).href);
  const brushed = new THREE.MeshStandardMaterial({metalness:.66,roughness:.38,envMap:environment});
  const polished = new THREE.MeshStandardMaterial({metalness:.92,roughness:.12,envMap:environment});
  const pearl = new THREE.MeshPhysicalMaterial({metalness:.08,roughness:.32,clearcoat:.22,envMap:environment});
  const glitter = new THREE.MeshStandardMaterial({map:flakes,normalMap:facets,normalScale:new THREE.Vector2(.52,.52),metalness:.68,roughness:.36,envMap:environment});
  const styles = [
    [brushed,'#c5a25e'],[polished,'#c8cacf'],[pearl,'#d6d0bc'],
    [glitter,'#b98064'],[brushed,'#777d7d'],[polished,'#6b6862'],
    [brushed,'#d4b16b'],[glitter,'#c8ac7c']
  ].map(([material,hex])=>[material,new THREE.Color(hex)]);
  const finishes = [];
  for(const bed of beds){
    const left=bed.x-bed.length/2-.05,right=bed.x+bed.length/2+.05;
    const firstLamp=lamps.length,firstBauble=ornaments.length;
    const sideZ=bed.garlandSide ?? 1,turn=.16,run=right-left+2*turn;
    for(let i=0;i<=Math.ceil(run/.028);i++){
      const t=Math.min(i*.028,run);
      const x=THREE.MathUtils.clamp(left+t-turn,left,right);
      const z=bed.z+sideZ*(.31-Math.max(turn-t,t-run+turn,0)+.012*Math.sin(9*t));
      const stagger = i % 2 ? 1 : -1;
      // A low overlapping fan of fir supports the baubles on the stone.
      for(let side=-1;side<=1;side++){
        tips.push([x,.059+.012*random(),z+.035*side,side*1.15+.4*random(),
          .6*random(),stagger*(.80+.42*random()),.18+.038*random()]);
      }
      tips.push([x,.082,z,stagger*.92,2.1*random(),.65+random(),.17]);
      // Alternate a full ornament with a smaller neighbour. Leave exposed
      // foliage between pairs, as in the view along the Spear windows.
      if(i%5===1 || i%5===3){
        const primary=i%5===1;
        const radius=primary?.045+.013*random():.025+.013*random();
        const offset=(Math.floor(i/5)%2 ? 1 : -1)*(primary?.018:-.040);
        ornaments.push([x,.064+radius+.013*random(),z+sideZ*offset,radius]);
        const [material, tint] = styles[Math.floor(random()*styles.length)];
        finishes.push(material);
        tints.push(tint);
      }
      lamps.push([x,.052+.067*random(),z+sideZ*(.015+.067*random()),.004+.003*random()]);
    }
    if(sideZ===-1){
      const face=windowPlanterFace(bed,lamps.slice(firstLamp),ornaments.slice(firstBauble),tints.slice(firstBauble),windowSteel);
      group.add(face);faces.push(face.material);
    } else corridorLamps.push(...lamps.slice(firstLamp));
  }
  group.add(garlandFir(tips),garlandFloorLight(lamps));
  group.add(corridorPlanterGlints(beds.filter(bed=>bed.garlandSide!==-1),corridorLamps,ornaments));
  for (const finish of [brushed,polished,pearl,glitter]) {
    const beads=[], colors=[];
    ornaments.forEach((point,i)=>{
      if (finishes[i]===finish) { beads.push(point); colors.push(tints[i]); }
    });
    const mesh=addBeads(group,beads,finish,colors,18,null,1);
    if(finish===brushed || finish===polished)reflectStringLights(mesh,beads,lamps,finish===brushed?.083:.032);
  }
  const caps = new THREE.MeshStandardMaterial({color:'#b5a88d',metalness:.77,roughness:.29,envMap:environment});
  group.add(ornamentCaps(ornaments,caps));
  addBeads(group,lamps,new THREE.MeshBasicMaterial({color:'#fff0c2',toneMapped:false}),null,8,
    new THREE.SphereGeometry(1,8,6),1.45);
  addBulbHalos(group,lamps);
  return {faces,corridorLamps,ornamentMaterials:[brushed,polished,pearl,glitter,caps]};
}

// Reflect the low garland lights onto the two sliding leaves and fixed sidelights.
// The virtual bulb sets the apparent size. Depth-test its glint at the glass
// so intervening people, pull handles and steel shoes can cover it.
export function cafeDoorGlints(lamps,leaves,width,jambX,fixed){
  const positions=[],sizes=[],tracks=[];
  for(const [i,[x,y,z,r]] of lamps.entries()){
    const exposed=.5+.5*Math.sin(i*2.39)*Math.cos(i*.33);
    if(exposed<.42)continue;
    for(const track of [0,1]){
      positions.push(x,y,z);sizes.push(r*(.94+exposed));tracks.push(track);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('radius',new THREE.Float32BufferAttribute(sizes,1));
  geometry.setAttribute('track',new THREE.Float32BufferAttribute(tracks,1));
  const uniforms={
    paneX:{value:new THREE.Vector2(leaves[0].position.x,jambX)},
    fixedEdges:{value:new THREE.Vector4(...fixed)}, movingEdges:{value:new THREE.Vector4()},
    pixels:{value:800},
  };
  const material=new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute float radius,track;
      uniform vec2 paneX;
      uniform vec4 fixedEdges,movingEdges;
      uniform float pixels;
      varying float intensity;
      float edge(float p,vec4 limits){
        return max(min(p-limits.x,limits.y-p),min(p-limits.z,limits.w-p));
      }
      void main(){
        float glass=mix(paneX.x,paneX.y,track);
        vec3 mirror=vec3(2.*glass-position.x,position.yz);
        float t=(glass-cameraPosition.x)/min(mirror.x-cameraPosition.x,-.0001);
        vec3 hit=mix(cameraPosition,mirror,t);
        float moving=edge(hit.z,movingEdges);
        float inside=track<.5 ? moving : min(edge(hit.z,fixedEdges),-moving);
        intensity=smoothstep(.003,.012,inside)*step(.27,hit.y)*step(hit.y,2.26)
                  *step(0.,t)*step(t,1.);
        vec4 virtualEye=viewMatrix*vec4(mirror,1.);
        float diameter=pixels*projectionMatrix[1][1]*radius/max(.1,-virtualEye.z);
        gl_PointSize=clamp(diameter*2.,1.4,12.);
        intensity*=clamp(diameter*.97,.24,1.);
        gl_Position=projectionMatrix*viewMatrix*vec4(hit+vec3(.001,0.,0.),1.);
      }`,
    fragmentShader:`
      varying float intensity;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        float core=exp(-4.2*d*d);
        float opacity=intensity*core*(1.-smoothstep(.7,1.,d));
        gl_FragColor=vec4(mix(vec3(.92,.74,.49),vec3(1.,.967,.87),core),opacity);
        #include <colorspace_fragment>
      }`,
  });
  const points=new THREE.Points(geometry,material),viewport=new THREE.Vector4();
  points.name='SPRO glass garland reflections';
  // Vertices are projected onto the glass, so cull against the doorway.
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(jambX,1.22,(fixed[0]+fixed[3])/2),
    Math.hypot(1.24,(fixed[3]-fixed[0])/2+width));
  points.renderOrder=2;
  points.onBeforeRender=renderer=>{
    const a=leaves[0].position.z,b=leaves[1].position.z,h=(width-.015)/2;
    uniforms.movingEdges.value.set(a-h,a+h,b-h,b+h);
    uniforms.pixels.value=renderer.getCurrentViewport(viewport).w;
  };
  return points;
}
