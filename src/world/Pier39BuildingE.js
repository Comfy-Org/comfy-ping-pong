import {beam,finishPierTimber} from './WaterfrontFixtures.js';
import {pier39Courses} from './Pier39WestEntrance.js';
import plan from './Pier39EntrancePlan.json';

const start=plan.buildingE[4],end=plan.buildingE[3];
const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
const tx=(end[0]-start[0])/length,tz=(end[1]-start[1])/length;
export const buildingEPoint=(u,d)=>[start[0]+u*tx-d*tz,start[1]+u*tz+d*tx];
export const buildingEFrontage=length;

// The bridge photo looks along E's upper walk. The storefront photograph
// shows a stepped clapboard front, a dark pitched canopy and a small
// pediment. Heights and concealed pitches are estimates. Use one surveyed
// outline for both storefronts and the projecting bay above I Dock.
export function buildPier39BuildingE(batch,wall,project,solid,glass,display){
  const ring=plan.buildingE.map(project);
  const sides=ring.map((end,i)=>wall(ring[(i+1)%ring.length],end));
  const front=sides[3],p=(x,y,d)=>front.point(x,y,d);
  const siding=pier39Courses(solid,front,false);
  siding.color.set('#dededa');
  const cedar=siding.clone();
  cedar.color.set('#947d65');cedar.emissive.set('#554638');
  const shingles=pier39Courses(solid,front,true);
  shingles.color.set('#777e86');
  const trim=solid('#f0efe6'),reveal=solid('#726963'),cap=solid('#b3b8b6');
  const oak=solid('#795138'),soffit=solid('#584334');
  finishPierTimber(front,oak,soffit);
  trim.emissive.set('#868783');
  const windows=glass.clone();
  windows.transparent=true;windows.opacity=.43;windows.depthWrite=false;
  windows.reflectivity=.48;
  const eave=6.51,high=7.29,deck=3.53;
  // Split the roof at the shoulder of the projecting corner. The
  // membrane carries all the way out to the angled marina windows.
  const back=sides[4].length;
  const shoulder=(ring[4][0]-ring[0][0])*(-front.tz)+(ring[4][1]-ring[0][1])*front.tx;
  const [bx,,bz]=p(0,high,-shoulder);
  // Tuck the back edge under the last shingle course to absorb the
  // small difference in bearings of the two front walls.
  const [ex,,ez]=p(length,high,-shoulder+.07);
  batch.floor(cap,[[bx,bz],...ring.slice(5),ring[0],[ex,ez]],high);
  function pitch(f,left,right,near,far,y0,y1){
    const a=f.point(left,y0,near),b=f.point(right,y0,near);
    const c=f.point(right,y1,far),d=f.point(left,y1,far);
    batch.quad(shingles,a,b,c,d);
    const below=([x,y,z])=>[x,y-.09,z];
    batch.quad(soffit,below(a),below(b),below(c),below(d));
    f.box(trim,left,right,y0-.16,y0-.02,near-.12,near);
    f.box(cap,left,right,y0-.04,y0+.025,near-.13,near+.04);
    for(const x of [left,right])beam(batch,trim,f.point(x,y0-.07,near),f.point(x,y1-.07,far),.13);
  }
  pitch(front,-.17,length,.24,-shoulder,eave,high);
  const corner=sides[1],run=sides[0].length,peak=7.69;
  pitch(corner,-.12,corner.length+.13,.24,-run/2,eave,peak);
  pitch(corner,-.12,corner.length+.13,-run,-run/2,high,peak);
  beam(batch,cap,corner.point(-.13,peak,-run/2),corner.point(corner.length+.14,peak,-run/2),.08);
  for(const x of [0,corner.length]){
    const q=(y,d)=>corner.point(x,y,d);
    batch.quad(siding,q(eave,0),q(eave,-run),q(high,-run),q(peak,-run/2));
    batch.triangle(siding,q(eave,0),q(peak,-run/2),q(eave,.24));
  }
  const side=sides[4];
  batch.triangle(siding,p(0,eave,0),p(0,high,-shoulder),p(0,eave,-shoulder));
  side.panel(cedar,0,back-shoulder,eave,high);
  // The lower three shops already have their own doors and glazing.
  // Keep the short wall ends behind the gallery and leave the full
  // original opening under the cantilever between the two abutments.
  for(const i of [0,1,3])sides[i].panel(oak,0,sides[i].length,3.04,deck);
  for(const i of [5,13])sides[i].panel(cedar,0,sides[i].length,.048,deck);
  sides[6].panel(cedar,sides[6].length-.52,sides[6].length,.048,deck);
  sides[12].panel(cedar,0,sides[12].length-6.18,.048,deck);
  const [ax,,az]=sides[12].point(sides[12].length-6.18,deck,0);
  batch.floor(soffit,[...ring.slice(6,13),[ax,az]],3.51);

  // Return the cladding into real openings so that the sash and the
  // displays sit behind the wall plane, even when seen down the walk.
  function panes(f,a,b,base,top,lo,hi,count,paint,lens,door=false){
    const jamb=.14;
    f.box(paint,a,b,base,lo,-.21,0);
    f.box(paint,a,b,hi,top,-.21,0);
    for(const x of [a,b-jamb])f.box(trim,x,x+jamb,lo,hi,-.21,.022);
    f.panel(lens,a+jamb,b-jamb,lo,hi,-.18);
    if(lens===windows){
      // Keep the reflected gallery on the glazing, with the display
      // set back behind it so the two layers move independently.
      f.panel(door?soffit:display,a,b,lo,hi,-1.14);
      f.box(oak,a,b,lo-.03,lo,-1.15,-.20);
      f.box(soffit,a,b,hi,hi+.03,-1.15,-.20);
      for(const x of [a+.08,b-.08])f.box(oak,x-.05,x+.05,lo,hi,-1.15,-.20);
      if(!door)for(const y of [4.34,4.85,5.36]){
        f.box(oak,a+.14,b-.14,y,y+.055,-1.13,-.80);
      }
    }
    f.box(trim,a,b,lo-.065,lo+.03,-.20,.047);
    f.box(reveal,a+jamb,b-jamb,hi-.07,hi,-.20,-.018);
    for(let i=1;i<count;i++){
      const x=a+jamb+(b-a-2*jamb)*i/count;
      f.box(trim,x-.043,x+.043,lo,hi,-.20,-.06);
    }
    if(door){
      f.box(siding,a+jamb,b-jamb,lo,lo+.48,-.18,-.08);
      f.box(trim,a+jamb,b-jamb,lo+.46,lo+.54,-.19,-.05);
    }
    else if(paint===cedar)f.box(oak,a+jamb,b-jamb,hi-.43,hi-.38,-.20,-.08);
  }
  for(const i of [2,4]){
    const f=sides[i];
    panes(f,0,f.length,.048,deck,.38,2.57,Math.round(f.length/1.07),siding,display);
  }
  for(const i of [0,1,2,3,4]){
    const f=sides[i],n=f.length;
    if(i===3){
      panes(f,0,6.09,deck,eave,4.04,6.01,4,siding,windows);
      panes(f,6.09,8.87,deck,eave,4.04,6.01,2,siding,windows);
      panes(f,8.87,11.32,deck,eave,3.68,6.01,2,siding,windows,true);
      f.panel(siding,11.32,n,deck,eave);
    }else{
      panes(f,0,n,deck,eave,4.04,6.01,Math.round(n/1.37),siding,display);
    }
    f.box(trim,0,n,6,6.14,-.08,.045);
    f.box(reveal,0,n,6.30,6.36,0,.085);
    f.box(trim,0,n,6.36,6.43,-.06,.19);
    const divisions=Math.round(n/.55);
    for(let j=0;j<=divisions;j++){
      const x=n*j/divisions;
      f.box(trim,x-.023,x+.023,6.14,6.3,0,.031);
    }
  }
  // Raised square front with a returned cornice, and the smaller
  // triangular pediment over the recessed pair of glazed leaves.
  front.box(siding,.04,6.07,6.42,7.84,-2.18,.075);
  for(const x of [.04,5.93])front.box(trim,x,x+.14,6.43,7.76,0,.11);
  front.box(reveal,.01,6.10,7.71,7.77,-2.20,.135);
  front.box(trim,-.07,6.18,7.76,7.91,-2.28,.21);
  front.box(cap,-.15,6.26,7.91,7.98,-2.35,.30);
  const apex=10.1;
  batch.triangle(soffit,p(7.92,6.46,-1.9),p(12.28,6.46,-1.9),p(apex,7.31,-1.9));
  batch.triangle(siding,p(7.92,6.46,.25),p(12.28,6.46,.25),p(apex,7.31,.25));
  for(const x of [7.92,12.28]){
    beam(batch,trim,p(x,6.46,.28),p(apex,7.31,.28),.14);
    beam(batch,reveal,p(x+(apex-x)*.19,6.51,.26),p(apex,7.17,.26),.04);
    batch.quad(shingles,p(x,6.53,.32),p(apex,7.38,.32),p(apex,7.38,-1.9),p(x,6.53,-1.9));
  }
  front.box(trim,7.83,12.37,6.38,6.5,.12,.34);

  for(let i=5;i<=13;i++){
    const f=sides[i],n=f.length;
    const bay=i>=7 && i<=11;
    if(i===5 || i===13)f.panel(cedar,0,n,deck,high);
    else panes(f,0,n,deck,high,bay?4.19:4.48,bay?6.56:6.21,Math.round(n/1.2),cedar,glass);
    f.box(oak,0,n,3.49,3.74,-.24,.06);
    f.box(trim,0,n,3.74,3.81,-.06,.095);
    f.box(soffit,-.04,n+.04,6.78,7.04,-.08,.25);
    f.box(trim,-.07,n+.07,7.04,high,-.11,.29);
    f.box(cap,-.09,n+.09,high,high+.072,-.14,.32);
  }
}
