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
  for(const z of [-.192,.125]){
    for(let i=0;i<=6;i++)box(.008,.20,.009,crate,-.228+.076*i,.16,z);
    for(let i=0;i<6;i++){
      const x=-.228+.076*i;
      rod([x,.064,z],[x+.076,.160,z],.0045,crate);
      rod([x+.076,.160,z],[x,.251,z],.0045,crate);
      rod([x+.076,.064,z],[x,.160,z],.0045,crate);
      rod([x,.160,z],[x+.076,.251,z],.0045,crate);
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
  const flap=box(.070,.165,.085,kraft,.176,.402,.012);
  flap.rotation.z=-.20;flap.rotation.y=-.16;
  // Packing tape wraps down the broad upright panel beside the elastic cord.
  for(const x of [-.125,.121]){
    box(.024,.112,.0018,tape,x,.649,.0765);
  }
  // Low, crimped foil mailer folded over the shallow carton.
  const foil=material('#f4f1e4',.30,.58);
  foil.envMapIntensity=1.08;foil.flatShading=true;
  // Crushed foil has shallow crossing creases and a pinched, rippled seam.
  const foilBump=document.createElement('canvas');
  foilBump.width=256;foilBump.height=128;
  const fc=foilBump.getContext('2d'),pixels=fc.createImageData(256,128);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){
    const edge=Math.max(0,1-Math.min(x,255-x,y,127-y)/17);
    const fold=Math.sin(x*.19+6*Math.sin(y*.073))+Math.sin(y*.33+.13*x)+edge*1.8*Math.sin(x*1.91+y*.62);
    const v=125+29*fold, k=(y*256+x)*4;
    pixels.data.set([v,v,v,255],k);
  }
  fc.putImageData(pixels,0,0);foil.bumpMap=new THREE.CanvasTexture(foilBump);foil.bumpScale=.014;
  // A subdivided face lets the folds break up the reflected doorway across
  // the top and front as well as along the edges of the packet.
  const geo=new THREE.BoxGeometry(.387,.055,.236,32,5,18);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
    const edge=Math.max(Math.abs(x)/.1935,Math.abs(z)/.118);
    const thickness=1-.57*edge**5;
    const folds=.005*Math.sin(107*x+18*z+.8*Math.sin(z*53))
      +.0035*Math.sin(z*97-x*49)+edge**5*.003*Math.sin(x*177+z*41);
    pos.setXYZ(i,x*(1-.05*(Math.abs(z)/.118)**4),y*thickness+folds,z+edge*.003*Math.sin(x*123));
  }
  geo.computeVertexNormals();mesh(geo,foil,-.013,.596,-.029);
  // The pinched fold at the front catches broken highlights beside the knot.
  for(let j=0;j<21;j++){
    const x=-.191+j*.0178;
    const seamY=.593+.004*Math.sin(j*1.63);
    rod([x,seamY,-.146],[x+.0178,.593+.004*Math.sin((j+1)*1.63),-.146],.0024,foil);
  }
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
  for(const side of [-1,1]){
    const pts=[[side*.16,.073,-.204],[side*.022,.49,-.165],[-side*.008,.573,-.166],
      [-side*.029,.626,-.148],[-side*.155,1.051,.073],[-side*.155,1.025,.134]];
    for(let i=1;i<pts.length;i++)rod(pts[i-1],pts[i],.004,rubber);
  }
  box(.027,.018,.012,rubber,0,.569,-.168);
  return {cart:root,foil};
}
