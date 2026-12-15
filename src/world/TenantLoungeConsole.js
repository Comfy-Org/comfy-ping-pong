import * as THREE from 'three';

// IMG_0214: a narrow freestanding serving table in front of the low TV cabinet.
// Estimated from the cup stacks and cabinet door widths.
export function tenantLoungeConsole() {
  const table = new THREE.Group();
  const enamel = new THREE.MeshStandardMaterial({color:'#484542',roughness:.44,metalness:.35});
  const wood = new THREE.MeshStandardMaterial({color:'#a39583',roughness:.59});
  const paper = new THREE.MeshStandardMaterial({color:'#ede3cf',emissive:'#27251e',roughness:.84});
  const ink = new THREE.MeshStandardMaterial({color:'#a75148',roughness:.9});
  function add(geometry, material, x, y, z) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x,y,z);
    table.add(m);
    return m;
  }
  function board(w,h,d,mat,x,y,z) {
    return add(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  }
  board(.32,.014,1.10,wood,0,.783,0);
  for (const x of [-.143,.143]) {
    for (const z of [-.524,.524]) board(.014,.775,.014,enamel,x,.3875,z);
    for (const y of [.26,.761]) board(.014,.018,1.052,enamel,x,y,0);
  }
  for (const z of [-.524,.524]) board(.292,.018,.014,enamel,0,.26,z);

  // Two inverted stacks. The broad rim is at the bottom of each nested cup.
  for (const [z,count,angle] of [[-.10,5,-.22],[.002,7,.25]]) {
    const base = .79;
    for (let i=0; i<count; i++) {
      const y=base+i*.008;
      add(new THREE.CylinderGeometry(.030,.044,.089,16),paper,-.012,y+.045,z);
      add(new THREE.CylinderGeometry(.045,.045,.003,16),paper,-.012,y+.002,z);
    }
    for (const y of [.053,.062]) {
      const mark=add(new THREE.CylinderGeometry(.036,.037,.004,16,1,true,
        -Math.PI*.62+angle,.97),ink,-.012,base+(count-1)*.008+y,z);
      mark.scale.setScalar(1.04);
    }
  }
  for (let i=0;i<4;i++) board(.114,.003,.126,paper,.016,.792+i*.003,-.25+i*.002).rotation.y=.08*i;

  // The paper bag has two pinched gussets, an open mouth, and a continuous spiral on the front.
  const sheet=document.createElement('canvas'); sheet.width=sheet.height=256;
  const pen=sheet.getContext('2d');
  pen.fillStyle='#bf9977'; pen.fillRect(0,0,256,256);
  pen.strokeStyle='#933c2e';pen.lineWidth=11;pen.beginPath();
  for (let i=0;i<=850;i++) {
    const angle=i*.045, radius=3+angle*4.8;
    const u=129+Math.cos(angle)*radius, v=133+Math.sin(angle)*radius;
    if (i) pen.lineTo(u,v); else pen.moveTo(u,v);
  }
  pen.stroke();
  const print=new THREE.CanvasTexture(sheet);print.colorSpace=THREE.SRGBColorSpace;print.anisotropy=4;
  const face=new THREE.MeshStandardMaterial({map:print,emissiveMap:print,emissive:'#383029',roughness:.96,side:THREE.DoubleSide});
  const kraft=new THREE.MeshStandardMaterial({color:'#a57f5e',roughness:.97,side:THREE.DoubleSide});
  const z=.258;
  const foot=[[-.075,.79,-.126],[-.075,.79,.126],[0,.79,.126],[.070,.79,.126],[.070,.79,-.126],[0,.79,-.126]];
  const mouth=[[-.057,1.111,-.119],[-.068,1.119,.135],[.002,1.098,.103],[.059,1.113,.126],[.046,1.103,-.118],[-.001,1.093,-.091]];
  for(let i=0;i<foot.length;i++) {
    const j=(i+1)%foot.length;
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([...foot[i],...foot[j],...mouth[j],...mouth[i]],3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
    geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();
    add(geo,i===0?face:kraft,0,0,z);
  }
  return table;
}

// The low table in IMG_0214 flares to a broad lip. Reflections pick out the
// warm metal below the dark top. The small card's lettering is illegible.
export function tenantLoungeSideTable(environment,random) {
  const group=new THREE.Group();
  const bronze=new THREE.MeshStandardMaterial({color:'#817056',metalness:.62,roughness:.36,
    envMap:environment,envMapIntensity:.86});
  const edge=new THREE.MeshStandardMaterial({color:'#493e32',roughness:.49,metalness:.48});
  const rings=[[.173,.012],[.175,.035],[.211,.058],[.250,.103],[.301,.169],
    [.356,.259],[.393,.350],[.414,.434],[.412,.461],[.404,.471]];
  const body=new THREE.Mesh(new THREE.LatheGeometry(rings.map(([r,y])=>new THREE.Vector2(r,y)),48),bronze);
  body.castShadow=body.receiveShadow=true;group.add(body);
  const blank=document.createElement('canvas');blank.width=blank.height=256;
  const ctx=blank.getContext('2d'), pixels=ctx.createImageData(256,256);
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const ring=Math.hypot(x-128,y-128);
    const v=82+3*Math.sin(ring*1.80)+2*Math.sin(ring*.61)+4*random();
    pixels.data.set([v+12,v+7,v,255],(y*256+x)*4);
  }
  ctx.putImageData(pixels,0,0);
  const grain=new THREE.CanvasTexture(blank);grain.colorSpace=THREE.SRGBColorSpace;grain.anisotropy=4;
  const brushed=new THREE.MeshStandardMaterial({map:grain,metalness:.40,roughness:.43,envMap:environment});
  const top=new THREE.Mesh(new THREE.CylinderGeometry(.407,.412,.013,48),[edge,brushed,edge]);
  top.position.y=.469;top.receiveShadow=true;group.add(top);
  const silver=new THREE.MeshStandardMaterial({color:'#b6b6af',roughness:.31,metalness:.69,envMap:environment});
  const holder=new THREE.Group();holder.position.set(.026,.477,.075);holder.rotation.y=-2.04;group.add(holder);
  const mount=(w,h,d,x,y,z)=>{
    const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),silver);
    part.position.set(x,y,z);holder.add(part);return part;
  };
  mount(.143,.008,.087,0,.004,0);mount(.023,.105,.021,0,.054,0);
  const backing=mount(.164,.217,.008,0,.203,-.021);
  backing.rotation.x=-.30;
  const card=document.createElement('canvas');card.width=180;card.height=240;
  const print=card.getContext('2d');print.fillStyle='#efede2';print.fillRect(0,0,180,240);
  print.fillStyle='#68685f';
  for(const [y,w,h] of [[42,56,5],[52,82,5],[73,113,3],[81,100,3],[89,104,3],[109,92,2],[116,79,2]]){
    print.fillRect((180-w)/2,y,w,h);
  }
  for(const x of [55,102])print.fillRect(x,183,16,25);
  const map=new THREE.CanvasTexture(card);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.155,.208),new THREE.MeshStandardMaterial({map,roughness:.79}));
  face.position.z=.0046;backing.add(face);
  return group;
}
