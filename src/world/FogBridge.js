// Fujiko Nakaya's Fog Bridge #72494. OSM way 327900744 and the pier
// outlines locate the landings. Width and railing dimensions are photo fits.
// https://www.exploratorium.edu/exhibits/fog-bridge-72494
import * as THREE from 'three';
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

function railMesh(){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=32;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#a5abac';ctx.fillRect(0,0,32,6);ctx.fillRect(0,0,4,32);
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
      positions.push(x,.34+size*.46,z);uv.push(a,b);seeds.push(phase,size,turn,i%2?1:-1);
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
      attribute vec4 mistSeed;uniform float time;uniform vec2 outward;
      varying vec2 coord;varying float alpha;varying float curl;
      void main(){
        float age=fract(mistSeed.x+time*(.11+.055*mistSeed.y));
        float cycle=mod(time+12.,74.);
        float flow=smoothstep(0.,9.,cycle)*(1.-smoothstep(39.,58.,cycle));
        float size=(.60+3.45*age)*(.8+.55*mistSeed.y);
        vec3 center=position;
        center.xz+=outward*mistSeed.w*(.30+3.8*age*age)+vec2(-.65,-.22)*age*(1.5+2.*age);
        center.y+=(mistSeed.z-.45)*3.9*age-.48*age*age;
        vec4 view=modelViewMatrix*vec4(center,1.);
        view.xy+=(uv-.5)*size*vec2(2.7,2.);
        coord=uv*2.-1.;curl=6.283*mistSeed.z+.7*age;
        alpha=flow*smoothstep(.01,.2,age)*(1.-smoothstep(.63,1.,age))*.66;
        gl_Position=projectionMatrix*view;
      }`,
    fragmentShader:`
      varying vec2 coord;varying float alpha;varying float curl;
      uniform sampler2D noiseMap;
      void main(){
        vec2 p=coord;float theta=atan(p.y,p.x);
        float r=length(p)+.080*sin(3.*theta+curl)+.048*sin(7.*theta-2.*curl);
        float cloud=1.-smoothstep(.13,1.,r);
        vec2 st=vec2(.13*curl,-.16*curl)+p*.054;
        float billows=.58*texture2D(noiseMap,st).r+.29*texture2D(noiseMap,st*2.2).r+.13*texture2D(noiseMap,st*4.9).r;
        float vapor=alpha*cloud*smoothstep(.13,.88,billows+.08*cloud);
        gl_FragColor=vec4(mix(vec3(.53,.61,.67),vec3(.88,.90,.91),billows),vapor);
        #include <colorspace_fragment>
      }`,
  });
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='Fog Bridge mist';mesh.renderOrder=3;parent.add(mesh);
}

export function buildFogBridge(batch,ground,wall,solid,parent,m,paving,time){
  const wood=solid('#665952'),edge=solid('#596976'),frame=solid('#aeb6b5'),mesh=railMesh();
  for(const outline of [southWalk,northWalk,westQuay])ground.floor(paving,outline.map(pierPoint),.055);
  ground.floor(wood,deck.map(pierPoint),grade);
  const span=wall(pierPoint(south),pierPoint(north));
  span.box(edge,0,length,-.43,.059,-halfWidth,halfWidth);
  const walkBoards=['#60544d','#6c6057','#655950','#71665b'].map(c=>solid(c));
  for(let i=0;i<Math.ceil(length/.17);i++){
    const lo=i*.17,hi=Math.min(length,lo+.164);
    const mat=walkBoards[(i*13+Math.floor(i/5))%4],top=grade+.003;
    batch.quad(mat,span.point(lo,top,-halfWidth+.03),span.point(lo,top,halfWidth-.03),
      span.point(hi,top,halfWidth-.03),span.point(hi,top,-halfWidth+.03));
  }
  for(const side of [-1,1]){
    const d=side*(halfWidth-.055),pitch=length/16;
    for(let j=0;j<16;j++){
      const a=j*pitch,b=a+pitch;
      span.panel(mesh,a+.04,b-.04,.22,1.045,d);
      span.box(frame,a,a+.07,.074,1.14,d-.045,d+.045);
      span.box(frame,a+.03,b-.02,.16,.22,d-.035,d+.035);
      span.box(edge,a+.04,b-.025,1.045,1.14,d-.08,d+.08);
    }
    span.box(frame,length-.07,length,.074,1.14,d-.045,d+.045);
  }
  for(const s of [length/3,2*length/3])for(const d of [-1.22,1.22]){
    const [x,,z]=span.point(s,0,d);turned(batch,m.pile,x,z,[[-3.4,.26],[-.42,.28]],12);
  }
  function edgeRail(path,gap,pierCaps=false){
    for(let i=1;i<path.length;i++){
      const w=wall(pierPoint(path[i-1]),pierPoint(path[i]));
      w.box(m.shadow,0,w.length,-.55,.049,-.095,.095);
      for(let s=1.6;s<w.length;s+=3.35){
        const [x,,z]=w.point(s,0,0);turned(batch,m.pile,x,z,[[-3.4,.22],[-.53,.25]],10);
        if(pierCaps){
          w.box(m.shed,s-.38,s+.38,-.84,-.47,-.20,.20);
          w.box(m.shadow,s-.25,s+.25,-1.15,-.80,-.17,.17);
        }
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
