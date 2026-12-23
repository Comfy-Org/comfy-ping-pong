import * as THREE from 'three';
import letterOutlines from './SpearPlaqueOutlines.json';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Print redrawn from Matt's sidewalk panorama. Both brick returns carry the same notice.
export function spearEntranceSigns(streetEnvironment) {
  function stock(width,height,background) {
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=background;
    ctx.fillRect(0,0,width,height);
    ctx.textAlign='center';
    return ctx;
  }
  function printedPanel(ctx,width,height) {
    const map=new THREE.CanvasTexture(ctx.canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    return new THREE.Mesh(new THREE.PlaneGeometry(width,height),
      new THREE.MeshStandardMaterial({map,roughness:.64}));
  }

  // IMG_0208 resolves the letterforms and slim silver rim. Fit the
  // outlines in the plane of the face; the 2.5 mm stand-off is estimated.
  const brand=new THREE.Group();
  const rimMaterial=new THREE.MeshStandardMaterial({color:'#c4c1b5',metalness:.69,roughness:.32,
    envMap:streetEnvironment,envMapIntensity:.83});
  const rim=new THREE.Mesh(new RoundedBoxGeometry(.650,.310,.024,2,.0023),rimMaterial);
  rim.position.z=-.012;brand.add(rim);
  const lacquer=new THREE.MeshStandardMaterial({color:'#101214',roughness:.52,metalness:.12});
  const insert=new THREE.Mesh(new RoundedBoxGeometry(.627,.289,.004,2,.0015),lacquer);
  insert.position.z=.0005;brand.add(insert);
  const contour=points=>points.map(([x,y])=>new THREE.Vector2((x-166)*.00172,(64-y)*.00162));
  const shapes=letterOutlines.map(([perimeter,...holes])=>{
    const shape=new THREE.Shape(contour(perimeter));
    shape.holes=holes.map(points=>new THREE.Path(contour(points)));
    return shape;
  });
  const relief=new THREE.ExtrudeGeometry(shapes,{depth:.0025,bevelEnabled:true,
    bevelSegments:1,bevelSize:.00035,bevelThickness:.00035});
  const type=new THREE.Mesh(relief,new THREE.MeshStandardMaterial({color:'#e4dfce',emissive:'#5c594e',
    roughness:.43,metalness:.18,envMap:streetEnvironment}));
  type.position.z=.0026;type.castShadow=true;brand.add(type);

  const note=stock(384,418,'#dddcd7');
  note.lineWidth=9;
  note.strokeStyle='#953f40';
  note.beginPath();
  note.arc(192,88,56,0,Math.PI*2);
  note.stroke();
  note.fillStyle='#3d4040';
  note.fillRect(151,92,63,10);
  note.fillRect(218,92,8,10);
  note.lineWidth=4;
  note.strokeStyle='#555858';
  for(const x of [202,215]){
    note.beginPath();
    note.moveTo(x+5,87);
    note.bezierCurveTo(x+14,73,x-15,69,x-4,55);
    note.stroke();
  }
  note.strokeStyle='#953f40';
  note.lineWidth=9;
  note.beginPath();
  note.moveTo(152,48);
  note.lineTo(232,128);
  note.stroke();
  note.font='24px Arial Narrow, sans-serif';
  note.fillStyle='#343839';
  ['SMOKING ONLY AT THE CURB','AND AT LEAST 25 FT.','FROM EXITS, ENTRANCES,',
    'OPERABLE WINDOWS, AND VENTS.'].forEach((line,i)=>note.fillText(line,192,189+i*38,340));

  // Translucent green-edged medallion on the inner brick return in IMG_0208.
  // Its face is roughly three brick courses high. Only LEED is legible.
  const medallion=new THREE.Group();
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.102,.102,.009,40),
    new THREE.MeshPhysicalMaterial({color:'#aac1b8',roughness:.31,metalness:.12,
      envMap:streetEnvironment,envMapIntensity:.78,emissive:'#293832',
      transparent:true,opacity:.84,clearcoat:.55}));
  body.rotation.x=Math.PI/2;
  body.position.z=.006;
  medallion.add(body);
  const stamp=stock(256,256,'rgba(0,0,0,0)');
  stamp.strokeStyle='#85968c';stamp.lineWidth=4;
  for(const radius of [116,106]){
    stamp.beginPath();stamp.arc(128,128,radius,0,2*Math.PI);stamp.stroke();
  }
  stamp.fillStyle='#4a5a51';stamp.font='600 56px Helvetica, sans-serif';
  stamp.save();stamp.translate(128,144);stamp.scale(.76,1);stamp.fillText('LEED',0,0);stamp.restore();
  for(let i=0;i<54;i++){
    const angle=(i/54)*Math.PI*2;
    stamp.save();stamp.translate(128+90*Math.cos(angle),128+90*Math.sin(angle));
    stamp.rotate(angle+Math.PI/2);stamp.fillStyle='#87968e';
    stamp.fillRect(0,-2,2,4+i%3);stamp.restore();
  }
  const imprint=printedPanel(stamp,.204,.204);
  imprint.material.name='Spear entrance etched medallion';
  imprint.material.transparent=true;imprint.material.depthWrite=false;
  imprint.position.z=.011;medallion.add(imprint);
  const clipMat=new THREE.MeshStandardMaterial({color:'#adb5af',metalness:.6,roughness:.38});
  const lug=new THREE.BoxGeometry(.032,.014,.019);
  for(const y of [-.104,.104]){
    const clip=new THREE.Mesh(lug,clipMat);
    clip.position.set(0,y,.008);medallion.add(clip);
  }

  return {brand,notice:printedPanel(note,.177,.194),medallion,glassMarks:entranceGlassMarks()};
}

// The three marks share the right fixed lite in IMG_0208; the reverse is
// visible against the brick in IMG_0212. Fine perimeter lettering is indistinct.
function entranceGlassMarks() {
  const canvas=document.createElement('canvas');
  canvas.width=320;canvas.height=1200;
  const ctx=canvas.getContext('2d');
  const pale='#ede8da',smoke='#333531';
  ctx.textAlign='center';ctx.lineJoin='round';
  function ring(x,y,r,line,color){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
    ctx.lineWidth=line;ctx.strokeStyle=color;ctx.stroke();
  }
  function lettering(text,y,font,color,width){
    ctx.fillStyle=color;ctx.font=font;ctx.fillText(text,160,y,width);
  }
  // The upper shield has a domed crown and a dark banner across its face.
  ctx.fillStyle=smoke;ctx.strokeStyle=pale;ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(52,151);ctx.bezierCurveTo(50,15,266,15,268,151);
  ctx.lineTo(281,258);ctx.lineTo(160,385);ctx.lineTo(40,259);
  ctx.closePath();ctx.fill();ctx.stroke();
  ring(160,150,91,3,pale);
  ctx.fillStyle=pale;ctx.beginPath();ctx.moveTo(91,149);ctx.lineTo(174,98);
  ctx.lineTo(226,111);ctx.lineTo(226,158);ctx.lineTo(91,165);ctx.closePath();ctx.fill();
  ctx.fillStyle=smoke;ctx.fillRect(14,156,292,119);
  ctx.lineWidth=4;ctx.strokeStyle=pale;ctx.strokeRect(14,156,292,119);
  lettering('Verified Healthy Building',202,'bold 23px Arial',pale,276);
  lettering('for Indoor Air',241,'19px Arial',pale,225);
  ctx.fillStyle=pale;ctx.beginPath();ctx.arc(160,281,37,0,Math.PI*2);ctx.fill();
  lettering('UL',294,'bold 35px Arial',smoke,58);
  // Frosted LEED ring and leaf cutout.
  ring(160,604,126,24,pale);ring(160,604,106,3,pale);
  ctx.strokeStyle=pale;ctx.lineWidth=5;
  ctx.beginPath();ctx.moveTo(160,698);ctx.bezierCurveTo(124,682,117,650,119,634);
  ctx.bezierCurveTo(147,637,165,662,160,698);
  ctx.bezierCurveTo(190,682,207,652,202,638);ctx.bezierCurveTo(179,644,161,672,160,698);
  ctx.stroke();
  lettering('LEED',627,'bold 62px Georgia',pale,209);
  // The lower roundel has three interlaced strokes on clear glass.
  ring(160,1016,136,5,pale);ring(160,1016,124,2,pale);
  ctx.lineWidth=9;ctx.strokeStyle=pale;
  for(const [x,y] of [[84,981],[121,954],[159,981]]){
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+21,y+83);ctx.lineTo(x+41,y+20);
    ctx.lineTo(x+62,y+83);ctx.lineTo(x+81,y);ctx.stroke();
  }
  for(let i=0;i<40;i++){
    const a=i*Math.PI/20;
    if(Math.abs(Math.sin(a))<.60)continue;
    ctx.save();ctx.translate(160+111*Math.cos(a),1016+111*Math.sin(a));
    ctx.rotate(a+Math.PI/2);ctx.fillStyle=pale;ctx.fillRect(-2,-4,4,6);ctx.restore();
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  const ink=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.78,depthWrite:false,
    side:THREE.DoubleSide});
  ink.name='Spear sidelight ink';ink.forceSinglePass=true;
  ink.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      if(!gl_FrontFacing){
        diffuseColor.rgb=mix(vec3(.57,.56,.50),diffuseColor.rgb,.39);
        diffuseColor.a*=.56;
      }`);
  };
  const marks=new THREE.Mesh(new THREE.PlaneGeometry(.158,.593),ink);
  marks.name='Spear sidelight window decals';
  return marks;
}

// IMG_0208 locates the controls below the medallion. IMG_0212 shows the two
// identical steel faces and the reader's green strip through the lobby glass.
export function entranceDoorControls(environment) {
  const fittings=new THREE.Group();
  const graphite=new THREE.MeshStandardMaterial({color:'#212222',roughness:.54});
  const steel=new THREE.MeshStandardMaterial({color:'#adafa9',metalness:.67,roughness:.34,
    envMap:environment,envMapIntensity:.83});
  function cover(width,height,depth,radius,material,x,y,z) {
    const m=new THREE.Mesh(new RoundedBoxGeometry(width,height,depth,2,radius),material);
    m.position.set(x,y,z);
    fittings.add(m);
  }
  const sheet=document.createElement('canvas');
  sheet.width=192;sheet.height=216;
  const ctx=sheet.getContext('2d');
  ctx.fillStyle=ctx.strokeStyle='#253139';ctx.lineWidth=6;ctx.lineCap='round';
  ctx.beginPath();ctx.arc(89,38,7,0,2*Math.PI);ctx.fill();
  ctx.beginPath();ctx.moveTo(88,53);ctx.lineTo(91,75);ctx.lineTo(110,75);
  ctx.lineTo(122,96);ctx.lineTo(131,91);
  ctx.moveTo(90,61);ctx.lineTo(105,61);ctx.stroke();
  ctx.beginPath();ctx.arc(85,80,21,.23,4.62);ctx.stroke();
  ctx.textAlign='center';ctx.font='bold 25px Arial';
  ctx.fillText('PUSH',96,140);ctx.fillText('TO OPEN',96,169);
  const print=new THREE.CanvasTexture(sheet);
  print.colorSpace=THREE.SRGBColorSpace;print.anisotropy=4;
  const ink=new THREE.MeshBasicMaterial({map:print,transparent:true,depthWrite:false});
  for (const h of [.215,1.04]) {
    cover(.118,.137,.034,.004,graphite,0,h,.019);
    cover(.107,.124,.015,.005,steel,0,h,.040);
    const legend=new THREE.Mesh(new THREE.PlaneGeometry(.098,.112),ink);
    legend.position.set(0,h,.048);fittings.add(legend);
  }
  cover(.068,.139,.024,.006,steel,.248,1.041,.014);
  cover(.061,.126,.018,.007,graphite,.248,1.042,.033);
  const inset=new THREE.MeshStandardMaterial({color:'#151919',roughness:.27,metalness:.26});
  cover(.047,.087,.003,.001,inset,.248,1.048,.043);
  const green=new THREE.MeshBasicMaterial({color:'#a4dbac'});
  cover(.045,.0028,.002,.0007,green,.248,1.098,.043);
  return fittings;
}
