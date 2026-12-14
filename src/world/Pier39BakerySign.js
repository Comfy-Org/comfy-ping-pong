// The business's Pier 39 photograph shows a shallow framed cabinet with red
// channel letters and the wheat seal projecting beyond the left end.
import * as THREE from 'three';

function blockLetter(letter) {
  const shape = new THREE.Shape();
  function outline(path, commands) {
    for (const [kind,...v] of commands) {
      if (kind === 'M') path.moveTo(...v);
      else if (kind === 'Q') path.quadraticCurveTo(...v);
      else path.lineTo(...v);
    }
    path.closePath();
  }
  const hole = commands => {
    const path = new THREE.Path();
    outline(path,commands);
    shape.holes.push(path);
  };
  const bowl = (x,base,w,h) => [['M',x,base],['L',x+w*.45,base],
    ['Q',x+w,base,x+w,base+h*.5],['Q',x+w,base+h,x+w*.45,base+h],['L',x,base+h]];
  switch (letter) {
    case 'B':
      outline(shape,[['M',0,0],['L',.37,0],['Q',.67,0,.67,.28],['Q',.67,.44,.53,.52],
        ['Q',.63,.59,.63,.73],['Q',.63,1,.37,1],['L',0,1]]);
      hole(bowl(.19,.16,.28,.28)); hole(bowl(.19,.59,.25,.24)); break;
    case 'O':
      shape.absellipse(.355,.5,.355,.51,0,Math.PI*2,false);
      {const p=new THREE.Path();p.absellipse(.355,.5,.155,.325,0,2*Math.PI,true);shape.holes.push(p);} break;
    case 'U':
      outline(shape,[['M',0,1],['L',0,.34],['Q',0,-.015,.345,-.015],['Q',.69,-.015,.69,.34],
        ['L',.69,1],['L',.49,1],['L',.49,.34],['Q',.49,.17,.345,.17],['Q',.20,.17,.20,.34],['L',.20,1]]); break;
    case 'D':
      outline(shape,bowl(0,0,.70,1));hole(bowl(.20,.18,.30,.64));break;
    case 'I':
      outline(shape,[['M',0,0],['L',.18,0],['L',.18,1],['L',0,1]]);break;
    case 'N':
      outline(shape,[['M',0,0],['L',.18,0],['L',.18,.63],['L',.54,0],['L',.72,0],
        ['L',.72,1],['L',.54,1],['L',.54,.36],['L',.18,1],['L',0,1]]);break;
  }
  return shape;
}

export function buildBakerySign(batch,parent,f,solid,mid,depth) {
  const cabinet=solid('#28292c'), enamel=solid('#c3c1b9'), metal=solid('#7b8081',.53);
  const side=solid('#932438'), rim=solid('#fff3dd'), face=solid('#e64b57');
  rim.emissive.set('#fcdcc4'); rim.emissiveIntensity=.26;
  face.emissive.set('#d02836'); face.emissiveIntensity=.23;
  const left=mid-2.50, right=mid+2.50, bottom=2.64, top=3.63;
  f.box(cabinet,left,right,bottom,top,depth-.20,depth);
  f.panel(enamel,left+.095,right-.095,bottom+.085,top-.085,depth+.004);
  for(const u of [left+.35,right-.35]){
    f.box(metal,u-.06,u+.06,top-.02,3.80,depth-.24,depth-.15);
    f.box(cabinet,u-.12,u+.12,3.68,3.76,depth-.32,depth-.15);
  }
  const glyphs=Array.from('BOUDIN',blockLetter);
  const starts=[0,.80,1.64,2.46,3.28,3.62],scale=.72,stretch=1.10;
  // The shallow ivory lip is visible between the projecting red faces and
  // their darker returns when approaching the cabinet at an oblique angle.
  for(const [mat,pad,z,h] of [[side,.039,.009,.055],[rim,.026,.064,.008],[face,0,.072,.008]]){
    for(const [i,glyph] of glyphs.entries()){
      const geo=new THREE.ExtrudeGeometry(glyph,{depth:h,curveSegments:18,bevelEnabled:true,
        bevelSegments:1,bevelSize:.003,bevelOffset:pad,bevelThickness:.002});
      const vertices=geo.getAttribute('position');
      const point=k=>f.point(mid-1.16+(starts[i]+vertices.getX(k))*scale*stretch,
        2.778+vertices.getY(k)*scale,depth+z+vertices.getZ(k));
      for(let k=0;k<vertices.count;k+=3)batch.triangle(mat,point(k),point(k+1),point(k+2));
      geo.dispose();
    }
  }
  const logo=new THREE.TextureLoader().load(new URL('./textures/pier-39-bakery-emblem.webp',import.meta.url).href);
  logo.colorSpace=THREE.SRGBColorSpace;logo.anisotropy=8;
  const decal=new THREE.MeshStandardMaterial({map:logo,alphaTest:.36,roughness:.57});
  const panel=new THREE.PlaneGeometry(1,1);
  const seal=(u,y,d,size)=>{
    const mesh=new THREE.Mesh(panel,decal);
    mesh.scale.set(size,size*474/480,1);mesh.position.fromArray(f.point(u,y,d));
    mesh.rotation.y=-Math.atan2(f.tz,f.tx);mesh.name='Boudin wheat seal';parent.add(mesh);
  };
  seal(left+.58,3.16,depth+.134,1.47);
  return seal;
}
