import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// View past the monitors at 0:44. Each bay has its own charcoal roller,
// with the pale lining and a narrow sill visible inside the window reveal.
export function rollerScreenMaterial(){
  // Fine yarn and the darker doubled fabric at the hem are most visible
  // against daylight. The small texture is shared by all bays along the wall.
  const tile=document.createElement('canvas');
  tile.width=256;tile.height=64;
  const ctx=tile.getContext('2d');
  const light=ctx.createLinearGradient(0,0,0,64);
  light.addColorStop(0,'#2d3442');light.addColorStop(.19,'#414c60');
  light.addColorStop(.70,'#4c576b');light.addColorStop(.74,'#353f50');
  light.addColorStop(1,'#293442');ctx.fillStyle=light;ctx.fillRect(0,0,256,64);
  ctx.fillStyle='rgba(164,181,190,.10)';
  for(let y=1;y<64;y+=3)ctx.fillRect(0,y,256,1);
  ctx.fillStyle='rgba(15,22,29,.17)';
  for(let x=0;x<256;x+=3)ctx.fillRect(x,0,1,64);
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshBasicMaterial({map,transparent:true,opacity:.87,depthWrite:false,side:THREE.DoubleSide});
}

export function addDeskWindowFinishes(parent,axis,from,to,at,piers,pierWidth) {
  const frame = [], fabric = [];
  function part(parts,geo,tint,u,y,inset) {
    if (axis === 'z') geo.rotateY(-Math.PI/2);
    geo.translate(axis === 'x' ? u : at+inset, y, axis === 'x' ? at+inset : u);
    const color = new THREE.Color(tint);
    const rgb = new Float32Array(geo.attributes.position.count*3);
    for(let k=0;k<rgb.length;k+=3) color.toArray(rgb,k);
    geo.setAttribute('color',new THREE.BufferAttribute(rgb,3));
    parts.push(geo);
  }
  function rail(w,h,d,color,u,y,inset) {
    part(frame,new THREE.BoxGeometry(w,h,d),color,u,y,inset);
  }
  const edges = [from,...piers,to];
  for(let i=0;i<edges.length-1;i++) {
    const left = edges[i] + (i===0 ? .025 : pierWidth/2);
    const right = edges[i+1] - (i===edges.length-2 ? .025 : pierWidth/2);
    const width = right-left, u=(left+right)/2;
    if(width<.12) continue;
    rail(width,.030,.22,'#d7d4ca',u,.455,.072);
    rail(width,.025,.060,'#a7a7a2',u,.483,.012);
    for(const jamb of [left+.014,right-.014])
      rail(.029,2.23,.069,'#a6aaa9',jamb,1.60,.018);
    // The approximately two-metre bays at 0:43 and 0:45 have clear centers.
    if(width>2.55) {
      rail(.027,2.23,.057,'#989da0',u,1.60,-.005);
      rail(.011,2.22,.012,'#494d4f',u,1.60,.029);
    }
    const drop=[.18,.23,.145,.26,.19][i%5], head=2.62, bottom=head-drop;
    rail(width,.133,.116,'#33373b',u,2.685,.075);
    rail(width-.018,.012,.016,'#24282c',u,head+.006,.136);
    for(const end of [left+.024,right-.024]){
      rail(.030,drop+.025,.021,'#aebac0',end,head-drop/2,.044);
    }
    const cloth=new THREE.PlaneGeometry(width-.080,drop);
    part(fabric,cloth,'#ffffff',u,bottom+drop/2,.082);
    rail(width-.077,.019,.017,'#323840',u,bottom,.082);
  }
  if(!frame.length)return;
  const metal=new THREE.Mesh(mergeGeometries(frame),new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.56,
  }));
  metal.name='Desk window sills and channels';metal.receiveShadow=true;
  const screen=new THREE.Mesh(mergeGeometries(fabric),rollerScreenMaterial());
  screen.name='Desk window roller shades';screen.renderOrder=3;
  parent.add(metal,screen);
}
