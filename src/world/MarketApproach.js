import { promenadePaving } from './PromenadePaving.js';
import { plazaShade, buildCourtPlaza, buildPlayingSurfaces } from './BoccePlaza.js';
import { buildEmbarcaderoApproach, northRoadJoin, northTrackBed } from './EmbarcaderoApproach.js';
import { allowBasinPlaza, basinTerrainCut, buildBasinPlaza, inBasinPlaza } from './EmbarcaderoBasin.js';
import { postalLobbyZone } from './RinconPostalLobby.js';
import { allowAnnexLandings, buildAnnexLandings } from './RinconAnnex.js';
import { annexWalks, allowMissionFixtures, buildMissionSteuart, missionCrosswalks, missionHotelWalk } from './MissionSteuart.js';
import { allowSteuartFixtures, buildSteuartJunction, junctionTracks } from './SteuartJunction.js';
import { addOneMarketCurbCollisions, buildOneMarketCurb } from './OneMarketCurb.js';
import { steuartThreshold } from './OneMarketPlaza.js';
import { allowFootprint } from './WalkableFootprint.js';
import {allowNorthPointFront,northPointFrontZone} from './PierTwentyNine.js';
import { allowCruisePlaza, cruisePlazaZone } from './CruiseTerminalPlaza.js';
import { allowPier23, pier23Zone } from './PierTwentyThree.js';
import { allowPierNineteen, pierNineteenZone } from './PierNineteen.js';
import { allowPierFifteen, pierFifteenZone } from './PierFifteen.js';
import { allowPierNine, pierNineZone } from './PierNine.js';
import { allowBroadwayWaterfront, broadwayWaterfrontZone } from './BroadwayWaterfront.js';
import { allowPierSeven, pierSevenZone } from './PierSeven.js';
import { allowPierFive, pierFiveZone } from './PierFive.js';
import { allowPierThree, pierThreeZone } from './PierThree.js';
import { allowFerryBuilding, buildFerryBuilding, ferryBuildingZone } from './FerryBuilding.js';
import { plazaPalms, buildHarryBridgesPlaza, allowHarryBridgesPlaza, onHarryBridgesPlaza } from './HarryBridgesPlaza.js';
// © OpenStreetMap contributors (ODbL). Local metres. Herb Caen Way 162324916,
// signalized crossing 779448260–263 / 196662105 and plaza walks 196662077–110.
// Carriageway widths, path widths, court edging and lamp dimensions are estimates.
import { allowPierHalf, pierHalfZone } from './PierHalf.js';
import { allowPierOne, pierOneZone } from './PierOne.js';
import { offsetPath } from './MissionCrossing.js';
import { allowBocceTerrace, buildBocceTerrace } from './BocceTerrace.js';
import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

const promenade = [[-294.6,-207.7],[-300.9,-208.7],[-312.7,-207.3],[-346.7,-213.0],[-367.4,-216.5],[-416.1,-224.3],[-445.3,-229.5],[-485.0,-236.6],[-517.3,-242.3]];
const crossing = [[-312.7,-207.3],[-315.7,-202.2],[-315.9,-199.9],[-316.3,-193.7],[-316.6,-189.7],[-317.0,-186.4],[-317.1,-185.4],[-317.4,-183.2],[-317.7,-180.9],[-318.1,-178.1],[-317.1,-175.3],[-316.3,-173.0],[-314.1,-166.8],[-310.9,-156.5]];
const plazaEntry = [[-310.9,-156.5],[-309.1,-156.9],[-306.4,-157.4],[-306.7,-136.0]];
const courtWalk = [[-306.7,-136.0],[-327.7,-136.5],[-382.7,-137.7],[-405.3,-138.3],[-414.0,-138.5]];
const courtWest = [[-405.3,-138.3],[-405.2,-136.8],[-405.2,-135.3],[-391.2,-134.7],[-388.6,-134.5],[-388.4,-120.0],[-388.5,-104.8]];
const steuartWalk = [[-414.7,-105.4],[-400.2,-105.1],[-391.9,-105.1],[-388.5,-104.8],[-359.2,-104.4],[-332.2,-104.1],[-309.9,-103.7]];
// Surveyed concrete crossing 669627686 and east sidewalk 680460551.
const donCheeCrossing = [[-309.9,-103.7],[-308.8,-103.675],[-305.5,-103.6],[-304.4,-103.6],[-301.1,-103.5],[-299.5,-103.5],[-296.2,-103.425],[-295.1,-103.4]];
const missionSidewalk = [[-295.1,-103.4],[-228.6,-102.2]];
const steuartCrossing = [[-400.2,-103.5],[-400.3,-97.7],[-400.4,-94.9],[-400.4,-92.5],[-400.6,-83.9]];
const buildingWalk = [[-400.6,-83.9],[-229.0,-80.5]];
// From the Steuart sidewalk into the recessed door bay. Keep the footprint
// inside the piers and stop a player radius in front of the hinged leaves.
const entranceApron = [
  [steuartThreshold.x - .92, steuartThreshold.z - 3.1],
  [steuartThreshold.x + 6.1, steuartThreshold.z - 2.96],
  [steuartThreshold.x + 6.0, steuartThreshold.z + steuartThreshold.recess + .12],
  [steuartThreshold.x - 1.02, steuartThreshold.z + steuartThreshold.recess - .02],
];
const southWalk = [[-388.6,-134.5],[-359.2,-134.1],[-331.6,-133.8]];
const courtLoop = [[-383.1,-110.0],[-382.8,-119.7],[-382.5,-129.4],[-359.2,-129.0],[-334.1,-128.6],[-334.4,-119.0],[-334.6,-109.3],[-359.2,-109.7],[-383.1,-110.0]];
const westLink = [[-388.4,-120.0],[-382.8,-119.7]];
const eastLink = [[-334.4,-119.0],[-331.9,-119.0]];
const courtEast = [[-331.6,-133.8],[-331.9,-119],[-332.2,-104.1]];
const marketWalk = [[-400.6,-83.9],[-400.6,-79.9],[-401.9,1.3],[-402.0,4.4]];

const marketPromenade = [[-414.7,-105.4],[-414.4,-121.1],[-414.1,-137.1],[-414.0,-138.5],[-414.0,-141.1],[-414.2,-149.1],[-414.3,-152.9]];
const ferryLanding = [[-417.3,-217.2],[-416.1,-224.3],[-415.1,-229.2]];
const marketCrossings = [[[-414.3,-152.9],[-413.6,-161.7],[-413.3,-165.8]],[[-420.3,-192.1],[-419.8,-194.9],[-419.6,-196.5],[-419.3,-198.6],[-419.0,-200.5],[-418.5,-206.9],[-418.2,-209.1],[-417.5,-215.0],[-417.3,-217.2]]];

const roads = [
  [[-235,-186.8],[-261.5,-188.4],[-292.6,-191.1],[-295.9,-191.4],[-301.1,-192.0],[-316.3,-193.7],
   [-331.1,-195.2],[-345.4,-196.5],[-365.9,-199.4],[-374.4,-200.9],[-391.0,-203.8],[-403.4,-206.3],
   [-418.2,-209.1],[-433.2,-211.5],[-448.3,-214.2],[-500.9,-223.5],[-535,-229.4],[-558.7,-230.9],[-624.6,-243],[-659.8,-251],[-699.4,-258.1]],
  [[-236,-168],[-252.2,-169.9],[-269.4,-170.4],[-285.4,-170.0],[-289.9,-169.6],[-294.3,-169.2],
   [-298.3,-168.8],[-300.6,-168.6],[-301.6,-168.5],[-303.9,-168.1],[-314.1,-166.8],[-320.6,-166.0],
   [-344.0,-163.5],[-374.7,-160.1],[-387.9,-160.1],[-401.3,-160.7],[-413.6,-161.7],[-422.2,-162.9],[-428.1,-163.7],[-442.4,-166.6],[-453.8,-169.7],[-465.4,-173.4],[-498,-186.9],[-510.3,-190.9],[-523.7,-195.7],[-539.6,-200.2],[-628.1,-218.9],[-649.3,-223.5],[-694,-233.75]],
  // The court curb profiles own Steuart through the junction. Restart
  // the Don Chee strip under the stone bed beyond the crossing.
  [[-301.1,-103.5],[-301.0,-121.6],[-300.9,-132.1],
   [-300.8,-152.4],[-300.7,-158.1],[-300.6,-168.6]],
];
const tracks = [
  [[-235,-178.6],[-276.2,-182.15],[-285.0,-182.9],[-300.9,-184.3],[-307.8,-184.7],[-313.4,-185.0],
   [-317.1,-185.4],[-343.4,-186.3],[-353.0,-187.4],[-363.4,-188.9],[-419.3,-198.6],[-430.6,-200.7],[-459.4,-205.7],[-472.8,-207.9],[-519.2,-215.8],[-533,-217.9],[-538.1,-218.3],[-610.8,-231],[-625.9,-233.8],[-646.9,-237.6],[-673.1,-243.0],[-697.6,-247.6]],
  [[-235,-174.7],[-276.2,-178.8],[-281.9,-179.1],[-294.5,-179.7],[-294.9,-179.7],[-302.0,-180.0],
   [-304.5,-180.2],[-308.3,-180.3],[-309.9,-180.4],[-317.0,-180.7],[-317.7,-180.9],[-320.2,-181.2],
   [-341.0,-182.9],[-364.8,-185.2],[-366.8,-185.5],[-383.0,-188.2],[-401.7,-191.7],[-419.8,-194.9],[-422.9,-195.5],[-480,-205.6],[-518.4,-211.5],[-533.8,-213.7],[-538.9,-214.2],[-570.4,-219.5],[-611.4,-226.7],[-647.6,-233.3],[-653.2,-234.5],[-696.9,-243.7]],
  [[-317.0,-180.7],[-313.0,-179.1],[-310.8,-177.9],[-309.9,-177.3],[-308.5,-176.1],[-307.5,-175.0],
   [-306.2,-173.4],[-305.2,-171.6],[-304.0,-168.9],[-303.9,-168.1],[-303.6,-166.3],[-303.3,-164.0],
   [-303.3,-162.2],[-303.2,-157.8],[-303.1,-153.5],[-303.5,-121.6],[-303.8,-116.8],[-304.1,-109.6],
   [-305.5,-103.6],[-308.2,-99.7],[-312.3,-96.6],[-316.0,-95.4],[-321.9,-95.1],[-324.6,-95.2]],
  [[-313.4,-185.0],[-310.0,-183.9],[-307.8,-182.8],[-304.5,-180.2],[-302.8,-178.6],[-302.0,-177.6],
   [-300.5,-175.6],[-299.7,-174.0],[-299.5,-173.6],[-299.0,-172.4],[-298.4,-169.6],[-298.3,-168.8],
   [-298.1,-166.4],[-298.2,-159.8],[-298.2,-158.4],[-298.3,-153.2],[-298.3,-152.4],[-298.3,-142.7],
   [-298.3,-132.1],[-299.0,-106.9],[-299.5,-103.5],[-299.6,-102.9],[-300.6,-99.7]],
];
const lawn = [[-381.3,-128.1],[-381.4,-123.7],[-378.9,-123.6],[-379.1,-116.0],[-381.7,-116.0],[-381.8,-112.0],[-336.2,-111.6],[-336.1,-126.7],[-381.3,-128.1]];
const courts = [
  [[-378.8,-119.7],[-378.9,-123.6],[-378.9,-124.9],[-350.0,-124.3],[-350.0,-119.3],[-378.8,-119.7]],
  [[-350.0,-119.3],[-350.4,-113.6],[-379.0,-114.4],[-378.8,-119.7],[-350.0,-119.3]],
];

const walks = [...annexWalks, promenade, plazaEntry, courtWalk, courtWest, steuartWalk, missionSidewalk, missionHotelWalk, buildingWalk,
  southWalk, courtLoop, westLink, eastLink, courtEast, marketWalk, marketPromenade, ferryLanding];
const crossings = [crossing, donCheeCrossing, steuartCrossing, ...marketCrossings];
const lamps = [[-360,-103],[-378,-103.3],[-397,-103.7],[-334,-102.5],[-319,-102.3],[-347,-102.8],[-361.4,-132.05]];

const oneMarketZone = {id:'one-market',name:'One Market Plaza'};
const islandZone = {id:'harry-bridges-plaza',name:'Harry Bridges Plaza'};
const donCheeZone = {id:'don-chee-way',name:'Steuart St · Don Chee Way'};
const annexZone = {id:'rincon-annex',name:'Mission St · Rincon Annex'};
const courtZone = {id:'embarcadero-plaza',name:'Embarcadero Plaza'};

// Artwork visible in the April 2021 court photograph. Drawn locally so the
// small lettering and balls share one surface and remain crisp on approach.
function bocceBanner(parent,sign) {
  const canvas=document.createElement('canvas');
  canvas.width=192;canvas.height=480;
  const ctx=canvas.getContext('2d');
  const fabric=ctx.createLinearGradient(0,0,192,38);
  fabric.addColorStop(0,'#76b6af');fabric.addColorStop(.28,'#63a5a0');
  fabric.addColorStop(.62,'#72b1a9');fabric.addColorStop(1,'#609e99');
  ctx.fillStyle=fabric;ctx.fillRect(0,0,192,480);
  // The narrow border and pocket seams remain visible above and below the print.
  ctx.strokeStyle='#77a6a1';ctx.lineWidth=2;
  ctx.strokeRect(7,12,178,454);
  ctx.fillStyle='#487d79';ctx.fillRect(0,0,192,9);ctx.fillRect(0,465,192,15);
  ctx.fillStyle='#294e56';ctx.fillRect(144,27,28,63);
  ctx.fillStyle='#e6e9d7';ctx.fillRect(149,33,17,21);
  ctx.fillStyle='#537972';ctx.beginPath();ctx.moveTo(150,49);
  ctx.lineTo(158,36);ctx.lineTo(166,35);ctx.lineTo(160,44);ctx.fill();
  ctx.fillStyle='#a0b57c';ctx.fillRect(148,69,20,11);
  for(const [x,y,rx,ry,tint] of [[57,239,43,57,'#c77d87'],[101,237,48,61,'#82ab83'],[146,274,17,20,'#e9e6d2']]){
    ctx.save();ctx.translate(x,y);ctx.scale(rx,ry);
    const light=ctx.createRadialGradient(-.38,-.45,.03,.06,.04,1.04);
    light.addColorStop(0,tint);light.addColorStop(.61,tint);light.addColorStop(1,'#334e4b');
    ctx.fillStyle=light;ctx.beginPath();ctx.arc(0,0,1,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle='rgba(49,76,72,.36)';ctx.lineWidth=.055;
    for(const delta of [-.08,.02,.09]){
      ctx.beginPath();ctx.ellipse(.07+delta,0,.67,.99,-.11,1.57,4.71);ctx.stroke();
    }
    ctx.restore();
  }
  // The lettering in the court view is tall and tightly set; the bottom
  // information strip is visible but its words cannot be read.
  ctx.textAlign='left';ctx.fillStyle='#faf6e5';
  function printLine(word,y){
    ctx.save();ctx.translate(15,y);
    ctx.font='900 70px "Arial Black", Arial, sans-serif';
    const width=ctx.measureText(word).width;
    ctx.scale(162/width,1);
    ctx.lineWidth=1.1;ctx.strokeStyle=ctx.fillStyle;
    ctx.strokeText(word,0,0);ctx.fillText(word,0,0);ctx.restore();
  }
  printLine('BOCCE',366);printLine('COURTS',422);
  ctx.fillStyle='#60918b';ctx.fillRect(22,432,145,17);
  ctx.fillStyle='#a0c0af';
  for(let i=0;i<23;i++)ctx.fillRect(27+i*5.8,438,2+i%3,2);
  // Raised pocket seams and subtle woven threads remain visible up close.
  for(const y of [12,19,459,469]){
    ctx.fillStyle='rgba(40,84,80,.43)';ctx.fillRect(1,y,190,1.5);
    ctx.fillStyle='rgba(210,231,217,.55)';
    for(let x=2;x<192;x+=5)ctx.fillRect(x,y+1.5,2.5,.8);
  }
  ctx.fillStyle='rgba(231,244,227,.055)';
  for(let x=0;x<192;x+=3)ctx.fillRect(x,0,.75,480);
  ctx.fillStyle='rgba(22,56,51,.055)';
  for(let y=0;y<480;y+=3)ctx.fillRect(0,y,192,.75);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  // Both sides can be approached on foot. Two outward windings let the reverse
  // carry an upright print too. Bow the middle while the arms hold the hems.
  const positions=[],uv=[],indices=[];
  const columns=10;
  const heights=[0,.008,.019,.030,...Array.from({length:15},(_,i)=>(i+1)/16),.970,.981,.992,1];
  const rows=heights.length-1;
  for(const reverse of [false,true]){
    const first=positions.length/3;
    for(let j=0;j<=rows;j++)for(let i=0;i<=columns;i++){
      const u=i/columns,v=heights[j];
      const bow=Math.sin(Math.PI*v)*(.023*Math.sin(2*Math.PI*u+.55)+.014);
      const edge=Math.min(v,1-v);
      const sleeve=edge<.03 ? .030*Math.sin(Math.PI*edge/.03) : 0;
      const ripple=.009*Math.sin(11*u+4*v)*Math.sin(Math.PI*v);
      positions.push((u-.5)*.69,(v-.5)*1.62,bow+ripple+(reverse?-1:1)*(.002+sleeve));
      uv.push(reverse?1-u:u,v);
      if(i<columns && j<rows){
        const a=first+j*(columns+1)+i,b=a+1,c=a+columns+1,d=c+1;
        if(reverse)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
      }
    }
  }
  const cloth=new THREE.BufferGeometry();
  cloth.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  cloth.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  cloth.setIndex(indices);cloth.computeVertexNormals();
  const panel=new THREE.Mesh(cloth,new THREE.MeshStandardMaterial({
    map,roughness:.96,emissive:'#c1c6bf',emissiveMap:map,emissiveIntensity:.62,
  }));
  panel.name='Bocce Courts fabric banner';
  panel.rotation.y=-Math.atan2(sign.tz,sign.tx);
  panel.position.fromArray(sign.point(.465,3.355,0));
  parent.add(panel);
}

export function marketApproachZone(x,z) {
  const terminal = ferryBuildingZone(x,z);
  if (terminal) return terminal;
  const pier=cruisePlazaZone(x,z) || northPointFrontZone(x,z) || pier23Zone(x,z) || pierNineteenZone(x,z) || pierHalfZone(x,z) || pierSevenZone(x,z) || pierFifteenZone(x,z) || pierNineZone(x,z) || broadwayWaterfrontZone(x,z) || pierFiveZone(x,z) || pierThreeZone(x,z) || pierOneZone(x,z);
  if (pier) return pier;
  if (onHarryBridgesPlaza(x,z)) return islandZone;
  const postal=postalLobbyZone(x,z);
  if (postal) return postal;
  if(x>=-208 && x<=-182 && z>=5.1 && z<=9.65)return annexZone;
  if (x >= -233.5 && x <= -201.5 && z >= -80.1 && z <= 31) return annexZone;
  if (x >= -405 && x <= -228 && z >= -88 && z <= 7) return oneMarketZone;
  if (x >= -310 && x <= -227 && z >= -105.6 && z <= -100.4) return donCheeZone;
  if (inBasinPlaza(x,z)) return courtZone;
  if (x >= -419 && x <= -303 && z >= -158 && z <= -102) return courtZone;
  return null;
}

export function allowMarketApproach(extend, colliders) {
  for (const path of [...walks, ...crossings, ...missionCrosswalks]) {
    // Keep the player on the surveyed paths, including the two pedestrian refuges.
    const radius = 1.38;
    for (let i = 1; i < path.length; i++) {
      const [x,z] = path[i-1], dx = path[i][0]-x, dz = path[i][1]-z;
      const count = Math.max(1, Math.ceil(Math.min(Math.abs(dx),Math.abs(dz))/.48));
      for (let j=0; j<count; j++) {
        const ax=x+dx*j/count, az=z+dz*j/count;
        const bx=x+dx*(j+1)/count, bz=z+dz*(j+1)/count;
        extend(Math.min(ax,bx)-radius,Math.max(ax,bx)+radius,
          Math.min(az,bz)-radius,Math.max(az,bz)+radius);
      }
    }
  }
  allowFootprint(entranceApron,extend,.34);
  allowAnnexLandings(extend,colliders);
  allowMissionFixtures(colliders);
  allowSteuartFixtures(colliders);
  addOneMarketCurbCollisions(colliders);
  allowBocceTerrace(extend,colliders);
  allowBasinPlaza(extend,colliders);
  allowHarryBridgesPlaza(extend,colliders);
  allowFerryBuilding(extend,colliders);
  allowPierOne(extend,colliders);
  allowPierHalf(extend,colliders);
  allowPierThree(extend);
  allowPierFive(extend,colliders);
  allowPierSeven(extend,colliders);
  allowBroadwayWaterfront(extend,colliders);
  allowPierNine(extend,colliders);
  allowPierNineteen(extend,colliders);
  allowPier23(extend,colliders);
  allowCruisePlaza(extend,colliders);
  allowNorthPointFront(extend,colliders);
  allowPierFifteen(extend,colliders);
  for(const [x,z] of lamps){
    const r=z < -130 ? .119 : .178;
    colliders.push({minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,name:'Steuart lamp base'});
  }
}

function paintCrossing(batch, material, a, b) {
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]), dx=(b[0]-a[0])/length, dz=(b[1]-a[1])/length;
  for(let u=.5;u<length-.3;u+=1.25) {
    const x=a[0]+dx*u,z=a[1]+dz*u;
    batch.strip(material,[[x-dz*1.75,z+dx*1.75],[x+dz*1.75,z-dx*1.75]],.53,-.044);
  }
}

// Close the visible gap between the existing inland carriageway, the
// plaza paving and Four Embarcadero Center. Scenery only. The public
// walk still ends at the surveyed plaza paths. Estimated from Esri imagery.
function centerApron(batch,concrete,brick,solid,white){
  // Join the last section of EmbarcaderoApproach at the same x station.
  // A perpendicular offset at this bend left an open wedge in the walk.
  const inland=roads[1], [x,z]=inland.at(-5), [a,b]=inland.at(-6);
  const road=[[-523,z+(-523-x)*(b-z)/(a-x)],...inland.slice(-5)];
  const verge=road.map(([u,v])=>[u,v+10.6]);
  // Keep the substrate beneath the dual tracks and both carriageways.
  // Neither the grade sampler nor the controller gains any new surface.
  batch.floor(concrete,[[-523,-227.3],[-535,-229.4],[-624.6,-243],[-659.8,-251],[-694,-256],
    ...verge.toReversed()],-.162);
  const curb=solid('#aaaba3'),gutter=solid('#928e84');
  for(let i=1;i<road.length;i++){
    const [l,h]=road[i-1],[r,k]=road[i];
    const p=(t,d,y)=>[l+t*(r-l),y,h+t*(k-h)+d];
    const strip=(mat,d,e,y,top=y,lo=0,hi=1)=>batch.quad(mat,
      p(lo,d,y),p(hi,d,y),p(hi,e,top),p(lo,e,top));
    strip(concrete,5.68,10.6,.01);
    strip(curb,5.4,5.68,.01);
    strip(curb,5.4,5.4,-.18,.01);
    strip(gutter,5.07,5.4,-.071);
    strip(white,3.38,3.48,-.057);
    // Carry the divider's nine-metre phase through every bend.
    for(let start=-525;start>r;start-=9){
      const lo=Math.min(l,start),hi=Math.max(r,start-3);
      if(lo>hi)strip(white,.435,.565,-.056,-.056,(lo-l)/(r-l),(hi-l)/(r-l));
    }
  }
  const backdrop=solid('#727e67');
  // Join the back of the sidewalk to the park edge, staying outside
  // the dry basin cut even where the new curb meets the old paving.
  batch.floor(backdrop,[...verge,[-694,-45],[-565,-37],[-521,-84],[-534,-107],
    [-551.9,-118.9],[-544,-150],[-540,-182]],-.096);
  // The brick edge recedes from the verge here. Close the tapered end
  // under the existing brick course, short of the basin and its fence.
  batch.floor(concrete,[...verge.slice(0,3),[-540,-182],[-523,-179]],-.014);
  batch.floor(brick,[[-563.3,-114],[-524.4,-84.9],[-461,-85.3],[-500,-35],
    [-570,-36],[-595,-66]],-.008);
  batch.strip(concrete,[[-563.3,-114],[-524.4,-84.9],[-461,-85.3]],1.3,-.003);
}

export function buildMarketApproach(batch,ground,wall,solid,{roads:asphalt,concrete,walk,white,paving,parent,baysideGlass}) {
  const roadbed=solid('#8b8982'),rail=solid('#7d7c77',.43),groove=solid('#514f49');
  // Lay out all approaches and landings from the long court edge
  // so the scored panels keep their phase across the path junctions.
  const courtWalkway=promenadePaving(concrete,wall(courtLoop[2],courtLoop[4])).walk;
  courtWalkway.color.set('#f2ebdc');
  // Tie into the two existing ground meshes at x=-310 and the inland side of the plaza.
  ground.floor(concrete,[[-310,-218.8],[-416.1,-237.4],[-522.6,-255.8],[-540,-258.8],[-540,-100],[-435,-80],[-435,8],[-310,8]],-.18);
  ground.floor(concrete,[[-530,-256],[-695,-282.5],[-701,-230],[-535,-191]],-.17);
  batch.cutPlanes(basinTerrainCut);
  const shade=plazaShade(plazaPalms);
  const plazaEdge=buildEmbarcaderoApproach(batch,ground,solid,roads,tracks,{asphalt,concrete,paving,white,roadbed,shade});
  for(const [i,path] of roads.entries()){
    if(i===1)continue; // The palm promenade owns the inland carriageway.
    const segment=i===0 ? path.filter(([x])=>x<=northRoadJoin) : path;
    ground.strip(asphalt,segment,i<2 ? 10.8 : 8.4,-.081);
  }
  for(const path of [...tracks,...junctionTracks]) {
    const bed=path===tracks[0] || path===tracks[1] ? northTrackBed(path) : path;
    ground.strip(roadbed,bed,3.15,-.075);
    for(const side of [-.7175,.7175]) {
      const center=offsetPath(path,side);
      batch.strip(groove,center,.14,-.05);
      batch.strip(rail,center,.066,-.047);
    }
  }
  ground.floor(concrete,[[-310.3,-103],[-402,-105],[-405,-138.5],[-397,-147.2],[-358,-148.3],[-310.9,-156.5]],-.035);
  const terracePaths=[courtWalk,courtWest,steuartWalk,southWalk,courtLoop,westLink,eastLink,courtEast];
  for(const path of walks){
    // The waterfront slabs own these walks, including the turn onto the
    // Mission ramp. A full strip there would cover the first painted bar.
    if(path===marketPromenade || path===ferryLanding || path===promenade || path===missionHotelWalk)continue;
    const finish=path===buildingWalk ? paving : path===missionSidewalk ? concrete :
      terracePaths.includes(path) ? courtWalkway : walk;
    ground.strip(finish,path,4.3,.012);
  }
  ground.floor(paving,entranceApron,.024);
  for(const path of crossings) {
    if(path===donCheeCrossing) {
      // The end stations are the sidewalk edges. Share the ramp toe
      // across the full width rather than capping it with a flat pad.
      const section=([x,z],i)=>{
        const y=(i===0 || i===path.length-1) ? .012 : -.055;
        return [[x,y,z-1.85],[x,y,z+1.85]];
      };
      const rows=path.map(section);
      for(let i=1;i<rows.length;i++){
        const [a,b]=rows[i-1],[c,d]=rows[i];
        ground.quad(concrete,a,c,d,b);
      }
    } else if(path===crossing){
      // The continuous track bed carries the crossing up to the island.
      ground.strip(asphalt,path.slice(9),4,-.062);
    }
  }
  for(const [x,z] of [missionSidewalk.at(-1),buildingWalk.at(-1)]) {
    ground.floor(walk,[[x-1.5,z-1.38],[x+1.5,z-1.38],[x+1.5,z+1.38],[x-1.5,z+1.38]],.013);
  }
  buildAnnexLandings(ground,wall,concrete);
  buildMissionSteuart(batch,ground,wall,solid,parent,{
    asphalt,concrete,white,yellow:solid('#d9ab42'),
  });
  buildOneMarketCurb(batch,wall,solid,paving,buildingWalk);
  buildSteuartJunction(batch,wall,solid,parent,[tracks[2].slice(-7),tracks[3].slice(-6),...junctionTracks]);
  paintCrossing(batch,white,crossing.at(-3),[-311.5,-158.4]);
  buildFerryBuilding(batch,ground,wall,solid,paving,parent,baysideGlass);
  buildHarryBridgesPlaza(batch,ground,wall,solid,parent,plazaEdge);
  buildBocceTerrace(parent,ground,wall,solid,lawn,courts,courtWalkway);
  const brick=buildBasinPlaza(batch,ground,wall,solid,parent);
  buildCourtPlaza(batch,ground,wall,solid,brick,{asphalt,concrete,white,shade},tracks[2],tracks[3]);
  centerApron(batch,concrete,brick,solid,white);
  buildPlayingSurfaces(ground,wall,solid,courts);
  const post=solid('#303f48'), streetPost=solid('#344b59',.47), seam=solid('#879398',.52);
  const rib=solid('#394b53',.52),socket=solid('#25333c',.42);
  // The near globe in the Steuart photograph is opal below the joint. Its
  // upper half has irregular gray streaks, especially near the crown.
  const opal=solid('#ffffff',.40);
  const glassMap=new THREE.TextureLoader().load(new URL('./textures/bocce-opal-glass.webp',import.meta.url).href);
  glassMap.colorSpace=THREE.SRGBColorSpace;
  glassMap.wrapS=THREE.RepeatWrapping;
  opal.map=glassMap;
  opal.emissive.set('#abc2cf');
  opal.emissiveMap=glassMap;
  opal.emissiveIntensity=.29;
  const globeProfile=[[0,.164],[.028,.183],[.064,.211],[.115,.244],[.177,.264],
    [.236,.273],[.285,.272],[.349,.256],[.408,.226],[.456,.188],[.496,.140],
    [.525,.086],[.539,.032],[.541,0]];
  const lenses=new THREE.InstancedMesh(new THREE.LatheGeometry(
    globeProfile.map(([h,r])=>new THREE.Vector2(r,h)),32),opal,lamps.length);
  lenses.name='Steuart opal lamp globes';
  const lensMatrix=new THREE.Matrix4();
  for(const [index,[x,z]] of lamps.entries()){
    // The nearer globe stands at the raised terrace edge. Heights and the
    // banner mounting position are estimated from the April court view.
    const nearTerrace = z < -130;
    const foot = nearTerrace ? .47 : .01, neck = nearTerrace ? 3.91 : 4.74;
    const section = profile => nearTerrace ? profile.map(([y,r])=>[y,r*.66]) : profile;
    if(nearTerrace){
      turned(batch,post,x,z,section([[foot,.18],[foot+.08,.18],[foot+.11,.162],[foot+.36,.15],
        [foot+.49,.107],[neck-.17,.080],[neck-.14,.125],[neck-.09,.13],[neck,.186]]),16);
      // Slender cast flutes taper into the upper bead of the socket.
      for(let i=0;i<10;i++){
        const a=i*Math.PI/5,dx=Math.cos(a),dz=Math.sin(a);
        beam(batch,rib,[x+.069*dx,foot+.53,z+.069*dz],
          [x+.054*dx,neck-.26,z+.054*dz],.009);
      }
      turned(batch,socket,x,z,[[neck-.27,.055],[neck-.26,.071],[neck-.24,.072],
        [neck-.22,.059],[neck-.11,.078],[neck-.076,.101],[neck-.054,.105],
        [neck-.045,.092],[neck-.023,.117],[neck,.119]],24);
    }else{
      // The row beyond the courts has a straight foot drum, a shadow
      // under its lip and a bell that narrows into the shaft. The heights
      // of the casting and its upper joint are estimated from the photograph.
      turned(batch,streetPost,x,z,[[foot,.178],[.27,.178],[.301,.173],[.312,.157],
        [.326,.151],[.335,.160],[.355,.162],[.381,.150],[.434,.132],[.53,.116],
        [.72,.107],[1.08,.100],[1.11,.097],[neck-.18,.069],[neck-.15,.087],
        [neck-.107,.107],[neck-.068,.137],[neck-.024,.147],[neck,.163]],24);
      turned(batch,socket,x,z,[[.307,.163],[.318,.161]],24);
      turned(batch,streetPost,x,z,[[1.08,.099],[1.09,.103],[1.12,.102],[1.13,.097]],24);
      turned(batch,socket,x,z,[[neck-.048,.143],[neck-.041,.153],[neck-.021,.155],[neck-.016,.147]],24);
    }
    const lensScale=nearTerrace ? .68 : 1, widthScale=nearTerrace ? .66 : 1;
    lenses.setMatrixAt(index,lensMatrix.makeScale(widthScale,lensScale,widthScale).setPosition(x,neck,z));
    turned(batch,seam,x,z,section([[neck+.258*lensScale,.274],[neck+.265*lensScale,.275]]),32);
    if(x===-334){
      const sign=wall([x+.92,z],[x-.08,z]);
      for(const h of [2.545,4.165]){
        const collarRadius=h<3?.103:.093;
        turned(batch,socket,x,z,[[h-.044,collarRadius-.005],[h-.039,collarRadius],
          [h+.038,collarRadius],[h+.045,collarRadius-.005]],24);
        sign.box(socket,.055,.92,h-.018,h+.018,-.023,.023);
        sign.box(socket,.04,.069,h-.024,h+.024,-.03,.03);
      }
      bocceBanner(parent,sign);
    }
  }
  parent.add(lenses);
}
