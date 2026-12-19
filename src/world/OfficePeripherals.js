import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The desk GLB batches the birch slab and the metal lift frame into one
// vertex-colored mesh. Their UVs use separate areas of the same texture.
export function finishWorktops(desks) {
  const map=new THREE.TextureLoader().load(new URL('./textures/office-birch-worktop.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const birch=new THREE.Color('#d1b898'), edge=new THREE.Color('#b58f64'), seen=new Set();
  for(const {obj} of desks) obj.traverse(mesh=>{
    if(!mesh.isMesh || seen.has(mesh.geometry))return;
    seen.add(mesh.geometry);
    const geo=mesh.geometry, {position,normal,color}=geo.attributes;
    if(!color || mesh.material.map)return;
    const coords=new Float32Array(position.count*2);
    let hasBirch=false;
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      const wood=y>.70 && color.getX(i)>1.4*color.getZ(i);
      let u=.50,v=.05;
      if(wood){
        hasBirch=true;
        const tint=Math.abs(normal.getY(i))>.66 ? birch : edge;
        color.setXYZ(i,tint.r,tint.g,tint.b);
        if(Math.abs(normal.getY(i))>.66){
          u=.02+.96*(x/1.50+.5);v=.24+.74*(z/.75+.5);
        }else{
          u=.02+.96*(Math.abs(normal.getX(i))>.66 ? z/.75+.5 : x/1.50+.5);
          v=.12+.075*THREE.MathUtils.clamp((y-.704)/.036,0,1);
        }
      }
      coords[2*i]=u;coords[2*i+1]=v;
    }
    if(hasBirch){
      geo.setAttribute('uv',new THREE.BufferAttribute(coords,2));
      color.needsUpdate=true;mesh.material.map=map;mesh.material.needsUpdate=true;
    }
  });
}

// At 0:43 in the walkthrough the lumbar brace shows through the tensioned
// mesh. The chair asset has a distinct vertex color for that fabric.
export function finishDeskChairBacks(chairs){
  if(!chairs.length)return;
  const fabric=document.createElement('canvas');
  fabric.width=fabric.height=128;
  const ctx=fabric.getContext('2d');
  for(let y=0;y<128;y+=8){
    ctx.fillStyle='#bfc3c5';ctx.fillRect(0,y,128,3.5);
    ctx.fillStyle='#e6e8e5';ctx.fillRect(0,y,128,1);
  }
  for(let col=0;col<10;col++){
    const x=col*12.8;
    ctx.fillStyle='#d2d2d0';ctx.fillRect(x,0,5.4,128);
    for(let y=0;y<128;y+=16){
      ctx.fillStyle='#f0f1ed';ctx.fillRect(x+.7,y,1.8,9);
      ctx.fillStyle='#adb3b5';ctx.fillRect(x,y+9,5.4,2);
    }
  }
  // The solid seat, frame and wheels sample one opaque white texel.
  ctx.fillStyle='#fff';ctx.fillRect(0,0,5,5);
  const map=new THREE.CanvasTexture(fabric);
  map.colorSpace=THREE.SRGBColorSpace;map.wrapS=map.wrapT=THREE.RepeatWrapping;map.anisotropy=8;
  const yarn=new THREE.Color('#42474a'),seen=new Set(),finishes=new Map();
  for(const {obj} of chairs)obj.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const geo=mesh.geometry,{position,color}=geo.attributes;
    if(!color || !position || Array.isArray(mesh.material))return;
    if(!seen.has(geo)){
      const uv=new Float32Array(position.count*2);
      for(let i=0;i<position.count;i++){
        const woven=Math.abs(color.getX(i)-yarn.r)<.001 && Math.abs(color.getY(i)-yarn.g)<.001;
        uv[2*i]=woven ? position.getX(i)/.052 : 2.5/128;
        uv[2*i+1]=woven ? position.getY(i)/.054 : 1-2.5/128;
      }
      geo.setAttribute('uv',new THREE.BufferAttribute(uv,2));seen.add(geo);
    }
    if(!finishes.has(mesh.material)){
      const material=mesh.material.clone();
      material.name='Office task chair weave';material.map=map;material.alphaTest=.36;
      finishes.set(mesh.material,material);
    }
    mesh.material=finishes.get(mesh.material);
  });
}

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

// Matt's reverse view at 0:55–0:56 shows this group only on the end desk
// beside the lounge. The cable ends below the worktop are hidden by the leg.
export function loungeDeskAccessories(){
  const group=new THREE.Group(), soft=[], hard=[];
  group.name='Headset and mug at the lounge desk';
  // From the chair the adapter cable drops over the right end of the desk.
  group.scale.x=-1;
  const add=(parts,geo,color)=>parts.push(tint(geo,color));
  const cord=(parts,points,radius,color,steps=20)=>{
    const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    add(parts,new THREE.TubeGeometry(path,steps,radius,6,false),color);
  };
  const turned=(section,n=32)=>new THREE.LatheGeometry(section.map(v=>new THREE.Vector2(...v)),n);
  const cupX=-.51,cupZ=-.01;
  add(hard,turned([[0,.001],[.036,.001],[.038,.004],[.039,.032],[0,.032]])
    .translate(cupX,0,cupZ),'#936644');
  add(hard,turned([[.039,.032],[.042,.036],[.048,.094],[.047,.098],[.044,.098],
    [.043,.094],[.037,.041],[0,.039]]).translate(cupX,0,cupZ),'#cf8d89');
  cord(hard,[[-.041,.078],[-.060,.078],[-.068,.063],[-.063,.046],[-.040,.046]]
    .map(([x,y])=>[cupX+x,y,cupZ]),.005,'#c68b87');

  // Cushioned ears rest on their sides. A padded band curves around the
  // back, with two red yokes and a flexible boom ending in a foam capsule.
  const hx=-.46,hz=.18;
  for(const side of [-1,1]){
    const cup=turned([[0,-.018],[.034,-.018],[.046,-.011],[.048,.002],
      [.043,.014],[.031,.021],[0,.022]],28);
    cup.scale(1,1,1.22).rotateZ(-side*Math.PI/2).translate(hx+side*.073,.045,hz);
    add(soft,cup,'#343336');
    const pad=new THREE.TorusGeometry(.034,.008,8,28).scale(1,1.21,1)
      .rotateY(Math.PI/2).rotateX(Math.PI/2).translate(hx+side*.056,.045,hz);
    add(soft,pad,'#242326');
    cord(hard,[[side*.085,.044,-.050],[side*.091,.071,-.025],
      [side*.092,.072,.016],[side*.084,.051,.043]].map(([x,y,z])=>[hx+x,y,hz+z]),.0033,'#944249');
    for(const dx of [-1,1]){
      const slash=new THREE.BoxGeometry(.0018,.019,.003).rotateX(dx*.53)
        .translate(hx+side*.095,.045,hz+.002);
      add(hard,slash,'#a54048');
    }
  }
  const bandPath=new THREE.CatmullRomCurve3([[-.080,.065,-.030],[-.084,.050,-.099],
    [-.053,.020,-.147],[.019,.017,-.158],[.070,.036,-.114],[.084,.063,-.028]]
    .map(([x,y,z])=>new THREE.Vector3(hx+x,y,hz+z)));
  const band=new THREE.TubeGeometry(bandPath,32,.010,10,false);
  const pos=band.attributes.position;
  for(let row=0;row<=32;row++){
    const center=bandPath.getPointAt(row/32);
    for(let j=0;j<=10;j++){
      const index=row*11+j;
      pos.setXYZ(index,center.x+.73*(pos.getX(index)-center.x),
        center.y+1.62*(pos.getY(index)-center.y),center.z+.73*(pos.getZ(index)-center.z));
    }
  }
  band.computeVertexNormals();add(soft,band,'#302d30');
  cord(soft,[[hx-.083,.042,hz+.034],[hx-.115,.014,hz+.064],
    [hx-.107,.008,hz+.090],[hx-.070,.009,hz+.116]],.0024,'#363437');
  add(soft,new THREE.SphereGeometry(1,12,8).scale(.013,.008,.008)
    .translate(hx-.069,.010,hz+.115),'#252527');

  const adapter=new THREE.BoxGeometry(.081,.014,.041).rotateY(-.18).translate(-.644,.008,.094);
  add(hard,adapter,'#b2afad');
  for(const z of [.086,.105]){
    add(soft,new THREE.BoxGeometry(.013,.007,.010).translate(-.687,.009,z),'#29282a');
  }
  cord(soft,[[hx+.071,.041,hz-.045],[hx+.095,.013,hz-.059],[-.358,.003,.092],
    [-.424,.004,.047],[-.535,.004,.044],[-.598,.006,.083]],.00175,'#393739');
  for(const [z,end,side] of [[.086,-.41,-.771],[.105,-.53,-.799]]){
    cord(soft,[[-.68,.010,z],[-.718,.013,z-.013],[-.746,.012,z],
      [side,-.027,z+.021],[side-.010,-.14,z+.047],[side+.015,end,z+.082]],.0021,'#333236');
  }
  for(const [parts,roughness] of [[soft,.78],[hard,.41]]){
    const mesh=new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness}));
    mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);
  }
  return group;
}

// At 0:43 the desk foot and chair caster bracket a pale, tapered wastebasket.
// The clear liner folds back over a narrow rim. Dimensions are estimated.
export function windowDeskBasket() {
  const basket=new THREE.Group();
  basket.name='Raised desk wastebasket';
  const turn=points=>new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),48);
  const metal=new THREE.MeshStandardMaterial({color:'#b5b4b1',emissive:'#42413f',metalness:.24,roughness:.50});
  const foot=new THREE.Mesh(turn([[0,0],[.094,0],[.099,.009],[.100,.024],[.094,.03],[0,.03]]),metal);
  const lip=new THREE.Mesh(turn([[.125,.30],[.131,.304],[.132,.309],
    [.130,.312],[.124,.311],[.123,.308],[.125,.30]]),metal);
  basket.add(foot,lip);
  const plastic=new THREE.MeshStandardMaterial({color:'#dededa',roughness:.55,
    emissive:'#383837',transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide});
  const shell=new THREE.Mesh(turn([[.097,.023],[.129,.305]]),plastic);
  basket.add(shell);
  const points=[],faces=[],n=72;
  for(let i=0;i<n;i++){
    const a=i*2*Math.PI/n;
    const fold=Math.sin(8*a+.7*Math.sin(3*a)),ripple=.004*Math.cos(5*a);
    for(const [r,h] of [[.080,.036],[.096,.13],[.119,.266],[.132,.319],[.136,.289],[.135,.267],[.133,.231]]){
      const r1=r+.006*fold+.0025*Math.sin(15*a+10*h);
      const lift=h>.19 ? .010*fold+ripple+.010*Math.cos(3*a) : 0;
      points.push(r1*Math.cos(a),h+lift,r1*Math.sin(a));
    }
    for(let j=0;j<6;j++){
      const k=i*7+j,l=((i+1)%n)*7+j;
      faces.push(k,k+1,l,l,k+1,l+1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  const film=plastic.clone();
  film.color.set('#eeeeea');film.opacity=.49;film.roughness=.43;film.emissive.set('#7b7977');
  basket.add(new THREE.Mesh(geo,film));
  // A folded pale sheet and its muted pink underside show through the liner.
  const paper=new THREE.BufferGeometry();
  paper.setAttribute('position',new THREE.Float32BufferAttribute([
    -.071,.047,-.052, .068,.052,-.045, .043,.114,.007, -.077,.096,.014,
    .057,.061,.074, -.057,.058,.064
  ],3));
  paper.setIndex([0,1,2,0,2,3,3,2,4,3,4,5]);
  paper.addGroup(0,6,0);paper.addGroup(6,6,1);
  paper.computeVertexNormals();
  const sheet=new THREE.Mesh(paper,['#ede7db','#c7979a'].map(color=>
    new THREE.MeshStandardMaterial({color,roughness:.92,side:THREE.DoubleSide})));
  basket.add(sheet);
  return basket;
}
