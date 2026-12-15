import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function piece(parts, geometry, tint, x, y, z) {
  geometry.translate(x,y,z);
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  const colors = new Float32Array(flat.attributes.position.count * 3);
  for (let i=0; i<colors.length; i+=3) tint.toArray(colors,i);
  flat.setAttribute('color',new THREE.BufferAttribute(colors,3));
  parts.push(flat);
}

// Counter display visible beyond the island at 0:46. Product colors and
// sizes are estimated; no brand marks are legible in the walkthrough.
export function counterDisplay() {
  const rack = [], goods = [];
  const frame = new THREE.Color('#534a40'), metal = new THREE.Color('#bbb9af');
  const box = (w,h,d) => new THREE.BoxGeometry(w,h,d);
  const packetColors = ['#bd6151','#bda04e','#62867d','#9c4b62','#dfc487','#688892']
    .map(c=>new THREE.Color(c));
  function packet(width,height,index) {
    const points = [], indices = [];
    for (const [y,w,depth] of [[0,.85,.004],[.16,.98,.019],[.68,1,.021],[1,.90,.004]]) {
      const lean = -.014*y + .004*Math.sin(index);
      for (const [side,front] of [[-1,1],[1,1],[1,-1],[-1,-1]])
        points.push(side*w*width/2 + .006*y*Math.sin(index), y*height, lean+front*depth);
    }
    for (let row=0; row<3; row++) for (let side=0; side<4; side++) {
      const a=row*4+side,b=row*4+(side+1)%4;
      indices.push(a,b,b+4,a,b+4,a+4);
    }
    indices.push(12,13,14,12,14,15,0,2,1,0,3,2);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  const seam = new THREE.Color('#d9c9a8');
  for (let row=0; row<3; row++) {
    const y = .10*row, z = -.082*row;
    piece(rack,box(.68,.014,.108),frame,0,y+.017,z);
    piece(rack,box(.68,.006,.006),metal,0,y+.062,z+.052);
    for (const side of [-1,1]) {
      piece(rack,box(.009,y+.067,.009),frame,side*.332,(y+.067)/2,z+.052);
      piece(rack,box(.007,.007,.104),frame,side*.332,y+.062,z);
    }
    for (let i=0; i<6; i++) {
      const index = i + row*6;
      if (index === 8 || index === 16) continue;
      const x = -.261+.105*i+.005*Math.sin(index*7);
      const h=.105+.019*((i+row)%3), width=.079+.009*Math.cos(index);
      const color = packetColors[(i*5+row*2)%6];
      piece(goods,packet(width,h,index),color,x,y+.024,z);
      piece(goods,box(width*.88,.006,.010),seam,x+.005*Math.sin(index),y+.022+h,z-.010);
      const label=box(width*(index%2?.43:.60),h*.13,.002);
      piece(goods,label,seam,x+.003,y+.024+h*.46,z+.017+.004*Math.sin(index));

    }
  }
  for (const [i,c] of ['#4296a4','#ca8c50'].entries()) {
    const x=.50+i*.14;
    piece(goods,new THREE.CylinderGeometry(.054,.053,.127,16),new THREE.Color(c),x,.065,-.03);
    piece(rack,new THREE.CylinderGeometry(.056,.056,.009,16),metal,x,.132,-.03);
  }
  const display = new THREE.Group();
  for (const [parts,roughness,metalness] of [[rack,.50,.30],[goods,.62,.03]]) {
    const mesh = new THREE.Mesh(mergeGeometries(parts),
      new THREE.MeshStandardMaterial({vertexColors:true,roughness,metalness}));
    mesh.castShadow = mesh.receiveShadow = true;
    display.add(mesh);
  }
  return display;
}

// The small lined basket stands at the aisle end of the booth bench (0:47).
export function linedBasket() {
  const basket = new THREE.Group();
  const profile = [[.077,0],[.089,.014],[.114,.24],[.112,.253],[.104,.253],[.100,.222],[.078,.036],[0,.036]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(
    profile.map(([radius,y]) => new THREE.Vector2(radius,y)),24),
    new THREE.MeshStandardMaterial({color:0xb9b8b6,emissive:0x333238,roughness:.69,metalness:.12,side:THREE.DoubleSide}));
  body.castShadow = body.receiveShadow = true;
  basket.add(body);
  const vertices = [], indices = [], count = 48;
  for (let i=0; i<count; i++) {
    const angle=2*Math.PI*i/count, fold=Math.sin(7*angle+.6*Math.sin(3*angle));
    for (const [r,y] of [[.092,.16],[.101,.24],[.115,.265],[.118,.218]]) {
      const radius = r + .005*fold;
      const h = y + .010*Math.cos(5*angle+.4) + .004*fold;
      vertices.push(radius*Math.cos(angle),h,radius*Math.sin(angle));
    }
    const next = (i+1)%count;
    for (let j=0;j<3;j++) {
      const a=i*4+j,b=next*4+j;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const liner=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    color:0xe2dfdd,emissive:0x5b595e,roughness:.64,side:THREE.DoubleSide,
  }));
  basket.name='Lined wastebasket by the booth';
  basket.add(liner);
  return basket;
}

// Serving items on the island at 1:02. Keep the near edge clear for a drink.
// The packet colors are visible; the print on the upright card is indistinct.
export function islandSetting() {
  const pieces=[];
  const add=(geo,tint,x,y,z)=>piece(pieces,geo,new THREE.Color(tint),x,y,z);
  function layer(w,h,d,tint,x,y,z) { add(new THREE.BoxGeometry(w,h,d),tint,x,y+h/2,z); }
  for(const [x,z,twist] of [[-.70,.07,-.12],[-.19,-.20,.16]]){
    const shell=new THREE.CylinderGeometry(.114,.090,.042,4).rotateY(Math.PI/4);
    shell.scale(1.32,1,1).rotateY(twist);
    add(shell,'#282d2a',x,.023,z);
    add(new THREE.BoxGeometry(.213,.008,.166).rotateY(twist),'#c7c7b9',x,.049,z);
    add(new THREE.BoxGeometry(.132,.002,.090).rotateY(twist),'#d9d2bf',x,.054,z);
  }
  const bowl=new THREE.LatheGeometry([[.050,0],[.070,.011],[.102,.045],[.097,.048],[.065,.018],[.048,.012]]
    .map(([r,y])=>new THREE.Vector2(r,y)),24);
  add(bowl,'#d4c6a9',-.64,.001,-.245);
  for(let i=0;i<5;i++){
    const rotation=.025*Math.sin(2*i);
    add(new THREE.BoxGeometry(.244,.009,.156).rotateY(rotation),
      i%2?'#347354':'#578566',.42+.006*Math.cos(1.4*i),.008+i*.009,.20);
  }
  layer(.175,.005,.105,'#e8e6d4',.425,.050,.201);
  const card=new THREE.PlaneGeometry(.165,.207).rotateX(-.13);
  add(card,'#d7a6ba',.14,.105,-.04);
  add(new THREE.PlaneGeometry(.165,.207).rotateX(Math.PI+.13),'#d4c6bd',.14,.105,-.068);
  for(const [w,h,tint,x,y] of [[.145,.028,'#8a6076',0,.182],[.075,.073,'#baa5b2',-.027,.109],
    [.042,.053,'#d7c9b3',.040,.108],[.127,.021,'#e5d7c7',0,.041]]){
    add(new THREE.PlaneGeometry(w,h).rotateX(-.13),tint,.14+x,y,-.038-(y-.105)*.131);
  }
  const mesh=new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.57,side:THREE.DoubleSide,
  }));
  mesh.name='Serving dishes and napkins on the kitchen island';
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// Small standing items on the dining table in the view back from the lift at 1:01.
export function diningSupplies(){
  const parts=[];
  const add=(geo,color,x,y,z)=>piece(parts,geo,new THREE.Color(color),x,y,z);
  const bar=(from,to,r,color)=>{
    const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),dir=b.clone().sub(a);
    const g=new THREE.CylinderGeometry(r,r,dir.length(),6);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()));
    const center=a.lerp(b,.5);add(g,color,center.x,center.y,center.z);
  };
  // Open-sided green paper bag with a kraft interior and two loop handles.
  const bag='#588270',kraft='#b69c77',bx=-.49,bz=-.23;
  for(const side of [-1,1]){
    add(new THREE.BoxGeometry(.255,.217,.004),bag,bx,.109,bz+side*.079);
    add(new THREE.BoxGeometry(.251,.215,.002),kraft,bx,.109,bz+side*.076);
    add(new THREE.BoxGeometry(.004,.216,.156),bag,bx+side*.127,.109,bz);
    const handle=new THREE.CatmullRomCurve3([[-.06,.197],[-.055,.270],[0,.302],[.054,.268],[.06,.197]]
      .map(([x,y])=>new THREE.Vector3(bx+x,y,bz+side*.073)));
    add(new THREE.TubeGeometry(handle,12,.003,5,false),'#a88762',0,0,0);
  }
  const roll=new THREE.LatheGeometry([[.020,0],[.066,0],[.066,.222],[.019,.222],[.019,0]]
    .map(([r,y])=>new THREE.Vector2(r,y)),24);
  add(roll,'#eeeadd',.36,.002,-.18);
  add(new THREE.CylinderGeometry(.015,.015,.009,12),kraft,.36,.205,-.18);
  // Copper wire caddy and the fan of folded white napkins.
  for(const x of [-.104,.104]){
    for(const z of [-.060,.060])bar([x,.005,z],[x,.114,z],.004,'#976f56');
    bar([x,.113,-.060],[x,.113,.060],.004,'#ac8266');
  }
  for(const z of [-.06,.06]){
    for(const y of [.016,.066,.112])bar([-.104,y,z],[.104,y,z],.0035,'#ac8266');
  }
  for(let i=0;i<8;i++){
    const g=new THREE.BoxGeometry(.185,.12+.003*(i%3),.006).rotateX((i-3.5)*.027);
    add(g,i%2?'#f1eee5':'#e3ded1',.002,.079,-.043+i*.012);
  }
  const mesh=new THREE.Mesh(mergeGeometries(parts),
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:.70}));
  mesh.name='Supplies on the dining table';mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

/** Three loose vines trail below the wall pocket in the 1:00 kitchen view. */
export function kitchenPlanterVines(){
  const parts=[];
  const stem=new THREE.Color('#637449'),blade=new THREE.Color();
  for(const [strand,drop] of [.46,.71,.54].entries()){
    const offset=(strand-1)*.125;
    const at=t=>new THREE.Vector3(offset+.036*Math.sin(6*t+strand),-drop*t,
      .036+.027*Math.sin(5*t+strand)-.12*t);
    const curve=new THREE.CatmullRomCurve3([0,.25,.5,.75,1].map(at));
    piece(parts,new THREE.TubeGeometry(curve,15,.0019,5,false),stem,0,0,0);
    for(let i=0;i<9;i++){
      const t=(i+.48)/9,side=i%2?1:-1,leaf=at(t);
      const w=.018*(1-.47*t),l=w*2.5;
      const points=[0,0,0,side*w,-.005,.010,side*l,-l*.79,.009,side*w*.61,-.029,.019,side*w*.87,-.019,.026];
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);geo.computeVertexNormals();
      blade.setHSL(.218+(i%3)*.012,.28,.21+(i%4)*.027);
      piece(parts,geo,blade,leaf.x,leaf.y,leaf.z);
    }
  }
  return new THREE.Mesh(mergeGeometries(parts),
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,side:THREE.DoubleSide}));
}

// In the 0:45 and 0:50 views the color display and a separate dark plaque
// face the dining chairs. The visible cable drops behind the chair backs.
export function kitchenPierDisplay() {
  const rack=new THREE.Group(),parts=[];
  rack.name='Kitchen pier display and cable';
  const dark=new THREE.Color('#292727'),silver=new THREE.Color('#7f807d');
  const box=(w,h,d,color,x,y,z)=>piece(parts,new THREE.BoxGeometry(w,h,d),color,x,y,z);
  const screenX=-.105, height=2.205;
  box(.145,.13,.019,dark,screenX,height,.010);
  box(.232,.202,.023,dark,screenX,height,.028);
  box(.168,.218,.006,silver,.121,height+.003,.004);
  box(.158,.208,.004,dark,.121,height+.003,.009);
  const wire=new THREE.CatmullRomCurve3([
    [screenX+.04,height-.091,.027],[-.040,1.97,.007],[-.039,1.64,.006],
    [-.030,1.12,.006],[-.017,.55,.006],[-.009,.27,.008],[.019,.15,.019],
  ].map(v=>new THREE.Vector3(...v)));
  piece(parts,new THREE.TubeGeometry(wire,26,.0038,6,false),new THREE.Color('#4b4844'),0,0,0);
  for(const y of [.51,1.57])box(.015,.007,.008,silver,y<1?-.017:-.038,y,.011);
  rack.add(new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62})));

  // A single atlas for both faces. The program and plaque lettering are
  // too small to transcribe; only color, line weight and placement are fitted.
  const sheet=document.createElement('canvas');sheet.width=384;sheet.height=180;
  const ink=sheet.getContext('2d');
  const wash=ink.createLinearGradient(0,0,150,180);
  wash.addColorStop(0,'#283e77');wash.addColorStop(.44,'#672b73');wash.addColorStop(.74,'#323859');wash.addColorStop(1,'#612c6b');
  ink.fillStyle=wash;ink.fillRect(0,0,192,180);
  for(const [x,y,r,c] of [[28,29,13,'#ceb9cf'],[66,28,11,'#7eadbe'],[109,30,13,'#d299b4'],
    [149,26,11,'#849bc8'],[151,137,11,'#ac639b'],[24,144,9,'#8969ba']]){
    ink.fillStyle=c;ink.beginPath();ink.arc(x,y,r,0,Math.PI*2);ink.fill();
    ink.fillStyle='#756f96';ink.fillRect(x-r*.67,y+r*.38,r*1.34,r*.32);
  }
  for(let j=0;j<9;j++){
    const w=8+(j*7)%9;ink.fillStyle=j%3?'#e5d7e5':'#bfc7d7';
    ink.fillRect(10+j*19,91+(j%2)*2,w,5);ink.fillRect(12+j*19,101,w*.76,3);
  }
  ink.fillStyle='#2e3034';ink.fillRect(192,0,192,180);
  ink.fillStyle='#696970';ink.fillRect(201,17,174,2);
  for(let row=0;row<6;row++){
    ink.fillStyle=row===0?'#8e8d94':'#606167';
    ink.fillRect(207,34+row*17,153-(row*31)%78,row===0?4:2);
  }
  const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  for(const [i,x,w,h,z] of [[0,screenX,.215,.183,.040],[1,.121,.151,.201,.0115]]){
    const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let n=0;n<uv.count;n++)uv.setX(n,.004+(i+uv.getX(n)*.984)*.5);
    const mat=new THREE.MeshStandardMaterial({map,roughness:i?.62:.29,
      emissive:i?'#111113':'#a8adc4',emissiveMap:map});
    const face=new THREE.Mesh(geo,mat);face.position.set(x,height,z);rack.add(face);
  }
  return rack;
}
