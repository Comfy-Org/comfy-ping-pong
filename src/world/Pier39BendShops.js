// Building B at the bend. The boardwalk photograph by Kingofthedead
// (Wikimedia Commons) shows three lower lights and an arched sash above
// the counter. Heights, rear roof depths and window reveals are estimates.
import {broadwayBrick} from './BroadwayCorner.js';
import {beam} from './WaterfrontFixtures.js';
import {pier39Courses} from './Pier39WestEntrance.js';

function fanlight(batch,f,mid,spring,radius,{glass,trim,siding,reveal}){
  const p=(r,i,d)=>f.point(mid+r*Math.cos(i*Math.PI/20),spring+r*Math.sin(i*Math.PI/20),d);
  const center=f.point(mid,spring,-.12);
  for(let i=0;i<20;i++){
    const a=p(radius,i,-.12),b=p(radius,i+1,-.12);
    batch.triangle(glass,center,a,b);
    batch.quad(reveal,a,b,p(radius,i+1,.07),p(radius,i,.07));
    const l=p(radius+.12,i,0),r=p(radius+.12,i+1,0);
    batch.quad(trim,p(radius,i,.07),p(radius,i+1,.07),r,l);
    batch.quad(siding,l,r,[r[0],spring+radius+.12,r[2]],[l[0],spring+radius+.12,l[2]]);
    beam(batch,trim,p(.52*radius,i,-.07),p(.52*radius,i+1,-.07),.038);
  }
  for(const i of [5,10,15])beam(batch,trim,p(.52*radius,i,-.07),p(radius,i,-.07),.047);
}

function counterGable(batch,f,m){
  const {siding,shingle,trim,reveal,glass}=m;
  const L=f.length,mid=L/2,eave=9.67,peak=11.46,back=-9.9;
  const p=(x,y,d)=>f.point(x,y,d);
  const radius=.98,spring=8.02,head=spring+radius+.12;
  // Leave real openings in the lap siding. Recess the glass behind the
  // casing so the sky is visible in the fanlight from either approach.
  function sash(half,lo,hi,arched){
    const l=mid-half,r=mid+half;
    f.panel(siding,0,l-.12,lo,hi);
    f.panel(siding,r+.12,L,lo,hi);
    f.panel(glass,l,r,lo,hi,-.12);
    for(const x of [l,r]){
      f.box(reveal,x-.025,x+.025,lo,hi,-.13,.015);
      const u=x===l?x-.12:x;
      f.box(trim,u,u+.12,lo,hi,-.025,.07);
    }
    for(const sign of [-1,1]){
      const x=mid+sign*half/3;
      f.box(trim,x-.041,x+.041,lo,hi,-.125,.034);
    }
    f.box(trim,l-.16,r+.16,lo-.13,lo+.05,-.15,.14);
    f.box(trim,l-.12,r+.12,hi-.10,hi,-.14,.08);
    if(!arched)f.box(trim,l,r,lo+.82,lo+.865,-.12,.01);
  }
  f.panel(siding,0,L,2.63,4.02);
  sash(1.48,4.02,5.78,false);
  f.panel(siding,0,L,5.78,6.52);
  sash(radius,6.52,spring,true);
  f.panel(siding,0,mid-radius-.12,spring,head);
  f.panel(siding,mid+radius+.12,L,spring,head);
  fanlight(batch,f,mid,spring,radius,m);
  f.panel(siding,0,L,head,eave);
  f.panel(siding,0,L,6.74,eave,back);
  for(const d of [0,back]){
    batch.triangle(siding,p(0,eave,d),p(L,eave,d),p(mid,peak,d));
  }
  for(const x of [0,L]){
    const sign=x===0?-1:1;
    batch.quad(siding,p(x,6.74,back),p(x,6.74,0),p(x,eave,0),p(x,eave,back));
    f.box(trim,x-.07,x+.07,3.33,eave,-.09,.08);
    f.box(trim,x-.13,x+.13,eave-.15,eave,back,.16);
    const end=d=>p(x+sign*.14,eave-.07,d),ridge=d=>p(mid,peak,d);
    batch.quad(shingle,end(.16),ridge(.16),ridge(back),end(back));
    beam(batch,trim,end(.16),ridge(.16),.18);
  }
}

// Lower pitched wings die into the taller counter block. Keep the
// perimeter and the boardwalk grade from the original OSM shell.
export function buildBendShops(batch,wall,xy,solid,ring,east,glass,trim){
  const face=i=>wall(xy(ring[i]),xy(ring[(i+1)%ring.length]));
  const f=face(9);
  const siding=pier39Courses(solid,f,false);
  siding.color.set('#4a3934');siding.emissive.set('#241b19');
  const shingle=pier39Courses(solid,f,true);
  const reveal=solid('#3e3530');
  const m={siding,shingle,trim,reveal,glass};
  counterGable(batch,f,m);
  eastShops(batch,wall,xy,east,solid,m);
  // Keep the flat infill roof behind the recessed sash.
  const cap=ring.map(xy);
  for(const i of [9,10]){
    const [x,,z]=f.point(i===9?0:f.length,0,-.3);
    cap[i]=[x,z];
  }
  batch.floor(reveal,cap,6.74);
  const cedar=siding.clone();
  cedar.color.set('#9c795e');cedar.emissive.set('#413429');
  for(let i=0;i<ring.length;i++){
    if(i===9)continue;
    const w=face(i);
    w.panel(i===8||i===10 ? siding : cedar,0,w.length,.048,6.74);
    if(i!==8&&i!==10)w.box(trim,0,w.length,6.62,6.76,-.08,.08);
  }
  // Shed along the angled entrance, then a cross gable at the setback.
  const p=(x,y,z)=>f.point(x,y,z);
  const q=(i,h)=>{const [x,z]=xy(ring[i]);return [x,h,z];};
  const hip=p(-5.34,8.34,-9.82),joint=p(0,8.34,-9.82);
  batch.quad(shingle,q(7,6.76),q(8,6.76),joint,hip);
  batch.triangle(shingle,q(6,6.76),q(7,6.76),hip);
  const heel=p(-5.34,6.74,-9.82);
  batch.triangle(cedar,q(6,6.76),hip,heel);
  batch.quad(cedar,heel,hip,joint,p(0,6.74,-9.82));
  const end=face(11),L=end.length;
  const g=(u,y,d)=>end.point(u,y,d);
  for(const d of [0,-8]){
    batch.triangle(cedar,g(0,6.74,d),g(L,6.74,d),g(L/2,8.61,d));
  }
  for(const u of [0,L]){
    const edge=d=>g(u,6.76,d),ridge=d=>g(L/2,8.61,d);
    batch.quad(shingle,edge(.18),ridge(.18),ridge(-8),edge(-8));
    beam(batch,trim,edge(.18),ridge(.18),.15);
  }
  return f;
}

// Opposite the counter, the same photo shows a stepped timber frontage
// over arched brick bays. Follow the existing east outline all the way
// around the clipped marina corner. The hidden roof returns are estimates.
function eastShops(batch,wall,xy,ring,solid,m){
  const {shingle,glass,trim,reveal}=m;
  const face=i=>wall(xy(ring[i+1]),xy(ring[i]));
  const brown=m.siding.clone();
  brown.color.set('#966f55');brown.emissive.set('#574337');
  const brick=broadwayBrick(solid,face(13));
  const shaded=glass.clone();
  shaded.color.set('#263137');
  shaded.reflectivity=.135;
  const canvas=solid('#e4ad39'),timber=solid('#795039');
  const at=(point,h)=>{const [x,z]=xy(point);return [x,h,z];};
  const eave=9.68,ridge=11.04;
  const roofPlan=[...ring.slice(11,20),[27.48,-74.86]];
  // Hip the two ends into a shared ridge. Keep the roof above the
  // existing shell cap and entirely within the building outline.
  const peaks=[[24.12,-75.91],[25.56,-80.93],[28.63,-86.61]].map(q=>at(q,ridge));
  const spine=[0,1,1,2,2,2,2,2,1,0];
  for(let i=0;i<roofPlan.length;i++){
    const j=(i+1)%roofPlan.length,a=roofPlan[i],b=roofPlan[j];
    const w=wall(xy(b),xy(a)),L=w.length;
    const u=at(a,eave),v=at(b,eave);
    batch.triangle(shingle,u,v,peaks[spine[j]]);
    if(spine[i]!==spine[j])batch.triangle(shingle,u,peaks[spine[j]],peaks[spine[i]]);
    w.box(trim,0,L,eave-.17,eave,-.12,.14);
    if(i>=5)w.panel(brown,0,L,6.85,eave);
    if(i>=2&&i<=7)w.panel(reveal,0,L,-2.45,.05);
  }
  function sash(w,a,b,y,h,n,d){
    w.panel(y<1 ? shaded : glass,a,b,y,h,d);
    for(let k=0;k<=n;k++){
      const x=a+(b-a)*k/n;
      w.box(trim,x-.048,x+.048,y,h,d-.04,d+.065);
    }
    for(const level of [y,h])w.box(trim,a-.09,b+.09,level-.062,level+.062,d-.05,d+.11);
    w.box(trim,a,b,h-.62,h-.58,d,d+.045);
  }
  // Share a folded corner between adjacent canvas panels. At the
  // outer ends close the canopy with a triangular fabric return.
  const awnings=[];
  function awning(a,b){
    batch.quad(canvas,a[0],b[0],b[1],a[1]);
    batch.quad(canvas,a[1],b[1],b[2],a[2]);
  }
  for(let i=11;i<=15;i++){
    const w=face(i),L=w.length,mid=L/2;
    w.panel(timber,0,L,.048,3.41,-.18);
    w.panel(brick,0,L,3.41,6.85,-.18);
    w.panel(brown,0,L,6.85,eave,-.18);
    for(const x of [0,L])w.box(trim,x-.067,x+.067,.05,eave,-.29,.045);
    w.box(reveal,0,L,.048,.26,-.19,0);
    w.box(timber,0,L,3.24,3.55,-.19,.09);
    w.box(trim,0,L,6.52,6.83,-.19,.08);
    if(i>=14){
      // Narrow lights on the two water-facing returns above the plinth.
      w.panel(shaded,.21,L-.21,3.86,6.17,-.085);
      sash(w,.24,L-.24,7.24,9.23,1,-.06);
      continue;
    }
    const span=L-.68;
    sash(w,.34,L-.34,.38,2.63,Math.round(span/1.14),-.07);
    w.box(reveal,.12,L-.12,2.7,3.24,-.15,.11);
    // The yellow canopy folds around the corner above the clear lane.
    for(const x of [L-.13,.13]){
      const u=x<1 ? .23 : L-.23;
      awnings.push([w.point(x,3.43,.04),w.point(u,2.83,1.26),w.point(u,2.69,1.26)]);
    }
    if(i===13){
      const radius=1.29,spring=7.96;
      // A single half-round upper window over the broad display.
      w.panel(shaded,mid-2.88,mid+2.88,3.72,6.23,-.08);
      w.box(trim,mid-2.88,mid+2.88,5.67,5.74,-.10,.02);
      for(const x of [mid-2.91,mid,mid+2.91])w.box(trim,x-.064,x+.064,3.64,6.32,-.10,.01);
      for(const h of [3.65,6.27])w.box(trim,mid-3,mid+3,h,h+.09,-.11,.03);
      fanlight(batch,w,mid,spring,radius,{...m,siding:brown});
      // Backing stops short of the recessed glass.
      w.panel(glass,mid-radius,mid+radius,7.06,spring,-.12);
      for(const x of [mid-radius,mid,mid+radius])w.box(trim,x-.06,x+.06,7.02,spring,-.13,.05);
      for(const y of [7.03,spring])w.box(trim,mid-radius-.09,mid+radius+.09,y-.05,y+.05,-.14,.08);
    }else{
      const r=1.16;
      w.panel(glass,mid-r,mid+r,3.61,5.21,-.12);
      for(const x of [mid-r,mid,mid+r])w.box(reveal,x-.052,x+.052,3.56,5.24,-.15,.01);
      fanlight(batch,w,mid,5.21,r,{...m,siding:brick,trim:reveal});
      w.box(reveal,mid-r,mid+r,5.16,5.25,-.14,.08);
      sash(w,mid-1.06,mid+1.06,7.12,9.26,2,-.08);
    }
  }
  for(let i=1;i<awnings.length;i++)awning(awnings[i-1],awnings[i]);
  for(const [top,,lip] of [awnings[0],awnings.at(-1)])
    batch.triangle(canvas,top,lip,[top[0],lip[1],top[2]]);
  // Return along the lower covered shops toward the existing bakery.
  for(const i of [6,7,8,9,10]){
    const w=face(i),L=w.length;
    if(L<1.8){
      w.panel(brown,0,L,.055,6.72,.03);
      w.box(trim,0,L,3.2,3.48,.035,.14);
      continue;
    }
    const n=Math.round(L/1.32);
    sash(w,.16,L-.16,.41,2.64,n,.07);
    sash(w,.22,L-.22,4.12,6.23,n,.07);
    w.box(timber,0,L,3.22,3.5,-.04,.78);
    for(const x of [.08,L-.08])w.box(timber,x-.065,x+.065,3.49,6.84,.55,.68);
    w.box(trim,0,L,6.64,6.84,-.07,.85);
    if(i===9){
      batch.quad(shingle,w.point(0,6.84,.83),w.point(L,6.84,.83),
        w.point(L,8.13,-2.86),w.point(0,8.13,-2.86));
      for(const x of [0,L])batch.triangle(brown,w.point(x,6.84,.83),
        w.point(x,8.13,-2.86),w.point(x,6.84,-2.86));
      w.panel(brown,0,L,6.84,8.13,-2.86);
    }
  }
}
