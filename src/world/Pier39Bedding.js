import * as THREE from 'three';

// The entrance garden and the market troughs use the same two silhouettes.
// Batch each site separately so the other end of the pier can be culled.
let atlas;
export function pierBedding(p,soilY){
  const sprigs=[],sprigUV=[],sprigTint=[];
  // Root each bent stem at soil level. The broad leaves and small florets
  // are alpha-cut silhouettes and retain their shape when seen edge on in groups.
  function sprig(x,d,angle,spread,height,width,flower,green){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const ends=flower?[.503,.997]:[.003,.497];
    const bands=flower?[0,.60,.86,1]:[0,.50,1];
    const vertex=(side,t)=>{
      const dx=spread*t*t;
      sprigs.push(...p(x+dx*cs-side*width*sn,soilY+height*t,d+dx*sn+side*width*cs));
      sprigUV.push(ends[side<0?0:1],t);
      const tint=t>=.60 && flower?flower:green;
      sprigTint.push(tint.r,tint.g,tint.b);
    };
    for(let j=1;j<bands.length;j++){
      const lo=bands[j-1],hi=bands[j];
      vertex(-1,lo);vertex(1,lo);vertex(1,hi);
      vertex(-1,lo);vertex(1,hi);vertex(-1,hi);
    }
  }
  function finish(parent,name){
    if(!atlas){
      atlas=new THREE.TextureLoader().load(new URL('./textures/pier-39-bedding-plants.webp',import.meta.url).href);
      atlas.colorSpace=THREE.SRGBColorSpace;atlas.anisotropy=4;
    }
    const bedding=new THREE.MeshStandardMaterial({map:atlas,alphaTest:.38,roughness:.83,vertexColors:true,side:THREE.DoubleSide});
    // Use a rounded clump normal for daylight on both sides of a thin leaf.
    bedding.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',
        '#include <normal_fragment_begin>\nnormal=normalize(normal+mat3(viewMatrix)*vec3(0.,.80,0.));');
    };
    const plantGeometry=new THREE.BufferGeometry();
    plantGeometry.setAttribute('position',new THREE.Float32BufferAttribute(sprigs,3));
    plantGeometry.setAttribute('uv',new THREE.Float32BufferAttribute(sprigUV,2));
    plantGeometry.setAttribute('color',new THREE.Float32BufferAttribute(sprigTint,3));
    plantGeometry.computeVertexNormals();
    const bed=new THREE.Mesh(plantGeometry,bedding);bed.name=name;
    bed.receiveShadow=true;parent.add(bed);
  }
  return {sprig,finish};
}
