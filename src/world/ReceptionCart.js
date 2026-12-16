import * as THREE from 'three';

// Handcart beside the reception desk in Matt's IMG_0213. Estimated footprint
// 0.48 x 0.48 m, with the top of the upright parcel about 1.14 m above the floor.
export function receptionCart(){
  const root=new THREE.Group(),load=new THREE.Group();
  load.rotation.x=.095;
  load.position.y=.085;root.add(load);
  const material=(color,roughness=.76,metalness=0)=>new THREE.MeshStandardMaterial({color,roughness,metalness});
  const crate=material('#262723'),rubber=material('#282922'),steel=material('#b3b3a6',.36,.55);
  const card=material('#af885b'),kraft=material('#caab7f'),tape=material('#bea071',.40),paper=material('#eee8d3');
  const mesh=(geo,mat,x,y,z,parent=load)=>{
    const o=new THREE.Mesh(geo,mat);o.position.set(x,y,z);o.castShadow=true;parent.add(o);return o;
  };
  const box=(w,h,d,mat,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  function rod(a,b,r,mat){
    const p=new THREE.Vector3(...a),q=new THREE.Vector3(...b),delta=q.clone().sub(p);
    const center=p.add(q).multiplyScalar(.5);
    const part=mesh(new THREE.CylinderGeometry(r,r,delta.length(),7),mat,center.x,center.y,center.z);
    part.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
  }
  for(const x of [-.175,.175]){
    const tire=mesh(new THREE.CylinderGeometry(.069,.069,.038,16),rubber,x,.074,-.125,root);
    tire.rotation.z=Math.PI/2;
    const hub=mesh(new THREE.CylinderGeometry(.029,.029,.040,12),steel,x,.074,-.125,root);
    hub.rotation.z=Math.PI/2;
    rod([x,.018,-.175],[x,.02,.12],.011,steel);
    rod([x,.022,.12],[x,1.04,.135],.013,steel);
  }
  rod([-.175,1.04,.135],[.175,1.04,.135],.015,rubber);
  box(.462,.022,.32,crate,0,.046,-.035);
  // Bent front lip and folded wire shelf visible between the two wheels.
  const lip=[[-.223,.054,-.179],[-.207,.032,-.215],[-.131,.032,-.219],
    [-.112,.046,-.222],[-.043,.046,-.223],[-.030,.032,-.224],
    [.053,.032,-.224],[.069,.046,-.221],[.133,.046,-.220],
    [.154,.032,-.217],[.209,.032,-.210],[.224,.054,-.178]];
  for(let i=1;i<lip.length;i++)rod(lip[i-1],lip[i],.0045,steel);
  for(const x of [-.16,-.08,0,.08,.16]){
    rod([x,.031,-.210],[x,.017,-.123],.0035,steel);
  }
  // Open milk crate: wide moulded rims with diagonals on all four faces.
  for(const y of [.060,.260]){
    for(const z of [-.192,.125])box(.47,.020,.014,crate,0,y,z);
    for(const x of [-.229,.229])box(.014,.020,.325,crate,x,y,-.034);
  }
  // A low solid skirt stiffens the lattice. The shallow stamp in the front
  // face is visible in the photo, though its lettering cannot be resolved.
  for(const z of [-.192,.125]){
    box(.458,.044,.012,crate,0,.086,z);
    for(const y of [.141,.198,.233])box(.454,.006,.011,crate,0,y,z);
  }
  box(.096,.021,.003,crate,.014,.088,-.200);
  for(const x of [-.229,.229]){
    box(.012,.044,.309,crate,x,.086,-.034);
    for(const y of [.141,.198,.233])box(.011,.006,.31,crate,x,y,-.034);
  }
  for(const z of [-.192,.125]){
    for(let i=0;i<=6;i++)box(.006,.20,.009,crate,-.228+.076*i,.16,z);
    for(let i=0;i<6;i++){
      const x=-.228+.076*i;
      rod([x,.064,z],[x+.076,.160,z],.0034,crate);
      rod([x+.076,.160,z],[x,.251,z],.0034,crate);
      rod([x+.076,.064,z],[x,.160,z],.0034,crate);
      rod([x,.160,z],[x+.076,.251,z],.0034,crate);
    }
  }
  for(const x of [-.229,.229]){
    for(let i=0;i<3;i++){
      const z=-.191+i*.105;
      rod([x,.062,z],[x,.25,z+.105],.005,crate);
      rod([x,.25,z],[x,.062,z+.105],.005,crate);
    }
  }
  const parcel=(x,y,z,w,h,d,mat)=>{
    box(w,h,d,mat,x,y+h/2,z);
    box(.029,.0015,d+.001,tape,x,y+h,z);
  };
  parcel(.014,.060,.005,.31,.24,.19,card);
  parcel(.013,.300,-.005,.31,.197,.20,kraft);
  parcel(-.012,.497,-.015,.41,.067,.265,card);
  parcel(.006,.564,.102,.39,.483,.050,kraft);
  // The packing insert beside the addressed carton is folded from sheet
  // stock. An open mouth and a shelf below it catch the doorway light.
  const insert=new THREE.Group();
  insert.position.set(.181,.396,-.018);
  insert.rotation.set(-.07,-.16,-.12);
  load.add(insert);
  const fold=(w,h,d,mat,x,y,z,tilt=0)=>{
    const sheet=mesh(new THREE.BoxGeometry(w,h,d),mat,x,y,z,insert);
    sheet.rotation.x=tilt;
  };
  fold(.088,.168,.003,card,0,0,.049);
  for(const x of [-.043,.043])fold(.003,.166,.095,kraft,x,0,.002);
  for(const y of [-.077,-.044,.076])fold(.084,.003,.096,kraft,0,y,0);
  fold(.084,.031,.003,kraft,0,-.060,-.048,-.13);
  fold(.081,.024,.003,card,0,.066,-.048,.28);
  // The upright back parcel has a folded seam and two tape tails.
  box(.002,.447,.002,card,.137,.800,.076);
  box(.002,.438,.002,card,-.153,.795,.076);
  // Packing tape wraps down the broad upright panel beside the elastic cord.
  for(const x of [-.125,.121]){
    box(.024,.112,.0018,tape,x,.649,.0765);
  }
  // The shallow mailer has purple printing, a tucked end flap and a
  // vertical crease just inside the rim (IMG_0213).
  const mail=document.createElement('canvas');
  mail.width=512;mail.height=80;
  const face=mail.getContext('2d');
  face.font='bold 49px Arial';face.textBaseline='middle';
  face.fillStyle='#44334e';face.fillText('Fed',13,44);
  face.fillStyle='#65515b';face.fillText('Ex',13+face.measureText('Fed').width,44);
  face.fillStyle='#846177';face.fillRect(443,22,32,32);
  const stamp=new THREE.CanvasTexture(mail);stamp.colorSpace=THREE.SRGBColorSpace;
  stamp.anisotropy=4;
  const printed=mesh(new THREE.PlaneGeometry(.403,.063),new THREE.MeshStandardMaterial({
    map:stamp,transparent:true,depthWrite:false,roughness:.89}),-.012,.530,-.1485);
  printed.rotation.y=Math.PI;
  for(const x of [-.195,.173])box(.0018,.055,.001,tape,x,.530,-.1486);
  // Low, crimped foil mailer folded over the shallow carton.
  const foil=material('#d9dbd9',.23,.94);
  foil.envMapIntensity=1.17;
  // Crushed foil has shallow crossing creases and a pinched, rippled seam.
  const foilBump=document.createElement('canvas');
  foilBump.width=256;foilBump.height=128;
  const fc=foilBump.getContext('2d'),pixels=fc.createImageData(256,128);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){
    const edge=Math.max(0,1-Math.min(x,255-x,y,127-y)/17);
    const fold=Math.sin(x*.19+6*Math.sin(y*.073))+Math.sin(y*.33+.13*x)+edge*1.8*Math.sin(x*1.91+y*.62);
    const cells=Math.sin(x*.72+y*.31)*Math.sin(x*.37-y*.78);
    const ridge=Math.max(0,1-Math.abs(Math.sin(x*.66+y*.30))*3.8);
    const v=121+18*fold+24*cells+edge*47*ridge, k=(y*256+x)*4;
    pixels.data.set([v,v,v,255],k);
  }
  fc.putImageData(pixels,0,0);foil.bumpMap=new THREE.CanvasTexture(foilBump);foil.bumpScale=.0018;
  // A subdivided face lets the folds break up the reflected doorway across
  // the top and front as well as along the edges of the packet.
  const geo=new THREE.BoxGeometry(.405,.051,.244,48,3,24);
  const pos=geo.attributes.position;
  const packetPoint=(x,y,z)=>{
    const end=Math.abs(x)/.2025,front=Math.abs(z)/.122;
    const edge=Math.max(end,front);
    const pinch=1-.86*edge**7;
    const ridge=Math.abs(Math.sin(218*x+58*z+1.9*Math.sin(21*z+.4)));
    const wrinkle=.0028*Math.sin(89*x+46*z)+.0017*Math.cos(157*x-26*z)
      +.0051*ridge*(.30+.70*front);
    const crimp=.0015*edge**4*Math.sin(510*x+380*z);
    const curl=(.031-.015*(x/.2025))*end**5+.010*(z/.122)*end**4;
    return [x*(1-.026*front**4),.591+curl+pinch*y+wrinkle+crimp,z];
  };
  for(let i=0;i<pos.count;i++)pos.setXYZ(i,...packetPoint(pos.getX(i),pos.getY(i),pos.getZ(i)));
  geo.computeVertexNormals();mesh(geo,foil,-.013,0,-.029);
  const seal=[];
  for(let j=0;j<=32;j++){
    const [x,y,z]=packetPoint(-.201+j*(.402/32),0,-.122);
    seal.push(new THREE.Vector3(x-.013,y,z-.029));
  }
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(seal),48,.0017,5,false),foil,0,0,0);
  // A white slip protrudes below the reflective leading edge.
  const packingSlip=box(.186,.001,.093,paper,.039,.5656,-.122);
  packingSlip.rotation.y=-.16;
  const label=box(.115,.105,.0015,paper,-.041,.407,-.106);
  label.rotation.z=-.07;
  // Generic shipping label, with no personal address or tracking number.
  const print=document.createElement('canvas');print.width=160;print.height=128;
  const ctx=print.getContext('2d');ctx.fillStyle='#ece9db';ctx.fillRect(0,0,160,128);
  ctx.fillStyle='#514e48';
  for(let i=0;i<6;i++)ctx.fillRect(9,9+7*i,37+(i*23)%86,2);
  for(let i=0;i<40;i++)ctx.fillRect(10+i*3.3,78,1+((i*7)%3),31);
  const map=new THREE.CanvasTexture(print);map.colorSpace=THREE.SRGBColorSpace;
  const mark=mesh(new THREE.PlaneGeometry(.113,.103),new THREE.MeshStandardMaterial({map}),-.041,.407,-.108);
  mark.rotation.y=Math.PI;mark.rotation.z=.07;
  // A second label curls away from the corner of the shipping panel.
  const tag=new THREE.PlaneGeometry(.064,.041,6,2);
  const tagPos=tag.attributes.position;
  for(let i=0;i<tagPos.count;i++){
    const t=tagPos.getX(i)/.064+.5;
    tagPos.setZ(i,.012*t*t);
  }
  tag.computeVertexNormals();
  const tagMap=map.clone();tagMap.repeat.set(.65,.43);tagMap.offset.set(.13,.1);
  tagMap.needsUpdate=true;
  const slip=mesh(tag,new THREE.MeshStandardMaterial({map:tagMap,side:THREE.DoubleSide,roughness:.94}),
    -.081,.391,-.113);
  slip.rotation.set(0,Math.PI,-.42);
  for(const side of [-1,1]){
    const pts=[[side*.16,.073,-.204],[side*.022,.49,-.165],[-side*.008,.573,-.166],
      [-side*.029,.626,-.148],[-side*.155,1.051,.073],[-side*.155,1.025,.134]];
    for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],.004,rubber);
  }
  box(.027,.018,.012,rubber,0,.569,-.168);
  return {cart:root,foil};
}
