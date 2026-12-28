// © OpenStreetMap contributors: Pier 9 (25478417), Herb Caen Way (659132373),
// west sidewalk (774711632), entrance, bicycle racks and palm survey nodes.
// Bay proportions and vertical dimensions are estimated from Michael Rivera's
// 2012 elevation and the Port's June 2024 retrofit presentation, slide 20.
import * as THREE from 'three';
import { promenadeAsphalt, promenadePaving } from './PromenadePaving.js';
import { surveyedTracks } from './ChestnutStreetcar.js';
import { palmMedianPaving } from './WaterfrontPalms.js';
import { pierPoint as xy, pierCoordinates } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { beam, bikeHoop, turned } from './WaterfrontFixtures.js';
import { buildFreightBulkhead } from './PierBulkhead.js';

// The wings recede behind the portal in both oblique photographs.
// Keep the rear seam and the navigable threshold in their original places.
const center=-429.78,face=6.79,wingSetback=.84;
const faceAt=u=>face-(u-center)*.0216;
const curbAt=u=>-3.74-(u+374)*.02;
const westAt=u=>-42.88-(u+358.73)*.0195;
const end=-466;
const racks=[[-414.84,4.89],[-443.27,5.58]];
const lampSite=[-443.37,-2.56];
export const pierNinePalms=[[-403.14,-16.53],[-403.74,-27.8],[-421.3,-17.12],
  [-421.89,-27.88],[-451.43,-14.80],[-451.67,-25.80]].map(xy);
const zone={id:'pier-nine',name:'Pier 9 · The Embarcadero'};
const frontage=[[-372.8,curbAt(-372.8)],[end,curbAt(end)],[end,18.82],
  [-454.55,18.62],[-454.55,faceAt(-454.55)], [center-4.51,faceAt(center-4.51)],
  [center-4.51,faceAt(center-4.51)+4.20],[center+4.51,faceAt(center+4.51)+4.20],
  [center+4.51,faceAt(center+4.51)],[-405.20,faceAt(-405.20)],[-405.52,16.9],
  [-400.20,17.15],[-372.8,16.82]];
const westWalk=[[-371,westAt(-371)-2.15],[end,westAt(end)-2.15],
  [end,westAt(end)+2.15],[-371,westAt(-371)+2.15]];
const platformLink=[[-386.4,-16.15],[-398.36,-15.91],[-400.82,-15.83],[-400.89,-18.99],
  [-398.46,-18.97],[-398.40,-17.53],[-386.4,-17.78]];
export function pierNineZone(x,z){
  const [u,v]=pierCoordinates(x,z);
  if(u>=-389 && v< -6 && v> -40)return null;
  return u>=end && u< -373.7 && v>=-50 && v<=19.4 ? zone:null;
}
export function allowPierNine(extend,colliders){
  for(const ring of [frontage,westWalk,platformLink])allowFootprint(ring.map(xy),extend,.15,.24);
  // Three small boxes follow each flared gate foot along the angled
  // reveal. Leave the original recess and its back stop intact.
  const scale=Math.hypot(1,.0216);
  for(const a of [-4.58,4.58])for(const d of [-.45,-.20,.05]){
    const [x,z]=xy([center+(a-.0216*d)/scale,face-(d+.0216*a)/scale]);
    colliders.push({name:'Pier 9 gate foot',minX:x-.104,maxX:x+.104,minZ:z-.14,maxZ:z+.14});
  }
  for(const [u,v] of racks){
    for(const delta of [-.44,.44]){
      const [x,z]=xy([u+delta,v]);
      colliders.push({name:'Pier 9 bicycle stand',minX:x-.12,maxX:x+.12,minZ:z-.46,maxZ:z+.46});
    }
  }
  const [x,z]=xy(lampSite);
  colliders.push({name:'Pier 9 streetlight',minX:x-.32,maxX:x+.32,minZ:z-.32,maxZ:z+.32});
}

// The curb lamp in the west elevation has a pale skirted foot and pendant
// glass below two swept arms. Heights and cast sections are photo estimates.
function pierNineStreetLamp(batch,wall,solid) {
  const [u,v]=lampSite, [x,z]=xy(lampSite);
  const w=wall([x,z],xy([u+1,v]));
  const shaft=solid('#889593',.62), base=solid('#acb4b0',.74);
  const casting=solid('#566561',.53), lip=solid('#83968e',.51), glass=solid('#dce1dc',.39);
  turned(batch,base,x,z,[[.035,.32],[.09,.34],[.15,.32],[.21,.27],[.80,.235],
    [.84,.28],[.96,.28],[1.00,.24],[1.20,.22],[1.24,.17],[1.30,.14]],12);
  turned(batch,shaft,x,z,[[1.20,.15],[1.34,.137],[11.93,.088],[11.99,.143],
    [12.09,.15],[12.14,.13],[12.30,.125],[12.38,.17],[12.44,.16],[12.44,0]],16);
  for(const side of [-1,1]) {
    const at=(a,h)=>w.point(side*a,h,0);
    const curve=[[.06,12.04],[.32,12.15],[.56,12.36],[.80,12.64],
      [1.04,12.77],[1.18,12.74],[1.23,12.61]];
    for(let j=1;j<curve.length;j++)
      beam(batch,casting,at(...curve[j-1]),at(...curve[j]),.067);
    beam(batch,lip,at(.13,12.38),at(.38,12.38),.052);
    beam(batch,lip,at(.38,12.38),at(.68,12.50),.047);
    const [lx,,lz]=at(1.23,0);
    turned(batch,casting,lx,lz,[[12.11,.235],[12.16,.255],[12.23,.22],
      [12.34,.168],[12.42,.14],[12.44,.17],[12.49,.14],[12.53,.083],[12.66,.049]],20);
    turned(batch,glass,lx,lz,[[11.63,0],[11.64,.035],[11.70,.097],[11.83,.156],
      [12.03,.201],[12.12,.203]],20);
    turned(batch,lip,lx,lz,[[12.075,.203],[12.086,.215],[12.126,.219],[12.139,.207]],20);
  }
}

// Register the score lines and the wall shadows to the concrete itself.
// A separate layer of strips breaks up at shallow angles along the walk.
function apronShade(at,half,run,flare){
  const canvas=document.createElement('canvas');
  canvas.width=2048;canvas.height=512;
  const ctx=canvas.getContext('2d'),width=-389-end,depth=24;
  ctx.fillStyle='white';
  ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.setTransform(canvas.width/width,0,0,-canvas.height/depth,
    -end*canvas.width/width,canvas.height*(1-4/depth));
  const line=(a,b,size,tone)=>{
    ctx.strokeStyle=tone;
    ctx.lineWidth=size;
    ctx.beginPath();
    ctx.moveTo(...a);
    ctx.lineTo(...b);
    ctx.stroke();
  };
  const joint=(a,b)=>{
    line(a,b,.075,'rgba(40,33,28,.18)');
    line(a,b,.026,'#747474');
  };
  for(const side of [-1,1]){
    const limit=side>0?-389:end;
    for(let i=0;i<=(Math.abs(limit-center)-half)/3.05;i++){
      const u=center+side*(half+i*3.05);
      joint(at(u,i===0?run:0),[u,faceAt(u)+wingSetback]);
    }
    const u=center+side*half/3;
    joint(at(u,run),[u,faceAt(u)]);
  }
  for(const d of [run,run+3.05,run+6.1])joint(at(end,d),at(-389,d));

  // Three concrete pours span the freight drive. Carry the joints down
  // the flares to the gutter at the actual change of slope.
  for(const side of [-1,1]){
    const lip=center+side*half;
    joint(at(lip+side*flare),at(lip,run));
    for(const u of [lip,center+side*half/3])joint(at(u,-.21),at(u,run));
  }
  // The stepped plinth and each recessed wing have different shadow lines.
  const front=(x,d)=>[center+x,faceAt(center+x)-d];
  for(const side of [-1,1]){
    for(const [span,tone] of [[1.55,'rgba(25,23,21,.12)'],[.69,'rgba(25,23,21,.23)'],[.27,'rgba(25,23,21,.48)']]){
      line(front(side*4.7,.27),front(side*10.55,.27),span,tone);
      line(front(side*10.55,.22-wingSetback),front(side*24.56,.22-wingSetback),span,tone);
      line(front(side*24.56,.22-wingSetback),front(side*24.56,-10.53),span,tone);
    }
  }
  const map=new THREE.CanvasTexture(canvas);
  // SurfaceBatch supplies (world X, -world Z). Undo the pier rotation.
  const [x,z]=xy([end,-4]),[a,b]=xy([end+1,-4]),c=a-x,s=b-z;
  map.matrixAutoUpdate=false;
  map.matrix.set(c/width,-s/width,-(x*c+z*s)/width,
    s/depth,c/depth,(z*c-x*s)/depth,0,0,1);
  map.anisotropy=8;
  return map;
}

export function buildPierNine(batch,ground,wall,solid,parent,concrete,roads,buildings,project,paving){
  buildFreightBulkhead(batch,wall,solid,parent,buildings,project,{center,face,faceAt,wingSetback,number:9,halfWidth:24.34,rollerDoor:false});
  const iron=solid('#535f60',.4),edge=solid('#9b9990'),joint=solid('#8a8981');
  const strip=(material,a,b,width,y)=>batch.strip(material,[xy(a),xy(b)],width,y);
  // The driveway lines up with the freight arch. Its flare and 1.85 m
  // slope are estimated from the west elevation. Use the same grade for feet.
  const run=1.85,half=4.6,flare=1.25;
  // Use the same aggregate on the driveway and its flares. Align the
  // poured bays with the curb instead of the rectangular world grid.
  const apron=solid('#eeece6');
  apron.map=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  apron.map.colorSpace=THREE.SRGBColorSpace;
  apron.map.wrapS=apron.map.wrapT=THREE.RepeatWrapping;
  apron.map.repeat.setScalar(.28);
  apron.map.anisotropy=8;
  apron.userData.groundTiling=true;
  const pan=apron.clone();
  pan.color.set('#bcbab4');
  const ramp=apron.clone();
  ramp.color.set('#d4d1c8');
  const at=(u,d=0)=>[u,curbAt(u)+d];
  apron.aoMap=ramp.aoMap=apronShade(at,half,run,flare);
  // As on Pier 7, attenuate direct sunlight outside the shadow camera.
  apron.onBeforeCompile=ramp.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
      `#include <aomap_fragment>
       reflectedLight.directDiffuse *= mix(vec3(.29,.34,.43),vec3(1.),ambientOcclusion);`);
  };
  const cut=[center+half,center-half],lip=cut.map(u=>at(u));
  const corners=[at(cut[0]+flare),at(cut[1]-flare)];
  const landing=cut.map(u=>at(u,run));
  ground.floor(apron,[at(-389),corners[0],...landing,corners[1],at(end),[end,18.82],[-451.5,18.57],
    [-405.83,16.79],[-400.13,17.27],[-389,17.07]].map(xy),.054);
  const grade=(x,z)=>{
    const [u,v]=pierCoordinates(x,z);
    return -.085+.139*(v-curbAt(u))/run;
  };
  ground.floor(ramp,[lip[0],...landing,lip[1]].map(xy),grade);
  for(const i of [0,1]){
    const sign=i===0?1:-1;
    ground.floor(ramp,[corners[i],landing[i],lip[i]].map(xy),
      (x,z)=>grade(x,z)+.139*sign*(pierCoordinates(x,z)[0]-cut[i])/flare);
  }
  const west=wall(xy(westWalk[2]),xy(westWalk[3]));
  const inlandPaving=promenadePaving(concrete,west);
  inlandPaving.walk.color.set('#e9e6de');
  ground.floor(inlandPaving.walk,westWalk.map(xy),.051);
  // The inland sidewalk runs straight to the Broadway crossing. Return
  // the granite nose into a sloped concrete pan, with a dark asphalt seam.
  // Estimated section sits entirely on the road side of the survey line.
  const curb=[[0,.051],[-.036,.054],[-.19,.054],[-.224,.047],[-.246,.023],
    [-.26,-.06],[-.30,-.08],[-.42,-.089],[-.72,-.082],[-.765,-.09]];
  const curbMats=[joint,inlandPaving.cap,inlandPaving.cap,inlandPaving.cap,inlandPaving.face,
    joint,pan,pan,joint];
  // Share the ends of the pan and asphalt exactly, including at the
  // block joins. Distances in the profile are normal to the curb.
  const inlandAt=(u,[d,y])=>{
    const [x,z]=xy([u,westAt(u)+2.15-d*Math.hypot(1,.0195)]);
    return [x,y,z];
  };
  for(let j=0;j<curbMats.length;j++){
    const a=curb[j],b=curb[j+1];
    ground.quad(curbMats[j],inlandAt(end,a),inlandAt(-371,a),inlandAt(-371,b),inlandAt(end,b));
  }
  ground.floor(concrete,platformLink.map(xy),.122);
  for(let i=1;i<platformLink.length;i++){
    const side=wall(xy(platformLink[i-1]),xy(platformLink[i]));
    side.panel(edge,0,side.length,-.09,.122);
  }
  // Continue the Pier 15 pours to Broadway with the seam outside
  // the cycle stripe. Keep one walk plane across the material joints
  // so an exact hit on a shared edge cannot fall through both rings.
  const {street,lane:shoulder}=promenadeAsphalt(roads);
  const roadBand=(inner,outer,pad=0)=>[inner(end-pad),outer(end-pad),
    outer(-389+pad),inner(-389+pad)].map(xy);
  const lipSide=u=>at(u,.10),stripe=u=>at(u,-3.95);
  const railSide=u=>at(u,-17.9),roadLimit=u=>[u,-56];
  // Overlap the adjacent asphalt by 1 mm for height queries only.
  // The two blocks split their shared edges at different offsets.
  ground.register(roadBand(lipSide,roadLimit,.001),-.09);
  // Match the adjacent Green Street section through the driveway.
  // The colour and edge lines replace asphalt at grade. Leave the
  // Broadway approach uncoloured between alternating dashed borders.
  const green=shoulder.clone(),paint=solid('#dedfd7');
  green.color.setRGB(.49,1.59,1.12);
  green.emissive.set('#34664f');
  const band=(mat,a,b,lo,hi)=>ground.batch.floor(mat,
    [at(a,-lo),at(a,-hi),at(b,-hi),at(b,-lo)].map(xy),-.09);
  // The curb assembly fills the inner shoulder up to this seam.
  // Cut the asphalt at the same line to avoid a second surface below it.
  const seam=.80;
  band(shoulder,end,-389,seam,2.02);
  band(green,end,-401,2.10,3.62);
  band(shoulder,-401,-389,2.10,3.62);
  band(shoulder,end,-389,3.70,3.95);
  for(const d of [2.02,3.62]){
    band(paint,end,-401,d,d+.08);
    for(let u=-401;u<-389;u+=3){
      band(shoulder,u,u+1.5,d,d+.08);
      band(paint,u+1.5,u+3,d,d+.08);
    }
  }
  // The three inland lanes narrow toward Broadway. Keep the paint in
  // the asphalt plane on both carriageways, from the gutter to the
  // track bed. Follow the inland pan rather than the pier bearing.
  const sidewalk=u=>westAt(u)+2.15;
  const inlandEdge=u=>[u,sidewalk(u)-curb.at(-1)[0]*Math.hypot(1,.0195)];
  const divider=(u,k)=>{
    const island=THREE.MathUtils.lerp(-27.80,-29.88,(u-end)/64);
    return THREE.MathUtils.lerp(sidewalk(u),island,k/3);
  };
  const line=(k,d)=>u=>[u,divider(u,k)+d];
  // Carry the aggregate in world space while the wheel paths narrow
  // with the lanes. Fade at the ends where the neighbouring pours take over.
  const traffic=street.clone(),uv=[];
  batch.surfaceUVs ??=new Map();
  batch.surfaceUVs.set(traffic,uv);
  traffic.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 laneUV;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>',`#include <uv_vertex>
        laneUV=uv;
        vMapUv=(mapTransform*vec3(position.x,-position.z,1.)).xy;`);
    shader.fragmentShader='varying vec2 laneUV;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`#include <map_fragment>
        float fade=smoothstep(0.,8.,laneUV.y)*(1.-smoothstep(69.,77.,laneUV.y));
        float wheel=1.-smoothstep(.04,.18,abs(abs(laneUV.x-.5)-.22));
        diffuseColor.rgb*=1.+fade*(.17*wheel-.16*smoothstep(.36,.50,abs(laneUV.x-.5)));`);
  };
  const laneStops=[end];
  for(let u=-459;u+3<-389;u+=12)laneStops.push(u,u+3);
  laneStops.push(-389);
  for(let i=1;i<laneStops.length;i++){
    const a=laneStops[i-1],b=laneStops[i];
    const lay=(lo,hi,l=0,r=1,left=0,right=0,mat=traffic)=>{
      const point=(u,edge,h)=>{
        const [x,z]=xy(edge(u));
        return [x,-.09+(u===end || u===-389?0:h),z];
      };
      ground.quad(mat,point(a,lo,left),point(a,hi,right),point(b,hi,right),point(b,lo,left));
      if(mat===traffic)uv.push(l,a-end,r,a-end,r,b-end,l,a-end,r,b-end,l,b-end);
    };
    const dash=i%2?street:paint;
    const near=u=>at(u,-7.39),far=u=>at(u,-7.51);
    // Leave the full cycle strip and track bed flat. Use the mapped
    // palm island edge as the limit of the second driving lane.
    const bay=u=>at(u,-10.88);
    lay(stripe,near);
    lay(near,far,0,1,0,0,dash);
    lay(far,bay);
    lay(bay,railSide,0,1,0,0,street);

    // Split the outside lane at its shallow crown. Run the fall to
    // the gutter and meet the flat stripes before the first divider.
    const across=t=>u=>[u,THREE.MathUtils.lerp(inlandEdge(u)[1],divider(u,1)-.06,t)];
    lay(inlandEdge,across(.48),0,.48,0,.022);
    lay(across(.48),across(.88),.48,.88,.022,0);
    lay(across(.88),line(1,-.06),.88,1);
    for(const k of [1,2]){
      lay(line(k,-.06),line(k,.06),0,1,0,0,dash);
      lay(line(k,.06),line(k+1,-.06));
    }
    lay(line(3,-.06),railSide,0,1,0,0,street);
  }
  batch.floor(roads,roadBand(inlandEdge,roadLimit),-.09);
  // Carry the Green Street alignment to the car's southern limit, then
  // ease across to the existing Broadway rail ends beyond the palms.
  const tracks=surveyedTracks(end,-440);
  const alignment=tracks.map((line,i)=>{
    const points=line.map(p=>pierCoordinates(...p));
    const target=i===0?-26.40:-22.78;
    const start=points.at(-1)[1];
    for(let k=1;k<=8;k++){
      const t=k/8;
      points.push([-440+51*t,start+(target-start)*t*t*(3-2*t)]);
    }
    for(let k=1;k<points.length;k++){
      const a=points[k-1],b=points[k];
      for(const d of [-.7175,.7175]){
        strip(joint,[a[0],a[1]+d],[b[0],b[1]+d],.145,-.067);
        strip(iron,[a[0],a[1]+d],[b[0],b[1]+d],.064,-.06);
      }
      beam(batch,iron,[xy(a)[0],5.75,xy(a)[1]],[xy(b)[0],5.75,xy(b)[1]],.018);
    }
    return points;
  });
  const setts=palmMedianPaving(paving,pierNinePalms,{left:end,right:-389,near:-32,far:-12});
  // In Rivera's west elevation the granite track bed is broken into
  // cool grey and warm grey courses, much darker than the island curbs.
  // Modulate the existing half-bond beneath the projected palm shadows.
  const stone=setts.map.image.getContext('2d');
  stone.save();
  stone.globalCompositeOperation='multiply';
  const tones=['#b4b8be','#bcbfc3','#efeae2','#d0cecb','#dddad6'];
  let seed=9;
  for(let row=0;row*4.5<stone.canvas.height;row++){
    for(let x=-(row%2)*4.5;x<stone.canvas.width;x+=9){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      stone.fillStyle=tones[seed%tones.length];
      stone.fillRect(x,row*4.5,9,4.5);
    }
  }
  stone.restore();
  // Carry the setts through the rail curve. Match the Broadway bed
  // and its two concrete shoulders at the platform end.
  const [inland,bayside]=alignment;
  const offset=(line,d)=>line.map(([u,v])=>[u,v+d]);
  // Fill between both islands. Taper to Broadway's 1.32 m bed
  // and two concrete shoulders after the last palms.
  const nose=-401.75;
  const bedEdge=[[end,-25],[-440,-25],[nose,-27.55]];
  const bayEdge=[[end,-15.25],[-440,-15.60],[nose,-18.05]];
  for(const [line,sign,edgeLine] of [[inland,-1,bedEdge],[bayside,1,bayEdge]]){
    const tail=line.filter(([u])=>u>=nose);
    const border=offset(tail,1.53*sign);
    const inner=offset(tail,1.32*sign);
    ground.floor(edge,[...inner,...border.slice().reverse()].map(xy),-.08);
    ground.floor(concrete,[...border,...offset(tail,1.97*sign).reverse()].map(xy),-.08);
    edgeLine.push(...inner);
  }
  ground.floor(setts,[...bedEdge,...bayEdge.reverse()].map(xy),-.08);
  // The last palms stand beside the platform link. Keep the inland
  // curb clear of the outer rail as it sweeps into Broadway. Ease both
  // noses back from the platform. Widths estimated from the west view.
  const inner=offset(inland,-1.53).filter(([u])=>u>=-427.25 && u<=nose);
  const rims=[
    [[end,-27.80],[-402,-29.88],[-401.52,-29.71],[-401.25,-29.26],
      [-401.25,-27.60],[-401.43,-27.23],...inner.reverse(),[-440,-24.40],[end,-24.40]],
    [[end,-15.77],[-440,-16.05],[-434,-16.23],[-428,-16.84],[-421,-17.78],
      [-401.76,-18.57],[-401.39,-18.43],[-401.25,-18.08],[-401.25,-16.28],
      [-401.39,-15.93],[-401.76,-15.77],[-421,-15.28],[-440,-14.01],[end,-13.73]]
  ];
  // Rivera's street elevation shows a broad pale curb framing darker
  // setts. Turn the whole section around the noses, leaving the rail
  // clearances and the north join fixed. Widths estimated from the palms.
  for(const rim of rims){
    const normals=rim.slice(1).map(([u,v],i)=>{
      const dx=u-rim[i][0],dz=v-rim[i][1],len=Math.hypot(dx,dz);
      return [-dz/len,dx/len];
    });
    const sections=rim.map(([u,v],i)=>{
      const a=normals[i-1]??normals[0],b=normals[i]??normals.at(-1);
      const div=1+a[0]*b[0]+a[1]*b[1];
      const du=u===end?0:(a[0]+b[0])/div,dv=(a[1]+b[1])/div;
      return (d,h)=>{
        const [x,z]=xy([u+du*d,v+dv*d]);
        return [x,h,z];
      };
    });
    ground.floor(setts,sections.map(p=>{
      const [x,,z]=p(.29,.085);
      return [x,z];
    }),.085);
    // A recessed course at the asphalt line supports the broad pale
    // granite nose. Preserve the track clearances around both curves.
    const profile=[[0,-.09],[0,-.047],[.012,-.036],[.012,.049],
      [.034,.078],[.062,.085],[.266,.085],[.29,.085]];
    const finish=[joint,edge,pan,concrete,concrete,concrete,joint];
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      for(let j=0;j<finish.length;j++){
        const lo=profile[j],hi=profile[j+1];
        const surface=j<3 ? batch : ground;
        surface.quad(finish[j],a(...lo),b(...lo),b(...hi),a(...hi));
      }
    }
  }
  // Join the Pier 15 and Broadway sections with one continuous pour.
  // Match the ramp toe exactly, then widen the pan through the driveway.
  // Widths and crossfall between the surveyed curb lines are estimates.
  const section=(u,profile)=>profile.map(([d,h])=>{
    const [x,z]=xy(at(u,-d));
    return [x,h,z];
  });
  // Drop the granite nose into the driveway pour. Hold the channel
  // below the toe and pitch the concrete pan back from the asphalt.
  const approach=(u,t)=>section(u,[[0,-.085+.139*t],[.126,-.085+.139*t],
    [.16,-.085+.115*t],[.176,-.085+.023*t],[.21,-.087],
    [.68-.15*t,-.078],[.72-.15*t,-.089]]);
  const north=section(end,[[0,.055],[.065,.058],[.104,.036],[.115,-.053],
    [.155,-.079],[.53,-.087],[.57,-.084]]);
  const south=section(-374,[[0,.057],[.05,.062],[.086,.038],[.11,-.076],
    [.15,-.076],[.56,-.076],[.59,-.09]]);
  const granite=promenadePaving(concrete,wall(xy(at(end)),xy(at(-389))));
  // Continue the driveway pours across the gutter. Taper the cut in
  // the shoulder back to the two existing road sections at either end.
  const stations=[[end,north],[end+5,approach(end+5,1)],
    [corners[1][0],approach(corners[1][0],1)],[cut[1],approach(cut[1],0)],
    [cut[0],approach(cut[0],0)],[corners[0][0],approach(corners[0][0],1)],
    [-389,approach(-389,1)],[-374,south]];
  const profiles=stations.map(([u,row])=>{
    if(u<=-389)row.push(...section(u,[[seam,-.09]]));
    return row;
  });
  const finishes=[granite.cap,granite.cap,granite.face,joint,pan,joint,shoulder];
  for(let i=1;i<profiles.length;i++){
    const a=profiles[i-1],b=profiles[i];
    const drive=a[0][1]===-.085 && b[0][1]===-.085;
    for(let j=0;j<Math.min(a.length,b.length)-1;j++){
      const material=drive && j<4 ? ramp : finishes[j];
      ground.quad(material,a[j],b[j],b[j+1],a[j+1]);
    }
  }
  // The last few joints are over Broadway's separate concrete surface.
  for(let u=-376;u>-389;u-=3.05)strip(joint,at(u),[u,faceAt(u)],.018,.059);
  for(const [u,v] of racks){
    for(const delta of [-.44,.44]){
      const w=wall(xy([u+delta,v]),xy([u+delta,v+1]));
      bikeHoop(batch,w,iron);
    }
  }
  pierNineStreetLamp(batch,wall,solid);
  for(const [a,b] of [[[-373.5,16.85],[-400.13,17.27]],[[-454.55,18.62],[end,18.82]]]){
    const w=wall(xy(a),xy(b));w.box(edge,0,w.length,-.68,.055,-.12,.10);
    w.box(iron,0,w.length,.95,1.01,-.03,.03);
    for(let u=0;u<w.length;u+=.18)w.box(iron,u,u+.025,.08,.95,-.02,.02);
  }
}
