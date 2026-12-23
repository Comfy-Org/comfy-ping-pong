import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Metres in the lobby frame, from the sidewalk panorama. Ferns sit nearer the
// edge of the stone apron. The taller shrub pots tuck back against the glazing.
const pots = [
  { x:-5.98, z:9.97, fern:true, radius:.35, height:.57 },
  { x:-3.80, z:9.30, radius:.37, height:.83 },
  { x:-.15, z:9.46, fern:true, radius:.39, height:.61 },
  { x:9.81, z:9.91, fern:true, trailing:true, radius:.40, height:.62 },
  { x:10.50, z:9.29, waterMark:true, radius:.43, height:1.00 },
  // The isolated pot sits against the next brick pier, past the pale end pane.
  { x:16.14, z:9.83, radius:.36, height:.82 },
];

const up = new THREE.Vector3(0,1,0);
const radial = a => new THREE.Vector3(Math.cos(a),0,Math.sin(a));

class Foliage {
  positions = [];
  colors = [];
  indices = [];

  // Two folded halves give each blade a lit midrib and a tapered tip.
  leaf(base, axis, width, tint, roll=0) {
    const side = new THREE.Vector3().crossVectors(axis,up).normalize().multiplyScalar(width);
    if(roll)side.applyAxisAngle(axis.clone().normalize(),roll);
    const mid = base.clone().addScaledVector(axis,.47);
    const ridge = mid.clone();
    ridge.y += width*.32;
    const points = [base, mid.clone().add(side), ridge, mid.clone().sub(side), base.clone().add(axis)];
    const offset = this.positions.length/3;
    for (const p of points) {
      this.positions.push(p.x,p.y,p.z);
      this.colors.push(tint.r,tint.g,tint.b);
    }
    for (const i of [0,2,1, 0,3,2, 1,2,4, 2,3,4]) this.indices.push(offset+i);
  }

  // Lobed, cupped leaflets on the vines. The midrib curls toward the ground,
  // so the faces of the hanging leaves can be seen from the sidewalk.
  trailingLeaf(base, outward, across, length, width, tilt, tint) {
    const outline = [[0,0],[-.66,.14],[-1,.32],[-.72,.44],[-.91,.56],
      [-.75,.70],[-.48,.72],[-.43,.85],[0,1],[.43,.85],[.48,.72],
      [.75,.70],[.91,.56],[.72,.44],[1,.32],[.66,.14]];
    const center = this.positions.length/3;
    const vertex = (u,v,ridge) => {
      const point = base.clone().addScaledVector(across,u*width)
        .addScaledVector(outward,length*v*(1-.35*v)+ridge*.25);
      point.y += length*v*(tilt-.45*v)+ridge;
      this.positions.push(point.x,point.y,point.z);
      const light=ridge>0 ? 1.40 : .70+.38*v;
      this.colors.push(tint.r*light,tint.g*light,tint.b*light);
    };
    vertex(0,.46,width*.27);
    for (const [u,v] of outline) vertex(u,v,0);
    for (let i=0;i<outline.length;i++) {
      this.indices.push(center,center+i+1,center+(i+1)%outline.length+1);
    }
  }

  // Broad sage leaves in the left half of the short entrance pot. A narrow
  // pair of centre vertices carries the pale vein down the folded blade.
  veinedLeaf(base, axis, width, tint) {
    const normal = axis.clone().normalize();
    const side = new THREE.Vector3().crossVectors(normal,up).normalize();
    const vein = tint.clone().lerp(new THREE.Color('#c5c8a7'),.53);
    const start = this.positions.length/3;
    for (const [t, breadth] of [[0,.05],[.19,.56],[.37,1],[.53,.77],[.67,.85],[.82,.48],[1,.014]]) {
      const center = base.clone().addScaledVector(axis,t);
      center.y += width*(.58*Math.sin(Math.PI*t) - .32*t*t);
      for (const hand of [-1,-.071,-.028,.028,.071,1]) {
        const point = center.clone().addScaledVector(side,hand*width*breadth);
        point.y -= Math.abs(hand)*width*breadth*.33;
        const color = Math.abs(hand)<.03 ? vein : tint;
        this.positions.push(point.x,point.y,point.z);
        this.colors.push(color.r,color.g,color.b);
      }
    }
    for(let i=0;i<6;i++)for(let j=0;j<5;j++){
      const a=start+i*6+j;
      this.indices.push(a,a+6,a+1,a+6,a+7,a+1);
    }
  }

  frondStem(points, across) {
    const tint = new THREE.Color('#677643');
    let offset = this.positions.length/3;
    for (const [i,p] of points.entries()) {
      const halfWidth=.0038*(1-.76*i/(points.length-1));
      for (const sign of [-1,1]) {
        const edge=p.clone().addScaledVector(across,halfWidth*sign);
        this.positions.push(edge.x,edge.y,edge.z);
        this.colors.push(tint.r,tint.g,tint.b);
      }
      if(i) this.indices.push(offset-2,offset-1,offset,offset,offset-1,offset+1);
      offset+=2;
    }
  }

  mesh() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.colors,3));
    g.setIndex(this.indices);
    g.computeVertexNormals();
    return new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}));
  }
}

function stem(start,end,radius,taper,segments=6,open=false) {
  const axis = end.clone().sub(start);
  const g = new THREE.CylinderGeometry(radius*taper,radius,axis.length(),segments,1,open);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up,axis.normalize()));
  const mid = start.clone().lerp(end,.5);
  return g.translate(mid.x,mid.y,mid.z);
}

function shrub(origin, radius, random, foliage, twigs, cores, leafPairs, streetPot=false) {
  const center = origin.clone().addScaledVector(up,streetPot ? .392 : .38);
  const crown = radius*(streetPot ? .94 : 1.02);
  // A shaded inner mass sits behind a clipped shell of individual leaf pairs.
  const core = new THREE.IcosahedronGeometry(1,2).scale(crown*.85,crown*(streetPot ? .41 : .60),crown*.85);
  if(streetPot){
    // The shaded mass shows through the outer shoots at standing height.
    // Vary the interior with the branch lobes rather than leaving a smooth ball.
    const pos=core.attributes.position,color=new THREE.Color(),rgb=[];
    for(let k=0;k<pos.count;k++){
      const x=pos.getX(k)/crown,y=pos.getY(k)/crown,z=pos.getZ(k)/crown;
      const lobe=Math.sin(11*x+4*y)*Math.cos(9*z-4*y);
      const scale=.95+.085*lobe;
      pos.setXYZ(k,crown*x*scale,crown*y*scale,crown*z*scale);
      color.setHSL(.223,.22,.19+.048*lobe+.025*y,THREE.SRGBColorSpace);
      rgb.push(color.r,color.g,color.b);
    }
    core.setAttribute('color',new THREE.Float32BufferAttribute(rgb,3));
    core.computeVertexNormals();
  }
  cores.push(core.translate(center.x,center.y,center.z));
  for (let i=0;i<23;i++) {
    const dir = radial(i*2.40+random()*.25);
    const base = origin.clone().addScaledVector(dir,.02+random()*.09);
    const reach=.06+random()*.07;
    const fork = base.clone().addScaledVector(dir,reach).addScaledVector(up,.16);
    if(streetPot){
      fork.y+=.045*Math.sin(i*3.7);
      fork.addScaledVector(radial(i*1.82),.041);
    }
    twigs.push(stem(base,fork,streetPot ? .0065 : .009,.7));
    for (const angle of [-.38,.38]) {
      const tip = fork.clone().addScaledVector(dir.clone().applyAxisAngle(up,angle),.13).addScaledVector(up,.17);
      twigs.push(stem(fork,tip,streetPot ? .0045 : .006,.44));
      if(streetPot){
        const leader=dir.clone().applyAxisAngle(up,angle);
        const side=fork.clone().lerp(tip,.31).addScaledVector(radial(3*i+angle),.074);
        twigs.push(stem(fork,side,.003,.58,4,true));
        twigs.push(stem(side,side.clone().addScaledVector(leader,.056).addScaledVector(up,.087),.0018,.32,4,true));
        const shoot=tip.clone().addScaledVector(leader,.085).addScaledVector(up,.095);
        twigs.push(stem(tip,shoot,.0036,.30,4));
      }
    }
  }
  const tint = new THREE.Color();
  for (let i=0;i<leafPairs;i++) {
    const y = 1-2*(i+.5)/leafPairs, r=Math.sqrt(1-y*y);
    const a=i*2.39996+random()*.055;
    const dir=radial(a);
    // IMG_0208 shows woody gaps at the bottom, with sprays of new leaves
    // projecting in patches beyond the clipped outline near the top.
    const spray=streetPot ? .055*Math.sin(5*a+1.4*y)+.035*Math.cos(8*a-5*y) : 0;
    if(streetPot && y<-.34 && spray<-.025 && i%3!==0)continue;
    // Clip the underside higher to expose the branching above the pot rim.
    const vertical=streetPot ? (y<0 ? .52 : .62) : .72;
    const base=center.clone().addScaledVector(dir,r*crown*(.94+.065*random()+spray))
      .addScaledVector(up,y*crown*(vertical+spray));
    for (const hand of [-1,1]) {
      const axis=dir.clone().applyAxisAngle(up,hand*(.91+random()*.82)).multiplyScalar(.038+.022*random());
      axis.y=-.014+.053*random()+.017*y;
      tint.setHSL(.208+random()*.048,.21+random()*.14,.26+.18*random()+.055*y,THREE.SRGBColorSpace);
      // The small oval leaves turn in different planes. Side-on views through
      // the glazing show leaf faces across the crown as well as at its edge.
      const roll=streetPot ? hand*(.45+.62*Math.sin(a*2.7+9*y)) : 0;
      foliage.leaf(base,axis,(streetPot ? .015 : .011)+.006*random(),tint,roll);
    }
  }
}

// A clipped crown on a clear trunk at One Market. Keep the fine leaves
// for the sidewalk view; the distant bocce view uses the same outer outline.
export function clippedStandardCrown(){
  const crown=new THREE.Group(), foliage=new Foliage(), wood=[],cores=[];
  let seed=4102;
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  shrub(new THREE.Vector3(),.435,random,foliage,wood,cores,620);
  // A dense, slightly uneven clipped skirt hides the lower forks at street
  // level and supplies the same silhouette when the small leaves fall out of LOD.
  const mass=cores[0], positions=mass.getAttribute('position');
  for(let i=0;i<positions.count;i++){
    const x=positions.getX(i),y=positions.getY(i)-.38,z=positions.getZ(i);
    const angle=Math.atan2(z,x);
    const spread=1.13+.037*Math.cos(5*angle+.7)+.025*Math.sin(3*angle+4*y);
    positions.setXYZ(i,x*spread,.38+Math.max(-.236,y*1.11),z*spread);
  }
  mass.computeVertexNormals();
  const core=new THREE.Mesh(mass,new THREE.MeshLambertMaterial({color:'#374832'}));
  const twigs=new THREE.Mesh(mergeGeometries(wood),new THREE.MeshLambertMaterial({color:'#604d36'}));
  for(const g of wood)g.dispose();
  const leaves=foliage.mesh();
  const near=new THREE.Group();near.add(twigs,leaves);
  const lod=new THREE.LOD();lod.addLevel(near,0);lod.addLevel(new THREE.Group(),38,.10);
  crown.add(core,lod);
  crown.scale.set(1.07,1.72,1.04);
  return crown;
}

// Loose paired leaves on arching branches, instanced along the café frontage.
export function addPottedShrubs(group, sites, { branches=148, scale=1, green=false, name='Pier 23 café shrubs' } = {}) {
  if(!sites.length)return;
  const positions=[],uvs=[],colors=[],indices=[],twigs=[];
  let seed=23;
  const random=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  // Each tapered leaf has a raised midrib, a turned tip and one of four
  // variegated leaf samples from the CC0 Pier 23 photograph.
  function addLeaf(base,axis,width,sample,brightness){
    const side=new THREE.Vector3().crossVectors(axis,up).normalize();
    const start=positions.length/3;
    function vertex(t,span,hand){
      const point=base.clone().addScaledVector(axis,t).addScaledVector(side,span*width*hand);
      point.y+=width*(1.3*Math.sin(t*Math.PI)-.74*t*t+(hand===0?.18*span:0));
      positions.push(point.x,point.y,point.z);
      uvs.push((sample+.5+hand*.47)/4,.02+.96*t);
      colors.push(brightness,brightness,brightness);
    }
    vertex(0,0,0);
    for(const [t,span] of [[.37,1],[.71,.79]])for(const hand of [-1,0,1])vertex(t,span,hand);
    vertex(1,0,0);
    for(const n of [0,2,1,0,3,2,1,2,4,2,5,4,2,3,5,3,6,5,4,5,7,5,6,7])indices.push(start+n);
  }
  for(let i=0;i<branches;i++){
    const angle=i*2.39996+random()*.55,outward=radial(angle),across=radial(angle+Math.PI/2);
    const spread=Math.sqrt(random()),reach=.06+.40*spread,lift=.17+.50*(1-spread)+.27*random();
    const curl=(random()-.5)*.23,drop=.02+.54*spread*random();
    const root=outward.clone().multiplyScalar(random()*.16);
    const point=t=>root.clone().addScaledVector(outward,reach*t).addScaledVector(across,curl*t*t)
      .addScaledVector(up,lift*Math.sin(t*1.84)-drop*t*t);
    let last=point(0);
    const warm=random()>.64;
    for(let j=1;j<=7;j++){
      const t=j/7,at=point(t);
      if(j===2 || j===4 || j===7){
        twigs.push(stem(last,at,.0038*(1-t*.6),.69,3,true));last=at;
      }
      for(const hand of [-1,1]){
        const axis=outward.clone().multiplyScalar(.038+.045*random())
          .addScaledVector(across,hand*(.038+.040*random()));
        axis.y=.034+.077*(1-spread)-.077*t+.030*random();
        const sample=green ? (random()<.81 ? 1 : 2) : warm && t>.67 ? 0 : 1+Math.floor(random()*3);
        addLeaf(at,axis,.014+.012*random(),sample,.47+.43*t+.10*random());
      }
    }
  }
  const foliage=new THREE.BufferGeometry();
  foliage.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  foliage.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  foliage.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  foliage.setIndex(indices);
  foliage.computeVertexNormals();
  const map=new THREE.TextureLoader().load(new URL('./textures/pier-23-leaves.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  const parts=[[foliage,new THREE.MeshLambertMaterial({map,color:green ? 0xa1b079 : 0xffffff,vertexColors:true,side:THREE.DoubleSide})],
    [mergeGeometries(twigs),new THREE.MeshLambertMaterial({color:'#61513c'})]];
  const detail=new THREE.Group(),distanceModel=new THREE.Group(),lod=new THREE.LOD();
  const center=new THREE.Vector3();
  for(const site of sites)center.add(new THREE.Vector3(...site));
  center.divideScalar(sites.length);
  lod.position.copy(center);
  function place(geometry,material,parent){
    const instances=new THREE.InstancedMesh(geometry,material,sites.length);
    const pose=new THREE.Object3D();
    sites.forEach(([x,y,z],i)=>{
      pose.position.set(x,y,z).sub(center);
      pose.rotation.y=2.4*i;
      pose.scale.setScalar(scale*(i<2 ? 1.12 : .84+.12*Math.sin(i*4.1)));
      pose.updateMatrix();instances.setMatrixAt(i,pose.matrix);
    });
    instances.name='Potted broadleaf shrubs';parent.add(instances);
  }
  for(const [geometry,material] of parts)place(geometry,material,detail);
  // Two orthogonal renders of the detailed plant replace the leaves and
  // twigs beyond the façade. Both are normalised to the prototype's scale.
  const cards=[0,1].map(i=>{
    const g=new THREE.PlaneGeometry(1.99,1.99);
    const uv=g.getAttribute('uv');
    for(let j=0;j<uv.count;j++)uv.setX(j,.5*(uv.getX(j)+i));
    return g.rotateY(i*Math.PI/2).translate(0,.304,0);
  });
  const silhouette=new THREE.TextureLoader().load(new URL('./textures/pier-23-shrubs.webp',import.meta.url).href);
  silhouette.colorSpace=THREE.SRGBColorSpace;
  place(mergeGeometries(cards),new THREE.MeshBasicMaterial({map:silhouette,color:green ? 0x809560 : 0xffffff,alphaTest:.37,
    alphaToCoverage:true,side:THREE.DoubleSide}),distanceModel);
  lod.name=name;
  lod.addLevel(detail,0);lod.addLevel(distanceModel,34,.12);group.add(lod);
}

function fern(origin, radius, random, foliage, underplanting) {
  const tint = new THREE.Color();
  for (let n=0;n<39;n++) {
    const a = n*2.39996+random()*.28;
    const dir=radial(a), across=radial(a+Math.PI/2);
    const outer = n%4!==0;
    const spread = (underplanting ? .76 : 1)*radius*(outer ? 1.04+.44*random() : .29+.50*random());
    const lift = outer ? .23+.13*random() : .30+.18*random();
    const drop = outer ? (.11+.24*random())*(underplanting ? .46 : 1) : -.10;
    const bend = (random()-.5)*.28;
    const rootOffset=radius*(.09+random()*.40);
    const point = t => origin.clone().addScaledVector(dir,rootOffset+t*spread*.87)
      .addScaledVector(across,bend*t*t).addScaledVector(up,(underplanting ? 2.0 : 4.0)*lift*t*(1-t)-drop*t*t);
    const points = [point(0)];
    const light=.22+random()*.19;
    for(let j=1;j<=14;j++) {
      const t=j/14, at=point(t);
      points.push(at);
      const length=.014+.126*Math.sin(Math.PI*t)**.78*(outer?1:.71);
      for(const hand of [-1,1]) {
        const axis=across.clone().multiplyScalar(hand*length).addScaledVector(dir,length*.37);
        axis.y=length*(.16-.87*t+.20*random());
        tint.setHSL(.216+.035*random(),(underplanting ? .27 : .40)+.14*random(),light+.065*random(),THREE.SRGBColorSpace);
        foliage.leaf(at,axis,length*.19,tint);
        // Serrated pinnae on the spilling fronds have several smaller lobes.
        if(outer && j<13) {
          for (const fraction of [.28,.53,.74]) {
            const join=at.clone().addScaledVector(axis,fraction);
            for(const edge of [-1,1]) {
              const lobe=axis.clone().multiplyScalar(.25)
                .addScaledVector(dir,edge*length*(.25-.13*fraction));
              foliage.leaf(join,lobe,length*.09,tint);
            }
          }
        }
      }
    }
    foliage.frondStem(points,across);
  }
}

// The fern beside the right-hand pier shares its pot with broad leaves and
// compact trailing sprays. They hang in clumps over the street-facing lip.
function trailingSprays(origin,radius,random,foliage) {
  const tint=new THREE.Color();
  // Angles are measured around the pot. Leave stripes of charcoal showing
  // between the long centre cascade and the wider one spilling down its right.
  const clumps = [
    { angle:.60, width:.11, fall:.22 }, { angle:1.05, width:.21, fall:.41 },
    { angle:1.92, width:.125, fall:.335 }, { angle:2.82, width:.13, fall:.23 },
    { angle:3.54, width:.11, fall:.15 },
  ];
  for (const {angle,width,fall} of clumps) {
    const dir=radial(angle), tangent=radial(angle+Math.PI/2);
    for (let strand=0;strand<6;strand++) {
      const offset=((strand+.4*random())/5.4-.5)*width;
      const drop=fall*(.89-.21*Math.abs(offset)/(width*.5)+.07*random());
      const points=[origin.clone().addScaledVector(dir,radius*.39).addScaledVector(tangent,offset)];
      for (let j=0;j<13;j++) {
        const t=j/12;
        // Sweep out past the widest part of the pot before turning down.
        const reach=radius*(.50+.61*Math.sin(Math.min(t/.51,1)*Math.PI/2))+.015*Math.sin(6*t+strand);
        const at=origin.clone().addScaledVector(dir,reach)
          .addScaledVector(tangent,offset*(1-.44*t)+.014*Math.sin(4*t+strand))
          .addScaledVector(up,.19+.065*Math.sin(t*Math.PI)-drop*t**1.35);
        points.push(at);
        for (const hand of [-1,1]) {
          const length=(.042+.025*random())*(1-.18*t);
          const direction=dir.clone().multiplyScalar(.63).addScaledVector(tangent,hand*.77);
          const across=new THREE.Vector3(-direction.z,0,direction.x);
          tint.setHSL(.222+.041*random(),.22+.13*random(),.28+.28*random()-.035*t,THREE.SRGBColorSpace);
          const curl=.25*Math.sin(j*1.82+strand*3.4+hand);
          foliage.trailingLeaf(at,direction,across,length,length*.40,.34-1.12*t+curl,tint);
        }
      }
      foliage.frondStem(points,tangent);
    }
  }
  for(let j=0;j<20;j++) {
    const dir=radial(2.4+.94*Math.sin(2.4*j));
    const reach=.19+random()*.17, lift=.23+random()*.115;
    const root=origin.clone().addScaledVector(dir,.09);
    const middle=root.clone().addScaledVector(dir,.07).addScaledVector(up,lift*.62);
    const base=origin.clone().addScaledVector(dir,reach).addScaledVector(up,lift);
    foliage.frondStem([root,middle,base],radial(2.4+.94*Math.sin(2.4*j)+Math.PI/2));
    tint.setHSL(.224,.17,.46+random()*.14,THREE.SRGBColorSpace);
    for(const angle of [-.63,0,.63]) {
      const blade=dir.clone().applyAxisAngle(up,angle).multiplyScalar(.108+.065*random());
      blade.y=.043-random()*.087;
      foliage.veinedLeaf(base,blade,.039,tint);
    }
  }
}

// The low bowls read widest below the shoulder. The tall urns taper over
// a longer run. Both profiles share the same recessed foot and rolled lip.
// Section sizes are estimated from IMG_0208 relative to the existing diameters.
function potShell({x,z,radius,height,fern},foot) {
  const body=fern
    ? [[.71,.065],[.82,.135],[.92,.25],[.98,.39],[1,.51],[.99,.63],[.95,.76],[.87,.885]]
    : [[.68,.065],[.78,.143],[.88,.25],[.96,.38],[1,.52],[.995,.64],[.958,.76],[.883,.88]];
  const profile=[
    [.49,0],[.53,0],[.54,.011],[.54,.021],[.595,.023],[.62,.031],...body,
    [.815,.963],[.804,.986],[.795,.997],[.785,1],[.755,1],[.742,.993],[.739,.985],[.754,.915],
  ];
  const shell=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r*radius,h*height)),48);
  const {uv}=shell.attributes,shade=[];
  for(let i=0;i<uv.count;i++){
    const row=i%profile.length,h=profile[row][1];
    // Preserve the vertical scale of the glaze over the closely spaced bevels.
    uv.setXY(i,uv.getX(i)+x*.37,h);
    const inside=row>=profile.length-3;
    const value=inside ? .20 : .13+.87*THREE.MathUtils.smoothstep(h,.015,.29);
    shade.push(value,value,value);
  }
  shell.setAttribute('color',new THREE.Float32BufferAttribute(shade,3));
  return shell.translate(x,foot,z);
}

// Tight occlusion under the foot, then a soft penumbra toward the glazing.
// Only the right-hand pair has the irregular watering marks in the photo.
function contactPatch({x,z,radius,trailing,waterMark}) {
  const positions=[], colors=[], indices=[];
  const damp=trailing||waterMark;
  const rings=[[.43,.92],[.54,.94],[.62,.80],[.73,.56],[.93,.25],[1.14,.09],[1.48,0]];
  const segments=48;
  for(const [ring,[r,alpha]] of rings.entries()){
    for(let j=0;j<segments;j++){
      const angle=j*2*Math.PI/segments;
      const fade=THREE.MathUtils.smoothstep(r,.54,1.45);
      const ripple=damp ? .10*Math.sin(5*angle+x)+.07*Math.cos(9*angle-z) : 0;
      const reach=radius*r*(1+ripple*fade);
      positions.push(x+reach*Math.cos(angle)+.064*fade,.006,z+reach*Math.sin(angle)-.108*fade);
      colors.push(.027,.019,.013,alpha*(1+fade*(damp ? .65+ripple : 0)));
      if(ring){
        const n=ring*segments+j,next=ring*segments+(j+1)%segments;
        indices.push(n-segments,n,next,next,next-segments,n-segments);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));
  g.setIndex(indices);
  return g;
}

export function addEntrancePlanters(group,colliders,environment,random) {
  const vessels=[], soil=[], cores=[], wood=[], patches=[];
  const foliage=new Foliage();
  const arrangement=new THREE.Group();
  arrangement.name='Spear sidewalk planters';
  group.add(arrangement);
  for(const pot of pots) {
    const {x,z,radius,height}=pot;
    const foot=.003;
    patches.push(contactPatch(pot));
    vessels.push(potShell(pot,foot));
    soil.push(new THREE.CircleGeometry(.75*radius,32).rotateX(-Math.PI/2).translate(x,foot+.93*height,z));
    const plant = new THREE.Vector3(x,foot+height*.93,z);
    if(pot.fern) fern(plant,radius,random,foliage,pot.trailing);
    else shrub(plant,radius,random,foliage,wood,cores,1250,true);
    if(pot.trailing) trailingSprays(plant,radius,random,foliage);
    colliders.push({minX:x-radius,maxX:x+radius,minZ:z-radius,maxZ:z+radius,top:height,name:'sidewalk planter'});
  }

  function batch(parts,material) {
    const g=mergeGeometries(parts);
    arrangement.add(new THREE.Mesh(g,material));
    for (const part of parts) part.dispose();
  }
  // Narrow reflected streaks sit over a broader charcoal satin highlight.
  // Both lobes follow the street environment as the viewer passes the pots.
  const glaze=new THREE.TextureLoader().load(new URL('./textures/spear-pot-glaze.webp',import.meta.url).href);
  glaze.wrapS=THREE.RepeatWrapping;
  const ceramic=new THREE.MeshPhysicalMaterial({color:'#595959',metalness:.56,vertexColors:true,
    roughness:.36,roughnessMap:glaze,clearcoat:.78,clearcoatRoughness:.22,clearcoatRoughnessMap:glaze,
    envMap:environment,envMapIntensity:1.38});
  ceramic.onBeforeCompile=shader=>{
    // The broad street environment misses the thin high windows reflected
    // in IMG_0208. Their estimated directions stay fixed as the eye moves.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec2 streak=(ray.xy-vec2(.09,.43))*vec2(7.,4.5);
      vec2 glint=(ray.xy-vec2(.29,.32))*vec2(19.,22.);
      float sky=smoothstep(.4,.75,ray.z);
      outgoingLight+=sky*(vec3(.44,.50,.59)*exp(-dot(streak,streak))
                         +vec3(.67,.56,.39)*exp(-dot(glint,glint)));
      // Occlude the clearcoat too, especially where the foot meets stone.
      outgoingLight*=vColor.r;
      #include <opaque_fragment>`);
  };
  batch(vessels,ceramic);
  batch(soil,new THREE.MeshLambertMaterial({color:'#352d23'}));
  batch(cores,new THREE.MeshLambertMaterial({vertexColors:true}));
  batch(wood,new THREE.MeshLambertMaterial({color:'#514634'}));
  arrangement.add(foliage.mesh());
  for(const mesh of arrangement.children) mesh.castShadow=mesh.receiveShadow=true;
  batch(patches,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide}));
}
