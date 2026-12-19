// Pier 7 in local metres. © OpenStreetMap contributors, pier 23605169, path 91913156
// and bench survey nodes. Railing, deck and fittings follow Mike Peel’s 2015 photographs.
import * as THREE from 'three';
import { uprightReflection } from './WaterfrontReflections.js';
import { pierCoordinates, pierPoint as xy } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, parkBench, turned } from './WaterfrontFixtures.js';

const surveyedDeck=[
  [-241.91,14.77],[-241.96,16.8],[-242.04,20.23],[-242.24,24.36],[-242.46,25.03],
  [-242.86,25.57],[-243.34,25.99],[-243.82,26.42],[-244.48,26.71],[-245.1,26.81],
  [-246.32,26.8],[-246.52,121.13],[-245.29,123.38],[-244.38,123.43],[-241.87,127.72],
  [-241.83,138.68],[-244.42,143.11],[-245.34,143.15],[-246.5,145.19],[-246.55,256.29],
  [-244.32,256.27],[-241.73,260.67],[-236.86,260.7],[-236.72,267.52],[-244.48,271.97],
  [-256.25,271.97],[-263.73,267.64],[-263.76,260.73],[-258.89,260.76],[-256.1,256.37],
  [-253.98,256.43],[-254.02,145.21],[-255.17,143.08],[-256.19,143.11],[-258.6,138.84],
  [-258.49,127.6],[-256.15,123.43],[-255.13,123.41],[-253.97,121.37],[-253.95,26.91],
  [-256.33,26.6],[-256.89,26.3],[-257.49,25.69],[-257.78,25.03],[-257.98,24.39],
  [-258.2,19.78],[-262.65,19.73],[-262.69,14.65],[-250.74,14.78]
];
const benches=[
  [-244.42,268.63],[-255.84,269.0],[-255.93,265.94],[-256.08,263.27],[-244.93,266.31],
  [-245.18,263.63],[-252.64,251.59],[-248.03,251.87],[-252.59,248.35],[-247.94,248.44],
  [-252.24,228.01],[-247.7,228.19],[-252.61,224.3],[-247.88,224.5],[-252.56,219.84],
  [-247.76,220.26],[-252.51,211.93],[-247.81,217.01],[-252.46,208.09],[-247.68,212.16],
  [-247.89,208.67],[-252.64,185.53],[-247.69,185.67],[-252.31,182.44],[-247.74,182.42],
  [-252.37,176.34],[-248.03,176.48],[-252.43,173.69],[-247.72,173.49],[-252.24,167.33],
  [-247.72,167.6],[-252.1,164.11],[-247.38,164.42],[-253.77,139.06],[-246.01,138.78],
  [-253.8,135.71],[-246.13,135.92],[-253.8,131.55],[-246.3,131.62],[-253.8,128.61],
  [-246.1,128.71],[-252.64,84.77],[-252.69,82.12],[-248.07,84.74],[-248.03,82.11],
  [-252.63,75.84],[-252.61,72.8],[-247.94,75.73],[-247.98,72.99],[-252.66,66.6],
  [-252.66,63.66],[-247.91,66.71],[-247.88,63.57]
];

const apron=[[-233,-5.74],[-263,-5.50],[-263,19.72],[-241.96,19.8],
  [-237.70,19.76],[-237.76,21.86],[-233,21.84]];
// Landward photo from the outer platform: the timber edge steps out over
// each pale concrete cap. The surveyed line bounds these shallow projections.
// The setback, cap section and pile sizes are photographic estimates in metres.
const stations=[];
for(let v=30.45;v<=257;v+=7.70)stations.push(v);

function deckSpan(v){
  const ends=[];
  for(let i=0;i<surveyedDeck.length;i++){
    const [u0,v0]=surveyedDeck[i],[u1,v1]=surveyedDeck[(i+1)%surveyedDeck.length];
    if((v0>v)!==(v1>v))ends.push(u0+(u1-u0)*(v-v0)/(v1-v0));
  }
  return [Math.min(...ends),Math.max(...ends)];
}

const deck=surveyedDeck.flatMap((a,i)=>{
  const b=surveyedDeck[(i+1)%surveyedDeck.length],run=b[1]-a[1];
  if(Math.abs(run)<80)return [a];
  const side=Math.sign(run),along=[];
  for(const v of stations){
    if(Math.min(Math.abs(v-a[1]),Math.abs(v-b[1]))<2.8 || (v-a[1])*(v-b[1])>=0)continue;
    for(const [offset,inset] of [[-2.18,.46],[-.72,0],[.72,0],[2.18,.46]]){
      const t=(v+offset-a[1])/run;
      along.push([a[0]+t*(b[0]-a[0])-side*inset,v+offset]);
    }
  }
  return [a,...(run>0?along:along.reverse())];
});

// Only the waterside portion of each edge carries a railing. The landward flare
// overlaps the promenade, which crosses the pier mouth at v = 16.8 m.
const railEdges=[];
for(let i=0;i<deck.length;i++){
  const a=deck[i],b=deck[(i+1)%deck.length],shore=19.76;
  if(Math.max(a[1],b[1])<=shore)continue;
  const edgePoint=(p,q)=>p[1]>=shore ? p : [p[0]+(q[0]-p[0])*(shore-p[1])/(q[1]-p[1]),shore];
  railEdges.push([edgePoint(a,b),edgePoint(b,a)]);
}
const zone={id:'pier-seven',name:'Pier 7 · Fishing Pier'};
const axisAngle=Math.atan2(11,63.9);
const lampSites=stations.flatMap(v=>{
  const [a,b]=deckSpan(v);
  return [[a+.46,v],[b-.46,v]];
});
lampSites.push([-263.16,265],[-237.31,265]);

export function pierSevenZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  return u< -235 && u> -264 && v>=-5.74 && v<=272 ? zone:null;
}

export function allowPierSeven(extend,colliders){
  allowFootprint(apron.map(xy),extend,.15);
  allowFootprint(deck.map(xy),extend,.27);
  const obstacle=(site,halfU,halfV,name)=>{
    const [x,z]=xy(site),c=Math.cos(axisAngle),s=Math.sin(axisAngle);
    const dx=halfU*c+halfV*s,dz=halfU*s+halfV*c;
    colliders.push({name,minX:x-dx,maxX:x+dx,minZ:z-dz,maxZ:z+dz});
  };
  benches.forEach(p=>obstacle(p,.25,.98,'Pier 7 bench'));
  lampSites.forEach(p=>obstacle(p,.16,.16,'Pier 7 lamp'));
}

function placement([x,z],yaw=0,scaleX=1){
  return new THREE.Matrix4().makeRotationY(yaw).scale(new THREE.Vector3(scaleX,1,1)).setPosition(x,.083,z);
}

function lantern(batch,m){
  // Ref10, looking landward. A rounded concrete shoe carries a cast skirt.
  // The changing flute depth, floral bosses and cap latches are estimates.
  turned(batch,m.stone,0,0,[[0,.262],[.014,.269],[.027,.265],[.04,.25],[.116,.241],[.146,.219],[.157,.209]],28);
  turned(batch,m.iron,0,0,[[.149,.211],[.158,.221],[.177,.22],[.186,.208],[.242,.204],
    [.259,.191],[.274,.181],[.284,.19],[.304,.18],[.313,.156],[.37,.139],[.56,.116],
    [.656,.109],[.666,.139],[.681,.148],[.737,.147],[.751,.132],[.763,.098],
    [2.92,.066],[2.96,.09],[3.02,.09],[3.07,.135],[3.12,.14],[3.16,.108]],24);
  for(let i=0;i<12;i++){
    const a=2*Math.PI*i/12,at=(r,y,angle=a)=>[Math.cos(angle)*r,y,Math.sin(angle)*r];
    beam(batch,m.patina,at(.091,.78),at(.065,2.92),.013);
    // Raised flutes widen and curl out over the bottom moulding.
    const rows=[[.313,.16,.112],[.337,.154,.098],[.395,.137,.077],[.60,.119,.066],[.656,.111,.028]];
    for(let j=1;j<rows.length;j++){
      const [y,r,w]=rows[j-1],[top,rt,wt]=rows[j];
      for(const side of [-1,1]){
        batch.quad(m.patina,at(r,y,a+side*w),at(r+.009,y),at(rt+.009,top),at(rt,top,a+side*wt));
      }
    }
  }
  // Small rosettes stand proud of the collar. Low relief keeps their
  // outline legible from the deck without widening the post.
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4, c=Math.cos(a), s=Math.sin(a);
    const point=(u,h,r)=>[r*c-u*s,.711+h,r*s+u*c];
    for(let j=0;j<6;j++){
      const t=j*Math.PI/3;
      const petal=(len,w,r)=>point(len*Math.cos(t)-w*Math.sin(t),len*Math.sin(t)+w*Math.cos(t),r);
      batch.quad(m.castEdge,petal(.004,0,.149),petal(.015,.006,.154),petal(.024,0,.150),petal(.015,-.006,.154));
    }
  }
  // The daylight photograph shows a pale refractor behind smoky curved glass.
  // The front glass and the smaller inner lamp separate as the player passes.
  turned(batch,m.patina,0,0,[[3.125,.081],[3.17,.071],[3.18,.057]],16);
  turned(batch,m.bulb,0,0,[[3.17,.061],[3.22,.083],[3.35,.097],[3.43,.088],[3.46,0]],24);
  turned(batch,m.globe,0,0,[[3.12,.091],[3.16,.119],[3.22,.146],[3.32,.168],
    [3.39,.178],[3.46,.18],[3.49,.168]],32);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,at=(r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
    beam(batch,m.iron,at(.103,3.12),at(.18,3.37),.009);
    beam(batch,m.iron,at(.18,3.37),at(.18,3.5),.009);
    if(i%2===0){
      beam(batch,m.castEdge,at(.184,3.446),at(.204,3.476),.019);
      beam(batch,m.castEdge,at(.204,3.476),at(.209,3.531),.019);
      beam(batch,m.castEdge,at(.209,3.531),at(.171,3.554),.019);
    }
  }
  turned(batch,m.iron,0,0,[[3.48,.18],[3.50,.207],[3.53,.194],[3.54,.16],
    [3.56,.165],[3.585,.142],[3.615,.10],[3.638,.045],[3.675,.032],[3.693,0]],28);
}

// Pier 7, looking landward. The post is round between collars; the projecting
// head plate is square beneath the ball. Hidden fixing sizes are estimates.
function railingPost(batch, wall, paint) {
  wall.box(paint, -.071,.071, 0,.014, -.071,.071);
  turned(batch, paint, 0,0, [[.014,.066],[.031,.064],[.050,.052],
    [.795,.047],[.802,.056],[.842,.056],[.853,.047],
    [1.010,.047],[1.020,.057],[1.075,.057],[1.088,.065]], 12);
  wall.box(paint, -.071,.071, 1.084,1.100, -.071,.071);
  turned(batch, paint, 0,0, [[1.099,.061],[1.114,.055],[1.123,.036],
    [1.139,.032],[1.143,.043],[1.154,.044],[1.162,.031],[1.171,.029]], 12);
  const globe = [];
  for (let i = 0; i <= 8; i++) {
    const latitude = -1.12 + i * (Math.PI/2 + 1.12) / 8;
    globe.push([1.229 + .064*Math.sin(latitude), .061*Math.cos(latitude)]);
  }
  turned(batch, paint, 0,0, globe, 16);
}

function railingPanel(batch,w,m){
  w.box(m.patina,0,1.8,.075,.11,-.028,.028);
  w.box(m.patina,0,1.8,.806,.847,-.032,.032);
  w.box(m.patina,0,1.8,1.02,1.062,-.036,.036);
  // The rubbed handrail is crowned. Below it each lozenge has a short
  // upright through its centre in line with the long picket.
  const profile = [[-.044,1.058],[-.048,1.070],[-.043,1.080],[-.030,1.087],
    [0,1.089],[.030,1.087],[.043,1.080],[.048,1.070],[.044,1.058]];
  for (let i = 1; i < profile.length; i++) {
    const [z0,y0] = profile[i-1], [z1,y1] = profile[i];
    batch.quad(m.cap, [0,y0,z0], [1.8,y0,z0], [1.8,y1,z1], [0,y1,z1]);
  }
  for(let i=0;i<12;i++){
    const x=(i+.5)*.15,mid=.935;
    w.box(m.iron,x-.009,x+.009,.103,1.027,-.011,.011);
    for(const edge of [x-.075,x+.075]){
      beam(batch,m.patina,[edge,mid,0],[x,1.026,0],.015);
      beam(batch,m.patina,[edge,mid,0],[x,.844,0],.015);
    }
  }
}

// The deck uses world-space UVs. Bake the narrow shadows once in pier coordinates
// so they stay attached to the surveyed furniture as the player walks.
function deckShade(){
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=4096;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(canvas.width/30,0,0,-canvas.height/260,265*canvas.width/30,274*canvas.height/260);
  function stroke(a,b,thickness,gray){
    ctx.strokeStyle=gray;ctx.lineWidth=thickness;ctx.beginPath();
    ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
  }
  // In the north-rail photograph the lamp heads cast long shadows across
  // the boards toward the centre aisle. Their bearings are estimated.
  const shadow=(u,v,h)=>[u+1.08*h,v+.28*h];
  for(const [[u,v],[x,y]] of railEdges){
    stroke(shadow(u,v,1.07),shadow(x,y,1.07),.078,'#686868');
    stroke(shadow(u,v,.84),shadow(x,y,.84),.050,'#808080');
    const n=Math.max(1,Math.round(Math.hypot(x-u,y-v)/1.8))*12;
    for(let j=0;j<n;j++){
      const t=j/n,a=u+(x-u)*t,b=v+(y-v)*t;
      stroke(shadow(a,b,.04),shadow(a,b,j%12===0?1.24:.83),j%12===0?.096:.035,'#858585');
    }
  }
  ctx.lineCap='round';
  for(const [u,v] of lampSites){
    stroke([u,v],shadow(u,v,.62),.31,'#999');
    stroke(shadow(u,v,.59),shadow(u,v,3.12),.125,'#aaa');
    stroke(shadow(u,v,3.12),shadow(u,v,3.54),.32,'#999');
  }
  for(const [u,v] of benches){
    const back=u+(u< -250.3?.23:-.23);
    for(const y of [.54,.69,.83]){
      stroke(shadow(back,v-.99,y),shadow(back,v+.99,y),.095,'#636363');
    }
    stroke(shadow(u,v-.99,.44),shadow(u,v+.99,.44),.51,'#585858');
    for(const end of [-.93,.93]){
      for(const foot of [-.25,.24]){
        stroke([u+foot,v+end],shadow(u,v+end,.28),.053,'#686868');
      }
      stroke(shadow(u-.2,v+end,.44),shadow(u,v+end,.74),.045,'#707070');
      stroke(shadow(u,v+end,.74),shadow(u+.22,v+end,.44),.045,'#707070');
    }
  }
  const map=new THREE.CanvasTexture(canvas),c=Math.cos(axisAngle),s=Math.sin(axisAngle);
  const [originX,originZ]=xy([-265,14]);
  map.matrixAutoUpdate=false;
  map.matrix.set(c/30,-s/30,-(c*originX+s*originZ)/30,
    s/260,c/260,(-s*originX+c*originZ)/260,0,0,1);
  map.anisotropy=8;
  return map;
}

function railBasket(batch,m){
  // The north-side photograph resolves the open crosses under the rim and
  // the concentric base bands through the pickets. Their depths are estimates.
  const sideCount = 22;
  function point(index, radius, height) {
    const angle = 2 * Math.PI * index / sideCount;
    return [radius * Math.cos(angle), height, radius * Math.sin(angle)];
  }
  turned(batch,m.fascia,0,0,[[.102,.237],[.118,.255],[.142,.255],[.160,.243],
    [.234,.245],[.242,.259],[.261,.259],[.268,.245]],32);
  turned(batch,m.iron,0,0,[[.265,.247],[.273,.254],[.303,.254],[.309,.244],[.309,0]],32);
  turned(batch,m.iron,0,0,[[.855,.286],[.863,.295],[.881,.295],[.886,.284]],32);
  turned(batch,m.cap,0,0,[[1.009,.285],[1.014,.310],[1.024,.317],
    [1.042,.315],[1.049,.307],[1.049,.285],[1.042,.279],[1.015,.279],[1.009,.285]],32);
  for (let i = 0; i < sideCount; i++) {
    beam(batch,m.iron,point(i,.24,.30),point(i,.289,1.022),.013);
    const knot = point(i+.5,.291,.947);
    for (const end of [i,i+1]) {
      beam(batch,m.patina,point(end,.286,.879),knot,.009);
      beam(batch,m.patina,knot,point(end,.295,1.019),.009);
    }
  }
}

export function pierSevenReflectors(){
  // The long timber fascia and the fishing platform dominate the reflected silhouette.
  // Keep the distant water approximation at survey resolution.
  return surveyedDeck.map((a,i)=>[a,surveyedDeck[(i+1)%surveyedDeck.length]])
    .filter(([a,b])=>Math.min(a[1],b[1])>=19.76 && Math.hypot(b[0]-a[0],b[1]-a[1])>4)
    .map(([a,b])=>uprightReflection(xy(a),xy(b),-.40,.08,'#5f4e42'));
}

function pierNineRing(buildings,project){
  const shed=buildings.find(b=>b.n==='Pier 9' && !b.part);
  return shed ? shed.p.slice(0,-1).map(project) : [];
}

export function pierNineReflectors(buildings,project){
  const ring=pierNineRing(buildings,project),faces=[];
  // Water-facing side and the end wall seen past the Pier 7 rail.
  if(ring.length<5)return faces;
  for(const i of [2,3]){
    const a=ring[i],b=ring[i+1];
    for(const [lo,hi,color] of [[-2.2,-.54,'#414746'],[-.54,.30,'#554c40'],[.30,5.49,'#999d96'],
      [5.49,6.32,i===2?'#667375':'#999d96'],[6.32,7.95,'#999d96']]){
      faces.push(uprightReflection(a,b,lo,hi,color));
    }
  }
  return faces;
}

// Mike Peel's view across the slip shows tall freight bays interspersed with
// smaller dark doors and pale shutters. Exact sections and spacing are estimates.
function loadingElevation(w, m) {
  const head = 7.95;
  let start = 0;
  const tallOpenings = [];
  for (let bay = 0, left = 5; left + 6 < w.length; bay++, left += 15.6) {
    const tall = bay % 4 === 0;
    const right = left + (tall ? 5.7 : 4.3), top = tall ? 5.96 : 4.07;
    if (tall) tallOpenings.push([left,right]);
    w.box(m.shell,start,left,.2,head,-.42,0);
    w.box(m.shell,left,right,top,head,-.42,0);
    w.box(m.sill,left-.12,right+.12,top,top+.12,-.04,.12);
    w.box(m.frame,left,left+.085,.28,top,-.38,-.035);
    w.box(m.frame,right-.085,right,.28,top,-.38,-.035);
    if (bay % 3 === 1) {
      w.panel(m.shutter,left+.075,right-.075,.28,top,-.35);
      for (let y=.48; y<top-.12; y+=.22)
        w.panel(m.sill,left+.075,right-.075,y,y+.025,-.33);
    } else {
      w.panel(m.door,left+.075,right-.075,.28,top,-.52);
      w.box(m.frame,left+.075,right-.075,top*.59,top*.59+.10,-.5,-.43);
      const mid=(left+right)/2;
      w.box(m.frame,mid-.044,mid+.044,.28,top,-.5,-.43);
    }
    start = right;
  }
  w.box(m.shell,start,w.length,.2,head,-.42,0);
  return tallOpenings;
}

function pierNine(batch,wall,solid,buildings,project){
  const ring=pierNineRing(buildings,project);
  if(!ring.length)return;
  // The street bulkhead occupies the front ten metres of the mapped shed.
  ring[0]=xy([-450.96,17.24]);
  ring[1]=xy([-405.83,16.79]);
  const shell=solid('#d9d2bc'),sash=solid('#566268'),roof=solid('#99988d'),door=solid('#606660');
  shell.emissive.set('#bbb5a1');shell.emissiveIntensity=.48;
  const waterline=solid('#665b4c'),underdock=solid('#494b45');
  const loading={ shell:solid('#e5d5be'), door:solid('#353e40'), shutter:solid('#a69e91'),
    frame:solid('#525955'), sill:solid('#918b7a') };
  loading.shell.emissive.set('#c3ac8e');loading.shell.emissiveIntensity=.65;
  const pile=solid('#84644e'), wetPile=solid('#514943');
  batch.floor(roof,ring,7.95);
  for(let i=0;i<ring.length;i++){
    const w=wall(ring[i],ring[(i+1)%ring.length]),len=w.length;
    const facesPierSeven = i === 2;
    const tallOpenings = facesPierSeven ? loadingElevation(w,loading) : [];
    if (!facesPierSeven) w.box(shell,0,len,.2,7.95,-.15,0);
    w.box(waterline,0,len,-.54,.3,-1.8,1.8);
    // Shadow beneath the apron shows between the outside row of timber piles.
    w.box(waterline,0,len,-1.23,-.52,-1.8,1.14);
    w.panel(underdock,0,len,-2.18,-.70,-1.75);
    for(let u=1;u<len;u+=4.2){
      const [x,,z]=w.point(u,0,1.42);
      turned(batch,waterline,x,z,[[-2.8,.19],[.2,.19]],8);
    }
    if (facesPierSeven) {
      // Paired timber fenders rise above the outer apron, in front of the
      // smaller supporting piles. Darker wet feet carry down to the water.
      for (let u=23; u+1<len; u+=46) {
        for (const offset of [0,.69]) {
          const [x,,z]=w.point(u+offset,0,2.08);
          turned(batch,wetPile,x,z,[[-2.8,.30],[-.48,.30]],12);
          turned(batch,pile,x,z,[[-.48,.30],[1.34,.28],[1.39,.26],[1.39,0]],12);
        }
      }
    }
    if(len<85)continue;
    w.box(shell,4,len-4,7.94,9.05,-4.7,-4);
    w.box(roof,3.7,len-3.7,9.04,9.24,-7.8,-3.75);
    for(let u=2;u+2.65<len;u+=3.12){
      // The taller loading doors interrupt the ribbon of clerestory lights.
      if(!tallOpenings.some(([left,right]) => u < right && u+2.65 > left)) {
        w.panel(sash,u,u+2.65,5.49,6.32,.055);
        w.box(shell,u+1.25,u+1.34,5.49,6.32,.056,.076);
      }
      if(u+3>=4 && u+5<=len-4) w.panel(sash,u+3,u+5,8.08,8.72,-3.98);
    }
    if (!facesPierSeven) for(let u=7;u+4<len;u+=18)w.box(door,u,u+3.9,.3,3.68,0,.07);
  }
}

// Rounded cap ends read below the timber fascia in the long view from the
// south corner. In the widened fishing areas the transverse beams span the
// full platform and gain interior piles rather than cantilevering its wings.
function supportingFrame(batch,wall,solid,grain){
  const wood=solid('#dac8b6'),concrete=solid('#cccac2');
  const frame=wall(xy([-250,20]),xy([-250,21]));
  wood.map=grain;
  wood.userData.wallTiling=true;
  wood.userData.wallBasis=[(frame.tx-frame.tz)*.38,(frame.tz+frame.tx)*.38];
  wood.emissive.set('#272218');
  const cast=new THREE.TextureLoader().load(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
  cast.wrapS=cast.wrapT=THREE.RepeatWrapping;cast.colorSpace=THREE.SRGBColorSpace;
  concrete.map=cast;
  concrete.userData.wallTiling=true;
  concrete.emissive.set('#363833');
  // Tidal staining fades up the piles. Break up the wet line with the
  // aggregate texture; the sheltered beam ends above it stay pale.
  concrete.onBeforeCompile=shader=>{
    shader.vertexShader='varying float pileHeight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n pileHeight=position.y;');
    shader.fragmentShader='varying float pileHeight;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
        float weather=smoothstep(-2.15,-1.25,pileHeight+.65*(diffuseColor.r-.4));
        diffuseColor.rgb*=mix(vec3(.33,.37,.30),vec3(1.),weather);`);
  };
  const girders=[-252.85,-250.22,-247.55];
  for(const u of girders){
    const w=wall(xy([u,20]),xy([u,271.83]));
    w.box(wood,0,w.length,-.46,-.075,-.15,.15);
  }
  for(const v of [23,...stations,263.4,269.7]){
    const [left,right]=deckSpan(v),w=wall(xy([left,v]),xy([right,v]));
    // Rounded corners on the ends of the beam leave a shadow underneath
    // the facing boards. Trim the span at splayed edges of the platforms.
    const [l0,r0]=deckSpan(v-.64),[l1,r1]=deckSpan(v+.64);
    const a=Math.max(left,l0,l1)-left+.035,b=Math.min(right,r0,r1)-left-.035;
    function layer(mat,inset,lo,hi){
      const outline=[];
      for(const [end,sign] of [[b-inset,-1],[a+inset,1]]){
        for(let j=0;j<=8;j++){
          const angle=j*Math.PI/8;
          outline.push([end+sign*.34*(1-Math.sin(angle)),sign*.61*Math.cos(angle)]);
        }
      }
      const ring=outline.map(([x,d])=>{const [wx,,wz]=w.point(x,0,d);return [wx,wz]});
      batch.floor(mat,ring,hi);batch.floor(mat,ring,lo);
      for(let i=0;i<outline.length;i++){
        const [x,d]=outline[i],[xx,dd]=outline[(i+1)%outline.length];
        batch.quad(mat,w.point(x,lo,d),w.point(xx,lo,dd),w.point(xx,hi,dd),w.point(x,hi,d));
      }
    }
    layer(concrete,.09,-1.02,-.46);
    layer(wood,0,-.46,-.079);
    const count=Math.max(2,Math.ceil((b-a-2)/5)+1);
    for(let i=0;i<count;i++){
      const [x,,z]=w.point(a+.91+i*(b-a-1.82)/(count-1),0,0);
      turned(batch,concrete,x,z,[[-3.1,.32],[-1.02,.32]],16);
    }
  }
  return wood;
}

export function buildPierSeven(batch,ground,wall,solid,parent,concrete,roads,buildings,project,instanceFixture){
  const m={iron:solid('#435558',.57),patina:solid('#718780',.62),cap:solid('#776957',.54),
    fascia:solid('#6b5442'),stone:solid('#b6afa4'),bulb:solid('#daceb9',.72),castEdge:solid('#91a197',.44),
    globe:new THREE.MeshPhongMaterial({color:'#bdb6ab',emissive:'#35312e',specular:'#ede4d6',shininess:36,
      transparent:true,opacity:.84,depthWrite:false,side:THREE.FrontSide}),
    slats:['#a0968b','#b3aba0','#978d85'].map(col=>solid(col))};
  const loader = new THREE.TextureLoader();
  const capGrain = loader.load(new URL('./textures/pier-seven-handrail.webp', import.meta.url).href);
  capGrain.wrapS = capGrain.wrapT = THREE.RepeatWrapping;
  capGrain.colorSpace = THREE.SRGBColorSpace;
  capGrain.repeat.set(1 / 1.8, 6);
  capGrain.anisotropy = 4;
  m.cap.color.set('#ffffff');
  m.cap.map = capGrain;
  m.cap.userData.groundTiling = true;
  const paint = loader.load(new URL('./textures/pier-seven-cast-paint.webp', import.meta.url).href);
  paint.wrapS = paint.wrapT = THREE.RepeatWrapping;
  paint.colorSpace = THREE.SRGBColorSpace;
  // One vertical repeat runs from the mounting plate to the crown of the finial.
  paint.repeat.set(3.0, 1 / 1.30);
  const postPaint = solid('#eaedea', .58);
  postPaint.map = paint;
  postPaint.userData.wallTiling = true;
  const seatGrain=loader.load(new URL('./textures/pier-seven-seat-grain.webp',import.meta.url).href);
  seatGrain.colorSpace=THREE.SRGBColorSpace;
  seatGrain.wrapS=seatGrain.wrapT=THREE.RepeatWrapping;
  seatGrain.anisotropy=8;
  for (const slat of m.slats) {
    slat.map=seatGrain;
    slat.color.multiplyScalar(1.52);
    slat.userData.groundTiling=true;
    slat.onBeforeCompile=shader=>{
      shader.vertexShader='varying float exposedTimber; varying vec3 plankPosition; varying float boardEnd;\n'+shader.vertexShader.replace(
        '#include <uv_vertex>',`#include <uv_vertex>
          plankPosition=position;
          boardEnd=abs(normal.x);
          exposedTimber=max(normal.y,0.0);
          // The timber runs along local X on the seat and on the angled back.
          vMapUv=vec2(position.x*.53,position.z*2.13+position.y*2.71);
          #ifdef USE_INSTANCING
            vMapUv+=fract(instanceMatrix[3].xz*.131);
          #endif`);
      shader.fragmentShader='varying float exposedTimber; varying vec3 plankPosition; varying float boardEnd;\n'+shader.fragmentShader.replace(
        '#include <map_fragment>',`#include <map_fragment>
          float grain=dot(diffuseColor.rgb,vec3(.21,.72,.07));
          diffuseColor.rgb=mix(diffuseColor.rgb,grain*vec3(1.44,1.43,1.46),exposedTimber*.86);
          if(boardEnd>.9){
            vec2 crossSection=plankPosition.zy*vec2(1.,1.1);
            float rings=sin(length(crossSection+vec2(.03,.16))*670.);
            diffuseColor.rgb*=vec3(.68,.56,.46)*(.92+.08*rings);
          }`);
    };
  }
  const wood=new THREE.TextureLoader().load(new URL('./textures/pier-seven-weathered-deck.webp',import.meta.url).href);
  wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.colorSpace=THREE.SRGBColorSpace;wood.anisotropy=8;
  const c=Math.cos(axisAngle),s=Math.sin(axisAngle);
  // In the end-on photograph the timber fasteners run between the bench
  // feet. Anchor the existing cross-deck boards to the north bench row.
  const [rowX,rowZ]=xy([-252.65,84.77]);
  const nailOffset=90/1536-(c*rowX+s*rowZ)/7.68;
  wood.matrixAutoUpdate=false;
  wood.matrix.set(c/7.68,-s/7.68,nailOffset,s/4.8,c/4.8,0,0,0,1);
  const timber=new THREE.MeshStandardMaterial({map:wood,color:'#f2e6d8',bumpMap:wood,bumpScale:.016,aoMap:deckShade(),aoMapIntensity:.94,roughness:.90,side:THREE.DoubleSide});
  // These are shadows cast by the fixed iron and timber furniture in
  // daylight. Ambient occlusion alone only shades indirect light.
  timber.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
      `#include <aomap_fragment>
       reflectedLight.directDiffuse *= mix(vec3(.29,.34,.43),vec3(1.0),ambientOcclusion);
       reflectedLight.directSpecular *= ambientOcclusion;`);
  };
  timber.userData.groundTiling=true;
  ground.floor(concrete,apron.map(xy),.054);
  ground.floor(roads,[[-235,-5.75],[-263,-5.51],[-263,-12.35],[-235,-12.8]].map(xy),.049);
  ground.floor(timber,deck.map(xy),.083);
  const edgeTimber=supportingFrame(batch,wall,solid,seatGrain);
  batch.floor(edgeTimber,deck.map(xy),-.076);
  const panels=[],posts=[];
  for(const [a,b] of railEdges){
    const left=xy(a),right=xy(b),w=wall(left,right);
    w.box(edgeTimber,0,w.length,-.079,.081,-.14,0);
    w.box(edgeTimber,0,w.length,-.46,-.080,-.27,-.07);
    const n=Math.max(1,Math.round(w.length/1.8)),span=w.length/n,yaw=-Math.atan2(w.tz,w.tx);
    for(let j=0;j<n;j++){
      const pos=[left[0]+w.tx*span*j,left[1]+w.tz*span*j];
      panels.push(placement(pos,yaw,span/1.8));
      posts.push(placement(pos,yaw));
    }
  }
  instanceFixture(parent,'Pier 7 lattice rail',panels,(b,w)=>railingPanel(b,w,m));
  instanceFixture(parent,'Pier 7 railing post',posts,(b,w)=>railingPost(b,w,postPaint));
  instanceFixture(parent,'Pier 7 lamps',lampSites.map(p=>placement(xy(p))),b=>lantern(b,m));
  const benchFinish = {slats:m.slats, iron:solid('#29434b',.43), rubbed:solid('#647a7d',.36)};
  benchFinish.iron.emissive.set('#152027');
  instanceFixture(parent,'Pier 7 benches',benches.map(p=>placement(xy(p),Math.PI/2-axisAngle+(p[0]<-250.3?Math.PI:0))),
    (b,w)=>parkBench(b,w,benchFinish,true));
  const baskets=[[-254.27,53.39],[-254.31,99.59],[-254.33,191.99],[-254.32,238.19]];
  instanceFixture(parent,'Pier 7 rail baskets',baskets.map(p=>placement(xy(p))),b=>railBasket(b,m));
  pierNine(batch,wall,solid,buildings,project);
}
