// Local metres traced from OSM indoor corridor 1189071474. The operator's
// marketplace map confirms the two transverse public passages and restroom bays.
import { passageCenter, portalHalf, portalHead } from './FerryNorthArcade.js';
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import { turned } from './WaterfrontFixtures.js';

export const sidePassages = [
  {name:'North', portal:-passageCenter, westDoor:-69.5, eastDoor:-69.7,
    west:[-73.4,-65.0], mouth:[-73.2,-65.9], hall:[-72.25,-67.0], recess:-65.3,
    recessDepth:[39.1,46.4], wc:[40.7,44.8], fountain:[-67.2,46.9]},
  {name:'South', portal:passageCenter, westDoor:70.5, eastDoor:70.2,
    west:[66.5,74.2], mouth:[66.7,74.0], hall:[67.8,72.75], recess:65.9,
    recessDepth:[39.3,46.5], wc:[39.9,44.7], fountain:[68.2,46.1]},
];
const clearHalf=1.14;
const westV=17.3, eastV=56.2;
const zone={id:'ferry-side-passage',name:'Ferry Building · Ferry Passage'};

export function passageZone(u,v) {
  if(v<westV || v>eastV || (v>=21.45 && v<=29.15))return null;
  return sidePassages.some(p=>{
    const [lo,hi]=boundsAt(p,v);
    return u>=lo && u<=hi;
  })?zone:null;
}

function boundsAt(p,v){
  if(v<21.45)return p.west;
  if(v<32.2)return p.mouth;
  if(v>=p.recessDepth[0] && v<=p.recessDepth[1])
    return [Math.min(p.hall[0],p.recess),Math.max(p.hall[1],p.recess)];
  return p.hall;
}

// Keep cladding and storefronts on either side of a mapped opening.
export function outsideOpenings(lo,hi,openings){
  let at=lo;
  const spans=[];
  for(const [a,b] of openings){
    if(b<=at)continue;
    if(a>=hi)break;
    if(at<a)spans.push([at,a]);
    at=Math.max(at,b);
  }
  if(at<hi)spans.push([at,hi]);
  return spans;
}
function sections(p) {
  const [a,b]=p.recessDepth;
  return [[westV,21.45],[29.15,32.2],[32.2,a],[a,b],[b,eastV]].map(([v,z])=>[...boundsAt(p,(v+z)/2),v,z]);
}

export function allowSidePassages(rect,point,extend,colliders,block) {
  for(const p of sidePassages){
    // Keep the full portal open across the apron, then taper to the doors.
    const left=Math.max(p.west[0],p.portal-portalHalf+.35);
    const right=Math.min(p.west[1],p.portal+portalHalf-.35);
    allowFootprint(rect(left,right,-5.7,11.3),extend,.12);
    allowFootprint([point(left,9.7),point(right,9.7),
      point(p.westDoor+1.45,17.2),point(p.westDoor-1.45,17.2)],extend,.12);
    for(const [a,b,v,z] of sections(p))
      allowFootprint(rect(a,b,v+.02,z-.02),extend,.14);
    for(const v of [21.45,29.15,32.2,...p.recessDepth]){
      const x=v<25?p.westDoor:p.eastDoor;
      allowFootprint(rect(x-1.55,x+1.55,v-1.4,v+1.4),extend,.10);
    }
    for(const [x,v,bounds] of [[p.westDoor,westV,p.west],[p.eastDoor,eastV,p.hall]]){
      allowFootprint(rect(x-clearHalf,x+clearHalf,v-1.5,v+1.5),extend,.08);
      const stop=v+(v===westV?1:-1)*1.03;
      for(const jamb of [x-clearHalf,x+clearHalf])
        block(colliders,rect(jamb-.035,jamb+.035,Math.min(v,stop),Math.max(v,stop)),'open passage door');
      for(const [a,b] of outsideOpenings(...bounds,[[x-clearHalf,x+clearHalf]]))
        for(let u=a;u<b;u+=.6)block(colliders,rect(u,Math.min(u+.6,b),v-.06,v+.06),'passage door glass');
    }
    const [u,v]=p.fountain;
    block(colliders,rect(u-.24,u+.24,v-.29,v+.29),'drinking fountain');
  }
}

export function buildSidePassages(parent,batch,ground,solid,wall,point,rect,glass,stone) {
  const plaster=solid('#e0d7be'),metal=solid('#717775',.38);
  const base=solid('#736e65'),ceiling=solid('#dfd6c2'),door=solid('#8a7864');
  const lamp=solid('#fff0d0');lamp.emissive.set('#ffefd5');lamp.emissiveIntensity=.85;
  ceiling.emissive.set('#d0c8b6');ceiling.emissiveIntensity=.46;
  plaster.emissive.set('#cabda8');plaster.emissiveIntensity=.23;
  for(const p of sidePassages){
    const h=portalHead;
    batch.floor(ceiling,rect(...p.west,9.63,westV),h);
    for(const [a,b,v,z] of sections(p)){
      ground.floor(stone,rect(a,b,v,z),.052);
      batch.floor(ceiling,rect(a,b,v,z),h);
      for(const u of [a,b]){
        const face=wall(point(u,v),point(u,z));
        face.box(plaster,0,z-v,.05,h,-.065,.065);
        face.box(base,0,z-v,.05,.23,-.08,.08);
      }
      for(let d=v+.85;d<z;d+=1.32)batch.floor(base,rect(a,b,d,d+.013),.054);
      for(let d=v+1.2;d<z-.3;d+=3.5) batch.floor(lamp,rect((a+b)/2-.28,(a+b)/2+.28,d,d+.12),h-.018);
    }
    const cross=v=>wall(point(0,v),point(1,v));
    for(const v of [32.2,...p.recessDepth]){
      const prev=boundsAt(p,v-.1),next=boundsAt(p,v+.1),w=cross(v);
      for(let i=0;i<2;i++)if(prev[i]!==next[i])w.box(plaster,Math.min(prev[i],next[i]),Math.max(prev[i],next[i]),.052,h,-.06,.06);
    }
    for(const v of p.wc){
      const w=wall(point(p.recess,v-1),point(p.recess,v+1));
      w.box(metal,.42,1.58,.052,2.28,-.085,.085);
      w.box(door,.48,1.52,.055,2.22,-.102,.102);
      w.box(metal,.61,.82,.95,1.00,-.14,.14);
    }
    // The operator's map places restrooms in the alcove of both passages.
    const inward=p.recess>p.eastDoor?1:-1;
    const marker=wall(point(p.recess,42.4+.8*inward),point(p.recess,42.4-.8*inward));
    marker.box(base,0,1.6,1.51,1.86,-.12,.12);
    facadeLettering(parent,marker,'RESTROOMS',.8,1.685,.125,1.4,.27,'#f3ebde');
    const [fU,fV]=p.fountain,[x,z]=point(fU,fV);
    turned(batch,metal,x,z,[[.05,.12],[.64,.13],[.75,.23],[.81,.25],[.83,.21],[.77,0]],16);
    for(const [u,v,bounds] of [[p.westDoor,westV,p.west],[p.eastDoor,eastV,p.hall]]){
      const w=cross(v);
      for(const [a,b] of outsideOpenings(...bounds,[[u-clearHalf,u+clearHalf]])){
        w.panel(glass,a,b,.055,2.74);
        w.box(metal,a,b,.06,.21,-.06,.06);
      }
      for(const t of [bounds[0],u-clearHalf,u+clearHalf,bounds[1]])w.box(metal,t-.044,t+.044,.05,3.77,-.065,.065);
      w.panel(glass,...bounds,2.76,h);
      w.box(metal,...bounds,2.67,2.77,-.08,.08);
      // Paired hinged leaves held open against the jambs.
      for(const t of [u-clearHalf,u+clearHalf]){
        const entry=wall(point(t,v),point(t,v+(v===westV?1:-1)*1.03));
        entry.panel(glass,0,1.03,.12,2.63);
        entry.box(metal,.92,.955,.12,2.63,-.035,.035);
        entry.box(metal,.69,.72,.78,1.27,-.073,.073);
      }
      w.box(ceiling,...bounds,h,4.63,-.08,.08);
    }
    const lintel=wall(point(p.eastDoor+1.65,55.98),point(p.eastDoor-1.65,55.98));
    lintel.box(base,0,3.3,2.92,3.36,-.05,.05);
    facadeLettering(parent,lintel,p.name.toUpperCase()+' PASSAGE',1.65,3.14,.055,3,.32,'#f7efda');
  }
}
