import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { CycleGeometry, contactPatches } from './CycleGeometry.js';

const white = '#ebebe5', alloy = '#b9bfc0', rubber = '#282a2a';
const green = '#8dde56', dark = '#363b3c';
const frontAxle = .436, rearAxle = -.448, radius = .126;

// A rounded side plate extruded across the width of the vehicle.
function panel(batch, outline, width, z, color, finish = 'paint', bevel = .005) {
  const shape = new THREE.Shape();
  outline.forEach(([x,y],i) => i ? shape.lineTo(x,y) : shape.moveTo(x,y));
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape,{
    depth:width-2*bevel, bevelEnabled:true, bevelSize:bevel, bevelThickness:bevel,
    bevelSegments:2, steps:1,
  });
  batch.add(finish,color,geometry.translate(0,0,z-width/2+bevel));
}

function wheel(batch,x) {
  batch.ring(x,radius,0,radius-.028,.028,rubber,'rubber');
  batch.tube([x,radius,-.029],[x,radius,.029],.087,'#424747','metal',24);
  for (const side of [-1,1]) {
    batch.ring(x,radius,side*.030,.073,.003,alloy,'metal');
    batch.tube([x,radius,side*.028],[x,radius,side*.044],.028,dark,'metal',16);
  }
}

// Across the wheel the crown is almost flat in the middle and rolls down
// over each cheek. At the trailing end it flares to a short, sloping flap.
function rearMudguard(batch, wornSticker) {
  const sections = [
    // longitudinal station, top, bottom of the cheek, half-width
    [-.610,.146,.139,.060],[-.584,.239,.146,.055],[-.574,.258,.145,.054],
    [-.544,.268,.144,.055],[-.505,.281,.144,.056],[-.458,.284,.145,.057],
    [-.420,.278,.145,.057],[-.383,.263,.145,.056],[-.349,.235,.144,.055],
    [-.317,.185,.143,.054],[-.292,.150,.141,.051],
  ];
  const positions=[],indices=[];
  for (const [x,top,bottom,width] of sections) {
    const shoulder=Math.min(.030,(top-bottom)*.65);
    for(const [z,drop] of [[-1,bottom-top],[-1,-shoulder],[-.92,-shoulder*.48],
      [-.72,-shoulder*.13],[-.45,0],[.45,0],[.72,-shoulder*.13],
      [.92,-shoulder*.48],[1,-shoulder],[1,bottom-top]])positions.push(x,top+drop,z*width);
  }
  for(let i=1;i<sections.length;i++)for(let k=0;k<9;k++){
    const a=(i-1)*10+k;
    indices.push(a,a+1,a+10,a+1,a+11,a+10);
  }
  const shell=new THREE.BufferGeometry();
  shell.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  shell.setIndex(indices);shell.computeVertexNormals();batch.add('rubber','#383b3b',shell);
  // A slim red cap wraps the top of the rear face. The reflector below
  // has its own dark surround and molded vertical flutes.
  panel(batch,[[-.590,.248],[-.587,.260],[-.555,.264],[-.555,.253]],.093,0,'#302d2e','rubber',.002);
  panel(batch,[[-.592,.250],[-.589,.259],[-.568,.261],[-.567,.254]],.081,0,'#b0443c','paint',.0018);
  panel(batch,[[-.597,.189],[-.589,.236],[-.580,.238],[-.587,.188]],.043,0,'#23282a','rubber',.0025);
  panel(batch,[[-.598,.194],[-.591,.230],[-.586,.231],[-.592,.192]],.032,0,'#862c30','paint',.0018);
  for(const z of [-.010,-.004,.003,.010])
    batch.tube([-.598,.197,z],[-.591,.226,z],.0013,'#ae4945','paint',6);
  if(wornSticker){
    for(const [y,width] of [[.177,.020],[.166,.055],[.158,.046]]){
      const x=-.611+(y-.146)*.279;
      batch.tube([x,y,-width/2],[x,y,width/2],.0024,'#a9ada8','paint',6);
    }
  }
}

function scooter(batch,darkConsole) {
  wheel(batch,frontAxle);
  wheel(batch,rearAxle);
  // The cast chassis turns up under the stem. The battery is a distinct,
  // removable pack carried low behind it, above the rubber footboard.
  panel(batch,[[-.46,.139],[.18,.137],[.247,.181],[.344,.50],
    [.403,.519],[.42,.458],[.313,.157],[.235,.102],[-.43,.101]],.144,0,white);
  panel(batch,[[.194,.230],[.258,.198],[.293,.211],[.349,.416],
    [.335,.450],[.273,.464],[.246,.442]],.137,0,'#bfc4c1','metal',.012);
  panel(batch,[[-.355,.144],[.164,.145],[.193,.152],[.161,.159],[-.347,.158]],.137,0,dark,'rubber',.003);
  for (let i=0;i<13;i++) {
    const x=-.32+i*.038;
    batch.tube([x,.16,-.058],[x+.018,.16,.058],.002,'#595d5d','rubber',5);
  }
  rearMudguard(batch,darkConsole);
  for (const side of [-1,1]) {
    // Flat alloy swingarm and its exposed pivot sit across the lower cover.
    panel(batch,[[-.493,.113],[-.503,.129],[-.494,.144],[-.284,.149],
      [-.274,.137],[-.283,.118]],.014,side*.066,alloy,'metal',.003);
    batch.tube([rearAxle,.129,side*.072],[rearAxle,.129,side*.077],.014,dark,'metal',12);
    batch.tube([frontAxle,.125,side*.045],[.390,.327,side*.042],.022,white);
  }
  // The carrying loop rises out of the pack, leaving daylight below its grip.
  batch.bend([[.282,.446,-.044],[.284,.482,-.040],[.282,.495,-.027],
    [.282,.496,.025],[.284,.482,.040],[.282,.446,.044]],.008,'#c6cdcc','metal');

  // Short painted crown over the front suspension, visible beyond the pack.
  panel(batch,[[.373,.305],[.376,.325],[.406,.341],[.466,.338],[.489,.322],
    [.489,.304],[.461,.316],[.415,.318]],.119,0,white,'paint',.005);
  const neck=[.379,.51,0], console=[.221,1.176,0];
  batch.tube([.409,.303,0],neck,.044,white);
  batch.tube(neck,console,.036,darkConsole ? '#303534' : green);
  const stemAt = (height,z=0) => [
    neck[0] + (console[0]-neck[0]) * (height-neck[1]) / (console[1]-neck[1]), height, z,
  ];
  batch.tube(stemAt(.586),stemAt(.626),.039,dark,'rubber');
  if (darkConsole) {
    // The black handlebar unit in IMG_0212 has a broad lime housing set
    // alongside its exposed black mast and a short green sleeve at the fork.
    batch.tube(stemAt(.494),stemAt(.592),.044,green);
    for (const side of [-1,1]) {
      const shift = side*.030;
      panel(batch,[[.290,.665],[.332,.682],[.314,.760],[.276,.990],[.244,1.016],
        [.219,1.006],[.220,.935],[.264,.701]],.041,shift,green,'paint',.008);
      panel(batch,[[.266,.749],[.281,.750],[.251,.930],[.237,.928]],
        .003,side*.054,'#59674f','rubber',.001);
    }
  } else {
    batch.tube(stemAt(.844),stemAt(.987),.041,green);
    // Perforations and a loop on the rider-facing side of the green unit.
    for (const height of [.548,.581,.638,.665]) {
      const [x,y]=stemAt(height);
      batch.tube([x,y,-.035],[x,y,-.038],.005,'#394938','rubber',8);
    }
    batch.bend([[.346,.774,-.033],[.362,.748,-.051],[.364,.712,-.050],
      [.347,.699,-.044],[.327,.710,-.039],[.319,.739,-.034]],.005,'#343c39','rubber');
  }
  // Recessed ID strip and reflective dashes on both sides of the head tube.
  for (const side of [-1,1]) {
    const [x0,y0]=stemAt(.805);
    const [x1,y1]=stemAt(1.084);
    panel(batch,[[x0-.010,y0],[x1-.010,y1],[x1+.010,y1],[x0+.010,y0]],
      .004,side*.042,'#303a35','rubber',.001);
    for (const y of [.839,.858,.877,1.042]) {
      const [x]=stemAt(y);
      batch.tube([x-.006,y,side*.046],[x+.006,y+.003,side*.046],.0024,white);
    }
    const [x,y]=stemAt(.695);
    batch.tube([x,y,side*.034],[x,y,side*.039],.017,dark,'rubber',16);
    batch.tube([x,y,side*.038],[x,y,side*.041],.010,green,'paint',16);
    const [amberX,amberY]=stemAt(.513);
    batch.tube([amberX,amberY,side*.041],[amberX,amberY,side*.046],.014,'#da9b4c');
    // Raised battery casing, with a dark gasket and textured silver face.
    panel(batch,[[.211,.254],[.248,.234],[.268,.237],[.323,.402],
      [.310,.425],[.271,.43]],.007,side*.070,'#686e6d','rubber',.002);
    panel(batch,[[.219,.256],[.254,.242],[.264,.247],[.315,.400],
      [.305,.417],[.276,.422]],.007,side*.074,'#c5cbca','metal',.003);
    for (let i=0;i<6;i++) {
      const y=.271+i*.022, x=.242+i*.0065;
      batch.tube([x,y,side*.078],[x+.011,y+.005,side*.078],.0018,alloy,'metal',5);
    }
    batch.tube([frontAxle,.145,side*.049],[.404,.252,side*.047],.016,dark,'rubber');
    batch.tube([.404,.252,side*.047],[.394,.294,side*.044],.012,alloy,'metal');
  }
  const barCover=darkConsole ? dark : green;
  batch.tube([.221,1.171,-.128],[.221,1.171,.128],.027,barCover);
  batch.oval([.217,1.185,0],[.055,.015,.064],dark);
  batch.oval([.212,1.199,0],[.029,.003,.026],'#697975');
  batch.tube([.241,1.157,0],[.267,1.158,0],.019,'#e9ede1','metal',12);
  for (const side of [-1,1]) {
    batch.tube([.221,1.171,side*.125],[.203,1.165,side*.242],.017,rubber,'rubber');
    batch.bend([[.238,1.16,side*.105],[.257,1.133,side*.144],
      [.258,1.127,side*.206]],.0055,dark,'metal');
  }
  batch.bend([[.246,1.14,-.105],[.293,1.065,-.114],[.269,1.013,-.048],
    [.268,.959,-.032]],.004,rubber,'rubber');
  // The double-legged stand, visible below the leading edge of the deck.
  for (const side of [-1,1]) {
    batch.bend([[.145,.114,side*.042],[.104,.027,side*.067],
      [.057,.009,side*.080]],.007,dark,'metal');
  }
}

// The single-frame door photograph resolves the line on the white casting.
// Share one small transparent print across the two sides of both rentals.
function scooterMarkings(transforms) {
  const sheet = document.createElement('canvas');
  sheet.width=512; sheet.height=256;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle='#505653';
  ctx.font='500 46px Arial, sans-serif';
  ctx.textAlign='center'; ctx.textBaseline='middle';
  ctx.fillText('On Lime + Uber',256,33,490);
  // The rear face of the removable pack is a rounded, mottled silver cover.
  // Put its finish in the same atlas as the print so both rentals share a draw.
  ctx.save();
  ctx.beginPath(); ctx.roundRect(4,72,252,181,16); ctx.clip();
  const cast=ctx.createLinearGradient(0,72,256,210);
  for (const [offset,col] of [[0,'#d3d6d4'],[.14,'#bdc3c2'],[.7,'#a8b0b1'],[1,'#d0d2cb']])
    cast.addColorStop(offset,col);
  ctx.fillStyle=cast; ctx.fillRect(4,72,252,181);
  let seed=213;
  const sample=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for (let i=0; i<4100; i++) {
    ctx.fillStyle=i%3 ? 'rgba(67,71,73,.13)' : 'rgba(238,238,231,.22)';
    ctx.fillRect(4+sample()*252,72+sample()*181,1+sample()*2,.6+sample()*1.8);
  }
  ctx.strokeStyle='rgba(238,237,228,.72)'; ctx.lineWidth=3;
  ctx.beginPath(); ctx.roundRect(6,74,248,177,14); ctx.stroke();
  ctx.restore();
  // The curbside scooter alone has a torn mint sticker. Its small printed
  // marks are indistinct in the photograph. The right half of the atlas
  // is unused by the silver pack cover.
  ctx.save();ctx.translate(269,77);
  const contour=[[1,146],[10,121],[17,93],[37,57],[50,32],[65,17],[81,10],
    [92,20],[99,17],[103,25],[110,24],[109,13],[118,12],[125,20],[136,18],[140,30],[150,25],[163,41],
    [167,54],[178,69],[184,89],[182,101],[191,120],[188,130],[193,145],
    [181,148],[147,143],[133,148],[95,144],[65,149],[38,145]];
  ctx.beginPath();
  contour.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.clip();
  ctx.fillStyle='#afd0ad';ctx.fillRect(0,0,200,154);
  for(let i=0;i<750;i++){
    ctx.fillStyle=i%5?'rgba(69,105,92,.19)':'rgba(195,214,185,.49)';
    ctx.fillRect(sample()*195,sample()*149,1+sample()*3,1+sample()*4);
  }
  for(const [x,y,w,h] of [[32,93,29,9],[51,81,12,13],[60,65,15,5],[83,31,33,5],[90,39,21,4],[99,117,52,3]]){
    ctx.fillStyle='#5b826e';ctx.fillRect(x,y,w,h);
  }
  ctx.fillStyle='#b9cfb8';ctx.fillRect(121,66,31,34);
  for(let j=0;j<9;j++)for(let k=0;k<8;k++)if(sample()>.45){
    ctx.fillStyle='#60776e';ctx.fillRect(123+3.4*k,68+3.4*j,3,3);
  }
  ctx.globalCompositeOperation='destination-out';
  for(let i=0;i<40;i++){
    const x=sample()*189,y=sample()*148;
    ctx.fillRect(x,y,1+sample()*3.5,1+sample()*3);
  }
  ctx.restore();
  const print=new THREE.CanvasTexture(sheet);
  print.colorSpace=THREE.SRGBColorSpace;
  print.anisotropy=4;
  const parts=[];
  for (const [index,transform] of transforms.entries()) {
    for (const side of [-1,1]) {
      const along=new THREE.Vector3(-.34,-.94,0).normalize();
      const normal=new THREE.Vector3(0,0,side);
      const up=normal.clone().cross(along);
      const frame=new THREE.Matrix4().makeBasis(along,up,normal);
      frame.setPosition(.313,.305,side*.073);
      const letters=new THREE.PlaneGeometry(.289,.036);
      const uv=letters.attributes.uv;
      for(let j=0;j<uv.count;j++)uv.setY(j,.75+uv.getY(j)*.25);
      parts.push(letters.applyMatrix4(frame).applyMatrix4(transform));
      if(poses[index].darkConsole){
        const patch=new THREE.PlaneGeometry(.170,.102);
        const uv=patch.attributes.uv;
        for(let j=0;j<uv.count;j++){
          const u=side>0?uv.getX(j):1-uv.getX(j);
          uv.setXY(j,(269+196*u)/512,(256-77-150*(1-uv.getY(j)))/256);
        }
        patch.rotateY(side>0?0:Math.PI);
        patch.translate(-.463,.202,side*.0577);
        parts.push(patch.applyMatrix4(transform));
      }
    }
    const across=new THREE.Vector3(0,0,1), rise=new THREE.Vector3(.245,1,0).normalize();
    const coverFrame=new THREE.Matrix4().makeBasis(across,rise,across.clone().cross(rise));
    coverFrame.setPosition(.204,.332,0);
    const cover=new THREE.PlaneGeometry(.124,.194), uv=cover.attributes.uv;
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*.51,uv.getY(j)*.72);
    parts.push(cover.applyMatrix4(coverFrame).applyMatrix4(transform));
  }
  const geometry=mergeGeometries(parts);
  parts.forEach(part=>part.dispose());
  return new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
    map:print,transparent:true,depthWrite:false,roughness:.64,
    emissive:'#737976',emissiveMap:print,emissiveIntensity:.52,
  }));
}

// A few folded leaves rest between the rear wheels in the doorway view.
function curbLeaves(batch) {
  batch.transform.identity();
  for (const [x,z,yaw,length,tint] of [
    [4.76,13.37,-.35,.104,'#8b9251'],[4.70,13.40,.48,.094,'#878e4a'],
    [4.73,13.36,1.0,.061,'#9c9461'],[4.66,13.38,-.71,.052,'#7d8048'],
    [5.06,13.57,.29,.092,'#98a35d'],[5.10,13.56,-.45,.054,'#87934f'],
  ]) {
    const blade=new THREE.BufferGeometry();
    // Midrib slightly above each side, tip curling back up off the stone.
    blade.setAttribute('position',new THREE.Float32BufferAttribute([
      -.48,0,0, -.24,.028,.15, .12,.013,.20, .51,.084,.04,
      .13,.022,-.16, -.22,.037,-.14, -.02,.11,.022,
    ],3));
    blade.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);
    blade.computeVertexNormals();
    batch.add('rubber',tint,blade.scale(length,length,length).rotateY(yaw).translate(x,.002,z));
  }
}

// Local +x points toward the front wheel. Poses in metres are estimated
// from the separation and overlap of the wheels in the lobby photograph.
const poses = [
  {x:5.24,z:13.93,yaw:-.73,darkConsole:false},
  {x:4.55,z:14.25,yaw:-.82,darkConsole:true},
];

export function addParkedScooters(parent,colliders,environment) {
  const batch=new CycleGeometry(), contacts=[], transforms=[];
  for (const {x,z,yaw,darkConsole} of poses) {
    batch.transform.makeRotationY(yaw).setPosition(x,0,z);
    transforms.push(batch.transform.clone());
    scooter(batch,darkConsole);
    // Three short blocks along the diagonal leave room beside each footboard.
    for (const [station,halfWidth] of [[-.36,.11],[0,.12],[.35,.24]]) {
      const bounds=new THREE.Box3(
        new THREE.Vector3(station-.19,0,-halfWidth),
        new THREE.Vector3(station+.19,1.2,halfWidth)
      ).applyMatrix4(batch.transform);
      colliders.push({name:'Parked scooter',minX:bounds.min.x,maxX:bounds.max.x,
        minZ:bounds.min.z,maxZ:bounds.max.z,top:station>.1 ? 1.20 : .29});
    }
    // Keep the granite joints visible beneath the low deck. Use the same
    // local stations as the wheel and stand geometry, including the yaw.
    function shade(station,offset,rx,rz,opacity) {
      const p=new THREE.Vector3(station,0,offset).applyMatrix4(batch.transform);
      contacts.push([p.x,p.z,rx,rz,opacity,yaw]);
    }
    for (const axle of [frontAxle,rearAxle]) {
      shade(axle,0,.23,.135,.32);
      shade(axle,0,.119,.066,.64);
      shade(axle,0,.057,.033,.88);
    }
    for (const side of [-1,1]) shade(.057,.08*side,.055,.05,.84);
    shade(-.055,0,.60,.24,.32);
    shade(-.055,0,.445,.122,.49);
  }
  curbLeaves(batch);
  const group=batch.finish('Spear curb scooters',environment);
  group.add(contactPatches(contacts),scooterMarkings(transforms));
  parent.add(group);
}
