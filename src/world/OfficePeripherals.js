import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export function keyboardCase() {
  const face=document.createElement('canvas');
  face.width=684; face.height=220;
  const ctx=face.getContext('2d');
  ctx.fillStyle='#292b2c';ctx.fillRect(0,0,684,220);
  ctx.font='11px Arial';ctx.textBaseline='middle';
  const pitch=29;
  function row(x,y,keys) {
    for(const key of keys){
      const [label,units]=Array.isArray(key)?key:[key,1];
      const w=pitch*units-3;
      ctx.fillStyle='#181a1b';ctx.fillRect(x,y+2,w,23);
      ctx.fillStyle='#494b4d';ctx.fillRect(x,y,w,21);
      ctx.fillStyle='#d9d9d4';ctx.fillText(label,x+3,y+10,w-5);
      x+=pitch*units;
    }
  }
  const x=10;
  row(x,14,['Esc']);row(x+pitch*2,14,['F1','F2','F3','F4']);
  row(x+pitch*6.4,14,['F5','F6','F7','F8']);row(x+pitch*10.8,14,['F9','F10','F11','F12']);
  row(x,49,[...'~1234567890-=', ['Back',2]]);
  row(x,78,[['Tab',1.5],...'QWERTYUIOP[]',['|',1.5]]);
  row(x,107,[['Caps',1.75],...'ASDFGHJKL', ';', "'", ['Enter',2.25]]);
  row(x,136,[['Shift',2.25],...'ZXCVBNM',',','.','/',['Shift',2.75]]);
  row(x,165,[['Ctrl',1.25],['Win',1.25],['Alt',1.25],['',6.25],['Alt',1.25],['Win',1.25],['Fn',1.25],['Ctrl',1.25]]);
  const nav=456, num=552;
  row(nav,49,['Ins','Home','Pg↑']);row(nav,78,['Del','End','Pg↓']);
  row(nav+pitch,136,['↑']);row(nav,165,['←','↓','→']);
  row(num,49,['Num','/','*','−']);row(num,78,['7','8','9','+']);
  row(num,107,['4','5','6']);row(num,136,['1','2','3','Ent']);row(num,165,[['0',2],'.']);
  const tex=new THREE.CanvasTexture(face);
  tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const geo=new THREE.BoxGeometry(.43,.016,.145),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++) if(geo.attributes.normal.getY(i)<.5) uv.setXY(i,.003,.003);
  return {geometry:geo,material:new THREE.MeshStandardMaterial({map:tex,roughness:.81})};
}

function tint(geo,hex){
  const flat=geo.index?geo.toNonIndexed():geo;
  const rgb=new Float32Array(flat.attributes.position.count*3),color=new THREE.Color(hex);
  for(let i=0;i<rgb.length;i+=3) color.toArray(rgb,i);
  flat.setAttribute('color',new THREE.BufferAttribute(rgb,3));
  return flat;
}

export function desktopMouse() {
  const pad=tint(new THREE.BoxGeometry(.209,.0025,.185).translate(0,.00125,.003),'#393a3a');
  const shell=new THREE.SphereGeometry(1,18,9,0,2*Math.PI,0,Math.PI/2);
  const p=shell.attributes.position;
  for(let i=0;i<p.count;i++){
    const z=p.getZ(i);
    p.setXYZ(i,.031*p.getX(i)*(1+.11*z),.003+.034*p.getY(i)*(1+.22*z),.053*z);
  }
  shell.computeVertexNormals();
  const wheel=new THREE.CylinderGeometry(.009,.009,.006,10).rotateZ(Math.PI/2).translate(0,.029,-.022);
  return mergeGeometries([pad,tint(shell,'#36383b'),tint(wheel,'#696a68')]);
}

// The white and purple cup and small cabled accessory on the lower worktop
// beside the raised desk. The brand and the contents cannot be read.
export function firstDeskAccessories() {
  const cupX=-.41, cupZ=-.035, parts=[];
  function add(geo,hex,x,y,z) {parts.push(tint(geo.translate(x,y,z),hex));}
  add(new THREE.CylinderGeometry(.041,.032,.111,22),'#e4dfcf',cupX,.0555,cupZ);
  add(new THREE.CylinderGeometry(.040,.035,.062,22),'#644677',cupX,.059,cupZ);
  add(new THREE.CylinderGeometry(.044,.041,.009,22),'#dbd7c9',cupX,.114,cupZ);
  add(new THREE.CylinderGeometry(.038,.041,.009,22),'#ede8da',cupX,.122,cupZ);
  add(new THREE.BoxGeometry(.109,.021,.053),'#485053',-.52,.0105,.105);
  const curve=new THREE.CatmullRomCurve3([
    [-.469,.013,.104],[-.442,.007,.114],[-.411,.003,.093],[-.386,.003,.066],[-.366,.003,.064],
  ].map(pt=>new THREE.Vector3(...pt)));
  add(new THREE.TubeGeometry(curve,14,.0026,5,false),'#383c3c',0,0,0);
  const mesh=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68}));
  mesh.name='Cup and dock beside the raised window desk';
  mesh.receiveShadow=mesh.castShadow=true;
  return mesh;
}
