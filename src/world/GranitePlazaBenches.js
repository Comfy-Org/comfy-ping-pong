// OSM 9064052243–2259 give the centres along the three margins of WETA Plaza.
// The July 2020 photograph looks along the paired seats beside the stairs.
// Length, rake, arm height and the offset between paired frames are photo estimates.
import * as THREE from 'three';
import { waterfrontSeatTimber } from './WaterfrontFixtures.js';

const rows=[
  {axis:[-.022,1],paired:true,centres:[[-283.60,-234.39],[-283.56,-236.76],[-283.41,-239.11],
    [-283.41,-241.49],[-283.37,-243.91],[-283.22,-250.27],[-283.18,-252.65]]},
  {axis:[-.174,1],centres:[[-256.68,-247.65],[-257.12,-245.10],[-257.56,-242.70],
    [-258.38,-237.66],[-258.77,-235.27],[-259.25,-232.72]]},
  {axis:[-1,-.045],centres:[[-269.89,-228.21],[-272.12,-228.19],[-274.50,-228.27],[-276.93,-228.46]]},
];
const halfLength=.99,seatDepth=.61,pairOffset=.36;
const seats=[];
for(const {axis,paired,centres} of rows){
  const len=Math.hypot(...axis),tx=axis[0]/len,tz=axis[1]/len;
  for(const [x,z] of centres)for(const side of paired?[1,-1]:[1]){
    const offset=paired?side*pairOffset:0;
    seats.push({x:x-tz*offset,z:z+tx*offset,tx:side*tx,tz:side*tz});
  }
}

export function addGraniteBenchCollisions(colliders){
  for(const {axis,paired,centres} of rows){
    const length=Math.hypot(...axis),dx=Math.abs(axis[0])/length,dz=Math.abs(axis[1])/length;
    // The paired frames share a narrow spine; treat them as a single obstacle.
    const depth=seatDepth/2+(paired?pairOffset:0);
    const halfX=dx*halfLength+dz*depth,halfZ=dz*halfLength+dx*depth;
    for(const [x,z] of centres)colliders.push({minX:x-halfX,maxX:x+halfX,
      minZ:z-halfZ,maxZ:z+halfZ,name:'WETA plaza slatted bench'});
  }
}

// A bevelled hardwood board swept along the seat. The same section fits
// the raked backs, with the wide board faces turned towards the sitter.
function board(batch,wood,z,y,width,rise,angle){
  const cs=Math.cos(angle),sn=Math.sin(angle),h=rise/2,w=width/2,lip=.005;
  const section=[[-w,-h+lip],[-w+lip,-h],[w-lip,-h],[w,-h+lip],
    [w,h-lip],[w-lip,h],[-w+lip,h],[-w,h-lip]];
  const end=x=>section.map(([v,t])=>[x,y+sn*v+cs*t,z+cs*v-sn*t]);
  const a=end(-halfLength),b=end(halfLength);
  for(let j=0;j<a.length;j++){
    const k=(j+1)%a.length;batch.quad(wood,a[j],b[j],b[k],a[k]);
  }
  for(let j=1;j<a.length-1;j++){
    batch.triangle(wood,a[0],a[j+1],a[j]);batch.triangle(wood,b[0],b[j],b[j+1]);
  }
}

// Bent flat-bar arm: the broad upper face catches the sky, with separate
// narrow side faces returning to the front of the seat.
function arm(batch,metal,x){
  const path=new THREE.CubicBezierCurve(new THREE.Vector2(-.205,.634),new THREE.Vector2(.16,.634),
    new THREE.Vector2(.232,.630),new THREE.Vector2(.244,.453));
  const ring=t=>{
    const p=path.getPoint(t),v=path.getTangent(t);
    return [[-.019,-.006],[.019,-.006],[.019,.006],[-.019,.006]].map(([across,n])=>
      [x+across,p.y+n*v.x,p.x-n*v.y]);
  };
  let a=ring(0);
  for(let j=1;j<=10;j++){
    const b=ring(j/10);
    for(let i=0;i<4;i++)batch.quad(metal,a[i],b[i],b[(i+1)%4],a[(i+1)%4]);
    a=b;
  }
}

const seatBoards=[[-.158,.396,.068],[-.077,.404,.068],[.004,.412,.068],
  [.085,.420,.068],[.166,.428,.068],[.253,.435,.095]];
const backBoards=[[.493,-.194],[.602,-.214],[.711,-.234],[.820,-.254]];
export function buildGraniteBenches(batch,parent,solid,height){
  const wood=waterfrontSeatTimber(solid),metal=solid('#829090',.40);
  for(const slat of wood)slat.color.multiply(new THREE.Color('#e6d8cd'));
  metal.metalness=.26;metal.emissive.set('#667375');metal.emissiveIntensity=.21;
  const poses=seats.map(({x,z,tx,tz})=>new THREE.Matrix4().makeRotationY(-Math.atan2(tz,tx)).setPosition(x,height,z));
  batch.instanceFixture(parent,'WETA plaza slatted benches',poses,(b,w)=>{
    seatBoards.forEach(([z,y,width],i)=>board(b,wood[i%3],z,y,width,.037,.10));
    backBoards.forEach(([y,z],i)=>board(b,wood[(i+1)%3],z,y,.095,.032,1.75));
    for(const x of [-.83,.83]){
      // Side view of the two pedestal feet and the cantilever beneath the slats.
      const strip=(z0,y0,z1,y1,depth)=>{
        const len=Math.hypot(z1-z0,y1-y0),dy=(z1-z0)*depth/(2*len),dz=(y0-y1)*depth/(2*len);
        const profile=[[y0-dy,z0-dz],[y1-dy,z1-dz],[y1+dy,z1+dz],[y0+dy,z0+dz]];
        const p=xx=>profile.map(([y,z])=>[xx,y,z]);
        const a=p(x-.024),c=p(x+.024);
        b.quad(metal,...a);b.quad(metal,...c);
        for(let j=0;j<4;j++)b.quad(metal,a[j],c[j],c[(j+1)%4],a[(j+1)%4]);
      };
      w.box(metal,x-.055,x+.055,.002,.017,-.234,-.090);
      strip(-.164,.015,-.164,.391,.073);
      strip(-.223,.378,.289,.425,.043);
      strip(-.215,.378,-.306,.858,.036);
      arm(b,metal,x);
    }
  });
}

// Bake the filtered board shadows into the existing granite map. Coordinates
// use the same world-to-canvas transform as plazaStone. Sun is above -x,+z.
export function shadeGraniteBenches(ctx){
  ctx.save();
  ctx.scale(ctx.canvas.width/41,ctx.canvas.height/42);ctx.translate(290,267);
  for(const {x,z,tx,tz} of seats){
    ctx.save();ctx.translate(x,z);ctx.transform(tx,tz,-tz,tx,0,0);
    const shade=(depth,height,width,alpha)=>{
      const dx=.30/.62*height,dz=-.72/.62*height;
      ctx.fillStyle='rgba(33,42,49,'+alpha+')';
      ctx.fillRect(-halfLength+dx*tx+dz*tz,depth-width/2-dx*tz+dz*tx,2*halfLength,width);
    };
    for(const [d,y,w] of seatBoards)shade(d,y,w,.40);
    for(const [y,d] of backBoards)shade(d,y,.068,.22);
    ctx.fillStyle='rgba(33,42,49,.22)';
    for(const leg of [-.83,.83])ctx.fillRect(leg-.073,-.26,.146,.21);
    ctx.restore();
  }
  ctx.restore();
}
