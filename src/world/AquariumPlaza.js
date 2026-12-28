// © OpenStreetMap contributors. Building 288396169, park path 196831101,
// sidewalk 364406250, approaches 128240112 and staircase 1332073248–51.
// The 2018 Aquarium of the Bay exterior photo supplies the balcony and finishes.
import * as THREE from 'three';
import plan from './AquariumPlazaPlan.json';
import marina from './EastMarinaPlan.json';
import {allowTopiary,buildPier39Entrance,pier39PlazaWalks} from './Pier39Entrance.js';
import {pierPoint} from './PierOne.js';
import {offsetPath} from './MissionCrossing.js';
import {allowFootprint} from './WalkableFootprint.js';
import {GroundSunMask} from './GroundSunMask.js';
import {promenadePaving} from './PromenadePaving.js';
import {beam,turned} from './WaterfrontFixtures.js';

const foot=[-1801.19,-249.42],run=Math.hypot(1.17,5.27),s=1.17/run,c=5.27/run;
const site=([x,d])=>[foot[0]+c*x-s*d,foot[1]-s*x-c*d];
const point=p=>pierPoint(site(p));
const rect=(x0,x1,d0,d1)=>[[x0,d0],[x1,d0],[x1,d1],[x0,d1]];
const strip=(line,half)=>offsetPath(line,half).concat(offsetPath(line,-half).reverse());
const grade=.065,entry=.745,landing=3.295,halfLanding=4.375,balcony=5.635;
const apron=[[27.9,-39.7],[26.5,-28.3],[27.6,-23.0],[19.6,-9.1],[16.4,-6.4],
  [12.7,-7.1],[2.25,-7.1],[2.25,2.47],[-3.22,2.47],[-3.22,-4.7],[-14.4,-4.7],
  [-18,-6.9],[-20.23,-1.01],[-20.92,1.14],[-12.03,6.60],[-11.64,7.8],
  [.76,16.09],[-.49,19.68],[-4.26,25.39],[-.20,36.2],[17.0,18.4],[33.5,-9.5],[46,-19.8],[34.5,-32.2]];
const marinaPath=[plan.sidewalk[0],[53.85,-25.11],[60.28,-31.46]];
const approaches=[strip(plan.park,2.05),strip(plan.sidewalk.slice(0,3),2.22),strip(marinaPath,1.55),apron];
const flights=[
  {start:[0,2.37],end:[0,1.01],width:5.7,count:4,base:grade,top:entry},
  {start:[0,0],end:[0,-5.40],width:3.75,count:15,base:entry,top:landing},
  {start:[-1.38,-7.18],end:[-3.19,-7.18],width:3.2,count:6,base:landing,top:halfLanding,suspended:true},
  {start:[-4.11,-7.18],end:[-6.23,-7.18],width:3.2,count:7,base:halfLanding,top:balcony,suspended:true},
];
const landings=[
  {ring:rect(-2.85,2.85,-.08,1.02),height:entry},
  {ring:rect(-1.45,1.90,-8.80,-5.34),height:landing},
  {ring:rect(-4.12,-3.18,-8.78,-5.58),height:halfLanding},
  {ring:rect(-14,-6.16,-11.71,-5.58),height:balcony},
];
function flightOutline(flight){
  const {start,end,width}=flight;
  return strip([start,end],width/2);
}
const entranceStandX=-2.49;
const railReturn=.27;
const mainFlight=flights[1];
const zone={id:'aquarium-plaza',name:'Pier 39 · Aquarium of the Bay'};
function within([x,d],ring){
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[u,v]=ring[j];
    if((b>d)!==(v>d) && x<a+(u-a)*(d-b)/(v-b))hit=!hit;
  }
  return hit;
}
// Extend past the seams on the walking rectangles only. Visible stair dimensions
// stay tied to the surveyed runs and the inset never leaves a gap at a landing.
function connectedFlight(f){
  const [x,d]=f.start,dx=f.end[0]-x,dd=f.end[1]-d;
  const t=.47/Math.hypot(dx,dd);
  return flightOutline({...f,start:[x-dx*t,d-dd*t],end:[f.end[0]+dx*t,f.end[1]+dd*t]});
}
// Overlap the apron and first tread across the full stair mouth.
const walk=[...approaches,rect(-2.84,2.84,2.12,3.85),...landings.map(p=>p.ring),...flights.map(connectedFlight)];
const entranceZone={id:'pier-39-entrance',name:'Pier 39 · Entrance Plaza'};
const corners=[...walk,...pier39PlazaWalks].flat().map(site);
const bounds=new THREE.Box2().setFromPoints(corners.map(([u,v])=>new THREE.Vector2(u,v)));
export function aquariumZone(u,v){
  if(u<bounds.min.x || u>bounds.max.x || v<bounds.min.y || v>bounds.max.y)return null;
  const a=u-foot[0],b=v-foot[1],local=[a*c-b*s,-a*s-b*c];
  if(walk.some(ring=>within(local,ring)))return zone;
  return pier39PlazaWalks.some(ring=>within(local,ring))?entranceZone:null;
}
export function allowAquarium(extend,colliders){
  const [x,z]=point([4.38,-4.3]);
  colliders.push({name:"Aquarium plaza lamp",minX:x-.10,maxX:x+.10,minZ:z-.10,maxZ:z+.10});
  const feet=rect(entranceStandX-.42,entranceStandX+.42,.26,.72).map(point);
  colliders.push({name:'Aquarium entrance sign',minX:Math.min(...feet.map(p=>p[0])),maxX:Math.max(...feet.map(p=>p[0])),
    minZ:Math.min(...feet.map(p=>p[1])),maxZ:Math.max(...feet.map(p=>p[1]))});
  // A single axis-aligned box around the diagonal would also block the lanes.
  const depthStart=mainFlight.start[1]+railReturn,depthEnd=mainFlight.end[1]-railReturn;
  const segments=Math.ceil((depthStart-depthEnd)/.45);
  const railPoint=i=>point([mainFlight.start[0],depthStart+(depthEnd-depthStart)*i/segments]);
  for(let i=0;i<segments;i++){
    const [x0,z0]=railPoint(i),[x1,z1]=railPoint(i+1);
    colliders.push({name:'Aquarium stair divider',minX:Math.min(x0,x1)-.027,maxX:Math.max(x0,x1)+.027,
      minZ:Math.min(z0,z1)-.027,maxZ:Math.max(z0,z1)+.027});
  }
  allowTopiary(point,colliders);
  for(const ring of [...walk,...pier39PlazaWalks])allowFootprint(ring.map(point),extend,.095,.34);
}

function graphic(parent,frame,url,x0,x1,lo,hi,d,transparent=false){
  const tex=new THREE.TextureLoader().load(url);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(x1-x0,hi-lo),new THREE.MeshStandardMaterial({
    map:tex,transparent,depthWrite:!transparent,roughness:.73,emissive:'#243038',emissiveIntensity:.4,
  }));
  mesh.position.fromArray(frame.point((x0+x1)/2,(lo+hi)/2,d));
  mesh.rotation.y=-Math.atan2(frame.tz,frame.tx);
  parent.add(mesh);
  return mesh;
}

// Sweep a rail section in its vertical plane. Keeping one ring at each bend
// avoids seams where the sloping grip meets a level or downturned return.
function railSweep(batch,mat,path,profile){
  const centres=path.map(vertex=>new THREE.Vector3(...vertex));
  const tangents=centres.slice(1).map((p,i)=>p.clone().sub(centres[i]).normalize());
  const along=tangents[0];
  const side=new THREE.Vector3(-along.z,0,along.x).normalize();
  let previous;
  for(const [i,centre] of centres.entries()){
    const tangent=tangents[Math.max(0,i-1)].clone().add(tangents[Math.min(i,tangents.length-1)]).normalize();
    const up=side.clone().cross(tangent).normalize();
    const ring=profile.map(([x,y])=>centre.clone().addScaledVector(side,x).addScaledVector(up,y).toArray());
    for(let j=0;j<ring.length;j++){
      const k=(j+1)%ring.length;
      if(previous)batch.quad(mat,previous[j],previous[k],ring[k],ring[j]);
      if(j>0 && j<ring.length-1){
        if(i===0)batch.triangle(mat,ring[0],ring[j],ring[k]);
        if(i===centres.length-1)batch.triangle(mat,ring[0],ring[k],ring[j]);
      }
    }
    previous=ring;
  }
}

export function buildAquarium(batch,ground,wall,solid,parent,{roads,concrete}){
  const streetEdge=offsetPath(plan.sidewalk,-3.1);
  const {glass}=buildPier39Entrance(batch,ground,wall,solid,parent,point,roads,streetEdge);
  const w=wall(point([0,0]),point([1,0]));
  const p=(x,y,d)=>w.point(x,y,d);
  const floor=(ring,y,m)=>ground.floor(m,ring.map(point),y);
  const white=solid('#e9e7e6'),blue=solid('#16577b'),trim=solid('#174462'),silver=solid('#cdd2cf',.40);
  white.emissive.set('#696f72');
  const ceiling=solid('#c9c6be'),joint=solid('#b6b2ac');
  const handrail=solid('#ac653e'),woodchips=solid('#ad8d68'),lawn=solid('#829160');
  const plinth=solid('#adaea7'),tread=solid('#dbd9d2'),nosing=solid('#c6c7bf');
  const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.colorSpace=THREE.SRGBColorSpace;grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.repeat.set(.31,.48);grain.anisotropy=8;
  ceiling.map=grain;ceiling.userData.wallTiling=true;ceiling.userData.wallBasis=[w.tx,w.tz];
  ceiling.emissive.set('#484947');
  const aggregate=new THREE.TextureLoader().load(new URL('./textures/aquarium-stair-aggregate.webp',import.meta.url).href);
  aggregate.colorSpace=THREE.SRGBColorSpace;aggregate.wrapS=aggregate.wrapT=THREE.RepeatWrapping;
  aggregate.repeat.setScalar(1/1.08);aggregate.anisotropy=8;
  plinth.map=aggregate;plinth.userData.wallTiling=true;plinth.userData.wallBasis=[w.tx-w.tz,w.tz+w.tx];
  tread.map=aggregate;tread.userData.groundTiling=true;
  const oak=solid('#e7a184',.42);
  oak.map=new THREE.TextureLoader().load(new URL('./textures/ferry-seat-hardwood.webp',import.meta.url).href);
  oak.map.colorSpace=THREE.SRGBColorSpace;oak.map.wrapS=oak.map.wrapT=THREE.RepeatWrapping;
  oak.map.repeat.set(.58,.34);oak.map.anisotropy=4;
  oak.userData.wallTiling=true;oak.userData.wallBasis=[w.tx-w.tz,w.tz+w.tx];
  const capProfile=[[-.053,-.029],[.053,-.029],[.060,-.019],[.060,.017],
    [.047,.030],[-.047,.030],[-.060,.017],[-.060,-.019]];
  const gripProfile=Array.from({length:10},(_,i)=>[.023*Math.cos(i*Math.PI/5),.023*Math.sin(i*Math.PI/5)]);
  const cap=(a,b)=>railSweep(batch,oak,[p(...a),p(...b)],capProfile);
  const line=(m,a,b,width)=>beam(batch,m,p(...a),p(...b),width);
  // Project the concrete balcony onto the apron in the same frame as
  // the stair. Only the local paving receives this shadow.
  const posts=[[-12.5,-6.33],[-7.6,-6.4],[12.7,-9.12]];
  const canvas=document.createElement('canvas');
  canvas.width=60*24;canvas.height=38*24;
  const ctx=canvas.getContext('2d');
  ctx.setTransform(24,0,0,-24,28*24,6*24);
  ctx.fillStyle='#000';
  ctx.fillRect(-28,-32,60,38);
  ctx.fillStyle='#bcbcbc';
  ctx.beginPath();
  const shadowEdge=plan.footprint.slice(28,36);
  for(const [x,d] of [[26.62,-22.43],...shadowEdge,[-23.53,-23]]){
    ctx.lineTo(x+.62,d+.86);
  }
  ctx.closePath();ctx.fill();
  for(const [x,d] of posts){
    const contact=ctx.createRadialGradient(x,d,.23,x,d,.89);
    contact.addColorStop(0,'white');contact.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=contact;ctx.fillRect(x-1,d-1,2,2);
  }
  const mask=new GroundSunMask(new THREE.CanvasTexture(canvas),{
    origin:point([-28,-32]),axisU:[w.tx,w.tz],axisV:[-w.tz,w.tx],size:[60,38],
    referenceHeight:grade,throwPerMetre:[0,0],shade:[.28,.32,.39],
  });
  const court=mask.apply(promenadePaving(concrete,w).walk,[1,0,0]);
  const sidewalk=promenadePaving(concrete,wall(point(plan.sidewalk[1]),point(plan.sidewalk[2]))).walk;

  // Fill the junction between the two branches traced in the previous park pass.
  floor([[29,-46.5],[62,-76.8],[66,-72],[60,-31],[44.65,-20.3],[26.15,-39.9]],grade-.009,lawn);
  floor(plan.play,grade-.005,woodchips);
  // Follow the recessed service court all the way to the west return.
  const field=[[14.5,-40],[28,-41.4],[45.5,-21.1],[32.2,-9.3],[13,20.9],
    [-.2,36.6],[-8.3,17.4],[-22.8,2.1],...plan.footprint.slice(35,38).toReversed(),[-25,-18],[-19,-29]];
  floor(field,grade-.01,court);
  // The return view looks inland across the Embarcadero and Beach Street.
  // Opposite blocks follow mapped outlines. Window spacing and garage decks are estimated.
  batch.floor(roads,[...streetEdge,[-48,134],[21,260],[137,160],[137,-18],[65,-22]].map(point),-.09);
  batch.floor(sidewalk,[...offsetPath(plan.sidewalk,3.1),...streetEdge.toReversed()].map(point),grade-.025);
  // Close the strip of open water between the two surveyed curb
  // lines. Match Sidney Rudy Park's .055 m pour under the path. The
  // existing walk still ends at the same 1.55 m offset on each side.
  ground.floor(sidewalk,[point(streetEdge[0]),...marina.street.slice(-3).reverse().map(pierPoint),
    ...marinaPath.toReversed().map(point)],.055);
  // Close the exposed end of the granite curb against the park's
  // seawall. The surveyed edges end almost a metre apart here.
  const join=wall(point(streetEdge[0]),pierPoint(marina.street.at(-1)));
  join.box(sidewalk,0,join.length,-.09,.055,0,.12);
  const trackMetal=solid('#6d7373',.36);
  for(const alignment of plan.trackLines){
    batch.strip(plinth,alignment.map(point),2.65,-.078);
    for(const offset of [-.7175,.7175])batch.strip(trackMetal,offsetPath(alignment,offset).map(point),.064,-.065);
  }
  const blockWall=solid('#c7beb0'),shadeGlass=solid('#586775',.42),deckShadow=solid('#5e5d59');
  for(const [index,block] of plan.viewBlocks.entries()){
    batch.floor(blockWall,block.ring.map(point),block.height);
    for(let i=0;i<block.ring.length;i++){
      const a=block.ring[(i+1)%block.ring.length],b=block.ring[i],f=wall(point(a),point(b));
      f.panel(blockWall,0,f.length,-.09,block.height);
      const bays=Math.floor(f.length/(index===2?7.4:4.15));
      for(let bay=0;bay<bays;bay++)for(let level=0;level<block.levels;level++){
        const u=bay*f.length/bays+.24,h=level*block.height/block.levels;
        // Draw on both sides of the polygon face, honoring either survey winding.
        for(const depth of [-.022,.022])f.panel(index===2?deckShadow:shadeGlass,u,(bay+1)*f.length/bays-.24,h+.78,h+block.height/block.levels-.42,depth);
      }
    }
  }
  for(const [index,ring] of approaches.entries())floor(ring,grade+index*.001,ring===apron?court:sidewalk);

  const stucco=solid('#f1eae9');
  stucco.map=new THREE.TextureLoader().load(new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href);
  stucco.map.wrapS=stucco.map.wrapT=THREE.RepeatWrapping;
  stucco.map.colorSpace=THREE.SRGBColorSpace;
  stucco.map.repeat.set(1/10.4,1/7.8);
  stucco.map.anisotropy=8;
  stucco.userData.wallTiling=true;
  stucco.userData.wallBasis=[w.tx-w.tz,w.tz+w.tx];
  stucco.emissive.set('#474346');
  const shadedWall=stucco.clone();
  shadedWall.color.set('#b9b6b7');
  shadedWall.emissive.set('#333336');
  // Ground-floor volumes and the set-back shed above the cantilevered deck.
  const ring=plan.footprint;
  // The park return in BrokenSphere's street elevation is a lower
  // screen with banks of dark intake blades under a pale cap. Keep
  // the back of house solid towards the water. Panel widths, vents
  // and recesses are estimates between the surveyed changes of plane.
  const slot=solid('#293643'),blade=solid('#6a767a',.54);
  function serviceWall(f,park){
    const n=Math.max(1,Math.round(f.length/(park?3.9:5.4))),pitch=f.length/n;
    const cast=stucco.clone();
    cast.userData.wallBasis=[f.tx,f.tz];
    cast.color.set(park?'#e2d9d1':'#c9c7c3');
    cast.emissive.set('#393536');
    f.panel(slot,0,f.length,grade,balcony,.32);
    f.box(plinth,0,f.length,grade,.53,0,.29);
    for(let j=0;j<n;j++){
      const a=j*pitch+.02,b=(j+1)*pitch-.02;
      const slab=(l,r,lo,hi)=>f.box(cast,l,r,lo,hi,0,.23);
      const inset=park && (j===0 || j===n-1);
      if(inset){
        const l=a+.58,r=b-.58,lo=j===0?.72:2.65,hi=j===0?2.17:4.52;
        slab(a,l,.53,balcony-.34);
        slab(r,b,.53,balcony-.34);
        slab(l,r,.53,lo);
        slab(l,r,hi,balcony-.34);
        f.box(slot,l,r,lo,hi,.19,.29);
        const rows=Math.round((hi-lo)/.17);
        for(let k=0;k<rows;k++){
          const y=lo+k*(hi-lo)/rows;
          batch.quad(blade,f.point(l,y,-.012),f.point(r,y,-.012),
            f.point(r,y+.125,.14),f.point(l,y+.125,.14));
        }
        f.box(plinth,l-.03,r+.03,lo-.082,lo,-.044,.23);
        f.box(blade,(l+r)/2-.035,(l+r)/2+.035,lo,hi,-.032,.22);
      }else{
        slab(a,b,.53,3.28);
        slab(a,b,3.303,balcony-.34);
      }
    }
  }
  for(let i=0;i<ring.length;i++){
    const frame=wall(point(ring[i]),point(ring[(i+1)%ring.length]));
    // On the front deck the open colonnade projects ahead of the ground-floor
    // wall. The surveyed perimeter follows the upper slab and the street-facing return.
    if(i===6 || i===20 || i===22)serviceWall(frame,i!==6);
    else if(i<25 || i>34){
      frame.panel(stucco,0,frame.length,.38,balcony-.24);
      frame.panel(plinth,0,frame.length,grade,.38);
    }
    if(i<25 || i>27)frame.panel(ceiling,0,frame.length,balcony-.34,balcony);
  }
  // Span the two small wall jogs with a straight deck, beam and rail.
  const streetDeck=[ring[28],ring[25]];
  const deck=ring.filter((_,i)=>i!==26 && i!==27).map(point);
  batch.floor(ceiling,deck,balcony);
  batch.floor(ceiling,deck,balcony-.34);
  // Roof breaks follow the aerial over the existing deck. Pitches, heights
  // and eave projections are estimates from the stair and street photographs.
  const metal=solid('#708bb9',.47),membrane=solid('#98958b');
  metal.map=new THREE.TextureLoader().load(new URL('./textures/pier-17-roof-finish.webp',import.meta.url).href);
  metal.map.colorSpace=THREE.SRGBColorSpace;
  metal.map.wrapS=metal.map.wrapT=THREE.RepeatWrapping;
  metal.map.repeat.set(.14,.18);
  metal.map.anisotropy=8;
  metal.userData.groundTiling=true;
  membrane.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  membrane.map.colorSpace=THREE.SRGBColorSpace;
  membrane.map.wrapS=membrane.map.wrapT=THREE.RepeatWrapping;
  membrane.map.repeat.set(.09,.09);
  membrane.map.anisotropy=8;
  membrane.userData.groundTiling=true;
  const soffit=solid('#384657'),fascia=solid('#275483',.52);
  // The aperture in the aerial separates the L-shaped front from the
  // two rear sheds. The street return has a much shallower rake than
  // the stair elevation (BrokenSphere exterior views 1 and 3).
  const cornerX=15.7;
  const roofHeight=x=>9.38+(cornerX-x)*(x<cornerX ? .17 : .045);
  function roof(outline,height,finish=metal,fold=null){
    // Extend the sheet past the wall. Join the folded blue edge and the
    // dark underside at the same corner so the rake closes on oblique faces.
    const lip=offsetPath([outline.at(-1),...outline,outline[0]],-.32).slice(1,-1);
    const sheet=pts=>batch.floor(finish,pts.map(point),(x,z)=>{
      const dx=x-w.origin[0],dz=z-w.origin[1];
      return height(dx*w.tx+dz*w.tz,dz*w.tx-dx*w.tz);
    });
    if(fold){
      // Share the full crease so triangulation cannot flatten the fold.
      const [a,b]=fold;
      lip[a][0]=lip[b][0]=cornerX;
      sheet(lip.slice(a,b+1));
      sheet([...lip.slice(b),...lip.slice(0,a+1)]);
    }else sheet(lip);
    const at=([x,d],drop)=>p(x,height(x,d)-drop,d);
    for(let i=0;i<outline.length;i++){
      const j=(i+1)%outline.length,a=outline[i],b=outline[j],u=lip[i],v=lip[j];
      if(fold && i===fold[1]-1){
        galleryWall(wall(point(b),point(a)));
      }else if(fold && j===0){
        entranceWall();
      }else{
        batch.quad(stucco,p(a[0],balcony,a[1]),p(b[0],balcony,b[1]),at(b,.37),at(a,.37));
      }
      batch.quad(soffit,at(a,.37),at(b,.37),at(b,.22),at(a,.22));
      batch.quad(soffit,at(a,.22),at(b,.22),at(v,.22),at(u,.22));
      batch.quad(fascia,at(u,.22),at(v,.22),at(v,0),at(u,0));
      beam(batch,trim,at(u,.21),at(v,.21),.065);
    }
  }
  // The blue street elevation is set back above the cantilever.
  // Cut the three bays into the rake, leaving a continuous head at
  // the roof angle and closing both returns into the recessed glass.
  function galleryWall(f){
    const top=x=>roofHeight(cornerX+(23.85-cornerX)*x/f.length)-.37;
    const lo=balcony+.18,hi=balcony+2.16;
    const pane=glass.clone();
    pane.color.set('#154269');
    pane.reflectivity=.4;
    f.box(plinth,0,f.length,balcony,lo,-.32,0);
    batch.quad(stucco,f.point(0,hi,0),f.point(f.length,hi,0),
      f.point(f.length,top(f.length),0),f.point(0,top(0),0));
    let last=0;
    for(const center of [2.66,6.54,10.42]){
      const a=center-.94,b=center+.94;
      f.box(stucco,last,a,lo,hi,-.33,0);
      f.box(shadedWall,a,b,hi,hi+.14,-.33,-.01);
      sash(f,a,b,lo,hi,-.29,4,pane,.34);
      last=b;
    }
    f.box(stucco,last,f.length,lo,hi,-.33,0);
  }

  // The entrance photo shows three glazed pairs below the high
  // blue rake. Continue the shadow line into their recessed heads.
  function entranceWall(){
    const head=balcony+2.12,depth=-11.85;
    const left=-3.30;
    const top=x=>p(x,roofHeight(x)-.37,depth);
    batch.quad(stucco,p(left,head,depth),p(cornerX,head,depth),top(cornerX),top(left));
    const fill=(a,b)=>w.box(stucco,a,b,balcony,head,depth-.34,depth);
    let last=left;
    for(const [a,b] of [[3.3,4.7],[6.8,8.25],[12.8,14.2]]){
      fill(last,a);
      w.box(shadedWall,a,b,head,head+.12,depth-.34,depth-.01);
      w.box(trim,a,b,balcony,head,depth-.35,depth-.28);
      const mid=(a+b)/2;
      for(const [l,r] of [[a,mid],[mid,b]]){
        w.panel(glass,l+.06,r-.06,balcony+.14,head-.10,depth-.26);
        w.box(blue,l,l+.06,balcony,head,depth-.28,depth-.17);
      }
      w.box(blue,b-.06,b,balcony,head,depth-.28,depth-.17);
      w.box(plinth,a,b,balcony,balcony+.06,depth-.28,depth);
      last=b;
    }
    fill(last,cornerX);
  }

  // Trace the low roof around the equipment yard, leaving the jogs
  // in the outer shell as individual shoulders. The long, straight
  // curb on the marina side stands in from the edge of the deck.
  const plantTop=8.47;
  const plant=[[-45.24,-31.24],[-39.12,-41.84],[-6.3,-42.35],[2.2,-40.5],
    [11.68,-36.0],[22.86,-27.28],[15.2,-16.2],[-14,-15],[-29,-24]];
  roof(plant,()=>plantTop,membrane);
  // Carry the two projected service rooms above the old deck without
  // extending any ground wall or changing its footprint.
  for(const [first,last,h] of [[8,11,7.12],[15,20,7.53]]){
    const room=ring.slice(first,last+1);
    const close=offsetPath([room[0],room.at(-1)],1.76);
    const outline=[...room,...close.reverse()];
    batch.floor(membrane,outline.map(point),h);
    for(let i=0;i<outline.length;i++){
      const f=wall(point(outline[i]),point(outline[(i+1)%outline.length]));
      f.panel(shadedWall,0,f.length,balcony,h-.24);
      f.box(ceiling,0,f.length,h-.24,h,-.07,.18);
      f.box(soffit,0,f.length,h-.27,h-.24,-.02,.16);
    }
  }
  const frontRoof=[[-3.30,-11.85],[-3.30,-21.85],[4.05,-22.1],[9.4,-18.75],
    [cornerX,-29.5],[23.85,-24.0],[cornerX,-11.85]];
  roof(frontRoof,roofHeight,metal,[4,6]);
  // Clip the raised seams at the actual roof perimeter. Each run
  // changes pitch at the hip and stops at the open service court.
  for(let d=-12.15;d>-29.5;d-=.79){
    const cuts=[];
    for(let i=0;i<frontRoof.length;i++){
      const [x,a]=frontRoof[i],[z,b]=frontRoof[(i+1)%frontRoof.length];
      if((d<a)!==(d<b))cuts.push(x+(z-x)*(d-a)/(b-a));
    }
    cuts.sort((a,b)=>a-b);
    const rib=x=>p(x,roofHeight(x)+.014,d);
    for(let i=1;i<cuts.length;i+=2){
      const a=cuts[i-1],b=cuts[i];
      if(a<cornerX)beam(batch,fascia,rib(a),rib(Math.min(b,cornerX)),.042);
      if(b>cornerX)beam(batch,fascia,rib(Math.max(a,cornerX)),rib(b),.042);
    }
  }

  // In the aligned aerial both rear roofs run obliquely across the
  // building. Pitch across each local span, not along the street axis.
  // The step between the two sheets faces the exposed plant court.
  function rake(a,b,width,low,rise){
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=(a[1]-b[1])/length,nd=(b[0]-a[0])/length;
    const along=(u,v)=>[a[0]+(b[0]-a[0])*u+nx*v,a[1]+(b[1]-a[1])*u+nd*v];
    const height=(x,d)=>low+rise*((x-a[0])*nx+(d-a[1])*nd)/width;
    roof([a,b,along(1,width),along(0,width)],height);
    const surface=(u,v)=>{
      const [x,d]=along(u,v);
      return p(x,height(x,d)+.012,d);
    };
    const ribs=Math.round(length/.82);
    for(let i=0;i<=ribs;i++)beam(batch,fascia,surface(i/ribs,0),surface(i/ribs,width),.043);
    beam(batch,fascia,surface(0,width),surface(1,width),.15);
  }
  rake([-4.50,-41.35],[.12,-37.65],10.34,9.41,1.02);
  rake([.68,-37.20],[7.75,-31.54],10.34,9.53,1.31);
  rake([-46.0,-31.30],[-38.24,-42.83],7.25,9.21,1.08);

  // Two ranks of silver housings sit down in the notch between
  // the rakes. Preserve an open strip of membrane along the valley.
  const plantWall=wall(point([3.8,-25.73]),point([11.95,-19.22]));
  for(const u of [1.32,3.86,6.4]){
    for(const d of [-1.51,1.22]){
      const top=plantTop+(d>0?1.13:1.54);
      plantWall.box(soffit,u-1,u+1,plantTop,top,d-1,d+1);
      plantWall.box(ceiling,u-1.04,u+1.04,plantTop+.24,top,d-.98,d+.98);
      plantWall.box(silver,u-1.08,u+1.08,top,top+.105,d-1.04,d+1.04);
      const [x,,z]=plantWall.point(u,top,d);
      turned(batch,soffit,x,z,[[top+.11,.61],[top+.21,.61],[top+.21,0]],16);
    }
  }

  // Paired gables show above the awning in the view from the plaza.
  function gable(left,right,front,back,eaves,ridge){
    const mid=(left+right)/2;
    for(const [x,edge] of [[left,left-.26],[right,right+.26]]){
      for(const d of [front,back]){
        batch.quad(stucco,p(x,balcony,d),p(mid,balcony,d),p(mid,ridge-.20,d),p(x,eaves-.20,d));
        batch.quad(fascia,p(edge,eaves-.20,d),p(mid,ridge-.20,d),p(mid,ridge,d),p(edge,eaves,d));
      }
      const sheet=(mat,a,b,high,low)=>batch.quad(mat,p(a,high,front),p(a,high,back),p(b,low,back),p(b,low,front));
      sheet(metal,mid,edge,ridge,eaves);
      sheet(fascia,edge,edge,eaves,eaves-.20);
      sheet(soffit,edge,x,eaves-.20,eaves-.20);
      sheet(stucco,x,x,eaves-.20,balcony);
    }
  }
  gable(-16.2,-3.32,-14.35,-26.8,9.63,11.47);
  gable(-28.7,-16.24,-20.30,-33.8,9.23,10.68);

  // The extractor rises above the high rake even from the foot of the stair.
  const [ventX,,ventZ]=p(1.6,0,-14.2),roofY=roofHeight(1.6);
  turned(batch,fascia,ventX,ventZ,[[roofY-.14,.63],[roofY+.86,.63],[roofY+.89,.69],
    [roofY+.96,.69],[roofY+1.00,.36],[roofY+1.36,.36],[roofY+1.39,.04]],20);
  for(const x of [1.15,5.94,10.72])w.panel(joint,x,x+.018,balcony,roofHeight(x)-.38,-11.834);
  for(const y of [7.82,10.02]){
    const end=Math.min(cornerX,cornerX+(9.38-y-.4)/.17);
    w.panel(joint,-3.3,end,y,y+.019,-11.834);
  }
  for(const [x,y] of [[-2.1,10.46],[-.65,8.34],[13.0,8.76]]){
    w.box(ceiling,x-.43,x+.43,y-.30,y+.30,-11.82,-11.75);
    for(let k=0;k<5;k++)w.box(trim,x-.35,x+.35,y-.20+k*.092,y-.17+k*.092,-11.74,-11.71);
  }
  // Use wall height (the batch V coordinate) for a soft falloff below
  // the cantilever. No light or shadow plane across the walk.
  const underDeck=stucco.clone();
  const levels=[210,250,255,255,255,255,255,255,238,208,182,158,143,121,98,61];
  const occlusion=new THREE.DataTexture(Uint8Array.from(levels),1,levels.length,THREE.RedFormat);
  occlusion.minFilter=occlusion.magFilter=THREE.LinearFilter;
  occlusion.repeat.set(1,1/(balcony-.49));
  occlusion.needsUpdate=true;
  underDeck.aoMap=occlusion;
  underDeck.color.set('#ccc9cb');
  underDeck.emissive.set('#28272b');
  const arcade=underDeck.clone();
  arcade.color.set('#a6a6ab');

  // The stair elevation shows an open arcade under the landing. Set
  // the lower doors and high windows inside the plaster and tile returns.
  const darkGlass=solid('#294451',.30);
  const tile=solid('#ffffff',.38);
  const sample=document.createElement('canvas');
  sample.width=sample.height=128;
  const glaze=sample.getContext('2d');
  glaze.fillStyle='#70818a';glaze.fillRect(0,0,128,128);
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    glaze.fillStyle=['#174260','#1a4965','#214d68'][(i+2*j)%3];
    glaze.fillRect(i*32,j*32,31,31);
  }
  tile.map=new THREE.CanvasTexture(sample);
  tile.map.colorSpace=THREE.SRGBColorSpace;
  tile.map.wrapS=tile.map.wrapT=THREE.RepeatWrapping;
  tile.map.repeat.setScalar(1/.8);
  tile.map.anisotropy=4;
  tile.userData.wallTiling=true;tile.userData.wallBasis=[w.tx,w.tz];
  const arcadeGlass=glass.clone();
  arcadeGlass.color.set('#174261');
  const liftMetal=solid('#818c97',.38);
  function doors(f,a,b,base,depth,count,lift=false){
    const top=base+2.24;
    f.box(trim,a,b,base,top,depth-.08,depth);
    for(let j=0;j<count;j++){
      const l=a+j*(b-a)/count,r=l+(b-a)/count;
      f.panel(lift?liftMetal:arcadeGlass,l+.05,r-.05,base+.12,top-.085,depth+.012);
      if(!lift){
        const u=j===1?l+.14:r-.14;
        f.box(silver,u-.018,u+.018,base+.84,base+1.28,depth+.01,depth+.072);
      }
    }
    f.box(plinth,a,b,base,base+.048,depth,depth+.26);
  }
  const lower=wall(point([-14.25,-11.82]),point([-6.20,-11.82]));
  const returnWall=wall(point([-23.55,-11.64]),point([-14.25,-11.82]));
  for(const f of [lower,returnWall]){
    const n=f.length;
    const block=(a,b,lo,hi,m=arcade)=>f.box(m,a,b,lo,hi,-.34,0);
    const dado=(a,b)=>{
      block(a,b,grade,.22,plinth);
      block(a,b,.22,1.72,tile);
      block(a,b,1.72,2.305);
    };
    const entries=f===lower?[[.62,2.48],[5.18,6.24]]:[[2.35,4.43]];
    let edge=0;
    for(const [a,b] of entries){
      dado(edge,a);
      doors(f,a,b,grade,-.26,b-a>1.2?2:1);
      edge=b;
    }
    dado(edge,n);
    block(0,n,2.305,3.49);
    const lights=f===lower?[[.75,1.84],[2.21,3.30],[3.67,4.76],[5.13,6.22]]:[[1.37,4.38],[4.76,7.77]];
    edge=0;
    for(const [a,b] of lights){
      block(edge,a,3.49,4.63);
      sash(f,a,b,3.49,4.63,-.29,f===lower?2:5,arcadeGlass,.34);
      edge=b;
    }
    block(edge,n,3.49,4.63);
    block(0,n,4.63,balcony-.34);
  }
  // Drop beams define the two post lines and turn toward the service wing.
  const cast=ceiling.clone();
  cast.color.set('#979690');
  w.box(cast,-14.23,-6.21,4.91,5.31,-6.61,-6.09);
  for(const x of [-13.98,-12.5,-10.05,-7.6,-6.42])
    w.box(cast,x-.16,x+.16,4.97,5.32,-11.82,-5.62);
  for(const [x,d] of posts){
    const [a,,b]=p(x,grade,d);
    turned(batch,ceiling,a,b,[[grade,.34],[.24,.34],[.29,.30],[4.70,.30],[4.87,.42],[5.03,.42]],24);
  }
  // Close the cheek between the arcade and the forward mural wall.
  w.box(arcade,-6.42,-6.20,grade,balcony-.34,-11.83,-10.38);
  w.box(cast,2.08,12.84,4.96,5.31,-9.42,-8.86);
  w.box(ceiling,2.08,12.55,5.04,balcony-.31,-8.89,-8.79);
  // The blue shed awning runs up to the high wall, with the west end
  // receding around the balcony. Heights and projection are photo estimates.
  const awning=solid('#2868ac'),awningSeat=solid('#67869e'),bracket=solid('#455663');
  const canopySections=[
    {x:-20.4,d:-16.15,high:9.53},{x:-13.35,d:-11.87,high:9.73},
    {x:-3.32,d:-11.87,high:10.06},
  ];
  // A single mitred hem follows the turn above the balcony. Two
  // independent rectangular awnings left a visible wedge of sky here.
  const hem=offsetPath(canopySections.map(({x,d})=>[x,d]),2.54);
  for(let i=1;i<canopySections.length;i++){
    const a=canopySections[i-1],b=canopySections[i];
    const span=wall(point([a.x,a.d]),point([b.x,b.d]));
    const at=(j,drop,out=false)=>{
      const {x,d,high}=canopySections[j];
      const [u,v]=out?hem[j]:[x,d];
      return p(u,high-drop,v);
    };
    const fold=(mat,y0,y1,out0=false,out1=false)=>batch.quad(mat,
      at(i-1,y0,out0),at(i,y0,out0),at(i,y1,out1),at(i-1,y1,out1));
    // Wrap the recessed glazing around the change of plane. Keep
    // thresholds behind the upper landing and braces above head height.
    const head=balcony+2.24;
    const openings=i===1?[[.58,3.92],[4.17,span.length-.46]]:
      [[.19,1.37],[3.15,4.85,true],[6.20,8.52]];
    let edge=0;
    for(const [l,r,lift] of openings){
      span.box(shadedWall,edge,l,balcony,head,-.39,0);
      if(i===1)sash(span,l,r,balcony,head,-.35,5,arcadeGlass,.37);
      else doors(span,l,r,balcony,-.31,r-l<1.3?1:2,lift);
      edge=r;
    }
    span.box(shadedWall,edge,span.length,balcony,head,-.39,0);
    span.box(cast,0,span.length,head,head+.18,-.39,.03);
    batch.quad(shadedWall,span.point(0,head+.18,0),span.point(span.length,head+.18,0),
      at(i,-.06),at(i-1,-.06));
    fold(awning,.22,.94,false,true);
    fold(awning,.94,1.49,true,true);
    fold(awningSeat,1.49,.38,true,false);
    for(const j of [i-1,i]){
      if(j===0 || j===canopySections.length-1)
        batch.quad(awning,at(j,.22),at(j,.94,true),at(j,1.49,true),at(j,.38));
    }
    const rear=j=>{
      const {x,d,high}=canopySections[j];
      return p(x,high-.3,d-4.1);
    };
    batch.quad(metal,at(i-1,-.06),at(i,-.06),rear(i),rear(i-1));
    beam(batch,trim,at(i-1,-.06),at(i,-.06),.09);
    beam(batch,awningSeat,at(i-1,1.49,true),at(i,1.49,true),.045);
    const bays=Math.ceil(span.length/2.15),left=at(i-1,1.49,true),right=at(i,1.49,true);
    for(let j=0;j<bays;j++){
      const t=(j+.5)/bays;
      const end=left.map((v,k)=>v+(right[k]-v)*t);
      const u=t*span.length,h=a.high+(b.high-a.high)*t;
      span.box(bracket,u-.08,u+.08,h-1.62,h-.37,-.02,.09);
      beam(batch,bracket,span.point(u,h-1.52,.06),end,.085);
      beam(batch,awningSeat,span.point(u,h-.39,.06),end,.096);
    }
  }
  const mural=new URL('./textures/aquarium-whale-mural.webp',import.meta.url).href;
  const jelly=new URL('./textures/aquarium-jelly-windows.webp',import.meta.url).href;
  graphic(parent,w,mural,-5.40,2.04,2.60,6.63,-8.70);
  // The jelly panels stand in front of the recessed lower wall, leaving
  // the service glazing visible above them under the cantilever.
  w.box(underDeck,-6.21,12.5,grade,balcony-.34,-10.53,-10.37);
  w.box(trim,2.12,12.53,grade,.18,-10.4,-8.73);
  w.box(trim,2.12,12.53,3.06,3.13,-10.4,-8.72);
  w.box(trim,12.46,12.53,grade,3.08,-10.4,-8.72);
  sash(w,2.41,4.32,3.3,4.69,-10.37,3);
  sash(w,8.84,11.38,3.17,5.17,-10.37,4);
  // The graphic is printed continuously behind the blue sash. Preserve
  // some daylight on the amber bells even under the balcony soffit.
  const print=graphic(parent,w,jelly,2.16,12.50,.22,3.04,-8.75);
  print.material.emissiveMap=print.material.map;
  print.material.emissive.set('#c7d7e6');
  print.material.emissiveIntensity=.36;
  print.material.roughness=.39;
  for(let a=2.16;a<=12.51;a+=1.715)w.box(trim,a-.041,a+.041,.16,3.1,-8.78,-8.68);
  for(const h of [.18,1.35,2.38,3.06]){
    w.box(trim,2.12,12.54,h,h+.067,-8.77,-8.64);
    w.box(darkGlass,2.16,12.50,h-.011,h,-8.75,-8.68);
  }
  w.box(cast,-14,-6.16,balcony-.43,balcony-.33,-11.82,-5.56);
  w.box(ceiling,-14,-6.16,balcony-.53,balcony-.005,-5.88,-5.55);
  w.box(trim,-14,-6.16,balcony-.055,balcony+.018,-5.58,-5.51);

  function rail(a,b,height=1.04){
    const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.145));
    for(let i=0;i<=n;i++){
      const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t,d=a[2]+(b[2]-a[2])*t;
      line(blue,[x,y,d],[x,y+height,d],i%7===0?.049:.022);
    }
    line(blue,[a[0],a[1]+.12,a[2]],[b[0],b[1]+.12,b[2]],.043);
    cap([a[0],a[1]+height,a[2]],[b[0],b[1]+height,b[2]]);
  }
  for(const [a,b] of [[-14,-6.23],[1.92,13.7]]){
    const edge=a>0?-8.76:-5.54;
    rail([a,balcony,edge],[b,balcony,edge]);
  }
  // A short level section breaks the upper flight. The blue stringers
  // remain visible below its exposed pale concrete treads and landing.
  w.box(ceiling,-4.11,-3.19,halfLanding-.23,halfLanding,-8.78,-5.58);
  w.box(ceiling,-1.45,1.90,landing-.24,landing,-8.80,-5.34);
  rail([-1.38,landing,-5.58],[-1.875,landing,-5.40]);
  rail([1.88,landing,-5.40],[1.88,landing,-8.78]);
  for(const depth of [-8.78,-5.58]){
    rail([-4.11,halfLanding,depth],[-3.19,halfLanding,depth]);
    line(blue,[-4.11,halfLanding-.25,depth],[-3.19,halfLanding-.25,depth],.135);
  }
  // Paired steel stringers follow both upper flights and carry through the
  // level landing. Flange, web and bearing dimensions are photo estimates.
  const upper=flights.filter(f=>f.suspended);
  const joints=upper.flatMap(f=>[[f.start[0],f.base],[f.end[0],f.top]]);
  joints.unshift([joints[0][0]+.22,joints[0][1]]);
  joints.push([joints.at(-1)[0]-.22,joints.at(-1)[1]]);
  const flange=.11,web=.049;
  const section=[[-flange,-.135],[flange,-.135],[flange,-.159],[web,-.159],[web,-.377],
    [flange,-.377],[flange,-.402],[-flange,-.402],[-flange,-.377],[-web,-.377],[-web,-.159],[-flange,-.159]];
  for(const side of [-1,1]){
    const depth=upper[0].start[1]+side*upper[0].width*.35;
    let previous;
    for(const [i,[x,h]] of joints.entries()){
      const ring=section.map(([offset,y])=>p(x,h+y,depth+offset));
      if(previous){
        for(let j=0;j<ring.length;j++){
          const k=(j+1)%ring.length;
          batch.quad(blue,previous[j],previous[k],ring[k],ring[j]);
        }
      }
      if(i===0 || i===joints.length-1){
        for(const [a,b,c,d] of [[0,1,2,11],[10,3,4,9],[8,5,6,7]])batch.quad(blue,ring[a],ring[b],ring[c],ring[d]);
      }
      previous=ring;
    }
  }
  for(const {start,end,count,width,base,top,suspended} of flights){
    const [x,d]=start,dx=end[0]-x,dd=end[1]-d,len=Math.hypot(dx,dd);
    const nx=-dd/len,nz=dx/len;
    const edge=(t,side)=>[x+dx*t+side*nx*width/2,d+dd*t+side*nz*width/2];
    for(let i=0;i<count;i++){
      const lo=base+(top-base)*i/count,hi=base+(top-base)*(i+1)/count;
      const near=i/count,far=(i+1)/count,A=edge(near,-1),B=edge(near,1);
      floor([A,B,edge(far,1),edge(far,-1)],hi,tread);
      const v=(q,y)=>p(q[0],y,q[1]);
      const lip=.026/len,frontLeft=edge(near-lip,-1),frontRight=edge(near-lip,1);
      batch.quad(nosing,v(A,hi),v(B,hi),v(frontRight,hi-.010),v(frontLeft,hi-.010));
      batch.quad(plinth,v(frontLeft,hi-.010),v(frontRight,hi-.010),v(frontRight,hi-.044),v(frontLeft,hi-.044));
      batch.quad(ceiling,v(frontLeft,hi-.044),v(frontRight,hi-.044),v(B,hi-.044),v(A,hi-.044));
      // The upper flights are individual precast treads. Their back and
      // underside are visible from the plaza between the two steel stringers.
      const bottom=suspended?hi-.13:lo;
      batch.quad(plinth,v(A,bottom),v(B,bottom),v(B,hi-.044),v(A,hi-.044));
      for(const side of [-1,1]){
        const nearPt=edge(near,side),farPt=edge(far,side),sideBase=suspended?bottom:base-.10;
        batch.quad(plinth,v(nearPt,sideBase),v(farPt,sideBase),v(farPt,hi),v(nearPt,hi));
        const lipPt=edge(near-lip,side);
        batch.quad(plinth,v(nearPt,hi),v(lipPt,hi-.010),v(lipPt,hi-.044),v(nearPt,hi-.044));
      }
      if(suspended){
        const C=edge(far,1),D=edge(far,-1);
        batch.quad(plinth,v(C,bottom),v(D,bottom),v(D,hi),v(C,hi));
        batch.quad(ceiling,v(A,bottom),v(D,bottom),v(C,bottom),v(B,bottom));
        for(const side of [-.70,.70]){
          // Folded steel seats carry the horizontal tread onto the sloping web.
          const a=edge(near,side-.055),b=edge(near,side+.055);
          const c=edge(far,side+.055),d=edge(far,side-.055);
          const low=lo-.135;
          batch.quad(blue,v(a,low),v(a,bottom),v(d,bottom),v(d,hi-.135));
          batch.quad(blue,v(b,low),v(b,bottom),v(c,bottom),v(c,hi-.135));
          batch.quad(blue,v(a,low),v(b,low),v(b,bottom),v(a,bottom));
        }
      }
    }
    for(const side of [-1,1]){
      const a=edge(0,side),b=edge(1,side);
      if(suspended){
        rail([a[0],base,a[1]],[b[0],top,b[1]]);
      }else{
        stairRail(a,b,base,top,count,count===15);
      }
    }
    if(count===15)stairRail(start,end,base,top,count,false,true);
  }

  // A tubular return extends on the level past each slope. The outside
  // rails of the main flight also have varnished timber caps and blue infill.
  function stairRail(a,b,base,top,countForRail,timber,centre=false){
    const run=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const along=(t,h)=>[a[0]+t*(b[0]-a[0]),h,a[1]+t*(b[1]-a[1])];
    const overhang=railReturn/run;
    const heights=[base,top];
    const metal=timber?blue:silver;
    if(timber){
      cap(along(-.035/run,base+.972),along(1+.035/run,top+.972));
      line(blue,along(0,base+.912),along(1,top+.912),.043);
    }else{
      const path=[along(-overhang,base+.94),along(-.028/run,base+.94),along(.028/run,base+.95),
        along(1-.028/run,top+.93),along(1+.028/run,top+.94),along(1+overhang,top+.94)];
      railSweep(batch,silver,path.map(q=>p(...q)),gripProfile);
    }
    for(const end of [0,1]){
      const dir=end===0?-1:1,h=heights[end]+(timber?.90:.94),t=end+dir*overhang;
      if(centre){
        const q=along(t,heights[end]);
        const height=end===0?entry:landing;
        const [x,,z]=p(...q);
        turned(batch,blue,x,z,[[height,.056],[height+.018,.056],[height+.024,.025],[h,.025]],12);
      }else{
        const path=[];
        if(timber)path.push(along(end,h));
        path.push(along(t,h));
        for(let i=1;i<=6;i++){
          const angle=Math.PI*i/6;
          path.push(along(t+dir*.085*Math.sin(angle)/run,h-.085*(1-Math.cos(angle))));
        }
        path.push(along(end,h-.17));
        railSweep(batch,metal,path.map(q=>p(...q)),gripProfile);
      }
    }
    const bays=Math.ceil(run/1.38);
    for(let i=0;i<=bays;i++){
      if(centre && (i===0 || i===bays))continue;
      const t=i/bays,h=base+t*(top-base);
      const [x,,z]=p(...along(t,h));
      const step=Math.min(1,(Math.floor(t*countForRail)+1)/countForRail);
      const foot=base+step*(top-base);
      turned(batch,blue,x,z,[[foot,.057],[foot+.017,.057],[foot+.023,.024],[h+.94,.024]],12);
    }
    if(timber){
      line(blue,along(0,base+.18),along(1,top+.18),.044);
      const pickets=Math.ceil(run/.15);
      for(let i=1;i<pickets;i++){
        const t=i/pickets,h=base+t*(top-base);
        line(blue,along(t,h+.18),along(t,h+.91),.025);
      }
    }
  }
  for(const {ring,height} of landings)floor(ring,height,tread);

  const side=wall(...streetDeck.map(point)),span=side.length;
  const back=-1.52,start=2.6;
  // The concrete edge reads as one deep cantilever from the street.
  side.box(ceiling,0,span,balcony-.54,balcony-.005,-.33,0);
  side.box(ceiling,0,span,balcony-.49,balcony-.35,back,-.32);
  side.panel(plinth,0,span,balcony-.07,balcony,.012);
  side.box(soffit,0,span,balcony-.52,balcony-.49,-.39,-.32);
  const [cx,,cz]=side.point(start,grade,back);
  const corner=wall(point([12.5,-10.37]),[cx,cz]);
  const intake=(a,b,lo,hi)=>corner.box(underDeck,a,b,lo,hi,-.34,0);
  const l=.52,r=corner.length-.52;
  intake(0,l,grade,balcony-.34);
  intake(r,corner.length,grade,balcony-.34);
  intake(l,r,grade,.42);
  intake(l,r,1.75,balcony-.34);
  corner.panel(slot,l,r,.42,1.75,-.28);
  for(let j=0;j<9;j++){
    const y=.42+j*1.33/9;
    batch.quad(blade,corner.point(l,y,-.03),corner.point(r,y,-.03),
      corner.point(r,y+.125,-.22),corner.point(l,y+.125,-.22));
  }
  corner.box(cast,l,r,.34,.42,-.30,.05);
  corner.box(cast,0,corner.length,4.98,5.31,-.03,.28);
  // Build masonry around the five openings, leaving room for the
  // recessed steel sash. The two upper lights stop short of the return.
  const face=back+.30;
  const pier=(a,b,lo,hi)=>side.box(underDeck,a,b,lo,hi,back-.08,face);
  const storefront=glass.clone();
  storefront.color.set('#143955');
  storefront.reflectivity=.42;
  const pitch=(span-start-.80)/3;
  const bay=i=>start+.32+i*pitch;
  pier(start,bay(0),grade,balcony-.49);
  const enamel=solid('#2875a9',.43);
  const doorWidth=.88;
  const mid=(bay(1)+bay(2)-.49)/2;
  pier(bay(0),mid-doorWidth,grade,.18);
  pier(mid+doorWidth,span,grade,.18);
  pier(bay(0),span,2.48,3.66);
  pier(bay(0),span,4.64,balcony-.49);
  for(let i=0;i<3;i++){
    const a=bay(i),b=bay(i+1)-.49,end=i===2?span:bay(i+1);
    pier(b,end,.18,2.48);
    if(i===1){
      sash(side,a,mid-doorWidth,.18,2.48,back-.04,2,storefront,.41,enamel);
      sash(side,mid+doorWidth,b,.18,2.48,back-.04,2,storefront,.41,enamel);
      doors(side,mid-doorWidth,mid+doorWidth,grade,back+.02,2);
      side.box(enamel,mid-doorWidth,mid+doorWidth,2.305,2.48,back,face);
    }else sash(side,a,b,.18,2.48,back-.04,6,storefront,.41,enamel);
    side.box(cast,a,b,2.43,2.48,back+.09,face+.025);
    side.box(cast,b-.04,end,4.91,balcony-.47,face,-.33);
    if(i<2){
      pier(b,end,3.66,4.64);
      sash(side,a,b,3.66,4.64,back-.04,9,storefront,.41,enamel);
    }else pier(a,end,3.66,4.64);
  }
  side.box(stucco,span-.04,span+.04,grade,balcony-.34,back-.16,.01);
  side.panel(soffit,start,span,4.78,balcony-.49,face+.008);
  rail([13.7,balcony,-8.76],[ring[29][0],balcony,ring[29][1]]);
  const railLine=[ring[29],...streetDeck];
  for(let i=1;i<railLine.length;i++){
    const [x,d]=railLine[i-1],[u,v]=railLine[i];
    rail([x,balcony,d],[u,balcony,v]);
  }
  function sash(f,a,b,lo,hi,depth,cols,pane=glass,sill=.16,frame=blue){
    f.box(frame,a,b,lo,hi,depth,depth+.075);
    f.panel(pane,a+.06,b-.06,lo+.06,hi-.06,depth+.081);
    for(let j=1;j<cols;j++){
      const u=a+j*(b-a)/cols;
      f.box(frame,u-.024,u+.024,lo,hi,depth+.083,depth+.145);
    }
    const rows=hi-lo>2.2 ? 3 : 2;
    for(let j=1;j<rows;j++){
      const bar=lo+(hi-lo)*j/rows;
      f.box(frame,a,b,bar-.027,bar+.027,depth+.083,depth+.145);
    }
    f.box(ceiling,a-.04,b+.04,lo-.07,lo,depth,depth+sill);
  }
  // Deep louvred openings in the blank end bay under the overhang.
  for(const u of [bay(2)+.48,span-1.10]){
    side.box(ceiling,u,u+.67,3.95,4.63,face,face+.04);
    for(let i=0;i<6;i++)side.box(soffit,u+.05,u+.62,4+i*.098,4.068+i*.098,face+.04,face+.11);
  }
  const lamp=solid('#305b70'),opal=solid('#e3ddbd',.55);
  const [lx,,lz]=p(4.38,grade,-4.3);
  turned(batch,lamp,lx,lz,[[grade,.135],[.33,.116],[.43,.082],[5.93,.059],[6.04,.13]],16);
  const ferrule=solid('#b49a68',.45);
  turned(batch,ferrule,lx,lz,[[5.97,.096],[6.00,.137],[6.04,.134],[6.075,.103]],16);
  turned(batch,opal,lx,lz,[[6.065,.102],[6.13,.155],[6.33,.20],[6.47,.172],[6.53,.127],[6.57,.075]],20);
  turned(batch,ferrule,lx,lz,[[6.55,.100],[6.58,.077],[6.61,.044],[6.68,.029],[6.72,.008]],12);
  const banner=solid('#14739b');
  w.box(banner,2.60,3.90,3.56,5.68,-8.72,-8.64);
  for(const x of [2.72,3.78])line(trim,[x,5.68,-8.68],[x,balcony+.36,-8.76],.035);
  graphic(parent,w,new URL('./textures/aquarium-entry-banner.webp',import.meta.url).href,
    2.60,3.90,3.56,5.68,-8.633);
  for(const y of [3.56,5.68])w.box(silver,2.58,3.92,y-.014,y+.014,-8.72,-8.635);
  const sign=entranceStandX;
  w.box(silver,sign-.42,sign+.42,entry+.25,entry+1.83,.65,.72);
  w.box(banner,sign-.37,sign+.37,entry+.32,entry+1.76,.716,.733);
  for(const x of [sign-.37,sign+.37]){
    line(silver,[x,entry,.67],[x,entry+.32,.67],.033);
    line(silver,[x,entry,.26],[x,entry+1.64,.67],.033);
  }
  graphic(parent,w,new URL('./textures/aquarium-entry-stand.webp',import.meta.url).href,
    sign-.37,sign+.37,entry+.32,entry+1.76,.739);
  for(const u of [sign-.37,sign+.37]){
    w.box(silver,u-.035,u+.035,entry,entry+.029,.22,.77);
    w.box(trim,u-.027,u+.027,entry+1.59,entry+1.63,.56,.745);
  }
  // Painted steel flagpoles and fabric in shallow folds along the balcony.
  const flagX=-2.74;
  line(silver,[flagX,balcony,-10.82],[flagX,17.85,-10.82],.069);
  const red=solid('#ac4047'),navy=solid('#213e65');
  for(let stripe=0;stripe<13;stripe++)for(let i=0;i<8;i++){
    const fp=(j,k)=>p(flagX+j*.19,17.74-k*.071-j*.043,-10.82+Math.sin(j*.99)*.11);
    batch.quad(stripe<7 && i<3?navy:stripe%2?white:red,fp(i,stripe),fp(i+1,stripe),fp(i+1,stripe+1),fp(i,stripe+1));
  }
  // Plaza flags hang in long folds with only the fly edge catching the breeze.
  for(const [i,x] of [-16.1,-11.96,-6.18,6.83,13.0].entries()){
    const d=x>0?-8.83:x< -14?-7.1:-5.65,h=balcony+5.42+(i===2?.61:0);
    line(silver,[x,balcony-.15,d],[x,h,d],.062);
    const cloth=i===3?solid('#c2dbe1'):white;
    const flagPoint=(u,v)=>p(x+u*(.16+.25*Math.sin(v*2.8))+.10*v,
      h-.10-.28*u-(1.60+.63*u)*v,d+.18*u*Math.sin(v*5+i)+.095*Math.sin(u*7-v*2));
    for(let row=0;row<6;row++)for(let col=0;col<4;col++){
      const u=col/4,v=row/6;
      batch.quad(cloth,flagPoint(u,v),flagPoint(u+.25,v),flagPoint(u+.25,v+1/6),flagPoint(u,v+1/6));
    }
  }
}
