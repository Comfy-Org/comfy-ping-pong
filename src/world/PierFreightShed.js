import * as THREE from 'three';
import {promenadePaving} from './PromenadePaving.js';
import {beam,turned} from './WaterfrontFixtures.js';

// Pier 29's truck entrances and roof section follow the ARG historical resources
// report (SF Planning, 2011, pp. 14–16). Eave, ridge and monitor heights are
// fitted to the April 2022 Pier 27 crossing panorama. Distances are metres.
export const freightEdge = [[-1156.48,31.86],[-1184.17,174.54]];
const eave = 6.86;
// Shared stations keep the flush crossings aligned with the unglazed
// freight doors. Pedestrian conversions retain their raised apron.
const courtBays=[10.7,26.5,38.9,52.6,64.5,80.0,96.2,110.4,124.6,138.8];
const glazedBays=[1,3,5,7];
// Port historic district nomination, section 7 p.112. Three 25 ft
// conversions on each side. Stations inferred from the square heads in
// ARG pp.16–18 and the garden view. Glazing is independent of widening.
const originalWidth=4.88, widenedWidth=7.62;
// SFist berth view, from the open truss toward the head of the slip.
// Fit the three wide conversions to the surveyed run (stations estimated).
const slipBays=[4.46,18.7,32.1,46.9,62.4,77.6,92.2,108.1,123.5,138.3,152.7,167.4];
const slipWidth=i=>[0,3,7].includes(i)?widenedWidth:originalWidth;
const courtWidth=i=>[5,7,9].includes(i)?widenedWidth:originalWidth;
// The SFist oblique view shows a low saddle between square monitors.
// Estimate its rise at the pitch of the wider flanking aisles. The
// raised lights break the outer skyline above the connecting roof.
const centreRidge=eave+(10.3-eave)*5.55/9.65;
const roofProfile = [[-7,eave],[0,eave],[9.65,10.3],[19.3,eave],
  [24.85,centreRidge],[30.4,eave],[40,10.3],[49.6,eave],[52,eave]];

// ARG p.14 identifies ribbed wired lights. Vary transmission across the
// panes and filter the vertical flutes into the glass in distant views.
// Sixteen lights across the strip allow different cuts for adjacent bays.
function wiredGlass(solid){
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=240;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<16;i++)for(let j=0;j<5;j++){
    const tone=Math.round(115+12*Math.sin(41*i+17*j)+7*Math.cos(i*3)-j*3);
    ctx.fillStyle=`rgb(${tone-3},${tone+5},${tone})`;
    ctx.fillRect(i*32,j*48,32,48);
  }
  for(let x=0;x<512;x+=4){
    ctx.fillStyle='rgba(25,36,43,.26)';ctx.fillRect(x,0,1,240);
    ctx.fillStyle='rgba(214,227,222,.25)';ctx.fillRect(x+1,0,1,240);
  }
  for(let y=0;y<240;y+=48){
    const light=ctx.createLinearGradient(0,y,0,y+48);
    light.addColorStop(0,'rgba(12,22,30,.5)');
    light.addColorStop(.28,'rgba(12,22,30,.03)');
    light.addColorStop(1,'rgba(198,186,151,.13)');
    ctx.fillStyle=light;ctx.fillRect(0,y,512,48);
  }
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=THREE.RepeatWrapping;
  map.anisotropy=8;
  map.colorSpace=THREE.SRGBColorSpace;
  const mat=solid('#eef4f1',.42);
  mat.map=mat.emissiveMap=map;
  mat.emissive.set('#b9af9b');
  return mat;
}

// Each window shares one material. A sloped sill clips the lower edge
// of the texture while the top of the sash stays level.
export function wiredPanel(w,mat,point,a,b,lo,hi,head,column,cols,rows){
  const u=(column%16)/16,v=u+cols/16,t=rows/5;
  const scale=t/(head-Math.min(lo,hi));
  const l=t-(head-lo)*scale,r=t-(head-hi)*scale;
  const batch=w.batch;
  batch.quad(mat,point(a,lo),point(b,hi),point(b,head),point(a,head));
  batch.surfaceUVs??=new Map();
  if(!batch.surfaceUVs.has(mat))batch.surfaceUVs.set(mat,[]);
  batch.surfaceUVs.get(mat).push(u,l,v,r,v,t,u,l,v,t,u,t);
}

export function shedMaterials(solid) {
  function finish(color, bounce, intensity) {
    const material = solid(color);
    material.emissive.set(bounce);
    material.emissiveIntensity = intensity;
    return material;
  }
  const concrete = finish('#dfceb0','#ddc9a8',.62);
  const grain = new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.repeat.set(1/11,1/5.5);
  grain.colorSpace = THREE.SRGBColorSpace;
  grain.anisotropy = 8;
  concrete.map = concrete.emissiveMap = grain;
  concrete.userData.wallTiling = true;
  // Filter the corrugated steel in the distance. A common vertical
  // repeat replaces dozens of nearly coplanar strips per door.
  const ribs=document.createElement('canvas');
  ribs.width=8; ribs.height=32;
  const ctx=ribs.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,32);
  for(const [t,color] of [[0,'#686868'],[.1,'#bbbbbb'],[.18,'#ffffff'],[.84,'#eaeaea'],[1,'#969696']])
    gradient.addColorStop(t,color);
  ctx.fillStyle=gradient;
  ctx.fillRect(0,0,8,32);
  const roll=new THREE.CanvasTexture(ribs);
  roll.wrapS=roll.wrapT=THREE.RepeatWrapping;
  roll.colorSpace=THREE.SRGBColorSpace;
  roll.repeat.set(1,1/.146);
  const shutter=finish('#aea997','#ada58e',.61);
  shutter.map=shutter.emissiveMap=roll;
  shutter.userData.wallTiling=true;
  const darkDoor=shutter.clone();
  darkDoor.color.set('#585950');
  darkDoor.emissive.set('#494c48');
  return { concrete, shutter, darkDoor, wired:wiredGlass(solid), cornice: finish('#dbccaf','#c3ae8e',.55), reveal: solid('#554e43'),
    slat: finish('#827c68','#a09681',.50),
    frame: finish('#959483','#a89c89',.50), sash: finish('#f4f1e5','#edece4',.80),
    roof: finish('#cfc5b5','#d0c4a9',.48), cap: finish('#c0b8a5','#c6bca5',.71) };
}

function entrance(w, batch, m, glass, x, width, glazed, solidSides, repaired) {
  const left = x - width / 2, right = x + width / 2;
  const head = 5.54, clip = repaired ? 0 : .36, sill = .10, back = -.38, front = .09;
  // Cut-back concrete jambs and a square repair lintel replace the
  // haunches of the smaller openings. Keep the guides inside both.
  if(repaired){
    for(const a of [left-.29,right])w.box(m.cap,a,a+.29,sill,head,.085,.13);
    w.box(m.cap,left-.29,right+.29,head,head+.32,.085,.13);
  }
  const corners = repaired
    ? [[left,sill],[left,head],[right,head],[right,sill]]
    : [[left,sill],[left,head-clip],[left+clip,head],
       [right-clip,head],[right,head-clip],[right,sill]];
  for (let i=1; i<corners.length; i++) {
    // The masonry boxes already close the straight jambs. Inset their
    // dark lining into the opening to avoid coplanar concrete at a rake.
    const jamb=i===1 ? .018 : i===corners.length-1 ? -.018 : 0;
    const a = [corners[i-1][0]+jamb,corners[i-1][1]];
    const b = [corners[i][0]+jamb,corners[i][1]];
    batch.quad(m.reveal, w.point(...a,front), w.point(...b,front),
      w.point(...b,back), w.point(...a,back));
  }
  if(!repaired)for (const [edge,inset] of [[left,clip],[right,-clip]]) {
    batch.triangle(m.concrete, w.point(edge,head-clip,front),
      w.point(edge,head,front), w.point(edge+inset,head,front));
  }
  // The barrel and runners sit in shadow just inside the opening.
  w.box(m.slat,left,right,.022,sill,back-.04,front+.03);
  const glassHead=2.86;
  w.panel(m.shutter,left,right,glazed?glassHead:sill,head,back);
  if(glazed)w.panel(m.reveal,left,right,sill,glassHead,back-.015);
  for(const u of [left,right-.09]) w.panel(m.reveal,u,u+.09,sill,head-clip,back+.04);
  // Recess the shutter behind a deep hood. The two diagonal cheeks
  // carry the shadow around the clipped corners in the crossing view.
  w.box(m.reveal,left+clip,right-clip,head-.23,head,back+.01,-.07);
  for(const [x,sign] of [[left,1],[right,-1]]){
    const p=(u,y)=>w.point(x+sign*u,y,back+.045);
    if(!repaired)batch.quad(m.reveal,p(0,head-clip-.26),p(clip,head-.23),p(clip,head),p(0,head-clip));
    const jamb=x+sign*.085;
    w.box(m.slat,jamb-.06,jamb+.06,sill,head-clip,back+.06,-.05);
  }
  if(!glazed)w.panel(m.slat,left,right,sill,sill+.13,back+.04);
  if (!glazed) return;
  // In the garden view the door pair sits forward of the lowered
  // shutter, between fixed lights. The deeper head shades the transom.
  const leaf=solidSides?.93:1.02,ledge=back+.21;
  w.box(m.reveal,left+.10,right-.10,glassHead,glassHead+.135,back,-.06);
  w.box(m.sash,left+.13,right-.13,glassHead-.105,glassHead,back,ledge);
  w.box(m.sash,left+.13,right-.13,sill,.20,back,ledge);
  const fixed=(width-.34)/2-leaf;
  const count=Math.ceil(fixed/1.75);
  const edges=[];
  for(let i=0;i<=count;i++)edges.push(leaf+fixed*i/count);
  const bays=[...edges.slice().reverse().map(d=>x-d),x,...edges.map(d=>x+d)];
  for(const u of bays)w.box(m.sash,u-.043,u+.043,.18,glassHead-.09,back+.01,ledge);
  for(let i=1;i<bays.length;i++){
    const a=bays[i-1]+.04,b=bays[i]-.04;
    const moving=i===count+1||i===count+2;
    const plane=moving?ledge-.043:back+.075;
    const panel=(lo,hi,row,filter)=>glass.addPanel(w,[a,b],[lo,hi],
      {columns:[i-1,i],rows:[row,row+1],depth:plane,filter});
    if(moving){
      const handle=i===count+1?b-.085:a+.085;
      w.box(m.sash,handle-.022,handle+.022,.79,1.29,plane,ledge+.07);
    }
    w.box(m.sash,a,b,2.24,2.32,back+.02,ledge);
    // At the first conversion only the door pair and transom are glass.
    if(solidSides&&!moving)w.panel(m.shutter,a,b,.20,2.24,plane);
    else panel(.20,2.24,0,moving?[1.83,1.62,1.29]:[1.18,1.14,1.03]);
    panel(2.32,glassHead-.105,1,[1.24,1.16,1.01]);
  }
}

// Build a concrete wall bay around the opening. In particular the first
// four bays on the splayed return are visible almost edge-on from the walk.
function windowBay(w,m,a,b,slip){
  const centre=(a+b)/2;
  const sill=slip?3.18:3.64, head=5.49;
  const court=!slip;
  const offset=court?-.46:-.35;
  // The report measures the wired-glass lights at 12 by 18 inches.
  // The slip lights are taller and narrower than the courtyard run.
  const cols=Math.min(slip?7:11,Math.floor((b-a-.82)/.305));
  const rows=slip?5:4;
  const half=cols*.1525;
  const left=centre-half, right=centre+half;
  const l=left-.05,r=right+.05;
  if(court){
    // In the crossing panorama the change of pour runs below the
    // lights, near the glazed heads. The lower lift stands proud.
    w.box(m.concrete,a,b,.055,2.68,-.32,.18);
    w.box(m.concrete,a,b,2.68,sill-.06,-.32,.09);
    w.batch.quad(m.cornice,w.point(a,2.68,.185),w.point(b,2.68,.185),
      w.point(b,2.76,.09),w.point(a,2.76,.09));
    w.panel(m.slat,a,b,2.64,2.68,.183);
  }else w.box(m.concrete,a,b,.055,sill-.06,-.32,.09);
  w.box(m.concrete,a,l,sill-.06,5.54,-.32,.09);
  w.box(m.concrete,r,b,sill-.06,5.54,-.32,.09);
  w.box(m.cornice,l-.09,r+.09,sill-.17,sill-.06,Math.min(-.32,offset+.08),.24);
  // The projecting sill, steel head and inner jambs are in shade.
  w.box(m.reveal,l,r,head-.055,head+.05,-.23,.06);
  for(const u of [l,r-.055])w.box(m.slat,u,u+.055,sill-.06,head,-.23,.04);
  if(court){
    // Return the shadowed head and jambs right back to the glass.
    w.box(m.reveal,l,r,head-.065,head+.05,offset+.08,-.23);
    for(const u of [l,r-.055])w.box(m.reveal,u,u+.055,sill-.06,head,offset+.08,-.23);
  }else{
    // The projecting sill binds the two adjacent lights together.
    w.box(m.cornice,a,b,sill-.18,sill-.09,.09,.185);
    w.panel(m.slat,a,b,sill-.22,sill-.18,.11);
  }
  if(court)w.box(m.cap,a+.27,b-.27,.08,.32,.18,.34);
  else w.box(m.cornice,a+.27,b-.27,.10,.36,.09,.32);
  const column=Math.round(centre*9);
  w.box(m.frame,left-.05,right+.05,sill-.06,head+.05,offset+.09,offset+.13);
  wiredPanel(w,m.wired,(u,y)=>w.point(u,y,offset+.142),left,right,sill,sill,head,column,cols,rows);
  for (let i=1; i<cols; i++) {
    const u=left+i*(right-left)/cols;
    if(court && i===Math.floor(cols/2))w.box(m.frame,u-.031,u+.031,sill,head,offset+.15,offset+.225);
    else w.panel(m.frame,u-.014,u+.014,sill,head,offset+.153);
  }
  for (let j=1; j<rows; j++) {
    const y=sill+j*(head-sill)/rows;
    w.panel(m.frame,left,right,y-.014,y+.014,offset+.153);
  }
}

// The deep concrete fascia is continuous round the knuckle. Its shadow
// sits below the projecting cap, well above the rolling door housings.
function freightEaves(w,m,court=false){
  w.box(m.concrete,0,w.length,5.54,eave,-.32,.09);
  if(court){
    // A broad, pale fascia below the folded roof edge in the
    // garden photograph. Carry its undercut around the splay.
    const profile=[[.09,6.37],[.22,6.45],[.26,6.50],[.26,6.73],
      [.34,6.78],[.34,6.92],[-.06,6.92],[-.06,eave]];
    const finish=[m.reveal,m.slat,m.cornice,m.frame,m.cap,m.cap,m.slat];
    const row=u=>profile.map(([d,h])=>w.point(u,h,d));
    const a=row(0),b=row(w.length);
    finish.forEach((mat,i)=>w.batch.quad(mat,a[i],b[i],b[i+1],a[i+1]));
    for(const end of [a,b])for(let j=1;j<end.length-1;j++)
      w.batch.triangle(m.cornice,end[0],end[j],end[j+1]);
    return;
  }
  w.panel(m.frame,0,w.length,eave-.47,eave-.35,.105);
  w.box(m.cornice,0,w.length,eave-.35,eave-.25,-.12,.23);
  w.panel(m.reveal,0,w.length,eave-.25,eave-.16,.106);
  w.box(m.concrete,0,w.length,eave-.16,eave+.02,-.12,.30);
}

// ARG north and south elevations (pp. 16–18). Horizontal lifts are
// most legible below the window ledge. Use wall distances so the
// boards line up across separately built jambs, lintels and spandrels.
function castFace(w,base,slip){
  const wall=base.clone();
  wall.userData.wallBasis=[w.tx,w.tz];
  wall.color.set(slip?'#a6aaa1':'#f3e9cf');
  wall.emissive.set(slip?'#7b827f':'#f3e4c9');
  wall.customProgramCacheKey=()=>slip?'pier29-slip':'pier29-court';
  wall.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 formUV;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nformUV=uv;');
    shader.fragmentShader='varying vec2 formUV;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float y=formUV.y;
        float sill=${slip?'3.0':'2.68'};
        float below=1.-smoothstep(sill-.02,sill,y);
        float course=y/.305;
        float pixel=max(fwidth(course),.001);
        float groove=1.-smoothstep(.006,.028+pixel,abs(fract(course+.5)-.5));
        float board=texture2D(map,vec2(formUV.x*.045,floor(course)*.139)).r-.89;
        float relief=(board*.59-.33*groove/(1.+pixel*5.))*(1.-smoothstep(.24,1.,pixel));
        float ledge=below*smoothstep(sill-${slip?'.34':'.20'},sill,y);
        float band=smoothstep(.21,.55,y)*(1.-smoothstep(sill-.04,sill,y));
        float sky=smoothstep(.06,.92,y)*(1.-.34*ledge)*(1.-.34*smoothstep(6.,6.49,y));
        outgoingLight*=(.59+.41*sky)*(1.+relief*mix(.22,1.,below)*${slip?'1.':'0.57'});
        outgoingLight*=1.-${slip?'0.':'0.085'}*band;
        #include <opaque_fragment>
      `);
  };
  return wall;
}

export function freightWall(batch, w, m, glass, side) {
  const mainRun=side==='court', slip=side==='slip';
  const terminalEnd=side==='return';
  const waterSide=slip||side==='head';
  // A broad shadow under each roller hood falls away over the door.
  // Use metric height so the rib texture can filter out at a distance.
  const shutter=(waterSide?m.darkDoor:m.shutter).clone();
  shutter.customProgramCacheKey=()=>'pier29-loading-door';
  shutter.onBeforeCompile=shader=>{
    shader.vertexShader='varying float heightOnDoor;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\nheightOnDoor=position.y;');
    shader.fragmentShader='varying float heightOnDoor;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float hood=smoothstep(4.5,5.34,heightOnDoor);
        float bounce=smoothstep(.11,.91,heightOnDoor);
        outgoingLight*=(1.-.62*hood)*(.67+.33*bounce);
        #include <opaque_fragment>
      `);
  };
  m={...m,concrete:castFace(w,m.concrete,waterSide),shutter};
  if(waterSide){
    const wired=m.wired.clone();
    wired.color.set('#a6c5de');
    wired.emissive.set('#849daa');
    m={...m,cornice:m.frame,wired};
  }
  // In the view from the cruise ship the last shutter abuts the
  // diagonal screen. Two steel lights separate it from a glazed bay.
  const count=Math.max(2,Math.round(w.length/14.7));
  const centres = mainRun ? courtBays : slip ? slipBays
    : terminalEnd ? [7.85,w.length-originalWidth/2-.84]
    : Array.from({length:count},(_,i)=>w.length*(i+.5)/count);
  freightEaves(w,m,mainRun||terminalEnd);
  const widths=centres.map((_,i)=>mainRun?courtWidth(i):slip?slipWidth(i):originalWidth);
  // Split the wall midway between adjoining jambs to keep sills
  // clear of the wider repair surrounds.
  const breaks=centres.slice(1).map((x,i)=>(centres[i]+widths[i]/2+x-widths[i+1]/2)/2);
  for (let bay=0; bay<centres.length; bay++) {
    const x=centres[bay], glazed=mainRun ? glazedBays.includes(bay) : terminalEnd && bay===0;
    const start=breaks[bay-1]??0, end=breaks[bay]??w.length;
    const width=widths[bay],repaired=width===widenedWidth;
    for(const [a,b] of [[start,x-width/2],[x+width/2,end]]){
      // Plain jamb at each end of the open bay, with no window or ledge.
      if(b-a<1)w.box(m.concrete,a,b,.055,5.54,-.62,.09);
      else windowBay(w,m,a,b,waterSide);
    }
    entrance(w,batch,m,glass,x,width,glazed,mainRun&&bay===1,repaired);
    // Pale transverse bands on the broad black shutters facing the slip.
    if(slip && repaired && bay!==0){
      for(const y of [1.22,2.04])w.panel(m.frame,x-width/2+.16,x+width/2-.16,y,y+.16,-.365);
    }
    if(mainRun&&!glazed&&bay!==2&&!repaired){
      // Personnel doors inset into the full shutters along the court.
      // Keep the bottom bar and the full-width hood of each truck bay.
      const right=x+width/2-.29,left=right-1.03;
      w.box(m.frame,left,right,.12,2.26,-.37,-.28);
      w.panel(m.slat,left+.07,right-.07,.16,2.18,-.275);
      w.box(m.cap,left,left+.07,.15,2.22,-.275,-.25);
    }
    if (mainRun && bay===2) {
      // The lower half of the third opening is a pair of deeper,
      // ribbed panels beside a narrow pedestrian leaf (crossing photo).
      const edge=x+width/2-.22, start=x-width/2+.22, end=edge-1.10;
      w.box(m.frame,start,edge,.10,2.77,-.36,-.24);
      const half=(end-start)/2;
      for(const a of [start,start+half]){
        w.panel(m.darkDoor,a+.06,a+half-.06,.18,2.68,-.22);
        w.box(m.slat,a,a+half,1.31,1.39,-.23,-.18);
      }
      w.panel(m.shutter,end+.08,edge-.08,.16,2.25,-.19);
      w.panel(m.reveal,end+.16,end+.27,1.02,1.07,-.15);
    }
    if (!slip && bay%3===1) {
      const u=(x+width/2+end)/2;
      beam(batch,m.frame,w.point(u,eave-.12,.18),w.point(u,eave+.28,.63),.065);
      w.box(m.frame,u-.25,u+.25,eave+.24,eave+.43,.52,.86);
      w.panel(m.sash,u-.21,u+.21,eave+.26,eave+.38,.868);
    }
    for (const u of [x-width/2-.35,x+width/2+.35]) {
      w.box(m.concrete,u-.085,u+.085,.055,.75,.43,.60);
    }
  }
}

// Across the head of the slip, the aerial shows a much lighter deck
// with two square raised sections. Their centres and widths follow the
// aerial. The shallow falls and heights above the old eave are estimates.
export function freightHall(batch,w,ring,m,glass) {
  freightWall(batch,w,m,glass,'head');
  const roof=roofSheets(w,m.roof.clone());
  roof.color.set('#b7b9b1');
  roof.emissive.set('#979991');
  const cast=castFace(w,m.concrete,true);
  const edge=9.82, peak=10.49, ridge=.57;
  // Interpolate the two different rakes to meet the existing street
  // wing exactly. Keep this roof independent of the three shed gables.
  const point=(i,t,h)=>{
    const [x,z]=ring[i], [a,b]=ring[3-i];
    return [x+(a-x)*t,h,z+(b-z)*t];
  };
  const profile=[[0,edge],[ridge,peak],[1,edge]];
  for (let i=1;i<profile.length;i++) {
    const [a,h]=profile[i-1], [b,k]=profile[i];
    batch.quad(roof,point(0,a,h),point(1,a,h),point(1,b,k),point(0,b,k));
    for(const side of [0,1]){
      batch.quad(m.concrete,point(side,a,.055),point(side,b,.055),point(side,b,k),point(side,a,h));
    }
  }
  // Return the recessed upper wall between the frame lines. The
  // head of the slip is in shade between the two long sheds.
  const bays=Math.round(w.length/14.7),pitch=w.length/bays;
  w.box(cast,0,w.length,eave,edge-.36,-.48,-.16);
  w.box(m.slat,0,w.length,edge-.36,edge-.22,-.48,.11);
  w.box(cast,0,w.length,edge-.22,edge,-.48,.24);
  w.box(m.cap,0,w.length,edge,edge+.08,-.43,.32);
  for(let i=0;i<=bays;i++){
    const a=Math.max(0,i*pitch-.34),b=Math.min(w.length,i*pitch+.34);
    w.box(cast,a,b,.06,edge-.22,-.20,.34);
    w.box(m.frame,a,b,edge-.51,edge-.36,.34,.40);
  }
  // Two square roof lights in the aerial. Borrow the wired sash and
  // shallow gabled section from the freestanding shed monitors. The
  // curb disappears into both roof pitches below the glass.
  for(const center of [29.4,60.5]){
    const d=-26,half=5.45,sill=10.79,lip=11.78;
    w.box(m.slat,center-half,center+half,edge,sill-.08,d-half,d+half);
    w.box(m.cap,center-half-.09,center+half+.09,sill-.08,sill,d-half-.09,d+half+.09);
    for(const side of [-1,1]){
      for(const end of [true,false]){
        const face=(t,y,r=0)=>end?w.point(center+side*(half+r),y,d+t)
          :w.point(center+t,y,d+side*(half+r));
        wiredPanel(w,m.wired,face,-half,half,sill,sill,lip-.12,0,32,2);
        for(let i=0;i<=8;i++){
          const t=half*(i/4-1);
          beam(batch,m.frame,face(t,sill,.035),face(t,lip-.10,.035),.10);
        }
        beam(batch,m.frame,face(-half,lip-.10),face(half,lip-.10),.14);
      }
      const at=(x,y,z)=>w.point(center+x,y,d+side*z);
      const span=half+.23,peak=lip+.68;
      batch.quad(roof,at(-span,peak,0),at(span,peak,0),at(span,lip,span),at(-span,lip,span));
      batch.quad(m.cap,at(-span,lip,span),at(span,lip,span),
        at(span,lip-.15,span),at(-span,lip-.15,span));
      for(const x of [-span,span]){
        batch.triangle(m.cap,at(x,lip-.15,0),at(x,peak,0),at(x,lip-.15,span));
        beam(batch,m.frame,at(x,peak,0),at(x,lip,span),.12);
      }
    }
  }
}

// In shed coordinates u runs out along the quay and d across the pitches.
// Cut in both directions so different roof finishes meet without overlays.
function clip(ring, axis, edge, sign) {
  const result=[];
  for (let i=0; i<ring.length; i++) {
    const a=ring[i], b=ring[(i+1)%ring.length];
    if (sign*(a[axis]-edge)>=0) result.push(a);
    if ((a[axis]-edge)*(b[axis]-edge)<0) {
      const t=(edge-a[axis])/(b[axis]-a[axis]);
      result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  return result;
}

// The corrugations drain across the pitches. Mipmaps blend the fine ribs
// into broad seams in the view from the garden crossing.
function roofSheets(w,base) {
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const ctx=canvas.getContext('2d');
  for(let i=0;i<512;i++){
    const panel=Math.floor(i/64);
    const value=Math.round(227+16*Math.cos(i*Math.PI/4)+12*Math.sin(panel*5));
    ctx.fillStyle=`rgb(${value},${value},${value})`;
    ctx.fillRect(i,0,1,256);
  }
  for(let i=0;i<512;i+=64){
    ctx.fillStyle='rgba(68,64,55,.41)';
    ctx.fillRect(i,0,2,256);
    ctx.fillStyle='rgba(255,255,251,.96)';
    ctx.fillRect(i+2,0,2,256);
  }
  // Give the overlaps a shaded return. Long folds run down the fall,
  // with much quieter horizontal laps across the sheets.
  ctx.fillStyle='rgba(48,43,39,.30)';
  ctx.fillRect(0,0,512,3);
  ctx.fillStyle='rgba(255,252,244,.42)';
  ctx.fillRect(0,3,512,2);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.colorSpace=THREE.SRGBColorSpace;
  map.rotation=Math.atan2(-w.tz,w.tx);
  map.repeat.set(1/7.32,1/3.66);
  map.anisotropy=4;
  base.map=base.emissiveMap=map;
  base.userData.groundTiling=true;
  const green=base.clone();
  green.color.set('#80968d');
  green.emissive.set('#7c8f86');
  return green;
}

export function freightRoof(batch,w,ring,m,concrete) {
  const across=(x,z)=>(x-w.origin[0])*w.tz-(z-w.origin[1])*w.tx;
  const frame=ring.map(([x,z])=>[
    (x-w.origin[0])*w.tx+(z-w.origin[1])*w.tz,across(x,z)
  ]);
  // Esri World Imagery, aligned to the long wall. The replacement
  // section ends at the second monitor. The south pitch stops short
  // of the clipped corner, leaving a lower, dark service roof.
  const green=roofSheets(w,m.roof);
  m.roof.color.set('#e3e1d8');
  m.roof.emissive.set('#cfcdbd');
  const change=35.2, cut=164.5, valley=19.3;
  const north=green.clone();
  north.color.set('#504d49');
  north.emissive.set('#47474b');
  const patch=green.clone();
  patch.color.set('#bbbcb1');
  patch.emissive.set('#b6b7ac');
  // The green repair reflects bright sky at the shallow angle seen
  // from the garden crossing. Keep the aerial colour on steeper views.
  green.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      float sky = 1. - abs(dot(normal, normalize(vViewPosition)));
      outgoingLight += vec3(.31,.28,.23) * smoothstep(.32,.68,sky);
      #include <opaque_fragment>`);
  };
  // The repaired outshore strip crosses the ridge. Pale sheets
  // replace the dark north pitch all the way to the last monitor.
  const repair=green.clone();
  repair.color.set('#b5b3a7');
  repair.emissive.set('#a5a29b');
  // Bound the different runs of sheet metal on each pitch separately.
  // Stations and extents estimated from the aligned aerial. The patches
  // on the inner slopes stop at the ridge and the monitor valley.
  const fields=new Map([
    [0,[[145.4,m.roof],[cut,north]]],
    [9.65,[[81,m.roof],[119,patch],[cut,m.roof]]],
    [30.4,[[100,m.roof],[110,patch],[162,m.roof],[192,patch]]],
    [40,[[92,north],[103,patch],[152,north],[172,repair],[183,patch],[192,repair]]]
  ]);
  // Mid-grey infill between the monitors on the older outshore run.
  const middle=patch.clone();
  middle.color.set('#aaa9a4');
  middle.emissive.set('#a4a19b');
  const ends=[clip(frame,0,change,-1),clip(frame,0,change,1)];
  const low=clip(clip(ends[1],0,cut,1),1,valley,-1);
  const footprint=points=>points.map(([u,d])=>{
    const [x,,z]=w.point(u,0,-d);
    return [x,z];
  });
  batch.floor(concrete,footprint(clip(frame,0,cut,-1)),.049);
  freightCutback(batch,w,frame,m,cut,footprint);
  batch.floor(north,footprint(low),eave);
  // Meet the splayed wall at eave height. Stop at its inside
  // corner (frame[1]), leaving the blind return to the street wing.
  // The sloping edge tucks into the back wall below its coping.
  const [cornerU,cornerD]=frame[1];
  const backAt=d=>frame[0][0]+(frame.at(-1)[0]-frame[0][0])*
    (d-frame[0][1])/(frame.at(-1)[1]-frame[0][1]);
  const eaveEnd=w.point(cornerU,eave,-cornerD);
  const join=w.point(backAt(cornerD),eave,-cornerD);
  const high=w.point(backAt(9.65),10.3,-9.65);
  batch.quad(green,eaveEnd,w.point(0,eave,0),w.point(0,10.3,-9.65),high);
  batch.triangle(green,join,eaveEnd,high);
  beam(batch,m.frame,join,high,.15);
  batch.quad(m.concrete,join,eaveEnd,w.point(cornerU,.04,-cornerD),
    w.point(backAt(cornerD),.04,-cornerD));
  for(let i=1;i<roofProfile.length;i++){
    const [lo,h0]=roofProfile[i-1], [hi,h1]=roofProfile[i];
    const height=d=>h0+(h1-h0)*(d-lo)/(hi-lo);
    for(const [j,section] of ends.entries()){
      const outline=hi<=valley ? clip(section,0,cut,-1) : section;
      const field=j===0 && hi<=9.65 ? clip(outline,0,0,1) : outline;
      const strip=clip(clip(field,1,lo,1),1,hi,-1);
      if(strip.length<3)continue;
      const surface=(x,z)=>height(across(x,z));
      if(j===1 && fields.has(lo)){
        let from=change;
        for(const [to,finish] of fields.get(lo)){
          const part=clip(clip(strip,0,from,1),0,to,-1);
          if(part.length>=3)batch.floor(finish,footprint(part),surface);
          from=to;
        }
      }else{
        const central=lo>=valley && hi<=30.4;
        batch.floor(j===0?green:central?middle:m.roof,footprint(strip),surface);
      }
      for(let k=0;k<strip.length;k++){
        const [u,d]=strip[k],[v,f]=strip[(k+1)%strip.length];
        if(j===0 && hi<=9.65 && u===0 && v===0)continue;
        if(Math.abs(d-f)<.001 || (Math.abs(u-change)<.001 && Math.abs(v-change)<.001))continue;
        if(height(d)<=eave && height(f)<=eave)continue;
        const a=w.point(u,height(d),-d),b=w.point(v,height(f),-f);
        // At the outshore edge the sheet ends on exposed steel.
        if(u<frame[7][0]-.1 || v<frame[7][0]-.1){
          batch.quad(m.concrete,a,b,w.point(v,eave,-f),w.point(u,eave,-d));
        }
        beam(batch,m.cap,a,b,.16);
      }
    }
  }

  // Folded ridge flashing and vent hoods opposite the monitors.
  // Cap diameters and stack heights are photo estimates.
  const [monitorAxis,peak]=roofProfile[4];
  const monitors=[-12.2,14.5,41.4,68.8,96.4,123.7,151.4,178.8];
  const half=5.35,radius=5.42;
  const slope=(peak-eave)/(monitorAxis-valley);
  // The north ridge runs right out to the exposed truss. The south
  // ridge stops at the flat roof over the diagonal loading screen.
  for(const [axis,from,to,metal] of [
    [9.65,-17,change,green],[9.65,change,145.4,m.roof],[9.65,145.4,cut,north],
    [40,-9,change,green],[40,change,152,north],[40,152,frame[7][0],repair]
  ]){
    for(const sign of [-1,1]){
      const p=(u,x,y)=>w.point(u,y,-axis+sign*x);
      batch.quad(metal,p(from,0,10.35),p(to,0,10.35),p(to,.45,10.19),p(from,.45,10.19));
      batch.quad(m.frame,p(from,.45,10.19),p(to,.45,10.19),p(to,.45,10.13),p(from,.45,10.13));
    }
  }
  // The narrow middle ridge continues between the monitors. The aerial
  // shows a second, staggered row of ventilators in these openings.
  for(let i=0;i<monitors.length-1;i++){
    const from=monitors[i]+half,to=monitors[i+1]-half;
    w.box(m.cap,from,to,peak-.13,peak+.06,-monitorAxis-.22,-monitorAxis+.22);
    const [x,,z]=w.point((from+to)/2,0,-monitorAxis);
    turned(batch,m.frame,x,z,[[peak-.19,.39],[peak+.23,.32],[peak+.53,.32],[peak+.53,.53]],12);
    turned(batch,m.cap,x,z,[[peak+.53,.53],[peak+.8,.53],[peak+.95,.19],[peak+.95,0]],12);
  }
  for(const axis of [9.65,40])for(const u of monitors){
    if(axis===9.65 ? u>=cut : u<-9)continue;
    const [x,,z]=w.point(u,0,-axis);
    turned(batch,m.frame,x,z,[[10.12,.42],[10.4,.33],[10.64,.33],[10.64,.55]],10);
    turned(batch,m.cap,x,z,[[10.64,.55],[10.90,.55],[11.04,.16],[11.04,0]],10);
  }

  const metalSkirt=m.shutter.clone();
  metalSkirt.userData.wallBasis=[w.tx,w.tz];
  metalSkirt.color.set('#82837a');
  metalSkirt.emissive.set('#77766d');
  // Eight shallow gabled monitors with a darker band of clerestory
  // glass. The inner pair share the green standing-seam finish.
  for(const u of monitors){
    const ridge=12.21, lip=11.16, d=monitorAxis;
    // The last monitor has dark sheeting above the exposed frame.
    const skin=u>cut?north:u<change?green:m.roof;
    const sill=9.08,foot=peak-slope*radius;
    // Above the exposed end truss, keep the monitor backing above
    // the two roof planes. A full box would fill the opening below.
    if(u<cut)w.box(m.frame,u-half,u+half,eave,lip,-d-radius,-d+radius);
    else{
      for(const side of [-1,1]){
        const bottom=-d+side*radius;
        w.panel(m.frame,u-half,u+half,foot,lip,bottom);
        const p=(x,y)=>w.point(u+side*half,y,x-d);
        for(const x of [-radius,radius]){
          batch.quad(m.frame,p(0,peak),p(x,foot),p(x,lip),p(0,lip));
        }
      }
    }
    for(const side of [-1,1]){
      const edge=-d+side*radius;
      // A deep sill and continuous overhanging fascia frame the glass.
      const near=edge+side*.03,far=edge+side*.21;
      w.box(m.cap,u-half-.12,u+half+.12,lip-.17,lip,Math.min(near,far),Math.max(near,far));
      // Extend the metal skirt down to the valley on each side.
      w.panel(metalSkirt,u-half,u+half,foot,sill,edge+side*.018);
      w.box(m.cap,u-half,u+half,sill-.17,sill,edge-.13,edge+.13);
      wiredPanel(w,m.wired,(s,y)=>w.point(s,y,edge+side*.025),
        u-half,u+half,sill,sill,lip-.18,0,32,4);
      w.panel(m.frame,u-half,u+half,10.26,10.33,edge+side*.045);
      for(let k=0;k<=8;k++){
        const post=u-half+k*half/4;
        w.panel(m.cap,post-.055,post+.055,sill-.03,lip-.15,edge+side*.06);
      }
      const pitch=(x,t,y)=>w.point(u+x,y,-d+side*t);
      const extent=half+.22;
      batch.quad(skin,pitch(-extent,0,ridge),pitch(extent,0,ridge),
        pitch(extent,radius+.22,lip),pitch(-extent,radius+.22,lip));
      // Return the folded roof edge over the end glazing. The old
      // single plane left daylight between the rake and its fascia.
      for(const x of [-extent,extent]){
        batch.quad(m.cap,pitch(x,0,ridge),pitch(x,radius+.22,lip),
          pitch(x,radius+.22,lip-.16),pitch(x,0,ridge-.16));
      }
    }
    for(const sign of [-1,1]){
      const end=u+sign*half;
      batch.triangle(m.cap,w.point(end,lip,-d-radius),w.point(end,ridge,-d),w.point(end,lip,-d+radius));
      // The sill now clears the central ridge across the full width.
      const p=(x,y)=>w.point(end+sign*.025,y,x-d);
      for(const x of [-radius,radius]){
        batch.quad(metalSkirt,p(0,peak),p(x,foot),p(x,sill),p(0,sill));
        beam(batch,m.cap,p(0,ridge),p(x,lip),.14);
      }
      wiredPanel(w,m.wired,p,-radius,radius,sill,sill,lip-.18,0,32,4);
      beam(batch,m.cap,p(-radius,sill),p(radius,sill),.15);
      for(let j=-4;j<=4;j++){
        const x=j*radius/4;
        beam(batch,m.frame,p(x,sill),p(x,lip-.075),.11);
      }
      beam(batch,m.frame,p(-radius,lip-.1),p(radius,lip-.1),.18);
    }
  }
}

const driveEnd=[[183,-7.3],[187,7.5]];
const gutterWidth=.48;
const outerTurn=[153,30];
// Round the intersection of the two long curb tangents. The clear
// loading width at the corner and return radius are aerial estimates.
const loadingBend=[[151,6.6],[164,6.167],[165,6.07],[166,5.83],[167,5.36],[168,4.524]];

// The vehicle court is outside the public walk. Distances here run out
// from the first straight bay, positive across the apron toward Pier 27.
// The curb, diagonal paint and turnaround follow the overhead photograph.
// Return grades and the height of the loading edge are estimates.
export function freightApron(batch,w,road,concrete,paint,edge) {
  const point=(u,d)=>{
    const [x,,z]=w.point(u,0,d);
    return [x,z];
  };
  const fill=(mat,ring,height)=>batch.floor(mat,ring.map(([u,d])=>point(u,d)),height);
  // A larger-scale aggregate repeat survives the low crossing angle.
  // Keep the grade and fine grain continuous across the loading lane.
  const lane=road.clone();
  lane.aoMap=road.map.clone();
  lane.aoMap.colorSpace=THREE.NoColorSpace;
  lane.aoMap.repeat.setScalar(.009);
  lane.aoMapIntensity=.68;
  lane.color.setRGB(1.31,1.34,1.36);
  // Close the gap between the two surveyed aprons under the clipped end.
  // The slab terminates at the existing end wall and has no walk surface.
  fill(concrete,[[138,-2],[169,-2],[191,-16],[191,9],[139,44]],.031);
  // The street wing and the first angled bay sit inboard of the long run.
  fill(concrete,[[-41,-6.4],[-18,-6.4],[.5,-.4],[.5,10],[-41,10]],.043);
  // The drive descends behind the raised crossing. Tuck the high edge
  // under the existing island, with no change to its collision surface.
  // A parabolic kerb leaves the street wing and meets the loading
  // lane tangentially. Split at the crest and the splayed wall corner.
  const bend=u=>6.9+6.1*((u+6)/19)**2;
  const turn=[-25,-23,-21,-20,-19,-18.31,-17,-16,-15,-14,-13,-12,-11,-10,-9,-8,-7,-6];
  const grade=(x,z)=>{
    const u=(x-w.origin[0])*w.tx+(z-w.origin[1])*w.tz;
    return .088+.80*Math.max(0,Math.min(1,(-6-u)/15));
  };
  // Keep asphalt out of the gutter on the bend. Crown the lane
  // along the painted buffer and ease both ends onto the adjoining
  // flat cross sections. The outside edge stays under the crossing.
  const panScale=u=>THREE.MathUtils.smoothstep(u,-25,-21);
  const panAt=u=>.055+(gutterWidth-.055)*panScale(u);
  const crownAt=u=>.026*THREE.MathUtils.smoothstep(u,-25,-20)
    *(1-THREE.MathUtils.smoothstep(u,-12,-6));
  const roadRow=u=>{
    const d=bend(u),y=grade(...point(u,d));
    return [w.point(u,y,d+panAt(u)),w.point(u,y+crownAt(u),d+3.1),w.point(u,y,26)];
  };
  let prev=roadRow(turn[0]);
  for(const u of turn.slice(1)){
    const row=roadRow(u);
    for(let i=1;i<row.length;i++)batch.quad(lane,prev[i-1],row[i-1],row[i],prev[i]);
    prev=row;
  }
  // Blend into the street grade underneath the existing pedestrian
  // approach. Its marked walking strip has an independent height.
  const crest=grade(...point(-25,13));
  const start=w.point(-41,.06,13), end=w.point(-25,crest,13+panAt(-25));
  // Follow the rising walk with the shoulder. Keep the inner strip
  // level along the base of the street wing.
  const foot=w.point(-41,.046,6.13),corner=w.point(-25,.046,6.13);
  batch.quad(concrete,foot,corner,w.point(-25,.052,6.92),w.point(-41,.052,6.92));
  batch.quad(concrete,w.point(-41,.052,6.92),w.point(-25,.052,6.92),end,start);
  batch.quad(road,start,end,w.point(-25,crest,26),w.point(-41,.06,26));
  // Follow the inside of the turning lane around to the terminal
  // parking surface. Keep the painted stalls on asphalt all the way
  // to the kerb instead of ending the roadway under the stripes.
  // The loading lane drains toward the dropped curb. Form a shallow
  // crown below the dashed line, easing back to the flat turn at both
  // ends. The far shoulder stays below the 10 cm parking surface.
  const laneRows=[[-6,26],[-3,31.5],[1,30],[5,26],[94,30],[137,30],[145.4,30]];
  let last;
  for(const [u,d] of laneRows){
    const lift=.016*THREE.MathUtils.smoothstep(u,-6,5)*(1-THREE.MathUtils.smoothstep(u,137,145.4));
    const row=[w.point(u,.088,6.9+gutterWidth),w.point(u,.088+lift,10),
      w.point(u,.088+.5*lift,16),w.point(u,.088,d)];
    if(last)for(let i=1;i<row.length;i++)batch.quad(lane,last[i-1],row[i-1],row[i],last[i]);
    last=row;
  }
  batch.triangle(lane,last[0],w.point(outerTurn[0],.088,outerTurn[1]),last.at(-1));
  // The darker return in the oblique aerial runs from the last island
  // to the berth apron. Split the road at the joint, then crown it
  // between the loading gutter and the outer edge of the turnaround.
  const turnLane=lane.clone();
  turnLane.color.set('#aab4c1');
  const fan=[[145.4,6.9],...loadingBend,driveEnd[0]].map(
    ([u,d])=>w.point(u,.089,d+gutterWidth));
  for(const [u,d] of [driveEnd[1],outerTurn])fan.push(w.point(u,.088,d));
  const crown=w.point(165,.137,14);
  for(let i=0;i<fan.length;i++)batch.triangle(turnLane,fan[i],fan.at(i-1),crown);

  const stripe=(mat,a,b,width,h)=>batch.strip(mat,[point(...a),point(...b)],width,h);
  // Carry the loading slab and its gutter round the outshore cutback.
  // The aerial establishes the straight kerb and the turn. Estimate the
  // depressed lips and flares from the original 16 ft truck openings.
  const lip=turn.map(u=>[u,bend(u),grade(...point(u,bend(u)))+.011+.066*panScale(u)]);
  lip.push([0,6.9,.165]);
  courtBays.forEach((u,i)=>{
    if(glazedBays.includes(i))return;
    const half=courtWidth(i)/2+.11;
    for(const dx of [-half-1.15,-half,half,half+1.15]){
      lip.push([u+dx,6.9,Math.abs(dx)>half?.165:.099]);
    }
  });
  lip.push([145.4,6.9,.165],...loadingBend.map(([u,d])=>[u,d,.165]),[...driveEnd[0],.165]);
  const channel=road.clone(),shade=concrete.clone();
  channel.color.multiplyScalar(.66);
  shade.color.multiplyScalar(.52);
  // Use shared cross sections at every grade break. The wall edge stays
  // at the sill datum while the rolled shoulder drops to the asphalt.
  const sections=lip.map(([u,d,y])=>{
    // The short angled wall steps back 3.12 m in plan. At its
    // inshore end return the slab to the deeper street wing.
    const heel=u < -18.31 ? 6.13 : u < 0 ? -u*3.12/18.31-.35 : u<151 ? -.35 : u<=168 ? -.85 : -9.85;
    const base=u < -18.31 ? .046 : .094;
    const roadY=grade(...point(u,d));
    const pan=panScale(u);
    const at=(offset,h)=>offset<=.055 ? w.point(u,h,d+offset)
      : w.point(u,roadY+(h-roadY)*pan,d+.055+(offset-.055)*pan);
    // Round the shoulder down to a shallow gutter. A flush crossing
    // loses its vertical face but retains the same concrete pan.
    const rise=THREE.MathUtils.clamp((y-roadY-.011)/.066,0,1);
    return [
      w.point(u,base,heel),w.point(u,base+.006,heel+.79),
      at(-.33,y),at(-.105,y),at(-.036,y-.004),at(0,y-.009),
      at(.016,roadY+.002),at(.055,roadY+.001),at(.145,roadY+.002),
      at(.41,roadY+.006+.003*rise),at(gutterWidth,roadY)
    ];
  });
  // Scored loading slab along the wall, distinct from the asphalt.
  const curb=promenadePaving(concrete,w),paving=curb.walk;
  paving.color.set('#d2d0cb');
  const faces=[shade,paving,curb.cap,concrete,curb.cap,edge,channel,channel,concrete,edge];
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    for(let j=0;j<faces.length;j++)batch.quad(faces[j],a[j],b[j],b[j+1],a[j+1]);
  }
  // Taper the final curb down into the concrete turnaround. Keep its
  // inside edge under the diagonal wall, rather than ending the raised
  // surface in a vertical step across the lane.
  const tail=sections.at(-1);
  const toe=w.point(190.46,.057,-14.82);
  for(let i=0;i<faces.length;i++)batch.triangle(faces[i],tail[i],toe,tail[i+1]);

  // Close the tapered end of the kerb beneath the approach.
  const first=sections[0];
  for(let i=1;i<first.length-1;i++)batch.triangle(edge,first[0],first[i],first[i+1]);
  // Turn the white diagonal buffer into the lane, keeping each stripe
  // on its local grade. Leave the approach walk and crossing clear.
  const paintPoint=(u,d)=>{
    const t=(d-bend(u)-panAt(u))/(3.1-panAt(u));
    return w.point(u,grade(...point(u,d))+t*crownAt(u)+.009,d);
  };
  for(let i=1;i<turn.length;i++){
    const a=turn[i-1],b=turn[i];
    if(a < -21)continue;
    const p=(u,v)=>paintPoint(u,bend(u)+v);
    batch.quad(paint,p(a,2.17),p(b,2.17),p(b,2.30),p(a,2.30));
  }
  for(let j=0;j<10;j++){
    const u=-20.9+j*1.45;
    const bar=(x,t)=>paintPoint(x,bend(x)+.54+1.63*t);
    batch.quad(paint,bar(u,0),bar(u+.16,0),bar(u+1.31,1),bar(u+1.15,1));
  }
  // Trace the broken lane line, loading pockets and return against
  // the aligned aerial. The service court is render-only throughout.
  const pockets=[14,27,64,129];
  for(let u=0;u<133;u+=7.6){
    if(pockets.every(x=>x<u-1.7 || x>u+4.9))stripe(paint,[u,10],[u+3.2,10],.14,.114);
  }
  for(const [a,b] of [[39,55],[66.1,84],[96,107],[122,123.7]]){
    stripe(paint,[a,14.6],[b,14.6],.14,.114);
  }
  for(const u of pockets){
    stripe(paint,[u-1.65,10],[u+1.65,10],.12,.114);
    stripe(paint,[u-1.65,7.4],[u-1.65,10],.12,.114);
    stripe(paint,[u+1.65,7.4],[u+1.65,10],.12,.114);
    for(let j=0;j<3;j++){
      const x=u-1.62+j;
      stripe(paint,[x,7.4],[x+1.2,9.96],.11,.114);
    }
  }
  // The second row of loading pockets faces the short islands. Join
  // the painted leads to the through lane, leaving clear turning gaps.
  for(const [a,b] of [[12.7,15.1],[24.7,27.6],[61.3,66.1],[123.7,128.6]]){
    stripe(paint,[a,14.6],[a,18.45],.13,.114);
    stripe(paint,[b,14.6],[b,18.45],.13,.114);
    stripe(paint,[a,18.45],[b,18.45],.13,.114);
    stripe(paint,[a,14.6],[b,14.6],.13,.114);
    for(let x=a-3.85;x<b;x+=1.23){
      const lo=Math.max(a,x),hi=Math.min(b,x+3.85);
      if(hi-lo>.25)stripe(paint,[lo,14.6+lo-x],[hi,14.6+hi-x],.14,.114);
    }
  }
  // A rounded throat at the street end and a single sweeping turn
  // around the long island at the opposite end of the parking row.
  const arc=(u,d,r,from,to)=>Array.from({length:13},(_,i)=>{
    const t=from+(to-from)*i/12;
    return [u+r*Math.cos(t),d+r*Math.sin(t)];
  });
  const line=points=>batch.strip(paint,points.map(p=>point(...p)),.14,.114);
  // Lane boundaries continue through the lower turn. Follow the slope
  // back from the flat court so the curve does not vanish into asphalt.
  const entryArc=arc(8,35,20.4,-2.65,-Math.PI/2);
  batch.strip(paint,entryArc.map(p=>point(...p)),.14,(x,z)=>grade(x,z)+.025);
  line([[8,14.6],[29,14.6]]);
  line(arc(13,39,20,-2.33,-Math.PI/2));
  // Beyond the last parking row the lane hooks back towards Pier 27.
  // Stay inside the lower bed, short of the diagonal terminal drive.
  line([[130.65,10],...arc(136,16,6,-Math.PI/2,-.20),[143.7,23.4],[142,25.4],[137,28.8]]);
  // The terminal drive climbs through the last turn. Stop the paint
  // at the grade break and taper the island back inside its tangent.
  line(arc(129,23.6,9,-Math.PI/2,-.57));
  // The first two islands taper, the third has a broad triangular
  // nose and the fourth wraps the parking spaces. Offsets estimated.
  const islands=[
    [[12.9,19],[28.2,19],[28.6,19.7],[24.9,22.3],[16,20.6],[12.9,20.6]],
    [[35,19],[50.5,19],[50.9,19.8],[48.7,21.6],[38.3,20.6],[38.3,22.5],[36.7,22.5],[36.7,24.4],[34,24.4]],
    [[58.1,20],[59,19],[79.8,19],[80,19.8],[73.8,24.8],[71.3,25.6],[67,25.6],[57.6,24.5]],
    [[96,20],[97.4,20],[97.4,25.3],[118.8,25.3],[118.8,19.5],[119.6,18.7],
      ...arc(129,23.6,4.9,-Math.PI/2,-.52),[129,20.3],[120.5,20.3],[120.5,27],[97,27],[96,25.6]]
  ];
  // Round the concrete noses in plan. The light rolled lip, dark pan
  // and painted outline follow one section around each island. The
  // adjacent parking surface rises to .10 m across part of the drive.
  const curbTop=concrete.clone();
  curbTop.color.multiplyScalar(.76);
  for(const island of islands){
    const ring=[];
    for(let i=0;i<island.length;i++){
      const [x,y]=island[i];
      const toward=([a,b])=>{
        const t=Math.min(.4,.77/Math.hypot(a-x,b-y));
        return [(a-x)*t,(b-y)*t];
      };
      const [ax,ay]=toward(island.at(i-1));
      const [bx,by]=toward(island[(i+1)%island.length]);
      for(let j=0;j<=5;j++){
        const t=j/5,s=1-t;
        ring.push([x+ax*s*s+bx*t*t,y+ay*s*s+by*t*t]);
      }
    }
    const rows=ring.map(([x,y],i)=>{
      const [a,b]=ring.at(i-1),[c,d]=ring[(i+1)%ring.length];
      const n=Math.hypot(c-a,d-b);
      const at=(r,h)=>w.point(x+(d-b)*r/n,h,y-(c-a)*r/n);
      return [at(0,.231),at(.15,.231),at(.19,.19),at(.20,.087),at(.205,.105),
        at(.30,.107),at(.45,.109)];
    });
    fill(curbTop,ring,.231);
    const profile=[concrete,paint,edge,edge,channel,paint];
    for(let i=0;i<rows.length;i++){
      const a=rows.at(i-1),b=rows[i];
      for(let j=0;j<profile.length;j++)batch.quad(profile[j],a[j],b[j],b[j+1],a[j+1]);
    }
  }
  for(let j=0;j<=8;j++){
    const u=98+j*2.52;
    stripe(paint,[u,19.4],[u,24.85],.14,.114);
  }
}

// In the angled service bay the upper lights and low band continue
// round the corner. Their spacing is inferred from the adjoining run.
export function freightReturn(w,m) {
  m={...m,concrete:castFace(w,m.concrete,false)};
  freightEaves(w,m,true);
  const pitch=w.length/4;
  for(let j=0;j<4;j++)windowBay(w,m,j*pitch,(j+1)*pitch,false);
}

// ARG pp. 17–18 describe the removal of the outshore wall for Pier 27.
// The SFist aerial shows an open pair of trusses, while the ship view
// shows a low screen on the diagonal. Frame depths and spacing are
// estimates. This is a sightline into a closed working area.
function freightCutback(batch,w,frame,m,cut,footprint){
  const [corner,knee,joint,tip]=frame.slice(4,8);
  const at=([u,d],y)=>w.point(u,y,-d);
  const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
  const steel=m.sash.clone();
  steel.color.set('#c5c9c6');
  steel.emissive.set('#b7beba');
  const inner=m.reveal.clone();
  inner.color.set('#515661');
  inner.emissive.set('#484d5a');
  inner.emissiveIntensity=.28;
  const dark=inner.clone();
  dark.color.set('#171e25');
  dark.emissiveIntensity=.055;
  const member=(a,b,size,mat=steel)=>beam(batch,mat,a,b,size);
  const panel=(a,b,lo,hi,mat)=>batch.quad(mat,at(a,lo),at(b,lo),at(b,hi),at(a,hi));

  // Cut a shaded floor and soffit from the same ring as the roof.
  // The floor darkens from both open edges toward the cross frame.
  const bay=clip(frame,0,cut,1);
  const floor=m.concrete.clone();
  floor.userData={groundTiling:true};
  floor.color.set('#575860');
  floor.emissive.set('#3c4146');
  floor.customProgramCacheKey=()=>'pier29-transfer';
  const bayShade=shader=>{
    const axis=new THREE.Vector4(...w.origin,w.tx,w.tz);
    const edge=new THREE.Vector2(knee[1]-corner[1],corner[0]-knee[0]).normalize();
    shader.uniforms.shedAxis={value:axis};
    shader.uniforms.rake={value:new THREE.Vector3(edge.x,edge.y,-edge.dot(new THREE.Vector2(...corner)))};
    shader.vertexShader='uniform vec4 shedAxis; uniform vec3 rake; varying vec2 depthInBay;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 p=position.xz-shedAxis.xy;
        vec2 q=vec2(dot(p,shedAxis.zw),dot(p,vec2(shedAxis.w,-shedAxis.z)));
        depthInBay=vec2(${joint[0].toFixed(3)}-q.x,-dot(vec3(q,1.),rake));
      `);
    shader.fragmentShader='varying vec2 depthInBay;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float shade=smoothstep(-.4,7.,min(depthInBay.x,depthInBay.y));
        outgoingLight*=1.-.94*shade;
        #include <opaque_fragment>
      `);
  };
  floor.onBeforeCompile=bayShade;
  inner.onBeforeCompile=bayShade;
  inner.customProgramCacheKey=floor.customProgramCacheKey;
  batch.floor(floor,footprint(bay),.056);
  const profile=roofProfile.slice(3);
  const soffit=clip(bay,1,profile[0][0],-1);
  batch.floor(dark,footprint(soffit),eave-.14);
  for(let i=1;i<profile.length;i++){
    const [a,h]=profile[i-1],[b,k]=profile[i];
    const span=clip(clip(bay,1,a,1),1,b,-1);
    batch.floor(dark,footprint(span),(x,z)=>{
      const d=(x-w.origin[0])*w.tz-(z-w.origin[1])*w.tx;
      return h+(k-h)*(d-a)/(b-a)-.16;
    });
  }
  // Stop the view at the estimated rear plane. Carry the same falloff
  // up the lining and over the backs of the two slip-side shutters.
  w.box(dark,cut-.08,cut,.045,eave,-49.5,-.95);
  w.box(inner,cut,corner[0],.049,eave,-1.1,-.92);
  const lining=m.concrete.clone();
  lining.userData.wallBasis=[w.tx,w.tz];
  lining.color.set('#717581');
  lining.emissive.set('#5f636d');
  const back=m.darkDoor.clone();
  for(const mat of [lining,back]){
    mat.onBeforeCompile=bayShade;
    mat.customProgramCacheKey=floor.customProgramCacheKey;
  }
  w.box(lining,cut,tip[0]-.3,.049,eave,-49.51,-49.35);
  for(const [i,station] of slipBays.entries()){
    const u=tip[0]-station,half=slipWidth(i)/2;
    if(u-half<cut)break;
    w.panel(back,u-half,u+half,.09,5.42,-49.31);
    for(const x of [u-half,u+half])w.box(inner,x-.09,x+.09,.06,5.54,-49.34,-49.14);
    w.box(inner,u-half-.1,u+half+.1,5.4,5.83,-49.34,-48.95);
  }
  for(const i of [0,2]){
    batch.triangle(dark,...profile.slice(i,i+3).map(([d,h])=>at([cut,d],h)));
  }

  // Follow the two slightly different end-wall bearings. The white
  // lower chord carries across both peaks without a centre pier.
  const front=d=>{
    const [a,b]=d<joint[1]?[knee,joint]:[joint,tip];
    return mix(a,b,(d-a[1])/(b[1]-a[1]));
  };
  const chord=eave-.78;
  for(const depth of [.2,7.8,15.4,23]){
    const mat=depth<1?steel:inner;
    const p=(d,y)=>{const [u]=front(d);return at([u-depth,d],y);};
    for(const i of [0,2]){
      const [a]=profile[i],[c,h]=profile[i+1],[b]=profile[i+2];
      member(p(a,chord),p(b,chord),.28,mat);
      for(const end of [a,b]){
        const mid=(end+c)/2;
        member(p(end,eave-.15),p(c,h-.15),.26,mat);
        if(depth<1)member(p(end,chord-.86),p(mid,chord),.21,mat);
        member(p(end,chord),p(mid,(h+eave)/2-.20),.19,mat);
        member(p(mid,(h+eave)/2-.20),p(c,chord),.17,mat);
      }
      member(p(c,chord),p(c,h-.15),.14,mat);
    }
    if(depth<1){
      for(const i of [0,2,4]){
        const [d]=profile[i];
        member(p(d,chord-.86),p(d,eave-.14),.21,mat);
      }
    }else{
      for(const d of [19.3,30.4,49.32])member(p(d,.05),p(d,eave),.34,mat);
    }
  }
  for(const [d,h] of profile.slice(0,5)){
    member(at([cut,d],h-.35),at([front(d)[0]-.22,d],h-.35),.25,inner);
  }
  // Keep the paired trusses legible against the shaded roof. Run
  // longitudinal purlins up to the last frame along each slope.
  for(let i=0;i<4;i++){
    const [a,h]=profile[i],[b,k]=profile[i+1];
    for(const t of [1/3,2/3]){
      const d=a+t*(b-a),y=h+t*(k-h)-.30;
      member(at([cut,d],y),at([front(d)[0]-.23,d],y),.19,inner);
    }
  }
  // The outboard flange and knee braces return below the chord.
  const post=p=>{
    member(at(p,.05),at(p,3.48),.32,inner);
    member(at(p,3.48),at(p,eave),.32);
  };
  post([tip[0]-.2,49.6]);
  const left=[knee[0]-.2,knee[1]],right=[front(19.3)[0]-.2,19.3];
  member(at(left,chord),at(right,chord),.28);
  member(at(left,eave-.12),at(right,eave-.12),.25);
  member(at(left,chord),at(right,eave-.12),.14);
  post(right);
  // Low-framed, screened bays along the clipped corner. Leave the
  // space over the screen clear up to the deep steel edge beam.
  const a=[corner[0]-.14,corner[1]+.22];
  const b=[left[0],left[1]+.12];
  for(const y of [chord,eave-.11])member(at(a,y),at(b,y),.25);
  panel(a,b,chord+.1,eave-.2,inner);
  // In the ship photograph the first section backs onto a solid
  // return. End the lining at the first post, inside the screen.
  const bayEnd=mix(a,b,1/3);
  const inset=p=>[p[0]-.43,p[1]+.57];
  panel(inset(a),inset(bayEnd),.056,eave-.15,lining);
  panel(inset(bayEnd),bayEnd,.056,chord,inner);
  // Filter the grid without a hard alpha cutoff at grazing angles.
  const mesh=m.frame.clone();
  mesh.color.set('#9caab8');
  mesh.emissive.set('#737e86');
  mesh.transparent=true;
  mesh.depthWrite=false;
  mesh.forceSinglePass=true;
  const grid=document.createElement('canvas');
  grid.width=grid.height=32;
  const ctx=grid.getContext('2d');
  ctx.fillStyle='#ffffff';
  ctx.fillRect(0,0,32,5);
  ctx.fillRect(0,0,5,32);
  mesh.map=new THREE.CanvasTexture(grid);
  mesh.map.wrapS=mesh.map.wrapT=THREE.RepeatWrapping;
  mesh.map.repeat.set(10,10);
  mesh.userData.wallTiling=true;
  mesh.map.anisotropy=4;
  const start=at(a,0),end=at(b,0);
  const along=new THREE.Vector2(end[0]-start[0],end[2]-start[2]).normalize();
  mesh.userData.wallBasis=along.toArray();
  for(let i=0;i<=3;i++){
    const p=mix(a,b,i/3);
    post(p);
    if(!i)continue;
    const prev=mix(a,b,(i-1)/3);
    for(const y of [.22,2.19])member(at(prev,y),at(p,y),.09,m.frame);
    panel(prev,p,.22,2.19,mesh);
    for(let j=1;j<4;j++){
      const u=mix(prev,p,j/4);
      member(at(u,.22),at(u,2.19),.077,m.frame);
    }
    member(at(p,4.95),at(mix(p,prev,.14),chord),.12);
  }
}

// The slip apron is a working deck, outside the pedestrian boundary.
// Keep the two surveyed lines independent. Their separation changes
// along the shed and the quay continues well past the last door.
export function freightDeck(batch,ring,m,w){
  const [west,corner,end,turn,join,cut,tip,heel,head]=ring;
  const base=.057;
  const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  const station=(a,b,p)=>{
    const x=b[0]-a[0],z=b[1]-a[1];
    return ((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z);
  };
  const inner=mix(heel,tip,station(heel,tip,corner));
  const outer=mix(corner,end,station(corner,end,tip));
  const length=Math.hypot(outer[0]-corner[0],outer[1]-corner[1]);
  const axis=new THREE.Vector4(...corner,(outer[0]-corner[0])/length,(outer[1]-corner[1])/length);
  const slab=m.concrete.clone();
  slab.userData={groundTiling:true};
  slab.color.set('#a6a8a3');
  slab.emissive.set('#918e84');
  slab.customProgramCacheKey=()=>'pier29-apron';
  slab.onBeforeCompile=shader=>{
    shader.uniforms.quay={value:axis};
    shader.vertexShader='uniform vec4 quay; varying vec2 course;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
        #include <begin_vertex>
        vec2 p=position.xz-quay.xy;
        course=vec2(dot(p,quay.zw),dot(p,vec2(-quay.w,quay.z)));
      `);
    shader.fragmentShader='varying vec2 course;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        // Long pale concrete pours in the north-wall photograph. Fade
        // the wheel paths out into the open turning space at each end.
        vec2 q=course;
        // Dark resurfacing wraps the outer bays in the oblique aerial.
        // Keep a strip of the pale deck along the water edge.
        // The diagonal return continues in asphalt beyond the slip.
        float asphalt=max(smoothstep(121.,121.24,q.x),smoothstep(50.,54.,q.y))
                      *smoothstep(.74,1.05,q.y);
        float joint=abs(mod(q.x+3.05,6.10)-3.05);
        float seam=1.-smoothstep(.006,.027+fwidth(q.x),joint);
        float grain=texture2D(map,q*vec2(.034,.17)).r-.89;
        float lane=abs(q.y-5.25+grain*.55);
        float wear=1.-smoothstep(.13,.68,abs(lane-.96));
        float run=smoothstep(-2.,7.,q.x)*(1.-smoothstep(145.,162.,q.x));
        float shade=smoothstep(8.4,11.1,q.y)*run;
        vec3 tone=mix(vec3(1.),vec3(.32,.35,.39),asphalt);
        outgoingLight*=tone*(1.+.48*grain-.19*wear*run-.28*shade)*(1.-.34*seam/(1.+16.*fwidth(q.x)));
        #include <opaque_fragment>
      `);
  };
  batch.floor(slab,[west,corner,inner,heel,head],base);
  batch.floor(slab,[outer,end,turn,join,cut,tip],base);
  // Bridge the exposed wedge at the angled end of the access road.
  // The near edge shares the last two vertices of the asphalt, the
  // far edge shares the joint with the cruise terminal turnaround.
  const [[u,d],[v,f]]=driveEnd;
  const shoulder=w.point(u,.089,d+gutterWidth);
  const nose=w.point(v,.088,f);
  const landing=[join[0],base,join[1]];
  batch.quad(slab,shoulder,nose,landing,[cut[0],base,cut[1]]);
  // The pale strip beyond the lane was the exposed bottom slab.
  // Follow the existing terminal edge back to the parking row and
  // drain the return onto that deck without a step across the lane.
  const start=w.point(outerTurn[0],.088,outerTurn[1]);
  const along=([x,z])=>(x-w.origin[0])*w.tx+(z-w.origin[1])*w.tz;
  const atEdge=u=>{
    const [x,z]=mix(turn,join,(u-along(turn))/(along(join)-along(turn)));
    return [x,.045,z];
  };
  const stop=atEdge(outerTurn[0]);
  batch.quad(slab,start,nose,landing,stop);
  batch.quad(slab,start,stop,atEdge(151),w.point(151,.088,outerTurn[1]));
  // A shallow crown falls to a channel on the shed side and to a
  // narrow edge beam at the slip. All offsets and falls are estimates.
  // Run out to the exact adjoining flat sections at both ends.
  const channel=slab.clone();
  channel.color.set('#747975');
  channel.emissive.set('#64635c');
  const section=s=>{
    const t=s/length, a=mix(corner,outer,t),b=mix(inner,tip,t);
    const width=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const at=(r,rise)=>{
      const [x,z]=mix(a,b,r/width);
      return [x,base+rise*Math.min(1,s/4,(length-s)/4),z];
    };
    return [at(0,0),at(.08,.085),at(.39,.085),at(.44,.02),at(.72,0),
      at(.76,.003),at(5.25,.046),at(width-1.46,.012),at(width-1.39,.004),
      at(width-1.08,.004),at(width-1,.016),at(width-.33,.03),at(width,.03)];
  };
  const bands=[m.frame,m.cap,m.frame,slab,channel,slab,slab,m.frame,channel,m.frame,slab,channel];
  let prev=section(0);
  for(const s of [4,length-4,length]){
    const row=section(s);
    bands.forEach((mat,i)=>batch.quad(mat,prev[i],prev[i+1],row[i+1],row[i]));
    const a=prev.at(-1),b=row.at(-1);
    batch.quad(channel,a,b,[b[0],.049,b[2]],[a[0],.049,a[2]]);
    prev=row;
  }
}

// ARG pp. 13 and 16 identify the cylindrical concrete piles. The
// spacing and girder section below the working apron are estimates.
// Positive depth is inboard along the clockwise slip edge.
export function freightQuay(batch,w,m) {
  const n=Math.ceil(w.length/4.2);
  w.box(m.frame,0,w.length,-.42,.055,0,1.08);
  w.box(m.reveal,0,w.length,-.76,-.42,.16,1.15);
  w.panel(m.reveal,0,w.length,-2.4,-.72,2.4);
  for(let j=0;j<n;j++){
    const u=w.length*(j+.5)/n;
    const [x,,z]=w.point(u,0,.52);
    turned(batch,m.slat,x,z,[[-2.45,.4],[-.81,.4],[-.56,.58]],8);
  }
}
