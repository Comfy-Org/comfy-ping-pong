import * as THREE from 'three';

// Print redrawn from Matt's sidewalk panorama. Both brick returns carry the same notice.
export function spearEntranceSigns() {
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

  return {brand:printedPanel(brand,.625,.287),notice:printedPanel(note,.177,.194)};
}
