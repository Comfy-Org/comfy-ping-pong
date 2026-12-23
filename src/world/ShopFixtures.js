import * as THREE from 'three';

// Draw all printed faces in a store with one mesh and texture atlas.
export function printedDisplay(parent,canvas,columns,rows,name,alphaTest=0){
  const positions=[],uv=[];
  return {
    add(frame,u,y,d,w,h,id){
      const column=id%columns,row=Math.floor(id/columns);
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        positions.push(...frame.point(u+a*w,y+b*h,d));
        uv.push((column+.012+a*.976)/columns,1-(row+.988-b*.976)/rows);
      }
    },
    finish(){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,emissiveMap:map,
        emissive:0xaca092,roughness:.64,alphaTest,side:THREE.DoubleSide}));
      mesh.name=name;parent.add(mesh);
    }
  };
}

export function shopFloorboards(front,tones,reflection,width,depth,floor){
  // Align the fine grain with the long axis of the floorboards.
  const grain=document.createElement('canvas');grain.width=128;grain.height=256;
  const brush=grain.getContext('2d');
  brush.fillStyle='#dbc3a1';brush.fillRect(0,0,128,256);
  for(let i=0;i<190;i++){
    const x=(i*57.17)%128;
    brush.strokeStyle=i%5?'rgba(102,62,35,.15)':'rgba(255,235,193,.31)';
    brush.lineWidth=.4+i%3*.24;brush.beginPath();
    for(let step=0;step<=16;step++){
      const y=step*16,xx=x+1.22*Math.sin(i+step*Math.PI/8)+.54*Math.sin(i*.57+step*Math.PI/4);
      if(step)brush.lineTo(xx,y);else brush.moveTo(xx,y);
    }
    brush.stroke();
  }
  const grainMap=new THREE.CanvasTexture(grain);grainMap.colorSpace=THREE.SRGBColorSpace;
  grainMap.wrapS=grainMap.wrapT=THREE.RepeatWrapping;grainMap.anisotropy=8;
  grainMap.matrixAutoUpdate=false;
  grainMap.matrix.set(front.tx/.38,-front.tz/.38,0,-front.tz/2.35,-front.tx/2.35,0,0,0,1);
  for(const mat of tones){
    mat.userData.groundTiling=true;mat.map=grainMap;mat.roughness=.46;
    mat.envMap=reflection;mat.envMapIntensity=.31;
  }
  const rows=Math.round(width/.19);
  for(let row=0;row<rows;row++){
    const u=row*width/rows,w=width/rows;
    for(let j=-1;j<5;j++){
      const a=Math.max(-depth,-depth+1.98*j+row%3*.61),b=Math.min(.02,-depth+1.98*(j+1)+row%3*.61);
      if(b>a+.01)floor(tones[(row*7+j+9)%3],[[u,a],[u+w-.003,a],[u+w-.003,b],[u,b]],.106);
    }
  }
}
