import * as THREE from 'three';

// Local coordinates on a sawn face. A small lift seats hardware above the cut.
export function cutFacePoint(frame,base,pile,x,z,lift=0){
  const y=base+pile.height+pile.slopeX*x+pile.slopeZ*z+lift;
  return frame.point(pile.x+x,y,pile.z+z);
}

// The shaft unwraps around the circumference. The end samples a separate disk
// from the same atlas row, so checks reaching its edge continue down the shaft.
export function cutTimberGeometry(frame,base,piles){
  const positions=[],normals=[],uvs=[],indices=[];
  const sections=48,tau=2*Math.PI;
  const vertex=(position,normal,uv)=>{
    const index=positions.length/3;
    positions.push(...position);normals.push(...normal);uvs.push(...uv);
    return index;
  };
  const normal=(x,y,z)=>{
    const length=Math.hypot(x,y,z);
    return [(frame.tx*x-frame.tz*z)/length,y/length,(frame.tz*x+frame.tx*z)/length];
  };
  piles.forEach((pile,row)=>{
    const atlasY=pixel=>1-(row*384+pixel)/1152;
    const radius=a=>pile.radius*(1+.013*Math.sin(3*a+row)+.008*Math.cos(5*a+row*2));
    const edge=(a,fraction)=>{
      const r=radius(a)*fraction;
      return [r*Math.cos(a),r*Math.sin(a)];
    };
    const faceNormal=normal(-pile.slopeX,1,-pile.slopeZ);
    const sideStart=positions.length/3;
    for(let level=0;level<3;level++){
      for(let i=0;i<=sections;i++){
        const a=tau*i/sections;
        const [x,z]=edge(a,level===2?.984:1);
        const rim=cutFacePoint(frame,base,pile,x,z);
        const h=level===0?base:rim[1]-(level===1?.008:0);
        const n=normal(Math.cos(a),level===2?.38:0,Math.sin(a));
        vertex([rim[0],h,rim[2]],n,[(4.5+759*i/sections)/1152,atlasY(level===0?379.5:4.5)]);
      }
    }
    for(let level=0;level<2;level++)for(let i=0;i<sections;i++){
      const a=sideStart+level*(sections+1)+i,b=a+sections+1;
      indices.push(a,b,b+1,a,b+1,a+1);
    }
    const faceVertex=(x,z)=>vertex(cutFacePoint(frame,base,pile,x,z),faceNormal,
      [(960+186*x/pile.radius)/1152,atlasY(192-186*z/pile.radius)]);
    const center=faceVertex(0,0),rim=[];
    for(let i=0;i<sections;i++)rim.push(faceVertex(...edge(tau*i/sections,.984)));
    for(let i=0;i<sections;i++)indices.push(center,rim[(i+1)%sections],rim[i]);
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  return geometry;
}
