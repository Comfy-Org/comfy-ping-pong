import * as THREE from 'three';
import { restaurantBatch } from './RinconPiazza.js';

// OSM way 188401113. Local u runs along the street and v points toward the bay.
// Heights and terrace furniture are estimated from MBH Architects' project photos.
export const EPIC_ID = 188401113;
export function buildEpicSteak(parent, materials, solid) {
  const {place, box, cylinder, finish} = restaurantBatch('EPIC Steak');
  const limestone = ['#d2ba95','#d8c5a7','#cbb493','#dac5a3'].map(color=>solid(color));
  const white = solid('#dad7c9'), metal = solid('#444748'), steel = solid('#838481',.42);
  const timber = solid('#896348'), textile = solid('#e7dcc6'), leaf = solid('#617644');
  const glass = materials.glass;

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
  // Two estimated eave levels break the upper dining room into glazed bays.
  const glazing = materials.storefrontGlass;
  const coping = solid('#a5a49a',.46), soffit = solid('#a8987d');
  const paleStone = solid('#e9e3d5');
  paleStone.emissive.setHex(0x28251e);
  function upperBay(left,right,height) {
    const mid=(left+right)/2, span=right-left;
    box(glazing,mid,9.24,3.42,span,.035,height-3.42);
    box(timber,mid,1.39,3.42,span,.12,height-3.42);
    box(timber,mid,5.3,3.42,span,7.9,.08);
    for(const u of [left+.03,right-.03]){
      box(glazing,u,5.3,3.42,.035,7.9,height-3.42);
      box(metal,u,6.6,3.48,.20,.20,height-3.48);
      box(timber,u,5.3,height-.24,.20,7.90,.24);
    }
    for(let i=0;i<=4;i++)box(metal,left+span*i/4,9.28,3.42,.066,.11,height-3.42);
    for(const y of [4.45,height-.80])box(metal,mid,9.28,y,span,.11,.054);
    for(const end of [left,right]){
      for(let i=0;i<4;i++)box(metal,end,2.4+i*2.16,3.42,.11,.066,height-3.42);
      for(const y of [4.45,height-.80])box(metal,end,5.3,y,.11,7.9,.054);
    }
    // The warm underside stays visible where the slim metal lip projects.
    box(soffit,mid,5.48,height,span+1.14,9.66,.17);
    box(coping,mid,5.48,height+.17,span+1.26,9.78,.11);
  }
  upperBay(17.60,24.18,7.91);
  upperBay(24.18,32.40,7.48);
  box(limestone[1],24.18,9.32,3.42,1.26,.33,4.45);
  box(metal,21.1,4.8,8.19,4.0,1.82,.41);
  for(const y of [8.27,8.40,8.53])box(steel,21.1,5.72,y,3.94,.06,.033);
  for(const y of [3.85,4.15,4.42]) {
    box(metal,27.55,12.28,y,19.35,.06,.045);
    box(metal,37.16,6.64,y,.06,11.3,.045);
  }
  for(let u=18;u<37.3;u+=2)box(metal,u,12.28,3.4,.05,.05,1.05);
  for(let v=1;v<12.3;v+=2)box(metal,37.16,v,3.4,.05,.05,1.05);

  // The bay pavilion has real window reveals and continuous stone heads and sills.
  // Opening depth (0.29 m) and eave projection are estimates from the MBH views.
  box(paleStone,11.05,11,-.05,13.5,22.2,.65);
  box(paleStone,11.05,11,5.95,13.5,22.2,.35);
  box(paleStone,11.05,5.0,.60,13.5,10.2,5.35);
  // Timber floor, ceiling and posts are visible through the casements from outside.
  box(timber,11.05,15.90,.60,12.55,11.50,.064);
  box(soffit,11.05,15.90,5.80,12.55,11.50,.15);
  for(const u of [7.78,11.05,14.33]){
    box(metal,u,16.9,.66,.22,.22,5.15);
    box(timber,u,15.90,5.53,.22,11.50,.28);
  }
  function windowWall(start,end,centers,opening,side=0) {
    function panel(mat,at,offset,y,w,d,h) {
      if(side)box(mat,11.05+side*(6.75-offset-d/2),at,y,d,w,h);
      else box(mat,at,22.1-offset-d/2,y,w,d,h);
    }
    let previous=start;
    for(const center of centers){
      const left=center-opening/2, right=center+opening/2;
      panel(paleStone,(previous+left)/2,0,.6,left-previous,.48,5.35);
      panel(glazing,center,.29,.6,opening,.065,5.35);
      for(const at of [left+.05,center,right-.05])
        panel(metal,at,.20,.6,.075,.12,5.35);
      for(const y of [.60,1.96,3.45,4.80,5.85])
        panel(metal,center,.20,y,opening,.12,y===4.80?.21:.072);
      panel(coping,center,-.05,.56,opening+.10,.40,.064);
      previous=right;
    }
    panel(paleStone,(previous+end)/2,0,.60,end-previous,.48,5.35);
  }
  windowWall(4.30,17.80,[6.14,9.41,12.69,15.96],2.53);
  for(const side of [-1,1])windowWall(10.10,21.62,[12.1,15.85,19.62],2.86,side);
  box(soffit,11.05,11,6.30,13.78,22.52,.105);
  box(coping,11.05,11,6.405,13.87,22.61,.09);
  box(white,1.25,4.86,-.04,6.1,9.7,5.64);
  box(metal,1.25,4.86,5.6,6.35,9.95,.14);
  box(limestone[1],24.8,.2,-.08,14,2.1,3.48);

  // Street entrance: charcoal horizontal cladding, recessed double doors and glass canopy.
  const siding=solid('#96948a'), bronze=solid('#695345');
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
  // Satin flue with an open collar below the weather hood.
  const flue=solid('#bcc2c0',.38);
  flue.metalness=.26;
  box(limestone[1],18.94,15.0,0,2.4,2.1,2.46);
  box(metal,18.94,16.07,.46,1.68,.08,.92);
  cylinder(flue,18.94,15,2.46,.87,.87,5.61,32);
  for(const y of [2.55,7.98])cylinder(coping,18.94,15,y,.89,.89,.06,32);
  cylinder(metal,18.94,15,8.07,.47,.59,.42,24);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;
    cylinder(steel,18.94+.77*Math.cos(angle),15+.77*Math.sin(angle),8.07,.031,.031,.49,8);
  }
  cylinder(flue,18.94,15,8.55,.88,1.0,.10,32);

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
  finish(parent);
}
