import * as THREE from 'three';

// Dry fountain grass, green bunch grass, bronze strap leaves and groundcover.
// Colours describe foliage seen in the Port and SF Public Works photographs.
const species={
  straw:{colors:[0x76642b,0xb1903f,0xa08237,0xb5984c,0xc2aa69],height:.67,width:.013,radius:.62},
  green:{colors:[0x435524,0x6e8135,0x889440,0x78843f,0xa6a15e],height:.62,width:.015,radius:.50},
  bronze:{colors:[0x513c37,0x754536,0x8d503c,0xab7351,0x755f3e],height:.77,width:.033,radius:.48},
  silver:{colors:[0x69877b,0x92a798,0xa5b5a4,0x869e8d,0xb3beb0],height:.19,width:.025,radius:.12},
};
const names=Object.keys(species);
function randomStream(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
}

// Each ribbon bends out from its crown and rolls around the blade axis.
// The small groundcover plants share a single patch of rooted rosettes.
export function ornamentalGeometry(kind,seed=27){
  const rand=randomStream(seed),form=species[kind],vertices=[],colors=[],tint=new THREE.Color();
  const rosettes=kind==='silver'?25:1,blades=kind==='silver'?12:kind==='bronze'?68:118;
  const steps=kind==='silver'?2:3;
  for(let root=0;root<rosettes;root++){
    const angle=root*2.40,radius=rosettes===1?0:Math.sqrt(root/rosettes)*.41;
    const px=Math.cos(angle)*radius,pz=Math.sin(angle)*radius,fan=rand()*Math.PI;
    for(let j=0;j<blades;j++){
      const radial=Math.sqrt(rand()),a=kind==='bronze'?fan+j*Math.PI+(rand()-.5)*1.9:rand()*2*Math.PI;
      const c=Math.cos(a),s=Math.sin(a),reach=form.radius*(.17+.82*radial)*(.77+.37*rand());
      const height=form.height*(1.17-.37*radial)*(.62+.48*rand()),droop=.19+1.18*radial,twist=(rand()-.5)*.59;
      const width=form.width*(.64+rand()*.62),base=(kind==='silver'?.008:kind==='bronze'?.13:.22)*radial;
      tint.setHex(form.colors[Math.floor(rand()*form.colors.length)]);
      const brightness=.66+.36*rand();
      function vertex(t,side){
        const r=base+reach*t*t;
        const bend=twist*t;
        const w=width*(kind==='silver'?Math.sin(.11+2.96*t):1-t**1.7);
        vertices.push(px+r*c-w*side*(s+bend*c)+.050*t*t,
          height*(1-Math.pow(1-t,1.7)-droop*t*t*.74),pz+r*s+w*side*(c-bend*s));
        const light=(.33+.78*t**.62)*brightness*(side<0?.91:1);
        colors.push(tint.r*light,tint.g*light,tint.b*light);
      }
      for(let k=0;k<steps;k++){
        const a=k/steps,b=(k+1)/steps;
        vertex(a,-1);vertex(a,1);vertex(b,1);vertex(a,-1);vertex(b,1);vertex(b,-1);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeBoundingSphere();
  return geometry;
}

function cardGeometry(kind){
  const index=names.indexOf(kind),points=[],uv=[];
  for(const a of [0,Math.PI/2]){
    const dx=Math.cos(a)*.85,dz=Math.sin(a)*.85;
    for(const [s,h] of [[-1,0],[1,0],[1,1],[-1,0],[1,1],[-1,1]]){
      // Lean the crossed sprays so the distant canopy also has coverage
      // looking down from the terminal or an upper floor.
      points.push(s*dx+.54*(h-.40)*Math.sin(a),h*.99,s*dz-.54*(h-.40)*Math.cos(a));uv.push((index+(s+1)/2)/names.length,h);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  return geometry;
}

function inside(x,y,ring){
  let result=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>y)!==(d>y) && x<(c-a)*(y-b)/(d-b)+a)result=!result;
  }
  return result;
}

// Keep the same random samples for the rest of the plaza and both LODs.
// Only pull roots near a coping inward. Recheck the adjacent edge at bends.
function insetRoot(x,y,ring,margin){
  const start=[x,y];
  for(let pass=0;pass<2;pass++){
    let distance=margin,dx=0,dy=0;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const [a,b]=ring[j],u=ring[i][0]-a,v=ring[i][1]-b;
      const t=THREE.MathUtils.clamp(((x-a)*u+(y-b)*v)/(u*u+v*v),0,1);
      const rx=x-a-t*u,ry=y-b-t*v,r=Math.hypot(rx,ry);
      if(r<distance){distance=r;dx=rx;dy=ry;}
    }
    if(distance===margin || distance<1e-6)break;
    x+=dx*(margin/distance-1);
    y+=dy*(margin/distance-1);
  }
  return inside(x,y,ring)?[x,y]:start;
}

// Keep detail local to the player. Each 12 m group uses shared geometry
// nearby, then two textured cards per clump farther along the promenade.
export function buildOrnamentalBeds(parent,beds,project,height){
  const atlas=new THREE.TextureLoader().load(new URL('./textures/pier-27-planting.webp',import.meta.url).href);
  atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
  const blades=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide});
  const cards=new THREE.MeshBasicMaterial({map:atlas,alphaTest:.27,side:THREE.DoubleSide});
  const models=new Map();
  for(const name of names)models.set(name,[ornamentalGeometry(name),cardGeometry(name)]);
  const rand=randomStream(9163),dummy=new THREE.Object3D(),groups=new Map();
  for(const {ring,kind:baseKind,accent,spacing,inset=0,scale=1,height:soilHeight=height} of beds){
    const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]),maxX=Math.max(...xs),maxY=Math.max(...ys);
    for(let u=Math.min(...xs);u<maxX;u+=spacing)for(let v=Math.min(...ys);v<maxY;v+=spacing){
      const x=u+rand()*spacing*.83,y=v+rand()*spacing*.84;
      if(!inside(x,y,ring))continue;
      const kind=accent && Math.sin(x*.85+y*.41)+Math.cos(y*1.4)>1.05?accent:baseKind;
      const [wx,wz]=project(inset?insetRoot(x,y,ring,inset):[x,y]),size=scale*(kind==='silver'?.92+.40*rand():.71+.71*rand());
      const cellX=Math.floor(wx/12)*12+6,cellZ=Math.floor(wz/12)*12+6;
      const key=cellX+','+cellZ;
      if(!groups.has(key))groups.set(key,{cellX,cellZ,plants:new Map()});
      const plants=groups.get(key).plants;
      if(!plants.has(kind))plants.set(kind,[]);
      dummy.position.set(wx-cellX,soilHeight-height,wz-cellZ);dummy.rotation.y=6.28*rand();
      dummy.scale.set(size,size*(.84+.32*rand()),size*(.86+.26*rand()));
      dummy.updateMatrix();
      plants.get(kind).push(dummy.matrix.clone());
    }
  }
  for(const {cellX,cellZ,plants} of groups.values()){
    const lod=new THREE.LOD();
    lod.name='Pier 27 planted bed';lod.position.set(cellX,height,cellZ);
    for(const level of [0,1]){
      const group=new THREE.Group();
      for(const [kind,matrices] of plants){
        const mesh=new THREE.InstancedMesh(models.get(kind)[level],level===0?blades:cards,matrices.length);
        mesh.name=kind+' clumps';matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
        mesh.computeBoundingSphere();group.add(mesh);
      }
      lod.addLevel(group,level===0?0:26,.13);
    }
    parent.add(lod);
  }
}
