import * as THREE from 'three';
import { pierPoint } from './PierOne.js';
import { turned, beam } from './WaterfrontFixtures.js';

// Port of SF, June 2024, slide 17 and Esri World Imagery. The monitor
// follows the shed axis even where the footprint steps in. Stations are
// metres from the waterfront datum. Rack pitch and vent heights estimated.
const ridge = v => -539.9 + .0162 * (v - 19.15);
const at = (u,v,h) => {
  const [x,z] = pierPoint([u,v]);
  return [x,h,z];
};

// The 1931 east elevation has six profiled piers (Port historic district
// nomination, section 7, p.132). EHDD's gallery view looking out to the
// bay gives the arched steel sash and lower picture windows. Heights and
// depths are estimates. The postwar widening is on the lagoon side only.
export const pier15End=[[-552.29,258.65],[-514.87,258.20]];
const cap=x=>10.16-.57*Math.abs(x)/5.35;
const skirt=x=>8.53-(Math.abs(x)-5.35)*.050;

export function buildPier15BayEnd(batch,w,m,glass,stone){
  const length=w.length;
  const [u,v]=pier15End[1];
  const scale=length/(u-pier15End[0][0]);
  const mid=(u-ridge(v))*scale,half=5.35*scale;
  const left=mid-half,right=mid+half;
  const piers=[.45,left/2,left,right,(right+length)/2,length-.45];
  const backing=-.38,face=-.145;
  const p=(x,y,d)=>w.point(x,y,d);
  const panel=(l,r,lo,hi,d=face)=>w.box(stone,l,r,lo,hi,backing,d);

  // Fold the coping over the two roof pitches. The higher central
  // pavilion clears the horizontal deck closing the shed at 7.47 m.
  function rake(a,b,roof,d,bottom=7.3){
    const h=x=>roof((x-mid)/scale);
    const point=(x,y,z)=>p(x,h(x)+y,z);
    const course=(mat,y,z,t,k)=>batch.quad(mat,point(a,y,z),point(b,y,z),point(b,t,k),point(a,t,k));
    batch.quad(stone,p(a,bottom,d),p(b,bottom,d),point(b,.14,d),point(a,.14,d));
    course(m.reveal,.14,d,.19,d+.095);
    course(m.trim,.19,d+.095,.3,d+.095);
    course(m.roof,.3,d+.095,.3,-.02);
    course(m.shadow,.3,-.02,-.04,-.02);
  }
  rake(0,left,skirt,.035);
  rake(left,mid,cap,.24,8.47);
  rake(mid,right,cap,.24,8.47);
  rake(right,length,skirt,.035);

  // Model each opening as a recess. Keep the sill and ribs inside
  // the existing wall line at walking height.
  function glazing(l,r,lo,hi,nx,ny,d,tint){
    glass.addPanel(w,[l,r],[lo,hi],{columns:[0,nx],rows:[0,ny],depth:d,filter:tint});
    for(let j=0;j<=nx;j++){
      const x=l+(r-l)*j/nx;
      w.box(m.sash,x-.032,x+.032,lo,hi,d-.02,d+.052);
    }
    for(let j=0;j<=ny;j++){
      const y=lo+(hi-lo)*j/ny;
      w.box(m.sash,l,r,y-.026,y+.026,d-.025,d+.034);
    }
    w.box(m.reveal,l-.08,r+.08,lo-.12,lo-.04,d-.03,d+.22);
    w.box(m.roof,l-.10,r+.10,lo-.04,lo,d-.04,d+.24);
  }
  for(let i=0;i<5;i++){
    const a=piers[i],b=piers[i+1],center=i===2;
    const margin=center?1.56:.84;
    const l=a+margin,r=b-margin;
    // Return the plinth to the apron under the recessed windows.
    // Its front stays behind the old 15 mm projection.
    w.box(m.reveal,a,b,.01,.26,backing,.006);
    w.box(stone,a,b,.26,.32,backing,.012);
    panel(a,l,.32,4.42);
    panel(r,b,.32,4.42);
    panel(l,r,.32,.42);
    glazing(l,r,.42,3.38,center?6:4,1,-.265,[.68,.84,.85]);
    panel(l,r,3.38,4.42);
    w.box(m.shadow,a,b,4.18,4.26,face,-.064);
    w.box(m.reveal,l-.07,r+.07,3.38,3.51,-.27,-.076);
    w.box(stone,a,b,4.26,4.42,face,-.025);
    if(center)continue;
    panel(a,b,4.42,5.14,.035);
    panel(a,l,5.14,6.71,.035);
    panel(r,b,5.14,6.71,.035);
    glazing(l,r,5.14,6.71,i<2?12:8,4,-.16,[1.02,1.02,.99]);
    panel(a,b,6.71,7.3,.035);
  }

  // Segmental fanlight. Clip each column and its masonry head to the
  // same curve, keeping the horizontal bars level below the spring.
  const radius=3.79,sill=5.14,spring=7.62;
  const head=x=>spring+.54*(1-((x-mid)/radius)**2);
  panel(left,right,4.42,sill,.24);
  for(const [a,b] of [[left,mid-radius],[mid+radius,right]])panel(a,b,sill,8.47,.24);
  const bar=i=>mid+radius*(i/11-1);
  const tint=[1.22,1.15,1.04];
  glass.addPanel(w,[mid-radius,mid+radius],[sill,spring],{
    columns:[0,22],rows:[0,6],depth:.041,filter:tint,
  });
  for(let j=0;j<22;j++){
    const a=bar(j),b=bar(j+1),ha=head(a),hb=head(b);
    glass.addPanel(w,[a,b],[spring,ha],{head:[ha,hb],columns:[j,j+1],rows:[6,7],
      depth:.041,filter:tint});
    batch.quad(stone,p(a,ha,.24),p(b,hb,.24),p(b,8.47,.24),p(a,8.47,.24));
    batch.quad(m.shadow,p(a,ha,.24),p(b,hb,.24),p(b,hb,.03),p(a,ha,.03));
    beam(batch,m.sash,p(a,ha,.073),p(b,hb,.073),.072);
    beam(batch,m.trim,p(a,ha+.105,.25),p(b,hb+.105,.25),.125);
    w.box(m.sash,a-.019,a+.019,sill,ha,.023,.098);
  }
  w.box(m.sash,mid+radius-.019,mid+radius+.019,sill,spring,.023,.098);
  for(let j=1;j<=6;j++){
    const y=sill+(spring-sill)*j/6;
    w.panel(m.sash,mid-radius,mid+radius,y-.021,y+.021,.083);
  }
  w.box(m.roof,mid-radius-.1,mid+radius+.1,sill-.115,sill,.18,.36);

  // Stepped pilasters rise above the coping in shallow points.
  for(const [i,x] of piers.entries()){
    const center=i===2||i===3;
    const h=(center?cap:skirt)((x-mid)/scale)+.46;
    const d=center ? .39 : .19;
    w.box(stone,x-.45,x+.45,.055,h,backing,.013);
    w.box(m.reveal,x-.45,x+.45,.055,.42,.013,.015);
    w.box(stone,x-.32,x+.32,.42,4.42,.013,.015);
    // A splayed shoulder widens into the cap above the main lintel.
    w.box(stone,x-.45,x+.45,4.42,h,.013,d);
    batch.quad(m.reveal,p(x-.45,4.08,.013),p(x+.45,4.08,.013),p(x+.45,4.42,d),p(x-.45,4.42,d));
    w.box(m.trim,x-.27,x+.27,4.42,h,d,d+.06);
    for(const sign of [-1,1]){
      const a=x+sign*.45;
      batch.triangle(stone,p(a,4.08,.013),p(a,4.42,.013),p(a,4.42,d));
      const rib=x+sign*.27;
      batch.quad(m.reveal,p(a,h,d),p(rib,h,d),p(rib,h,d+.06),p(a,h,d+.06));
      batch.triangle(stone,p(a,h,d+.06),p(x,h,d+.06),p(x,h+.23,d+.06));
      batch.triangle(stone,p(a,h,backing),p(x,h,backing),p(x,h+.23,backing));
      batch.quad(m.roof,p(a,h,backing),p(a,h,d+.06),p(x,h+.23,d+.06),p(x,h+.23,backing));
    }
  }
}

function photovoltaicFinish() {
  // A single repeat covers one module. Filter the cell grid at grazing
  // angles instead of tessellating thousands of individual panels.
  const n=128, pixels=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x+.5,v=y+.5;
    const edge=Math.min(u,v,n-u,n-v);
    const cell=Math.min((u*6)%n,(v*10)%n);
    const tint=cell<9 ? 21 : Math.floor(u*6/n+v*10/n)%3*3;
    const color=edge<1 ? [41,50,58] : edge<3 ? [151,161,165] : [37+tint,57+tint,86+tint];
    pixels.set([...color,255],4*(y*n+x));
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.generateMipmaps=true;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.anisotropy=4;
  map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({map,roughness:.34,metalness:.14,side:THREE.DoubleSide});
}

export function roofMembrane(m){
  const sheet=m.roof.clone();
  sheet.color.set('#c6cac6');
  sheet.map=new THREE.TextureLoader().load(new URL('./textures/observatory-roof-membrane.webp',import.meta.url).href);
  sheet.map.wrapS=sheet.map.wrapT=THREE.RepeatWrapping;
  sheet.map.colorSpace=THREE.SRGBColorSpace;
  sheet.map.repeat.set(.18,.18);
  sheet.userData.groundTiling=true;
  return sheet;
}

export function buildPier15Roof(batch,wall,m,glazing){
  const solar=photovoltaicFinish(),uv=[];
  batch.surfaceUVs??=new Map();
  batch.surfaceUVs.set(solar,uv);
  const sheet=m.membrane;
  const axis=wall(pierPoint([0,0]),pierPoint([1,0]));
  const block=(mat,a,b,v,w,lo,hi)=>axis.box(mat,a,b,lo,hi,-w,-v);
  // Set out whole modules in the rack's own plane, starting again at
  // each fire break. The edge extrusion sits above a recessed dark base.
  function bank(a,b,v,w,height,tilt=0){
    const p=(x,d,h)=>at(x+ridge(d),d,height(x)+h+tilt*(b-x));
    const corners=[[a,v],[b,v],[b,w],[a,w]];
    const top=corners.map(([x,d])=>p(x,d,.19));
    const cols=Math.max(1,Math.round((b-a)/1.03)),rows=Math.max(1,Math.round((w-v)/1.72));
    batch.quad(solar,...top);
    uv.push(0,0,cols,0,cols,rows,0,0,cols,rows,0,rows);
    const edge=corners.map(([x,d])=>p(x,d,.13));
    const foot=corners.map(([x,d])=>p(x+(x===a ? .04 : -.04),d+(d===v ? .04 : -.04),.004));
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(m.reveal,top[j],top[i],edge[i],edge[j]);
      batch.quad(m.sash,edge[j],edge[i],foot[i],foot[j]);
    }
    if(!tilt)return;

    // Exposed backs of the tilted lagoon arrays, visible from Fog Bridge.
    // Close the dark underside and seat each rising edge on folded
    // triangular frames. Rack depth and spacing are photo estimates.
    batch.quad(m.sash,...foot);
    // The high side reads as a folded grey band from the lagoon.
    // Rake the wind deflector back under the frame and keep the
    // drainage slot clear above the membrane. Depth estimated.
    const apron=d=>p(a+.13,d,.055-tilt*(b-a-.13));
    batch.quad(m.reveal,apron(v),apron(w),edge[3],edge[0]);
    for(let i=0;i<=rows;i++){
      const d=v+.08+(w-v-.16)*i/rows;
      const base=p(a,d,-tilt*(b-a));
      const toe=p(b,d,0);
      const high=p(a,d,.13);
      batch.triangle(m.shadow,base,toe,high);
      beam(batch,m.reveal,base,high,.066);
      if(i>0 && i<rows)batch.quad(m.reveal,p(a,d-.018,.194),p(b,d-.018,.194),
        p(b,d+.018,.194),p(a,d+.018,.194));
    }
  }

  // West headhouse. The overhead view shows a clear saddle behind
  // the arch and a pale transverse break before the first full banks.
  // Fold the monitor down onto the two wing decks. Heights and the
  // profile under the flashing are estimated from the Port oblique.
  const northEdge=v=>-564.31+(v-15.49)*8.36/(36.51-15.49);
  const west=12.20,join=19.15,deck=8.51;
  const shoulder=5.35,serviceStart=13.35,serviceTop=skirt(serviceStart);
  const crown=(x,v)=>at(ridge(v)+x,v,cap(x));
  const fieldEdge=(x,v)=>at(ridge(v)+x,v,skirt(x));
  const toe=(x,v)=>at(ridge(v)+x,v,deck);
  for(const sign of [-1,1]){
    const x=sign*shoulder;
    batch.quad(sheet,crown(0,west),crown(x,west),crown(x,join),crown(0,join));
    batch.quad(m.precast,toe(x,west),crown(x,west),crown(x,join),toe(x,join));
    // Tuck the apron under the rake and carry the metal edge back
    // into the stepped masonry. No solar panels over the arch.
    const drip=sign*5.62;
    batch.quad(sheet,crown(x,west),crown(drip,west),crown(drip,join),crown(x,join));
    batch.quad(m.reveal,crown(drip,west),crown(drip,join),
      at(ridge(join)+drip,join,9.47),at(ridge(west)+drip,west,9.47));
    for(const offset of [.12,2.04,3.92]){
      const seam=sign*offset;
      beam(batch,m.roof,crown(seam,west),crown(seam,join),.055);
    }
  }
  // A separate fan sits on the open part of the ridge.
  const fan=19.3,u=ridge(fan),[fx,fz]=pierPoint([u,fan]);
  block(m.reveal,u-1.05,u+1.05,fan-1.1,fan+1.1,10.02,10.28);
  turned(batch,m.sash,fx,fz,[[10.28,.66],[10.74,.66]],12);
  turned(batch,m.trim,fx,fz,[[10.72,.81],[10.91,.81],[11.04,.12],[11.04,0]],12);

  // Match the two unequal back corners of the pavilion to the shed.
  // The plaza return slopes into the diagonal eave instead of ending
  // in a square projecting block above the upper sash.
  const left=-548.25,right=-531.31;
  batch.floor(sheet,[[left,west],[right,west],[right,join],[left,join]].map(pierPoint),deck);
  const northWest=at(-564.31,15.49,deck),northEast=fieldEdge(northEdge(join)-ridge(join),join);
  // Fold the plaza coping from the high corner of the bulkhead down
  // to the valley, then back up with the shed eave to the dark portal.
  const rim=v=>{
    const u=northEdge(v);
    const h=v===15.49 ? deck : skirt(u-ridge(v));
    const point=(d,y)=>at(u-d,v+d*8.36/21.02,h+y);
    return [point(.01,-.14),point(.14,-.14),point(.14,.045),
      point(.21,.045),point(.21,.125),point(-.21,.125),point(-.21,0)];
  };
  let last=rim(15.49);
  for(const v of [join,36.51]){
    const next=rim(v);
    const finishes=[m.shadow,m.precast,m.reveal,m.roof,m.trim,m.roof];
    for(const [i,mat] of finishes.entries())
      batch.quad(mat,last[i],next[i],next[i+1],last[i+1]);
    last=next;
  }
  const hip=at(left,16,deck),valley=fieldEdge(left-ridge(join),join);
  batch.quad(sheet,northWest,hip,valley,northEast);
  batch.quad(m.precast,northWest,northEast,at(northEdge(join),join,7.47),at(-564.31,15.49,7.47));
  batch.triangle(m.reveal,hip,valley,at(left,join,deck));
  const south=at(-516.22,19.10,deck);
  batch.quad(sheet,at(right,18.9,deck),south,at(-516.22,join,deck),at(right,join,deck));
  // The last portion is level over the service court. Break the
  // flashing at that fold so it cannot slice through the pitched roof.
  const corner=ridge(join)+serviceStart;
  for(const [a,b] of [[left,ridge(join)-shoulder],[ridge(join)+shoulder,corner],[corner,-516.22]]){
    const height=x=>skirt(Math.min(x-ridge(join),serviceStart));
    batch.quad(m.reveal,at(a,join,height(a)),at(b,join,height(b)),
      at(b,join,deck),at(a,join,deck));
  }
  const flat=()=>deck;
  bank(-24.3,-9.7,9.15,13.37,flat);
  bank(-24.3,-11.8,13.5,15.08,flat);
  bank(9.4,27.5,8.82,13.37,flat);
  bank(11.65,27.5,13.5,15.74,flat);
  bank(11.65,22.85,15.84,18.13,flat);

  // Run the skirts up to the clerestory. Break the surfaces at each
  // plan corner instead of stretching the PV grid diagonally across it.
  const roofStations=sign=>[
    [19.15,northEdge(19.15),-516.22],[sign<0 ? 36.51 : 36.89,-555.95,-516.04],
    [37,-564.32,-523.67],[48.69,-564.12,-520],[58.35,-563.96,-518.11],
    [219.36,-561.28,-515.50],[231.03,-561.10,-515.31],
    [231.15,-552.67,-515.31],[pier15End[1][1],pier15End[0][0],pier15End[1][0]],
  ];
  // In the Port south view the three-window service block stands
  // above the sloping freight eave. Level the last part of the skirt
  // where it meets the flat return and step down on the diagonal.
  for(const sign of [-1,1]){
    const stations=roofStations(sign);
    const edge=sign<0?1:2;
    const point=(s,x)=>at(ridge(s[0])+x,s[0],skirt(x));
    const outside=s=>point(s,s[edge]-ridge(s[0]));
    const inside=s=>point(s,sign*5.35);
    for(let i=1;i<stations.length;i++){
      const a=stations[i-1],b=stations[i];
      const bottom=s=>at(s[edge],s[0],7.47);
      if(sign>0 && i===1){
        const fold=s=>point(s,serviceStart);
        const rim=s=>at(s[edge],s[0],serviceTop);
        batch.quad(sheet,inside(a),inside(b),fold(b),fold(a));
        batch.quad(sheet,fold(a),fold(b),rim(b),rim(a));
        batch.quad(m.precast,bottom(a),bottom(b),rim(b),rim(a));
        // Close the short drop at both ends of the raised roof.
        for(const s of [a,b])batch.triangle(m.precast,fold(s),rim(s),outside(s));
      }else{
        batch.quad(sheet,inside(a),inside(b),outside(b),outside(a));
        batch.quad(m.precast,bottom(a),bottom(b),outside(b),outside(a));
      }
    }
    const first=stations[0],last=stations.at(-1);
    const foot=x=>at(ridge(first[0])+x,first[0],7.47);
    const e=5.35*sign;
    batch.quad(m.precast,foot(first[edge]-ridge(first[0])),foot(e),inside(first),outside(first));
    batch.quad(m.precast,foot(e),foot(0),at(ridge(first[0]),first[0],cap(0)),at(ridge(first[0])+e,first[0],cap(e)));
    const p=(v,x,h)=>at(ridge(v)+sign*x,v,h);
    const ribbon=(mat,x,y,x2,y2)=>batch.quad(mat,p(19.15,x,y),p(258.2,x,y),p(258.2,x2,y2),p(19.15,x2,y2));
    // EHDD nave photographs show steel sash between deep uprights.
    // Reverse the lagoon elevation so both ribbons reflect outwards.
    const ends=[first,last].map(([v])=>pierPoint([ridge(v)+e,v]));
    const face=sign>0?wall(...ends):wall(...ends.reverse());
    const bays=48,pitch=face.length/bays;
    ribbon(m.sash,5.21,8.53,5.21,9.59);
    ribbon(m.sash,5.21,8.53,5.35,8.53);
    glazing.addPanel(face,[0,face.length],[8.61,9.47],{
      columns:[0,4*bays],rows:[0,1],depth:-.074,filter:[1.05,1.14,1.16],
    });
    for(let i=0;i<=bays;i++){
      const x=i*pitch;
      face.box(m.sash,Math.max(0,x-.069),Math.min(x+.069,face.length),8.6,9.48,-.13,.07);
      if(i===bays)break;
      for(let j=1;j<4;j++){
        const bar=x+j*pitch/4;
        face.panel(m.sash,bar-.025,bar+.025,8.61,9.47,-.05);
      }
    }
    ribbon(m.sash,5.2,8.61,5.45,8.61);
    ribbon(m.reveal,5.45,8.61,5.62,skirt(5.62));
    ribbon(m.sash,5.2,9.47,5.68,9.47);
    ribbon(m.reveal,5.68,9.47,5.68,cap(5.68));
    ribbon(sheet,5.68,cap(5.68),0,cap(0));
    ribbon(m.reveal,.17,cap(.17),.12,10.23);
    ribbon(m.roof,.12,10.23,0,10.23);
    // Carry the two rakes over the skew bay wall. The outer wall
    // runs from v=258.20 to 258.65, beyond the last square roof cut.
    const end=(x,h)=>{
      const u=ridge(last[0])+sign*x;
      return at(u,last[0]+(last[2]-u)*.45/(last[2]-last[1]),h);
    };
    const width=Math.abs(last[edge]-ridge(last[0]));
    for(const [a,b,slope] of [[0,5.35,cap],[5.35,width,skirt]]){
      const A=end(a,slope(a)), B=end(b,slope(b));
      const start=p(last[0],a,slope(a)),stop=p(last[0],b,slope(b));
      batch.triangle(sheet,start,B,A);
      if(b!==width || sign<0)batch.triangle(sheet,start,stop,B);
    }
    const upper=end(5.35,cap(5.35)),lower=end(5.35,skirt(5.35));
    batch.quad(m.sash,p(last[0],5.35,8.53),lower,upper,p(last[0],5.35,9.59));
    if(sign<0)batch.quad(m.precast,outside(last),end(width,skirt(width)),
      end(width,7.47),p(last[0],width,7.47));
  }

  // Three interruptions visible in the overhead photo. Cut around
  // each service pad and level its curb on the sloped membrane. The
  // housing heights and divisions are estimates from the aerial shadows.
  function field(a,b,v,w,left,right,start,end,units){
    if(end<=v || start>=w)return bank(a,b,v,w,skirt);
    start=Math.max(start,v);
    end=Math.min(end,w);
    if(start>v)bank(a,b,v,start,skirt);
    if(end<w)bank(a,b,end,w,skirt);
    if(left>a)bank(a,left,start,end,skirt);
    if(right<b)bank(right,b,start,end,skirt);
    const u=ridge((start+end)/2);
    const lo=Math.min(skirt(left),skirt(right));
    const base=Math.max(skirt(left),skirt(right))+.11;
    const pitch=(end-start-1)/units;
    const x=u+left+.54,y=u+right-.54;
    block(m.reveal,x,y,start+.5,end-.5,lo-.02,base);
    for(let j=0;j<units;j++){
      const d=start+.5+j*pitch;
      block(m.sash,x+.15,y-.15,d+.12,d+pitch-.12,base,base+.31);
      block(m.roof,x+.08,y-.08,d+.08,d+pitch-.08,base+.31,base+.48);
    }
  }

  const breakStart=23.25,breakEnd=25.05;
  // Three separate light bands follow the two skirts and the raised
  // ridge. Return the edges into the membrane at each change of pitch.
  function cover(a,b,height){
    const p=(x,v,h)=>at(ridge(v)+x,v,height(x)+h);
    const corners=[[a,breakStart],[b,breakStart],[b,breakEnd],[a,breakEnd]];
    const top=corners.map(([x,v])=>p(x,v,.125));
    batch.quad(m.trim,...top);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      batch.quad(m.reveal,top[i],top[j],p(...corners[j],0),p(...corners[i],0));
    }
  }
  for(const sign of [-1,1])cover(sign*.17,sign*5.27,cap);
  cover(-20.02,-5.84,skirt);
  cover(5.84,serviceStart,skirt);
  cover(serviceStart,22.91,()=>serviceTop);
  // The outer north row tilts up toward the lagoon in the NorCal aerial.
  const breaks=[55,91.5,128,164.5,201,237.5];
  const runs=[19.15,...breaks,258.2];
  for(let i=1;i<runs.length;i++){
    const v=runs[i-1]+.43,w=runs[i]-.43;
    field(-14.2,-6.84,i===1 ? breakEnd+.12 : v,w,-14.2,-9.3,237.5,246,1);
    if(i===1){
      // Short banks on the city side of the break, with stepped
      // setbacks around the plaza and the splayed south loading wall.
      bank(-20.83,-6.84,v,breakStart-.16,skirt);
      for(let j=0;j<3;j++){
        const start=breakEnd+.12+3.44*j;
        bank(-18.76+j*1.38,-14.35,start,start+3.34,skirt);
      }
      for(const [start,stop] of [[v,breakStart-.16],[breakEnd+.12,36.28]]){
        bank(6.8,serviceStart-.035,start,stop,skirt);
        bank(serviceStart+.035,22.45,start,stop,()=>serviceTop);
      }
      bank(6.8,15.35,37.56,w,skirt);
      for(const [start,end,limit] of [[39.55,42.87,16.18],[42.98,46.30,17.14],
        [46.41,49.73,18.14],[49.84,w,18.8]])bank(15.49,limit,start,end,skirt);
    }else{
      // The long south edge is only about 21.15 m from the axis.
      // Leave a light strip of roof inside the gutter, including at
      // the shoulder where the wall is still tapering out to full width.
      field(6.8,18.65,v,w,6.8,13.5,188,195.5,2);
      // Short runs at the exposed eave leave slivers of membrane
      // visible through the dark rim in the Port south elevation.
      const start=Math.max(59,v),count=Math.round((w-start)/5.16);
      const pitch=(w-start)/count;
      for(let j=0;j<count;j++)bank(18.79,20.42,start+j*pitch,start+(j+1)*pitch-.14,skirt);
    }
    const near=Math.max(40.3,v),far=Math.min(w,230.3);
    if(near<far){
      field(-22.8,-15.92,near,far,-22.8,-15.92,166,174.5,3);
      // Fit complete frames between the fire breaks, including the
      // short bank at the observatory return.
      const count=Math.ceil((far-near)/5.2);
      const pitch=(far-near)/count;
      for(let j=0;j<count;j++)bank(-24.43,-22.88,near+j*pitch,near+(j+1)*pitch-.16,skirt,.23);
    }
  }
  // Stepped clearances around extract fans along the crown.
  const vents=[32.6,...breaks];
  for(const sign of [-1,1]){
    for(const [x,y,gap] of [[.24,1.94,4.15],[2.06,4.32,1.96],[4.45,5.11,.32]]){
      let start=breakEnd+.12;
      for(const d of [...vents,257.55+gap]){
        bank(sign<0?-y:x,sign<0?-x:y,start,d-gap,cap);
        start=d+gap;
      }
    }
  }
  for(const v of vents){
    const [x,z]=pierPoint([ridge(v),v]);
    block(m.reveal,ridge(v)-1.08,ridge(v)+1.08,v-1.16,v+1.16,10.03,10.25);
    turned(batch,m.reveal,x,z,[[10.25,.84],[10.39,.84],[10.42,.54],[10.88,.54]],12);
    turned(batch,m.trim,x,z,[[10.84,.78],[10.99,.78],[11.16,.12],[11.16,0]],12);
  }
}
