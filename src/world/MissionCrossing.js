// Mission at the Embarcadero, in the same local metre grid as the adjoining streets.
// © OpenStreetMap contributors, ODbL. Footways 680460547, 740435243 and 162324916,
// cycleway 1435896595, surface tram ways 30831796, 622297791 and 142961058.
import {warningPanel} from './CurbWarnings.js';

const CROSSING = [[-203.7,-152.8],[-203.5,-164.6],[-203.4,-171.8],[-203.3,-175.6],
  [-203.2,-183.8],[-203.1,-188.5],[-203,-194.8]];
const PROMENADE = [[-209,-195.6],[-203,-194.8],[-195.5,-193.9],[-156.1,-189.9],[-34.8,-184.1],[-22.8,-183.4]];
const BIKEWAY = [[-228,-191.3],[-215.2,-189.8],[-208.4,-189.1],[-203.1,-188.5],[-199.2,-188.3],
  [-185.8,-187.5],[-163.1,-185.5],[-129.8,-183.9],[-94.7,-182.6],[-57.4,-180.9],[-40.8,-179.3]];
// The northern leg meets the protected Ferry Building lane.
export const missionBikeLink=BIKEWAY.slice(0,3);
const TRACKS = [
  [[-235,-174.7],[-216.2,-172.9],[-203.4,-171.8],[-174.3,-168.2],[-135.1,-165.8],[-80.4,-164.7],[-64.8,-163.5],[-48,-160],[-22.4,-151.4]],
  [[-235,-178.6],[-228.1,-178],[-215.9,-176.7],[-203.3,-175.6],[-159.9,-171.1],[-84.3,-168.2],[-59.3,-167.1],[-44.3,-165.5],[-22.3,-160.8]],
  [[-213.9,-101.8],[-213.5,-154.5],[-213.5,-161.3],[-214.4,-165.4],[-216.4,-169.3],[-220.2,-173.3],[-223.8,-175.7],[-228.1,-177.3],[-234.5,-178.5]],
];
export const MISSION_PALMS = [[-106,-172.4],[-134.5,-163.8],[-133.4,-173.9],[-160,-164.7],[-159.8,-174.7],[-186.4,-176.4],[-186.2,-166.9]];
export const MISSION_SIGNALS = [{x:-205.9,z:-157.6,direction:-1}, {x:-200.85,z:-191.6,direction:1}];

export function offsetPath(path, offset) {
  return path.map(([x,z],i) => {
    const a=path[Math.max(0,i-1)], b=path[Math.min(i+1,path.length-1)];
    const length=Math.hypot(b[0]-a[0], b[1]-a[1]);
    return [x-offset*(b[1]-a[1])/length,z+offset*(b[0]-a[0])/length];
  });
}

// Carry the dash phase around bends so paint does not restart at each map vertex.
function laneDashes(batch, material, path, inland) {
  let travelled=0;
  for(let i=1;i<path.length;i++) {
    const [ax,az]=path[i-1], [bx,bz]=path[i], length=Math.hypot(bx-ax,bz-az);
    const point=d=>{
      const x=ax+(bx-ax)*d/length, z=az+(bz-az)*d/length;
      // Centre the inland divider between the raised palm strip and
      // the shopfront gutter. Ease it back before the Mission crossing.
      const shift=inland?1.52*Math.max(0,Math.min(1,(x+199)/18,(-92-x)/30)):0;
      return [x,z+shift];
    };
    for(let d=Math.floor(travelled/9)*9-travelled;d<length;d+=9) {
      const lo=Math.max(0,d), hi=Math.min(length,d+2.8);
      if(hi<=lo) continue;
      const a=point(lo), b=point(hi);
      if(Math.min(a[0],b[0]) < -210 || Math.max(a[0],b[0]) > -198) {
        batch.strip(material,[a,b],.11,-.066);
      }
    }
    travelled+=length;
  }
}

export const PROMENADE_START = PROMENADE[0][0];

export function promenadeZ(x) {
  const i=PROMENADE.findIndex(p=>p[0]>=x);
  if(i===0) return PROMENADE[0][1];
  if(i<0) return PROMENADE.at(-1)[1];
  const [ax,az]=PROMENADE[i-1], [bx,bz]=PROMENADE[i];
  return az+(bz-az)*(x-ax)/(bx-ax);
}

const crossingX = z => -203.7 + (-152.8-z)*.7/42;
// Cut the same opening in the raised Pier 14 apron that the ramp fills.
// The flares meet the cycle lane edge on either side of the crossing.
export const missionLandingY=.043;
const toe=-190.55, back=-192.2;
const rampEdge=(z,side)=>[crossingX(z)+side*1.87,z];
export const missionCut=[[-199.2,-189.9],rampEdge(back,1),rampEdge(back,-1),[-206.5,-190.48]];
const rampHeight = (x,z) => z< -180
  ? -.071+(missionLandingY+.071)*(z-toe)/(back-toe)
  : -.078*(-156-z)/1.65;

export function allowMissionCrossing(extend) {
  // Keep the approach inside the sidewalk along the Audiffred's end wall.
  extend(-206.7,-203.55,-154,-144.7);
  for(let z=-195;z<-152;z+=2) {
    const x=crossingX(z);
    extend(x-1.60,x+1.60,z,z+2);
  }
}

// Cap and battered nose shared by the two sides of the boulevard.
// Keep the whole bevel inside the footway. Register its inclined faces
// against the same diagonal used by the renderer.
function pierCurb(ground,mat,[x,z,h],[u,v,k],side,road){
  const profile=(x,z,y)=>[
    [x,y,z+side*.29],[x,y,z+side*.032],
    [x,y-.014,z+side*.008],[x,road,z],
  ];
  const a=profile(x,z,h),b=profile(u,v,k);
  for(let i=1;i<a.length;i++) ground.quad(mat,a[i-1],b[i-1],b[i],a[i]);
}

// Between Mission and Howard the cycle track bends away from the
// promenade. Fill the variable-width gap up to the Mission ramp.
function pierFrontage(batch,ground,{concrete,white,roads}) {
  const channel=concrete.clone();
  const approach=BIKEWAY.slice(4);
  // The cool grey edge band and dark gutter continue through the
  // change from the plaza paving to the narrower promenade.
  const curb=concrete.clone();
  curb.color.set('#d1cfc8');
  channel.color.set('#96999a');
  const cap=missionLandingY+.004,road=-.071;
  for(let i=1;i<approach.length;i++){
    const [a,az]=approach[i-1], [b,bz]=approach[i];
    const za=az-1.60,zb=bz-1.60;
    // Follow the apron edge from the ramp to the end of the plaza.
    // Grade the strip outside the plaza down to the promenade level.
    const back=x=>promenadeZ(x)+1.82;
    const apron=x=>-189.1+1.1*(x+185.8)/47.3;
    if(a>=-185.8){
      const split=a< -138.5 ? Math.min(b,-138.5) : a;
      const seam=za+(zb-za)*(split-a)/(b-a);
      if(a<split){
        const gap=za-.29-apron(a);
        const endGap=seam-.29-apron(split);
        if(gap<0){
          // The curb initially overlaps the plaza. Start the infill
          // at their intersection so the first pour never folds over.
          const start=a-(split-a)*gap/(endGap-gap);
          ground.floor(concrete,[[start,apron(start)],[split,seam-.29],[split,apron(split)]],
            (x,z)=>missionLandingY+(cap-missionLandingY)*(z-apron(x))/endGap);
        }else{
          ground.quad(concrete,[a,missionLandingY,apron(a)],[a,cap,za-.29],
            [split,cap,seam-.29],[split,missionLandingY,apron(split)]);
        }
      }
      if(split<b){
        const start=split===-138.5 ? [split,missionLandingY,apron(split)] : [split,.025,back(split)];
        ground.quad(concrete,start,[split,cap,seam-.29],
          [b,cap,zb-.29],[b,.025,back(b)]);
      }
    }
    pierCurb(ground,curb,[a,za,cap],[b,zb,cap],-1,road+.004);
    ground.quad(channel,[a,road+.004,za],[a,road+.009,za+.22],
      [b,road+.009,zb+.22],[b,road+.004,zb]);
  }
  // Follow the green surfacing in the SFMTA Howard view. Pour the
  // two halves to a low crown, dropping to the drainage pan at the
  // curb and to the asphalt shoulder on the traffic side. Ease the
  // crown out at both ends of the run. Crossfall is estimated.
  const track=roads.clone();
  track.color.set('#a3ffcd');
  track.emissive.set('#35614c');
  track.emissiveIntensity=.56;
  const section=([x,z])=>{
    const crown=Math.min(1,(x-approach[0][0])/10,(approach.at(-1)[0]-x)/10);
    const pt=(d,rise)=>[x,road+rise,z+d];
    // Keep the first half metre low alongside the curb.
    return [pt(-1.38,.009),pt(-1.36,.010),pt(-1.08,.010),
      pt(.03,.010+.019*crown),pt(1.42,.010),pt(1.6,0)];
  };
  let prev=section(approach[0]);
  for(const point of approach.slice(1)){
    const next=section(point);
    for(const [j,mat] of [channel,track,track,track,roads].entries()){
      ground.quad(mat,prev[j],next[j],next[j+1],prev[j+1]);
    }
    prev=next;
  }
  for(const offset of [-1.36,1.42]){
    batch.strip(white,approach.map(([x,z])=>[x,z+offset]),.10,road+.016);
  }
}

// Landward edge seen across the tracks from Pier 14. Follow the edge
// of the 10.8 m carriageway back to the existing Mission corner. The
// concrete cap, crossfall and drainage pan dimensions are estimates.
function pierShopfronts(batch,ground,{roads,concrete}){
  // Continue along the street.json centreline past the YMCA. The previous
  // transverse end face cut through the entrance pavement. Follow the
  // mapped bend before easing the section back to the existing street.
  const axis=[[-189,-163.22],[-174.1,-161.8],[-168.62,-161.49],[-104.67,-158.04],
    [-96.194,-157.606],[-89.481,-157.276],[-80.516,-156.342],[-66.475,-154.47]];
  const curb=axis.map(([x,z],i)=>[x,i===0?-157:z+5.33]);
  const pan=concrete.clone();
  pan.color.set('#b4b5b6');
  for(let i=1;i<curb.length;i++){
    const [x,z]=curb[i-1],[u,v]=curb[i];
    const band=(a,b)=>[[x,z+a],[u,v+a],[u,v+b],[x,z+b]];
    // Split at the change in crossfall so the ground query and the
    // rendered triangle planes agree, including the level Mission joint.
    const h=i===1?0:.035, back=-142.9;
    const height=px=>h+(.035-h)*(px-x)/(u-x);
    const left=[x,z+.29],right=[u,v+.29];
    ground.floor(concrete,[[x,back],left,[u,back]],(px,pz)=>h*(back-pz)/(back-left[1]));
    ground.floor(concrete,[left,right,[u,back]],(px,pz)=>{
      const t=(px-x)/(u-x), edge=left[1]+t*(v-z);
      return height(px)-.035*(pz-edge)/(back-right[1]);
    });
    pierCurb(ground,concrete,[x,z,h],[u,v,.035],1,-.074);
    ground.floor(pan,band(-.42,0),(px,pz)=>-.074+(pz-z-(v-z)*(px-x)/(u-x))*.007/.42);
    // Join the lower base slab behind the line of the buildings.
    if(x>=-104.67)ground.quad(concrete,[x,0,back],[u,0,back],[u,-.17,back+2],[x,-.17,back+2]);
    // Bridge the wedge between the surveyed corner and the road strip.
    if(i===1)ground.floor(roads,band(-1.15,0),-.084);
  }
  // Estimated transition lengths. Keep the gutter on the carriageway
  // and run out the lip before grading down to the lower concrete slab.
  const [end,z]=curb.at(-1);
  const sections=[[end,z,.035,0,-.074],[end+5,z+1.20,-.085,-.085,-.085],
    [end+10,z+2.4,-.17,-.17,-.17]];
  function profile([x,edge,cap,back,road]){
    const rise=cap-road;
    return [[x,road-.007,edge-.42],[x,road,edge],
      [x,cap-Math.min(.014,rise),edge+.008],[x,cap,edge+.032],
      [x,cap,edge+.29],[x,back,-142.9],[x,-.17,-140.9]];
  }
  for(let i=1;i<sections.length;i++){
    const a=profile(sections[i-1]),b=profile(sections[i]);
    for(let j=0;j<a.length-1;j++){
      ground.quad(j===0?pan:concrete,a[j],b[j],b[j+1],a[j+1]);
    }
  }
}

// The two palm rows sit on concrete reservations beside the embedded
// rails in the Howard view. Fit their outer curbs to the mapped trees,
// leaving the Mission zebra and the flangeways at carriageway grade.
function pierMedian(ground,concrete,tracks){
  const road=-.085, bed=-.079, cap=.045;
  const edge=concrete.clone();
  edge.color.set('#b4b5b6');
  // Back the seam where the track centrelines diverge by more than
  // one slab width. Stay below the embedded rails and their paving.
  ground.floor(concrete,[...tracks[0].slice(2,6),...tracks[1].slice(2,5).reverse()],-.09);
  for(const [i,path] of tracks.entries()){
    const side=i===0?1:-1;
    const axis=x=>{
      const j=path.findIndex(p=>p[0]>=x);
      const [a,z]=path[j-1], [b,v]=path[j];
      return z+(v-z)*(x-a)/(b-a);
    };
    // Ease each end down to the road. Keep the inside bevel within
    // the existing track bed so the edge never exposes the base slab.
    const section=(x,width,rise)=>{
      const z=axis(x), h=bed+(cap-bed)*rise;
      const pt=(d,y)=>[x,y,z+side*d];
      return [pt(1.56,bed),pt(1.66,h),pt(width-.29,h),
        pt(width-.04,h),pt(width,h-.016*rise),pt(width+.025,road)];
    };
    const width=i===0?4.42:4.86;
    const sections=[section(-198,2.1,0),section(-196,width-.42,1),
      ...path.filter(([x])=>x>-196 && x<-99).map(([x])=>section(x,width,1)),
      section(-99,width-.42,1),section(-97,2.1,0)];
    for(let k=1;k<sections.length;k++){
      const a=sections[k-1], b=sections[k];
      for(let j=1;j<a.length;j++){
        ground.quad(j===2?concrete:edge,a[j-1],b[j-1],b[j],a[j]);
      }
    }
  }
}

export function buildMissionCrossing(batch, ground, shore, mats) {
  const {roads, concrete, walk, white, dark, frame, joint} = mats;
  // Paths run from the street.json carriageways toward Mission. The
  // indexed vertex is the last one already paved by HowardFrontage.
  const joins = [
    [1,[[-104.673,-158.036],[-168.615,-161.486],[-174.1,-161.8],[-203.5,-164.6],[-216.6,-165.7],[-236,-168.0]]],
    [2,[[-35.582,-174.016],[-55.929,-175.22],[-180.996,-181.504],[-197.5,-183],[-203.2,-183.8],[-215.2,-184.5],[-235,-186.8]]],
  ];
  for(const [i,path] of joins) {
    ground.strip(roads,path.slice(i),10.8,-.085);
    // Each road stops perpendicular to its own heading. Back the seam
    // just below both strips so no concrete shows through the bend.
    const [x,z]=path[i];
    const inset=([u,v])=>[x+(u-x)*.05,z+(v-z)*.05];
    ground.strip(roads,[inset(path[i-1]),path[i],inset(path[i+1])],10.8,-.086);
    laneDashes(batch,white,path,i===1);
  }
  ground.strip(roads,[[-213.1,-149],[-215.3,-155.2],[-216.6,-165.7],[-215.2,-184.5]],11,-.095);
  ground.floor(concrete,[[-207.65,-145.05],[-203,-145.05],[-189,-145.1],[-189,-157.0],
    [-201.5,-156.4],[-206.6,-156],[-207.35,-154]],0);

  // Fill the promenade all the way to the seawall so its mapped walking line
  // and the older shore-side path share one continuous paved surface.
  for(let i=1;i<PROMENADE.length;i++) {
    const [a,az]=PROMENADE[i-1],[b,bz]=PROMENADE[i];
    ground.floor(walk,[[a,az+1.95],[b,bz+1.95],[b,shore(b)+.1],[a,shore(a)+.1]],.02);
  }
  ground.strip(walk,[PROMENADE[0],PROMENADE[1],PROMENADE[2]],4.1,.025);
  ground.strip(roads,BIKEWAY,3.2,-.071);
  pierFrontage(batch,ground,mats);
  pierShopfronts(batch,ground,mats);
  const crossing=BIKEWAY.slice(missionBikeLink.length-1,5);
  for(const offset of [1.42,-1.36]){
    const stripe=offsetPath(crossing,Math.sign(offset)*1.56);
    const [x,z]=crossing.at(-1);
    stripe[stripe.length-1]=[x,z+offset];
    batch.strip(white,stripe,.10,-.059);
  }
  const median = TRACKS.slice(0,2);
  for(const path of median)ground.strip(concrete,path,3.7,-.079);
  pierMedian(ground,concrete,median);

  const endPatch=(z0,z1,mat,height) => ground.floor(mat,[[crossingX(z0)-1.87,z0],[crossingX(z0)+1.87,z0],
    [crossingX(z1)+1.87,z1],[crossingX(z1)-1.87,z1]],height);
  endPatch(-152.8,-156,concrete,0);
  endPatch(-156,-157.65,concrete,rampHeight);
  // Flush crossing through the surface tracks, with the rail grooves above the paint.
  endPatch(-157.65,-190.55,roads,-.078);
  endPatch(toe,back,concrete,rampHeight);
  for(const side of [-1,1]){
    const [x,z]=rampEdge(toe,side), [u,v]=rampEdge(back,side);
    const [a,b]=missionCut[side>0?0:3];
    const t=(px,pz)=>((px-u)*(b-v)-(pz-v)*(a-u))/((x-u)*(b-v)-(z-v)*(a-u));
    ground.floor(concrete,[[u,v],[x,z],[a,b]],(px,pz)=>missionLandingY-(missionLandingY+.071)*t(px,pz));
    batch.quad(joint,[x,-.071,z],[a,-.071,b],[a,missionLandingY,b],[x,-.071,z]);
  }
  for(const [start,end] of [[-158.12,-169.6],[-177.7,-187.0],[-187.1,-190.4]]) {
    for(let z=start;z>end;z-=1.28){
      const x=crossingX(z);
      batch.strip(white,[[x-1.62,z],[x+1.62,z]],.43,-.056);
    }
    for(const d of [-1.71,1.71])batch.strip(white,[[crossingX(start)+d,start],[crossingX(end)+d,end]],.085,-.056);
  }
  // Keep the paint off the tiles and the full plate on the ramp.
  for(const [lip,dir] of [[-157.65,1],[toe,-1]]){
    const edge=(d,side)=>{
      const z=lip+dir*d;
      return [crossingX(z)+side*1.58,z];
    };
    warningPanel(batch,[edge(.10,-1),edge(.10,1),edge(.70,1),edge(.70,-1)],rampHeight);
  }
  for(const x of [-212,-195]) {
    const z=x< -203?-189.5:-188;
    batch.strip(white,[[x,z-.52],[x+.52,z],[x-.06,z+.46]],.095,-.054);
  }
  // Embedded standard-gauge streetcar rails and their flangeways.
  for(const path of TRACKS)for(const offset of [-.7175,.7175]) {
    const rail=offsetPath(path,offset);
    batch.strip(dark,rail,.14,-.049);
    batch.strip(frame,rail,.061,-.045);
  }
  // Suspended contact lines follow the rails. Cross-spans meet tapered median poles.
  const wire=(a,b) => {
    batch.quad(dark,a,b,[b[0],b[1]+.024,b[2]],[a[0],a[1]+.024,a[2]]);
    batch.quad(dark,a,b,[b[0]+.022,b[1],b[2]+.012],[a[0]+.022,a[1],a[2]+.012]);
  };
  for(const path of TRACKS) for(let i=1;i<path.length;i++) {
    const [x,z]=path[i-1], [u,v]=path[i];
    wire([x,5.88,z],[u,5.88,v]);
  }
  for(const [x,z] of [[-225,-174.2],[-184,-171.5],[-145,-168.7],[-102,-167],[-66,-165]]) {
    const base=.125, tip=.072;
    for(let j=0;j<8;j++) {
      const pt=(k,y,r)=>[x+r*Math.cos(k*Math.PI/4),y,z+r*Math.sin(k*Math.PI/4)];
      batch.quad(frame,pt(j,-.08,base),pt(j+1,-.08,base),pt(j+1,7.2,tip),pt(j,7.2,tip));
    }
    for (const path of median) {
      const i=path.findIndex(p=>p[0]>=x);
      if(i<=0)continue;
      const [a,b]=path[i-1], [c,d]=path[i];
      wire([x,7.14,z],[x,5.90,b+(d-b)*(x-a)/(c-a)]);
    }
  }
  for(const path of median) {
    batch.strip(joint,offsetPath(path,-1.6),.045,-.071);
    batch.strip(joint,offsetPath(path,1.6),.045,-.071);
  }
}
