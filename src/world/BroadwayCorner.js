// NorthPark at Broadway. Simplified OSM 941869555, retaining the chamfer
// and the two steps along the Embarcadero. JLL's campus aerial and the
// First Office Hub street elevation guide the upper wings. Storey heights,
// terrace depths and arch spacing are estimates. This is an exterior only.
import * as THREE from 'three';
import { pierPoint as xy, reflectionBox } from './PierOne.js';
import { CurtainWallGlazing } from './CurtainWallGlazing.js';

const podium=[[-239.03,-79.81],[-271.77,-62.92],[-272.76,-64.81],[-295.03,-53.32],[-296.64,-56.34],
  [-312.35,-48.19],[-316.99,-50.1],[-351.48,-116.82],[-277.93,-155]];

export function broadwayBrick(solid,axis){
  const tile=document.createElement('canvas');
  tile.width=512;tile.height=256;
  const ctx=tile.getContext('2d');
  ctx.fillStyle='#aa8574';ctx.fillRect(0,0,512,256);
  for(let row=0;row<16;row++){
    for(let col=-1;col<12;col++){
      const x=(col+.5*(row%2))*512/12,y=row*16;
      const tone=Math.round(12*Math.sin((col+12)%12*23.51+row*34.42));
      ctx.fillStyle=`rgb(${156+tone},${80+tone},${55+tone})`;
      ctx.fillRect(x+.7,y+.8,41.3,14.6);
      ctx.fillStyle='rgba(70,33,24,.3)';ctx.fillRect(x+.7,y+14,41.3,1.4);
    }
  }
  const map=new THREE.CanvasTexture(tile);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1/2.52,1/1.216);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  const brick=solid('#ffffff');
  brick.map=brick.emissiveMap=map;
  brick.emissive.set('#777d8a');
  brick.userData={wallTiling:true,wallBasis:[axis.tx-axis.tz,axis.tz+axis.tx]};
  return brick;
}

export function buildBroadwayCorner(batch,wall,solid,parent,opposite){
  const ring=podium.map(xy);
  const sides=ring.map((p,i)=>wall(p,ring[(i+1)%ring.length]));
  const brick=broadwayBrick(solid,sides[0]);
  const blue=solid('#2b4556',.45),frame=solid('#242326'),lintel=solid('#c4b49d'),roof=solid('#776b62');
  const glass=new CurtainWallGlazing([reflectionBox(opposite,10.8)],{steelSash:true,waterLevel:-2.2});

  function lights(w,a,b,y,h,d,n,tint){
    w.panel(frame,a,b,y,h,d);
    glass.addPanel(w,[a+.07,b-.07],[y+.08,h-.08],{
      depth:d+.04,columns:[0,n],rows:[0,1],filter:tint,
    });
    for(let i=1;i<n;i++){
      const x=a+(b-a)*i/n;
      w.box(frame,x-.035,x+.035,y,h,d+.03,d+.095);
    }
  }

  // Extrude a segmental arch and its soffit above recessed glass.
  function arch(w,a,b,spring,rise,top,d,depth){
    const point=(i,z)=>{
      const t=i/10,x=2*t-1;
      return w.point(a+t*(b-a),spring+rise*Math.sqrt(Math.max(0,1-x*x)),z);
    };
    for(let i=0;i<10;i++){
      const p=point(i,d),q=point(i+1,d);
      batch.quad(brick,p,q,[q[0],top,q[2]],[p[0],top,p[2]]);
      batch.quad(brick,p,point(i,d-depth),point(i+1,d-depth),q);
    }
  }

  function arcade(w,count){
    const span=w.length/count;
    w.box(lintel,0,w.length,3.84,4,-1.58,.04);
    w.box(brick,0,w.length,4,4.88,-.45,0);
    w.box(lintel,0,w.length,7.78,7.91,-.44,.055);
    for(let i=0;i<count;i++){
      const a=i*span,b=a+span,mid=(a+b)/2;
      w.box(brick,a,a+.66,-.12,3.84,-1.34,0);
      lights(w,a+.66,b,.06,3.84,-1.16,4,[.36,.39,.42]);
      w.box(frame,a+.66,b,2.86,2.96,-1.15,-1);
      for(const x of [a,mid]){
        const l=x+.31,r=x+span/2-.31;
        w.box(brick,x,l,4.87,7.79,-.47,0);
        w.box(brick,r,x+span/2,4.87,7.79,-.47,0);
        lights(w,l,r,4.87,7.73,-.37,1,[.63,.63,.59]);
        arch(w,l,r,6.6,.58,7.8,0,.35);
      }
    }
    w.box(brick,w.length-.59,w.length,-.12,3.84,-1.32,.02);
  }

  // The stacked projecting bays alternate with open, set-back terraces.
  // Each third bay has a tall pierced parapet above the roof garden.
  function wing(w,count){
    const span=w.length/count;
    w.box(brick,.08,w.length-.08,7.88,14.04,-9.7,-1.64);
    w.box(roof,.04,w.length-.04,14.04,14.24,-9.77,-1.57);
    for(let i=0;i<count;i++){
      const a=span*i,b=a+span,mid=(a+b)/2;
      if(i%3===0){
        w.box(brick,a,b,7.9,8.68,-1.69,.08);
        w.box(blue,a,b,8.68,8.78,-.04,.12);
        lights(w,a+.32,b-.31,8.42,11.2,-1.48,3,[1.16,1.04,.9]);
        lights(w,a+.32,b-.31,11.42,13.92,-1.48,3,[.96,1.08,1.19]);
        w.box(brick,b-.86,b,7.9,16.3,-1.75,-.02);
        w.box(blue,b-.88,b+.02,16.3,16.68,-1.77,0);
        const p=(x,y,z)=>w.point(x,y,z);
        batch.quad(roof,p(a,10.77,-.35),p(b-.86,10.77,-.35),p(b-.86,11.56,-1.55),p(a,11.56,-1.55));
        arch(w,a+.32,b-.86,12.39,1.34,14.18,-1.26,.21);
        continue;
      }
      const end=i%3===1 ? 14.45 : 13.95;
      w.box(brick,a,b,7.91,end,-1.72,-.56);
      for(const y of [8.46,11.63]){
        lights(w,a+.28,mid-.22,y,y+1.96,-.47,2,[.98,1.12,1.28]);
        w.box(blue,a+.22,mid-.16,y-.38,y,-.62,-.1);
        w.box(brick,mid,b-.28,y-.55,y+2.27,-.65,.19);
        lights(w,mid+.12,b-.4,y,y+1.96,.2,3,[1.29,1.29,1.2]);
      }
      w.box(blue,a,b,end,end+.13,-1.76,-.48);
      if(i%3===1){
        const l=mid-1.42,r=mid+1.42;
        for(const x of [l-.48,r])w.box(brick,x,x+.48,end,16.28,-1.15,-.35);
        arch(w,l,r,end,1.46,16.28,-.35,.8);
        w.box(brick,l-.48,r+.48,16.27,16.41,-1.15,-.35);
        w.box(blue,l,r,end+.27,end+.36,-.71,-.62);
      }
    }
  }

  // The exposed end of each wing turns back over the arcade with a
  // projecting oriel and a short pitched roof behind the brick gable.
  function gable(side,reverse=false){
    const point=d=>{const [x,,z]=side.point(reverse?side.length-.08:.08,0,d);return [x,z];};
    const w=reverse ? wall(point(-1.64),point(-9.7)) : wall(point(-9.7),point(-1.64));
    const peak=w.length*.56;
    for(const d of [0,-5.1])
      batch.triangle(brick,w.point(0,14,d),w.point(peak,15.46,d),w.point(w.length,14,d));
    for(const end of [0,w.length])
      batch.quad(roof,w.point(end,14.17,.09),w.point(peak,15.5,.09),
        w.point(peak,15.5,-5.2),w.point(end,14.17,-5.2));
    for(const a of [.62,5.14]){
      w.box(brick,a,a+2.23,8.33,10.85,0,.58);
      w.box(lintel,a,a+2.23,8.24,8.34,0,.6);
      lights(w,a+.12,a+2.11,8.93,10.78,.59,2,[1.35,1.35,1.24]);
      lights(w,a+.17,a+2.06,11.64,13.47,.07,2,[1.34,1.2,1.09]);
      batch.quad(roof,w.point(a,10.84,.64),w.point(a+2.23,10.84,.64),
        w.point(a+2.23,11.37,.02),w.point(a,11.37,.02));
    }
    w.box(brick,3.62,4.34,8.03,15.7,0,.35);
    w.box(blue,3.59,4.37,15.7,16,-.18,.39);
  }

  batch.floor(roof,ring,7.9);
  batch.floor(lintel,ring,.056);
  for(const [i,w] of sides.entries()){
    if(i>=7 || w.length<4){
      w.box(brick,0,w.length,-1,7.91,-.35,0);
      continue;
    }
    arcade(w,Math.round(w.length/6.3));
  }
  // Keep the upper floors back from the clipped corner, leaving the
  // break in the roof between the Broadway and bay-facing wings.
  wing(sides[0],6);
  wing(sides[2],4);
  wing(sides[6],12);
  for(const index of [0,2,6])gable(sides[index]);
  gable(sides[2],true);
  frontageTrees(parent);
  glass.finish(parent,'Broadway corner glazing');
}

// Crown heights and the gaps between groups are estimates from the
// campus aerial. Keep trunks on the landscaped side of the west walk.
function frontageTrees(parent){
  const crowns=[[-329,-52.4,7.4],[-334,-55,8.4],[-322,-53,6.7],[-303,-50.4,5.8],
    [-291,-51.6,6.7],[-284,-52,7.8],[-277,-51,6.1],[-269,-51,7.7],
    [-363,-51.5,7.8],[-368,-50,6.1]];
  const map=new THREE.TextureLoader().load(new URL('./textures/telegraph-canopy.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshBasicMaterial({map,alphaTest:.33,side:THREE.DoubleSide});
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute([
    -.5,0,0, .5,0,0, .5,1,0, -.5,1,0, 0,0,-.5, 0,0,.5, 0,1,.5, 0,1,-.5,
  ],3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute([
    0,0,.5,0,.5,1,0,1, .5,0,1,0,1,1,.5,1,
  ],2));
  geometry.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);
  const mesh=new THREE.InstancedMesh(geometry,material,crowns.length*2);
  crowns.forEach(([u,v,h],i)=>{
    const [x,z]=xy([u,v]);
    for(let j=0;j<2;j++){
      const matrix=new THREE.Matrix4().makeRotationY(i*2.4+j*.78);
      matrix.scale(new THREE.Vector3(h*1.14,h*(1-.07*j),h)).setPosition(x,-.24,z);
      mesh.setMatrixAt(i*2+j,matrix);
      mesh.setColorAt(i*2+j,new THREE.Color(1.43-.31*j,1.21-.24*j,.55));
    }
  });
  parent.add(mesh);
}
