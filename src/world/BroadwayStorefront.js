import * as THREE from 'three';
import { addPottedShrubs } from './EntrancePlanters.js';
import { turned } from './WaterfrontFixtures.js';

// Broadway end of the former Waterfront restaurant. The three bays,
// dark fabric hood and paired high sashes follow Michael Rivera's street
// photograph. Door setbacks and vertical dimensions are estimates.
// Faces measured as fractions of the street elevation. Keep the outer
// arrises and the clear pavement line fixed at the surveyed corners.
const shafts=[[-16.45,-14.92],[-6.13,-4.51],[4.51,6.13],[14.92,16.45]];
const hoodHalf=4.42,coursePitch=(9.34-.054)/14;
const openings=[
  [-14.92,-6.13,[-12.50,-8.65]],[-4.51,4.51,[-2.03,2.03]],[6.13,14.92,[8.53,12.62]]
];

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
  fade(0,9.36,0,7.35,'#181724dc','#28263500');
  ctx.fillRect(-17,7.35,34,2.65);
  fade(0,0,0,.84,'#28263288','#28263200');
  ctx.fillRect(-17,0,34,.84);
  for(const [l,r] of shafts){
    // Carry the course shadows down to the foot of the shafts. The
    // narrow joint geometry alone disappears across the tracks.
    for(let i=1;i<14;i++){
      const y=.054+i*coursePitch;
      fade(0,y,0,y-.088,'#252432da','#25243200');
      ctx.fillRect(l,y-.088,r-l,.088);
    }
    fade(l,0,l-.5,0,'#3028378a','#30283700');
    ctx.fillRect(l-.5,0,.5,9.34);
    fade(r,0,r+.18,0,'#30283755','#30283700');
    ctx.fillRect(r,0,.18,9.34);
  }
  // Short bands below the upper window heads and a longer cast
  // across the stepped centre bay from the projecting awning.
  for(const x of [-14.92,6.13]){
    fade(0,8.43,0,7.6,'#171729b0','#18152b00');
    ctx.fillRect(x,7.6,8.79,.83);
  }
  fade(0,4.18,0,2.75,'#24203594','#24203500');
  ctx.beginPath();
  ctx.moveTo(-hoodHalf,8.68);ctx.lineTo(hoodHalf,8.68);
  ctx.lineTo(3.38,2.75);ctx.lineTo(-6.06,2.75);
  ctx.fill();
  fade(0,5.25,0,.18,'#231f2ec0','#231f2e19');
  ctx.fillRect(-4.51,.18,9.02,5.07);
  // Carry the deep doorway shadows around the full returns and
  // separate the cast base and string course from the wall fields.
  for(const [a,b,doors] of openings){
    fade(0,5.04,0,4.74,'#30283290','#30283200');
    ctx.fillRect(a,4.74,b-a,.30);
    for(const x of doors){
      fade(x-1,0,x-1.32,0,'#352c2a94','#352c2a00');
      ctx.fillRect(x-1.32,0,.32,4.88);
      fade(x+1,0,x+1.12,0,'#231d2770','#231d2700');
      ctx.fillRect(x+1,0,.12,4.88);
    }
    fade(0,.75,0,.94,'#e9d4b524','#e9d4b500');
    ctx.fillRect(a,.75,b-a,.19);
    ctx.fillStyle='#48393672';
    ctx.fillRect(a,.72,b-a,.024);
  }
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
  mat.emissive.set('#777982');
  mat.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
  return mat;
}

// In Rivera's view the left high windows are in shade. Across the
// other pair the raised shades expose a band of cool transmitted light.
// Keep the backing in the glazing batch so reflections still move over it.
export function broadwayWindowBacking(){
  const tile=document.createElement('canvas');
  tile.width=1024;tile.height=256;
  const ctx=tile.getContext('2d');
  for(const [i,drop] of [.74,.81,.41,.51].entries()){
    const x=i*256,y=drop*256;
    const glass=ctx.createLinearGradient(0,0,0,256);
    glass.addColorStop(0,'#10131b');
    glass.addColorStop(.76,i<2?'#273248':'#728fb0');
    glass.addColorStop(1,'#263045');
    ctx.fillStyle=glass;
    ctx.globalAlpha=.58;
    ctx.fillRect(x,0,256,256);
    ctx.fillStyle='#141621';
    ctx.fillRect(x,0,256,y);
    ctx.fillStyle='#060911';
    ctx.fillRect(x,y-4,256,6);
    for(let j=0;j<3;j++){
      ctx.fillStyle='rgba(9,14,22,.63)';
      ctx.fillRect(x+18+j*85,y,4,256-y);
    }
    ctx.globalAlpha=1;
  }
  const map=new THREE.CanvasTexture(tile);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

export function broadwayStorefront(batch,f,solid,glass,{sash,cloth,stone,iron}){
  const plaster=streetPlaster(f,solid);
  const shade=solid('#5b5652'),trim=solid('#d0c7ba'),steel=solid('#24232a',.44);
  const sill=solid('#928b82');
  // Stop inside the .84 m return walls, behind both recessed sashes.
  f.box(plaster,-15.54,15.54,.05,9.33,-12.5,-1.24);
  // Broad rusticated piers. Return the joints into the deep entry,
  // keeping the backing behind the exposed face at every course.
  for(const [l,r] of shafts){
    const outer=Math.abs(l)>14;
    const back=outer?-.49:-.78;
    f.box(shade,l,r,.054,9.34,back,.025);
    for(let i=0;i<14;i++){
      const y=.054+i*coursePitch;
      f.box(plaster,l,r,y,y+coursePitch-.046,.024,.107);
      batch.quad(trim,f.point(l,y+coursePitch-.046,.107),f.point(r,y+coursePitch-.046,.107),
        f.point(r,y+coursePitch-.029,.025),f.point(l,y+coursePitch-.029,.025));
    }
  }
  for(const side of [-1,1]){
    // Three lights across each high opening. The projecting black
    // heads share a level with the top of the fabric in the street view.
    const range=(a,b)=>side<0?[-b,-a]:[a,b];
    const span=range(6.13,14.92);
    f.box(plaster,...span,5.035,6.31,-1.25,-.085);
    f.box(shade,...span,4.985,5.035,-1.25,-.14);
    f.box(plaster,...span,8.39,9.33,-1.25,-.085);
    f.box(plaster,...range(10.31,10.74),6.31,8.39,-1.25,-.085);
    for(const [l,r] of [[6.13,10.31],[10.74,14.92]]){
      const [a,b]=range(l,r);
      f.box(shade,a,b,6.31,8.39,-1.25,-.56);
      const index=(side<0?0:2)+(l===6.13?0:1);
      glass.addPanel(f,[a,b],[6.31,8.39],{columns:[index*3,index*3+3],rows:[0,1],
        depth:-.51,filter:[.32,.38,.64],backingRect:[(index+.01)/4,0,(index+.99)/4,1]});
      for(let j=0;j<=3;j++){
        const x=a+(b-a)*j/3;
        f.box(steel,x-.035,x+.035,6.31,8.39,-.53,-.42);
      }
      for(const y of [6.31,8.29])f.box(steel,a,b,y,y+.065,-.53,-.41);
      f.box(sill,a,b,6.24,6.32,-.57,-.04);
      f.box(sash,a,b,8.35,8.48,-.54,.49);
      f.box(steel,a,b,8.15,8.36,.39,.49);
    }
  }

  // In the Rivera view the outside pairs read as dark panelled
  // leaves, with light through the centre pair under the hood.
  const panel=solid('#25242b',.65);
  panel.emissive.set('#121117');
  const reveal=solid('#83796e');
  for(const [a,b,doors] of openings){
    const middle=a<0 && b>0;
    const face=middle?-.74:-.09, depth=middle?-1.15:-.52;
    // Recess the lower field below a shallow projecting belt. The
    // outside bays meet a heavier stone base in the street photo.
    function field(l,r){
      f.box(plaster,l,r,.054,4.985,-1.25,face);
      if(!middle){
        f.box(sill,l,r,.054,.19,face,face+.052);
        f.box(plaster,l,r,.19,.72,face,face+.033);
      }
    }
    if(!middle)f.box(trim,a,b,4.985,5.056,-.16,-.016);
    let left=a;
    for(const x of doors){
      field(left,x-.92);
      f.box(plaster,x-.92,x+.92,4.76,4.985,-1.25,face);
      f.box(shade,x-.92,x+.92,.054,4.76,-1.25,depth-.06);
      const surround=middle?sill:trim;
      for(const s of [-1,1]){
        // Splay the stone cheeks back to a narrower steel opening.
        const outer=x+s*.92, inner=x+s*.837;
        batch.quad(reveal,f.point(outer,.087,face+.045),f.point(inner,.087,depth+.05),
          f.point(inner,4.76,depth+.05),f.point(outer,4.76,face+.045));
        const edge=x+s*.98;
        f.box(surround,edge-.07,edge+.07,.054,4.89,face-.03,face+.092);
        f.box(steel,inner-.039,inner+.039,.087,4.76,depth-.06,depth+.067);
      }
      f.box(surround,x-1.05,x+1.05,4.76,4.89,face-.03,face+.092);
      f.box(shade,x-.92,x+.92,4.62,4.76,depth-.05,face+.022);
      f.box(sill,x-.92,x+.92,.054,.087,depth-.05,face+.055);
      if(middle){
        glass.addPanel(f,[x-.91,x+.91],[.10,4.76],{columns:[0,2],rows:[0,2],depth,filter:[.21,.19,.18]});
        f.box(steel,x-.036,x+.036,.10,4.76,depth-.04,depth+.06);
        for(const y of [.087,2.39,4.55])f.box(steel,x-.92,x+.92,y,y+.106,depth-.04,depth+.07);
      }else{
        f.box(steel,x-.92,x+.92,.087,4.76,depth-.07,depth);
        for(const dx of [-.43,.43]){
          const at=x+dx;
          for(const [lo,hi] of [[.25,1.42],[1.59,2.15],[2.37,4.55]]){
            f.box(sash,at-.36,at+.36,lo,hi,depth,depth+.037);
            // The panel sits behind the four bevels, with the lower bevel
            // catching daylight from the street.
            const ring=(width,h,d)=>[[-width,lo+h],[width,lo+h],[width,hi-h],[-width,hi-h]]
              .map(([u,y])=>f.point(at+u,y,d));
            const outer=ring(.36,0,depth+.037),rim=ring(.337,.025,depth+.095);
            const inset=ring(.285,.09,depth+.045);
            batch.quad(panel,...inset);
            for(let i=0;i<4;i++){
              const j=(i+1)%4;
              batch.quad(sash,outer[i],outer[j],rim[j],rim[i]);
              batch.quad(i===0?iron:steel,rim[i],rim[j],inset[j],inset[i]);
            }
          }
        }
        f.box(sash,x-.034,x+.034,.09,4.76,depth,depth+.073);
      }
      left=x+.92;
    }
    field(left,b);
  }
  f.box(plaster,-4.51,4.51,4.985,9.33,-1.25,-.13);
  // The dark canvas is taut at the head, with a shallow belly at
  // the hem. Its cheeks close against the recessed wall at both ends.
  const section=[[-.13,8.68],[.56,7.58],[1.42,6.36],[2.22,5.39],[2.34,5.23]];
  const corner=(side,[d,y])=>f.point(side*hoodHalf,y,d);
  cloth.color.set('#1a1921');
  cloth.emissive.set('#0f0f18');
  for(let i=1;i<section.length;i++){
    const a=section[i-1],b=section[i];
    batch.quad(cloth,corner(-1,b),corner(1,b),corner(1,a),corner(-1,a));
    for(const s of [-1,1])
      batch.triangle(cloth,f.point(s*hoodHalf,5.23,-.13),corner(s,b),corner(s,a));
  }
  for(const s of [-1,1]){
    const x=s*3.96;
    f.box(iron,x-.15,x+.15,3.18,3.66,-.76,-.32);
    f.box(stone,x-.11,x+.11,3.26,3.55,-.33,-.30);
  }
  f.box(steel,-hoodHalf,hoodHalf,8.43,8.7,-.16,.015);
  f.box(cloth,-hoodHalf,hoodHalf,4.77,5.23,2.26,2.34);
  f.box(steel,-hoodHalf,hoodHalf,5.16,5.23,-.17,2.26);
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
// The end glass is set back under a sloping black hood. The high
// horizontal transom is visible through the frames from the promenade.
export function broadwayEnds(south,north,solid,pane,{iron,sash,stone}){
  const finish=endPlaster(south,solid);
  const shade=solid('#675f58'),base=solid('#a39c8f'),trim=solid('#d2c9ba');
  for(const w of [south,north]){
    const end=(a,b,lo,hi,d=-.19)=>w.box(finish,a,b,lo,hi,-.84,d);
    for(const [a,b] of [[0,1.12],[11.88,13]]){
      w.box(base,a,b,.05,.41,-.84,0);
      end(a,b,.41,9.33,0);
    }
    end(1.12,11.88,8.48,9.33,0);
    function windowBay(a,b,lo,hi,count){
      end(1.12,a,lo,hi);end(b,11.88,lo,hi);
      const rail=hi-.62;
      for(const x of [a,b-.09])w.box(shade,x,x+.09,lo,hi,-.84,-.18);
      w.box(shade,a,b,hi-.08,hi,-.84,-.18);
      w.box(stone,a-.07,b+.07,lo-.12,lo,-.84,-.055);
      w.box(trim,a-.07,b+.07,lo,lo+.055,-.84,-.034);
      pane(w,a+.09,b-.09,lo+.055,rail,count,-.72,[.25,.29,.37]);
      pane(w,a+.09,b-.09,rail,hi-.08,count,-.72,[.18,.19,.23]);
      w.box(iron,a,b,rail-.05,rail+.05,-.74,-.54);
      if(lo<1)w.box(sash,a,b,2.5,2.59,-.74,-.54);
      const profile=[[-.2,hi+.22],[.43,hi-.035],[.43,hi-.19],[-.2,hi-.19]];
      const row=x=>profile.map(([d,y])=>w.point(x,y,d));
      const l=row(a-.13),r=row(b+.13);
      for(let j=1;j<l.length;j++)w.batch.quad(sash,l[j-1],l[j],r[j],r[j-1]);
      for(const cheek of [l,r])w.batch.quad(sash,...cheek);
    }
    windowBay(3.05,9.95,6.12,8.48,4);
    if(w===south){
      end(1.12,11.88,4.68,6.12);
      windowBay(3.5,9.5,2.68,4.68,3);
      end(1.12,11.88,2.16,2.68);
      end(1.12,8.93,.41,2.16);
      w.box(base,1.12,8.93,.05,.41,-.84,-.14);
      end(10.84,11.88,.05,2.16);
      pane(w,8.93,10.84,.055,2.16,2,-.73);
      w.box(iron,8.8,11,2.12,2.23,-.76,.55);
    }else{
      end(1.12,11.88,4.52,6.12);
      windowBay(3.14,9.86,.52,4.52,4);
      w.box(base,1.12,11.88,.05,.52,-.84,-.14);
    }
  }
}

// Legacy Business patio and Pier 7 views. The high middle arch frames
// the end windows. Lower side bows sit behind the glass gate. Estimate
// the depth and repeats within the existing non-public terrace.
export function broadwayTerrace(batch,parent,w,solid){
  const steel=solid('#282a29',.48), sill=solid('#60594d');
  const screen=solid('#617f87',.24);
  Object.assign(screen,{transparent:true,opacity:.23,depthWrite:false,forceSinglePass:true});
  const depth=17.52,width=w.length;
  const stations=[0,2.9,width-2.9,width];
  const ribs=[-1.16,-6.04,-10.92,-15.8];
  for(const d of ribs){
    for(const s of stations)w.box(steel,s-.047,s+.047,.062,1.89,d-.047,d+.047);
    for(let i=0;i<3;i++){
      const x=(stations[i]+stations[i+1])/2,r=x-stations[i];
      const rise=i===1?3.15:2.38;
      // A constant thickness curved strip with closed cheeks. Adjacent
      // spans share a single spring post, including at the end frames.
      const section=t=>{
        const c=Math.cos(t),s=Math.sin(t);
        const at=(offset,z)=>w.point(x+(r+offset)*c,1.89+(rise+offset)*s,d+z);
        return [at(-.047,-.047),at(.047,-.047),at(.047,.047),at(-.047,.047)];
      };
      let prev=section(0);
      for(let j=1;j<=24;j++){
        const next=section(Math.PI*j/24);
        for(let k=0;k<4;k++){
          const n=(k+1)%4;
          batch.quad(steel,prev[k],prev[n],next[n],next[k]);
        }
        prev=next;
      }
    }
  }

  // The two glazed leaves are wider and higher than the side lights.
  // The screen turns back along the patio instead of closing the walk.
  const gate=[0,1.45,2.9,width/2,width-2.9,width-1.45,width];
  for(let i=1;i<gate.length;i++){
    const a=gate[i-1],b=gate[i],door=i===3||i===4;
    const h=door?2.39:1.89;
    w.panel(screen,a,b,.19,h,-.04);
    for(const x of [a,b])w.box(steel,x-.031,x+.031,.07,h+.045,-.074,-.006);
    for(const y of [.16,h])w.box(steel,a,b,y-.039,y+.039,-.075,-.005);
    if(door)w.box(steel,a,b,1.04,1.085,-.084,.01);
  }
  for(const s of [0,width]){
    const pane=(d,h)=>w.point(s,h,d);
    const bays=[0,...ribs,-depth];
    for(let j=1;j<bays.length;j++){
      const a=bays[j-1],b=bays[j],mid=(a+b)/2;
      batch.quad(screen,pane(a,.19),pane(b,.19),pane(b,1.89),pane(a,1.89));
      w.box(steel,s-.025,s+.025,.15,1.9,mid-.025,mid+.025);
    }
    w.box(sill,s-.061,s+.061,.065,.19,-depth,0);
    w.box(steel,s-.038,s+.038,1.85,1.93,-depth,0);
  }

  // Paired tubs mark the three aisles in the patio photograph.
  const clay=solid('#b5754d'),earth=solid('#403730'),sites=[];
  for(const d of [-2.32,-8.1,-13.78]){
    for(const s of [2.9,width-2.9]){
      const [x,,z]=w.point(s,0,d);
      turned(batch,clay,x,z,[[.065,.31],[.16,.32],[.74,.49],[.76,.55],[.88,.55],[.9,.47]],16);
      turned(batch,earth,x,z,[[.9,.47],[.9,0]],16);
      turned(batch,sill,x,z,[[.9,.08],[2.04,.046]],8);
      sites.push([x,1.88,z]);
    }
  }
  addPottedShrubs(parent,sites,{scale:1.12,green:true,name:'Broadway terrace trees'});
}
