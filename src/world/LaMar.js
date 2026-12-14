// Cass Calder Smith's original plan fixes the lobby and bar on the street side.
// Furnishings follow La Mar's November 2025 events packet, p. 3. Dimensions are
// estimates scaled to the mapped pier width: lobby 6.2 x 8.7 m, bar ~14 x 8.7 m.
import * as THREE from 'three';
import { allowDining, buildDining, diningArea } from './LaMarDining.js';
import { allowCebiche, buildCebiche, cebicheZone, lounge } from './CebicheLounge.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { beam, turned } from './WaterfrontFixtures.js';

export const laMarEntry=-46.85;
const frontage=.70, left=-3.12, partition=3.08, end=16.83, back=8.72;
export const laMarFront=[laMarEntry+left,laMarEntry+end];
export const breezewayFront=[laMarEntry+lounge.left,laMarEntry+lounge.right];
const firstBar=3.85, lastBar=13.35;
const barFace=x=>4.65+(x-firstBar)*.118;
const tables=[[5.05,1.48],[8.12,1.48],[11.19,1.48]];
const host=[1.86,6.87];
const lobbyZone={id:'la-mar-lobby',name:'La Mar · Reception'};
const barZone={id:'la-mar-bar',name:'La Mar Bar'};
const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];
export function laMarZone(u,v){
  const x=u-laMarEntry,b=v-frontage;
  const dining=diningArea(x,b);
  if(dining)return dining;
  const breezeway=cebicheZone(x,b);
  if(breezeway)return breezeway;
  if(b<=0 || b>=back || x<=left || x>=end)return null;
  return x<partition ? lobbyZone : barZone;
}

export function allowLaMar(xy,extend,obstacle){
  const plan=([x,b])=>xy([laMarEntry+x,frontage+b]);
  const regions=[rect(-.98,.98,-4.2,1.0),rect(left+.1,partition-.1,.12,back-.1),
    rect(partition-.65,partition+.8,3.0,5.74),
    [[partition+.10,.14],[end-.13,.14],[end-.13,back-.15],[lastBar+.42,back-.15],
     [lastBar+.42,barFace(lastBar)-.07],[firstBar,barFace(firstBar)-.07],[partition+.10,barFace(firstBar)-.07]]];
  for(const region of regions)allowFootprint(region.map(plan),extend,.18);
  const block=(x,b,dx,db,label)=>obstacle(laMarEntry+x,frontage+b,dx,db,label);
  allowDining((x,b)=>plan([x,b]),extend,block);
  allowCebiche((x,b)=>plan([x,b]),extend,block);
  block(...host,.42,.87,'La Mar host stand');
  for(const [x,b] of tables)block(x,b,1.04,.81,'La Mar high table and stools');
  for(let i=0;i<10;i++){
    const x=firstBar+.55+i*.91;
    block(x,barFace(x)-.48,.21,.23,'La Mar bar stool');
  }
  block(end-.75,4.28,.53,1.80,'La Mar banquette');
}

function scallopTile(solid,axis){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;
  const g=canvas.getContext('2d'),colors=['#345962','#345468','#425c72','#587782','#35596f','#476678','#466472','#364f62'];
  g.fillStyle=colors[0];g.fillRect(0,0,256,256);
  for(let row=-2;row<10;row++)for(let j=-1;j<9;j++){
    const x=j*32+(row%2)*16,y=row*32;
    g.beginPath();g.arc(x,y,20,Math.PI,0);g.lineTo(x+20,y+15);g.lineTo(x-20,y+15);g.closePath();
    g.fillStyle=colors[(j+row*3+32)%8];g.fill();g.strokeStyle='#a3a190';g.lineWidth=1.7;g.stroke();
  }
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.set(1.40,1.62);map.colorSpace=THREE.SRGBColorSpace;
  const mat=solid('#f8f6e7',.36);mat.map=map;mat.userData.wallTiling=true;mat.userData.wallBasis=axis;
  return mat;
}

// Render the wicker strands as one set of fine continuous lines. At eye level
// the lit bodies remain visible between the ribs of the lanterns and squid.
function wovenLights(batch,parent,point,m){
  const positions=[];
  function strand(points){
    for(let i=1;i<points.length;i++)positions.push(...points[i-1],...points[i]);
  }
  function globe(x,b,y,r){
    const [cx,,cz]=point(x,b,y);
    const profile=[];
    for(let j=0;j<=10;j++){
      const lat=-Math.PI/2+j*Math.PI/10;
      profile.push([y+r*Math.sin(lat),Math.max(.001,r*Math.cos(lat))]);
      strand(Array.from({length:25},(_,i)=>point(x+r*1.006*Math.cos(lat)*Math.cos(i*Math.PI/12),
        b+r*1.006*Math.cos(lat)*Math.sin(i*Math.PI/12),y+r*1.006*Math.sin(lat))));
    }
    turned(batch,m.linen,cx,cz,profile,24);
    for(let i=0;i<16;i++){
      const angle=i*Math.PI/8;
      strand(Array.from({length:13},(_,j)=>{
        const lat=(j/12-.5)*Math.PI;
        return point(x+r*1.007*Math.cos(lat)*Math.cos(angle),b+r*1.007*Math.cos(lat)*Math.sin(angle),y+r*1.007*Math.sin(lat));
      }));
    }
    strand([point(x,b,5.22),point(x,b,y+r)]);
  }
  for(let i=0;i<4;i++){
    globe(4.55+i*2.7,barFace(4.55+i*2.7)+.32,3.92,.35);
    globe(5.10+i*2.7,1.04,3.76,.29);
  }
  const mantle=(t,a)=>{
    const r=.40*Math.pow(Math.max(0,Math.sin(t*Math.PI)),.76)*(.6+.52*t);
    return point(15.45+r*Math.cos(a),5.9-2.0*t,3.03+.19*Math.sin(Math.PI*t)+r*Math.sin(a));
  };
  // The woven body diffuses the bulbs inside. Keep the ribs proud of the shade.
  for(let j=0;j<16;j++)for(let i=0;i<20;i++){
    const a=i*Math.PI/10,b=(i+1)*Math.PI/10;
    batch.quad(m.shade,mantle(j/16,a),mantle((j+1)/16,a),mantle((j+1)/16,b),mantle(j/16,b));
  }
  for(let i=0;i<20;i++){
    const angle=i*Math.PI/10;
    strand(Array.from({length:25},(_,j)=>mantle(j/24,angle+.26*Math.sin(Math.PI*j/24))));
  }
  for(let j=1;j<18;j++)strand(Array.from({length:25},(_,i)=>mantle(j/18,i*Math.PI/12)));
  for(let i=0;i<10;i++){
    const angle=i*.628,points=[];
    for(let j=0;j<=14;j++){
      const t=j/14;
      points.push(point(15.45+(.09+.37*t)*Math.cos(angle+t*3.2),3.98-(.74+.40*Math.sin(angle)**2)*t,
        3.04+(.09+.41*t)*Math.sin(angle+t*4.2)+.32*t*t));
    }
    for(let j=1;j<points.length;j++)beam(batch,m.cane,points[j-1],points[j],.065*(1-j/18));
  }
  strand([point(15.45,4.66,3.54),point(15.45,4.66,5.12)]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  const lines=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:'#72543a'}));
  lines.name='La Mar wickerwork';parent.add(lines);
}

export function buildLaMar(batch,ground,wall,solid,parent,m,xy){
  const plan=(x,b)=>xy([laMarEntry+x,frontage+b]);
  const point=(x,b,y)=>{const [u,v]=plan(x,b);return [u,y,v];};
  const frame=wall(plan(0,0),plan(1,0));
  const box=(mat,a,b,lo,hi,near,far)=>frame.box(mat,a,b,lo,hi,-far,-near);
  const floor=(a,b,c,d)=>rect(a,b,c,d).map(([x,v])=>plan(x,v));
  const wood=solid('#764c33'),oak=solid('#986d49',.40),plaster=solid('#c9bfae'),indigo=solid('#364f61'),
    ceiling=solid('#514b43'),edge=solid('#3d3831'),brass=solid('#aa895c',.37),linen=solid('#e0c69f');
  linen.emissive.set('#cbb18a');linen.emissiveIntensity=.50;
  const warm=solid('#e7cb93');warm.emissive.set('#f1ae60');warm.emissiveIntensity=.8;
  // Six daylight views baked at standing height, between the tables and bar.
  const probe=new RoomReflectionProbe(new URL('./textures/la-mar-bar-probe.webp',import.meta.url).href,{
    origin:plan(0,0),axis:[frame.tx,frame.tz],min:[partition,.055,-back],max:[end,5.22,0],
    capture:[9.85,1.60,-4.08],
  });
  const darkFloor=probe.apply(solid('#65584d',.45),{strength:.56,blur:4.2});
  const clear=m.glass.clone();clear.transparent=true;clear.opacity=.17;clear.depthWrite=false;
  const ceramic=scallopTile(solid,[frame.tx,frame.tz]);
  // Subtle mottling in the polished concrete, visible between the seat rows.
  const finish=document.createElement('canvas');finish.width=finish.height=128;
  const ctx=finish.getContext('2d'),pixels=ctx.createImageData(128,128);
  for(let i=0;i<128*128;i++){
    const x=i%128,y=Math.floor(i/128);
    const grain=238+4*Math.sin(x*2.27+y*.81)+3*Math.cos(x*.049)*Math.sin(y*.098);
    pixels.data.set([grain,grain,grain,255],i*4);
  }
  ctx.putImageData(pixels,0,0);
  darkFloor.map=new THREE.CanvasTexture(finish);
  darkFloor.map.wrapS=darkFloor.map.wrapT=THREE.RepeatWrapping;
  darkFloor.map.repeat.set(.58,.58);darkFloor.map.colorSpace=THREE.SRGBColorSpace;
  darkFloor.userData.groundTiling=true;
  ground.floor(darkFloor,floor(partition,end,0,back),.064);
  ground.floor(m.stone,floor(left,partition,0,back),.071);
  batch.floor(ceiling,floor(partition,end,0,back),5.22);
  batch.floor(plaster,floor(left,partition,0,back),5.22);
  for(const [a,b] of [[left-.1,left],[end,end+.12]])box(plaster,a,b,.05,5.28,0,back);
  for(const [a,b] of [[left,-1.04],[1.04,end]])box(plaster,a,b,.055,5.25,back,back+.13);
  box(plaster,-1.04,1.04,3.23,5.25,back,back+.13);
  for(const [c,d] of [[0,2.75],[5.98,back]])box(plaster,partition-.1,partition,.055,5.22,c,d);
  box(wood,partition-.10,partition,.05+3.05,5.22,2.75,5.98);
  for(const b of [2.75,5.98])box(wood,partition-.17,partition+.075,.055,3.17,b-.055,b+.055);
  // Front-facing windows and an open pair of bronze-framed entrance doors.
  const post=(x,w,mat=m.trim)=>box(mat,x-w/2,x+w/2,.06,5.26,-.02,.21);
  for(const [a,b] of [[left,-1.14],[1.14,end]]){
    box(m.stone,a,b,.055,.66,-.02,.18);
    box(clear,a,b,.66,4.82,.07,.08);
    box(m.trim,a,b,4.82,5.32,-.03,.22);
    box(wood,a,b,3.22,3.31,.045,.13);
    box(wood,a,b,.60,.71,.045,.13);
  }
  for(const x of [left,-1.64,1.65,partition,5.77,8.40,11.02,13.65,end])post(x,.13);
  for(const x of [-1.15,1.15]){
    post(x,.14,wood);
    box(clear,x-.012,x+.012,.085,2.64,.11,1.13);
    for(const b of [.11,1.13])box(brass,x-.038,x+.038,.085,2.64,b-.032,b+.032);
    for(const h of [.58,.85,2.59])box(brass,x-.052,x+.052,h,h+.045,.11,1.13);
  }
  box(wood,-1.21,1.21,2.66,2.84,-.10,.19);box(clear,-1.08,1.08,2.84,3.42,.04,.05);
  box(wood,-1.21,1.21,3.42,3.75,-.10,.19);box(clear,-1.08,1.08,3.75,4.82,.06,.07);
  box(m.trim,-1.21,1.21,4.82,5.32,-.03,.22);
  box(clear,-2.47,2.47,4.05,4.11,-1.59,.18);
  for(const x of [-2.44,2.44])box(brass,x-.039,x+.039,4.00,4.10,-1.61,.18);
  box(brass,-2.48,2.48,4.0,4.10,-1.64,-1.57);
  facadeLettering(parent,frame,'la mar',0,4.47,1.60,3.20,.70,'#537eba','Arial, sans-serif');
  facadeLettering(parent,frame,'PIER 1½',0,3.58,.105,1.52,.24,'#dbbe86');
  // Reception, the inner transom and the view into the former breezeway.
  box(wood,left,partition,3.84,4.02,back-.13,back);
  for(const x of [left+.17,-1.04,1.04,partition-.17])box(wood,x-.065,x+.065,.065,4.87,back-.14,back);
  for(const [a,b] of [[left+.20,-1.04],[1.04,partition-.22]])box(m.glass,a,b,1.17,3.83,back-.11,back-.08);
  for(const x of [-.99,.99]){
    box(clear,x-.014,x+.014,.12,3.08,back-.84,back-.12);
    for(const v of [back-.84,back-.12])box(wood,x-.033,x+.033,.09,3.13,v-.026,v+.026);
    for(const h of [.12,.92,3.06])box(wood,x-.033,x+.033,h,h+.045,back-.84,back-.12);
  }
  box(wood,-1.04,1.04,3.10,3.23,back-.15,back-.07);
  box(ceramic,host[0]-.39,host[0]+.39,.18,1.04,host[1]-.85,host[1]+.85);
  box(oak,host[0]-.45,host[0]+.45,1.04,1.11,host[1]-.90,host[1]+.90);
  box(edge,host[0]-.13,host[0]+.13,1.11,1.29,host[1]-.15,host[1]+.06);
  for(const b of [2.9,6.42]){
    const [x,z]=plan(0,b);
    turned(batch,brass,x,z,[[4.49,.02],[5.22,.02]],8);
    turned(batch,linen,x,z,[[4.10,.015],[4.15,.14],[4.27,.19],[4.38,.14],[4.45,.02]],16);
  }
  // Splayed counter, its row of upholstered stools, and the illuminated back bar.
  const counter=wall(plan(firstBar,barFace(firstBar)),plan(lastBar,barFace(lastBar)));
  const lacquer=probe.apply(solid('#865738',.26),{strength:.75,blur:2.1});
  const grain=document.createElement('canvas');
  grain.width=512;grain.height=128;
  const grainContext=grain.getContext('2d'),veneer=grainContext.createImageData(grain.width,grain.height);
  for(let y=0;y<grain.height;y++)for(let x=0;x<grain.width;x++){
    const along=x*2*Math.PI/grain.width,across=y*2*Math.PI/grain.height;
    const fibres=Math.sin(43*across+.9*Math.sin(2*along+3*across));
    const growth=Math.sin(8*across+1.8*Math.cos(along)+.4*Math.sin(3*along+across));
    const tone=238+7*fibres+9*growth;
    veneer.data.set([tone,tone,tone,255],4*(y*grain.width+x));
  }
  grainContext.putImageData(veneer,0,0);
  lacquer.map=new THREE.CanvasTexture(grain);
  lacquer.map.colorSpace=THREE.SRGBColorSpace;
  lacquer.map.wrapS=lacquer.map.wrapT=THREE.RepeatWrapping;
  lacquer.map.repeat.set(.43,1.15);
  lacquer.map.rotation=Math.atan2(-counter.tz,counter.tx);
  lacquer.userData.groundTiling=true;
  counter.box(ceramic,0,counter.length,.09,1.04,-.77,0);
  counter.box(lacquer,-.08,counter.length+.08,1.04,1.15,-.83,.16);
  counter.box(warm,0,counter.length,.98,1.005,.005,.027);
  counter.box(brass,0,counter.length,.23,.26,.13,.17);
  function stool(x,b){
    box(indigo,x-.225,x+.225,.70,.78,b-.21,b+.21);
    box(oak,x-.23,x+.23,.94,1.10,b-.24,b-.17);
    for(const a of [x-.185,x+.185]){
      box(wood,a-.025,a+.025,.07,1.00,b-.21,b-.16);
      box(wood,a-.025,a+.025,.07,.70,b+.15,b+.20);
    }
    box(brass,x-.19,x+.19,.28,.30,b-.19,b-.16);
  }
  for(let i=0;i<10;i++){const x=firstBar+.55+i*.91;stool(x,barFace(x)-.48);}
  for(const [x,b] of tables){
    box(oak,x-1.02,x+1.02,.96,1.03,b-.37,b+.37);
    for(const a of [x-.82,x+.82])box(edge,a-.038,a+.038,.065,.96,b-.30,b+.30);
    for(const a of [x-.55,x+.55]){stool(a,b-.65);stool(a,b+.65);}
  }
  box(oak,3.38,13.59,.09,1.05,7.96,8.67);
  const amber=solid('#ae7443');amber.emissive.set('#d28a48');amber.emissiveIntensity=.48;
  const bottleMats=['#595d40','#895d36','#a88961','#634634'].map(c=>solid(c,.32));
  box(amber,3.38,13.59,1.07,3.72,8.62,8.68);
  for(let row=0;row<4;row++){
    const h=1.09+row*.65;
    box(wood,3.38,13.59,h,h+.06,8.27,8.65);
    for(let j=0;j<30;j++){
      const x=3.54+j*.338+.025*Math.sin(j*21+row),[cx,cz]=plan(x,8.45);
      const top=h+.38+.10*Math.sin(j*7+row);
      turned(batch,bottleMats[(j+row*3)%4],cx,cz,[[h+.065,.048],[top-.12,.051],[top-.076,.022],[top,.018]],8);
    }
  }
  for(let i=0;i<7;i++)box(wood,3.34+i*1.70,3.40+i*1.70,1.06,3.75,8.25,8.68);
  for(let i=0;i<4;i++){
    const a=3.3+i*3.40;box(wood,a,a+.16,4.99,5.23,.12,back);
  }
  box(indigo,end-1.12,end-.17,.17,.48,2.5,6.05);
  box(indigo,end-.37,end-.12,.46,1.04,2.5,6.05);
  // The booth wall has two divided-light recesses flanking a patterned panel.
  const muted=solid('#585651'),recess=solid('#82887a'),green=solid('#40573c');
  box(edge,end-.085,end,.07,5.21,.1,back-.1);
  for(const b of [1.05,5.95]){
    box(recess,end-.11,end-.085,1.0,3.67,b,b+1.78);
    for(const v of [b,b+.89,b+1.78])box(wood,end-.15,end-.11,1.0,3.71,v-.034,v+.034);
    for(const h of [1,2.5,3.67])box(wood,end-.15,end-.11,h,h+.046,b,b+1.78);
    box(oak,end-.48,end-.12,.72,1.02,b,b+1.78);
    for(let j=0;j<74;j++){
      const v=b+.07+1.62*(j*.618%1),x=end-.33+.08*Math.sin(j*3);
      const h=1.25+.34*Math.sin(j*1.61),spread=.08*Math.cos(j*2.3);
      batch.quad(green,point(x,v,1.01),point(x+.035,v+spread-.035,h-.10),
        point(x+.065,v+spread,h),point(x+.015,v+spread+.04,h-.12));
    }
  }
  box(muted,end-.12,end-.08,.8,4.09,3.0,5.82);
  const scroll=solid('#79766f');
  for(let row=0;row<10;row++)for(let col=0;col<7;col++){
    const b=3.14+col*.40,h=1.0+row*.30;
    for(let k=0;k<9;k++){
      const a=k*.55,t=(k+1)*.55;
      const mark=(angle,r)=>point(end-.135,b+Math.cos(angle)*r,h+Math.sin(angle)*r*.74);
      batch.quad(scroll,mark(a,.16),mark(t,.16),mark(t,.14),mark(a,.14));
    }
  }
  const porcelain=solid('#d8d3c2',.33);
  for(const [x,b] of tables)for(const dx of [-.59,.59])for(const db of [-.19,.19]){
    const [cx,cz]=plan(x+dx,b+db);
    turned(batch,porcelain,cx,cz,[[1.032,.08],[1.053,.135],[1.059,.13],[1.051,.002]],16);
  }
  const shade=solid('#ce9b62');shade.emissive.set('#e9a45c');shade.emissiveIntensity=.52;
  wovenLights(batch,parent,point,{linen,cane:oak,shade});
  buildCebiche(batch,ground,wall,solid,plan,m);
  buildDining(batch,ground,wall,solid,plan,m);
}
