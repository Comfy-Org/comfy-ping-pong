// Fujiko Nakaya's Fog Bridge #72494. OSM way 327900744 and the pier
// outlines locate the landings. Width and railing dimensions are photo fits.
// https://www.exploratorium.edu/exhibits/fog-bridge-72494
import * as THREE from 'three';
import { dockBayCount } from './Pier17WingRoof.js';
import { pierPoint } from './PierOne.js';
import { allowFootprint } from './WalkableFootprint.js';
import { pierGuardrail, turned } from './WaterfrontFixtures.js';

const south=[-576.52,89.56], north=[-606.83,123.39];
const du=north[0]-south[0],dv=north[1]-south[1],length=Math.hypot(du,dv);
const halfWidth=1.88, grade=.065;
const at=(along,side)=>[south[0]+(du*along-dv*side)/length,south[1]+(dv*along+du*side)/length];
const deck=[at(-2.25,-halfWidth),at(length+2.1,-halfWidth),at(length+2.1,halfWidth),at(-2.25,halfWidth)];
// Both waterside paths join the existing bay head, making the bridge an
// alternative route from the Green Street frontage to the observatory.
const southEdge=[[-594.77,21.92],[-576.79,77.26],[-576.51,86.80],[-576.43,92.27],[-575.57,186.64]];
const southWalk=[[-570,2.4],[-579,2.65],[-579.2,20.8],...southEdge,[-575.24,207.64],[-571.12,207.56],
  [-573.4,36.86],[-573.4,34.95],[-565.68,34.95],[-565.75,16.5],[-570,16.4]];
const northEdge=[[-608.46,22.29],[-606.88,120.84],[-606.79,126.20],[-605.17,227.53],[-604.73,256.22]];
const northWalk=[[-612.0,22.29],...northEdge,[-608.20,255.12]];
const westQuay=[[-613,1.85],[-613,22.29],[-608.46,22.29],[-594.77,21.92],
  [-579.20,20.8],[-579,2.65]];
const seam=[[[-611.6,20.55],[-609.0,20.55],[-609.0,24.15],[-611.6,24.15]],
  [[-579.6,4.2],[-578.6,4.2],[-578.6,19.8],[-579.6,19.8]],
  [[-575.0,205.9],[-571.7,205.9],[-571.7,209.35],[-575.0,209.35]],
  [[-607.8,253.4],[-605.1,253.85],[-605.1,258.0],[-607.8,258.0]]];
const fogZone={id:'fog-bridge',name:'Fog Bridge #72494 · Fujiko Nakaya'};
const northZone={id:'pier-seventeen',name:'Pier 17 · Bay walk'};
const southZone={id:'pier-fifteen',name:'Pier 15 · Exploratorium'};
export function fogBridgeZone(u,v){
  const along=((u-south[0])*du+(v-south[1])*dv)/length;
  const side=(-(u-south[0])*dv+(v-south[1])*du)/length;
  if(along>-.6 && along<length+.6 && Math.abs(side)<halfWidth+.2)return fogZone;
  if(u< -603 && u> -612 && v>=1.85 && v<257)return northZone;
  if(u>=-604 && u< -570 && v>=2 && v<=209)return southZone;
  return null;
}
export function allowFogBridge(extend){
  for(const ring of [southWalk,northWalk,westQuay])allowFootprint(ring.map(pierPoint),extend,.19,.55);
  for(const ring of [deck,...seam])allowFootprint(ring.map(pierPoint),extend,.19,.16);
}

const bays=16, pitch=length/bays, railOffset=halfWidth-.055;

// Share the spray envelope and along-span gusts between the plumes and
// the moving shade they cast. Use the existing water clock for both.
const sprayGLSL=`
  float spray(float t){
    float cycle=mod(t+12.,74.);
    return smoothstep(0.,9.,cycle)*(1.-smoothstep(39.,58.,cycle));
  }
  float gustAt(vec2 p,float t){
    return sin(dot(p,vec2(.61,.29))+.54*t);
  }
`;

// This crossing lies outside the main shadow camera. Project the fixed top
// rail and posts onto the wet boards using the lobby's afternoon sun vector.
function bridgeTimber(span,solid,time) {
  const boards=new THREE.TextureLoader().load(new URL('./textures/pier-39-deck-boards.webp',import.meta.url).href);
  boards.wrapS=boards.wrapT=THREE.RepeatWrapping;
  boards.colorSpace=THREE.SRGBColorSpace;
  boards.anisotropy=8;
  // The ground batch supplies (x,-z). Run twelve 17 cm boards across the
  // bridge in each repeat, with the texture origin on the south landing.
  const {tx,tz,origin:[x,z]}=span;
  const width=4.08, run=2.04;
  boards.matrixAutoUpdate=false;
  boards.matrix.set(-tz/width,-tx/width,.5+(tz*x-tx*z)/width,
    tx/run,-tz/run,-(tx*x+tz*z)/run,0,0,1);
  const mat=solid('#978983',.57);
  mat.map=boards;
  mat.userData.groundTiling=true;
  mat.name='Fog Bridge wet timber';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.fogClock=time;
    shader.fragmentShader='uniform float fogClock;\n'+sprayGLSL+shader.fragmentShader;
    // vMapUv is unwrapped. Recover metres before sampling the shadow profile.
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      vec2 deck=(vMapUv-vec2(.5,0.))*vec2(${width},${run});
      const vec2 sunSlope=vec2(${(.30*-tz-.72*tx)/.62},${(.30*tx-.72*tz)/.62});
      float reach=deck.x+${railOffset};
      float intercept=deck.y-reach*sunSlope.y/sunSlope.x;
      float post=abs(fract(intercept/${pitch}+.5)-.5)*${pitch};
      // Sample the up-sun mist bank in the same world frame as the emitters.
      vec2 source=vec2(${x+tz*railOffset},${z-tx*railOffset})+vec2(${tx},${tz})*intercept;
      float haze=spray(fogClock)*(.52+.36*gustAt(source,fogClock));
      float blur=min(.23,.015+fwidth(intercept)*.55+.13*haze);
      float screen=1.-smoothstep(.95,1.04,reach/sunSlope.x);
      float pier=1.-smoothstep(.048,.048+blur,post);
      float cap=1.-smoothstep(.085,.085+blur,abs(reach-1.035*sunSlope.x));
      float shadow=max(cap,screen*(.21+.79*pier));
      float edge=${railOffset}-abs(deck.x);
      float contact=1.-smoothstep(0.,.20,edge);
      float cover=smoothstep(-.04,.04,intercept)*(1.-smoothstep(${length-.04},${length+.04},intercept));
      float transmission=1.-.48*haze*cover;
      reflectedLight.directDiffuse*=transmission*(1.-(.79-.40*haze)*shadow*cover);
      reflectedLight.directSpecular*=transmission*(1.-shadow*cover);
      reflectedLight.indirectDiffuse*=1.-.40*contact;
      // Cool sky sheen on the damp outer courses at grazing angles.
      float grazing=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
      reflectedLight.indirectSpecular+=vec3(.022,.039,.064)*grazing*(.34+.66*contact);
    `);
  };
  return mat;
}

function bridgeRails(batch,span,solid) {
  const frame=solid('#bfc2b7',.48);
  const mesh=railMesh();
  const header=solid('#376079',.41),lip=solid('#d1d3c6',.32),recess=solid('#354047');
  // Folded covers over the mist pipes, with paired uprights at the joins.
  // Sizes estimated from the Exploratorium overhead and side photographs.
  for(const side of [-1,1]){
    const d=side*railOffset;
    // A recessed steel web between the deck trim and lower flange.
    const line=side*(halfWidth-.035);
    span.box(recess,0,length,-.425,-.36,line-.035,line+.035);
    span.box(frame,0,length,-.047,.058,line-.035,line+.035);
    for(let j=0;j<bays;j++){
      const a=j*pitch,b=a+pitch;
      span.panel(mesh,a+.05,b-.05,.20,1.035,d);
      span.box(frame,a+.04,b-.04,.155,.206,d-.032,d+.032);
      for(const u of [a+.036,b-.036]){
        span.box(frame,u-.018,u+.018,grade,1.12,d-.042,d+.042);
      }
      span.box(recess,a+.022,b-.022,1.008,1.046,d-.057,d+.057);
      span.box(header,a+.028,b-.028,1.045,1.126,d-.079,d+.079);
      span.box(side<0?header:lip,a+.024,b-.024,1.126,1.142,d-.085,d+.085);
      // A continuous bevel catches a thin highlight on the walk side.
      const inner=d-side*.079;
      batch.quad(lip,span.point(a+.028,1.126,inner),span.point(b-.028,1.126,inner),
        span.point(b-.028,1.097,inner-side*.016),span.point(a+.028,1.097,inner-side*.016));
    }
    for(let i=0;i<=bays;i++){
      const u=i*pitch;
      span.box(frame,Math.max(0,u-.059),Math.min(length,u+.059),1.038,1.151,d-.087,d+.087);
    }
  }
}

function railMesh(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#848a89';ctx.fillRect(0,0,32,6);ctx.fillRect(0,0,4,32);
  const map=new THREE.CanvasTexture(canvas);map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.anisotropy=4;map.colorSpace=THREE.SRGBColorSpace;
  const mat=new THREE.MeshBasicMaterial({map,transparent:true,opacity:.94,side:THREE.DoubleSide,depthWrite:false});
  mat.forceSinglePass=true;
  // Static batches have no useful panel-local UVs. Sample the screen in metres.
  mat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 railPosition;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nrailPosition=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 railPosition;\n'+s.fragmentShader.replace('#include <map_fragment>',
      'diffuseColor *= texture2D(map,vec2(railPosition.x+railPosition.z*.37,railPosition.y)/.037);');
  };
  return mat;
}

// One local draw call for both banks. The low plumes drift off the deck as
// newer ones rise from the headers. Time is shared with the waterfront waves.
function mist(parent,time){
  let seed=72494;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const noiseBytes=new Uint8Array(64*64);
  for(let i=0;i<noiseBytes.length;i++)noiseBytes[i]=Math.floor(random()*256);
  const noise=new THREE.DataTexture(noiseBytes,64,64,THREE.RedFormat);
  noise.wrapS=noise.wrapT=THREE.RepeatWrapping;
  noise.minFilter=noise.magFilter=THREE.LinearFilter;noise.needsUpdate=true;
  const [cx,cz]=pierPoint(at(0,0)),[rx,rz]=pierPoint(at(0,1));
  const positions=[],uv=[],seeds=[],indices=[];
  for(let i=0;i<220;i++){
    const [x,z]=pierPoint(at(1+random()*(length-2),(i%2?1:-1)*(halfWidth-.05)));
    const phase=random(),size=random(),turn=random(),offset=positions.length/3;
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      positions.push(x,.82+size*.30,z);uv.push(a,b);seeds.push(phase,size,turn,i%2?1:-1);
    }
    indices.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
  }
  const geometry=new THREE.BufferGeometry();
  for(const [name,values,n] of [['position',positions,3],['uv',uv,2],['mistSeed',seeds,4]])
    geometry.setAttribute(name,new THREE.Float32BufferAttribute(values,n));
  geometry.setIndex(indices);geometry.computeBoundingSphere();geometry.boundingSphere.radius+=11;
  const material=new THREE.ShaderMaterial({
    uniforms:{time,noiseMap:{value:noise},outward:{value:new THREE.Vector2(rx-cx,rz-cz)}},transparent:true,depthWrite:false,
    vertexShader:`
      ${sprayGLSL}
      attribute vec4 mistSeed;uniform float time;uniform vec2 outward;
      varying vec2 coord;varying float alpha;varying float curl;varying float daylight;
      void main(){
        float age=fract(mistSeed.x+time*(.11+.055*mistSeed.y));
        float flow=spray(time);
        float size=(.56+3.18*age)*(.8+.55*mistSeed.y);
        // A shared gust breaks up both banks along the length of the bridge.
        float gust=gustAt(position.xz,time);
        float drift=age*age*(3.6+.62*gust);
        vec3 center=position;
        center.xz+=outward*mistSeed.w*(.32+drift)+vec2(-.44,-.16)*age*(1.3+1.7*age);
        center.y+=(mistSeed.z-.48)*3.72*age-.93*age*age+.36*gust*age;
        // The western bank catches direct light. The bank in the shadow
        // of the walkway picks up cooler light from the sky and lagoon.
        daylight=smoothstep(-1.12,1.06,mistSeed.w+.32*gust+.27*center.y);
        vec4 view=modelViewMatrix*vec4(center,1.);
        view.xy+=(uv-.5)*size*vec2(2.22,1.87);
        coord=uv*2.-1.;curl=6.283*mistSeed.z+.7*age;
        alpha=flow*smoothstep(.01,.2,age)*(1.-smoothstep(.60,1.,age))*(.59+.10*gust);
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 coord;varying float alpha;varying float curl;varying float daylight;
      uniform sampler2D noiseMap;
      void main(){
        vec2 p=coord;float theta=atan(p.y,p.x);
        float r=length(p)+.080*sin(3.*theta+curl)+.048*sin(7.*theta-2.*curl);
        float cloud=1.-smoothstep(.13,1.,r);
        vec2 st=vec2(.13*curl,-.16*curl)+p*.054;
        float billows=.58*texture2D(noiseMap,st).r+.29*texture2D(noiseMap,st*2.2).r+.13*texture2D(noiseMap,st*4.9).r;
        float vapor=alpha*cloud*smoothstep(.13,.88,billows+.08*cloud);
        float light=smoothstep(.04,1.06,billows+.26*p.y-.13*cloud);
        vec3 shade=mix(vec3(.135,.226,.342),vec3(.60,.70,.79),light);
        vec3 sun=mix(vec3(.46,.42,.36),vec3(1.,.935,.826),light);
        gl_FragColor=vec4(mix(shade,sun,daylight),vapor);
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Fog Bridge mist';mesh.renderOrder=3;parent.add(mesh);
}

// The Pier 17 canopy shades the loading walk, with a brighter open
// strip beside the parapet. Keep the concrete joints normal to the dock.
function loadingWalk(paving,wall) {
  const axis=wall(pierPoint(northWalk[0]),pierPoint(northWalk.at(-1)));
  const canvas=document.createElement('canvas');
  canvas.width=512; canvas.height=256;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(512,256);
  let seed=17;
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const d=1-y/255, joint=x%256;
    const light=125+39*d-46*Math.exp(-d*16)-30*Math.pow(d,12);
    const tone=light+((seed>>>24)-128)*.14+(joint<2 ? -33 : joint===2 ? 14 : 0);
    const i=(y*512+x)*4;
    pixels.data[i]=tone;pixels.data[i+1]=tone-5;pixels.data[i+2]=tone-13;pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.wrapS=THREE.RepeatWrapping;map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  // SurfaceBatch uses x,-z for horizontal faces.
  const {tx,tz,origin:[x,z]}=axis;
  // The walk begins 72 cm before the wall. Three slab joints per bay
  // keep the paving in phase with the hangers along the entire shed.
  const lead=.72, run=axis.length-lead, bays=dockBayCount(run);
  const repeat=2*run/(3*bays);
  map.matrixAutoUpdate=false;
  map.matrix.set(tx/repeat,-tz/repeat,-(tx*x+tz*z+lead)/repeat,
    -tz/3.5,-tx/3.5,(tz*x-tx*z)/3.5,0,0,1);
  const walk=paving.clone();
  walk.map=map;
  // Fade the canopy shade out at the open bay end. The map spans the
  // full width of the walk, with v=0 against the freight wall.
  walk.onBeforeCompile=shader=>{
    shader.uniforms.coverEnd={value:(bays-2)*1.5};
    shader.fragmentShader='uniform float coverEnd;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        float covered=smoothstep(0.,.42,vMapUv.x)*(1.-smoothstep(coverEnd-.25,coverEnd+.25,vMapUv.x));
        outgoingLight*=mix(1.,.32+.58*smoothstep(.05,1.,vMapUv.y),covered);
        #include <opaque_fragment>
      `);
  };
  return walk;
}

export function buildFogBridge(batch,ground,wall,solid,parent,m,paving,time){
  const edge=solid('#46545a'),frame=solid('#aeb6b5');
  for(const outline of [southWalk,westQuay])ground.floor(paving,outline.map(pierPoint),.055);
  ground.floor(loadingWalk(paving,wall),northWalk.map(pierPoint),.055);
  const concrete=solid('#e0dacc');
  const grain=new THREE.TextureLoader().load(new URL('./textures/pier-29-cast-concrete.webp',import.meta.url).href);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;
  grain.colorSpace=THREE.SRGBColorSpace;
  grain.repeat.set(.3,.65);
  const edgeAxis=wall(pierPoint(northEdge[0]),pierPoint(northEdge.at(-1)));
  concrete.userData={wallTiling:true,wallBasis:[edgeAxis.tx,edgeAxis.tz]};
  concrete.map=concrete.emissiveMap=grain;
  concrete.emissive.set('#7b746a');
  const span=wall(pierPoint(south),pierPoint(north));
  ground.floor(bridgeTimber(span,solid,time),deck.map(pierPoint),grade);
  span.box(edge,0,length,-.43,.059,-halfWidth+.035,halfWidth-.035);
  bridgeRails(batch,span,solid);
  for(const s of [length/3,2*length/3])for(const d of [-1.22,1.22]){
    const [x,,z]=span.point(s,0,d);turned(batch,m.pile,x,z,[[-3.4,.26],[-.42,.28]],12);
  }
  // The open bays under the loading walk show the transverse caps
  // and a second row of piles in deep shade. Stop the view under the
  // shed at the inboard girder, well behind the waterline of the apron.
  const under=solid('#22282b'), tide=solid('#343330');
  function edgeRail(path,gap,pierCaps=false){
    for(let i=1;i<path.length;i++){
      const w=wall(pierPoint(path[i-1]),pierPoint(path[i]));
      // One structural row on the north edge, with the wider cap beams
      // turned in under the slab. The bridge landing gap remains open.
      if(pierCaps){
        w.box(under,0,w.length,-.53,.035,-8.5,0);
        w.panel(under,0,w.length,-2.6,-.52,-8.48);
        w.box(tide,0,w.length,-.95,-.52,-3.78,-3.24);
        w.box(concrete,0,w.length,-.55,.049,-.095,.095);
        w.panel(m.reveal,0,w.length,-.10,-.045,.099);
      } else w.box(m.shadow,0,w.length,-.55,.049,-.095,.095);
      for(let s=1.6;s<w.length;s+=3.35){
        const [x,,z]=w.point(s,0,pierCaps ? -.41 : 0);
        if(pierCaps){
          turned(batch,tide,x,z,[[-3.4,.26],[-1.62,.26],[-1.56,.24],[-.94,.24]],10);
          w.box(under,s-.24,s+.24,-2.55,-.91,-3.74,-3.26);
          w.box(under,s-.31,s+.31,-1.07,-.53,-3.78,-.04);
          w.box(concrete,s-.29,s+.29,-1.03,-.54,-.36,.09);
        }else turned(batch,m.pile,x,z,[[-3.4,.22],[-.53,.25]],10);
      }
      if(i!==gap)pierGuardrail(w,frame,true);
    }
  }
  edgeRail(southEdge,3);edgeRail(northEdge,2,true);
  edgeRail([[-608.46,22.29],[-594.77,21.92]],-1);
  // Old timber pile rows are visible through the mist beside the north quay.
  for(let u=-603;u<=-586;u+=4.8)for(let v=85;v<=119;v+=5.4){
    // Keep the truss supports and their diagonal clear.
    const dist=Math.abs((u-south[0])*dv-(v-south[1])*du)/length;
    if(dist<3.4)continue;
    const loc=pierPoint([u,v]),top=-1.73+.13*Math.sin(u*.9+v);
    turned(batch,m.pile,loc[0],loc[1],[[-3.4,.22],[top,.21],[top+.01,.01]],9);
  }
  mist(parent,time);
}
