// An original diagram of the public visitor landmarks. The panel layout and
// post proportions follow the National Park Service's Pier 33 photograph.
import * as THREE from 'three';
import {turned} from './WaterfrontFixtures.js';

function orientationPanel(){
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=960;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  function polygon(points,color){
    ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  }
  function label(text,x,y,size,color,align='left'){
    ctx.font='600 '+size+'px Arial';ctx.textAlign=align;
    ctx.fillStyle=color;ctx.fillText(text,x,y);
  }
  ctx.fillStyle='#39363d';ctx.fillRect(0,0,320,480);
  ctx.fillStyle='#759ba8';ctx.fillRect(0,0,320,70);
  label('A L C A T R A Z',160,47,32,'#f6f3e8','center');
  const places=['Main Prison / Cellhouse','Wharf','Building 64','Guardhouse / Sallyport','Electric Shop',
    'North Road','Officers’ Row','West Road','Eagle Plaza','Agave Trail'];
  for(let row=0;row<5;row++){
    const y=79+row*21;
    ctx.fillStyle=row%2?'#3c3c44':'#c84960';ctx.fillRect(0,y,320,21);
    for(let col=0;col<2;col++){
      const index=row+col*5;label((index+1)+'   '+places[index],5+col*158,y+14,9,'#fff9e9');
    }
  }
  const shore=[[19,415],[29,387],[55,348],[77,323],[96,306],[127,278],[154,264],[180,245],
    [218,231],[246,222],[264,234],[270,250],[258,267],[244,281],[234,306],[218,322],
    [205,334],[183,353],[169,365],[157,369],[137,391],[124,403],[116,419],[90,434],[57,437],[27,429]];
  ctx.save();ctx.shadowColor='#87a4b6';ctx.shadowBlur=19;polygon(shore,'#e6d8a8');ctx.restore();
  polygon(shore.map(([x,y])=>[x*.978+2,y*.978+5]),'#acb998');
  polygon([[27,411],[48,368],[86,335],[105,323],[128,311],[107,350],[89,377],[56,394]],'#798c75');
  polygon([[113,328],[147,273],[205,247],[239,236],[217,266],[160,302],[147,326]],'#d8d9bb');
  polygon([[49,408],[91,378],[118,353],[151,346],[202,306],[244,261],[236,281],[210,314],[171,348],[124,373],[95,385],[60,415]],'#eee7bf');
  polygon([[115,405],[123,405],[178,362],[172,361]],'#e6d7ad');
  function building(x,y,long,wide,rise){
    const a=[x,y-rise],b=[x+long,y-.55*long-rise],c=[b[0]+wide,b[1]+wide*.45],d=[x+wide,y+wide*.45-rise];
    polygon([a,d,[d[0],d[1]+rise],[x,y]],'#928c7e');
    polygon([d,c,[c[0],c[1]+rise],[d[0],d[1]+rise]],'#b4ad9b');
    polygon([a,b,c,d],'#ebe5ce');
    ctx.fillStyle='#77796c';
    for(let k=3;k<long-2;k+=4)ctx.fillRect(d[0]+k,d[1]-.55*k+3,1.5,2);
  }
  ctx.fillStyle='#605f59';
  for(const [x,y,l,w,h] of [[96,315,62,15,15],[105,363,39,11,10],[125,348,33,10,11],
    [153,337,21,9,8],[191,298,17,8,9],[231,254,14,7,8],[218,245,20,10,7]])building(x,y,l,w,h);
  // The lighthouse and water tower distinguish the high ground from the wharf.
  polygon([[96,325],[99,293],[102,293],[102,325]],'#f7efd6');
  polygon([[95,293],[97,289],[102,289],[104,293]],'#a97769');
  ctx.strokeStyle='#f6ebca';ctx.lineWidth=1;
  for(const dx of [-5,5]){ctx.beginPath();ctx.moveTo(200+dx*.65,245);ctx.lineTo(200+dx,260);ctx.stroke();}
  ctx.fillStyle='#e8dfbc';ctx.fillRect(195,238,10,8);
  for(const [i,[x,y]] of [[130,294],[156,357],[137,345],[170,334],[203,304],[246,246],
    [183,306],[100,310],[114,318],[66,411]].entries()){
    ctx.beginPath();ctx.arc(x,y,3.9,0,2*Math.PI);ctx.fillStyle='#ac4e56';ctx.fill();
    label(String(i+1),x,y+1.7,4.8,'#fff8df','center');
  }
  for(const [x,y,u,v,name] of [[100,290,67,275,'Lighthouse'],[200,239,179,218,'Water tower'],
    [152,353,193,378,'Wharf'],[63,416,74,450,'Agave Trail'],[236,253,267,239,'North Road']]){
    ctx.strokeStyle='#d9d6c8';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
    label(name,u,v-2,5,'#f3eee2','center');
  }
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return map;
}

export function buildOrientationSign(batch,w,parent,m){
  const width=w.length,height=1.95,base=.86;
  const metal=m.rail;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(width-.052,height),
    new THREE.MeshBasicMaterial({map:orientationPanel()}));
  board.position.fromArray(w.point(width/2,base+height/2,.069));
  board.rotation.y=-Math.atan2(w.tz,w.tx);parent.add(board);
  w.box(m.steel,0,width,base,base+height,-.068,.059);
  for(const u of [0,width]){
    const [x,,z]=w.point(u,0,0);
    turned(batch,metal,x,z,[[.057,.097],[.071,.097],[.081,.064],[2.86,.064],
      [2.88,.072],[2.91,.069],[2.92,.055],[2.92,0]],16);
  }
  for(const y of [base,base+height*(1-190/480),base+height*(1-73/480),base+height]){
    w.box(m.rail,-.065,width+.065,y-.016,y+.016,-.077,.078);
  }
}
