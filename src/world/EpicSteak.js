import * as THREE from 'three';
import { facadeLettering } from './FacadeLettering.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// OSM way 188401113. Local u runs along the street and v points toward the bay.
// Heights and terrace furniture are estimated from MBH Architects' project photos.
export const EPIC_ID = 188401113;
const bearing = Math.atan2(0.318, 0.948);
const tx = Math.cos(bearing), tz = Math.sin(bearing);
const origin = [193.9,-129.6];

export function epicPoint(u,v) {
  return [origin[0]+tx*u+tz*v, origin[1]+tz*u-tx*v];
}

export function buildEpicSteak(parent, materials, solid) {
  const building = new THREE.Group();
  building.name = 'EPIC Steak';
  building.position.set(origin[0],0,origin[1]);
  building.rotation.y = -bearing;
  const parts = new Map();
  const limestone = ['#d2ba95','#d8c5a7','#cbb493','#dac5a3'].map(color=>solid(color));
  const white = solid('#dad7c9'), metal = solid('#444748'), steel = solid('#838481',.42);
  const timber = solid('#896348'), textile = solid('#e7dcc6'), leaf = solid('#617644');
  const glass = materials.glass;

  function place(material, geometry, u,y,v) {
    geometry.translate(u,y,-v);
    if (!parts.has(material)) parts.set(material,[]);
    parts.get(material).push(geometry);
  }
  function box(mat,u,v,y,width,depth,height) {
    place(mat,new THREE.BoxGeometry(width,height,depth),u,y+height/2,v);
  }
  function cylinder(mat,u,v,y,top,bottom,height,sides=16) {
    place(mat,new THREE.CylinderGeometry(top,bottom,height,sides),u,y+height/2,v);
  }
  // Lower terrace enclosure with staggered honed stone courses.
  box(limestone[0],27.55,6.65,.03,19.5,11.45,3.38);
  for(let row=0;row<6;row++) {
    const face=(length, tile)=>{
      for(let i=-1;i<Math.ceil(length/1.68);i++){
        const a=Math.max(0,(i+(row%2)*.5)*1.68), b=Math.min(length,(i+1+(row%2)*.5)*1.68);
        if(b-a>.03)tile((a+b)/2,b-a-.012,limestone[(i+row*3+5)%4]);
      }
    };
    const y=.045+row*.56;
    face(19.5,(c,w,m)=>box(m,17.8+c,12.39,y,w,.06,.55));
    face(11.45,(c,w,m)=>box(m,37.32,.925+c,y,.06,w,.55));
  }
  // Strip glazing is set back behind the upper dining terrace.
  box(glass,25,5.3,3.42,14.8,7.9,4.12);
  for(let u=17.65;u<=32.45;u+=2.45)box(metal,u,9.29,3.42,.10,.16,4.13);
  for(const y of [4.72,6.7])box(metal,25,9.29,y,14.8,.16,.08);
  for(let v=1.5;v<9.35;v+=2.55)box(metal,32.44,v,3.42,.13,.09,4.13);
  box(metal,25,5.3,7.54,15.9,8.9,.22);
  for(const y of [3.85,4.15,4.42]) {
    box(metal,27.55,12.28,y,19.35,.06,.045);
    box(metal,37.16,6.64,y,.06,11.3,.045);
  }
  for(let u=18;u<37.3;u+=2)box(metal,u,12.28,3.4,.05,.05,1.05);
  for(let v=1;v<12.3;v+=2)box(metal,37.16,v,3.4,.05,.05,1.05);

  // Full-height pale piers frame the lower pavilion on the bay side.
  box(white,11.05,11.0,-.05,13.5,22.2,6.35);
  function tallWindow(u,v,width,depth,alongSide) {
    box(glass,u,v,.38,width,depth,5.43);
    const edgeU=alongSide?u+Math.sign(u-11)*.055:u;
    const edgeV=alongSide?v:v+.055;
    for(const y of [1.02,3.55,5.14])box(metal,edgeU,edgeV,y,width,depth,.065);
    box(metal,edgeU,edgeV,.38,alongSide?depth:.07,alongSide ? .07 : depth,5.43);
  }
  for(let i=0;i<4;i++)tallWindow(5.98+i*3.38,22.13,2.4,.1,false);
  for(let i=0;i<3;i++) {
    tallWindow(17.85,13.72+i*3.03,.1,2.2,true);
    tallWindow(4.25,13.72+i*3.03,.1,2.2,true);
  }
  box(metal,11.05,11.0,6.29,13.7,22.55,.16);
  box(white,1.25,4.86,-.04,6.1,9.7,5.64);
  box(metal,1.25,4.86,5.6,6.35,9.95,.14);
  box(limestone[1],24.8,.2,-.08,14,2.1,3.48);

  // Street entrance: charcoal horizontal cladding, recessed double doors and glass canopy.
  const siding=solid('#96948a'), bronze=solid('#695345'), rust=solid('#a06c4e');
  box(siding,15.4,-.49,-.025,20.5,.98,5.85);
  for(let row=1;row<12;row++)box(metal,15.4,-.994,row*.49,20.48,.025,.018);
  box(metal,13,-1.02,.03,3.04,.14,4.16);
  box(bronze,13,-1.105,.04,2.63,.08,2.49);
  for(const u of [12.35,13.65]){
    box(glass,u,-1.16,.23,1.10,.045,2.1);
    box(steel,u+(13-u)*.66,-1.21,.86,.034,.05,.47);
  }
  box(glass,13,-1.87,2.82,3.43,1.73,.1);
  for(const u of [11.42,13,14.58])box(metal,u,-1.86,2.77,.05,1.73,.07);
  box(rust,16.55,-1.047,3.13,2.86,.13,1.19);
  facadeLettering(building,{tx:1,tz:0,point:(u,y,d)=>[u,y,d]},
    'EPIC',16.55,3.73,1.123,2.58,.93,'#261e19');
  // The tall flue rises from the stone fireplace between the two pavilions.
  box(limestone[1],18.94,15.0,0,2.4,2.1,2.46);
  box(metal,18.94,16.07,.46,1.68,.08,.92);
  cylinder(steel,18.94,15,2.46,.85,.85,5.6,28);
  cylinder(metal,18.94,15,8.06,.70,.70,.48,28);
  cylinder(steel,18.94,15,8.53,.99,.99,.11,28);

  function umbrellaTable(u,v) {
    cylinder(metal,u,v,.07,.13,.35,.69);
    box(timber,u,v,.76,1.38,1.38,.09);
    cylinder(metal,u,v,.85,.045,.045,2.25);
    // Shallow fabric scallops descend to the tips of the eight ribs.
    cylinder(textile,u,v,2.55,1.1,2.18,.32,8);
    cylinder(textile,u,v,2.87,.12,1.1,.37,8);
    for(const side of [-1,1]) {
      cylinder(white,u+.42*side,v,.851,.17,.14,.024,16);
      const seat=u+.97*side;
      box(timber,seat,v,.47,.43,.51,.075);
      for(const offset of [-.19,.19]) {
        for(const dx of [-.16,.16])box(metal,seat+dx,v+offset,.05,.036,.036,.42);
        box(metal,seat+.18*side,v+offset,.49,.037,.037,.4);
      }
      for(const y of [.68,.8])box(timber,seat+.18*side,v,y,.048,.48,.08);
    }
  }
  for(const [u,v] of [[20.9,19.4],[26.2,18.5],[31.7,17.8],[36.2,16.4]])umbrellaTable(u,v);
  for(const [u,v] of [[21,22.4],[26,21.7],[31,21.0],[36,20.3]]) {
    box(limestone[2],u,v,.04,3.9,.78,.64);
    for(let i=0;i<12;i++) {
      const crown=new THREE.IcosahedronGeometry(.36,1);
      crown.scale(1.12,.75,1);
      place(leaf,crown,u-1.7+i*.309,.71+.06*Math.sin(i*6.94),v+.10*Math.sin(i*1.8));
    }
  }
  for(const [mat,geometries] of parts){
    // Mix flat-shaded foliage and indexed architectural pieces in one batch per finish.
    const buffers=geometries.map(g=>g.index?g.toNonIndexed():g);
    const combined=mergeGeometries(buffers);
    const mesh=new THREE.Mesh(combined,mat);
    building.add(mesh);
    for(const geometry of new Set([...geometries,...buffers]))geometry.dispose();
  }
  parent.add(building);
}
