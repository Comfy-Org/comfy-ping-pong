import * as THREE from 'three';

// IMG_0208 shows individual stone setts laid radially around the iron;
// IMG_0212 shows the split plates and exposed soil beside the curb.
// Estimated radii are .34 m at the opening, .65 m at the iron edge and
// .86 m at the outside of the stone. Both wells stay flush with the walk.
export function entranceTreeWells(sites,environment) {
  const size=512,mid=size/2,scale=mid/.86;
  const canvas=()=>Object.assign(document.createElement('canvas'),{width:size,height:size});
  const color=canvas(),finish=canvas();
  const ctx=color.getContext('2d'),fc=finish.getContext('2d');
  const pixels=ctx.createImageData(size,size),properties=fc.createImageData(size,size);
  let seed=212;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const count=36,rotation=.087;
  const stoneTone=Array.from({length:count},()=>random()*23-11);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(x-mid+.5)/scale,dy=(y-mid+.5)/scale,r=Math.hypot(dx,dy);
    const a=Math.atan2(dy,dx)+Math.PI, sector=(a+rotation)*count/(2*Math.PI);
    const fraction=sector-Math.floor(sector),grain=random();
    let red,green,blue,rough,metal;
    if(r>.66){
      const seam=Math.min(fraction,1-fraction)*2*Math.PI*r/count;
      const chipped=.002+.0025*grain;
      const joint=seam<chipped || r>.853 || r<.665;
      const v=joint?105:162+stoneTone[Math.floor(sector)%count];
      const grit=grain*33-17+(random()<.045?-29:0);
      red=v+grit;green=v+grit+1;blue=v+grit-1;
      rough=229;metal=0;
    }else if(r<.337+.009*Math.sin(a*7)){
      const v=60+grain*38+12*Math.sin(41*dx+23*dy);
      red=v;green=v*.87;blue=v*.72;rough=247;metal=0;
    }else{
      const rim=r>.641 || Math.abs(r-.354)<.004;
      const split=Math.min(Math.abs(Math.sin(a-.30)),Math.abs(Math.cos(a-.30)))*r<.004;
      const worn=.48+.29*Math.sin(dx*23+dy*11)+.13*Math.sin(dy*55);
      const v=(split?41:rim?101:68+12*worn)+grain*19;
      red=v+3;green=v+1;blue=v-2;
      // Small smooth dark patches at the outside catch the street reflection.
      const damp=r>.48 && Math.sin(a*3+.7)+.24*Math.cos(r*62+a*4)>1.03;
      rough=damp?69:rim?122:184;metal=split?18:rim?130:70;
    }
    const k=4*(y*size+x);
    pixels.data.set([red,green,blue,255],k);
    properties.data.set([255,rough,metal,255],k);
  }
  ctx.putImageData(pixels,0,0);fc.putImageData(properties,0,0);
  // Fine cast slots follow the curve of the plates. Keep the division lines
  // clear and gather the pale leaf fragments close to the tree opening.
  for(let row=0;row<4;row++){
    const rad=(.384+row*.067)*scale,n=34+row*5;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*(i+.37*row)/n;
      if(Math.min(Math.abs(Math.cos(a-.30)),Math.abs(Math.sin(a-.30)))<.065)continue;
      const cx=mid+rad*Math.cos(a),cy=mid+rad*Math.sin(a);
      ctx.save();ctx.translate(cx,cy);ctx.rotate(a+.12);
      ctx.fillStyle='rgba(35,34,31,.72)';ctx.fillRect(-3.2,-.9,6.4,1.8);
      ctx.fillStyle='rgba(169,163,145,.46)';ctx.fillRect(-3.2,.9,6.4,.7);
      ctx.restore();
    }
  }
  for(let i=0;i<350;i++){
    const a=random()*2*Math.PI,r=(.20+.23*random()**.7)*scale;
    const x=mid+r*Math.cos(a),y=mid+r*Math.sin(a);
    ctx.fillStyle=['#706653','#a39373','#b0a28a','#534c41'][i%4];
    ctx.beginPath();ctx.ellipse(x,y,.45+random()*1.9,.4+random()*.9,a,0,2*Math.PI);ctx.fill();
  }
  // IMG_0212: irregular chips nestle against the collar. A thin wet patch
  // picks up the sky on the outboard plate, with islands of dull iron inside.
  for(let i=0;i<155;i++){
    const a=random()*2*Math.PI,r=(.284+.09*random()+.013*Math.sin(6*a))*scale;
    const x=mid+r*Math.cos(a),y=mid+r*Math.sin(a),w=.8+random()**2*4.2;
    ctx.save();ctx.translate(x,y);ctx.rotate(a+random()*3.1);
    ctx.fillStyle=['#685a46','#a99b80','#948068','#bcab8b'][i%4];
    ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-.3*w,-.37*w);ctx.lineTo(.81*w,-.27*w);
    ctx.lineTo(w,.36*w);ctx.lineTo(-.16*w,.24*w);ctx.fill();ctx.restore();
  }
  for(let i=0;i<3;i++){
    const cx=mid+scale*(.50+i*.016),cy=mid+scale*(.13-i*.09);
    const patch=new Path2D();
    for(let j=0;j<32;j++){
      const a=2*Math.PI*j/32;
      const rad=.82+.12*Math.cos(3*a+i)+.13*Math.sin(7*a+2*i)+.09*random();
      const x=cx+Math.cos(a)*rad*scale*.084, y=cy+Math.sin(a)*rad*scale*.14;
      if(j===0)patch.moveTo(x,y);else patch.lineTo(x,y);
    }
    patch.closePath();
    ctx.fillStyle='rgba(119,124,119,.41)';ctx.fill(patch);
    fc.fillStyle='rgb(255,43,150)';fc.fill(patch);
  }
  function texture(source){
    const map=new THREE.CanvasTexture(source);map.anisotropy=8;
    return map;
  }
  const map=texture(color),surface=texture(finish);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map,roughnessMap:surface,metalnessMap:surface,
    roughness:1,metalness:1,envMap:environment,envMapIntensity:.64});
  const face=new THREE.CircleGeometry(.86,80);
  face.rotateX(-Math.PI/2);
  const wells=new THREE.InstancedMesh(face,material,sites.length);
  wells.name='201 Spear radial tree surrounds';wells.receiveShadow=true;
  sites.forEach(([x,z],i)=>{
    const pose=new THREE.Matrix4().makeRotationY(i*.82);
    wells.setMatrixAt(i,pose.setPosition(x,.009,z));
  });
  return wells;
}
