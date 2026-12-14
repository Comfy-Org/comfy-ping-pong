// Q-04/05, level 1. BrokenSphere's Pier 39 exterior views show the covered
// seating, timber posts, shop windows and bridge. Porch depths are estimates.
import * as THREE from 'three';
import {beam,turned,finishPierTimber} from './WaterfrontFixtures.js';
import {curbLantern} from './PierBulkhead.js';
import {facadeLettering} from './FacadeLettering.js';

const north=[21.31,-54.54],south=[20.42,-42.83];
const span=Math.hypot(south[0]-north[0],south[1]-north[1]);
const ux=(south[0]-north[0])/span,ud=(south[1]-north[1])/span;
const local=(u,d)=>[north[0]+ux*u-ud*d,north[1]+ud*u+ux*d];
const posts=[.15,3.94,7.94,span-.12];
const tables=[2.08,6.02,9.92];
const lamp=local(10.10,4.43);
const patio=3.95;
export const bakeryBalcony=[[.03,.55],[span-.03,.55],[span-.03,patio-.10],[.03,patio-.10]].map(([u,d])=>local(u,d));
const porchRing=back=>[[0,back],[span,back],[span,patio+.24],[0,patio+.24]].map(([u,d])=>local(u,d));
// Leave the furniture side of the aisle out of the floor mask. The player
// can walk up to the display glass through the gaps between table groups.
const windowEdge=[[0,.92]];
for(const [u,half,depth] of [...tables.map(u=>[u,.80,1.69]),[8.60,.29,1.91]].sort((a,b)=>a[0]-b[0])){
  windowEdge.push([u-half,.92],[u-half,depth],[u+half,depth],[u+half,.92]);
}
export const bakeryFloor=[...windowEdge,[span,.92],[span,patio+.24],[0,patio+.24]].map(([u,d])=>local(u,d));

export function bakeryObstacles(toWorld,colliders){
  function block(at,r,name){
    const [x,z]=toWorld(at);
    colliders.push({name,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r});
  }
  for(const u of posts)block(local(u,patio-.19),.115,'Bakery porch post');
  for(const u of tables)block(local(u,1.12),.64,'Bakery café table and chairs');
  block(local(8.60,1.62),.23,'Bakery planter');
  block(lamp,.20,'Bakery lamp');
}

export function buildPier39Bakery(batch,parent,wall,xy,solid,glass,ground,paving){
  const f=wall(xy(north),xy(south)),p=(u,y,d)=>f.point(u,y,d);
  const timber=solid('#756552'),dark=solid('#413e39'),rail=solid('#a38b69');
  const red=solid('#aa3041'),scarlet=solid('#ca4654'),cream=solid('#e9dcc0');
  const sash=solid('#51453e'),siding=solid('#78766d'),iron=solid('#525c59',.49);
  finishPierTimber(f,timber,rail);
  const gold=solid('#caab69'),light=solid('#fff0c6'),slate=solid('#625c54');
  light.emissive.set('#f7d899');light.emissiveIntensity=.65;
  const text=(str,u,y,d,width,height,col='#f4e9ca',font='Georgia, serif',options)=>
    facadeLettering(parent,f,str,u,y,d,width,height,col,font,options);
  const patioPavers=paving.clone();
  patioPavers.color.set('#988a7e');patioPavers.map=paving.map.clone();patioPavers.map.repeat.multiplyScalar(1.7);
  ground.floor(patioPavers,porchRing(.28).map(xy),.092);
  f.box(siding,0,span,.09,3.49,.01,.26);
  for(let y=.26;y<3.41;y+=.19)f.panel(rail,0,span,y,y+.014,.267);
  const displayGlass=glass.clone();
  displayGlass.transparent=true;displayGlass.depthWrite=false;displayGlass.opacity=.17;
  const rack=solid('#704a35'),wallPaint=solid('#725439'),crust=solid('#c38b48'),cut=solid('#e4c699');
  const loaves=[];
  for(let i=0;i<5;i++){
    const a=.29+i*2.29,b=a+2.02,bottom=i===3?.10:.53,face=i===3?.40:.74;
    f.box(sash,a-.07,a,bottom,2.98,.27,face);
    f.box(sash,b,b+.07,bottom,2.98,.27,face);
    f.box(sash,a,b,bottom,bottom+.066,.27,face);
    f.box(sash,a,b,2.63,2.98,.27,face);
    if(i!==3){
      f.panel(wallPaint,a,b,bottom+.06,2.62,.275);
      for(const h of [.77,1.24,1.71]){
        f.box(rack,a+.02,b-.02,h-.04,h,.28,face-.045);
        for(let j=0;j<5;j++){
          const u=a+.21+j*.39+.018*Math.sin(i+j+h),d=.498+.034*Math.cos(2*j+i);
          loaves.push([u,h+.074,d,.149+.025*Math.sin(2*j+h+i),.093,.112]);
          for(const off of [-.047,.04]){
            batch.quad(cut,p(u+off-.024,h+.14,d+.057),p(u+off+.013,h+.164,d+.01),
              p(u+off+.036,h+.157,d-.023),p(u+off+.003,h+.139,d+.037));
          }
        }
      }
    }
    f.panel(i===3?glass:displayGlass,a,b,bottom+.066,2.63,face+.008);
    f.panel(red,a,b,2.66,2.90,face+.013);
    for(let u=a+.16;u<b-.12;u+=.29)f.panel(gold,u,u+.18,2.69,2.85,face+.018);
    f.box(sash,(a+b)/2-.025,(a+b)/2+.025,bottom,2.65,face+.012,face+.034);
    f.box(sash,a,b,1.12,1.16,face+.014,face+.038);
    if(i===3)f.box(gold,b-.22,b-.18,.79,1.05,face+.015,face+.09);
  }
  const baked=new THREE.InstancedMesh(new THREE.SphereGeometry(1,12,8),crust,loaves.length);
  const instance=new THREE.Object3D();
  loaves.forEach(([u,h,d,rx,ry,rz],i)=>{
    instance.position.fromArray(p(u,h,d));instance.rotation.y=-Math.atan2(f.tz,f.tx);
    instance.scale.set(rx,ry,rz);instance.updateMatrix();baked.setMatrixAt(i,instance.matrix);
    baked.setColorAt(i,new THREE.Color().setScalar(.84+.15*(i%7)/6));
  });
  baked.name='Boudin display loaves';parent.add(baked);
  for(const u of posts){
    f.box(timber,u-.103,u+.103,.092,3.65,patio-.29,patio-.09);
    for(const sign of [-1,1])if(u+sign*.55>0 && u+sign*.55<span){
      beam(batch,timber,p(u,2.93,patio-.19),p(u+sign*.54,3.59,patio-.19),.096);
    }
    f.box(dark,u-.07,u+.07,3.31,3.53,.31,patio+.01);
  }
  f.box(timber,-.12,span+.12,3.55,3.84,.11,patio+.10);
  // The outside rail follows the balcony edge. Short returns guard the exposed
  // corners while leaving the upper boardwalk open at both ends.
  for(const u of [0,span])for(const [a,b] of [[.32,1.45],[3.67,patio]]){
    f.box(rail,u-.04,u+.04,4.80,4.88,a,b);
    for(let depth=a;depth<b;depth+=.15)f.box(rail,u-.027,u+.027,3.84,4.81,depth,depth+.034);
  }
  for(let y of [3.98,4.82])f.box(rail,-.12,span+.12,y,y+.085,patio-.08,patio+.06);
  for(let i=0;i<=64;i++){
    const u=span*i/64,r=i%8===0?.046:.024;
    f.box(rail,u-r,u+r,3.83,4.85,patio-.035,patio+.027);
  }
  // Dark timber shingles and upper double-hung windows behind the balcony.
  f.box(slate,0,span,3.83,8.21,-2.57,.31);
  f.box(timber,0,span,8.19,8.36,-2.66,.47);
  for(let y=4.93;y<8.15;y+=.21)f.panel(dark,0,span,y,y+.016,.316);
  for(let u=.58;u<span-1.1;u+=2.88){
    f.box(cream,u,u+1.28,5.75,7.83,.32,.39);
    f.panel(glass,u+.078,u+1.20,5.86,7.72,.40);
    f.box(cream,u+.055,u+1.225,6.79,6.84,.402,.428);
  }
  const theater=solid('#e1c782');
  f.box(theater,span*.63,span+.32,4.77,8.49,.36,.62);
  for(let y=4.89;y<8.41;y+=.167)f.panel(gold,span*.63,span+.31,y,y+.013,.626);
  f.box(cream,span*.61,span+.36,5.03,5.76,.59,1.00);
  text('THE FLYER',span*.83,6.68,.637,3.76,.70,'#b64439');
  text('SAN FRANCISCO',span*.83,5.39,1.01,3.57,.33,'#383737','Arial, sans-serif');
  for(let u=.48;u<span;u+=.65)f.box(timber,u,u+.08,3.42,3.56,.29,patio-.10);
  const outside=patio+.53;
  batch.quad(red,p(0,3.56,patio+.08),p(span,3.56,patio+.08),p(span,2.98,outside),p(0,2.98,outside));
  f.box(red,0,span,2.67,2.985,outside-.055,outside);
  for(const y of [2.69,2.96])f.box(dark,0,span,y,y+.028,outside,outside+.032);
  const mid=span*.51;
  // Rounded red marquee with a dark metal surround and face-mounted letters.
  function marquee(cx,y,half,height,depth,mat){
    const radius=Math.min(.38,height);
    f.box(mat,cx-half+radius,cx+half-radius,y,y+height,depth-.06,depth);
    for(const sign of [-1,1]){
      const pivot=cx+sign*(half-radius);
      f.box(mat,Math.min(pivot,pivot+sign*radius),Math.max(pivot,pivot+sign*radius),y,y+height-radius,depth-.06,depth);
      for(let j=0;j<10;j++){
        const a=j*Math.PI/20,b=(j+1)*Math.PI/20;
        const arc=q=>p(pivot+sign*radius*Math.cos(q),y+height-radius+radius*Math.sin(q),depth);
        batch.triangle(mat,p(pivot,y+height-radius,depth),arc(a),arc(b));
      }
    }
  }
  marquee(mid,3.48,2.55,.94,outside+.07,dark);
  marquee(mid,3.54,2.48,.80,outside+.081,scarlet);
  f.box(dark,mid-1.64,mid+1.64,3.54,4.39,outside+.088,outside+.14);
  text('BOUDIN',mid,3.97,outside+.15,3.06,.76,'#dc5960','Arial, sans-serif',{weight:800,strokeColor:'#f6ddcf',strokeWidth:.046});
  marquee(mid,2.68,1.31,.75,outside+.05,dark);
  function badge(radius,depth,mat){
    for(let i=0;i<30;i++){
      const point=j=>p(mid+radius*Math.cos(j*Math.PI/15),3.08+radius*Math.sin(j*Math.PI/15),depth);
      batch.triangle(mat,p(mid,3.08,depth),point(i),point(i+1));
    }
  }
  badge(.36,outside+.06,cream);badge(.32,outside+.068,scarlet);badge(.215,outside+.076,gold);
  text('B',mid,3.10,outside+.082,.32,.39,'#fff2cd');
  text('BOUDIN',mid,3.333,outside+.084,.38,.105);
  text('SOURDOUGH',mid,2.84,outside+.084,.40,.09);
  text('BREAKFAST · LUNCH',mid-2.7,2.83,outside+.05,2.43,.19);
  text('DINNER · SOURDOUGH',mid+2.72,2.83,outside+.05,2.47,.19);
  // Round bistro tables and curved-back chairs stay clear of the through aisle.
  for(const u of tables){
    const [x,,z]=p(u,0,1.12);
    turned(batch,iron,x,z,[[.097,.32],[.13,.32],[.16,.075],[.76,.046],[.78,.43],[.82,.43],[.824,.001]],16);
    for(const sign of [-1,1]){
      const h=u+sign*.60,[cx,,cz]=p(h,0,1.12);
      turned(batch,iron,cx,cz,[[.43,.17],[.46,.22],[.49,.21],[.495,.001]],12);
      for(const dx of [-.13,.13])for(const dd of [-.13,.13]){
        beam(batch,iron,p(h+dx,.44,1.12+dd),p(h+1.27*dx,.095,1.12+1.30*dd),.031);
      }
      const back=(a,y)=>p(h+sign*.245*Math.cos(a),y,1.12+.23*Math.sin(a));
      for(let k=-3;k<3;k++){
        const a=k*.41,b=(k+1)*.41;
        batch.quad(iron,back(a,.47),back(b,.47),back(b,.85),back(a,.85));
      }
    }
  }
  for(const depth of [1.18,3.21]){
    let prev;
    for(let j=0;j<=18;j++){
      const u=.10+(span-.2)*j/18,height=3.48-.28*Math.abs(Math.sin(j*Math.PI/9));
      const here=p(u,height,depth);
      if(prev)beam(batch,dark,prev,here,.013);
      if(j%2===1){const [x,,z]=here;turned(batch,light,x,z,[[height-.091,.012],[height-.068,.035],[height-.027,.029],[height-.013,.016]],8);}
      prev=here;
    }
  }
  // Galvanized pots beside the windows and flowers hanging from the awning.
  const foliage=solid('#506c37'),sunlit=solid('#79914f'),petals=solid('#e2d9c1');
  function plant(u,d,base,size,hanging){
    const [x,,z]=p(u,base,d),radius=size*.46;
    turned(batch,iron,x,z,[[base,.59*radius],[base+.18*size,.73*radius],
      [base+.54*size,radius],[base+.56*size,radius*1.04]],16);
    const centre=base+.55*size;
    for(let j=0;j<90;j++){
      const a=j*2.399963,r=Math.sqrt((j+.5)/90)*radius*1.15;
      const lx=u+r*Math.cos(a),dz=d+r*Math.sin(a);
      const h=centre+size*(hanging?.23:.62)*Math.sqrt(1-(j+.5)/90);
      const length=size*(.11+.045*Math.sin(j*3.19));
      const leaf=j%7===0&&hanging?petals:j%3===0?sunlit:foliage;
      batch.quad(leaf,p(lx,h-length*.85,dz),p(lx-.48*length,h,dz),
        p(lx+length*Math.cos(a),h+.42*length,dz+length*Math.sin(a)),p(lx+.55*length,h,dz));
    }
    if(hanging)for(let j=0;j<3;j++){
      const a=j*Math.PI*2/3;
      beam(batch,sash,p(u+radius*Math.cos(a),centre,d+radius*Math.sin(a)),p(u,3.47,d),.012);
    }
  }
  plant(8.60,1.62,.092,.59,false);plant(1.24,patio+.15,2.05,.52,true);plant(10.52,patio+.15,2.05,.52,true);
  curbLantern(batch,xy(lamp),sash,cream,.79);
}
