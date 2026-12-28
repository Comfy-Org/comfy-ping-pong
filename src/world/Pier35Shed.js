// Pier 35 transit shed. The 2006 Port historic district survey, section 7,
// pp. 95–97, distinguishes the original west wall from the 1933 extension.
// Bays, apron width and roof finishes are fitted to the dock photo and aerial.
// https://www.sfport.com/files/2022-12/EmbarcaderoRegisterNominationSec7.pdf#page=96
import * as THREE from 'three';
import { facadeLettering } from './FacadeLettering.js';
import { turned } from './WaterfrontFixtures.js';

const eave = 8.2;
const eaves = [[0,eave],[.16,11.18],[.32,eave],[.32,11.3],[.5,14.1],
  [.68,11.3],[.68,eave],[.84,11.18],[1,eave]];

function tile(url,x,y) {
  const map=new THREE.TextureLoader().load(url);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=8; map.repeat.set(x,y);
  return map;
}

export function buildPier35Shed(batch,wall,parent,solid,near,far) {
  const boards=tile(new URL('./textures/pier-17-lagoon-siding.webp',import.meta.url).href,.21,.32);
  const roofMap=tile(new URL('./textures/pier-17-roof-finish.webp',import.meta.url).href,.08,.12);
  const corrugation=tile(new URL('./textures/pier-35-roller-steel.webp',import.meta.url).href,.29,.35);
  const west=wall(far[0],near[0]), east=wall(near[1],far[1]), end=wall(far[1],far[0]);
  roofMap.rotation=Math.atan2(-west.tz,west.tx);
  function roofFinish(tint){
    const mat=solid(tint);
    mat.map=roofMap; mat.userData.groundTiling=true;
    return mat;
  }
  const silver=roofFinish('#b8babc'), light=roofFinish('#dadbd8'), tar=roofFinish('#464b55');
  const trim=solid('#d1d0c7'), steel=solid('#898b84'), recess=solid('#434843');
  const glazing=solid('#505c60',.40), muted=solid('#6e7775',.43), paneFrame=solid('#8a8e88');
  const doorWhite=solid('#dddfd7'), apron=solid('#b4b2a9'), girder=solid('#544c46'), pile=solid('#7b7c77');
  const boardFinish=(w,tint,map)=>{
    const mat=solid(tint); mat.map=map;
    mat.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
    return mat;
  };
  function lightBank(w,a,b,lo,hi,columns,depth){
    w.panel(recess,a,b,lo,hi,depth);
    const pitch=(b-a)/columns;
    for(let i=0;i<columns;i++){
      const x=a+i*pitch;
      w.panel(i%4===1?muted:glazing,x+.045,x+pitch-.045,lo+.052,hi-.05,depth+.017);
    }
    w.panel(paneFrame,a,b,lo+(hi-lo)*.61,lo+(hi-lo)*.61+.040,depth+.030);
  }
  glazing.name=muted.name='Pier 35 shed window';
  function side(w,isWest){
    const plank=boardFinish(w,'#dbd8d2',boards);
    const roll=boardFinish(w,'#989d99',corrugation);
    roll.name='Pier 35 freight shutter';
    plank.emissive.set('#a5aeb8');plank.emissiveIntensity=.21;plank.emissiveMap=boards;
    const count=Math.round(w.length/8.7), pitch=w.length/count;
    w.panel(recess,0,w.length,.04,eave,-.32);
    for(let i=0;i<count;i++){
      const a=i*pitch,b=a+pitch,mid=(a+b)/2;
      const original=isWest && mid>w.length*.335;
      const galleryBay=isWest ? i===Math.floor(count*.335) : [ .35, .65 ].some(f=>i===Math.floor(count*f));
      const halfDoor=pitch*(original?.335:.275), left=mid-halfDoor,right=mid+halfDoor;
      const head=original?7.08:4.80, sill=original?4.61:2.56;
      for(const [lo,hi] of [[a,left],[right,b]]){
        const sideMid=(lo+hi)/2,wa=sideMid-.34,wb=sideMid+.34;
        w.panel(plank,lo,hi,.05,sill,0);
        w.panel(plank,lo,wa,sill,head,0);w.panel(plank,wb,hi,sill,head,0);
        lightBank(w,wa,wb,sill,head,1,-.065);
      }
      w.box(steel,left-.07,left+.016,.07,head,-.26,.05);
      w.box(steel,right-.016,right+.07,.07,head,-.26,.05);
      w.box(recess,left-.045,right+.045,head-.12,head,-.245,.025);
      w.box(trim,left-.09,right+.09,head,head+.13,-.26,.10);
      w.panel(roll,left,right,.07,head,-.18);
      // Several shutters stop above a pale pedestrian gate in the dock photograph.
      if(original && [1,4,7].includes(i%9)){
        w.panel(doorWhite,left+.035,right-.035,.075,2.13,-.156);
        for(const sign of [-1,1])lightBank(w,mid+sign*.54-.39,mid+sign*.54+.39,.12,2.02,1,-.138);
      }
      // The original inner west wall carries an almost continuous
      // band of translucent lights above the tall freight openings.
      if(original){
        const low=head+.21,high=eave-.26;
        w.panel(plank,a,b,head+.13,low,0);
        w.panel(plank,a,b,high,eave,0);
        w.panel(plank,a,a+.21,low,high,0);
        w.panel(plank,b-.13,b,low,high,0);
        lightBank(w,a+.21,b-.13,low,high,9,-.055);
        w.box(steel,a,b,low-.07,low,-.09,.06);
      }
      else{
        const low=5.72,high=7.33;
        w.panel(plank,a,b,head+.13,low,0);w.panel(plank,a,b,high,eave,0);
        for(const [lo,hi] of [[a,a+.32],[mid-.12,mid+.12],[b-.32,b]])w.panel(plank,lo,hi,low,high,0);
        lightBank(w,a+.32,mid-.12,low,high,3,-.055);lightBank(w,mid+.12,b-.32,low,high,3,-.055);
      }
      w.box(trim,a,a+.105,.07,eave,-.03,.085);
      if(galleryBay){
        w.box(plank,a+.5,b-.5,5.18,10.92,-4.28,.12);
        w.box(recess,mid-1.94,mid+1.94,5.45,9.9,.121,.17);
        w.panel(roll,mid-1.83,mid+1.83,5.54,9.79,.18);
        w.box(steel,a+.35,b-.35,10.89,11.04,-4.38,.24);
      }
    }
    w.box(trim,0,w.length,eave-.13,eave+.08,-.14,.16);
  }
  side(west,true);side(east,false);
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  function roofPoint(t,along,height){
    const [x,z]=mix(mix(far[0],far[1],t),mix(near[0],near[1],t),along);
    return [x,height,z];
  }
  for(let j=1;j<eaves.length;j++){
    const [a,h]=eaves[j-1],[b,k]=eaves[j];
    if(a===b){
      const start=mix(far[0],far[1],a), stop=mix(near[0],near[1],a);
      const run=a<.5?wall(start,stop):wall(stop,start);
      batch.quad(recess,roofPoint(a,0,h),roofPoint(a,0,k),roofPoint(a,1,k),roofPoint(a,1,h));
      for(let s=.22;s<run.length-.32;s+=4.25)
        lightBank(run,s,Math.min(s+4.09,run.length-.12),8.55,10.94,5,.045);
    }else{
      // Re-roofing seams run square to the pier even at the skewed street end.
      const cuts=t=>{
        const start=mix(far[0],far[1],t),stop=mix(near[0],near[1],t);
        const length=(stop[0]-start[0])*west.tx+(stop[1]-start[1])*west.tz;
        return [0,100/length,200/length,1];
      };
      const ac=cuts(a),bc=cuts(b);
      for(let i=0;i<3;i++){
        const outer=b<=.32 || a>=.68;
        const mat=outer && i>0?tar:(!outer && i===1?light:silver);
        batch.quad(mat,roofPoint(a,ac[i],h),roofPoint(b,bc[i],k),
          roofPoint(b,bc[i+1],k),roofPoint(a,ac[i+1],h));
      }
    }
  }
  const endBoards=boardFinish(end,'#ccc8ba',boards), endRoll=boardFinish(end,'#929587',corrugation);
  // Close each gable above the street building. Its back wall covers
  // the eaves below the parapet, including the skewed outer slopes.
  const parapet=11.12;
  for(let i=1;i<eaves.length;i++){
    const [a,h]=eaves[i-1],[b,k]=eaves[i];
    if(a===b || Math.max(h,k)<=parapet) continue;
    const join=a+(b-a)*(parapet-h)/(k-h);
    const base=t=>roofPoint(t,1,parapet);
    if(h<=parapet) batch.triangle(endBoards,base(join),base(b),roofPoint(b,1,k));
    else if(k<=parapet) batch.triangle(endBoards,base(a),base(join),roofPoint(a,1,h));
    else batch.quad(endBoards,base(a),base(b),roofPoint(b,1,k),roofPoint(a,1,h));
  }

  // Rear elevation, looking toward the city: a raised middle gable between
  // two roll-up bays, with an inset sign above the timber centre doors.
  for(let i=1;i<eaves.length;i++){
    const [a,h]=eaves[i-1],[b,k]=eaves[i];if(a===b)continue;
    batch.quad(endBoards,roofPoint(a,0,.055),roofPoint(a,0,h),roofPoint(b,0,k),roofPoint(b,0,.055));
  }
  for(const t of [.16,.5,.84]){
    const mid=end.length*t, central=t===.5, top=central?6.75:5.62;
    end.box(recess,mid-3.58,mid+3.58,.08,top,-.04,.12);
    end.panel(central?endBoards:endRoll,mid-3.47,mid+3.47,.095,top-.13,.13);
    if(central){
      lightBank(end,mid-3.42,mid+3.42,4.33,top-.18,8,.145);
      end.box(steel,mid-.05,mid+.05,.08,top-.15,.145,.17);
      end.box(recess,mid-3.24,mid+3.24,8.79,10.16,.08,.15);
      facadeLettering(parent,end,'PIER 35',mid,9.48,.17,5.98,.99,'#e5e4da');
    }
  }
  function dock(w,width,start,stop){
    w.box(apron,start,stop,-.37,.055,-.05,width);
    w.box(girder,start,stop,-.64,-.30,width-.56,width+.035);
    w.panel(recess,start,stop,-2.65,-.30,-.08);
    for(let s=start+1.15;s<stop-.38;s+=3.45){
      w.box(girder,s-.36,s+.36,-.90,-.37,.32,width-.10);
      for(const d of [width-.44,.82]){
        const [x,,z]=w.point(s,0,d);
        turned(batch,pile,x,z,[[-3.25,.32],[-1.25,.32],[-.91,.52],[-.68,.52]],8);
      }
    }
  }
  // The mapped pier is wider than the shed. Its service apron is scenery.
  dock(west,5.85,0,west.length-1.2);
  dock(east,5.85,1.2,east.length);
  dock(end,5.2,-5.85,end.length+5.85);
}
