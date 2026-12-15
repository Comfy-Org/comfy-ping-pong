import * as THREE from 'three';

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

  const brand=stock(512,238,'#161719');
  brand.font='bold 83px Georgia,serif';
  brand.fillStyle='#edeae2';
  brand.textBaseline='middle';
  brand.fillText('wework',256,119);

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

  return {brand:printedPanel(brand,.625,.287),notice:printedPanel(note,.177,.194),medallion};
}
