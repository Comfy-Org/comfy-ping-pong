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
  // Rear wheel cover, green side inserts, and a tail lamp on the trailing face.
  panel(batch,[[-.596,.135],[-.582,.216],[-.55,.26],[-.496,.283],
    [-.429,.286],[-.367,.264],[-.321,.221],[-.288,.152],[-.326,.154],
    [-.362,.206],[-.421,.233],[-.479,.234],[-.541,.207],[-.555,.144]],.109,0,dark,'rubber');
  for (const side of [-1,1]) {
    // Only the curbside unit still carries the pale green rear insert.
    const insert = darkConsole ? '#93bf9d' : '#323638';
    panel(batch,[[-.553,.167],[-.541,.214],[-.522,.242],[-.496,.260],
      [-.469,.265],[-.446,.259],[-.426,.242],[-.406,.203],[-.401,.166]],
      .006,.057*side,insert,'paint',.002);
    if (darkConsole) {
      // Broken print and rubbed edges visible above the trailing axle.
      for (const [x,y,length] of [[-.536,.202,.009],[-.522,.221,.014],
        [-.504,.243,.012],[-.494,.235,.007],[-.478,.250,.014],
        [-.456,.239,.017],[-.447,.220,.009],[-.428,.198,.011]]) {
        batch.tube([x,y,.062*side],[x+.003,y+length,.062*side],.0026,'#6a807b','paint',4);
      }
      panel(batch,[[-.489,.184],[-.486,.206],[-.469,.209],[-.469,.188]],
        .002,.062*side,'#b6c9ba','paint',.0005);
    }
    // Flat alloy swingarm and its exposed pivot sit across the lower cover.
    panel(batch,[[-.493,.113],[-.503,.129],[-.494,.144],[-.284,.149],
      [-.274,.137],[-.283,.118]],.014,side*.066,alloy,'metal',.003);
    batch.tube([rearAxle,.129,side*.072],[rearAxle,.129,side*.077],.014,dark,'metal',12);
    batch.tube([frontAxle,.125,side*.045],[.390,.327,side*.042],.022,white);
  }
  panel(batch,[[-.600,.173],[-.592,.237],[-.580,.241],[-.587,.171]],.066,0,'#25282a','rubber',.002);
  panel(batch,[[-.601,.188],[-.596,.226],[-.591,.229],[-.596,.187]],.042,0,'#9c3835','paint',.002);
  panel(batch,[[-.596,.253],[-.585,.261],[-.559,.262],[-.566,.253]],.076,0,'#85423d','paint',.002);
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
  const print=new THREE.CanvasTexture(sheet);
  print.colorSpace=THREE.SRGBColorSpace;
  print.anisotropy=4;
  const parts=[];
  for (const transform of transforms) {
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
    for (const axle of [frontAxle,rearAxle]) {
      const p=new THREE.Vector3(axle,0,0).applyMatrix4(batch.transform);
      contacts.push([p.x,p.z,.10,.076]);
    }
  }
  curbLeaves(batch);
  const group=batch.finish('Spear curb scooters',environment);
  group.add(contactPatches(contacts),scooterMarkings(transforms));
  parent.add(group);
}
