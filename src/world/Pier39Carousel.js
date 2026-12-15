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
    if(i%3===0){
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
    }else if(i%3===1){
      ctx.fillStyle='#e4d1aa';ctx.fillRect(117,77,24,99);ctx.fillRect(112,65,33,23);
      for(let x=117;x<141;x+=7){ctx.fillStyle='#625e54';ctx.fillRect(x,69,3,11);}
      for(let k=0;k<13;k++){const x=17*k,y=161+(k%3)*8;ctx.fillStyle=k%2?'#c8bba2':'#bc997a';ctx.fillRect(x,y,15,34);}
    }else{
      ctx.fillStyle='#b97a58';ctx.fillRect(67,116,117,61);
      for(const y of [84,111,140]){
        ctx.fillStyle='#546657';ctx.beginPath();ctx.moveTo(45,y+13);ctx.quadraticCurveTo(84,y+18,125,y-18);
        ctx.quadraticCurveTo(167,y+16,208,y+9);ctx.lineTo(192,y+19);ctx.lineTo(60,y+23);ctx.fill();
      }
    }
    // Clouds, reflected strokes and foreground shapes give the tiny paintings
    // a horizon and depth even from the boardwalk.
    for(let k=0;k<53;k++){
      const x=(k*47.17+i*11)%255,y=201+(k*13.3)%42;
      ctx.fillStyle=k%3?'rgba(235,222,177,.39)':'rgba(46,101,124,.55)';
      ctx.fillRect(x,y,3+k%11,1.4);
    }
    if(i%2===0){
      for(let j=0;j<2;j++){
        const x=42+142*j,y=206-j*4;
        ctx.fillStyle='#f8ebd2';ctx.beginPath();ctx.moveTo(x,y-37);ctx.lineTo(x,y-2);ctx.lineTo(x-17,y-2);ctx.fill();
        ctx.fillStyle='#725044';ctx.fillRect(x-21,y,32,4);
      }
    }
    for(let k=0;k<4;k++){
      ctx.save();ctx.translate(k%2?251:5,k>=2?250:6);ctx.scale(k%2?-1:1,k>=2?-1:1);
      ctx.fillStyle='#c29b62';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(80,0);
      ctx.bezierCurveTo(60,18,39,3,25,25);ctx.bezierCurveTo(8,38,20,62,0,83);ctx.fill();
      ctx.strokeStyle='#715031';ctx.lineWidth=3;
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.arc(13+j*11,12,6+j*.8,Math.PI,Math.PI*2.85);ctx.stroke();
      }
      ctx.restore();
    }
    for(let j=0;j<3;j++){ctx.strokeStyle=['#916436','#e2c783','#be9754'][j];ctx.lineWidth=5-j;ctx.strokeRect(3+j*5,3+j*5,250-j*10,250-j*10);}
    ctx.restore();
  }
  return c;
}

function courtBuildings(front,wall,solid,glass,batch,point){
  // The shop elevations frame the approach. Their ground outlines are the
  // surveyed concourse edges of buildings H, N and J.
  const wood=solid('#87654c'),cap=solid('#604c40'),trim=solid('#b59d7c');
  const outlines=[
    [[55.58,1.45],[55.63,12.75],[73.16,12.67],[73.16,8.87],[76.60,8.85],[76.59,3.64],[67.70,3.66],[67.72,1.41]],
    [[38.29,24.66],[57.07,25.04],[80.07,25.51],[79.94,30.45],[81.45,30.52],[81.08,39.28],[73.92,39.39],[74,52.65],[62.63,54.55],[62.53,50.39],[54.9,49.91],[46.97,46.47],[40.98,39.70],[38.5,31.59]],
    [[87.62,9.89],[100.24,9.88],[100.24,8.71],[107.81,8.71],[107.8,-.2],[105.8,-.2],[105.82,-3.17],[106.55,-3.18],[106.55,-10.17],[96.95,-10.17],[96.95,-11.34],[87.74,-11.33],[87.73,-3.46],[88.63,-3.45],[88.63,-.35],[87.62,-.35]],
    [[122.18,14.62],[124.67,14.63],[124.63,23.70],[141.78,23.79],[141.81,19.27],[149.63,19.32],[149.73,2.95],[143.68,-7.60],[135.38,-20.33],[113.09,-20.46],[113.04,-14.12],[109.35,-14.14],[109.26,-1.83],[113.03,-1.81],[112.98,5.41],[122.23,5.47]],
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
  const wine=paint('#921926'),velvet=paint('#bd3240');
  const sectors=16;
  for(let i=0;i<sectors;i++){
    const a=tau*i/sectors,b=tau*(i+1)/sectors,m=i%2?ivory:blue;
    const roof=[[5.32,6.06],[4.22,6.14],[2.78,6.55],[1.52,7.14],[.86,7.73],[.70,7.94]];
    for(let j=1;j<roof.length;j++)skin(m,a,b,...roof[j-1],...roof[j]);
    skin(m,a,b,.89,7.98,.05,9.38);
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
    panels.add(surface(3.09,5.42,5.26,5.52),.02,0,0,.96,1,(i+2)%6);
    beam(batch,gold,polar(3.07,a,5.40),polar(5.29,a,5.53),.063);
    for(let j=0;j<4;j++){
      const t=a+(b-a)*j/4,e=a+(b-a)*(j+1)/4;
      skin(j%2?wine:velvet,t,e,.86,5.67,3.11,5.32-.06*(j%2));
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
  profile(red,[[7.87,.73],[7.92,.94],[8.04,.92],[8.08,.84]]);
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
