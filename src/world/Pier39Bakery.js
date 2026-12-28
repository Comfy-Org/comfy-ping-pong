// Q-04/05, level 1. BrokenSphere's Pier 39 exterior views show the covered
// seating, timber posts, shop windows and bridge. Porch depths are estimates.
import * as THREE from 'three';
import {beam,turned,finishPierTimber} from './WaterfrontFixtures.js';
import {pierBedding} from './Pier39Bedding.js';
import {buildBakerySign} from './Pier39BakerySign.js';
import {printedDisplay} from './ShopFixtures.js';
import {curbLantern} from './PierBulkhead.js';
import {facadeLettering} from './FacadeLettering.js';

const north=[21.31,-54.54],south=[20.42,-42.83];
const span=Math.hypot(south[0]-north[0],south[1]-north[1]);
const ux=(south[0]-north[0])/span,ud=(south[1]-north[1])/span;
const local=(u,d)=>[north[0]+ux*u-ud*d,north[1]+ud*u+ux*d];
const posts=[.15,3.94,9.68,span-.12];
const tables=[2.08,6.02,9.92];
const menuStands=[4.37,10.99];
const menuDepth=3.79;
const lamp=local(10.10,4.43);
const patio=3.95;
// Keep the pair inside the existing window recess, behind the aisle edge.
const shrub=[8.60,1.29],flowerPot=[8.60,1.69];
const drumFoot=.176,potFoot=.102;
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
  for(const u of menuStands)block(local(u,menuDepth),.24,'Bakery menu stand');
  block(lamp,.20,'Bakery lamp');
}

// BrokenSphere's covered-seating photo shows a polished drum with a
// low dark pot in front. Heights are estimates from the neighbouring table.
function porchPlanters(batch,parent,p,solid,reflection,foliage,sunlit,dark){
  const metal=solid('#e4e6e9',.125);
  metal.metalness=.86;
  metal.envMap=reflection;metal.envMapIntensity=2.36;
  const ceramic=solid('#303743',.32);
  ceramic.envMap=reflection;ceramic.envMapIntensity=.86;
  const [u,d]=shrub,[x,,z]=p(u,0,d);
  // Smooth normals keep the reflected storefront continuous around the
  // cylinder. Use the same local environment as the porch pendants.
  const profile=[
    [.092,drumFoot],[.113,drumFoot],[.118,.198],[.122,.205],[.138,.205],[.142,.202],
    [.147,.197],[.155,.197],[.159,.202],[.168,.202],[.791,.202],[.803,.202],
    [.810,.2],[.816,.202],[.834,.202],[.837,.209],[.841,.211],[.850,.211],
    [.855,.207],[.858,.202],[.858,.189],[.853,.185],[.821,.185]
  ];
  const shell=new THREE.LatheGeometry(profile.map(([y,r])=>new THREE.Vector2(r,y)),48);
  const drum=new THREE.Mesh(shell,metal);
  drum.position.set(x,0,z);
  drum.castShadow=drum.receiveShadow=true;
  drum.name='Bakery metal planter';
  parent.add(drum);
  turned(batch,dark,x,z,[[.821,.185],[.821,0]],32);

  // Taper the square vessel into its foot and fold the rim back to the soil.
  const [a,b]=flowerPot;
  // Chamfer the corners and flare the lower third into a shallow
  // shoulder. The pale rolled edge picks up the adjacent drum.
  const ring=(y,r)=>[[-1,-.86],[-.86,-1],[.86,-1],[1,-.86],[1,.86],[.86,1],[-.86,1],[-1,.86]]
    .map(([i,j])=>p(a+i*r,y,b+j*r));
  let prev=ring(.092,potFoot);
  for(const [y,r,mat=ceramic] of [
    [.106,potFoot,dark],[.111,.115],[.12,.119],[.132,.119],[.137,.116],
    [.19,.133],[.28,.144],[.349,.148],[.354,.145],[.36,.145],[.365,.152],
    [.388,.152],[.395,.15,metal],[.399,.144,metal],[.399,.131,metal],
    [.395,.127],[.378,.127]
  ]){
    const next=ring(y,r);
    for(let j=0;j<prev.length;j++){
      const k=(j+1)%prev.length;
      batch.quad(mat,prev[j],next[j],next[k],prev[k]);
    }
    prev=next;
  }
  for(let j=0;j<prev.length;j++)batch.triangle(dark,p(a,.378,b),prev[(j+1)%prev.length],prev[j]);

  // Layer short shoots around the forks. Keep the crown compact
  // against the window, with lighter new leaves at the outer tips.
  const bed=pierBedding(p,.378);
  const greens=['#547b42','#8ba947','#385936','#70923e'].map(c=>new THREE.Color(c));
  for(let j=0;j<42;j++){
    const angle=j*2.4,t=(j+.5)/42,r=.193*Math.sqrt(t);
    const dx=r*Math.cos(angle),dz=r*Math.sin(angle);
    const h=1.198-.135*t*t+.023*Math.sin(j*3.64);
    const base=p(u+dx*.29,.818,d+dz*.29);
    const fork=p(u+dx*.68,.922+.084*(1-t)+.027*Math.cos(4*j),d+dz*.68);
    const tip=p(u+dx,h,d+dz);
    beam(batch,dark,base,fork,.009);
    beam(batch,dark,fork,tip,.006);
    for(let k=0;k<8;k++){
      const q=k/8,dir=angle+k*2.4;
      const s=u+dx*(1-.32*q),z=d+dz*(1-.32*q);
      bed.sprig(s,z,dir,.066+.022*Math.cos(j+k),.128-.048*q,.046,
        null,greens[(j+k)%4],0,h+(fork[1]-h)*q);
    }
    // Break up the lower silhouette with side shoots of different
    // lengths. Let only a few groups droop across the rolled edge.
    if(t>.48)for(let k=-1;k<=1;k++){
      const side=angle+.57*k,lift=.5+.5*Math.sin(3*side+j*.46);
      const drop=.056+.133*lift*lift;
      bed.sprig(u+dx*.68,d+dz*.68,side,.091+.035*lift,.098,.037,
        null,greens[(j+k+1)%4],drop,fork[1]);
      bed.sprig(u+dx*.55,d+dz*.55,side+.26,.12,.088+.05*lift,.048,
        null,greens[(j+2)%4],0,.83+.062*lift);
    }
  }

  // Three rosettes fill the square rim below two staggered red sprays.
  // Fold a ridge through each blade so the leaves read from above.
  for(const [du,dd] of [[-.058,-.033],[.058,-.036],[0,.056]]){
    const x=a+du,z=b+dd;
    for(let j=0;j<23;j++){
      const t=j/23,angle=j*2.4+du*17,c=Math.cos(angle),v=Math.sin(angle);
      const reach=.024+.106*t,rise=.166-.081*t+.023*Math.sin(j);
      const at=(r,w,h)=>p(x+r*c-w*v,.378+h,z+r*v+w*c);
      const root=at(0,0,0),spine=at(reach*.47,0,rise),tip=at(reach,0,rise-.128*t*t);
      for(const sign of [-1,1]){
        const edge=at(reach*.46,.013*sign,rise-.018);
        const mat=j%4?foliage:sunlit;
        batch.triangle(mat,root,edge,spine);
        batch.triangle(mat,spine,edge,tip);
      }
    }
  }
  for(let i=0;i<21;i++){
    const angle=i*2.4;
    bed.sprig(a+.077*Math.cos(angle),b+.073*Math.sin(angle),angle,.048,
      .084+.018*Math.sin(i),.034,null,greens[i%4]);
  }
  const petals=[new THREE.Color('#cb2150'),new THREE.Color('#ff4564')];
  for(const sign of [-1,1])for(let j=0;j<7;j++){
    const angle=2.4*j+sign;
    bed.sprig(a+sign*.055,b-.025,angle,.011+j*.006,.256+sign*.029-.014*j,
      .024,petals[j%2],greens[j%4]);
  }
  bed.finish(parent,'Pier 39 porch planting');
}

function shadePorch(parent,f){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.scale(2,2);
  const back=.28,front=patio+.24,depth=front-back;
  const shade=ctx.createLinearGradient(0,0,0,128);
  shade.addColorStop(0,'rgba(35,27,21,.51)');
  shade.addColorStop(.64,'rgba(35,27,21,.31)');
  shade.addColorStop(1,'rgba(35,27,21,0)');
  ctx.fillStyle=shade;ctx.fillRect(0,0,384,128);
  const contact=(u,d,rx,rd)=>{
    ctx.save();
    ctx.translate(u/span*384,(d-back)/depth*128);ctx.scale(rx/span*384,rd/depth*128);
    const blob=ctx.createRadialGradient(0,0,0,0,0,1);
    blob.addColorStop(0,'rgba(19,14,11,.58)');blob.addColorStop(1,'rgba(19,14,11,0)');
    ctx.fillStyle=blob;ctx.fillRect(-1,-1,2,2);ctx.restore();
  };
  // The drum casts a longer shadow toward the door. Trace the
  // separate round and square feet on the existing porch shade map.
  for(const [pos,r,round] of [[shrub,drumFoot,true],[flowerPot,potFoot,false]]){
    const [u,d]=pos;
    contact(u-r*.59,d+r*.36,r*2.53,r*1.94);
    contact(u,d,r*1.68,r*1.61);
    ctx.save();
    ctx.translate(u/span*384,(d-back)/depth*128);
    ctx.scale(384/span,128/depth);
    for(const [scale,alpha,blur] of [[1.16,.42,5],[1.015,.85,1]]){
      const radius=r*scale;
      ctx.beginPath();
      if(round)ctx.arc(0,0,radius,0,2*Math.PI);
      else ctx.roundRect(-radius,-radius,2*radius,2*radius,.014);
      ctx.fillStyle=ctx.shadowColor='rgba(18,12,10,'+alpha+')';
      ctx.shadowBlur=blur;
      ctx.fill();
    }
    ctx.restore();
  }
  for(const u of tables)contact(u,1.12,1.09,.64);
  for(const u of posts)contact(u,patio-.19,.39,.33);
  for(const u of menuStands)contact(u,menuDepth,.30,.21);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  const geo=new THREE.BufferGeometry();
  const points=[[0,front],[span,front],[span,back],[0,back]];
  geo.setAttribute('position',new THREE.Float32BufferAttribute(points.flatMap(([u,d])=>f.point(u,.096,d)),3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  geo.setIndex([0,1,2,0,2,3]);
  const shadow=new THREE.Mesh(geo,new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  shadow.name='Bakery porch shade';parent.add(shadow);
}

// Only the masthead and footer can be read in the operator photograph.
function menuPaper() {
  const canvas=document.createElement('canvas');
  canvas.width=320; canvas.height=480;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#f0ede6';ctx.fillRect(0,0,320,480);
  ctx.strokeStyle='#adaaa4';ctx.lineWidth=2;ctx.strokeRect(8,8,304,464);
  ctx.textAlign='center';
  ctx.fillStyle='#995152';ctx.font='bold 17px Georgia';ctx.fillText('LUNCH & DINNER',160,42);
  ctx.fillStyle='#b99068';ctx.fillRect(30,52,260,2);
  for(let col=0;col<2;col++) {
    const x=25+col*143;
    for(let group=0;group<5;group++) {
      const y=74+group*67;
      ctx.fillStyle='#947568';ctx.fillRect(x+19,y,77-(col+group)%3*8,3);
      ctx.fillStyle='#9c9d96';
      for(let line=0;line<4;line++)
        ctx.fillRect(x+4+line%2*5,y+10+line*8,117-(group*9+col*21+line*13)%41,2);
    }
  }
  ctx.fillStyle='#aa4e4a';ctx.font='bold 28px Georgia';ctx.fillText('B O U D I N',160,447);
  return canvas;
}

// The storefront photograph shows three different mountings beneath the deck.
// The large enamel pendants and small wall lamps share the same rolled shade.
function porchLights(batch,parent,f,solid,reflection){
  const enamel=solid('#253039',.24);enamel.metalness=.44;
  enamel.envMap=reflection;enamel.envMapIntensity=.68;
  const edge=solid('#373c40',.35),inside=solid('#fff1cb',.58);
  inside.emissive.set('#f4ce89');inside.emissiveIntensity=.84;
  const shades=[],targets=[];
  const p=(u,y,d)=>f.point(u,y,d);
  const place=(point,size)=>new THREE.Matrix4().makeScale(size,size,size).setPosition(...point);
  for(const u of [.80,3.06,5.80,8.94,10.99]){
    const [x,,z]=p(u,0,2.05);
    turned(batch,edge,x,z,[[3.49,.025],[3.52,.070],[3.55,.073]],14);
    turned(batch,edge,x,z,[[2.943,.008],[3.50,.008]],8);
    shades.push(place(p(u,2.75,2.05),1));
  }
  // Two goosenecks are visible above the shop windows, inboard of the
  // hanging fixtures. Dimensions are estimated against the window heads.
  for(const u of [1.32,5.64]){
    f.box(edge,u-.053,u+.053,3.146,3.251,.256,.29);
    const path=[[3.20,.28],[3.20,.39],[3.24,.54],[3.245,.82],
      [3.232,.868],[3.202,.899],[3.158,.91],[3.066,.91]];
    for(let j=1;j<path.length;j++)beam(batch,enamel,p(u,...path[j-1]),p(u,...path[j]),.018);
    shades.push(place(p(u,2.947,.91),.63));
  }
  batch.instanceFixture(parent,'Boudin enamel porch lamps',shades,fixture=>{
    turned(fixture,enamel,0,0,[[0,.227],[.009,.231],[.021,.230],[.029,.217],
      [.056,.200],[.092,.155],[.114,.102],[.123,.071],[.150,.054],[.161,.039]],28);
    turned(fixture,edge,0,0,[[.154,.041],[.175,.042],[.188,.031],[.198,.019]],16);
    turned(fixture,inside,0,0,[[.048,0],[.043,.117],[.027,.191],[.008,.219]],28);
    turned(fixture,edge,0,0,[[.004,.220],[0,.227],[.008,.231]],28);
  });
  // A separate pair of short black spots aims back onto the bakery seal.
  for(const [u,sign] of [[7.45,1],[9.06,-1]]){
    const anchor=p(u,3.243,.899),joint=p(u+sign*.032,3.29,1.024),pivot=p(u+sign*.047,3.273,1.139);
    f.box(edge,u-.043,u+.043,3.20,3.284,.887,.908);
    beam(batch,enamel,anchor,joint,.020);beam(batch,enamel,joint,pivot,.019);
    const mouth=new THREE.Vector3(...p(u+sign*.103,3.178,1.119));
    const axis=new THREE.Vector3(...pivot).sub(mouth).normalize();
    targets.push(new THREE.Matrix4().makeRotationFromQuaternion(
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),axis)).setPosition(mouth));
  }
  batch.instanceFixture(parent,'Boudin sign spotlights',targets,fixture=>{
    turned(fixture,enamel,0,0,[[0,.036],[.009,.041],[.092,.039],[.105,.022]],16);
    turned(fixture,inside,0,0,[[.009,0],[.003,.032]],16);
  });
}

export function buildPier39Bakery(batch,parent,wall,xy,solid,glass,ground,paving){
  const f=wall(xy(north),xy(south)),p=(u,y,d)=>f.point(u,y,d);
  const timber=solid('#8b8075'),dark=solid('#413e39'),rail=solid('#aea089');
  const cream=solid('#e9dcc0');
  const sash=solid('#51453e'),siding=solid('#b9a998'),iron=solid('#525c59',.49);
  finishPierTimber(f,timber,rail);
  const mullion=solid('#e2d9c9'), transom=solid('#3c3a38');
  const gold=solid('#caab69'),light=solid('#fff0c6'),slate=solid('#625c54');
  light.emissive.set('#f7d899');light.emissiveIntensity=.65;
  const text=(str,u,y,d,width,height,col='#f4e9ca',font='Georgia, serif',options)=>
    facadeLettering(parent,f,str,u,y,d,width,height,col,font,options);
  const patioPavers=paving.clone();
  patioPavers.color.set('#988a7e');patioPavers.map=paving.map.clone();patioPavers.map.repeat.multiplyScalar(1.7);
  ground.floor(patioPavers,porchRing(.28).map(xy),.092);
  shadePorch(parent,f);
  f.box(siding,0,span,.09,3.49,.01,.26);
  for(let y=.26;y<3.41;y+=.19)f.panel(rail,0,span,y,y+.014,.267);
  const displayGlass=glass.clone();
  displayGlass.transparent=true;displayGlass.depthWrite=false;displayGlass.opacity=.17;
  // Captured from the existing boardwalk at the entrance. The door reflects
  // the opposite shops while the fittings behind its clear panes stay visible.
  const reflection=new THREE.TextureLoader().load(new URL('./textures/pier-39-bakery-door-probe.webp',import.meta.url).href);
  reflection.colorSpace=THREE.SRGBColorSpace;
  reflection.mapping=THREE.EquirectangularReflectionMapping;
  const doorGlass=displayGlass.clone();
  doorGlass.envMap=reflection;doorGlass.reflectivity=.78;doorGlass.opacity=.38;
  doorGlass.color.set('#849497');doorGlass.forceSinglePass=true;
  const aluminum=solid('#c5c5bf',.51),jamb=solid('#858683',.47);
  const labelRed=solid('#a85648'),labelOchre=solid('#b28b56');
  const rack=solid('#453b32'),wallPaint=solid('#8c6346'),crust=solid('#ffffff');
  crust.map=new THREE.TextureLoader().load(new URL('./textures/pier-39-bread-crust.webp',import.meta.url).href);
  crust.map.colorSpace=THREE.SRGBColorSpace;
  const tile=solid('#eee3cb'),card=solid('#f5dfaf'),paper=solid('#e7dfcb');
  const windowLight=solid('#f4cc7c');windowLight.emissive.set('#ffb54e');windowLight.emissiveIntensity=.64;
  const loaves=[];
  for(let i=0;i<5;i++){
    const a=.29+i*2.29,b=a+2.02,bottom=i===3?.10:.53,face=i===3?.66:.74;
    f.box(sash,a-.07,a,bottom,2.98,.27,face);
    f.box(sash,b,b+.07,bottom,2.98,.27,face);
    f.box(sash,a,b,bottom,bottom+.066,.27,face);
    f.box(sash,a,b,2.63,2.98,.27,face);
    if(i===2){
      f.panel(tile,a,b,bottom+.06,2.62,.275);
      for(let y=.67;y<2.59;y+=.15)f.panel(siding,a,b,y,y+.008,.279);
      for(const [row,h] of [.76,1.25,1.74].entries()){
        f.box(rack,a+.02,b-.02,h-.045,h,.28,face-.045);
        const upright=row===1, count=upright?10:6, width=(b-a-.10)/count;
        for(let j=0;j<count;j++){
          const u=a+.05+(j+.5)*width, tall=upright?.20:.106+.017*Math.cos(j*1.7);
          loaves.push([u,h+tall-.007,.518+.035*Math.sin(j),width*(upright?.43:.47),tall,
            upright?.085:.102,(upright?-.22:.08)+.07*Math.cos(j*2.6)]);
        }
        for(const du of [.36,1.24,1.75]){
          f.box(card,a+du-.087,a+du+.087,h-.075,h+.014,face-.055,face-.033);
        }
      }
      f.box(windowLight,a+.04,b-.04,2.49,2.52,.30,.40);
    }else{
      // Only the visible shop fittings are placed behind the porch glass.
      f.panel(i===3?transom:wallPaint,a,b,bottom+.05,2.62,.275);
      if(i===1||i===4){
        // Takeaway counter and a taller espresso machine in the end bay.
        f.box(rack,a+.05,b-.05,.72,1.02,.28,.46);
        f.box(cream,a+.04,b-.04,1.02,1.06,.28,.51);
        if(i===1){
          for(let j=0;j<3;j++){
            const u=a+.13+j*.60;
            f.box(dark,u,u+.50,1.64,2.09,.28,.32);
            f.panel(j===1?card:paper,u+.04,u+.46,1.68,2.04,.324);
            for(let k=0;k<4;k++)f.panel(sash,u+.09,u+.34-.016*k,1.94-k*.045,1.95-k*.045,.326);
          }
          text('PICK UP',a+1.01,1.45,.355,.56,.10,'#fff3ce','Arial, sans-serif');
        }else{
          f.box(iron,a+.28,a+1.03,1.06,1.37,.30,.51);
          f.box(dark,a+.22,a+1.08,1.34,1.43,.28,.54);
          for(let j=0;j<4;j++){
            const [cx,,cz]=p(a+1.20+j*.16,1.06,.40);
            turned(batch,paper,cx,cz,[[1.06,.036],[1.22+.028*(j%3),.051]],10);
          }
        }
      }else if(i===3){
        f.panel(wallPaint,a+.98,b-.025,.72,2.37,.28);
        for(const u of [a+1.01,b-.06])f.box(iron,u,u+.023,.70,2.26,.30,.33);
        for(const [row,y] of [.82,1.18,1.57,1.94].entries()){
          f.box(rack,a+.99,b-.035,y-.032,y,.30,.55);
          f.box(jamb,a+.99,b-.035,y-.025,y-.013,.55,.56);
          for(let j=0;j<5;j++){
            const u=a+1.055+j*.173,h=.11+.034*((row+j)%3);
            const wrapper=[labelOchre,paper,labelRed][(row*2+j)%3];
            f.box(wrapper,u,u+.136,y,y+h,.36,.48);
            f.panel(card,u+.025,u+.111,y+.037,y+.066,.483);
          }
        }
      }else{
        f.panel(cream,a+.17,b-.20,1.93,2.31,.28);
        text('EXIT ONLY',a+1,2.10,.29,.70,.13,'#a24136','Arial, sans-serif');
      }
      f.box(windowLight,a+.04,b-.04,2.36,2.40,.29,.40);
    }
    f.panel(i===3?doorGlass:displayGlass,a,b,bottom+.066,2.63,face+.008);
    f.panel(transom,a,b,2.67,2.92,face+.013);
    for(let u=a+.07;u<b-.10;u+=.225){
      f.panel(glass,u,u+.18,2.70,2.80,face+.018);
      f.panel(glass,u,u+.18,2.82,2.89,face+.018);
    }
    f.box(mullion,a-.08,a+.015,bottom,3.02,face+.015,face+.05);
    f.box(mullion,b-.015,b+.08,bottom,3.02,face+.015,face+.05);
    f.box(mullion,a-.08,b+.08,2.93,3.02,face+.015,face+.05);
    if(i===3){
      const stile=a+.99;
      f.box(aluminum,a,a+.075,.10,2.48,face+.012,face+.060);
      f.box(aluminum,stile-.052,stile+.052,.10,2.48,face+.012,face+.060);
      f.box(aluminum,a,stile,.10,.365,face+.011,face+.059);
      f.box(jamb,a+.021,stile-.022,.107,.127,face+.059,face+.071);
      f.box(aluminum,a,stile,2.36,2.47,face+.012,face+.060);
      f.box(jamb,b-.035,b,.10,2.43,face+.014,face+.053);
      f.box(sash,stile+.052,b,.12,.74,face-.09,face-.018);
      const grip=stile-.111;
      for(const y of [.95,1.255])beam(batch,aluminum,p(grip,y,face+.056),p(grip,y,face+.135),.024);
      beam(batch,aluminum,p(grip,.94,face+.132),p(grip,1.265,face+.132),.028);
      const ink={weight:700,strokeColor:'#e5c4a5',strokeWidth:.045};
      for(const [word,y] of [['ENTER',1.61],['HERE',1.48]])
        text(word,a+.50,y,face+.025,.56,.15,'#aa5149','Arial, sans-serif',ink).renderOrder=2;
    }else{
      f.box(sash,(a+b)/2-.025,(a+b)/2+.025,bottom,2.65,face+.012,face+.034);
      f.box(sash,a,b,1.12,1.16,face+.014,face+.038);
    }
  }
  const baked=new THREE.InstancedMesh(new THREE.SphereGeometry(1,18,14),crust,loaves.length);
  const instance=new THREE.Object3D();
  loaves.forEach(([u,h,d,rx,ry,rz,lean],i)=>{
    instance.position.fromArray(p(u,h,d));instance.rotation.set(0,-Math.atan2(f.tz,f.tx),lean,'YXZ');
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
  // The operator's photograph shows the sign hanging from exposed timbers,
  // with the deck fascia and its through-bolts visible above the cabinet.
  const zinc=solid('#acafb0',.44);
  for(const y of [3.47,3.66,3.84])f.box(timber,-.12,span+.12,y-.162,y,patio+.10,patio+.16);
  for(let i=0;i<=8;i++){
    const u=.05+(span-.10)*i/8;
    f.box(rail,u-.075,u+.075,3.33,4.90,patio+.158,patio+.24);
    for(const y of [3.42,3.70,4.82]){
      const center=p(u,y,patio+.256);
      for(let j=0;j<8;j++){
        const edge=k=>p(u+.030*Math.cos(k*Math.PI/4),y+.030*Math.sin(k*Math.PI/4),patio+.257);
        batch.triangle(zinc,center,edge(j),edge(j+1));
      }
    }
  }
  // Short runs of festoon lamps are tied back to the outer balcony
  // uprights, visible above the sign in the boardwalk photograph.
  for(const index of [3,5]){
    const u0=.05+(span-.10)*index/8,run=(span-.10)/4;
    let previous;
    for(let i=0;i<=12;i++){
      const t=i/12,u=u0+t*run;
      const y=4.02+.36*t-.13*4*t*(1-t);
      const d=patio+.25+.045*Math.sin(Math.PI*t);
      const here=p(u,y,d);
      if(previous)beam(batch,dark,previous,here,.012);
      if(i%2===1){
        const [x,,z]=here;
        turned(batch,dark,x,z,[[y-.043,.017],[y-.018,.021],[y,.013]],8);
        turned(batch,light,x,z,[[y-.104,0],[y-.095,.023],[y-.069,.029],[y-.044,.016]],10);
      }
      previous=here;
    }
  }
  const seal=buildBakerySign(batch,parent,f,solid,span*.51,patio+.42);
  f.box(mullion,7.10,9.38,2.43,3.29,.80,.89);
  const signFace=document.createElement('canvas');signFace.width=256;signFace.height=96;
  const brush=signFace.getContext('2d');
  brush.fillStyle='#aa9d8e';brush.fillRect(0,0,256,96);
  for(const x of [74,184]){
    brush.save();brush.translate(x,40);brush.scale(1,.77);
    const wash=brush.createRadialGradient(0,0,2,0,0,61);
    wash.addColorStop(0,'rgba(255,202,132,.70)');wash.addColorStop(.48,'rgba(249,191,120,.42)');
    wash.addColorStop(1,'rgba(247,186,116,0)');brush.fillStyle=wash;
    brush.fillRect(-61,-61,122,122);brush.restore();
  }
  const signPanel=printedDisplay(parent,signFace,1,1,'Boudin illuminated seal panel');
  signPanel.add(f,7.18,2.50,.899,2.12,.72,0);signPanel.finish();
  seal(8.24,2.86,.91,.70);
  porchLights(batch,parent,f,solid,reflection);
  const menus=printedDisplay(parent,menuPaper(),1,1,'Covered patio menu sheets');
  for(const [i,u] of menuStands.entries()){
    const d=menuDepth;
    for(const off of [-.222,.222]){
      f.box(iron,u+off-.014,u+off+.014,.092,1.51,d-.023,d+.023);
      f.box(iron,u+off-.025,u+off+.025,.093,.108,d-.13,d+.13);
    }
    f.box(dark,u-.244,u+.244,.57,1.38,d-.032,d+.036);
    menus.add(f,u-.209,.609,d+.040,.418,.728,0);
    // Twin peaks sit above a narrow open slot in the freestanding frames.
    const crown=i===0?paper:sash;
    f.box(dark,u-.244,u+.244,1.419,1.541,d-.032,d+.036);
    batch.triangle(dark,p(u-.244,1.541,d+.036),p(u+.244,1.541,d+.036),p(u,1.697,d+.036));
    f.panel(crown,u-.218,u+.218,1.441,1.531,d+.040);
    batch.triangle(crown,p(u-.218,1.531,d+.040),p(u+.218,1.531,d+.040),p(u,1.667,d+.040));
    for(const side of [-1,1])
      beam(batch,dark,p(u,1.693,d+.012),p(u+side*.241,1.539,d+.012),.026);
    if(i===0)seal(u,1.523,d+.045,.134);
    else text('Peet’s Coffee',u,1.494,d+.045,.38,.067,'#e8e0c7','Georgia, serif');
  }
  menus.finish();
  // The tied parasol in the patio photograph has a short overlapping vent
  // and loose red panels that flare out below the strap.
  const canvasRed=solid('#b72b39'), pleat=solid('#8e2633');
  const umbrellaU=10.52, umbrellaD=1.41;
  const cloth=(j,y,r,twist=0)=>{
    const angle=j*Math.PI/8+twist;
    return p(umbrellaU+r*Math.cos(angle),y,umbrellaD+r*Math.sin(angle));
  };
  const [poleX,,poleZ]=p(umbrellaU,0,umbrellaD);
  turned(batch,iron,poleX,poleZ,[[.092,.14],[.115,.14],[.13,.025],[2.85,.015]],20);
  turned(batch,dark,poleX,poleZ,[[2.76,.022],[2.84,.043],[2.89,.024],[2.9,.008]],12);
  const layers=[
    // height, radius at crest and valley, twist, drop at hem
    [2.78,.032,.027,0,0],[2.57,.146,.095,.045,0],[2.39,.151,.088,.085,0],
    [2.05,.194,.116,.16,0],[1.69,.238,.147,.25,0],[1.48,.209,.141,.32,0],
    [1.37,.174,.112,.32,0],[1.20,.164,.117,.23,.13],
  ];
  const surface=(layer,j)=>{
    const [y,crest,valley,twist,drop]=layer,rad=j%2?valley:crest;
    return cloth(j,y-drop*(j%2?.15:.80+.20*Math.sin(j)),rad*(1+.075*Math.sin(j*2.5)),twist);
  };
  for(const strips of [layers,[[2.79,.027,.023,0,0],[2.56,.151,.106,.026,0],[2.43,.235,.141,.047,.08]]]){
    for(let j=0;j<16;j++){
      for(let i=1;i<strips.length;i++){
        batch.quad(j%2?pleat:canvasRed,surface(strips[i-1],j),surface(strips[i-1],j+1),
          surface(strips[i],j+1),surface(strips[i],j));
      }
    }
  }
  // Each free panel wraps partway around the next; the diagonal hems cast
  // a visible shadow over the shorter inner folds as the player passes.
  for(let panel=0;panel<8;panel++){
    const angle=panel*Math.PI/4, edge=panel%3*.035;
    const point=(step,height,radius)=>p(umbrellaU+radius*Math.cos(angle+step),
      height,umbrellaD+radius*Math.sin(angle+step));
    const top=point(.11,2.40,.12), shoulder=point(.37,2.29,.16);
    const left=point(.14,1.63,.248),right=point(.72,1.67,.207);
    const hem=point(.29,1.34+edge,.218),corner=point(.77,1.49+edge,.181);
    batch.quad(canvasRed,top,shoulder,right,left);
    batch.quad(panel%3?canvasRed:pleat,left,right,corner,hem);
  }
  turned(batch,pleat,poleX,poleZ,[[2.349,.137],[2.374,.141]],20);
  // The operator's patio photo shows square tops and open slats, with
  // narrow charcoal frames visible through the backs and under the seats.
  const chairRail=solid('#636767',.37), chairSlat=solid('#414746',.19);
  for(const u of tables){
    f.box(chairSlat,u-.355,u+.355,.788,.813,.79,1.45);
    f.box(iron,u-.325,u+.325,.750,.786,.82,1.42);
    for(const du of [-.282,.282]) for(const d of [.862,1.378])
      f.box(iron,u+du-.012,u+du+.012,.094,.75,d-.012,d+.012);
    for(const sign of [-1,1]){
      const center=u+sign*.59;
      const pt=(back,y,side)=>p(center+sign*back,y,1.12+side);
      for(const side of [-.193,.193]){
        beam(batch,chairRail,pt(-.224,.094,side*1.08),pt(-.181,.507,side),.022);
        beam(batch,chairRail,pt(.199,.094,side*1.06),pt(.16,.499,side),.023);
        beam(batch,chairRail,pt(.16,.494,side),pt(.229,.907,side),.024);
        beam(batch,chairRail,pt(-.191,.498,side),pt(.169,.498,side),.027);
      }
      for(const back of [-.187,.164])beam(batch,chairRail,pt(back,.494,-.195),pt(back,.494,.195),.026);
      for(let i=0;i<5;i++){
        const start=-.183+.071*i;
        batch.quad(chairSlat,pt(start,.510,-.183),pt(start+.061,.510,-.183),
          pt(start+.061,.510,.183),pt(start,.510,.183));
      }
      for(let i=0;i<5;i++){
        const low=.603+i*.061,high=low+.047;
        const along=y=>.16+.069*(y-.499)/.408;
        batch.quad(chairSlat,pt(along(low),low,-.183),pt(along(low),low,.183),
          pt(along(high),high,.183),pt(along(high),high,-.183));
      }
      beam(batch,chairRail,pt(.229,.907,-.20),pt(.229,.907,.20),.026);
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
  const foliage=solid('#506c37'),sunlit=solid('#79914f');
  porchPlanters(batch,parent,p,solid,reflection,foliage,sunlit,dark);
  const basketU=9.90,basketD=4.58;
  const [bx,,bz]=p(basketU,0,basketD);
  const coir=solid('#bc8954'),wire=solid('#4b443b'),tips=solid('#a4b960');
  const basketProfile=[[2.65,.092],[2.71,.166],[2.83,.255],[3.01,.327],[3.10,.343]];
  turned(batch,coir,bx,bz,basketProfile,24);
  const radial=(a,r,h)=>[bx+r*Math.cos(a),h,bz+r*Math.sin(a)];
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6;
    for(let k=1;k<basketProfile.length;k++){
      const [h,r]=basketProfile[k-1],[y,s]=basketProfile[k];
      beam(batch,wire,radial(a,r+.007,h),radial(a,s+.007,y),.012);
    }
    if(j%4===0)beam(batch,wire,radial(a,.344,3.10),p(10.10,3.79,4.43),.011);
  }
  for(const [h,r] of [basketProfile[2],basketProfile[4]])turned(batch,wire,bx,bz,[[h-.012,r+.010],[h+.010,r+.010]],24);
  for(let j=0;j<125;j++){
    const angle=j*2.399963,spread=Math.sqrt((j+.5)/125),reach=.42*spread;
    const length=.105+.12*(.5+.5*Math.cos(j*1.19));
    const start=radial(angle,reach*.80,3.12+.17*(1-spread));
    const bend=radial(angle,reach+.045,start[1]+.10);
    const end=radial(angle,reach+length*.78,bend[1]-(.02+spread*spread*length*1.56));
    for(let k=0;k<7;k++){
      const t=(k+.45)/7,point=start.map((n,i)=>(1-t)**2*n+2*t*(1-t)*bend[i]+t*t*end[i]);
      const wid=.008+.005*(1-t),sep=.034*(1-t*.55);
      for(const sign of [-1,1]){
        const tip=[point[0]+sign*sep*Math.sin(angle)+.021*Math.cos(angle),point[1]+.012,point[2]-sign*sep*Math.cos(angle)+.021*Math.sin(angle)];
        batch.triangle(j%5===0?tips:j%3===0?foliage:sunlit,point,
          [point[0]+wid*Math.cos(angle),point[1]-.009,point[2]+wid*Math.sin(angle)],tip);
      }
    }
  }
  curbLantern(batch,xy(lamp),solid('#246168',.48),cream,.79);
}
