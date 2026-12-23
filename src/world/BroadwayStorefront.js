import * as THREE from 'three';
import { turned } from './WaterfrontFixtures.js';

// Broadway end of the former Waterfront restaurant. The three bays,
// dark fabric hood and paired high sashes follow Michael Rivera's street
// photograph. Door setbacks and vertical dimensions are estimates.
const shafts=[-15.99,-5.44,5.44,15.99];

// The sun shadow map stops short of Broadway. Project the cornice,
// awning and pilaster shade onto the street elevation in local metres.
function streetPlaster(w,solid){
  const canvas=document.createElement('canvas');
  canvas.width=1536;canvas.height=480;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/34,0,0,-canvas.height/10,canvas.width/2,canvas.height);
  ctx.fillStyle='#bdb5ac';
  ctx.fillRect(-17,0,34,10);
  const fade=(x,y,a,b,from,to)=>{
    const grad=ctx.createLinearGradient(x,y,a,b);
    grad.addColorStop(0,from);grad.addColorStop(1,to);
    ctx.fillStyle=grad;
  };
  fade(0,9.4,0,7.86,'#2b2b3cba','#28263500');
  ctx.fillRect(-17,7.86,34,2.14);
  fade(0,0,0,.63,'#28263277','#28263200');
  ctx.fillRect(-17,0,34,.63);
  for(const x of shafts){
    fade(x-.45,0,x-.92,0,'#39344566','#39344500');
    ctx.fillRect(x-.92,0,.47,9.34);
  }
  // The fabric projects over the whole middle bay. Its left edge
  // casts a diagonal across the adjacent coursed pier.
  ctx.fillStyle='#25233356';
  ctx.beginPath();
  ctx.moveTo(-4.88,8.64);ctx.lineTo(4.88,8.64);
  ctx.lineTo(4.19,3.31);ctx.lineTo(-5.95,3.31);
  ctx.fill();
  fade(0,5.25,0,2.65,'#231f2ec0','#231f2e00');
  ctx.fillRect(-4.98,2.65,9.96,2.6);
  const image=ctx.getImageData(0,0,canvas.width,canvas.height);
  let seed=32016321;
  for(let i=0;i<image.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*15;
    for(let k=0;k<3;k++)image.data[i+k]+=grain;
  }
  ctx.putImageData(image,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(1/34,.1);
  map.offset.x=.5-(w.tx*w.origin[0]+w.tz*w.origin[1])/34;
  map.anisotropy=4;
  const mat=solid('#ffffff',.92);
  mat.map=mat.emissiveMap=map;
  mat.emissive.set('#898c96');
  mat.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  return mat;
}

export function broadwayStorefront(batch,f,solid,glass,{sash,cloth,stone,iron}){
  const plaster=streetPlaster(f,solid);
  const shade=solid('#5b5652'),trim=solid('#d0c7ba'),steel=solid('#24232a',.44);
  const sill=solid('#928b82');
  f.box(plaster,-15.86,15.86,.05,9.33,-12.5,-1.24);
  for(const x of shafts){
    // Return the coursing around the exposed corners. The darker
    // mortar backing stops short of the corner face.
    const back=Math.abs(x)>15?-.49:-.46;
    f.box(shade,x-.45,x+.45,.054,9.34,back-.02,back+.004);
    for(let i=0;i<11;i++){
      const y=.054+i*.844;
      f.box(plaster,x-.46,x+.46,y,y+.806,back,.107);
      f.box(trim,x-.46,x+.46,y+.806,y+.821,back,.091);
    }
  }
  for(const side of [-1,1]){
    // The sashes share a recessed band. The pier between each pair
    // extends into the shadow of the projecting steel heads.
    const range=(a,b)=>side<0?[-b,-a]:[a,b];
    f.box(plaster,...range(5.9,15.53),4.97,6.26,-1.25,-.085);
    f.box(shade,...range(5.9,15.53),4.904,4.97,-1.25,-.14);
    f.box(plaster,...range(5.9,15.53),8.34,9.33,-1.25,-.085);
    for(const [a,b] of [[5.9,6.05],[10.44,10.88],[15.28,15.53]])
      f.box(plaster,...range(a,b),6.26,8.34,-1.25,-.085);
    for(const [l,r] of [[6.05,10.44],[10.88,15.28]]){
      const [a,b]=range(l,r);
      f.box(shade,a,b,6.26,8.34,-1.25,-.515);
      glass.addPanel(f,[a,b],[6.26,8.34],{columns:[0,4],rows:[0,1],depth:-.466,filter:[.49,.55,.78]});
      for(let j=0;j<=4;j++){
        const x=a+(b-a)*j/4;
        f.box(steel,x-.032,x+.032,6.26,8.34,-.49,-.36);
      }
      for(const y of [6.26,7.21,8.26])f.box(steel,a,b,y,y+.066,-.49,-.35);
      f.box(sill,a,b,6.21,6.27,-.53,-.05);
      f.box(sash,a-.055,b+.055,8.30,8.49,-.53,.41);
      f.box(steel,a-.055,b+.055,8.19,8.32,.32,.41);
    }
  }
  // Deeper central doors sit behind the canopy. Keep the face of all
  // six closed openings behind the existing sidewalk boundary.
  for(const [a,b,doors,depth] of [
    [-15.53,-5.9,[-13.26,-9.45],-.49],[-4.98,4.98,[-2.26,1.65],-1.05],[5.9,15.53,[8.28,12.55],-.49]
  ]){
    const middle=a<0 && b>0;
    const face=middle?-.42:-.09;
    let left=a;
    for(const x of doors){
      f.box(plaster,left,x-.94,.054,4.91,-1.25,face);
      f.box(plaster,x-.94,x+.94,4.72,4.91,-1.25,face);
      f.box(shade,x-.94,x+.94,.054,4.72,-1.25,depth-.06);
      const surround=middle?sill:trim;
      for(const s of [-1,1]){
        const edge=x+s*.995;
        f.box(surround,edge-.072,edge+.072,.054,4.85,face-.03,face+.089);
        f.box(steel,edge-.09,edge+.09,.054,4.72,depth-.06,depth+.067);
      }
      f.box(surround,x-1.067,x+1.067,4.72,4.85,face-.03,face+.089);
      f.box(sill,x-.94,x+.94,.054,.087,depth-.05,face+.055);
      glass.addPanel(f,[x-.91,x+.91],[.16,4.72],{columns:[0,2],rows:[0,2],depth,
        filter:middle?[.07,.065,.08]:[.15,.14,.175]});
      f.box(steel,x-.035,x+.035,.12,4.72,depth-.04,depth+.06);
      for(const y of [.088,2.39,4.62])f.box(steel,x-.94,x+.94,y,y+.09,depth-.04,depth+.07);
      left=x+.94;
    }
    f.box(plaster,left,b,.054,4.91,-1.25,face);
  }
  f.box(plaster,-4.98,4.98,4.91,9.33,-1.25,-.13);
  for(const x of [-4.85,4.85])f.box(plaster,x-.13,x+.13,.054,4.91,-.45,-.13);
  const corner=(s,top)=>f.point(s*4.77,top?8.63:5.32,top?-.08:1.89);
  batch.quad(cloth,corner(-1,false),corner(1,false),corner(1,true),corner(-1,true));
  for(const s of [-1,1]){
    batch.triangle(cloth,f.point(s*4.77,5.32,-.1),corner(s,false),corner(s,true));
    const x=s*4.12;
    f.box(iron,x-.15,x+.15,3.18,3.66,-.45,.09);
    f.box(stone,x-.11,x+.11,3.26,3.55,.08,.11);
  }
  f.box(cloth,-4.77,4.77,4.96,5.32,1.81,1.89);
  f.box(steel,-4.77,4.77,5.25,5.32,-.17,1.82);
}

// Keep the rooftop plant behind the coping on both long elevations.
export function broadwayRoof(batch,f,metal,cap,dark){
  for(const [x,width,height] of [[-13.1,1.66,.83],[-3.65,2.65,.67],[10.8,2.25,.78]]){
    const a=x-width/2,b=x+width/2;
    f.box(metal,a,b,10.8,10.81+height,-3.4,-1.75);
    f.box(cap,a-.07,b+.07,10.81+height,10.89+height,-3.47,-1.68);
    for(let i=0;i<3;i++)f.panel(dark,a+.09,b-.09,10.91+i*.17,11.03+i*.17,-1.726);
  }
  // The Pier 7 profile shows a second bank of low ducts and several
  // taller flues breaking the skyline on the bay side.
  for(const [a,b,h] of [[-12,-9.1,.67],[-7.2,-3.6,.38],[1.2,4.35,.49],[8.45,10.6,.63]]){
    f.box(metal,a,b,10.81,10.81+h,-11.56,-9.8);
    f.box(cap,a-.06,b+.06,10.81+h,10.9+h,-11.62,-9.74);
  }
  for(const x of [-13.7,-8.2,-2.1,6.25]){
    const [u,,v]=f.point(x,0,-11.55);
    turned(batch,metal,u,v,[[10.8,.21],[11.42,.21],[11.5,.32],[11.67,.32],[11.71,0]],10);
  }
  for(const x of [-10.4,-8.7,1.1]){
    const [u,,v]=f.point(x,0,-2.7);
    turned(batch,metal,u,v,[[10.8,.38],[11.14,.38],[11.15,.51],[11.31,.49],[11.39,.26],[11.39,0]],12);
  }
}


// The two end walls have opposite tangents but share a 13 m module.
// Project one finish along that axis, reversing it on the far return.
// Soft sky shade under the coping and along the piers remains visible
// beyond the sun shadow map. No signage is baked into the plaster.
function endPlaster(south,solid){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=576;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(canvas.width/13,0,0,-canvas.height/9.5,0,canvas.height);
  ctx.fillStyle='#c6bdb1';
  ctx.fillRect(0,0,13,9.5);
  function shade(x,y,u,v,a,b,width,height){
    const g=ctx.createLinearGradient(x,y,u,v);
    g.addColorStop(0,'#24203699');g.addColorStop(.36,'#312c443d');g.addColorStop(1,'#312c4400');
    ctx.fillStyle=g;ctx.fillRect(a,b,width,height);
  }
  shade(0,9.4,0,8.1,0,8.1,13,1.4);
  shade(0,8.48,0,7.85,1.12,7.85,10.76,.63);
  shade(0,0,0,.86,0,0,13,.86);
  for(const [x,dir] of [[1.12,1],[11.88,-1]]){
    shade(x,0,x+dir*.55,0,Math.min(x,x+dir*.55),0,.55,8.48);
  }
  for(const x of [4.64,8.36]){
    ctx.fillStyle='#524d473d';ctx.fillRect(x,8.48,.022,1);
  }
  const data=ctx.getImageData(0,0,canvas.width,canvas.height);
  let seed=32016321;
  for(let i=0;i<data.data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const grain=(seed/4294967296-.5)*18;
    for(let k=0;k<3;k++)data.data[i+k]+=grain;
  }
  ctx.putImageData(data,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;
  map.repeat.set(1/13,1/9.5);
  map.offset.x=-(south.tx*south.origin[0]+south.tz*south.origin[1])/13;
  map.anisotropy=4;
  const finish=solid('#ffffff');
  finish.map=finish.emissiveMap=map;
  finish.emissive.set('#696970');
  finish.emissiveIntensity=.55;
  finish.userData={wallTiling:true,wallBasis:[south.tx,south.tz]};
  return finish;
}

// SF Legacy Business application, terrace and Pier 7 photographs. Use
// the patio view for the south sill and the bay view for the lower return.
// Heights and depths are estimated. Keep the existing north window layout.
export function broadwayEnds(south,north,solid,pane,{iron,sash,stone}){
  const finish=endPlaster(south,solid);
  const shadow=solid('#675f58');
  for(const w of [south,north]){
    const end=(a,b,lo,hi,d=-.19)=>w.box(finish,a,b,lo,hi,-.48,d);
    for(const [a,b] of [[0,1.12],[11.88,13]])end(a,b,.05,9.33,0);
    end(1.12,11.88,8.48,9.33,0);
    function windowBay(a,b,lo,hi,count){
      end(1.12,a,lo,hi);end(b,11.88,lo,hi);
      w.box(shadow,a,b,lo,hi,-.48,-.451);
      pane(w,a,b,lo,hi,count,-.44,[.32,.32,.4]);
      w.box(stone,a-.06,b+.06,lo-.09,lo,-.44,-.08);
      w.box(iron,a-.17,b+.17,hi,hi+.09,-.43,.35);
      w.box(sash,a-.17,b+.17,hi-.21,hi+.04,.31,.38);
      w.box(sash,a,b,hi-.4,hi-.345,-.41,-.3);
    }
    windowBay(3.05,9.95,6.12,8.48,4);
    if(w===south){
      end(1.12,11.88,4.68,6.12);
      windowBay(3.5,9.5,2.68,4.68,3);
      end(1.12,11.88,2.16,2.68);
      end(1.12,8.93,.05,2.16);
      end(10.84,11.88,.05,2.16);
      pane(w,8.93,10.84,.055,2.16,2,-.43);
      w.box(iron,8.8,11,2.12,2.23,-.42,.55);
    }else{
      end(1.12,11.88,4.52,6.12);
      windowBay(3.14,9.86,.52,4.52,4);
      w.box(sash,3.14,9.86,2.5,2.59,-.42,-.3);
      end(1.12,11.88,.05,.52);
    }
  }
}
