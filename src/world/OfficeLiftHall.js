import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// The long mat in the 0:00 and 1:18 views has continuous dark channels and
// short broken rows of pile. Generate a tile in metres, independent of mat length.
function bankPile() {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(256,256);
  let seed=78;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const ribTone=Array.from({length:24},()=>noise());
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const shift=1.7*Math.sin(y*Math.PI/128+1.3*Math.sin(x*Math.PI/32))+.83*Math.sin(y*Math.PI/32+x*Math.PI/64);
    const phase=(256+x+shift)*24/256, rib=Math.floor(phase)%24;
    const crown=Math.sin(Math.PI*(phase-Math.floor(phase)))**.75;
    const stitch=.5+.5*Math.cos(2*Math.PI*y/8+ribTone[rib]*3);
    const v=23+crown*(18+29*ribTone[rib]+19*stitch)+14*(noise()-.5);
    const i=(y*256+x)*4;
    pixels.data[i]=v;pixels.data[i+1]=v;pixels.data[i+2]=v+2;pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=8;
  return map;
}

// Two stacked legends on the steel return, facing down the lift bank.
export function officeJambPlate(letter) {
  const canvas=document.createElement('canvas');
  canvas.width=80; canvas.height=112;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#181818'; ctx.fillRect(0,0,80,112);
  ctx.fillStyle='#ece9dd'; ctx.font='39px Helvetica, sans-serif'; ctx.textAlign='center';
  ctx.fillText('17',40,43); ctx.fillRect(4,55,72,2);
  ctx.fillText(letter,40,99);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(.090,.130),new THREE.MeshBasicMaterial({map}));
  plate.rotation.y=Math.PI;
  return plate;
}

export function fitOfficeLanding(group,hall,center,bankCenter,plane,finishMap) {
  const width=hall.maxX-hall.minX, length=hall.maxZ-hall.minZ+.2;
  const stone=finishMap(new URL('./textures/hall-honed-stone.webp',import.meta.url).href);
  stone.repeat.set(width/3,length/3);
  plane(width,length,new THREE.MeshStandardMaterial({map:stone,roughness:.58,emissive:'#888377',emissiveMap:stone,emissiveIntensity:.40}),
    center,.002,(hall.minZ+hall.maxZ)/2);

  const edge=new THREE.MeshStandardMaterial({color:'#343335',roughness:.82});
  plane(1.65,6,edge,center,.005,bankCenter);
  const pile=bankPile();
  pile.repeat.set(1.624/.204,5.974/.204);
  plane(1.624,5.974,new THREE.MeshStandardMaterial({name:'Office lift bank ribbed pile',
    map:pile,bumpMap:pile,bumpScale:.0016,roughness:.97}),center,.006,bankCenter);

  // The front and rear thresholds in the same walkthrough read as charcoal
  // carpet tiles. The quarter turns and half-metre pitch are estimates.
  const cloth=finishMap(new URL('./textures/office-loop-carpet.webp',import.meta.url).href);
  const fabric=new THREE.MeshStandardMaterial({name:'Office threshold carpet',
    color:'#c6c8cc',map:cloth,bumpMap:cloth,bumpScale:.0013,roughness:.98,vertexColors:true,
    emissive:'#706e71',emissiveMap:cloth,emissiveIntensity:.36});
  // One mesh per mat. Alternate nap by rotating UVs within each square.
  for(const z of [hall.minZ+.63,hall.maxZ-.63]){
    const w=width-.05,h=1.22, x0=-w/2, z0=-h/2, pos=[],uv=[],colors=[];
    for(let row=0;row<Math.ceil(h/.5);row++)for(let col=0;col<Math.ceil(w/.5);col++){
      const x=col*.5,z1=row*.5, dx=Math.min(.5,w-x),dz=Math.min(.5,h-z1);
      for(const [u,v] of [[0,0],[0,dz],[dx,0],[dx,0],[0,dz],[dx,dz]]){
        pos.push(x0+x+u,.006,z0+z1+v);
        // Short pile changes value across the quarter turns. Inside the
        // front recess the oak threshold is shaded in the 0:04 frame.
        const depth=(z1+v)/h;
        const shade=z>bankCenter ? 1-.30*depth : 1;
        const nap=(row+col)%2 ? .85 : 1;
        colors.push(shade*nap,shade*nap,shade*nap);
        if((row+col)%2)uv.push(2*v,2*u);else uv.push(2*u,1-2*v);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const mat=new THREE.Mesh(geo,fabric);
    mat.position.set(center,0,z);mat.receiveShadow=true;group.add(mat);
  }
}

// At 0:04 the right-hand leaf carries the lock. Both glazed openings have a
// narrow stop, a taller kick rail and continuous oak stiles. All depths are
// estimates. Keep the leaf and its hardware on the existing moving hinge.
export function officeEntranceLeaf(side,width,oak,glass) {
  const leaf=new THREE.Group();
  leaf.scale.x=-side;
  const bead=new THREE.MeshStandardMaterial({color:'#aa865e',roughness:.52});
  const nickel=new THREE.MeshStandardMaterial({color:'#b7b7ae',metalness:.47,roughness:.36,emissive:'#504f48'});
  const dark=new THREE.MeshStandardMaterial({color:'#514b40',roughness:.67});
  const parts=new Map();
  function add(mat,geo,x,y,z){
    geo.translate(x,y,z);
    if(mat===oak){
      const pos=geo.attributes.position,uv=geo.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,(pos.getX(i)+side*.13)/.75,pos.getY(i)/1.9);
    }
    if(!parts.has(mat))parts.set(mat,[]);
    parts.get(mat).push(geo.index?geo.toNonIndexed():geo);
  }
  const box=(mat,w,h,d,x,y,z)=>add(mat,new THREE.BoxGeometry(w,h,d),x,y,z);
  const height=2.30,thickness=.045,stile=.129,base=.231,head=.195;
  const opening=width-2*stile, paneHeight=height-head-base, paneY=base+paneHeight/2;
  for(const x of [stile/2,width-stile/2])box(oak,stile,height,thickness,x,height/2,0);
  box(oak,opening,base,thickness,width/2,base/2,0);
  box(oak,opening,head,thickness,width/2,height-head/2,0);
  const pane=new THREE.Mesh(new THREE.BoxGeometry(opening,paneHeight,.008),glass);
  pane.position.set(width/2,paneY,0);pane.renderOrder=2;leaf.add(pane);
  for(const face of [-1,1]){
    const stopZ=face*.010;
    for(const x of [stile+.004,width-stile-.004])box(bead,.008,paneHeight,.014,x,paneY,stopZ);
    for(const y of [base+.004,height-head-.004])box(bead,opening,.008,.014,width/2,y,stopZ);
    if(side!==-1)continue;
    box(nickel,.010,height,.004,width-.005,height/2,face*.024);
    const x=width-.065, plane=face*.025;
    add(nickel,new RoundedBoxGeometry(.086,.224,.008,2,.004),x,.991,plane);
    const disc=(mat,radius,depth,y,z)=>add(mat,new THREE.CylinderGeometry(radius,radius,depth,20)
      .rotateX(Math.PI/2),x,y,z);
    disc(dark,.022,.003,1.045,face*.030);
    disc(nickel,.018,.005,1.045,face*.032);
    box(dark,.003,.009,.002,x,1.045,face*.035);
    disc(nickel,.021,.015,.954,face*.034);
    box(nickel,.016,.018,.044,x,.954,face*.056);
    add(nickel,new RoundedBoxGeometry(.105,.014,.021,2,.005),x-.046,.955,face*.076);
  }
  for(const [mat,pieces] of parts){
    const mesh=new THREE.Mesh(mergeGeometries(pieces),mat);
    mesh.castShadow=mesh.receiveShadow=true;leaf.add(mesh);
    for(const piece of pieces)piece.dispose();
  }
  return leaf;
}

// Paired grilles visible above the exit at 1:18, about 1.08 m across.
// The dark throat remains visible between the angled aluminum blades.
export function landingAirReturn(){
  const group=new THREE.Group(), pieces=[];
  const trim=new THREE.MeshStandardMaterial({color:'#b9bab4',roughness:.51,metalness:.26,emissive:'#55554f'});
  const throat=new THREE.Mesh(new THREE.BoxGeometry(1.08,.255,.015),
    new THREE.MeshStandardMaterial({color:'#50524e',roughness:.82}));
  throat.position.z=-.0075;group.add(throat);
  for(const x of [-.536,0,.536])
    pieces.push(new THREE.BoxGeometry(.012,.257,.024).translate(x,0,-.015));
  for(const y of [-.124,.124])
    pieces.push(new THREE.BoxGeometry(1.08,.011,.024).translate(0,y,-.015));
  // Both fine grids are visible in the full-resolution frame. Batch the
  // separators with the frame so the two grilles use one metal draw call.
  for(const x of [-.269,.269]){
    for(let j=0;j<33;j++)
      pieces.push(new THREE.BoxGeometry(.004,.235,.017).translate(x-.245+j*.0153,0,-.021));
    for(let j=0;j<14;j++)
      pieces.push(new THREE.BoxGeometry(.520,.005,.019).rotateX(-.30)
        .translate(x,-.110+j*.017,-.015));
  }
  group.add(new THREE.Mesh(mergeGeometries(pieces),trim));
  for(const part of pieces)part.dispose();
  return group;
}

// The green EXIT floats in a clear blade hung inside the front entry ceiling.
export function officeExitBlade(){
  const group=new THREE.Group(), w=.35,h=.196;
  const mount=new THREE.Mesh(new THREE.BoxGeometry(w+.025,.045,.054),
    new THREE.MeshStandardMaterial({color:'#b6b9b0',metalness:.32,roughness:.46}));
  mount.position.y=-.022;group.add(mount);
  const acrylic=new THREE.Mesh(new THREE.BoxGeometry(w,h,.009),new THREE.MeshBasicMaterial({
    color:'#9bffc5',transparent:true,opacity:.18,depthWrite:false}));
  acrylic.position.y=-.042-h/2;group.add(acrylic);
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=144;
  const ctx=canvas.getContext('2d');
  ctx.shadowColor='#29ff81';ctx.shadowBlur=7;ctx.fillStyle='#61ff9b';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 107px Helvetica, Arial, sans-serif';
  ctx.fillText('EXIT',128,77,215);
  ctx.shadowBlur=0;ctx.strokeStyle='#94ffc1';ctx.lineWidth=2;ctx.strokeRect(2,2,252,140);
  const ink=new THREE.CanvasTexture(canvas);ink.colorSpace=THREE.SRGBColorSpace;ink.anisotropy=8;
  const lettering=new THREE.MeshBasicMaterial({map:ink,transparent:true,depthWrite:false,toneMapped:false});
  const face=new THREE.PlaneGeometry(w,h);
  for(const side of [-1,1]){
    const text=new THREE.Mesh(face,lettering);
    text.rotation.y=side<0?Math.PI:0;text.position.set(0,acrylic.position.y,side*.005);
    group.add(text);
  }
  return group;
}
