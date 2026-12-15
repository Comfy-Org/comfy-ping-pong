// Ground-floor corridor OSM 1189071474. Merchant centres follow the Ferry
// Building operator's September 2026 map, scaled to the 201.6 m envelope.
// Heights, counter depths and bridge spacing are estimated from nave photos.
import * as THREE from 'three';
import { facadeLettering } from './FacadeLettering.js';
import { sidePassages, outsideOpenings } from './FerrySidePassages.js';
import { beam, turned } from './WaterfrontFixtures.js';

export const marketBounds = [-100.8,100.8,21.45,29.15];
export const marketZone = {id:'ferry-marketplace', name:'Ferry Building · Marketplace'};
const merchants = [
  [-60,1,'Epicurean Trader'],[-36,1,'Fatted Calf'],[-26,1,'Acme Bread'],
  [-51,-1,'Miette'],[-43,-1,'Heath Ceramics'],[-34,-1,'Dandelion Chocolate'],
  [9,1,'Delica'],[23,1,'Ferry Plaza Wine Merchant'],[36,1,'Imperial Tea Court'],
  [28,-1,'Bernal Cutlery'],[44,-1,'Recchiuti'],[53,-1,'Mariposa'],[61,-1,'Far West Fungi']
];

// Movable displays are estimated from the renovation photographs.
const displayCarts=[[-23.5,22.35],[42,28.28]];
export function addMarketCartCollisions(rect,block,colliders) {
  for(const [u,v] of displayCarts)block(colliders,rect(u-1.18,u+1.18,v-.49,v+.49),'market display cart');
}

// Baked metre-scaled finishes share the street surface batch's UV mapping.
export function marketFinish(solid,brick) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,256);
  let seed=1898;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=Math.floor(y/16),shift=x+32*(row%2);
    const mortar=brick && (y%16===0 || shift%64<2);
    const cloud=Math.sin(x*Math.PI/32+Math.sin(y*Math.PI/32))*Math.cos(y*Math.PI/64);
    const tone=(brick?229:181)+(seed/4294967296-.5)*(brick?9:18)+
      (brick?(row*3+Math.floor(shift/64)*7)%6:cloud*4)-(mortar?24:0);
    const i=(y*256+x)*4;
    pixels.data[i]=tone;pixels.data[i+1]=tone-(brick?10:2);
    pixels.data[i+2]=tone-(brick?30:5);pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.setScalar(brick?.85:.45);map.anisotropy=4;
  const mat=solid('#ffffff',brick?.68:.6);mat.map=map;
  mat.userData[brick?'wallTiling':'groundTiling']=true;
  mat.emissive.set(brick?'#e6d7b5':'#c0bfbd');mat.emissiveIntensity=brick?.32:.12;
  return mat;
}

function steelMember(batch,mat,a,b,r) {
  const axis=b.map((v,i)=>v-a[i]), length=Math.hypot(...axis);
  const side=[-axis[2],0,axis[0]], horizontal=Math.hypot(...side);
  for(let i=0;i<3;i++)side[i]*=r/horizontal;
  const up=[-axis[1]*side[2]/length,horizontal*r/length,axis[1]*side[0]/length];
  const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>p.map((v,i)=>v+x*side[i]+y*up[i]));
  const lo=ring(a),hi=ring(b);
  for(let i=0;i<4;i++) batch.quad(mat,lo[i],hi[i],hi[(i+1)%4],lo[(i+1)%4]);
}

// One glazed lattice pattern serves the upper arched lights on both sides
// of the nave. Dimensions and bar spacing follow the renovation photograph.
function naveGrille() {
  const sheet=document.createElement('canvas');
  sheet.width=640;sheet.height=480;
  const ctx=sheet.getContext('2d'),w=sheet.width,h=sheet.height;
  const sill=472,spring=324,r=312,cx=w/2;
  const path=new Path2D();
  path.moveTo(cx-r,sill);path.lineTo(cx-r,spring);
  path.arc(cx,spring,r,Math.PI,2*Math.PI);path.lineTo(cx+r,sill);path.closePath();
  ctx.save();ctx.clip(path);
  const glass=ctx.createLinearGradient(0,0,w,h);
  glass.addColorStop(0,'#797977');glass.addColorStop(.38,'#99958a');
  glass.addColorStop(.65,'#6d706c');glass.addColorStop(1,'#8a8780');
  ctx.fillStyle=glass;ctx.fillRect(0,0,w,h);
  const bars=new Path2D();
  for(let x=8;x<w;x+=40){bars.moveTo(x,0);bars.lineTo(x,h);}
  for(let x=-h;x<w+h;x+=80){
    bars.moveTo(x,0);bars.lineTo(x+h,h);
    bars.moveTo(x,0);bars.lineTo(x-h,h);
  }
  for(let y=sill;y>0;y-=80){bars.moveTo(0,y);bars.lineTo(w,y);}
  ctx.strokeStyle='#4b4a44';ctx.lineWidth=4.2;
  ctx.save();ctx.translate(1.5,2.5);ctx.stroke(bars);ctx.restore();
  ctx.strokeStyle='#d4cabb';ctx.lineWidth=3.1;ctx.stroke(bars);
  ctx.strokeStyle='#ede0cb';ctx.lineWidth=1.0;ctx.stroke(bars);
  ctx.lineWidth=13;ctx.strokeStyle='#dfd1b9';ctx.stroke(path);
  ctx.lineWidth=4;ctx.strokeStyle='#a89b84';ctx.stroke(path);ctx.restore();
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({map,alphaTest:.45,roughness:.63,
    emissiveMap:map,emissive:'#91877c',side:THREE.DoubleSide});
}

// The renovation view shows galvanized buckets of cut flowers on the first
// display cart. Keep the stems and merchandise inside its existing footprint.
function flowerBuckets(batch, cart, solid) {
  const zinc=solid('#b6b4a7',.43),inside=solid('#414845'),leaf=solid('#486746');
  const petals=['#a73c38','#e3b851','#e3dfcb','#bc7865'].map(c=>solid(c));
  const pollen=solid('#b68b40');
  for(const mat of [leaf,zinc,...petals,pollen]){
    mat.emissive.copy(mat.color);
    mat.emissiveIntensity=mat===leaf?.25:.50;
  }
  let seed=701;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let j=0;j<9;j++){
    const u=-.83+(j%5)*.39+(j>4?.08:0),d=j<5?.22:-.18;
    const [bx,,bz]=cart.point(u,0,d),rim=1.31+.04*random();
    turned(batch,zinc,bx,bz,[[1.09,.069],[rim-.012,.108],[rim-.010,.114],[rim,.112]],12);
    turned(batch,inside,bx,bz,[[rim-.013,.106],[rim-.013,0]],12);
    for(let k=0;k<15;k++){
      const angle=2*Math.PI*(k*.618+random()*.10);
      const dx=Math.cos(angle),dz=Math.sin(angle),extent=.035+random()*.125;
      const h=rim+.16+random()*.20,top=[bx+dx*extent,h,bz+dz*extent];
      const foot=[bx+dx*.04,rim-.03,bz+dz*.04];
      const mid=[(foot[0]+top[0])/2,(rim+h)/2,(foot[2]+top[2])/2];
      batch.quad(leaf,[foot[0]-.003,foot[1],foot[2]],[foot[0]+.003,foot[1],foot[2]],
        [top[0]+.003,h,top[2]],[top[0]-.003,h,top[2]]);
      const split=[mid[0]+dx*.038,mid[1]+.035,mid[2]+dz*.038];
      const tip=[mid[0]+dx*.088,mid[1]+.080,mid[2]+dz*.088];
      batch.quad(leaf,mid,[split[0]-dz*.014,split[1],split[2]+dx*.014],tip,
        [split[0]+dz*.014,split[1],split[2]-dx*.014]);
      const flower=petals[(j+(k===0?1:0))%petals.length],r=.026+random()*.018;
      const tilt=.45+random()*.92,ct=Math.cos(tilt),st=Math.sin(tilt);
      const petal=(a,extent,rise)=>{
        const along=Math.cos(a)*extent*ct-rise*st, across=Math.sin(a)*extent;
        return [top[0]+dx*along-dz*across,h+Math.cos(a)*extent*st+rise*ct,
          top[2]+dz*along+dx*across];
      };
      for(let n=0;n<5;n++){
        const a=n*Math.PI*2/5;
        batch.quad(flower,top,petal(a+.63,r*.78,.015),petal(a,r,.020),petal(a-.63,r*.78,.015));
      }
      batch.triangle(pollen,petal(0,.009,.005),petal(4.18,.009,.005),petal(2.09,.009,.005));
    }
  }
}

export function buildMarketplace(batch,ground,wall,solid,point,rect,parent,floor) {
  const [start,end,front,back]=marketBounds, mid=(front+back)/2;
  const tile=marketFinish(solid,true),base=solid('#80694f');
  const steel=solid('#454542'),sash=solid('#747672'),glass=solid('#99a8ac',.4);
  const soffit=solid('#e7d7bd'),shop=solid('#61584e'),wood=solid('#a27b55');
  const seam=solid('#989086'),bridge=solid('#c5baaa');
  const skylight=solid('#c8d9df');skylight.emissive.set('#e8f0ee');skylight.emissiveIntensity=.92;
  const stockedBack=solid('#8b7059'), light=solid('#f7dda4');
  light.emissive.set('#ffe2a5');light.emissiveIntensity=1.45;
  const stock=['#d6a66c','#93604a','#e3c395','#8b9980','#b8ae91'].map(c=>solid(c));
  const slab=(mat,a,b,c,d,y)=>batch.floor(mat,rect(a,b,c,d),y);
  ground.floor(floor,rect(start-.2,end+.2,front,back),.055);
  for(const [a,b] of [[front-1.76,front],[back,back+1.76]]) slab(floor,start,end,a,b,.05);
  for(let u=start;u<end;u+=2.35)slab(seam,u,u+.018,front,back,.058);
  for(let v=front+.8;v<back;v+=2.34)slab(seam,start,end,v,v+.015,.058);

  const pitch=(end-start)/26;
  const grilleFrames=[];
  const spring=8.48, grilleSill=6.98, radius=(pitch-.54)/2-.25;
  for(const sign of [-1,1]) {
    const v=sign>0?back:front;
    const wallFace=wall(point(0,v),point(sign,v));
    const openings=sidePassages.map(p=>sign>0?p.mouth:[-p.west[1],-p.west[0]]).sort((a,b)=>a[0]-b[0]);
    for(let j=0;j<26;j++){
      const a=start+j*pitch,b=a+pitch,u=(a+b)/2;
      // Brick segmental arches frame recessed counters. Leave the two central
      // storefronts open for the clock-tower entrance and the bay passage.
      const spans=outsideOpenings(a,b,openings);
      if(spans.length!==1 || spans[0][0]!==a || spans[0][1]!==b){
        for(const [l,r] of spans){
          wallFace.box(tile,l,r,3.05,3.78,-.42,0);
          wallFace.box(sash,l,r,.05,3.05,-.16,-.10);
          if(r-l>.3)wallFace.panel(glass,l+.085,r-.085,.38,2.96,-.085);
        }
        wallFace.box(tile,a,b,3.78,5.1,-.42,0);
      }else if(Math.abs(u)>4.5) {
        wallFace.box(tile,a,a+.40,0,5.1,-.42,0);
        wallFace.box(base,a,a+.40,.05,.41,-.43,.035);
        const left=a+.4,span=b-left;
        const arch=t=>3.06+1.02*Math.sin(Math.PI*t);
        for(let k=0;k<12;k++){
          const l=k/12,r=(k+1)/12,x=left+span*l,z=left+span*r;
          batch.quad(tile,wallFace.point(x,arch(l),0),wallFace.point(z,arch(r),0),
            wallFace.point(z,5.1,0),wallFace.point(x,5.1,0));
          batch.quad(soffit,wallFace.point(x,arch(l),0),wallFace.point(z,arch(r),0),
            wallFace.point(z,arch(r),-.4),wallFace.point(x,arch(l),-.4));
        }
        wallFace.box(stockedBack,left,b,.055,4.8,-1.75,-1.69);
        wallFace.box(shop,a,left,.055,4.6,-1.74,-.37);
        wallFace.box(soffit,left,b,3.01,3.09,-1.74,-.24);
        wallFace.box(light,left+.45,b-.45,2.99,3.015,-1.13,-1.05);
        wallFace.panel(glass,left,b,3.10,4.12,-.45);
        for(let k=1;k<4;k++)wallFace.box(sash,left+span*k/4-.035,left+span*k/4+.035,3.09,4.10,-.47,-.41);
        wallFace.box(wood,left+.18,b-.18,.055,.91,-.66,-.17);
        wallFace.box(base,left+.12,b-.12,.90,1.00,-.71,-.11);
        for(const y of [1.55,2.26])wallFace.box(wood,left+.12,b-.12,y,y+.07,-1.66,-1.24);
        for(let k=0;k<16;k++){
          const pos=left+.35+(k%8)*span/8, y=k<8?1.62:2.33,mat=stock[(j+Math.floor(k/3))%stock.length];
          if(j%3===0){
            const [x,,z]=wallFace.point(pos,y,-1.45);
            turned(batch,mat,x,z,[[y,.105],[y+.20,.105],[y+.24,.065],[y+.29,.06],[y+.29,0]],8);
          }else wallFace.box(mat,pos,pos+.28+(k%3)*.05,y,y+.19+((k+j)%3)*.07,-1.56,-1.32);
        }
        for(let k=0;k<3;k++){
          const x=left+.83+k*span*.28,mat=stock[(j+k)%stock.length];
          wallFace.box(wood,x-.43,x+.43,1,1.085,-.62,-.17);
          for(let n=0;n<3;n++){
            const [px,,pz]=wallFace.point(x-.25+n*.24,1.085,-.40);
            const h=(j%3===1?.076:.17)+.015*n;
            turned(batch,mat,px,pz,[[1.085,.09],[1.085+h,.105],[1.11+h,.065],[1.12+h,0]],8);
          }
        }
      }
      // Upper arcade and iron grilles, seen through second-floor cutouts.
      wallFace.box(tile,a,b,5.1,7.0,-.52,0);
      wallFace.box(soffit,a,b,5.06,5.26,-.08,.32);
      wallFace.box(base,a,b,6.82,6.94,-.05,.15);
      wallFace.box(tile,a,a+.54,6.95,12.8,-.58,0);
      const left=a+.54,center=(left+b)/2,rad=radius;
      wallFace.panel(glass,left,b,6.95,12.75,-.16);
      for(let k=0;k<20;k++){
        const crown=t=>wallFace.point(center+rad*Math.cos(t),spring+rad*Math.sin(t),0);
        const l=k*Math.PI/20,r=(k+1)*Math.PI/20,L=crown(l),R=crown(r);
        batch.quad(tile,L,R,[R[0],12.82,R[2]],[L[0],12.82,L[2]]);
      }
      const grilleFrame=new THREE.Matrix4().makeRotationY(-Math.atan2(wallFace.tz,wallFace.tx));
      const anchor=wallFace.point(center,(spring+rad+grilleSill)/2,-.064);
      grilleFrame.setPosition(...anchor);
      grilleFrames.push(grilleFrame);
      // Paired dark balusters break the pale band immediately below each arch.
      for(let k=0;k<4;k++){
        const l=a+.14+k*pitch/4,r=l+pitch/4-.10;
        wallFace.panel(bridge,l,r,5.31,6.69,.034);
        wallFace.box(sash,l,l+.043,5.30,6.72,.036,.077);
      }
      wallFace.box(soffit,a,b,6.68,6.78,.02,.14);
    }
  }
  const grilles=new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2*radius,spring+radius-grilleSill),naveGrille(),grilleFrames.length);
  grilles.name='Marketplace arched lattice windows';
  grilleFrames.forEach((frame,index)=>grilles.setMatrixAt(index,frame));
  grilles.computeBoundingSphere();
  parent.add(grilles);
  const vertex=(u,v,y)=>{const [x,z]=point(u,v);return [x,y,z]};
  const member=(u,v,y,t,w,h,r)=>steelMember(batch,steel,vertex(u,v,y),vertex(t,w,h),r);
  // Narrow clear lights between cream roof boards in the renovation view.
  // All purlins and glazing bars join the existing static nave batch.
  const glazingBar=solid('#9c9c96',.54), ceilingRib=solid('#a99883');
  glazingBar.emissive.set('#6c6e68');
  const roofLining=soffit.clone();
  roofLining.emissive.set('#b9a589');
  roofLining.onBeforeCompile=shader=>{
    shader.vertexShader='varying float clerestoryLight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n clerestoryLight=smoothstep(12.72,15.02,position.y);');
    shader.fragmentShader='varying float clerestoryLight;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n totalEmissiveRadiance*=mix(.35,.92,clerestoryLight);');
  };
  const clearBay=skylight.clone();
  clearBay.color.set('#c0cdda');clearBay.emissive.set('#d8e5ed');
  for(const side of [-1,1]){
    const eave=mid+side*(back-front)/2,edge=mid+side*1.63;
    batch.quad(roofLining,vertex(start,eave,12.72),vertex(end,eave,12.72),
      vertex(end,edge,15.02),vertex(start,edge,15.02));
    for(let i=0;i<52;i++){
      const u=start+i*pitch/2,next=u+pitch/2;
      const glass=(i%7===3||i%11===0)?clearBay:skylight;
      batch.quad(glass,vertex(u,edge,15.02),vertex(next,edge,15.02),
        vertex(next,mid,15.88),vertex(u,mid,15.88));
      member(u,eave,12.65,u,mid,15.82,.055);
      member(u,eave,12.60,next,edge,14.91,.038);
      member(next,eave,12.60,u,edge,14.91,.038);
      for(let j=0;j<5;j++){
        const x=u+j*pitch/10;
        steelMember(batch,glazingBar,vertex(x,edge,14.99),vertex(x,mid,15.85),.034);
      }
    }
    for(let j=1;j<=3;j++){
      const r=j/4,v=eave+(edge-eave)*r,y=12.72+(15.02-12.72)*r-.054;
      steelMember(batch,ceilingRib,vertex(start,v,y),vertex(end,v,y),.034);
    }
    member(start,edge,14.91,end,edge,14.91,.062);
  }
  steelMember(batch,glazingBar,vertex(start,mid,15.81),vertex(end,mid,15.81),.044);
  for(let u=start+.2;u<end;u+=pitch)member(u,front,12.6,u,back,12.6,.058);
  // Retained mosaic floor sections span the aisle between the daylight wells.
  for(const [u,half] of [[-64,1.18],[-34,1.28],[0,4.4],[34,1.28],[64,1.18]]){
    const cross=wall(point(u,front),point(u,back));
    cross.box(bridge,0,cross.length,4.72,5.16,-half,half);
    for(const d of [-half,half]){
      cross.box(sash,0,cross.length,6.07,6.13,d-.032,d+.032);
      for(let q=.1;q<cross.length;q+=.4)cross.box(sash,q-.022,q+.022,5.16,6.08,d-.024,d+.024);
    }
  }
  const canvas=solid('#8a493f'),rim=solid('#806344');
  const canopy=solid('#dfc9b7');
  canopy.emissive.set('#83756b');
  for(const [u,v] of displayCarts){
    const florist=u===displayCarts[0][0];
    const cart=wall(point(u,v),point(u+1,v));
    cart.box(florist?steel:wood,-1.07,1.07,.68,1.05,-.42,.42);
    cart.box(base,-1.12,1.12,1.02,1.09,-.46,.46);
    for(const x of [-.8,.8]){
      cart.box(steel,x-.025,x+.025,.38,.42,-.475,.475);
      for(const d of [-.36,.36]){
        beam(batch,steel,cart.point(x,.40,d),cart.point(x-.15,.69,d),.025);
        beam(batch,steel,cart.point(x,.40,d),cart.point(x+.15,.69,d),.025);
      }
    }
    for(const x of [-.8,.8])for(const d of [-.45,.45]){
      const circle=(a,r)=>cart.point(x+r*Math.cos(a),.40+r*Math.sin(a),d);
      for(let i=0;i<16;i++){
        const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
        batch.quad(rim,circle(a,.345),circle(b,.345),circle(b,.31),circle(a,.31));
        batch.triangle(rim,cart.point(x,.40,d),circle(a,.31),circle(a+.043,.31));
      }
      cart.box(steel,x-.026,x+.026,1.06,2.12,d-.025,d+.025);
    }
    for(const d of [-.6,.6]){
      batch.quad(florist?canopy:canvas,cart.point(-1.23,2.23,0),cart.point(1.23,2.23,0),
        cart.point(1.23,2.10,d),cart.point(-1.23,2.10,d));
      cart.panel(canvas,-1.23,1.23,1.99,2.10,d);
    }
    if(florist){
      flowerBuckets(batch,cart,solid);
      continue;
    }
    for(let j=0;j<11;j++){
      const [x,,z]=cart.point(-.88+(j%6)*.32,1.09,j<6?-.19:.18);
      turned(batch,stock[j%3],x,z,[[1.09,.085],[1.16,.125],[1.23,.085],[1.25,0]],10);
    }
  }
  for(const [u,side,text] of merchants){
    const v=side>0?back:front, face=wall(point(u,v),point(u,v-side));
    face.box(steel,0,1.1,3.89,3.95,-.03,.03);
    face.box(soffit,.12,1.07,3.32,3.84,-.04,.04);
    facadeLettering(parent,face,text,.595,3.57,.045,.87,.26,'#503929');
    const reverse=wall(point(u,v-side*1.19),point(u,v));
    facadeLettering(parent,reverse,text,.595,3.57,.046,.87,.26,'#503929');
  }
}
