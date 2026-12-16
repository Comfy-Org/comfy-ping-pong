import * as THREE from 'three';

// IMG_0212, between the back of the wagon and the nearest tree well. Estimate
// the 0.90 m height against the adjacent wheel and trunk. The post has no meter head.
export function spearCurbPost(environment) {
  const profile = [
    [.075,0],[.075,.008],[.068,.012],[.067,.024],[.050,.030],[.040,.033],
    [.032,.044],[.027,.056],[.027,.735],[.030,.747],[.030,.828],
    [.037,.831],[.037,.852],[.036,.866],[.031,.879],[.022,.891],[.010,.900],[0,.902],
  ];
  const geometry = new THREE.LatheGeometry(profile.map(([r,y]) => new THREE.Vector2(r,y)),32);
  const uv=geometry.attributes.uv;
  for(let i=0;i<uv.count;i++) uv.setY(i,profile[i%profile.length][1]/.902);
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=512;
  const ctx=canvas.getContext('2d');
  const pixels=ctx.createImageData(128,512);
  let seed=212;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const field=Array.from({length:32*96},rand);
  function mottling(theta,y){
    const u=theta/(2*Math.PI)*32,v=y*96,ix=Math.floor(u),iy=Math.floor(v);
    const at=(x,z)=>field[(z%96)*32+(x%32)];
    const a=THREE.MathUtils.lerp(at(ix,iy),at(ix+1,iy),u-ix);
    const b=THREE.MathUtils.lerp(at(ix,iy+1),at(ix+1,iy+1),u-ix);
    return THREE.MathUtils.lerp(a,b,v-iy);
  }
  for(let py=0;py<512;py++)for(let px=0;px<128;px++){
    const y=(1-py/512)*.902, theta=px/128*Math.PI*2;
    const grain=12*(rand()-.5)+4*Math.sin(11*theta+Math.sin(31*y));
    const band=y>.824 && y<.833;
    const cap=y>.833,collar=y>.747 && !cap;
    const patina=(mottling(theta,y)-.5)*(collar?87:48);
    const tone=(band?83:cap?209:collar?148:187)-18*Math.exp(-y*26)+grain+patina;
    pixels.data.set([tone-2,tone+1,tone,255],4*(py*128+px));
  }
  ctx.putImageData(pixels,0,0);
  // Short scuffs cluster around the collar. Keep the worn marks indistinct.
  for(let i=0;i<75;i++){
    const x=rand()*128,y=33+rand()*72;
    ctx.fillStyle=i%3?'rgba(66,72,69,.58)':'rgba(223,224,211,.64)';
    ctx.fillRect(x,y,.7+rand()*2,1+rand()*4);
  }
  // Pale blue sticker with torn black ink below the dirty neck. No text
  // survives legibly in the source crop. A diagonal scratch crosses the shaft.
  ctx.fillStyle='#a9bfc1';
  ctx.beginPath();ctx.moveTo(51,85);ctx.lineTo(70,88);ctx.lineTo(68,124);
  ctx.lineTo(52,122);ctx.closePath();ctx.fill();
  ctx.fillStyle='#50554f';
  ctx.fillRect(56,89,5,23);ctx.fillRect(53,98,11,9);ctx.fillRect(58,108,7,9);
  for(let i=0;i<28;i++){
    ctx.fillStyle=i%3?'#a5aead':'#76827c';
    ctx.fillRect(53+rand()*14,88+rand()*33,1+rand()*2,1+rand()*2);
  }
  ctx.strokeStyle='rgba(220,218,201,.70)';ctx.lineWidth=1.2;
  ctx.beginPath();ctx.moveTo(51,372);ctx.lineTo(62,369);ctx.lineTo(70,365);ctx.stroke();
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=THREE.RepeatWrapping;map.anisotropy=4;
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
    map,metalness:.47,roughness:.48,envMap:environment,envMapIntensity:.68,
  }));
  mesh.name='Spear curb post';mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}
