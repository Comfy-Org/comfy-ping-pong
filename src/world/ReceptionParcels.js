import * as THREE from 'three';
import { contactPatches } from './CycleGeometry.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// IMG_0214. The tall carton, flat parcel and thin taped box sit beside the
// tenant glass. Estimated outside dimensions of the group are .65 × .51 m.
export function receptionParcels() {
  const group=new THREE.Group();
  const kraft=new THREE.MeshStandardMaterial({color:'#ae8962',roughness:.89});
  const brown=new THREE.MeshStandardMaterial({color:'#99724b',roughness:.9});
  // Uncoated kraft breaks the highlight on the flat faces. Fibres remain
  // much finer than the creased packing tape around the lid and spine.
  const board=document.createElement('canvas');board.width=board.height=192;
  const fibres=board.getContext('2d');
  fibres.fillStyle='#eeeae1';fibres.fillRect(0,0,192,192);
  let seed=2141;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<4100;i++){
    fibres.fillStyle=random()<.55?'rgba(104,81,54,.14)':'rgba(255,253,239,.55)';
    fibres.fillRect(random()*192,random()*192,1+random()*2,.65+random()*.6);
  }
  const fibreMap=new THREE.CanvasTexture(board);
  fibreMap.colorSpace=THREE.SRGBColorSpace;fibreMap.anisotropy=4;
  brown.map=kraft.map=fibreMap;
  const tape=new THREE.MeshStandardMaterial({color:'#b79672',roughness:.41,metalness:.06});
  const black=new THREE.MeshStandardMaterial({color:'#33302b',roughness:.37});
  const edge=new THREE.MeshStandardMaterial({color:'#715a41',roughness:.84});
  const box=(w,h,d,material,x,y,z)=>{
    const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    part.position.set(x,y,z);part.castShadow=part.receiveShadow=true;
    group.add(part);
    return part;
  };
  function carton(cx,base,cz,w,h,d,mat,binding) {
    const body=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,.004),mat);
    body.position.set(cx,base+h/2,cz);body.castShadow=body.receiveShadow=true;group.add(body);
    const top=base+h;
    box(.003,.001,d-.005,edge,cx,top+.0005,cz);
    // Fold lines below the flaps catch the thin highlight of the lid.
    for(const side of [-1,1]){
      box(.0015,.0025,d-.009,edge,cx+side*(w/2+.0008),top-.019,cz);
    }
    box(.045,.0018,d+.002,binding,cx,top+.0015,cz);
    for(const side of [-1,1]){
      box(.045,binding===black?h-.005:.072,.0018,binding,cx,
        binding===black?base+h/2:top-.036,cz+side*(d/2+.001));
    }
  }
  carton(.08,0,.065,.36,.51,.30,brown,tape);
  carton(.08,.511,.065,.36,.082,.29,kraft,tape);
  carton(-.14,0,-.09,.16,.44,.27,kraft,tape);
  // Black tape wraps down the camera-facing side of the slim upright parcel.
  box(.164,.002,.049,black,-.14,.443,-.11);
  box(.002,.438,.049,black,-.221,.22,-.11);
  const ink=new THREE.MeshStandardMaterial({color:'#958d77',roughness:.65});
  for(const y of [.076,.21,.353]){
    box(.001,.004,.026,ink,-.2224,y,-.110);
    box(.001,.012,.004,ink,-.2224,y+.006,-.119);
  }
  carton(.20,0,-.13,.12,.32,.14,brown,tape);
  // Generic dispatch slip on the flat lid. Give it the dark stripes visible
  // from the lift hall without reproducing an address or tracking data.
  const paper=document.createElement('canvas');paper.width=128;paper.height=80;
  const ctx=paper.getContext('2d');ctx.fillStyle='#eae4d5';ctx.fillRect(0,0,128,80);
  ctx.fillStyle='#5c574f';
  for(let i=0;i<22;i++)ctx.fillRect(9+3*i,12,1+(i%3===0),18);
  for(const [y,w] of [[39,54],[48,66],[57,37]])ctx.fillRect(9,y,w,2);
  const map=new THREE.CanvasTexture(paper);map.colorSpace=THREE.SRGBColorSpace;
  const slip=new THREE.Mesh(new THREE.PlaneGeometry(.15,.094),new THREE.MeshStandardMaterial({map}));
  slip.rotation.x=-Math.PI/2;slip.rotation.z=.12;slip.position.set(.13,.597,.08);group.add(slip);
  const shade=contactPatches([[.08,.065,.26,.22],[-.14,-.09,.12,.19]]);
  return {parcels:group,shade};
}

export function staffChairMat() {
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'), pixels=ctx.createImageData(128,128);
  let seed=214;
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const rib=((x+(y>>3)*2)%8)<3?7:0;
    const v=46+rib+((seed>>>24)%17);
    const k=4*(x+128*y);pixels.data.set([v,v-2,v-4,255],k);
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(5,5.6);map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,roughness:.98});
}
