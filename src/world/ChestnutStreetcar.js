// OSM tram ways 706534251 and 122595702. The southern joint matches the
// already modeled tracks at Pier 27. Coordinates are waterfront metres.
import { pierPoint, pierCoordinates } from './PierOne.js';
import { PccStreetcar } from './PccStreetcar.js';

// Southbound and northbound track centres at the same longitudinal stations.
const railSurvey = [
  [-1605,-188,-184],[-1582.7,-176.45,-169.12],[-1553.26,-163.66,-159.33],[-1546.47,-160.69,-156.66],
  [-1505.31,-144.27,-140.08],[-1498.06,-141.37,-137.16],[-1483.99,-135.73,-131.46],
  [-1464.48,-127.92,-123.82],[-1457.81,-125.24,-121.22],[-1441.01,-118.83,-114.74],
  [-1435,-116.61,-112.7],[-1333.52,-77.35,-73.12],
  [-1316.96,-71.66,-67.77],[-1287.46,-64.14,-60.21],[-1213,-50.15,-45.60],
  [-1167.75,-41.05,-36.70],[-1154.39,-38.23,-34.10],[-1117.83,-30.72,-26.77],
  [-1103.2,-27.70,-23.83],[-1055.4,-17.95,-14.27],[-1029.77,-14.8,-11.12],
  [-992.55,-12.51,-8.83],[-907,-13.20,-9.52],[-666,-17.4,-13.72],[-440,-21.0,-17.3]
];
function interval(u) {
  const i=railSurvey.findIndex(row=>row[0]>=u);
  return i<0?railSurvey.length-1:Math.max(1,i);
}
function level(u,i,column) {
  const a=railSurvey[i-1], b=railSurvey[i];
  return a[column]+(b[column]-a[column])*(u-a[0])/(b[0]-a[0]);
}
export function surveyedTracks(from,to) {
  const cuts=[from,...railSurvey.filter(([u])=>u>from && u<to).map(row=>row[0]),to];
  return [1,2].map(column=>cuts.map(u=>pierPoint([u,level(u,interval(u),column)])));
}

// Car centres put the leading door alongside the Bay and Chestnut stop markers.
const stops=[-1469.7,-1123.15];
export class ChestnutStreetcar {
  constructor(parent,glass,colliders) {
    this.model=new PccStreetcar(glass);
    parent.add(this.model);
    this.u=-1288;
    this.speed=6.5;
    this.dwell=0;
    this.nextStop=stops.findIndex(u=>u>this.u);
    // Short boxes follow the curved track without occupying the boarding island.
    this.boxes=Array.from({length:5},()=>({name:'Muni streetcar',top:3.08}));
    colliders.push(...this.boxes);
    this.pose();
  }

  pose() {
    const i=interval(this.u),a=railSurvey[i-1],b=railSurvey[i];
    const [x,z]=pierPoint([this.u,level(this.u,i,1)]);
    const [ax,az]=pierPoint(a),[bx,bz]=pierPoint(b);
    const length=Math.hypot(bx-ax,bz-az),dx=(bx-ax)/length,dz=(bz-az)/length;
    this.model.position.set(x,-.05,z);
    this.model.rotation.y=Math.atan2(-dz,dx);
    this.boxes.forEach((box,j)=>{
      const station=(j-2)*2.99;
      const width=Math.abs(j-2)===2?1.14:1.37;
      const halfX=Math.abs(dx)*1.51+Math.abs(dz)*width;
      const halfZ=Math.abs(dz)*1.51+Math.abs(dx)*width;
      box.minX=x+dx*station-halfX;box.maxX=x+dx*station+halfX;
      box.minZ=z+dz*station-halfZ;box.maxZ=z+dz*station+halfZ;
    });
  }

  update(dt,players,localPlayer) {
    const i=interval(this.u),a=railSurvey[i-1],b=railSurvey[i];
    const grade=(b[1]-a[1])/(b[0]-a[0]), ratio=Math.hypot(1,grade);
    const stop=stops[this.nextStop] ?? Infinity;
    let room=Math.max(0,(stop-this.u)*ratio);
    for(const player of players) {
      const pos=player.walk?.pos;
      if(!pos || (!player.root.visible && player!==localPlayer) || Math.abs(pos.x-this.model.position.x)>38)continue;
      const [u,v]=pierCoordinates(pos.x,pos.z);
      if(u<this.u || Math.abs(v-level(u,interval(u),1))>2.02*ratio)continue;
      room=Math.min(room,Math.max(0,(u-this.u)*ratio-8.4));
    }
    if(this.u>=stop-.005){
      this.dwell+=dt;
      this.model.setDoors(Math.max(0,Math.min(1,this.dwell/.85,(7-this.dwell)/.85)));
      if(this.dwell>=7){this.nextStop++;this.dwell=0;}
    }
    const target=Math.min(7.5,Math.sqrt(2*1.45*room));
    this.speed+=Math.min(.98*dt,Math.max(-2.1*dt,target-this.speed));
    this.u+=Math.min(room,this.speed*dt)/ratio;
    if(this.u>=railSurvey.at(-1)[0]){
      this.u=railSurvey[0][0];this.nextStop=0;this.dwell=0;
    }
    this.pose();
  }
}
