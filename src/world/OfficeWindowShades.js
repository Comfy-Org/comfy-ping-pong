import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// View past the monitors at 0:44. Each bay has its own charcoal roller,
// with the pale lining and a narrow sill visible inside the window reveal.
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
    if(width>1.65) {
      rail(.027,2.23,.057,'#989da0',u,1.60,-.005);
      rail(.011,2.22,.012,'#494d4f',u,1.60,.029);
    }
    const drop = [.18,.23,.145,.26,.19][i%5], bottom=2.70-drop;
    rail(width,.049,.094,'#616568',u,2.722,.072);
    const cloth = new THREE.BoxGeometry(width-.035,drop,.011);
    part(fabric,cloth,'#363a3b',u,bottom+drop/2,.084);
    rail(width-.023,.016,.022,'#262a2c',u,bottom,.085);
  }
  for(const [pieces,roughness] of [[frame,.56],[fabric,.97]]) {
    if(!pieces.length)continue;
    const mesh = new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshStandardMaterial({
      vertexColors:true,roughness,
    }));
    mesh.name = pieces===frame ? 'Desk window sills and channels' : 'Desk window roller shades';
    mesh.receiveShadow=true;
    parent.add(mesh);
  }
}
