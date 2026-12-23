import * as THREE from 'three';

// Estimated 60 cm panels. Bake the shallow truncated domes and recessed
// joints once so the pedestrian markings don't add hundreds of meshes.
let tile;
export function warningMaterial(){
  if(tile)return tile;
  const n=288,step=n/12;
  const color=new Uint8Array(n*n*4),normal=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(y*n+x),edge=Math.min(x,y,n-1-x,n-1-y);
    const dx=x%step+.5-step/2,dy=y%step+.5-step/2;
    const r=Math.hypot(dx,dy);
    const slope=THREE.MathUtils.smoothstep(r,2,4)*(1-THREE.MathUtils.smoothstep(r,5,7));
    const nx=slope*dx/r,ny=slope*dy/r,nz=Math.sqrt(1-slope*slope*.64);
    normal.set([128+101*nx,128+101*ny,128+127*nz,255],i);
    const rim=edge<2 ? -83 : edge<4 ? 26 : edge<7 ? -16 : 0;
    const light=Math.round(rim+25*(ny-nx)+(r<4?13:r<8?-11:0));
    color.set([210+light,166+light,Math.max(0,57+light),255],i);
  }
  function texture(data,space){
    const t=new THREE.DataTexture(data,n,n);
    t.wrapT=t.wrapS=THREE.RepeatWrapping;
    t.colorSpace=space;
    t.generateMipmaps=true;
    t.minFilter=THREE.LinearMipmapLinearFilter;
    t.magFilter=THREE.LinearFilter;
    t.anisotropy=8;
    t.needsUpdate=true;
    return t;
  }
  tile=new THREE.MeshStandardMaterial({map:texture(color,THREE.SRGBColorSpace),
    normalMap:texture(normal,THREE.NoColorSpace),roughness:.76,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  tile.name='Curb warning panels';
  return tile;
}

// Supply corners in curb order, starting with the two ends of the long
// edge. Sample the ramp at each corner, splitting at changes in bearing.
export function warningPanel(batch,ring,grade){
  const mat=warningMaterial();
  const [[x,z],[u,v]]=ring;
  const count=Math.max(1,Math.round(Math.hypot(x-u,z-v)/.6));
  batch.quad(mat,...ring.map(([a,b])=>[a,grade(a,b)+.004,b]));
  batch.surfaceUVs??=new Map();
  if(!batch.surfaceUVs.has(mat))batch.surfaceUVs.set(mat,[]);
  batch.surfaceUVs.get(mat).push(0,0,count,0,count,1,0,0,count,1,0,1);
}
