import * as THREE from 'three';

// The wub's July 2023 Spear gallery photograph shows two glazed leaves over a
// dark felt mount. The papers vary in age and size. Their wording is illegible.
function documentMount(){
  const paper=document.createElement('canvas');
  paper.width=1024;paper.height=420;
  const c=paper.getContext('2d');
  c.fillStyle='#77776d';c.fillRect(0,0,1024,420);
  function sheet(x,y,w,h,tone,angle,draw){
    c.save();c.translate(x,y);c.rotate(angle);
    c.fillStyle='#55574e';c.fillRect(2,3,w,h);
    c.fillStyle=tone;c.fillRect(0,0,w,h);
    c.beginPath();c.rect(0,0,w,h);c.clip();draw(w,h);c.restore();
  }
  function print(x,y,width,rows,seed){
    c.fillStyle='#837e70';
    for(let r=0;r<rows;r++){
      const ink=width*(.63+.37*Math.abs(Math.sin(seed+r*2.75)));
      c.fillRect(x,y+r*5,ink,1.4);
    }
  }
  function elevation(w,h){
    c.fillStyle='#b8b6a7';c.fillRect(0,0,w,h);
    c.fillStyle='#939384';c.fillRect(w*.055,h*.29,w*.89,h*.53);
    c.fillStyle='#686f68';
    for(let i=0;i<8;i++)c.fillRect(w*(.09+i*.106),h*.43,w*.056,h*.34);
    c.fillStyle='#d7d3bc';c.fillRect(w*.04,h*.27,w*.92,3);
    c.fillStyle='#73786d';c.fillRect(0,h*.84,w,2);
  }
  // Two separate mounts, each with a mixture of clippings, architectural
  // drawings and small captions. These illustrations are drawn for the game.
  for(const [index,offset] of [23,525].entries()){
    sheet(offset+10,25,110,314,'#d9d7c7',-.014,()=>{
      print(9,13,65,3,1);elevationInset(9,42,91,68);
      print(9,127,88,15,2);print(11,232,79,9,6);
    });
    sheet(offset+130,37,173,191,'#d5c6a2',.012,()=>{
      print(16,14,128,3,12);c.strokeStyle='#9a937e';c.lineWidth=1.5;
      for(let i=0;i<6;i++){
        c.strokeRect(17+i*22,46+(i%2)*18,20,83-i*4);
        c.strokeRect(20+i*22,51+(i%2)*18,12,31);
      }
      print(15,153,93,4,4);
    });
    sheet(offset+167,220,126,157,'#e1d7b9',-.026,()=>{print(9,12,108,23,index+3);});
    sheet(offset+314,17,134,146,'#d9d9ce',.011,()=>{
      elevationInset(11,12,112,72);print(11,96,105,7,index+1);
    });
    sheet(offset+308,179,145,159,'#c9c6af',-.015,()=>{
      print(11,11,115,3,3);elevationInset(11,40,120,66);print(11,121,107,5,index+2);
    });
    sheet(offset+22,349,107,30,'#dddcd3',0,()=>print(6,8,93,3,5));
  }
  function elevationInset(x,y,w,h){c.save();c.translate(x,y);elevation(w,h);c.restore();}
  const texture=new THREE.CanvasTexture(paper);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  return texture;
}

export function dressExhibitRack(w,parent,board,center,rack,edge,probe){
  const vertices=[],uv=[],fasteners=[];
  for(const side of [-1,1]){
    const pt=(u,h,lift=0)=>w.point(u,h,center+side*((1.81-h)*.58+lift));
    const panel=(mat,a,b,h1,h2,lift)=>w.batch.quad(mat,pt(a,h1,lift),pt(b,h1,lift),pt(b,h2,lift),pt(a,h2,lift));
    panel(rack,board-1.01,board+1.01,1.03,1.81,0);
    for(const h of [1.03,1.791])panel(edge,board-1.01,board+1.01,h,h+.019,.010);
    for(const u of [board-1.01,board-.008,board+.99])panel(edge,u,u+.016,1.04,1.80,.011);
    for(const half of [0,1]){
      const start=board-1+half+.009,end=start+.978;
      const corners=[pt(start,1.05,.008),pt(end,1.05,.008),pt(end,1.79,.008),pt(start,1.79,.008)];
      const u0=half*.5,u1=u0+.5,coords=[[u0,0],[u1,0],[u1,1],[u0,1]];
      for(const j of [0,1,2,0,2,3]){vertices.push(...corners[j]);uv.push(...coords[j]);}
      for(const u of [start+.034,end-.034])for(const h of [1.067,1.77])
        fasteners.push(pt(u,h,.021));
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const mat=probe.apply(new THREE.MeshStandardMaterial({map:documentMount(),color:'#ebe9d9',
    roughness:.32,side:THREE.DoubleSide}),{strength:.38,blur:1.05,normalWeight:.20});
  const face=new THREE.Mesh(geometry,mat);face.name='Rincon exhibit glazing';parent.add(face);
  const buttons=new THREE.InstancedMesh(new THREE.SphereGeometry(.017,10,6),edge,fasteners.length);
  const transform=new THREE.Matrix4();
  fasteners.forEach((point,i)=>buttons.setMatrixAt(i,transform.makeTranslation(...point)));
  parent.add(buttons);
  return mat;
}
