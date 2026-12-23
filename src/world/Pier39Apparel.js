// The Pier 39 listing shows the sign head-on. Pier Market's gallery photo
// supplies the corner return, display and timber overhead. Fit to OSM 128240139.
import plan from './Pier39EntrancePlan.json';
import {printedDisplay} from './ShopFixtures.js';
import {beam,turned} from './WaterfrontFixtures.js';

function apparelSigns(){
  const size=256,canvas=document.createElement('canvas');
  canvas.width=size*3;canvas.height=size;
  const ctx=canvas.getContext('2d');
  ctx.textAlign='center';
  for(let tile=0;tile<2;tile++){
    ctx.save();
    ctx.translate(size*tile,0);
    ctx.fillStyle=tile?'#eeeae3':'#22232a';ctx.fillRect(0,0,size,size);
    ctx.fillStyle=tile?'#17191e':'#f6f4ed';
    ctx.font='bold 75px Georgia';ctx.fillText('I',95,118);
    ctx.font='bold 83px Georgia';ctx.fillText('SF',128,195);
    ctx.fillStyle='#c52338';
    ctx.beginPath();ctx.moveTo(152,121);
    ctx.bezierCurveTo(98,85,131,62,152,83);
    ctx.bezierCurveTo(175,59,201,89,152,121);ctx.fill();
    ctx.restore();
  }
  ctx.translate(size*2,0);
  ctx.fillStyle='#f2eee8';ctx.strokeStyle='#ab1831';ctx.lineWidth=4;
  ctx.beginPath();ctx.moveTo(5,6);ctx.quadraticCurveTo(132,44,251,6);
  ctx.quadraticCurveTo(214,132,252,251);ctx.quadraticCurveTo(132,213,5,251);
  ctx.quadraticCurveTo(41,135,5,6);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#17181c';ctx.font='bold 28px Arial';
  const title='San Francisco',titleWidth=ctx.measureText(title).width;
  let cursor=-titleWidth/2;
  for(const letter of title){
    const w=ctx.measureText(letter).width,x=cursor+w/2;
    ctx.save();ctx.translate(128+x,92+9*(2*x/titleWidth)**2);
    ctx.rotate(.34*x/titleWidth);ctx.fillText(letter,0,0);ctx.restore();
    cursor+=w;
  }
  ctx.font='bold 75px Arial';ctx.fillText('USA',128,179,192);
  return canvas;
}

export function buildApparelCorner(batch,parent,wall,project,solid,streetGlass){
  const [rear,corner,start]=plan.buildingE.slice(0,3).map(project);
  const front=wall(start,corner),side=wall(corner,rear);
  const width=front.length;
  const trim=solid('#ebe9df'),base=solid('#bbbcb4'),aluminum=solid('#858982',.41);
  const plaster=solid('#85776a'),floor=solid('#8e806a'),shadow=solid('#46403a');
  const light=solid('#ffe5a0');light.emissive.set('#ffe1a1');
  trim.emissive.set('#77776f');plaster.emissive.set('#44372e');
  const glass=streetGlass.clone();glass.transparent=true;glass.opacity=.18;
  glass.depthWrite=false;glass.reflectivity=.45;
  const fabric=['#b8b2a5','#586478','#834556','#eae3d5','#879692','#42465a'].map(color=>{
    const mat=solid(color);mat.emissive.copy(mat.color).multiplyScalar(.36);return mat;
  });
  const hanger=solid('#6a5242'),stitch=solid('#b8aaa1');
  const oak=solid('#93795b'),printInk=solid('#dedbcc');
  const signs=printedDisplay(parent,apparelSigns(),3,1,'San Francisco USA canopy signs',.42);

  // A shallow display behind the glazing allows the hanging shirts to
  // occlude the back rail and the stacks to move in parallax from the lane.
  function showcase(frame,startU,endU,count){
    frame.box(floor,startU,endU,.105,.30,-1.02,.03);
    frame.panel(plaster,startU,endU,.29,2.63,-1.0);
    frame.box(shadow,startU,endU,2.59,2.68,-1.02,.06);
    // Slotted standards support two rails. The small variations in garment
    // depth and hems keep the rack readable through the reflected boardwalk.
    for(let u=startU+.18;u<endU-.04;u+=1.2)
      frame.box(aluminum,u-.016,u+.016,.31,2.43,-.994,-.953);
    for(let y=.43;y<2.43;y+=.16)frame.panel(shadow,startU,endU,y,y+.011,-.949);
    frame.box(oak,startU+.02,endU-.02,1.02,1.07,-.99,-.39);
    frame.box(aluminum,startU+.08,endU-.08,2.10,2.13,-.77,-.73);
    for(let i=0;i<count;i++){
      const u=startU+(endU-startU)*(i+.5)/count, fabricIndex=i%fabric.length;
      const top=2.035-.055*(i%3),d=-.53-.10*(i%2);
      const point=(x,y,z=0)=>frame.point(u+x,top+y,d+z);
      const mat=fabric[fabricIndex];
      batch.quad(mat,point(-.22,-.06),point(.22,-.06),point(.19,-.65,.02),point(-.20,-.65,.04));
      for(const dir of [-1,1])batch.quad(mat,point(dir*.18,-.04),point(dir*.24,-.07),
        point(dir*.37,-.23,.04),point(dir*.23,-.31,.045));
      beam(batch,hanger,point(-.20,-.075),point(0,.017),.018);
      beam(batch,hanger,point(0,.017),point(.20,-.075),.018);
      const emblem=i%2?printInk:stitch;
      for(let row=0;row<3;row++){
        const extent=.095-.019*row,y=-.235-.032*row;
        frame.panel(emblem,u-extent,u+extent,top+y,top+y+.014,d+.031);
      }
      batch.triangle(mat,point(-.19,-.65,.045),point(-.10,-.25,.016),point(-.05,-.645,.048));
      batch.triangle(shadow,point(-.09,-.045,.01),point(.09,-.045,.01),point(0,-.125,.016));
      beam(batch,aluminum,point(0,.09),point(0,-.035),.013);
      // Folded sweatshirts form short stacks on the lower display shelf.
      for(let j=0;j<3+i%3;j++){
        const offset=.014*Math.sin(j+i),y=(i%3===1?1.07:.32)+j*.052;
        frame.box(fabric[(i*2+j)%fabric.length],u-.225+offset,u+.225+offset,y,y+.051,i%3===1?-.83:-.47,(i%3===1?-.43:-.14)+offset);
      }
    }
    frame.box(trim,startU,endU,.935,.958,-.046,.037);
    const panes=Math.ceil((endU-startU)/2.44);
    for(let k=1;k<panes;k++){
      const u=startU+(endU-startU)*k/panes;
      frame.box(aluminum,u-.018,u+.018,.31,2.59,-.031,.048);
    }
    frame.panel(glass,startU+.035,endU-.035,.31,2.59,.034);
    frame.box(base,startU,endU,.09,.32,-.06,.063);
    frame.box(trim,startU,endU,.28,.34,-.055,.076);
    for(const u of [startU+.04,endU-.04])frame.box(trim,u-.041,u+.041,.30,2.64,-.07,.065);
    frame.box(trim,startU,endU,2.56,2.65,-.07,.08);
  }
  const bevel=.32;
  showcase(front,.05,width-bevel,9);
  showcase(side,bevel,2.08,3);
  front.box(plaster,width-1.01,width-.28,.11,2.65,-1.02,-.99);
  front.box(plaster,width-.31,width-.28,.11,2.65,-1.02,-.28);
  side.panel(trim,2.08,side.length,.08,3.05);
  for(let y=.21;y<3.05;y+=.19)side.box(base,2.08,side.length,y,y+.014,0,.017);
  const ends=[front.point(width-bevel,.1,0),side.point(bevel,.1,0)];
  const cornerGlass=wall([ends[0][0],ends[0][2]],[ends[1][0],ends[1][2]]);
  cornerGlass.panel(glass,0,cornerGlass.length,.32,2.6);
  cornerGlass.box(trim,0,cornerGlass.length,.08,.32,-.05,.025);
  cornerGlass.box(trim,0,cornerGlass.length,2.58,3.05,-.06,.035);

  // Alternating square panels continue behind the larger curved centre sign.
  const bottom=2.33;
  function canopy(frame,run,count){
    const bay=run/count;
    frame.box(trim,0,run,bottom,3.075,-.11,.45);
    for(let i=0;i<count;i++)signs.add(frame,i*bay,bottom+.014,.456,bay,.709,i%2?0:1);
    for(let i=0;i<=count;i++){
      const u=.06+i*(run-.12)/count;
      beam(batch,aluminum,frame.point(u,3.25,-.08),frame.point(u,3.08,.46),.033);
    }
    for(let i=0;i<count;i++){
      const [x,,z]=frame.point((i+.5)*bay,0,.22);
      turned(batch,light,x,z,[[bottom-.015,.053],[bottom,.053]],10);
    }
  }
  canopy(front,width,5);
  canopy(side,2.12,2);
  signs.add(front,width*.5-.66,1.84,.484,1.32,1.32,2);
  // An exposed pier timber stands in front of the glazing beneath the fascia.
  front.box(hanger,width*.31-.065,width*.31+.065,.088,bottom,.10,.23);
  signs.finish();
}
