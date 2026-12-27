import { beam } from './WaterfrontFixtures.js';

export const dockBayCount=length=>Math.round(length/9.5);

// September 2025 NorCal Aerial Vision views from the bay. The aligned
// aerial puts the reroofing line near pier station 120. The western
// membrane, lower wing and shed meet along a single valley.
// Heights between the two gables and sizes of the flashings are estimates.
export function wingRoof(batch, front, dock, stepWall, gable, setback, bays, membrane, m) {
  const lastTruss=64, patch=28/bays, last=lastTruss/bays, step=(bays-2)/bays;
  const count=dockBayCount(dock.length);
  const covered=(count-2)*(dock.length/count);
  const western=membrane.clone();
  // The lower wing stays pale all the way to the receiving parapet.
  // Only the upper pitch has a dark repair in the September aerial.
  western.color.set('#c8cfd0');
  western.emissive.set('#84909b');
  const asphalt=membrane.clone();
  asphalt.color.set('#505562');
  asphalt.emissive.set('#333745');
  const lead=m.iron.clone();
  lead.color.set('#67747c');
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const lift=([x,y,z],h)=>[x,y+h,z];
  // Station zero lines up with the raised monitor. The annex ends
  // two dock bays beyond its canopy, short of the freight gable.
  const at=t=>setback+(covered-setback)*t/last;
  const join=dock.point(covered,7.54,-13.53);
  const corner=stepWall.point(0,7.12,0);
  const start=front.point(gable,7.54,-setback);
  const valley=t=>{
    if(t<=last)return mix(start,join,t/last);
    if(t<=step)return mix(join,corner,(t-last)/(step-last));
    return mix(corner,stepWall.point(stepWall.length,6.72,0),(t-step)/(1-step));
  };
  const curb=t=>t<=last ? dock.point(at(t),6.71,0)
    : mix(dock.point(covered,6.71,0),dock.point(dock.length,8.02,0),(t-last)/(step-last));
  const cross=(t,f)=>mix(valley(t),curb(t),f);
  const strip=(mat,a,b,l,r,h)=>batch.quad(mat,lift(cross(a,l),h),lift(cross(a,r),h),
    lift(cross(b,r),h),lift(cross(b,l),h));

  // The street parapet pitches towards the gable. Turn back to meet
  // the lower fascia over the long ribbon windows.
  const west=front.point(gable,6.75,0), high=front.point(front.length,7.86,0);
  // Split the windward hip on a diagonal so it meets both pitches.
  batch.triangle(western,west,high,start);
  batch.triangle(western,high,curb(0),start);
  batch.triangle(m.reveal,high,curb(0),front.point(front.length,6.65,0));
  beam(batch,lead,high,curb(0),.115);
  for(let i=0;i<lastTruss;i++){
    const a=i/bays,b=(i+1)/bays;
    strip(a<patch?western:membrane,a,b,0,1,0);
    // A dark channel, with a folded upstand along the lower roof.
    strip(m.sash,a,b,0,.026,.022);
    strip(lead,a,b,.026,.034,.065);
    batch.quad(lead,cross(a,.026),cross(b,.026),lift(cross(b,.026),.065),lift(cross(a,.026),.065));
  }
  // The parapet climbs above the canopy at the last two dock bays.
  // Here the roof reverses fall. Fold two planes along the high diagonal
  // visible in 0496 instead of twisting six strips through the transition.
  const hip=curb(step),low=curb(last);
  const apron=membrane.clone();
  apron.color.set('#d7e1ee');
  apron.emissive.set('#afbdcc');
  batch.triangle(apron,join,low,hip);
  batch.triangle(membrane,join,hip,corner);
  const fold=(a,b,halfWidth,h,mat)=>{
    const dx=b[0]-a[0],dz=b[2]-a[2],f=halfWidth/Math.hypot(dx,dz);
    const lip=([x,y,z],side)=>[x+side*dz*f,y+h,z-side*dx*f];
    batch.quad(mat,lip(a,-1),lip(b,-1),lip(b,1),lip(a,1));
  };
  fold(join,hip,.17,.033,western);
  fold(join,corner,.24,.039,lead);
  // Carry the low wing's sheet joints into the hip from the straight
  // run. Stop each one on the fold, clear of the parapet returns.
  for(let i=1;i<4;i++){
    const t=i/4;
    fold(mix(join,low,t),mix(join,hip,t),.042,.016,lead);
    fold(mix(join,hip,t),mix(corner,hip,t),.042,.016,lead);
  }
  strip(lead,patch-.002,patch,.034,1,.028);
  beam(batch,lead,west,start,.24);
  return { asphalt, patch, west, valley, step };
}
