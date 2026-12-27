import * as THREE from 'three';

// Same batch and world-space aggregate on either side of the
// Pier 9 / Pier 15 curb joint, including the lighter cycle shoulder.
const carriageways=new WeakMap();
export function promenadeAsphalt(roads){
  if(carriageways.has(roads))return carriageways.get(roads);
  const street=roads.clone();
  street.map=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  street.map.colorSpace=THREE.SRGBColorSpace;
  street.map.wrapS=street.map.wrapT=THREE.RepeatWrapping;
  street.map.repeat.setScalar(.17);
  street.map.anisotropy=8;
  street.color.setRGB(.61,.62,.65);
  street.userData.groundTiling=true;
  const lane=street.clone();
  lane.color.multiplyScalar(1.24);
  const finish={street,lane};
  carriageways.set(roads,finish);
  return finish;
}

// Estimate the scoring pitch from the five-foot ribbon in Benoît Prieur's
// Pier 23 café photo. Keep the saw cuts in the finish, including on flares.
const pitch=1.524;
let concrete,granite;
function finish(stone){
  const canvas=document.createElement('canvas');
  const size=1024;
  canvas.width=size;
  canvas.height=stone ? 128 : size;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(size,canvas.height);
  let seed=230;
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296-.5;
  }
  const panels=Array.from({length:16},()=>noise()*14);
  const edge=i=>Math.min(i%256,255-i%256);
  for(let y=0,i=0;y<canvas.height;y++){
    const broom=noise()*3;
    for(let x=0;x<size;x++){
      const value=panels[(x>>8)+4*(y>>8)];
      const distance=stone ? edge(x) : Math.min(edge(x),edge(y));
      const fleck=noise();
      let shade=(stone?156:188)+value+broom+fleck*(stone?62:22);
      if(Math.abs(fleck)>.484)shade+=fleck*68;
      // A rubbed lip either side of the saw kerf, deeper expansion joints
      // every fourth panel and a darker bed between granite blocks.
      const wide=stone || x<3 || x>=size-3 || y<3 || y>=size-3;
      if(distance===0)shade-=wide?83:54;
      else if(distance===1)shade+=wide?-20:10;
      else if(distance===2)shade+=9;
      else if(distance<12)shade-=(12-distance)*.7;
      pixels.data[i++]=shade+(stone?0:5);
      pixels.data[i++]=shade;
      pixels.data[i++]=shade-(stone?1:7);
      pixels.data[i++]=255;
    }
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8;
  return map;
}

// SurfaceBatch supplies (x,-z). Project onto the actual curb tangent so the
// scored bays follow the street and the first row centres on the lanterns.
export function promenadePaving(base,axis){
  concrete??=finish(false);
  granite??=finish(true);
  const {tx,tz,origin:[x,z]}=axis;
  function surface(source,tint){
    const mat=base.clone(),map=source.clone();
    const u=1/(4*pitch),v=u*source.image.width/source.image.height;
    map.matrixAutoUpdate=false;
    map.matrix.set(tx*u,-tz*u,-(tx*x+tz*z+.18)*u,
      tz*v,tx*v,(tx*z-tz*x)*v,0,0,1);
    mat.map=map;
    mat.color.set(tint);
    mat.roughness=.93;
    mat.userData.groundTiling=true;
    return mat;
  }
  return {walk:surface(concrete,'#ffffff'),cap:surface(granite,'#ffffff'),face:surface(granite,'#b6b8b6')};
}
