// Level 1 in OSM's zero-based numbering. Ways 1232081317, 1232081304 and
// 1232081307 connect Fog Harbor, the transverse footbridge and Building Q.
import {addDiningCollisions} from './CrabHouseDining.js';
import {beam} from './WaterfrontFixtures.js';
import {RaisedWalkway} from './RaisedWalkway.js';

const path=[[-5.52,-34.49],[-4.20,-35.55],[-3.65,-42.70],[-.88,-42.47],
  [.34,-57.85],[18.31,-56.36],[18.73,-54.63],[18.01,-45.21],[17.48,-39.05],[16.73,-36.57],[15.04,-35.65]];
const halfWidth=1.03;
function edges(path){
  const directions=path.slice(1).map(([x,d],i)=>{
    const dx=x-path[i][0],dd=d-path[i][1],len=Math.hypot(dx,dd);
    return [dx/len,dd/len];
  });
  // Miter at the measured corners so both the outside railing and the walking
  // strip turn through the same point. Use the same joint on adjoining spans.
  function edge(side){
    return path.map(([x,d],i)=>{
      const [ax,ad]=directions[Math.max(0,i-1)], [bx,bd]=directions[Math.min(i,directions.length-1)];
      const scale=side*halfWidth/(1+ax*bx+ad*bd);
      return [x-(ad+bd)*scale,d+(ax+bx)*scale];
    });
  }
  const left=edge(1),right=edge(-1);
  return {left,right,ribbon:left.concat(right.toReversed())};
}
const {left,right,ribbon}=edges(path);
const height=([x,d])=>x>10 ? 3.84 : 3.617+.223*Math.max(0,Math.min(1,(-d-34.9)/6.2));

export function buildPier39UpperWalk(batch,ground,wall,xy,decking,timber,metal,connections){
  const axis=wall(xy([0,0]),xy([1,0]));
  const surface=(wx,wz)=>{
    const dx=wx-axis.origin[0],dz=wz-axis.origin[1];
    return height([dx*axis.tx+dz*axis.tz,-dx*axis.tz+dz*axis.tx]);
  };
  const zone={id:'pier-39-upper-walk',name:'Pier 39 · Upper Boardwalk'};
  // Open a full-width junction in the seaward guard of the footbridge.
  const bridgeEdge=wall(xy(right[4]),xy(right[5]));
  const portion=2*halfWidth/bridgeEdge.length;
  const cut=right[4].map((v,j)=>v+portion*(right[5][j]-v));
  const start=cut.map((v,j)=>(v+right[4][j])/2);
  const junction=[[-1,1],[1,1],[1,-1],[-1,-1]].map(([across,along])=>
    start.map((v,j)=>v+across*(cut[j]-start[j])*.92+along*(path[4][j]-start[j])*.84));
  const branch=edges([start,...connections.crabHouseApproach]);
  const dining=connections.crabHouseDining;
  ground.raisedWalk=new RaisedWalkway({floor:[ribbon.map(xy),branch.ribbon.map(xy),dining.floor.map(xy),connections.balcony.map(xy)],connections:[...connections.rings,junction,dining.threshold].map(r=>r.map(xy)),
    enter:connections.enter.map(r=>r.map(xy)),leave:connections.leave.map(r=>r.map(xy)),height:surface,zone});
  addDiningCollisions(ground.raisedWalk,dining,xy);
  function rail(a,b){
    const f=wall(xy(a),xy(b)),ha=height(a),hb=height(b);
    const y=u=>ha+(hb-ha)*u/f.length;
    const point=(u,h,offset=0)=>f.point(u,y(u)+h,offset);
    for(const h of [.12,1.04])beam(batch,timber,point(0,h),point(f.length,h),h>.5?.095:.065);
    const bays=Math.max(1,Math.round(f.length/1.60)),span=f.length/bays;
    for(let i=0;i<=bays;i++){
      const u=i*span,h=y(u);
      f.box(timber,u-.051,u+.051,h-.23,h+1.04,-.057,.057);
      for(const dy of [-.09,.13])f.box(metal,u-.017,u+.017,h+dy-.017,h+dy+.017,-.063,.063);
      if(i===bays)break;
      const spindles=Math.max(1,Math.round(span/.145));
      for(let j=1;j<spindles;j++){
        const v=u+j*span/spindles;
        f.box(timber,v-.022,v+.022,y(v)+.12,y(v)+1.01,-.025,.025);
      }
    }
  }
  for(let i=0;i<path.length-1;i++){
    const ring=[left[i],left[i+1],right[i+1],right[i]];
    // The bakery's balcony already has planking at 3.84 m and an outside rail.
    // The small overlap at its north end makes the two surfaces continuous.
    const deckOnBakery=i===6;
    if(!deckOnBakery)batch.floor(decking,ring.map(xy),(x,z)=>surface(x,z)+.008);
    for(const side of [left,right]){
      if(deckOnBakery)continue;
      const a=side[i],b=side[i+1],f=wall(xy(a),xy(b));
      const aH=height(a),bH=height(b);
      batch.quad(timber,f.point(0,aH-.26,0),f.point(f.length,bH-.26,0),
        f.point(f.length,bH,0),f.point(0,aH,0));
      if(i===4 && side===right)rail(cut,b);
      else if(i!==path.length-2 || side===right)rail(a,b);
    }
    batch.floor(timber,ring.map(xy),(x,z)=>surface(x,z)-.265);
  }

  // Share deck and collision edges through every bend of the upper marina walk.
  for(let i=1;i<branch.left.length;i++){
    const corners=[branch.left[i-1],branch.left[i],branch.right[i],branch.right[i-1]];
    batch.floor(decking,corners.map(xy),3.848);
    batch.floor(timber,corners.map(xy),3.58);
    for(const side of [branch.left,branch.right]){
      if(side===branch.right && i===side.length-1){
        // Project the jambs onto the mitered edge, leaving room for the entry.
        const a=side[i-1],b=side[i],delta=b.map((v,j)=>v-a[j]);
        const cuts=dining.gate.map(q=>{
          const t=((q[0]-a[0])*delta[0]+(q[1]-a[1])*delta[1])/(delta[0]**2+delta[1]**2);
          return a.map((v,j)=>v+t*delta[j]);
        });
        rail(a,cuts[0]);rail(cuts[1],b);
      }else rail(side[i-1],side[i]);
      const f=wall(xy(side[i-1]),xy(side[i]));
      f.box(timber,0,f.length,3.58,3.84,-.04,.04);
    }
  }
  rail(branch.left.at(-1),branch.right.at(-1));

  const bridge=wall(xy(path[4]),xy(path[5]));
  for(let u=.28;u<bridge.length;u+=.49)bridge.box(timber,u-.055,u+.055,3.44,3.59,-.99,.99);
  for(const depth of [-.80,.80]){
    bridge.box(timber,0,bridge.length,3.38,3.57,depth-.085,depth+.085);
    for(const u of [.36,bridge.length-.36]){
      const sign=u<1?1:-1;
      bridge.box(timber,u-.12,u+.12,.065,3.49,depth-.12,depth+.12);
      beam(batch,timber,bridge.point(u,2.46,depth),bridge.point(u+1.04*sign,3.45,depth),.13);
    }
  }
}
