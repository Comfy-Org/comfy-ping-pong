// The Port's existing-conditions plan and TEF's as-built photographs show
// freestanding metal kiosks inside the column line with a continuous aisle.
import { allowFootprint } from './WalkableFootprint.js';
import { facadeLettering } from './FacadeLettering.js';
import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

export const restaurantBays=6;
const ends=[-100.8,-21.9], pitch=(ends[1]-ends[0])/18;
const pier=pitch*.10+.025;
const pierFoot={half: pier+.054, front:8.81, back:9.72};
// Two bays share a flat lintel at each cross passage and next to the
// north side of the portico. Estimate the spans from the Hyatt west view
// and TEF's arcade photo, keeping the upper window pitch uninterrupted.
export const passageCenter=-(ends[0]+(restaurantBays+1)*pitch);
const porticoPortal=ends[1]-pitch;
export const portalHalf=pitch-pierFoot.half, portalHead=3.78;
export const isPortalCenter=x=>Math.abs(Math.abs(x)-passageCenter)<.01 || Math.abs(x-porticoPortal)<.01;

// Use the same opening silhouette in the paving and both glass reflections.
export const westOpeningGLSL=`
  float westOpening(float x,float h,float offset,float span){
    float across=min(abs(abs(x)-${passageCenter.toFixed(6)}),abs(x-(${porticoPortal.toFixed(6)})));
    if(across<span) return max(across-${portalHalf.toFixed(6)},h-${portalHead});
    return length(vec2(offset,max(0.,h-2.70)))-span*.40;
  }
`;
const zone={id:'ferry-north-arcade',name:'Ferry Building · North Arcade'};
const kiosks=[[-61.5,'Peaches Patties'],[-43.8,'Fort Point'],[-34.9,'Blue Bottle'],[-26.1,'Mishka']];
export function northArcadeZone(u,v){
  if(u>=-73.4 && u<=ends[1] && v>=8.85 && v<17.3)return zone;
  return null;
}
export function allowNorthArcade(rect,extend,colliders,block) {
  allowFootprint(rect(-73.4,ends[1]-.18,9.85,12.8),extend,.15);
  allowFootprint(rect(-73.4,ends[1]-.18,-5.7,8.86),extend,.14);
  allowFootprint(rect(porticoPortal-portalHalf+.35,porticoPortal+portalHalf-.35,7.55,11.3),extend,.12);
  for(let j=0;j<=18;j++){
    const a=ends[0]+j*pitch, center=a+.5*pitch;
    // The walk rectangles leave arch openings, but do not account for the
    // walker's radius when sliding along the projecting plinths.
    const {half,front,back}=pierFoot;
    if(!isPortalCenter(a))block(colliders,rect(a-half,a+half,front,back),'north arcade pier');
    if(j<18 && center>=-72.4 && !isPortalCenter(a) && !isPortalCenter(a+pitch))allowFootprint(rect(center-1.33,center+1.33,7.55,11.3),extend,.12);
  }
}
// TEF's North Arcade photographs show opal bells hung from finned metal
// housings, with thin stays clipped to the lower band. Dimensions estimated.
function arcadePendant(batch,w,metal,glass){
  const dome=[[3.77,.244],[3.80,.246],[3.86,.234],[3.94,.198],
    [4.00,.144],[4.045,.082],[4.052,.044]];
  turned(batch,glass,0,0,dome,28);
  turned(batch,glass,0,0,[[3.764,0],[3.77,.241]],28);
  turned(batch,metal,0,0,[[3.756,.245],[3.758,.253],[3.785,.253],[3.790,.245]],28);
  turned(batch,metal,0,0,[[4.045,.054],[4.06,.062],[4.13,.041],[4.19,.034]],16);
  for(let i=0;i<3;i++){
    const angle=i*2*Math.PI/3, at=(radius,y)=>[radius*Math.cos(angle),y,radius*Math.sin(angle)];
    beam(batch,metal,at(.045,4.178),at(.201,3.955),.006);
    beam(batch,metal,at(.201,3.955),at(.249,3.779),.006);
    beam(batch,metal,at(.249,3.779),at(.245,3.795),.020);
  }
  w.box(metal,-.076,.076,4.19,4.34,-.051,.051);
  w.box(metal,-.112,.112,4.323,4.36,-.07,.07);
  for(let j=-3;j<=3;j++){
    w.box(metal,.027*j-.005,.027*j+.005,4.23,4.33,-.065,.065);
  }
  turned(batch,metal,0,0,[[4.36,.013],[4.58,.013],[4.594,.049],[4.61,.049]],12);
}

// The glass faces the line of open street arches. Project their light and
// stone piers into each pane from the moving eye; the serving hatch is open.
function kioskGlass(w,solid) {
  const material=solid('#a7b4b0',.17);
  material.transparent=true;
  material.opacity=.19;
  material.depthWrite=false;
  material.onBeforeCompile=shader=>{
    const origin=w.origin.map(n=>n.toFixed(5)).join(',');
    shader.vertexShader='varying vec3 arcadePoint;\n'+shader.vertexShader.replace(
      '#include <worldpos_vertex>','#include <worldpos_vertex>\n arcadePoint = (modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader=westOpeningGLSL+'varying vec3 arcadePoint;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 axis=vec2(${w.tx.toFixed(8)},${w.tz.toFixed(8)});
      vec2 street=vec2(-axis.y,axis.x);
      vec2 pos=arcadePoint.xz-vec2(${origin});
      vec3 incident=normalize(arcadePoint-cameraPosition);
      vec3 glassNormal=inverseTransformDirection(normal,viewMatrix);
      vec3 ray=reflect(incident,glassNormal);
      float facing=dot(ray.xz,street);
      float travel=(-9.30-dot(pos,street))/max(.002,facing);
      float height=arcadePoint.y+ray.y*travel;
      float span=${pitch.toFixed(5)};
      float x=dot(pos+travel*ray.xz,axis);
      float u=mod(x-(${ends[0]}),span)-span*.5;
      float distanceToArch=westOpening(x,height,u,span);
      float stone=smoothstep(-.06,.07,distanceToArch);
      vec3 daylight=mix(vec3(.24,.27,.29),vec3(.72,.79,.83),smoothstep(.4,3.,height));
      vec3 view=mix(daylight,vec3(.38,.38,.34),stone);
      view=mix(vec3(.27,.26,.22),view,smoothstep(-.06,.12,height));
      view=mix(view,vec3(.28,.23,.20),smoothstep(4.38,4.62,height));
      outgoingLight=mix(outgoingLight,view,step(.01,facing)*.82);
      diffuseColor.a+=.16*pow(1.-abs(dot(incident,glassNormal)),2.);
      #include <opaque_fragment>`);
  };
  return material;
}

// The TEF aisle photograph has tapered patches of sun coming through
// successive arches. Use the radius, pitch and spring height of that wall.
export function arcadePaving(w,floor,firstPier) {
  const stone=floor.clone();
  stone.name='Ferry arcade paving';
  stone.roughness=.53;
  stone.onBeforeCompile=shader=>{
    shader.uniforms.arcadeOrigin={value:new THREE.Vector2(...w.origin)};
    shader.uniforms.arcadeStart={value:firstPier};
    shader.uniforms.arcadeAxis={value:new THREE.Vector2(w.tx,w.tz)};
    shader.vertexShader='varying vec2 arcadeFloor;\nuniform vec2 arcadeOrigin,arcadeAxis;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
        vec2 p=(modelMatrix*vec4(position,1.)).xz-arcadeOrigin;
        arcadeFloor=vec2(dot(p,arcadeAxis),dot(p,vec2(arcadeAxis.y,-arcadeAxis.x)));`);
    shader.fragmentShader=westOpeningGLSL+'varying vec2 arcadeFloor;\nuniform float arcadeStart;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float pitch=${pitch.toFixed(6)};
      vec2 uv=arcadeFloor-vec2(arcadeStart,8.86);
      float height=uv.y*1.84;
      float u=mod(uv.x-.62*uv.y,pitch)-pitch*.5;
      float edge=westOpening(arcadeFloor.x-.62*uv.y,height,u,pitch);
      float penumbra=.025+.035*max(0.,uv.y);
      float sun=1.-smoothstep(-penumbra,penumbra,edge);
      float covered=smoothstep(-.18,.08,uv.y);
      vec2 slab=vec2(pitch*.5,2.36);
      vec2 seam=abs(fract(uv/slab+.5)-.5)*slab;
      float joint=min(seam.x,seam.y);
      float aa=clamp(fwidth(joint),.001,.025);
      float score=1.-smoothstep(.003-aa,.003+aa,joint);
      outgoingLight*=mix(vec3(1.),vec3(.58,.66,.73),covered);
      outgoingLight+=covered*sun*diffuseColor.rgb*vec3(.56,.52,.44);
      // Shade the arch feet and rear counter line. Skip missing piers
      // at the wide portals and keep the passage mouths open to light.
      float axis=arcadeFloor.x-(mod(uv.x+pitch*.5,pitch)-pitch*.5);
      float foot=length(max(vec2(abs(arcadeFloor.x-axis),abs(uv.y-.4))-vec2(.48,.43),0.));
      float pier=step(0.,westOpening(axis,0.,pitch*.5,pitch));
      float door=abs(abs(arcadeFloor.x)-${passageCenter.toFixed(6)});
      float shop=smoothstep(3.6,4.5,door)*exp(-max(0.,17.03-arcadeFloor.y)*2.65);
      outgoingLight*=(1.-.31*score)*(1.-.61*pier*exp(-foot*3.7))*(1.-.56*shop);
      #include <opaque_fragment>`);
  };
  return stone;
}

// The as-built end elevation has a short display return and two staff doors.
// Widths fit the existing kiosk depth; the interior beyond the glazing is estimated.
function kioskServiceEnd(end,glazing,bronze,gasket,aluminum,enamel,lining){
  // Keep the clear upper lites open to the illuminated kiosk. Only the
  // lower privacy pane has an opaque backing, visible in the photograph.
  end.box(lining,.014,.045,.074,3.22,-.49,.003);
  end.box(aluminum,0,1.80,.054,.072,-.49,.045);
  for(const [lo,hi] of [[.07,.90],[.96,1.76]]){
    end.box(gasket,lo,hi,.073,.21,-.035,.016);
    for(const t of [lo,hi])end.box(bronze,t-.031,t+.031,.068,3.29,-.048,.027);
    end.box(bronze,lo,hi,2.23,2.32,-.049,.03);
    end.box(bronze,lo,hi,3.21,3.29,-.049,.03);
    end.panel(glazing,lo+.026,hi-.026,2.32,3.21,-.008);
    end.panel(glazing,lo+.026,hi-.026,.21,2.23,-.016);
    const handle=hi-.095;
    for(const y of [.97,1.22])end.box(gasket,handle-.012,handle+.012,y-.012,y+.012,.018,.080);
    end.box(gasket,handle-.013,handle+.013,.958,1.232,.071,.092);
  }
  // One leaf in the reference obscures the stock behind it.
  end.panel(lining,.102,.866,.22,2.216,-.040);
  for(const t of [1.24,1.46]){
    end.box(gasket,t-.005,t+.005,1.72,2.11,-.39,-.378);
    end.box(bronze,t-.079,t+.079,1.34,1.72,-.394,-.375);
  }
  end.panel(enamel,1.80,2.49,.99,1.17,.012);
  end.panel(glazing,1.80,2.49,1.17,3.24,.008);
  end.box(bronze,1.766,1.806,.06,3.30,-.042,.031);
  end.box(enamel,1.79,2.50,.99,1.032,-.052,.048);
  end.box(gasket,1.89,2.33,.15,.37,.008,.026);
  for(let i=0;i<6;i++)end.box(aluminum,1.91,2.31,.172+.029*i,.182+.029*i,.026,.034);
}

export function buildNorthArcade(batch,ground,solid,wall,point,rect,parent,floor,west) {
  const cream=solid('#d8d8ce'),trim=solid('#e7e3d8'),grout=solid('#9c9e99');
  const bronze=solid('#514743',.44),aluminum=solid('#9f9a91',.4),enamel=solid('#f3ecda'),walnut=solid('#866c52');
  const ceiling=solid('#b9a697'),bottle=solid('#6a5741',.36);
  const lamp=solid('#fbf8f1');lamp.emissive.set('#fff9ec');lamp.emissiveIntensity=.98;
  for(const [mat,color,intensity] of [[ceiling,'#c2bcae',.52],[cream,'#dce1e0',.36],[trim,'#e2e2dd',.35],
    [walnut,'#bc9d80',.23],[bronze,'#88797c',.18]]){
    mat.emissive.set(color);mat.emissiveIntensity=intensity;
  }
  const w=wall(point(0,0),point(1,0));
  ground.floor(arcadePaving(w,floor,ends[0]),rect(ends[0],ends[1],8.86,17.30),.049);
  const openStart=ends[0]+restaurantBays*pitch;
  batch.floor(ceiling,rect(openStart,ends[1],9.35,17.26),4.61);
  const lamps=[];
  for(let j=restaurantBays;j<18;j++){
    const a=ends[0]+j*pitch,b=a+pitch,mid=(a+b)/2;
    if(!isPortalCenter(a)){
      w.box(west.stone,a-pier,a+pier,.25,2.68,-9.67,-8.86);
      w.box(west.plinth,a-pierFoot.half,a+pierFoot.half,.05,.28,-pierFoot.back,-pierFoot.front);
      w.box(west.trim,a-pier-.065,a+pier+.065,2.63,2.78,-9.74,-8.78);
      for(const y of [.82,1.37,1.92,2.47]) w.box(grout,a-pier,a+pier,y,y+.011,-9.674,-8.855);
    }
    // Narrow radial joints continue over the stone arch and into its soffit.
    const radius=pitch*.4;
    if(!isPortalCenter(a) && !isPortalCenter(b))for(let n=1;n<10;n++){
      const theta=n*Math.PI/10,c=Math.cos(theta),s=Math.sin(theta);
      const at=(r,d,t)=>w.point(mid+r*c-t*s,2.7+r*s+t*c,d);
      batch.quad(grout,at(radius,-8.835,-.008),at(radius+.31,-8.835,-.008),
        at(radius+.31,-8.835,.008),at(radius,-8.835,.008));
      batch.quad(grout,at(radius-.016,-8.88,-.008),at(radius-.016,-9.32,-.008),
        at(radius-.016,-9.32,.008),at(radius-.016,-8.88,.008));
    }
    w.box(cream,a-.085,a+.085,4.43,4.63,-17.25,-9.38);
    const [x,z]=point(mid,11.65);
    lamps.push(new THREE.Matrix4().makeTranslation(x,0,z));
    // Beam seats and the service pipe along the arcade-side ceiling edge.
    for(const v of [9.88,16.48]) w.box(trim,a-.118,a+.118,4.40,4.47,-v-.11,-v+.11);
    w.box(aluminum,mid-.018,mid+.018,4.48,4.61,-10.22,-10.16);
  }
  batch.instanceFixture(parent,'North Arcade pendant lights',lamps,(fixture,frame)=>arcadePendant(fixture,frame,aluminum,lamp));
  const pipeSection=(u,r,a)=>w.point(u,4.48+r*Math.cos(a),-10.19+r*Math.sin(a));
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6,b=(j+1)*Math.PI/6;
    batch.quad(cream,pipeSection(openStart,.033,a),pipeSection(openStart,.033,b),
      pipeSection(ends[1],.033,b),pipeSection(ends[1],.033,a));
  }
  const counterFace=wall(point(0,-.72),point(1,-.72));
  const glazing=kioskGlass(w,solid);
  const gasket=solid('#302f2e',.59);
  for(const x of [-51.9,-39.1,-30.3]){
    w.box(walnut,x-.96,x+.96,.78,.86,-16.34,-15.51);
    for(const t of [x-.65,x+.65])w.box(bronze,t-.045,t+.045,.05,.78,-16.16,-15.70);
    for(const v of [15.18,16.67]){
      w.box(walnut,x-.94,x+.94,.43,.51,-v-.16,-v+.16);
      for(const t of [x-.66,x+.66])w.box(bronze,t-.038,t+.038,.05,.43,-v-.10,-v+.10);
    }
  }
  for(const [x,name] of kiosks){
    const w=counterFace;
    const a=x-2.68,b=x+2.68;
    const serviceEnd=name==='Fort Point';
    const caseStart=serviceEnd ? a+.55 : a;
    w.box(bronze,caseStart,b,.05,1.09,-15.93,-13.54);
    if(serviceEnd){
      w.box(bronze,a,caseStart,.05,1.09,-14.25,-13.54);
      w.box(enamel,a-.05,caseStart,1.03,1.17,-14.25,-13.43);
    }
    w.box(aluminum,a,b,.13,.19,serviceEnd?-13.57:-15.92,-13.515);
    for(let t=a+.88;t<b;t+=.89)w.box(bronze,t,t+.018,.19,.98,-13.545,-13.528);
    w.box(enamel,caseStart-(serviceEnd?0:.05),b+.05,1.03,1.17,-15.94,-13.43);
    for(const t of [a,b])w.box(aluminum,t-.028,t+.028,1.17,3.29,-16.06,-15.98);
    w.box(walnut,a,b,1.09,3.33,-16.08,-15.96);
    w.box(bronze,a-.06,b+.06,3.28,3.43,-16.15,-13.50);
    for(const pos of [a,b]) w.box(bronze,pos-.045,pos+.045,1.12,3.33,-13.64,-13.54);
    // Dark metal sashes slide up in two tracks over the service opening.
    // Their side panes, floor grille and narrow pale counter lip are visible
    // in the as-built photographs. Heights are estimated from counter level.
    const left=a+1.18,right=b-.92;
    for(const t of [left,right]){
      w.box(bronze,t-.023,t+.023,1.16,3.29,-13.64,-13.53);
      w.box(aluminum,t-.026,t-.012,1.19,3.26,-13.53,-13.517);
    }
    for(const [lo,hi] of [[a+.047,left-.023],[right+.023,b-.047]]){
      w.panel(glazing,lo,hi,1.19,3.23,-13.61);
      w.box(gasket,lo,hi,1.17,1.205,-13.63,-13.55);
    }
    for(const [y0,y1,d] of [[1.87,2.49,-13.606],[2.51,3.25,-13.66]]){
      w.panel(glazing,left+.025,right-.025,y0,y1,d);
      for(const y of [y0,y1]) w.box(bronze,left+.02,right-.02,y-.019,y+.019,d-.021,d+.022);
    }
    w.box(enamel,a-.06,b+.06,1.105,1.165,-13.54,-13.39);
    w.box(aluminum,a-.04,b+.04,1.092,1.108,-13.56,-13.408);
    for(const x of [a,b]){
      const start=x===b ? 12.81 : 15.32;
      const finish=x===b ? 15.32 : 12.81;
      const end=wall(point(x,start),point(x,finish));
      if(serviceEnd && x===a){
        kioskServiceEnd(end,glazing,bronze,gasket,aluminum,enamel,cream);
        continue;
      }
      end.panel(glazing,.03,2.49,1.19,3.24,.009);
      for(const t of [.03,1.31,2.49])end.box(bronze,t-.025,t+.025,1.16,3.29,-.015,.033);
      end.box(bronze,0,2.51,1.15,1.195,-.021,.035);
      end.box(gasket,.14,.76,.16,.40,.003,.016);
      for(let j=0;j<7;j++)end.box(aluminum,.18,.72,.185+j*.028,.194+j*.028,.016,.025);
    }
    for(const t of [a+.24,a+1.01])w.box(aluminum,t-.012,t+.012,1.165,2.89,-13.55,-13.515);
    w.box(bronze,a+.20,a+1.055,1.33,2.86,-13.61,-13.54);
    w.panel(gasket,a+.225,a+1.03,1.355,2.83,-13.532);
    facadeLettering(parent,w,name,a+.63,2.61,-13.52,.71,.12,'#eee9d8');
    for(let j=0;j<10;j++){
      const y=2.40-j*.091;
      w.panel(enamel,a+.29,a+.49+.15*((j*3)%7)/6,y,y+.011,-13.527);
      w.panel(aluminum,a+.76,a+.94,y,y+.008,-13.527);
    }
    w.box(bronze,b-.80,b-.45,1.17,1.27,-13.81,-13.58);
    w.box(bronze,b-.79,b-.46,1.27,1.52,-13.79,-13.74);
    for(const y of [1.54,1.92]){
      w.box(enamel,caseStart+.08,b-.08,y,y+.045,-15.98,-15.61);
      for(let j=serviceEnd?2:0;j<14;j++){
        const [bx,bz]=point(a+.26+j*.36,15.09);
        turned(batch,bottle,bx,bz,[[y+.045,.059],[y+.21,.059],[y+.25,.03],[y+.28,.03],[y+.28,0]],8);
        turned(batch,enamel,bx,bz,[[y+.08,.0605],[y+.14,.0605]],8);
      }
    }
    // The older TEF photographs establish the construction of the sign and
    // light fittings. Tenant lettering follows the game's existing roster.
    w.box(aluminum,a+.14,b-.14,3.185,3.238,-15.75,-15.64);
    w.box(lamp,a+.18,b-.18,3.18,3.188,-15.74,-15.65);
    const side=wall(point(a,12.85),point(a,11.96));
    side.box(bronze,-.07,.84,3.12,3.17,-.033,.033);
    side.box(bronze,-.06,.029,3.06,3.28,-.069,.069);
    for(const t of [.18,.68])side.box(bronze,t-.015,t+.015,3.012,3.12,-.020,.020);
    side.box(walnut,.06,.80,2.43,3.015,-.035,.035);
    const back=wall(point(a,11.96),point(a,12.85));
    for(const [face,center] of [[side,.43],[back,.46]]){
      facadeLettering(parent,face,name,center,2.72,.037,.64,.22,'#fff0d2');
    }
  }
}
