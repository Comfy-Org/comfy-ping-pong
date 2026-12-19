// Pier 39 leasing plan E-102-2/3 and the pier's published LOLA retail photos.
// The front browsing room and fixture spacing are reconstructed at estimated scale.
import {buildingEFrontage,buildingEPoint} from './Pier39BuildingE.js';
import {magicFrontWidth} from './Pier39MagicShop.js';
import {printedDisplay,shopFloorboards} from './ShopFixtures.js';
import {allowFootprint} from './WalkableFootprint.js';
import {facadeLettering} from './FacadeLettering.js';
import {beam,turned} from './WaterfrontFixtures.js';

const width=buildingEFrontage-magicFrontWidth,depth=6.8;
const xy=(u,d)=>buildingEPoint(magicFrontWidth+u,d);
const ring=coords=>coords.map(([u,d])=>xy(u,d));
export const lolaWalk=ring([[2.18,1.68],[4.06,1.68],[4.06,-.54],[width-.40,-.54],
  [width-.40,-6.24],[.41,-6.24],[.41,-.54],[2.18,-.54]]);
const table=[[1.65,-2.65],[4.11,-2.65],[4.11,-3.78],[1.65,-3.78]];
const cardStand=[[4.72,-4.29],[6.49,-4.88],[6.32,-5.39],[4.55,-4.80]];
export function addLolaFixtures(project,colliders){
  for(const [name,outline] of [['LOLA gift table',table],['LOLA card stand',cardStand]]){
    allowFootprint(ring(outline).map(project),(minX,maxX,minZ,maxZ)=>
      colliders.push({name,minX,maxX,minZ,maxZ}),0,.16);
  }
}

// Original miniature prints inspired by the bridge, hills, bay and cable cars
// in the pier's postcard display. None of the source photography is embedded.
function postcardSheet(){
  const canvas=document.createElement('canvas'),cell=128;
  canvas.width=cell*6;canvas.height=cell*3;
  const ctx=canvas.getContext('2d');
  const palettes=[
    ['#e8bc82','#d56545','#234e63'],['#f7d6b0','#296d87','#a64138'],
    ['#bad9d5','#cf5948','#f5e7bc'],['#223b59','#df9953','#b3dada'],
    ['#e9d790','#92635b','#347583'],['#a9c7dd','#444d72','#efe3af']
  ];
  for(let i=0;i<18;i++){
    const [sky,accent,ink]=palettes[(i+Math.floor(i/6))%6];
    ctx.save();ctx.translate((i%6)*cell,Math.floor(i/6)*cell);
    ctx.fillStyle=sky;ctx.fillRect(0,0,cell,cell);
    const line=(points,color,w)=>{
      ctx.beginPath();ctx.moveTo(...points[0]);for(const pt of points.slice(1))ctx.lineTo(...pt);
      ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
    };
    ctx.fillStyle=accent;ctx.beginPath();ctx.arc(i%2?33:96,31,12,0,Math.PI*2);ctx.fill();
    if(i%6===3){
      ctx.fillStyle=ink;ctx.fillRect(5,74,120,21);
      for(let j=0;j<9;j++){const x=7+j*13,y=44+((j*31)%24);ctx.fillRect(x,y,11,80-y);ctx.fillStyle=sky;for(let r=0;r<3;r++)for(let c=0;c<2;c++)ctx.fillRect(x+2+c*5,y+3+r*6,2,3);ctx.fillStyle=ink;}
      line([[15,76],[72,49],[117,79]],accent,3);
    }else if(i%6===4){
      ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(18,81);ctx.bezierCurveTo(33,81,42,72,55,58);ctx.bezierCurveTo(64,47,77,52,80,39);ctx.bezierCurveTo(84,19,102,21,105,33);ctx.lineTo(114,36);ctx.lineTo(103,43);ctx.bezierCurveTo(93,62,94,74,82,76);ctx.lineTo(92,83);ctx.lineTo(66,79);ctx.quadraticCurveTo(34,90,18,81);ctx.fill();
      for(let j=0;j<3;j++)line([[8,87+j*4],[39,85+j*4],[75,91+j*4],[121,85+j*4]],accent,1.4);
    }else if(i%6===5){
      for(let k=0;k<8;k++){const x=9+k*16,y=54+(k*17)%22;line([[x,y-12],[x,y+11]],ink,2);ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(x,y-21);ctx.lineTo(x-8,y+3);ctx.lineTo(x+8,y+3);ctx.fill();}
      line([[16,89],[32,81],[73,85],[116,72]],accent,4);
    }else if(i%3===0){
      line([[0,79],[128,70]],ink,4);
      for(const x of [26,92]){
        line([[x,90],[x,36],[x+5,36],[x+5,90]],accent,3);
        for(let y=44;y<73;y+=10)line([[x,y],[x+5,y]],accent,3);
      }
      ctx.beginPath();ctx.moveTo(-6,75);ctx.quadraticCurveTo(15,67,28,36);
      ctx.quadraticCurveTo(60,87,94,36);ctx.quadraticCurveTo(111,66,134,66);
      ctx.strokeStyle=accent;ctx.lineWidth=2;ctx.stroke();
      for(let x=36;x<89;x+=7){const t=(x-28)/66;line([[x,36+102*t*(1-t)],[x,75]],accent,1.3);}
    }else if(i%3===1){
      line([[0,91],[128,67]],ink,3);ctx.save();ctx.translate(27,47);ctx.rotate(-.15);
      ctx.fillStyle=ink;ctx.fillRect(0,0,75,34);ctx.fillStyle=accent;ctx.fillRect(-5,-5,85,5);
      ctx.fillStyle=sky;for(let x=5;x<73;x+=13)ctx.fillRect(x,5,8,14);
      ctx.fillStyle=accent;ctx.fillRect(0,25,75,6);ctx.restore();
    }else{
      for(let j=0;j<3;j++){
        ctx.fillStyle=[ink,accent,sky][j];ctx.beginPath();ctx.moveTo(-3,69+j*8);
        ctx.bezierCurveTo(22,24+j*11,63,111+j*8,130,49+j*12);
        ctx.lineTo(130,100);ctx.lineTo(-3,100);ctx.fill();
      }
      for(let j=0;j<4;j++){const x=14+j*18,y=46+j%2*7;
        ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(x,y-13);ctx.lineTo(x-7,y+6);ctx.lineTo(x+7,y+6);ctx.fill();}
    }
    ctx.fillStyle=ink;ctx.fillRect(0,99,128,29);
    ctx.fillStyle=sky;ctx.font='bold 11px Georgia';ctx.textAlign='center';
    ctx.fillText(['SAN FRANCISCO','CABLE CAR','PACIFIC COAST','CITY LIGHTS','BY THE BAY','GOLDEN GATE PARK'][i%6],64,117,119);
    ctx.restore();
  }
  return canvas;
}

export function buildLola(batch,parent,ground,wall,project,solid,glass,decking){
  const frame=(a,b)=>wall(project(xy(...a)),project(xy(...b)));
  const front=frame([0,0],[width,0]),left=frame([0,0],[0,-depth]),right=frame([width,-depth],[width,0]);
  const floor=(m,coords,y)=>batch.floor(m,ring(coords).map(project),y);
  const white=solid('#eae6d9'),plaster=solid('#e8dfc9'),cream=solid('#fff0d7'),oak=solid('#a66c3b');
  const scuff=solid('#b6a490'),grain=solid('#c3b299'),steel=solid('#b7b4aa',.32);
  const ink=solid('#30343b'),terra=solid('#c85841'),teal=solid('#467c80'),gold=solid('#d39948');
  const lamp=solid('#fff2cd');lamp.emissive.set('#ffe1a6');
  for(const m of [white,plaster,cream]){m.emissive.copy(m.color);m.emissiveIntensity=.30;}
  const label=(f,t,u,y,d,w,h,c,font='Arial, sans-serif')=>facadeLettering(parent,f,t,u,y,d,w,h,c,font);
  const prints=printedDisplay(parent,postcardSheet(),6,3,'LOLA postcards and prints');

  ground.floor(decking,ring([[0,-.035],[width,-.035],[width,1.19],[0,1.19]]).map(project),.089);
  ground.floor(oak,ring([[0,.04],[width,.04],[width,-depth],[0,-depth]]).map(project),.104);
  shopFloorboards(front,['#c39364','#c79c6b','#bc905f'].map(c=>solid(c)),glass.envMap,width,depth,floor);
  floor(white,[[0,0],[width,0],[width,-depth],[0,-depth]],3.04);
  front.box(plaster,0,width,.105,3.04,-depth-.05,-depth);
  left.box(plaster,0,depth,.106,3.04,-.06,0);
  right.box(plaster,0,depth,.106,3.04,-.06,0);
  for(const d of [-.82,-3.29,-5.82]){
    front.box(white,.30,width-.30,2.92,3.04,d-.035,d+.035);
    for(const u of [.76,2.22,4.63,6.72]){
      front.box(steel,u-.05,u+.05,2.81,2.94,d-.062,d+.062);
      front.box(lamp,u-.044,u+.044,2.80,2.814,d-.051,d+.051);
    }
  }
  // The estimated opening occupies the clear aisle under the timber gallery.
  for(const [a,b] of [[0,2.15],[4.1,width]]){
    front.box(white,a,b,.11,.52,-.12,0);
    const glazing=glass.clone();glazing.transparent=true;glazing.opacity=.17;glazing.depthWrite=false;
    front.panel(glazing,a+.05,b-.05,.52,2.43,-.04);
    const panes=Math.ceil((b-a)/1.05);
    for(let j=0;j<=panes;j++){
      const u=a+j*(b-a)/panes;front.box(cream,u-.035,u+.035,.50,2.48,-.13,.03);
    }
  }
  front.box(white,0,width,2.45,3.06,-.14,.04);
  front.box(white,1.67,4.67,2.46,2.98,.05,.12);
  label(front,'LOLA',3.17,2.78,.13,1.55,.35,'#655348','Georgia');
  label(front,'SAN FRANCISCO',3.17,2.56,.13,1.61,.14,'#746457');
  front.box(steel,2.13,4.12,.088,.109,-.05,.06);

  function card(f,u,y,d,w,h,id){
    f.box(cream,u,u+w,y,y+h,d-.020,d);
    prints.add(f,u+.004,y+.004,d+.003,w-.008,h-.008,id%18);
  }
  function ledges(f,a,b,z,rows,count){
    for(let j=0;j<rows;j++){
      const y=.64+j*.29;
      f.box(white,a,b,y-.05,y,z-.30,z+.05);
      for(let i=0;i<count;i++){
        const slot=(b-a)/count,u=a+i*slot+.025,w=Math.min(.21,slot-.035);
        card(f,u,y,z,w,.19+((i+j)%4)*.017,i*5+j*7);
      }
    }
  }
  ledges(front,3.88,width-.22,-depth+.30,4,18);
  ledges(right,.35,depth-.59,.28,4,22);
  ledges(left,.54,depth-.47,.28,3,25);
  // Rows of overlapping prints in clear-front pockets on the walnut rack.
  const rack=frame([.55,-6.54],[2.77,-6.54]);
  rack.box(oak,0,rack.length,.21,2.58,-.08,.01);
  for(let j=0;j<5;j++){
    const y=.47+j*.409;rack.box(scuff,.02,rack.length-.02,y-.034,y,-.01,.099);
    for(let i=0;i<9;i++){
      const u=.044+i*.239,h=.314+(i%3)*.011;
      card(rack,u,y,.050,.234,h,i+j*5);
    }
    rack.box(steel,.02,rack.length-.02,y+.019,y+.029,.072,.087);
  }
  const stand=frame(cardStand[0],cardStand[1]),sl=stand.length;
  for(const u of [.04,sl-.06]){
    stand.box(oak,u-.045,u+.045,.106,.22,-.50,.09);
    beam(batch,oak,stand.point(u,.17,.02),stand.point(u,1.79,-.38),.068);
    beam(batch,oak,stand.point(u,.17,-.44),stand.point(u,1.79,-.38),.068);
  }
  for(let j=0;j<5;j++){
    const y=.40+j*.25,d=-.043-j*.070;stand.box(oak,0,sl,y-.045,y,d-.13,d+.02);
    for(let i=0;i<8;i++)card(stand,.024+i*(sl-.04)/8,y,d,.195,.224,i*3+j);
  }
  stand.box(oak,0,sl,1.64,1.88,-.42,-.35);
  label(stand,'Greeting Cards',sl/2,1.75,-.341,.75,.12,'#49372b','Georgia');
  // The worn whitewashed wood is most visible across the apron and the riser.
  const [a,b]=[table[0][0],table[1][0]],d=table[0][1];
  front.box(white,a,b,.86,1.005,table[2][1],d);
  for(const u of [a+.075,b-.14])for(const v of [d-.13,table[2][1]+.085])
    front.box(white,u,u+.064,.109,.86,v,v+.065);
  front.box(white,a+.08,b-.08,.31,.36,table[2][1]+.06,d-.06);
  front.box(white,a+.66,a+1.15,.11,2.59,d-1.02,d-.82);
  for(let i=0;i<107;i++){
    const u=a+.025+((i*73)%241)/100,y=.876+(i%19)*.006;
    front.panel(i%3?grain:scuff,u,Math.min(b-.004,u+.02+(i%5)*.028),y,y+.003+(i%3)*.002,d+.002);
    const x=a+.68+((i*19)%38)*.01,h=.23+(i%37)*.061;
    front.panel(grain,x,Math.min(a+1.14,x+.05+(i%5)*.018),h,h+.006+(i%4)*.002,d-.817);
  }
  for(let j=0;j<3;j++)for(let i=0;i<3-j%2;i++){
    const u=a+.32+i*.22,y=1.006+j*.19;
    front.box(cream,u,u+.211,y,y+.187,d-.54,d-.30);
    front.panel(terra,u,u+.211,y+.142,y+.181,d-.298);
    prints.add(front,u+.028,y+.012,d-.296,.146,.126,3+i);
  }
  function tote(u,y,v,w,h){
    const bottom=w*.45,top=w*.50,side=.07;
    const p=(dx,dy,dz)=>front.point(u+dx,y+dy,v+dz);
    const face=[p(-bottom,0,side),p(bottom,0,side),p(top,h,side*.78),p(-top,h,side*.78)];
    batch.quad(cream,...face);
    batch.quad(cream,p(-bottom,0,-side),p(-top,h,-side),p(top,h,-side),p(bottom,0,-side));
    for(const sign of [-1,1]){
      batch.quad(white,p(sign*bottom,0,side),p(sign*top,h,side*.78),p(sign*top,h,-side),p(sign*bottom,0,-side));
      beam(batch,ink,p(sign*bottom,0,side+.002),p(sign*top,h,side*.81),.014);
    }
    for(const dz of [-side,side]){
      const handle=i=>p(.145*Math.cos(Math.PI*i/14),h+.20*Math.sin(Math.PI*i/14),dz);
      for(let i=0;i<14;i++)beam(batch,oak,handle(i),handle(i+1),.023);
    }
    label(front,"GIRL’S",u,y+h*.66,v+side+.003,w*.60,h*.20,'#29272a');
    label(front,'WEEKEND',u,y+h*.41,v+side+.004,w*.90,h*.29,'#29272a');
  }
  tote(a+1.51,1.008,d-.16,.65,.42);
  // A printed cushion sits on the rear riser, above the boxes and tote.
  const cushionU=a+1.25,cy=1.66,cz=d-.59;
  const outline=[[-.30,-.32],[-.02,-.30],[.29,-.32],[.27,0],[.30,.32],[.01,.30],[-.31,.33],[-.28,.02]];
  const surface=(i,r,z)=>front.point(cushionU+outline[i][0]*r,cy+outline[i][1]*r,cz+z);
  for(let i=0;i<outline.length;i++){
    const j=(i+1)%outline.length;
    batch.quad(cream,surface(i,1,0),surface(j,1,0),surface(j,.83,.061),surface(i,.83,.061));
    batch.triangle(white,surface(i,1,0),surface(j,1,0),front.point(cushionU,cy,cz-.077));
    batch.triangle(cream,surface(i,.83,.061),surface(j,.83,.061),front.point(cushionU,cy,cz+.063));
  }
  const art=document.createElement('canvas');art.width=art.height=192;
  const c=art.getContext('2d');c.fillStyle='#f5f0df';c.fillRect(0,0,192,192);
  const oval=(x,y,rx,ry,color)=>{c.fillStyle=color;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill();};
  oval(98,81,56,69,'#bc4f28');oval(100,92,42,51,'#e9b07d');
  c.strokeStyle='#26282a';c.lineWidth=8;c.beginPath();c.moveTo(50,85);c.lineTo(150,85);c.stroke();
  for(const x of [73,125]){oval(x,88,26,22,'#242931');oval(x,88,17,14,'#c89939');}
  for(let i=0;i<23;i++){const ang=i*.67;oval(68+i*1.9,36+7*Math.sin(ang),4,4,i%2?'#246b71':'#d65942');}
  for(let i=0;i<3;i++){c.fillStyle=['#bf503d','#305d6c','#ce9946'][i];c.fillRect(0,156+i*12,192,6);}
  const fabric=printedDisplay(parent,art,1,1,'LOLA printed cushion');
  fabric.add(front,cushionU-.216,cy-.246,cz+.066,.432,.492,0);fabric.finish();
  // Ceramic pen cups and scarf folded over a handle on the display table.
  for(const [u,v] of [[a+.12,d-.10],[a+2.23,d-.19]]){
    const [x,,z]=front.point(u,1.006,v);
    turned(batch,cream,x,z,[[1.006,.057],[1.023,.067],[1.174,.072],[1.181,.071],[1.18,.063],[1.104,.059]],20);
    turned(batch,teal,x,z,[[1.123,.072],[1.135,.072]],20);
  }
  for(let j=0;j<7;j++){
    const y=1.39+j*.019;
    front.box([teal,gold,terra,cream][j%4],a+1.29+j*.009,a+1.38+j*.009,y,y+.020,d-.071,d-.058);
  }
  for(let j=0;j<6;j++){
    const u=a+.03+(j%3)*.17,y=1.006+Math.floor(j/3)*.031;
    front.box(j%2?teal:terra,u,u+.162,y,y+.028,d-.23,d-.042);
  }
  card(front,a+.62,1.012,d-.081,.24,.33,1);
  prints.finish();
}
