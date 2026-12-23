// Pier 15's lagoon terrace, viewed from the observatory and the Fog Bridge.
// Picket spacing, mast heights and bracket dimensions are estimated from the
// EHDD / Bruce Damonte views. The dark banners follow the 2025 Pier 17 aerial.
import * as THREE from 'three';
import { pierPoint } from './PierOne.js';

// Centres sit about 45 cm inside the surveyed edge of the terrace.
export const terraceLampSites=[[-595.41,239],[-592.36,209.7],[-588.20,179]];

// A player cannot fit between the flared plinth and the waterside railing.
// Include that gap in each obstacle so collision resolution leads onto the deck.
export function addTerraceLampColliders(colliders){
  for(const [u,v] of terraceLampSites){
    const [x,z]=pierPoint([u,v]), [railX,railZ]=pierPoint([u-.45,v]);
    colliders.push({name:'Lagoon terrace lamp',
      minX:Math.min(railX,x-.19),maxX:Math.max(railX,x+.19),
      minZ:Math.min(railZ,z-.19),maxZ:Math.max(railZ,z+.19)});
  }
}

export function buildTerraceRail(batch,parent,solid,runs){
  const blades=solid('#929689',.58), channel=solid('#a2a59b',.54);
  const cap=solid('#daddd2',.43), splice=solid('#666e66',.58);
  const placements=[];
  // One nominal 1.8 m bay. The end bays shorten slightly to meet the
  // surveyed corners, with a thin joint between adjacent cap sections.
  const bay=1.8;
  for(const w of runs){
    const count=Math.ceil(w.length/bay), pitch=w.length/count;
    for(let i=0;i<count;i++){
      const [x,,z]=w.point(i*pitch,0,0);
      const transform=new THREE.Matrix4().makeRotationY(-Math.atan2(w.tz,w.tx));
      transform.scale(new THREE.Vector3(pitch/bay,1,1));
      placements.push(transform.setPosition(x,0,z));
    }
  }
  batch.instanceFixture(parent,'Lagoon terrace railing',placements,(parts,w)=>{
    w.box(channel,0,bay,.095,.149,-.038,.038);
    w.box(channel,0,bay,1.058,1.10,-.04,.04);
    w.box(channel,.005,.056,.055,1.105,-.052,.052);
    for(let i=1;i<20;i++){
      const x=i*bay/20;
      w.box(blades,x-.015,x+.015,.148,1.059,-.035,.035);
    }
    w.box(splice,0,bay,1.094,1.124,-.060,.060);
    // The pale cap has a flat hand surface and folded, sloping shoulders.
    const rim=[[-.082,1.104],[-.082,1.140],[-.059,1.156],[.059,1.156],
      [.082,1.140],[.082,1.104],[-.082,1.104]];
    for(let i=1;i<rim.length;i++){
      const [d,h]=rim[i-1],[e,k]=rim[i];
      parts.quad(cap,w.point(.008,h,d),w.point(bay-.008,h,d),
        w.point(bay-.008,k,e),w.point(.008,k,e));
    }
  });
}

function bannerFabric(){
  const canvas=document.createElement('canvas');
  canvas.width=384;canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#253841';ctx.fillRect(0,0,384,512);
  ctx.fillStyle='#233443';ctx.fillRect(192,0,192,512);
  // An original optical motif based on the light rings visible across the slip.
  for(const [cx,cy,ink] of [[99,185,'#b2c6bf'],[281,225,'#539bbb']]){
    for(let i=0;i<5;i++){
      ctx.strokeStyle=ink;ctx.lineWidth=i===0?8:2;
      ctx.beginPath();ctx.ellipse(cx+i*1.7,cy-i*2.5,53-i*5,62-i*4,-.34,0,2*Math.PI);ctx.stroke();
    }
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,side:THREE.DoubleSide,roughness:.96});
}

export function buildTerraceLamps(batch,wall,parent,solid){
  const bronze=solid('#56584f',.59), housing=solid('#72766d',.47);
  const lens=solid('#e9e9d7',.34);lens.emissive.set('#dce4d9');lens.emissiveIntensity=.28;
  const cloth=[],uv=[],indices=[];
  for(const [u,v] of terraceLampSites){
    // The paired luminaires face across the promenade. Cloth, base and mast
    // share this frame, so each banner hangs directly below its bracket.
    const w=wall(pierPoint([u,v]),pierPoint([u+.99,v+.135]));
    w.box(housing,-.174,.174,.055,.089,-.174,.174);
    function section(mat,lo,hi,a,b){
      const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
      for(let i=0;i<4;i++){
        const [x,z]=corners[i],[y,k]=corners[(i+1)%4];
        batch.quad(mat,w.point(x*a,lo,z*a),w.point(y*a,lo,k*a),
          w.point(y*b,hi,k*b),w.point(x*b,hi,z*b));
      }
    }
    section(bronze,.088,.83,.144,.092);
    section(housing,.83,.90,.096,.091);
    section(bronze,.90,4.93,.084,.062);
    w.box(housing,-.068,.068,4.925,4.96,-.068,.068);
    for(const side of [-1,1]){
      const point=(x,h,d)=>w.point(side*x,h,d);
      const shape=[[.18,4.48],[.73,4.46],[.73,4.52],[.49,4.65],[.21,4.64]];
      for(const d of [-.151,.151]){
        for(let j=1;j<shape.length-1;j++)
          batch.triangle(housing,point(...shape[0],d),point(...shape[j],d),point(...shape[j+1],d));
      }
      for(let j=0;j<shape.length;j++){
        const a=shape[j],b=shape[(j+1)%shape.length];
        batch.quad(j===0?lens:housing,point(...a,-.151),point(...b,-.151),
          point(...b,.151),point(...a,.151));
      }
      const bar=(reach,lo,hi,d)=>w.box(housing,Math.min(0,side*reach),Math.max(0,side*reach),lo,hi,-d,d);
      bar(.26,4.53,4.59,.046);
      for(const y of [2.61,4.24])bar(.68,y,y+.037,.023);
      const offset=cloth.length/3;
      for(let row=0;row<=4;row++)for(let col=0;col<=8;col++){
        const t=col/8,k=row/4;
        const fold=.048*Math.sin(2.3*Math.PI*t+.75*k)*Math.sin(Math.PI*k);
        cloth.push(...point(.113+t*.526,2.655+1.57*k-.025*Math.sin(Math.PI*t),fold));
        uv.push((side<0?1-t:1+t)*.5,k);
        if(row&&col){
          const n=offset+row*9+col;
          indices.push(n-10,n-9,n,n-10,n,n-1);
        }
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(cloth,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  const banners=new THREE.Mesh(geometry,bannerFabric());
  banners.name='Lagoon terrace lamp banners';parent.add(banners);
}
