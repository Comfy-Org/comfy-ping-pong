// OSM carousel 128240118, bay-end walking loop 128240124. Diameter follows
// the footprint. Elevations and booth positions are estimates from pier photos.
import {CarouselHorses} from './CarouselHorses.js';
import {beam,turned,pierGallerySpan} from './WaterfrontFixtures.js';
import {facadeLettering} from './FacadeLettering.js';
import {printedDisplay} from './ShopFixtures.js';

const centerU=94.99,centerD=23.35;
const tau=2*Math.PI;
export const carouselFence=Array.from({length:32},(_,i)=>[
  centerU+5.77*Math.cos(i*tau/32),centerD+5.77*Math.sin(i*tau/32)
]);
const booths=[
  {u:90.13,d:18.57,width:1.65,depth:1.55},
  {u:91.60,d:29.11,width:2.57,depth:1.18}
];
export function addCarouselObstacles(block,blockPolygon){
  blockPolygon('Carousel rail',carouselFence);
  for(const d of [8.51,22.45])block('Gallery bridge post',52.99,d-.14,53.37,d+.14);
  for(const {u,d,width,depth} of booths)
    block('Carousel kiosk',u-depth/2,d-width/2,u+depth/2,d+width/2);
}

// Original miniature San Francisco scenes for the painted borders. The
// arched blue panels below use the same atlas as the outer valance.
function paintedPanels(){
  const c=document.createElement('canvas');c.width=1536;c.height=256;
  const ctx=c.getContext('2d');
  for(let i=0;i<6;i++){
    ctx.save();ctx.translate(256*i,0);
    const sky=ctx.createLinearGradient(0,0,0,208);
    sky.addColorStop(0,['#80b1d2','#aac5d3','#5689ad'][i%3]);sky.addColorStop(1,'#eed9b4');
    ctx.fillStyle=sky;ctx.fillRect(0,0,256,256);
    ctx.fillStyle='#698275';ctx.beginPath();ctx.moveTo(0,185);
    for(let x=0;x<=256;x+=8)ctx.lineTo(x,156+12*Math.sin(x*.021+i)+8*Math.cos(x*.049+i));
    ctx.lineTo(256,256);ctx.lineTo(0,256);ctx.fill();
    ctx.fillStyle='#7297a3';ctx.fillRect(0,194,256,62);
    if(i===0){
      ctx.fillStyle='#af4b37';ctx.strokeStyle='#983c31';ctx.lineWidth=3;
      for(const x of [62,178]){
        for(const offset of [0,12])ctx.fillRect(x+offset,56,5,156);
        for(const y of [72,113,148])ctx.fillRect(x,y,17,5);
      }
      ctx.fillRect(0,168,256,6);ctx.beginPath();ctx.moveTo(-10,157);
      ctx.quadraticCurveTo(40,144,64,58);ctx.quadraticCurveTo(120,204,180,58);ctx.quadraticCurveTo(225,161,264,164);ctx.stroke();
      for(let x=68;x<179;x+=7){
        const t=(x-64)/116,y=58+292*t*(1-t);
        ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,168);ctx.stroke();
      }
    }else if(i===1){
      ctx.fillStyle='#e4d1aa';ctx.fillRect(117,77,24,99);ctx.fillRect(112,65,33,23);
      for(let x=117;x<141;x+=7){ctx.fillStyle='#625e54';ctx.fillRect(x,69,3,11);}
      for(let k=0;k<13;k++){const x=17*k,y=161+(k%3)*8;ctx.fillStyle=k%2?'#c8bba2':'#bc997a';ctx.fillRect(x,y,15,34);}
    }else if(i===2){
      ctx.fillStyle='#b97a58';ctx.fillRect(67,116,117,61);
      for(const y of [84,111,140]){
        ctx.fillStyle='#546657';ctx.beginPath();ctx.moveTo(45,y+13);ctx.quadraticCurveTo(84,y+18,125,y-18);
        ctx.quadraticCurveTo(167,y+16,208,y+9);ctx.lineTo(192,y+19);ctx.lineTo(60,y+23);ctx.fill();
      }
    }else if(i===3){
      // Palace of Fine Arts: lagoon, open colonnade and copper dome.
      const column=(x,y,h,w)=>{
        ctx.fillStyle='#ab805f';ctx.fillRect(x-1,y,w+2,h);
        ctx.fillStyle='#e1be8b';ctx.fillRect(x+1,y,w*.46,h);
        ctx.fillRect(x-2,y-3,w+4,4);ctx.fillRect(x-2,y+h-3,w+4,4);
      };
      ctx.fillStyle='#657b58';ctx.fillRect(0,151,256,43);
      for(const x of [11,30,49,68,173,192,211,230])column(x,133,51,7);
      for(const x of [7,170]){ctx.fillStyle='#dbb68d';ctx.fillRect(x,125,78,9);}
      for(const x of [80,94,151,165])column(x,100,83,9);
      ctx.fillStyle='#aa8064';ctx.fillRect(75,88,103,13);
      ctx.fillStyle='#d4b18a';ctx.fillRect(81,76,91,14);
      const dome=ctx.createLinearGradient(85,58,166,72);
      dome.addColorStop(0,'#bf937f');dome.addColorStop(.45,'#ddc1a2');dome.addColorStop(1,'#937667');
      ctx.fillStyle=dome;ctx.beginPath();ctx.ellipse(127,78,43,30,0,Math.PI,2*Math.PI);ctx.fill();
      ctx.fillStyle='#e2bf96';ctx.fillRect(74,99,106,4);
      ctx.fillStyle='#b99678';ctx.fillRect(76,183,103,6);
      ctx.globalAlpha=.42;ctx.save();ctx.translate(0,388);ctx.scale(1,-1);
      ctx.drawImage(c,i*256+4,139,248,54,4,139,248,54);ctx.restore();ctx.globalAlpha=1;
    }else if(i===4){
      // Alcatraz from the bay, the cellhouse and the slender lighthouse.
      ctx.fillStyle='#8a8978';ctx.beginPath();ctx.moveTo(1,201);
      ctx.lineTo(50,172);ctx.lineTo(104,153);ctx.lineTo(161,152);
      ctx.lineTo(218,177);ctx.lineTo(252,200);ctx.fill();
      ctx.fillStyle='#e4d8b9';ctx.fillRect(61,138,98,25);
      ctx.fillStyle='#a1886e';ctx.fillRect(60,135,101,4);
      ctx.fillStyle='#706e67';
      for(let x=65;x<155;x+=7)for(const y of [143,152])ctx.fillRect(x,y,3,5);
      ctx.fillStyle='#ede4ce';ctx.beginPath();ctx.moveTo(171,159);ctx.lineTo(174,95);
      ctx.lineTo(179,95);ctx.lineTo(183,159);ctx.fill();
      ctx.fillStyle='#586166';ctx.fillRect(172,88,9,9);ctx.fillRect(170,86,13,3);
    }else{
      // Lombard Street's switchbacks between banks of hydrangeas.
      ctx.fillStyle='#608262';ctx.beginPath();ctx.moveTo(11,250);
      ctx.lineTo(77,74);ctx.lineTo(165,74);ctx.lineTo(248,250);ctx.fill();
      ctx.beginPath();ctx.moveTo(115,80);ctx.bezierCurveTo(190,90,52,111,101,125);
      ctx.bezierCurveTo(243,148,36,165,66,190);ctx.bezierCurveTo(76,207,197,208,197,246);
      ctx.strokeStyle='#d7c9a7';ctx.lineWidth=15;ctx.stroke();
      ctx.strokeStyle='#b67c69';ctx.lineWidth=10;ctx.stroke();
      for(let k=0;k<87;k++){
        const y=90+(k*33.7)%145,x=116+.43*(y-65)*Math.sin(k*2.41);
        ctx.fillStyle=k%3?'#a58ba2':'#d1bfcd';ctx.fillRect(x,y,2.8,2);
      }
    }
    // Clouds, reflected strokes and foreground shapes give the tiny paintings
    // a horizon and depth even from the boardwalk.
    for(let k=0;i!==5 && k<53;k++){
      const x=(k*47.17+i*11)%255,y=201+(k*13.3)%42;
      ctx.fillStyle=k%3?'rgba(235,222,177,.39)':'rgba(46,101,124,.55)';
      ctx.fillRect(x,y,3+k%11,1.4);
    }
    if(i===0 || i===4){
      for(let j=0;j<2;j++){
        const x=42+142*j,y=206-j*4;
        ctx.fillStyle='#f8ebd2';ctx.beginPath();ctx.moveTo(x,y-37);ctx.lineTo(x,y-2);ctx.lineTo(x-17,y-2);ctx.fill();
        ctx.fillStyle='#725044';ctx.fillRect(x-21,y,32,4);
      }
    }
    framePainting(ctx,c,i);
    ctx.restore();
  }
  return c;
}

// Paint the relief and bulb sockets once per atlas tile. The moulding still
// catches light at walking distance without a separate mesh for every bulb.
function framePainting(ctx,atlas,index){
  const scene=document.createElement('canvas');scene.width=scene.height=256;
  scene.getContext('2d').drawImage(atlas,index*256,0,256,256,0,0,256,256);
  const enamel=ctx.createLinearGradient(0,0,238,200);
  enamel.addColorStop(0,'#b79b68');enamel.addColorStop(.27,'#f6e1ba');
  enamel.addColorStop(.72,'#e4cb9e');enamel.addColorStop(1,'#b2966d');
  ctx.fillStyle=enamel;ctx.fillRect(0,0,256,256);
  const medallion=new Path2D();
  medallion.moveTo(128,28);
  medallion.bezierCurveTo(157,28,161,49,183,46);
  medallion.bezierCurveTo(186,66,212,58,210,89);
  medallion.bezierCurveTo(208,109,224,117,216,147);
  medallion.bezierCurveTo(210,172,205,181,211,194);
  medallion.bezierCurveTo(189,195,175,216,149,215);
  medallion.quadraticCurveTo(128,234,107,215);
  medallion.bezierCurveTo(81,216,67,195,45,194);
  medallion.bezierCurveTo(51,181,46,172,40,147);
  medallion.bezierCurveTo(32,117,48,109,46,89);
  medallion.bezierCurveTo(44,58,70,66,73,46);
  medallion.bezierCurveTo(95,49,99,28,128,28);medallion.closePath();
  ctx.save();ctx.clip(medallion);ctx.drawImage(scene,32,24,192,200);ctx.restore();
  for(const [color,width] of [['#77522c',7],['#f4cf80',4],['#9c713e',1.3]]){
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(medallion);
  }
  for(const [x,y,sx,sy,tint] of [[0,0,1,1,'#37717b'],[256,0,-1,1,'#a45142'],
    [0,256,1,-1,'#647b52'],[256,256,-1,-1,'#58754e']]){
    ctx.save();ctx.translate(x,y);ctx.scale(sx,sy);
    const vine=new Path2D();
    vine.moveTo(18,81);vine.bezierCurveTo(41,70,18,41,56,35);
    vine.bezierCurveTo(83,32,77,14,59,19);vine.bezierCurveTo(44,22,52,36,60,28);
    vine.moveTo(35,52);vine.bezierCurveTo(5,54,17,25,29,28);
    vine.bezierCurveTo(42,31,34,44,28,38);
    for(const [color,width] of [['#94713e',6],['#eccc8c',4], [tint,2]]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(vine);
    }
    ctx.restore();
  }
  ctx.lineWidth=4;ctx.strokeStyle='#85582e';ctx.strokeRect(3,3,250,250);
  ctx.lineWidth=2;ctx.strokeStyle='#ffdc8e';ctx.strokeRect(7,7,242,242);
  for(let k=0;k<14;k++){
    const offset=12+k*17.8;
    for(const [x,y] of [[offset,5],[offset,251],[5,offset],[251,offset]]){
      ctx.fillStyle='#906232';ctx.beginPath();ctx.arc(x,y,3.45,0,tau);ctx.fill();
      ctx.fillStyle='#fff0bf';ctx.beginPath();ctx.arc(x-.6,y-.7,2.38,0,tau);ctx.fill();
    }
  }
}

// The gray gable beyond the carousel in Stephen Edmonds' 2014 Center Stage
// photograph. Its width fits the mapped building step. Ridge height and
// roof depth are estimated from the photograph.
function carouselBackdrop(batch,wall,point,solid,glass){
  const frame=wall(point(79.8,39.22),point(79.8,25.61));
  const p=(x,y,d)=>frame.point(x,y,d);
  const width=frame.length,mid=width/2,eave=6.79,ridge=10.68,depth=14.6;
  const slope=(ridge-eave)/mid;
  const height=x=>ridge-Math.abs(x-mid)*slope;
  const siding=solid('#818690'),edge=solid('#deddd5'),roof=solid('#545455');
  const joint=solid('#777c84');
  for(const paint of [siding,edge,joint])paint.emissive.copy(paint.color).multiplyScalar(.23);
  for(const d of [0,-depth]){
    batch.triangle(siding,p(0,eave,d),p(width,eave,d),p(mid,ridge,d));
    for(let x=.20;x<width-.10;x+=.24){
      const outside=d===0 ? .009 : -.009;
      frame.panel(joint,x,x+.013,eave,height(x),d+outside);
    }
  }
  for(const x of [-.14,width+.14]){
    batch.quad(roof,p(x,height(x),.20),p(mid,ridge,.20),
      p(mid,ridge,-depth-.20),p(x,height(x),-depth-.20));
    batch.quad(edge,p(x,height(x)-.115,.20),p(mid,ridge-.115,.20),
      p(mid,ridge,.20),p(x,height(x),.20));
  }
  // The court end steps at the second story. Carry the siding down to the
  // gallery fascia on each surveyed face so the trim meets the window heads.
  for(const [a,b] of [
    [[79.94,30.45],[80.07,25.51]],[[81.45,30.52],[79.94,30.45]],
    [[81.08,39.28],[81.45,30.52]]
  ]){
    const face=wall(point(...a),point(...b)),length=face.length;
    face.box(siding,0,length,3.18,eave,-.13,.22);
    face.box(edge,0,length,3.18,3.28,.22,.28);
    const count=Math.floor(length/1.55);
    for(let i=0;i<count;i++){
      const center=(i+.5)*length/count;
      face.box(edge,center-.61,center+.61,3.53,6.29,.22,.29);
      face.panel(glass,center-.53,center+.53,3.63,6.19,.30);
      face.box(edge,center-.53,center+.53,5.16,5.22,.30,.33);
      face.box(edge,center-.024,center+.024,5.22,6.21,.30,.33);
    }
  }
  // A shallow second rake frames the pair of divided-light sash windows.
  for(const x of [.89,width-.89]){
    const y=height(x)-.34;
    beam(batch,edge,p(x,y,.075),p(mid,ridge-.34,.075),.095);
    frame.box(edge,x-.045,x+.045,eave,y,.035,.115);
  }
  const sill=eave+.19,head=ridge-.98;
  for(const x of [mid-.64,mid+.64]){
    frame.box(edge,x-.50,x+.50,sill,head,.028,.105);
    frame.panel(glass,x-.405,x+.405,sill+.11,head-.10,.112);
    frame.box(edge,x-.43,x+.43,head-.85,head-.78,.103,.14);
    frame.box(edge,x-.022,x+.022,head-.78,head-.08,.105,.133);
    frame.box(edge,x-.41,x+.41,head-.47,head-.43,.105,.133);
    frame.box(edge,x-.54,x+.54,sill-.06,sill+.025,.04,.18);
  }
}

function courtBuildings(front,wall,solid,glass,batch,point){
  // The shop elevations frame the approach. Their ground outlines are the
  // surveyed concourse edges of buildings H, N and J.
  const wood=solid('#87654c'),cap=solid('#604c40'),trim=solid('#b59d7c');
  const outlines=[
    [[55.58,1.45],[55.63,12.75],[73.16,12.67],[73.16,8.87],[76.60,8.85],[76.59,3.64],[67.70,3.66],[67.72,1.41]],
    [[38.29,24.66],[57.07,25.04],[80.07,25.51],[79.94,30.45],[81.45,30.52],[81.08,39.28],[73.92,39.39],[74,52.65],[62.63,54.55],[62.53,50.39],[54.9,49.91],[46.97,46.47],[40.98,39.70],[38.5,31.59]],
    [[87.62,9.89],[100.24,9.88],[100.24,8.71],[107.81,8.71],[107.8,-.2],[105.8,-.2],[105.82,-3.17],[106.55,-3.18],[106.55,-10.17],[96.95,-10.17],[96.95,-11.34],[87.74,-11.33],[87.73,-3.46],[88.63,-3.45],[88.63,-.35],[87.62,-.35]],
    [[122.18,14.62],[124.67,14.63],[124.63,23.70],[141.78,23.79],[141.81,19.27],[149.63,19.32],[149.73,2.95],[146.42,2.95],[146.47,-7.59],[143.68,-7.60],[143.72,-11.50],[139.21,-15.91],[135.37,-15.93],[135.36,-13.98],[113.04,-14.12],[109.35,-14.14],[109.26,-1.83],[113.03,-1.81],[112.98,5.41],[122.23,5.47]],
    [[125.01,33.63],[110.91,33.42],[110.12,32.56],[108.25,32.50],[106.03,34.67],[106.08,37.02],[107.91,38.95],[107.75,50.51],[115.23,50.61],[115.28,48.19],[119.15,48.23],[119.13,49.59],[124.77,49.67]],
    [[99.72,42.59],[89.47,42.88],[82.11,50.79],[82.11,63.72],[91.89,64.15],[91.68,71.54],[96.52,76.43],[102.52,77.61],[102.67,80.19],[139.79,80.08],[149.66,70.23],[149.73,63.16],[146.52,63.04],[146.56,54.05],[147.72,53.99],[147.87,45.81],[136.75,34.89],[132.13,34.95],[128.30,38.83],[128.08,45.48],[129.86,45.47],[129.67,53.49],[116.99,53.14],[111.76,58.40],[103.20,58.30],[103.40,46.63],[99.68,46.56]]

  ];
  for(const outline of outlines){
    const shape=outline.map(([u,d])=>point(u,d));batch.floor(cap,shape,6.76);
    for(let i=0;i<shape.length;i++){
      const f=wall(shape[i],shape[(i+1)%shape.length]);f.panel(wood,0,f.length,.075,6.76);
      // Expose the display glazing on the court-facing side of the timber.
      const court=point(centerU,centerD);
      const side=Math.sign(-(court[0]-shape[i][0])*f.tz+(court[1]-shape[i][1])*f.tx);
      if(f.length<2.4)continue;
      const bays=Math.ceil(f.length/3.05),step=f.length/bays,face=side*.085;
      for(let j=0;j<bays;j++){
        const x=j*step;
        for(const y of [.55,3.86])f.panel(glass,x+.18,x+step-.18,y,y+1.98,face);
        f.box(trim,x+.08,x+.19,.11,6.65,-.09,.10);
      }
      f.box(trim,0,f.length,2.93,3.16,-.13,.16);
      f.box(cap,0,f.length,6.62,6.78,-.24,.25);
    }
  }
  carouselBackdrop(batch,wall,point,solid,glass);
  const bridge=wall(point(53.17,8.44),point(53.18,22.54));
  pierGallerySpan(bridge,.89,[-1,1],wood,cap);
  for(const d of [8.51,22.45])front.box(wood,53.04,53.31,.09,3.40,d-.13,d+.13);
}

export function buildCarouselCourt(batch,parent,front,wall,solid,glass,point,decking){
  batch.floor(decking,[[49.9,7.2],[75,-3.4],[119,-3.4],[126,16],[130,36],[108,48],[83,52],[48,36]].map(([u,d])=>point(u,d)),.063);
  courtBuildings(front,wall,solid,glass,batch,point);
  const paint=(color,shine=.10)=>{
    const m=solid(color,shine);m.emissive.copy(m.color).multiplyScalar(.45);return m;
  };
  const cream=paint('#f3ddac'),blue=paint('#529cc1'),red=paint('#a72525'),gold=paint('#c79648',.40);
  const brown=paint('#7c5135'),ivory=paint('#f0e6d1');
  const lit=paint('#ffdb94');lit.emissive.set('#ffe294');
  const [cx,cz]=point(centerU,centerD);
  const polar=(r,a,y)=>front.point(centerU+r*Math.cos(a),y,centerD+r*Math.sin(a));
  const profile=(m,coords)=>turned(batch,m,cx,cz,coords,48);
  function skin(m,a,b,r0,h0,r1,h1){
    batch.quad(m,polar(r0,a,h0),polar(r0,b,h0),polar(r1,b,h1),polar(r1,a,h1));
  }
  function globe(m,x,z,y,r){
    turned(batch,m,x,z,[[y-r,0],[y-.65*r,.76*r],[y,.99*r],[y+.67*r,.74*r],[y+r,0]],12);
  }
  profile(brown,[[.09,5.14],[.29,5.15],[.34,5.08],[.34,0]]);
  profile(red,[[.26,5.16],[.32,5.16]]);
  profile(gold,[[2.93,3.19],[3.05,3.27],[3.16,3.27],[3.22,3.15],[3.22,0]]);
  profile(cream,[[.34,1.01],[.52,1.12],[2.83,1.12],[2.94,1.24],[3.22,.91],[5.68,.93]]);
  profile(red,[[5.20,2.96],[5.42,3.12],[5.60,3.09],[5.80,2.42]]);
  const panels=printedDisplay(parent,paintedPanels(),6,1,'Painted San Francisco carousel panels');
  const wine=paint('#761626'),velvet=paint('#aa2539');
  const sectors=16;
  for(let i=0;i<sectors;i++){
    const a=tau*i/sectors,b=tau*(i+1)/sectors,m=i%2?ivory:blue;
    const roof=[[5.32,6.06],[4.22,6.14],[2.78,6.55],[1.52,7.14],[.86,7.73],[.70,7.94]];
    for(let j=1;j<roof.length;j++)skin(m,a,b,...roof[j-1],...roof[j]);
    // Pressed seams follow the change of slope in the sheet-metal roof.
    for(let j=1;j<roof.length;j++){
      const [r0,y0]=roof[j-1],[r1,y1]=roof[j];
      beam(batch,m,polar(r0,a,y0+.013),polar(r1,a,y1+.013),.032);
    }
    skin(ivory,a,b,.89,8.04,.05,9.38);
    const mid=(a+b)/2;
    batch.triangle(blue,polar(.91,a,8.05),polar(.91,b,8.05),polar(.43,mid,8.81));
    batch.triangle(red,polar(.82,mid-.054,8.20),polar(.82,mid+.054,8.20),polar(.85,mid,8.12));
    const n=6;
    for(let j=0;j<n;j++){
      const alpha=a+(b-a)*j/n,beta=a+(b-a)*(j+1)/n;
      const crest=t=>6.07+.21*Math.cos(Math.PI*2*t/n);
      batch.quad(gold,polar(5.32,alpha,5.52),polar(5.32,beta,5.52),polar(5.32,beta,crest(j+1)),polar(5.32,alpha,crest(j)));
      beam(batch,lit,polar(5.34,alpha,crest(j)),polar(5.34,beta,crest(j+1)),.043);
      const scallop=t=>5.33-.16*Math.cos(Math.PI*2*t/n);
      batch.quad(cream,polar(5.25,alpha,scallop(j)),polar(5.25,beta,scallop(j+1)),polar(5.26,beta,5.55),polar(5.26,alpha,5.55));
    }
    // Painted cornice and underside share the atlas. Both follow the actual
    // inclined panels, so the ceiling is visible from the foot of the rail.
    const surface=(r0,h0,r1,h1)=>({point:(u,v)=>polar(r0+(r1-r0)*v,a+(b-a)*u,h0+(h1-h0)*v)});
    panels.add(surface(5.47,5.54,5.47,5.96),.035,0,0,.93,1,i%6);
    panels.add(surface(3.10,5.36,5.26,5.52),0,0,0,1,1,(i+2)%6);
    beam(batch,gold,polar(3.07,a,5.40),polar(5.29,a,5.53),.063);
    for(let j=0;j<4;j++){
      const t=a+(b-a)*j/4,e=a+(b-a)*(j+1)/4;
      // A fan of deep velvet folds radiates from the hub. Each fold keeps
      // its ridge and valley on the same edge as its neighbour.
      const mid=(t+e)/2;
      batch.quad(wine,polar(.86,t,5.65),polar(.86,mid,5.65),
        polar(3.11,mid,5.22),polar(3.11,t,5.31));
      batch.quad(velvet,polar(.86,mid,5.65),polar(.86,e,5.65),
        polar(3.11,e,5.31),polar(3.11,mid,5.22));
      const edgeY=angle=>5.36-.10*Math.pow(Math.sin((angle-a)*sectors),2);
      const midAngle=(t+e)/2;
      beam(batch,gold,polar(3.10,t,edgeY(t)),polar(3.10,midAngle,edgeY(midAngle)),.05);
      beam(batch,gold,polar(3.10,midAngle,edgeY(midAngle)),polar(3.10,e,edgeY(e)),.05);
      const bulb=polar(3.10,midAngle,edgeY(midAngle)-.025);
      globe(lit,bulb[0],bulb[2],bulb[1],.039);
      const v=polar(3.25,t,3.14);
      globe(lit,v[0],v[2],v[1],.043);
    }
    if(i%4===0){
      // Fixed curtains gather at the rail and fan out under the scalloped rim.
      for(let j=0;j<7;j++){
        const offset=(j-3)*.018,tint=j%2?cream:ivory;
        const aa=a+offset,bb=aa+.021;
        batch.quad(tint,polar(5.13,a+offset*.22,1.36),polar(5.13,a+(offset+.021)*.22,1.36),
          polar(5.14,bb,5.38),polar(5.14,aa,5.38));
      }
      beam(batch,gold,polar(5.13,a,.36),polar(5.13,a,1.43),.078);
    }
    for(let k=0;k<9;k++){
      const angle=a+(b-a)*(k+.5)/9,[x,y,z]=polar(5.34,angle,5.48);
      globe(lit,x,z,y,.035);
    }
    for(const radius of [3.18,5.77]){
      const height=radius>5?1.01:4.13,floor=radius>5?.09:3.22;
      for(const h of [floor+.085,height])beam(batch,radius>5?red:gold,polar(radius,a,h),polar(radius,b,h),.045);
      for(let k=0;k<6;k++){
        const t=a+(b-a)*k/6;
        beam(batch,radius>5?red:gold,polar(radius,t,floor),polar(radius,t,height),k===0?.047:.025);
      }
    }
  }
  // The upper platform is reached by a staircase wrapping around the hub.
  for(let i=0;i<18;i++){
    const a=1.06+i*.113,b=a+.113,y=.34+(i+1)*.16;
    batch.quad(brown,polar(1.25,a,y),polar(2.02,a,y),polar(2.02,b,y),polar(1.25,b,y));
    skin(red,a,b,2.04,y-.16,2.04,y);
    beam(batch,gold,polar(2.04,a,y+.67),polar(2.04,b,y+.83),.035);
    if(i%2===0)beam(batch,gold,polar(2.04,a,y),polar(2.04,a,y+.70),.026);
  }
  panels.finish();
  profile(blue,[[7.87,.73],[7.92,.94],[8.04,.92],[8.08,.84]]);
  globe(red,cx,cz,9.52,.19);

  for(const [i,booth] of booths.entries()){
    const {u,d,width,depth}=booth,w=width/2,l=depth/2;
    front.box(i===0?blue:red,u-l,u+l,.09,.23,d-w,d+w);
    front.box(cream,u-l+.04,u+l-.04,.23,1.02,d-w+.04,d+w-.04);
    for(let j=0;j<3;j++){
      const dd=d-w+.12+j*(width-.18)/3;
      front.box(brown,u-l-.015,u-l+.008,.30,.91,dd,dd+.035);
    }
    for(const x of [u-l+.06,u+l-.06])for(const dd of [d-w+.06,d+w-.06])
      front.box(gold,x-.027,x+.027,1.01,2.03,dd-.027,dd+.027);
    const signFace=wall(point(u-l-.025,d-w),point(u-l-.025,d+w));
    for(let j=0;j<3;j++){
      signFace.box(gold,j*width/3+.027,(j+1)*width/3-.026,.32,.87,-.013,.008);
      signFace.box(cream,j*width/3+.046,(j+1)*width/3-.045,.35,.84,.009,.017);
      facadeLettering(parent,signFace,i===0?'TICKETS':'TOKENS',(j+.50)*width/3,.64,.023,
        width*.26,.126,'#54352b','Georgia, serif');
    }
    if(i===0){
      signFace.box(blue,.05,width-.05,1.73,2.06,-.14,.006);
      facadeLettering(parent,signFace,'CAROUSEL',w,1.89,.013,width*.83,.218,'#fce3a0','Georgia, serif');
    }
    const peak=front.point(u,2.41,d);
    const corners=[[u-l-.14,d-w-.14],[u+l+.14,d-w-.14],[u+l+.14,d+w+.14],[u-l-.14,d+w+.14]];
    for(let j=0;j<4;j++){
      const [x0,d0]=corners[j],[x1,d1]=corners[(j+1)%4];
      batch.triangle(i===0&&j%2?cream:red,front.point(x0,2.0,d0),front.point(x1,2.0,d1),peak);
    }
  }
  return new CarouselHorses(parent,cx,cz,-Math.atan2(front.tz,front.tx));
}
