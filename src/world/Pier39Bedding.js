import * as THREE from 'three';

// The entrance garden and the market troughs use the same two silhouettes.
// Batch each site separately so the other end of the pier can be culled.
let atlas;
export function pierBedding(p,soilY){
  const sprigs=[],sprigUV=[],sprigTint=[],indices=[];
  // Root each bent stem at soil level. The broad leaves and small florets
  // are alpha-cut silhouettes and retain their shape when seen edge on in groups.
  function sprig(x,d,angle,spread,height,width,flower,green,drop=0,base=soilY){
    const cs=Math.cos(angle),sn=Math.sin(angle);
    const ends=flower?[.503,.997]:[.003,.497];
    const bands=drop?[0,.35,.6,.82,1]:flower?[0,.51,.62,.86,1]:[0,.50,1];
    const vertex=(side,t)=>{
      // Trailing plants clear the lip before turning down the outside.
      // Roll the head outward above the stem. The upper petals stay
      // visible when looking down into the trough from the boardwalk.
      const roll=flower ? Math.max(0,(t-.62)/.38) : 0;
      const dx=spread*(drop ? t*(1.45-.45*t) : t*t)+width*.63*roll*roll;
      const arch=drop ? .37*t*(1-t) : 0;
      const y=base+height*t+arch-drop*t*t*t-.24*width*roll*roll;
      sprigs.push(...p(x+dx*cs-side*width*sn,y,d+dx*sn+side*width*cs));
      sprigUV.push(ends[side<0?0:1],t);
      const tint=t>=.60 && flower?flower:green;
      // Ground the stems in the shadow of the surrounding leaves.
      const light=.37+.73*Math.min(1,t*1.38);
      sprigTint.push(tint.r*light,tint.g*light,tint.b*light);
    };
    // Share each cross section so normals curve along the plant.
    for(const t of bands){
      const i=sprigs.length/3;
      vertex(-1,t);vertex(1,t);
      if(t>0)indices.push(i-2,i-1,i+1,i-2,i+1,i);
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
    plantGeometry.setIndex(indices);
    plantGeometry.computeVertexNormals();
    const bed=new THREE.Mesh(plantGeometry,bedding);bed.name=name;
    bed.receiveShadow=true;parent.add(bed);
  }
  return {sprig,finish};
}
