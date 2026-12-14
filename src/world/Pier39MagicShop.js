// E-102-1 on the Pier 39 first-floor leasing plan. Distances along the Building E
// frontage and to the back of the retail floor are estimates from the doorway.
import * as THREE from 'three';
import plan from './Pier39EntrancePlan.json';
import {facadeLettering} from './FacadeLettering.js';
import {finishPierTimber} from './WaterfrontFixtures.js';
import {allowFootprint} from './WalkableFootprint.js';

const width=5.55,depth=7.75;
const start=plan.buildingE[4],end=plan.buildingE[3];
const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
const tx=(end[0]-start[0])/length,tz=(end[1]-start[1])/length;
const xy=(u,d)=>[start[0]+u*tx-d*tz,start[1]+u*tz+d*tx];
const ring=points=>points.map(([u,d])=>xy(u,d));
export const magicFrontWidth=width;
export const magicWalk=ring([[2.57,1.65],[4.47,1.65],[4.47,-.57],[5.12,-.69],
  [5.12,-1.41],[3.93,-1.41],[3.93,-6.83],[.51,-6.83],[.51,-.67],[2.57,-.57]]);
const island=ring([[2.03,-3.38],[2.83,-3.38],[2.83,-4.74],[2.03,-4.74]]);
export function addMagicIsland(project,colliders){
  allowFootprint(island.map(project),(minX,maxX,minZ,maxZ)=>
    colliders.push({name:'Magic shop display island',minX,maxX,minZ,maxZ}),0,.15);
}

// One atlas and mesh carry all the printed tuck boxes and hanging packets.
function packageFaces(parent){
  const canvas=document.createElement('canvas'),cell=96;
  canvas.width=cell*6;canvas.height=cell*2;
  const ctx=canvas.getContext('2d');
  const colors=['#6a2533','#245b72','#416055','#2e3047','#9c613b','#46404b'];
  const suits=['♠','♦','♣','♥'];
  for(let i=0;i<12;i++){
    const x=i%6*cell,y=Math.floor(i/6)*cell,paper=i>=6;
    ctx.fillStyle=paper?'#eee2cb':colors[i%6];ctx.fillRect(x,y,cell,cell);
    ctx.strokeStyle=paper?colors[i%6]:'#ddbd82';ctx.lineWidth=2;
    ctx.strokeRect(x+4,y+4,88,88);ctx.strokeRect(x+8,y+8,80,80);
    ctx.textAlign='center';ctx.fillStyle=ctx.strokeStyle;ctx.font='bold 11px Georgia';
    ctx.fillText(['CARDS','ARCANA','MAGIC','ROYALE','CLASSIC','ILLUSION'][i%6],x+48,y+22);
    ctx.font='42px Georgia';ctx.fillText(suits[i%4],x+48,y+66);
    ctx.fillRect(x+25,y+74,46,1);ctx.font='8px Georgia';ctx.fillText('EDITION',x+48,y+84);
  }
  const positions=[],uv=[];
  return {
    add(frame,u,y,d,w,h,id){
      const column=id%6,row=Math.floor(id/6);
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        positions.push(...frame.point(u+a*w,y+b*h,d));
        uv.push((column+.012+a*.976)/6,1-(row+.988-b*.976)/2);
      }
    },
    finish(){
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({map,emissiveMap:map,
        emissive:0xaca092,roughness:.64,side:THREE.DoubleSide}));
      mesh.name='Magic shop printed merchandise';parent.add(mesh);
    }
  };
}

export function buildMagicShop(batch,parent,ground,wall,project,solid,streetGlass,decking){
  const frame=(a,b)=>wall(project(xy(...a)),project(xy(...b)));
  const front=frame([0,0],[width,0]),left=frame([0,0],[0,-depth]);
  const right=frame([width,-depth],[width,0]);
  const floor=(mat,points,y)=>batch.floor(mat,ring(points).map(project),y);
  const coal=solid('#282730'),slate=solid('#39383f'),oak=solid('#b88655'),mahogany=solid('#805137');
  const caseEdge=solid('#865738'),velvet=solid('#272126'),ivory=solid('#eee4c7');
  const red=solid('#9e3031'),metal=solid('#b1b2ab',.43),lamp=solid('#ffe5ab');
  const glow=solid('#ffeea2'),warm=solid('#f8a329');
  lamp.emissive.set('#ffd88d');glow.emissive.set('#fff2af');warm.emissive.set('#ffb128');
  finishPierTimber(front,oak,mahogany,caseEdge);
  const text=(f,str,u,y,d,w,h,color,lit=false,options={})=>{
    const sign=facadeLettering(parent,f,str,u,y,d,w,h,color,'Arial, sans-serif',options);
    if(lit){sign.material.emissiveMap=sign.material.map;sign.material.emissive.set(color);}
  };
  // Walnut planks run down the aisles toward the card wall. The irregular
  // joints and three board tones remain visible between the display cases.
  ground.floor(decking,ring([[0,-.04],[width,-.04],[width,1.14],[0,1.14]]).map(project),.089);
  const tones=['#9f7249','#b37e4c','#a6774b'].map(c=>solid(c));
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
    mat.envMap=streetGlass.envMap;mat.envMapIntensity=.31;
  }
  const prints=packageFaces(parent);
  for(let row=0;row<29;row++){
    const u=row*width/29,w=width/29;
    for(let j=-1;j<5;j++){
      const a=Math.max(-depth,-depth+1.98*j+row%3*.61),b=Math.min(.02,-depth+1.98*(j+1)+row%3*.61);
      if(b>a+.01)floor(tones[(row*7+j+9)%3],[[u,a],[u+w-.003,a],[u+w-.003,b],[u,b]],.106);
    }
  }
  ground.floor(mahogany,ring([[0,-depth],[width,-depth],[width,.035],[0,.035]]).map(project),.104);
  front.box(metal,2.50,4.54,.087,.109,-.06,.08);
  floor(coal,[[0,0],[width,0],[width,-depth],[0,-depth]],3.04);
  front.box(coal,0,width,.10,3.05,-depth-.06,-depth);
  left.box(coal,0,depth,.10,3.05,-.07,0);
  right.box(mahogany,0,depth,.10,3.05,-.07,0);

  // The proprietor's gallery shows a dark slatwall on the left, individual
  // tuck boxes at the back, and low demonstration cases on the right.
  const inks=['#9a4745','#44757c','#c9983f','#b6b4a3','#48556f','#cca29b','#6e975f'].map(c=>solid(c));
  for(const mat of inks){mat.emissive.copy(mat.color);mat.emissiveIntensity=.52;}
  ivory.emissive.set('#6f6654');
  function merchandise(f,begin,end,rows,columns,z,books=false){
    const bay=(end-begin)/columns;
    for(let r=0;r<rows;r++){
      const y=.46+r*.258;
      f.box(caseEdge,begin,end,y-.045,y,z-.13,z+.046);
      for(let col=0;col<columns;col++){
        const seed=col*17+r*29+Math.floor(begin*10),u=begin+bay*(col+.10);
        const w=bay*(books ? .58+(seed%4)*.06 : .72),h=.15+seed%6*.009;
        f.box(inks[(seed+Math.floor(col/4))%inks.length],u,u+w,y,y+h,z-.115,z);
        const design=(Math.floor(col/(books?3:2))+r*5+Math.floor(begin*3))%12;
        prints.add(f,u,y+.006,z+.005,w,h-.009,design);
        if(books)f.box(metal,u+w*.46,u+w*.54,y+h,y+h+.024,z-.036,z+.008);
      }
    }
  }
  left.box(mahogany,.28,depth-.21,.11,2.49,0,.15);
  for(let y=.32;y<2.37;y+=.116)left.panel(coal,.32,depth-.24,y,y+.012,.153);
  merchandise(left,.44,depth-.38,7,34,.28,true);
  left.box(oak,.25,depth-.18,2.39,2.50,.08,.43);
  front.box(mahogany,.12,4.04,.11,2.38,-depth,-depth+.24);
  for(let i=0;i<3;i++)merchandise(front,.21+i*1.28,1.40+i*1.28,7,7,-depth+.35);
  for(let i=0;i<3;i++){
    const a=.21+i*1.28,b=a+1.19;
    for(const y of [.72,1.23,1.75,2.26])front.box(lamp,a,b,y-.025,y-.009,-depth+.26,-depth+.325);
  }
  for(const side of [.19,3.54]){
    front.box(oak,side,side+.36,2.40,2.92,-depth+.09,-depth+.13);
    front.panel(ivory,side+.028,side+.33,2.43,2.89,-depth+.14);
    text(front,'♠',side+.18,2.67,-depth+.15,.22,.27,'#684d3c');
  }
  front.box(red,.82,3.43,2.27,3.00,-depth+.12,-depth+.26);
  front.panel(coal,.86,3.39,2.31,2.97,-depth+.27);
  text(front,"HOUDINI’S",2.125,2.77,-depth+.28,2.34,.45,'#fff1b5',true);
  text(front,'MAGIC SHOP',2.125,2.46,-depth+.28,2.38,.36,'#ffc54a',true);
  front.box(mahogany,4.13,5.24,.12,2.76,-depth+.02,-depth+.52);
  front.panel(velvet,4.24,5.13,1.08,2.48,-depth+.53);
  text(front,'ZOLTAR',4.69,2.09,-depth+.54,.89,.22,'#ff9b4e',true);
  text(front,'S P E A K S',4.69,1.90,-depth+.54,.70,.12,'#ffb77a',true);
  for(let j=0;j<8;j++){
    const u=4.26+j*.11;
    front.panel(j%2?red:mahogany,u,u+.09,1.20,1.74,-depth+.54);
  }
  const glass=streetGlass.clone();glass.transparent=true;glass.opacity=.17;glass.depthWrite=false;
  const display=frame([4.07,-7.03],[4.07,-1.56]);
  display.box(mahogany,0,display.length,.11,.30,-.74,.012);
  display.box(caseEdge,0,display.length,.86,.94,-.74,.04);
  display.box(velvet,.05,display.length-.05,.94,.96,-.70,.015);
  for(let i=0;i<4;i++){
    const a=i*display.length/4,b=(i+1)*display.length/4;
    display.panel(glass,a+.035,b-.035,.29,.86,0);
    display.box(mahogany,a,a+.05,.27,.87,-.74,.018);
    display.box(ivory,a+.13,b-.12,.42,.44,-.53,-.12);
    for(let j=0;j<4;j++)display.box(inks[(i+j)%7],a+.16+j*.22,a+.32+j*.22,.45,.54,-.45,-.25);
  }
  for(let i=0;i<3;i++){
    const a=.48+i*2.06;
    merchandise(right,a,a+1.76,5,9,.29,true);
    right.box(oak,a-.09,a, .11,2.67,0,.34);
    right.box(caseEdge,a-.10,a+1.82,2.57,2.70,0,.38);
    right.box(lamp,a+.08,a+1.66,2.556,2.574,.22,.27);
  }
  front.box(mahogany,2.03,2.83,.11,.94,-4.74,-3.38);
  front.box(caseEdge,1.99,2.87,.94,1.01,-4.79,-3.34);
  for(let i=0;i<5;i++)front.box(inks[i],2.18,2.56,1.015+i*.06,1.065+i*.06,-4.45,-4.08);
  for(let i=0;i<5;i++){
    const u=2.11+i*.12;
    front.box(inks[i],u,u+.107,1.01,1.20,-3.84,-3.74);
    prints.add(front,u,1.01,-3.735,.107,.19,i+4);
  }
  prints.finish();
  for(const d of [-.85,-3.70,-6.63]){
    front.box(slate,.31,width-.31,2.93,3.04,d-.039,d+.039);
    for(const u of [.79,1.99,3.65,4.81]){
      front.box(metal,u-.065,u+.065,2.79,2.96,d-.061,d+.061);
      front.box(lamp,u-.056,u+.056,2.779,2.795,d-.049,d+.049);
    }
  }

  // Folding doors stand open under the sign, with the two glass leaves at
  // the jambs and a continuous bronze threshold across the walking path.
  front.box(slate,0,2.54,.105,2.40,-.12,0);
  front.box(slate,4.50,width,.105,2.40,-.12,0);
  for(let y=.22;y<2.40;y+=.215){
    front.panel(coal,.02,2.54,y,y+.012,.008);
    front.panel(coal,4.50,width-.02,y,y+.012,.008);
  }
  front.box(ivory,2.42,4.60,2.39,2.51,-.14,.08);
  for(const [a,b] of [[[2.53,0],[2.41,-.82]],[[4.50,0],[4.68,-.81]]]){
    const leaf=frame(a,b),w=leaf.length;
    leaf.panel(glass,.045,w-.045,.19,2.32,0);
    for(const u of [0,w-.047])leaf.box(metal,u,u+.047,.11,2.37,-.025,.025);
    for(const y of [.12,2.32])leaf.box(metal,0,w,y,y+.049,-.025,.025);
    leaf.box(metal,w*.58,w*.62,1.02,1.40,.022,.074);
  }
  front.box(coal,0,width,2.42,3.06,-.12,0);
  // Black fascia is mounted on the boardwalk side of the upper gallery.
  const face=2.86;
  front.box(coal,.03,width-.03,2.66,3.68,face-.17,face);
  front.box(metal,.03,width-.03,2.62,2.68,face-.18,face+.02);
  // The letter faces are outlined in warm tubes. Paint the halo and the
  // narrower hot core on one transparent plane to keep the sign readable.
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=190;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
  ctx.font='600 140px Arial, sans-serif';
  ctx.fillStyle='#47271b';ctx.fillText('MAGIC SHOP',512,98,962);
  for(const [color,stroke,blur] of [['#e07a1a',7,12],['#ffbe45',4,4],['#fff5bb',1.7,0]]){
    ctx.strokeStyle=color;ctx.shadowColor=color;ctx.lineWidth=stroke;ctx.shadowBlur=blur;
    ctx.strokeText('MAGIC SHOP',512,98,962);
  }
  const neon=new THREE.CanvasTexture(canvas);neon.colorSpace=THREE.SRGBColorSpace;
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(4.28,.88),
    new THREE.MeshBasicMaterial({map:neon,transparent:true,depthWrite:false,toneMapped:false}));
  panel.position.fromArray(front.point(2.74,3.14,face+.024));
  panel.rotation.y=-Math.atan2(front.tz,front.tx);parent.add(panel);
  front.box(red,.88,2.28,3.56,3.86,face-.03,face+.038);
  text(front,'VANISHING INC.',1.58,3.71,face+.047,1.27,.205,'#ffe3ad',true);
  function star(u,y,r){
    for(const [radius,d,mat] of [[r,face+.025,warm],[r*.77,face+.03,glow]]){
      const v=i=>{const angle=Math.PI*(.5+i/5),size=radius*(i%2?.43:1);
        return front.point(u+size*Math.cos(angle),y+size*Math.sin(angle),d);};
      for(let i=0;i<10;i++)batch.triangle(mat,front.point(u,y,d),v(i),v(i+1));
    }
  }
  for(const [u,y,r] of [[.13,3.28,.12],[.76,3.51,.081],[.60,2.82,.11],[.18,2.87,.12],[.51,3.20,.10],[.30,3.08,.23],[.47,3.42,.16],[.69,2.88,.105],[4.47,3.57,.09],[4.63,2.94,.12],[4.71,3.17,.10],[4.94,2.84,.10],[4.70,3.50,.14],[4.91,3.15,.18],[5.25,3.46,.22],[5.21,2.90,.23]])star(u,y,r);
  front.box(ivory,3.23,3.54,2.59,2.99,face+.036,face+.059);
  text(front,'♦',3.385,2.78,face+.066,.22,.26,'#c32824',true);
  text(front,'J',3.275,2.93,face+.066,.065,.07,'#6f2c24');
  // Small rail banner appears immediately above the marquee in the owner's photo.
  front.box(mahogany,2.63,5.31,3.94,4.51,2.65,2.68);
  front.panel(ivory,2.65,5.29,4.07,4.48,2.684);
  text(front,'NOW SERVING',3.97,4.32,2.691,1.90,.19,'#47362b');
  text(front,'HOT & ICED TEA TO GO!',3.97,4.14,2.691,2.04,.102,'#534036');
}
