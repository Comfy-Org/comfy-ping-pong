// K-Dock float centre lines from OpenStreetMap contributors, ways 1082558323
// and 1103154692–733. Freeboard, animal sizes and occupancy are estimates.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {finishPierTimber,turned} from './WaterfrontFixtures.js';
import {facadeLettering} from './FacadeLettering.js';
import floats from './Pier39KDockPlan.json';

function seaLion(raised){
  // Profile sections are [distance from hips, centre height, breadth, depth].
  const neck=raised ? [[.35,.47,.28,.34],[.47,.71,.22,.27],[.54,.89,.19,.20],
    [.65,.96,.16,.15],[.79,.96,.12,.095],[.87,.98,.055,.055]]
    : [[.36,.32,.28,.26],[.53,.30,.225,.20],[.70,.27,.18,.16],
      [.82,.27,.17,.14],[.95,.25,.12,.09],[1.04,.24,.055,.048]];
  const rings=[[-.90,.11,.025,.025],[-.74,.12,.13,.09],[-.59,.16,.22,.145],
    [-.39,.21,.29,.20],[-.12,.275,.33,.26],[.15,.32,.34,.30],...neck];
  const sides=16,positions=[],indices=[];
  for(const [x,y,w,h] of rings){
    for(let j=0;j<sides;j++){
      const a=j*2*Math.PI/sides;
      positions.push(x,Math.max(.015,y+h*Math.cos(a)),w*Math.sin(a));
    }
  }
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
    const a=(i-1)*sides+j,b=(i-1)*sides+(j+1)%sides;
    indices.push(a,b,a+sides,b,b+sides,a+sides);
  }
  for(let j=1;j<sides-1;j++){
    const last=(rings.length-1)*sides;
    indices.push(0,j+1,j,last,last+j,last+j+1);
  }
  const torso=new THREE.BufferGeometry();
  torso.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  torso.setIndex(indices);torso.computeVertexNormals();
  const pieces=[torso];
  function oval(x,y,z,length,height,width,yaw,tint){
    const geo=new THREE.SphereGeometry(1,10,8);
    geo.deleteAttribute('uv');
    geo.scale(length,height,width).rotateY(yaw).translate(x,y,z);
    const color=new THREE.Color(tint),colors=[];
    for(let i=0;i<geo.attributes.position.count;i++)colors.push(color.r,color.g,color.b);
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    pieces.push(geo);
  }
  const colors=[];
  const underside=new THREE.Color('#7e756d'),back=new THREE.Color('#f9f5ec'),coat=new THREE.Color();
  for(let i=0;i<rings.length;i++){
    for(let j=0;j<sides;j++){
      const around=Math.cos(j*2*Math.PI/sides);
      coat.copy(underside).lerp(back,.48+.42*around+.065*Math.sin(2.4*i+1.9*j));
      colors.push(coat.r,coat.g,coat.b);
    }
  }
  torso.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  for(const side of [-1,1]){
    oval(-.83,.065,side*.11,.28,.052,.086,side*.38,'#a1968c');
    oval(.14,.135,side*.275,.15,.10,.108,side*.35,'#cebeaf');
    oval(.015,.078,side*.385,.255,.054,.093,side*.64,'#a79989');
    oval(-.17,.04,side*.475,.155,.032,.078,side*.28,'#91877e');
    oval(raised ? .797 : .965,raised ? .941 : .217,side*.061,.095,.062,.067,0,'#e8d5b8');
    oval(raised ? .55 : .72,raised ? .94 : .32,side*(raised ? .171 : .163),.046,.031,.019,0,'#b1a18f');
    oval(raised ? .68 : .84,raised ? 1.005 : .32,side*(raised ? .145 : .142),.018,.021,.013,0,'#33291f');
  }
  oval(raised ? .863 : 1.04,raised ? .988 : .247,0,.036,.038,.053,0,'#4d4033');
  const shape=mergeGeometries(pieces);
  pieces.forEach(part=>part.dispose());
  return shape;
}

export function buildKDock(parent,batch,wall,point,front,solid){
  const freeboard=-1.80,edge=solid('#776857'),board=solid('#afa89b'),rubber=solid('#42494a');
  const stripe=solid('#716e62'),signboard=solid('#eee8d6'),post=solid('#8f7f66');
  finishPierTimber(front,edge,board,stripe,post);
  const poses=[[],[]];
  let seed=39117;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [a,b,c,d] of floats){
    const raft=wall(point(a,b),point(c,d));
    const halfWidth=1.46;
    raft.box(rubber,0,raft.length,-2.32,-1.98,-halfWidth,halfWidth);
    raft.box(edge,0,raft.length,-2.05,freeboard-.056,-halfWidth,halfWidth);
    const count=35,step=raft.length/count;
    for(let i=0;i<count;i++){
      const plank=(i===4||i===5||i===29||i===30)?stripe:board;
      raft.box(plank,i*step+.005,(i+1)*step-.005,freeboard-.063,freeboard,-halfWidth+.035,halfWidth-.035);
    }
    // Groups share a float but leave nearby floats empty, as in the viewing-deck photos.
    // Float 1103154711 carries the photo-referenced sign.
    if(a===118.10 && b===-52.44){
      for(const u of [1.63,4.55])for(const v of [-.68,.68]){
        raft.box(post,u-.05,u+.05,freeboard,freeboard+1.58,v-.05,v+.05);
      }
      raft.box(signboard,1.55,4.63,freeboard+1.07,freeboard+1.64,-.72,.75);
      facadeLettering(parent,raft,'PIER 39',3.09,freeboard+1.36,.759,2.94,.57,'#28476e');
      continue;
    }
    const occupancy=random();
    for(let j=0;j<8;j++){
      if(random()>occupancy*1.12-.12)continue;
      const u=.9+Math.floor(j/2)*1.45+(random()-.5)*.43;
      const v=((j%2)-.5)*1.25+(random()-.5)*.37;
      const [x,y,z]=raft.point(u,freeboard,v);
      poses[Number(random()<.28)].push({x,y,z,
        yaw:-Math.atan2(raft.tz,raft.tx)+(random()>.5?Math.PI:0)+(random()-.5)*2.1,
        scale:.65+random()*.52,tint:random()});
    }
  }
  // Soft contact under each animal keeps raised flippers distinct from the deck.
  const stamp=document.createElement('canvas');stamp.width=stamp.height=64;
  const ctx=stamp.getContext('2d'),fade=ctx.createRadialGradient(32,32,2,32,32,31);
  fade.addColorStop(0,'rgba(27,21,15,.62)');fade.addColorStop(.58,'rgba(27,21,15,.38)');fade.addColorStop(1,'rgba(27,21,15,0)');
  ctx.fillStyle=fade;ctx.fillRect(0,0,64,64);
  const shadows=new THREE.InstancedMesh(new THREE.PlaneGeometry(1.95,.78).rotateX(-Math.PI/2),
    new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(stamp),transparent:true,depthWrite:false}),poses[0].length+poses[1].length);
  let shadowIndex=0;
  const fur=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.64});
  for(const [pose,sites] of poses.entries()){
    const animals=new THREE.InstancedMesh(seaLion(Boolean(pose)),fur,sites.length);
    animals.name=pose?'K-Dock sea lions · upright':'K-Dock sea lions · resting';
    const obj=new THREE.Object3D(),color=new THREE.Color(),dark=new THREE.Color('#51463c'),light=new THREE.Color('#bc9570');
    sites.forEach(({x,y,z,yaw,scale,tint},index)=>{
      obj.position.set(x,y,z);obj.rotation.y=yaw;obj.scale.setScalar(scale);obj.updateMatrix();
      animals.setMatrixAt(index,obj.matrix);animals.setColorAt(index,color.copy(dark).lerp(light,tint*tint));
      obj.position.y+=.007;obj.updateMatrix();shadows.setMatrixAt(shadowIndex++,obj.matrix);
    });
    parent.add(animals);
  }
  parent.add(shadows);
  // The far edge of the basin is wharf 32648495. The pile spacing and
  // crosshead are estimated from photographs taken across the floats.
  const outer=wall(point(8.38,-120.68),point(156.95,-145.88));
  outer.box(edge,0,outer.length,-.32,.04,-1.30,1.30);
  for(let along=1;along<outer.length;along+=3.7){
    for(const offset of [-.85,.85]){
      const [x,,z]=outer.point(along,0,offset);
      turned(batch,post,x,z,[[-2.45,.19],[-.24,.18]],10);
    }
  }
  // The West Marina floating breakwater (OSM 23605140) closes the corner
  // across the K-Dock view. A low concrete face sits in front of its piles.
  const breakwater=wall(point(156.95,-145.88),point(180.01,-21.02));
  const concrete=solid('#aaa99b');
  breakwater.box(concrete,0,breakwater.length,-2.27,-1.30,-1.08,1.08);
  for(let along=1;along<breakwater.length;along+=4.8){
    const [x,,z]=breakwater.point(along,0,.98);
    turned(batch,post,x,z,[[-2.45,.18],[-1.14,.16]],10);
  }
  for(const [u,d] of [[110,-49],[125,-48],[139,-47]]){
    const [x,z]=point(u,d);
    turned(batch,edge,x,z,[[-2.55,.21],[.45,.18],[.50,.17]],12);
  }
}
