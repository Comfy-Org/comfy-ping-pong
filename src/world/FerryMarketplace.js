// Ground-floor corridor OSM 1189071474. Merchant centres follow the Ferry
// Building operator's September 2026 map, scaled to the 201.6 m envelope.
// Heights, counter depths and bridge spacing are estimated from nave photos.
import * as THREE from 'three';
import { buildBakery, hangBakerySign } from './FerryMarketBakery.js';
import { facadeLettering } from './FacadeLettering.js';
import { sidePassages, outsideOpenings } from './FerrySidePassages.js';
import { beam, turned } from './WaterfrontFixtures.js';

export const marketBounds = [-100.8,100.8,21.45,29.15];
export const marketZone = {id:'ferry-marketplace', name:'Ferry Building · Marketplace'};
// Clear depth between the photograph’s gallery handrail and office doors (estimated metres).
const galleryDepth=1.38;
const merchants = [
  [-60,1,'Epicurean Trader'],[-36,1,'Fatted Calf'],[-26,1,'Acme Bread'],
  [-51,-1,'Miette'],[-43,-1,'Heath Ceramics'],[-34,-1,'Dandelion Chocolate'],
  [9,1,'Delica'],[23,1,'Ferry Plaza Wine Merchant'],[36,1,'Imperial Tea Court'],
  [28,-1,'Bernal Cutlery'],[44,-1,'Recchiuti'],[53,-1,'Mariposa'],[61,-1,'Far West Fungi']
];

// Movable displays are estimated from the renovation photographs.
const displayCarts=[[-23.5,22.35],[42,28.28]];
export function addMarketCartCollisions(rect,block,colliders) {
  for(const [u,v] of displayCarts)block(colliders,rect(u-1.18,u+1.18,v-.49,v+.49),'market display cart');
}

// Baked metre-scaled finishes share the street surface batch's UV mapping.
export function marketFinish(solid,brick) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d'),pixels=ctx.createImageData(256,256);
  let seed=1898;
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=Math.floor(y/16),shift=x+32*(row%2);
    const mortar=brick && (y%16===0 || shift%64<2);
    const cloud=Math.sin(x*Math.PI/32+Math.sin(y*Math.PI/32))*Math.cos(y*Math.PI/64);
    const tone=(brick?229:181)+(seed/4294967296-.5)*(brick?9:18)+
      (brick?(row*3+Math.floor(shift/64)*7)%6:cloud*4)-(mortar?24:0);
    const i=(y*256+x)*4;
    pixels.data[i]=tone;pixels.data[i+1]=tone-(brick?10:2);
    pixels.data[i+2]=tone-(brick?30:5);pixels.data[i+3]=255;
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.setScalar(brick?.85:.45);map.anisotropy=4;
  const mat=solid('#ffffff',brick?.68:.6);mat.map=map;
  mat.userData[brick?'wallTiling':'groundTiling']=true;
  mat.emissive.set(brick?'#e6d7b5':'#c0bfbd');mat.emissiveIntensity=brick?.32:.12;
  return mat;
}

// In the renovation view the clerestory shows as a soft moving streak in
// the honed floor. Intersect the reflected sightline with the modeled roof
// and cross-bridges in hall coordinates. A single material serves the aisle.
function naveStone(floor, point) {
  const material=floor.clone();
  const [start,end,front,back]=marketBounds, middle=(front+back)/2;
  const centre=new THREE.Vector2(...point(0,middle));
  const along=new THREE.Vector2(...point(1,middle)).sub(centre);
  const across=new THREE.Vector2(...point(0,middle+1)).sub(centre);
  material.name='Ferry marketplace polished concrete aisle';
  material.color.set('#a9a7a2');
  material.emissiveIntensity=.036;
  material.roughness=.45;
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{
      naveCentre:{value:centre}, naveAxes:{value:new THREE.Vector4(along.x,along.y,across.x,across.y)},
      naveLimits:{value:new THREE.Vector2(start,end)},
    });
    shader.vertexShader='varying vec3 navePosition;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n navePosition=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader=`varying vec3 navePosition;
      uniform vec2 naveCentre, naveLimits;
      uniform vec4 naveAxes;
      vec2 naveUV(vec2 delta) { return vec2(dot(delta,naveAxes.xy),dot(delta,naveAxes.zw)); }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 uv=naveUV(navePosition.xz-naveCentre);
      vec3 ray=reflect(normalize(navePosition-cameraPosition),vec3(0,1,0));
      vec2 slope=naveUV(ray.xz)/max(.016,ray.y);
      vec2 roof=uv+slope*(15.5-navePosition.y);
      float foot=uv.x+slope.x*(4.72-navePosition.y);
      float bridge=min(abs(foot)-4.4,min(abs(abs(foot)-34.)-1.28,abs(abs(foot)-64.)-1.18));
      float sky=(1.-smoothstep(.0,5.5,abs(roof.y)))
                * smoothstep(naveLimits.x-2.,naveLimits.x+2.,roof.x)
                * (1.-smoothstep(naveLimits.y-2.,naveLimits.y+2.,roof.x));
      // Broad tonal changes run from pour to pour beneath the skylight.
      float mottling=sin(uv.x*1.31+sin(uv.y*2.3))*.025+sin(uv.x*.82-uv.y*1.57)*.026;
      outgoingLight*=.86+mottling;
      float edge=smoothstep(2.2,4.0,abs(uv.y));
      float bay=cos(uv.x*6.283185/7.754);
      float shopLight=.5+.5*bay;
      vec2 florist=(uv-vec2(-23.5,-2.95))/vec2(1.36,.67);
      vec2 display=(uv-vec2(42.,2.98))/vec2(1.36,.67);
      float contact=exp(-dot(florist,florist))+exp(-dot(display,display));
      float jointU=abs(fract((uv.x-naveLimits.x)/2.35+.5)-.5)*2.35;
      float jointV=abs(fract((uv.y+3.05)/2.34+.5)-.5)*2.34;
      float joint=min(jointU,jointV);
      float aa=max(.001,fwidth(joint));
      float line=clamp((.003+.5*aa-joint)/aa,0.,1.)*min(1.,.006/aa);
      outgoingLight*=1.-edge*(.13+.16*(1.-shopLight))-.46*line-.60*contact;
      outgoingLight+=vec3(.058,.041,.022)*edge*shopLight;
      outgoingLight+=vec3(.136,.144,.151)*sky*mix(.23,1.,smoothstep(-1.2,1.4,bridge))
                    * (1.-.8*ray.y)*(1.-.6*line);
      #include <opaque_fragment>`);
  };
  return material;
}

// Radial joints in the pale brick intrados and dark bronze transoms are
// visible above the low counters. Both faces share the existing surface batch.
function shopTransom(batch, face, left, right, finishes) {
  const {brick, mortar, liner, frame, pane}=finishes;
  const span=right-left, rise=1.02, width=.16, spring=3.06;
  const edge=t=>spring+rise*Math.sin(Math.PI*t);
  const ring=(t,offset,d)=>{
    const slope=rise*Math.PI*Math.cos(Math.PI*t)/span;
    const step=offset/Math.hypot(1,slope);
    return face.point(left+span*t-step*slope,edge(t)+step,d);
  };
  const n=48;
  for(let i=0; i<n; i++){
    const a=i/n,b=(i+1)/n;
    batch.quad(mortar,ring(a,0,.005),ring(b,0,.005),ring(b,width,.005),ring(a,width,.005));
    const l=a+.00045,r=b-.00045;
    batch.quad(brick[i%brick.length],ring(l,0,.008),ring(r,0,.008),
      ring(r,width,.008),ring(l,width,.008));
    batch.quad(liner,ring(a,0,0),ring(b,0,0),ring(b,0,-.4),ring(a,0,-.4));
    batch.quad(frame,ring(a,0,-.40),ring(b,0,-.40),ring(b,-.048,-.40),ring(a,-.048,-.40));
  }
  face.panel(pane,left,right,spring,4.13,-.45);
  face.box(frame,left,right,3.045,3.095,-.47,-.385);
  for(const t of [.29,.70]){
    const x=left+span*t;
    face.box(frame,x-.025,x+.025,spring,edge(t),-.465,-.392);
  }
}

function steelMember(batch,mat,a,b,r) {
  const axis=b.map((v,i)=>v-a[i]), length=Math.hypot(...axis);
  const side=[-axis[2],0,axis[0]], horizontal=Math.hypot(...side);
  for(let i=0;i<3;i++)side[i]*=r/horizontal;
  const up=[-axis[1]*side[2]/length,horizontal*r/length,axis[1]*side[0]/length];
  const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>p.map((v,i)=>v+x*side[i]+y*up[i]));
  const lo=ring(a),hi=ring(b);
  for(let i=0;i<4;i++) batch.quad(mat,lo[i],hi[i],hi[(i+1)%4],lo[(i+1)%4]);
}

// One glazed lattice pattern serves the upper arched lights on both sides
// of the nave. Dimensions and bar spacing follow the renovation photograph.
function naveGrille() {
  const sheet=document.createElement('canvas');
  sheet.width=640;sheet.height=480;
  const ctx=sheet.getContext('2d'),w=sheet.width,h=sheet.height;
  const sill=472,spring=324,r=312,cx=w/2;
  const path=new Path2D();
  path.moveTo(cx-r,sill);path.lineTo(cx-r,spring);
  path.arc(cx,spring,r,Math.PI,2*Math.PI);path.lineTo(cx+r,sill);path.closePath();
  ctx.save();ctx.clip(path);
  const glass=ctx.createLinearGradient(0,0,w,h);
  glass.addColorStop(0,'#797977');glass.addColorStop(.38,'#99958a');
  glass.addColorStop(.65,'#6d706c');glass.addColorStop(1,'#8a8780');
  ctx.fillStyle=glass;ctx.fillRect(0,0,w,h);
  const bars=new Path2D();
  for(let x=8;x<w;x+=40){bars.moveTo(x,0);bars.lineTo(x,h);}
  for(let x=-h;x<w+h;x+=80){
    bars.moveTo(x,0);bars.lineTo(x+h,h);
    bars.moveTo(x,0);bars.lineTo(x-h,h);
  }
  for(let y=sill;y>0;y-=80){bars.moveTo(0,y);bars.lineTo(w,y);}
  ctx.strokeStyle='#4b4a44';ctx.lineWidth=4.2;
  ctx.save();ctx.translate(1.5,2.5);ctx.stroke(bars);ctx.restore();
  ctx.strokeStyle='#d4cabb';ctx.lineWidth=3.1;ctx.stroke(bars);
  ctx.strokeStyle='#ede0cb';ctx.lineWidth=1.0;ctx.stroke(bars);
  ctx.lineWidth=13;ctx.strokeStyle='#dfd1b9';ctx.stroke(path);
  ctx.lineWidth=4;ctx.strokeStyle='#a89b84';ctx.stroke(path);ctx.restore();
  const map=new THREE.CanvasTexture(sheet);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=8;
  return new THREE.MeshStandardMaterial({map,alphaTest:.45,roughness:.63,
    emissiveMap:map,emissive:'#91877c',side:THREE.DoubleSide});
}

// The renovation view shows galvanized buckets of cut flowers on the first
// display cart. Keep the stems and merchandise inside its existing footprint.
function flowerFinishes(solid) {
  const zinc=solid('#938e81',.38), interior=solid('#414845'), leaves=solid('#486746');
  const petals=['#b33742','#f0c655','#e7e2d1','#9789a7','#df9a55'].map(c=>solid(c));
  const pollen=solid('#c49b43');
  for(const mat of [leaves,zinc,...petals,pollen]){
    mat.emissive.copy(mat.color);
    mat.emissiveIntensity=mat===leaves?.23:mat===zinc?.20:.50;
  }
  return {zinc,interior,leaves,petals,pollen};
}

function flowerBuckets(batch,cart,finishes,placements) {
  const {zinc,interior,leaves:leaf,petals,pollen}=finishes;
  let seed=701;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(const [u,d,base,colour] of placements){
    const [bx,,bz]=cart.point(u,0,d),rim=base+.21+.05*random();
    turned(batch,zinc,bx,bz,[[base,.069],[base+.012,.075],[rim-.02,.101],
      [rim-.014,.110],[rim-.007,.115],[rim,.110]],16);
    turned(batch,interior,bx,bz,[[rim-.012,.105],[rim-.012,0]],16);
    for(let k=0;k<15;k++){
      const angle=2*Math.PI*(k*.618+random()*.10);
      const dx=Math.cos(angle),dz=Math.sin(angle),extent=.035+random()*.125;
      const h=rim+.16+random()*.20,top=[bx+dx*extent,h,bz+dz*extent];
      const foot=[bx+dx*.04,rim-.03,bz+dz*.04];
      const mid=[(foot[0]+top[0])/2,(rim+h)/2,(foot[2]+top[2])/2];
      batch.quad(leaf,[foot[0]-.003,foot[1],foot[2]],[foot[0]+.003,foot[1],foot[2]],
        [top[0]+.003,h,top[2]],[top[0]-.003,h,top[2]]);
      const split=[mid[0]+dx*.038,mid[1]+.035,mid[2]+dz*.038];
      const tip=[mid[0]+dx*.088,mid[1]+.080,mid[2]+dz*.088];
      batch.quad(leaf,mid,[split[0]-dz*.014,split[1],split[2]+dx*.014],tip,
        [split[0]+dz*.014,split[1],split[2]-dx*.014]);
      const flower=petals[colour],r=(colour===1?.020:.027)+random()*.018;
      const tilt=.45+random()*.92,ct=Math.cos(tilt),st=Math.sin(tilt);
      const petal=(a,extent,rise)=>{
        const along=Math.cos(a)*extent*ct-rise*st, across=Math.sin(a)*extent;
        return [top[0]+dx*along-dz*across,h+Math.cos(a)*extent*st+rise*ct,
          top[2]+dz*along+dx*across];
      };
      for(let n=0;n<5;n++){
        const a=n*Math.PI*2/5;
        batch.quad(flower,top,petal(a+.63,r*.78,.015),petal(a,r,.020),petal(a-.63,r*.78,.015));
      }
      batch.triangle(pollen,petal(0,.009,.005),petal(4.18,.009,.005),petal(2.09,.009,.005));
    }
  }
}

// At the aisle side of the photographed flower shop, narrow blond-wood
// trestles step down toward the floor. Keep the display behind the counter line.
function floristShelves(batch,face,left,right,timber,finishes) {
  const buckets=[];
  for(const [offset,width,level,d,colours] of [[.57,2.04,.57,-.43,[1,3,1]],[1.67,1.73,1.00,-.89,[2,0,4]],
    [3.94,1.43,.76,-.48,[1,1,2]],[4.56,1.19,1.13,-1.03,[2,3,0]]]){
    const x=left+offset, end=Math.min(x+width,right-.15);
    face.box(timber,x,end,level-.039,level,d-.21,d+.21);
    for(const leg of [x+.065,end-.065]){
      for(const side of [-.16,.16])
        face.box(timber,leg-.022,leg+.022,.057,level-.035,d+side-.023,d+side+.023);
      face.box(timber,leg-.022,leg+.022,.25,.28,d-.16,d+.16);
    }
    beam(batch,timber,face.point(x+.08,.22,d-.16),face.point(end-.08,level-.05,d-.16),.030);
    for(let k=0;k<3;k++)buckets.push([x+(end-x)*(k+.5)/3,d,level,colours[k]]);
  }
  flowerBuckets(batch,face,finishes,buckets);
}

function floristWheels(batch,cart,iron,wood) {
  const axle=.70, height=.493, wheelRadius=.439;
  for(const side of [-1,1]){
    const d=side*.45;
    const circle=(a,r,depth)=>cart.point(axle+r*Math.cos(a),height+r*Math.sin(a),depth);
    for(let i=0;i<36;i++){
      const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
      batch.quad(iron,circle(a,wheelRadius,d-.018),circle(b,wheelRadius,d-.018),
        circle(b,wheelRadius,d+.018),circle(a,wheelRadius,d+.018));
      for(const f of [d-.019,d+.019]){
        batch.quad(wood,circle(a,wheelRadius-.004,f),circle(b,wheelRadius-.004,f),
          circle(b,wheelRadius-.035,f),circle(a,wheelRadius-.035,f));
      }
      if(i%3===0){
        beam(batch,wood,circle(a,.033,d),circle(a+.047,wheelRadius-.032,d),.024);
      }
    }
    beam(batch,iron,cart.point(axle,height,d-.041),cart.point(axle,height,d+.041),.077);
    beam(batch,iron,cart.point(axle,height,d),cart.point(axle-.15,.80,d),.027);
    const caster=-.79;
    for(const offset of [-.065,.065]){
      beam(batch,iron,cart.point(caster+offset,.75,d),cart.point(caster+offset*.3,.119,d),.018);
    }
    for(let j=0;j<14;j++){
      const a=j*Math.PI/7,b=(j+1)*Math.PI/7;
      const wheel=t=>cart.point(caster+.061*Math.cos(t),.119+.061*Math.sin(t),d);
      batch.triangle(iron,cart.point(caster,.119,d),wheel(a),wheel(b));
    }
  }
}

// Looking along the nave, each full bay has a swept iron knee against the
// cream pier. The seat and section are scaled from the renovation photograph.
function arcadeKnees(parent,point,pitch,steel) {
  const [start,,front,back]=marketBounds;
  const path=new THREE.CubicBezierCurve(
    new THREE.Vector2(.105,7.44),new THREE.Vector2(.12,11.94),
    new THREE.Vector2(2.26,15.25),new THREE.Vector2((back-front)/2+galleryDepth,15.25));
  // Across the flange and through the web, in metres.
  const profile=[[-.067,-.091],[.067,-.091],[.067,-.079],[.009,-.079],
    [.009,.079],[.067,.079],[.067,.091],[-.067,.091],[-.067,.079],
    [-.009,.079],[-.009,-.079],[-.067,-.079]];
  const vertices=[];
  const ring=t=>{
    const p=path.getPoint(t),d=path.getTangent(t);
    return profile.map(([x,n])=>[x,p.y-n*d.x,p.x+n*d.y]);
  };
  let previous=ring(0);
  for(let i=1;i<=18;i++){
    const current=ring(i/18);
    for(let j=0;j<profile.length;j++){
      const k=(j+1)%profile.length;
      vertices.push(...previous[j],...current[j],...current[k],
        ...previous[j],...current[k],...previous[k]);
    }
    previous=current;
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();
  const count=25*2,mat=steel.clone();
  mat.side=THREE.DoubleSide;mat.color.set('#6d6254');mat.roughness=.57;
  mat.emissive.set('#645c52');mat.emissiveIntensity=.27;
  const ribs=new THREE.InstancedMesh(geo,mat,count);
  const shoes=new THREE.InstancedMesh(new THREE.BoxGeometry(.23,.56,.125),mat,count);
  ribs.name='Marketplace curved iron roof supports';
  shoes.name='Marketplace roof support seats';
  let n=0;
  for(const [wall,sign] of [[front-galleryDepth,1],[back+galleryDepth,-1]]){
    for(let i=1;i<=25;i++){
      const u=start+i*pitch,[x,z]=point(u,wall),[vx,vz]=point(u,wall+sign);
      const inward=new THREE.Vector3(vx-x,0,vz-z).normalize();
      const pose=new THREE.Matrix4().makeBasis(new THREE.Vector3(inward.z,0,-inward.x),
        new THREE.Vector3(0,1,0),inward);
      ribs.setMatrixAt(n,pose.setPosition(x,0,z));
      shoes.setMatrixAt(n,pose.setPosition(x+.056*inward.x,7.44,z+.056*inward.z));
      n++;
    }
  }
  ribs.computeBoundingSphere();shoes.computeBoundingSphere();parent.add(ribs,shoes);
}

export function buildMarketplace(batch,ground,wall,solid,point,rect,parent,floor) {
  const [start,end,front,back]=marketBounds, mid=(front+back)/2;
  const flowers=flowerFinishes(solid),trestle=solid('#c9a16a');
  trestle.emissive.set('#70512e');trestle.emissiveIntensity=.42;
  const tile=marketFinish(solid,true),base=solid('#80694f');
  const steel=solid('#454542'),sash=solid('#747672'),glass=solid('#99a8ac',.4);
  const soffit=solid('#e7d7bd'),shop=solid('#61584e'),wood=solid('#a27b55');
  const bridge=solid('#c5baaa');
  const railGlass=new THREE.MeshStandardMaterial({color:'#d2cebd',metalness:.10,roughness:.19,
    emissive:'#c8baa5',emissiveIntensity:.36,transparent:true,opacity:.28,
    depthWrite:false,side:THREE.DoubleSide});
  railGlass.forceSinglePass=true;
  const galleryWall=solid('#e0d6c7'),bronze=solid('#82745f',.34);
  galleryWall.emissive.set('#9d9385');galleryWall.emissiveIntensity=.42;
  bronze.emissive.set('#52483d');bronze.emissiveIntensity=.30;
  const skylight=solid('#c8d9df');skylight.emissive.set('#e8f0ee');skylight.emissiveIntensity=.92;
  const pane=solid('#a68d69',.24);
  pane.onBeforeCompile=shader=>{
    const origin=point(0,0), across=point(0,1);
    shader.uniforms.naveNormal={value:new THREE.Vector2(across[0]-origin[0],across[1]-origin[1])};
    shader.vertexShader='varying vec3 transomPosition;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n transomPosition=(modelMatrix*vec4(position,1.)).xyz;');
    shader.fragmentShader='uniform vec2 naveNormal; varying vec3 transomPosition;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`vec3 ray=normalize(transomPosition-cameraPosition);
      float opposite=transomPosition.y+7.7*ray.y/max(.16,abs(dot(ray.xz,naveNormal)));
      float cornice=smoothstep(4.7,5.2,opposite)*(1.-smoothstep(5.4,6.0,opposite));
      outgoingLight+=vec3(.11,.092,.066)*(.3+cornice);
      #include <opaque_fragment>`);
  };
  const transom={frame:solid('#514238',.45),pane,mortar:solid('#b6aa95'),
    brick:['#ddcfb2','#e5d6b9','#dfcdb0','#e9dbc0'].map(col=>solid(col)),liner:soffit};
  for (const mat of [...transom.brick,transom.mortar]) {
    mat.emissive.copy(mat.color);
    mat.emissiveIntensity=.35;
  }
  const bakeryGlass=solid('#cfb28c',.22);
  bakeryGlass.transparent=true;bakeryGlass.opacity=.22;bakeryGlass.depthWrite=false;
  const stockedBack=solid('#8b7059'), light=solid('#f7dda4');
  light.emissive.set('#ffe2a5');light.emissiveIntensity=1.45;
  const stock=['#d6a66c','#93604a','#e3c395','#8b9980','#b8ae91'].map(c=>solid(c));
  const slab=(mat,a,b,c,d,y)=>batch.floor(mat,rect(a,b,c,d),y);
  ground.floor(naveStone(floor,point),rect(start-.2,end+.2,front,back),.055);
  for(const [a,b] of [[front-1.76,front],[back,back+1.76]]) slab(floor,start,end,a,b,.05);

  const pitch=(end-start)/26, roofStart=start+.52;
  const galleryTile=solid('#e7e5df',.59);
  const mosaic=new THREE.TextureLoader().load(new URL('./textures/ferry-gallery-mosaic.webp',import.meta.url).href);
  mosaic.colorSpace=THREE.SRGBColorSpace;
  mosaic.wrapS=mosaic.wrapT=THREE.RepeatWrapping;
  mosaic.repeat.setScalar(1.2);mosaic.anisotropy=8;
  galleryTile.map=mosaic;galleryTile.userData.groundTiling=true;
  const doorOak=solid('#c4a073'),officePane=solid('#829593',.33);
  const grilleFrames=[];
  const spring=8.65, grilleSill=7.55, radius=(pitch-.54)/2-.25;
  for(const sign of [-1,1]) {
    const v=sign>0?back:front;
    const wallFace=wall(point(0,v),point(sign,v));
    const upperV=v+sign*galleryDepth;
    const upper=wall(point(0,upperV),point(sign,upperV));
    slab(galleryTile,roofStart,end,Math.min(v,upperV)-.025,Math.max(v,upperV)+.025,5.172);
    const openings=sidePassages.map(p=>sign>0?p.mouth:[-p.west[1],-p.west[0]]).sort((a,b)=>a[0]-b[0]);
    for(let j=0;j<26;j++){
      // Stop the terminal bays just inside the north masonry face.
      // The two galleries run in opposite directions.
      const a=start+j*pitch+(sign>0 && j===0 ? .12 : 0);
      const b=start+(j+1)*pitch-(sign<0 && j===25 ? .12 : 0),u=(a+b)/2;
      // Brick segmental arches frame recessed counters. Leave the two central
      // storefronts open for the clock-tower entrance and the bay passage.
      const spans=outsideOpenings(a,b,openings);
      if(spans.length!==1 || spans[0][0]!==a || spans[0][1]!==b){
        for(const [l,r] of spans){
          wallFace.box(tile,l,r,3.05,3.78,-.42,0);
          wallFace.box(sash,l,r,.05,3.05,-.16,-.10);
          if(r-l>.3)wallFace.panel(glass,l+.085,r-.085,.38,2.96,-.085);
        }
        wallFace.box(tile,a,b,3.78,5.1,-.42,0);
      }else if(Math.abs(u)>4.5) {
        wallFace.box(tile,a,a+.40,0,5.1,-.42,0);
        wallFace.box(base,a,a+.40,.05,.41,-.43,.035);
        const left=a+.4,span=b-left;
        const arch=t=>3.06+1.02*Math.sin(Math.PI*t);
        for(let k=0;k<12;k++){
          const l=k/12,r=(k+1)/12,x=left+span*l,z=left+span*r;
          batch.quad(tile,wallFace.point(x,arch(l),0),wallFace.point(z,arch(r),0),
            wallFace.point(z,5.1,0),wallFace.point(x,5.1,0));
        }
        const floristBay=sign<0 && left<19.5 && b>19.5;
        const bakeryBay=sign===1 && left<-26 && b>-26;
        if(!bakeryBay)wallFace.box(floristBay?flowers.leaves:stockedBack,left,b,.055,4.8,-1.75,-1.69);
        wallFace.box(shop,a,left,.055,4.6,-1.74,-.37);
        if(!bakeryBay)wallFace.box(soffit,left,b,3.01,3.09,-1.74,-.24);
        wallFace.box(light,left+.45,b-.45,2.99,3.015,-1.13,-1.05);
        shopTransom(batch,wallFace,left,b,bakeryBay?{...transom,pane:bakeryGlass}:transom);
        if(bakeryBay)buildBakery(batch,parent,wallFace,left,b,solid,steel,light);
        else if(floristBay) floristShelves(batch,wallFace,left,b,trestle,flowers);
        else {
          wallFace.box(wood,left+.18,b-.18,.055,.91,-.66,-.17);
          wallFace.box(base,left+.12,b-.12,.90,1.00,-.71,-.11);
        }
        // The light square lattice can be seen through the ends of the cart.
        // Width and pitch are scaled to the cart; both panels sit inside the shop.
        if(sign<0 && left<24.5 && b>24.5){
          for(const x of [left+.28,left+3.03]){
            const width=1.12,step=width/8,y=.33,top=y+14*step;
            for(let i=0;i<=8;i++)
              wallFace.panel(soffit,x+i*step-.012,x+i*step+.012,y,top,-.23);
            for(let i=0;i<=14;i++)
              wallFace.panel(soffit,x-.012,x+width+.012,y+i*step-.012,y+i*step+.012,-.225);
          }
        }
        if(floristBay){
          for(const x of [left+.12,left+span*.45,b-.15])
            wallFace.box(wood,x,x+.055,.075,2.92,-1.65,-1.48);
        }
        if(!bakeryBay)for(const y of [1.55,2.26])wallFace.box(wood,left+.12,b-.12,y,y+.07,-1.66,-1.24);
        for(let k=0;!bakeryBay && k<16;k++){
          const pos=left+.35+(k%8)*span/8, y=k<8?1.62:2.33,mat=stock[(j+Math.floor(k/3))%stock.length];
          if(floristBay){
            // Terracotta vessels grouped on the dark shelves in the renovation photograph.
            const [x,,z]=wallFace.point(pos,y,-1.45);
            const h=.14+.055*(k%3),r=.10+.02*(k%2);
            turned(batch,stock[k%2],x,z,[[y,r*.64],[y+h-.028,r],[y+h-.028,r+.012],
              [y+h,r+.012],[y+h,r-.01],[y+h-.045,r-.018]],12);
          }else if(j%3===0){
            const [x,,z]=wallFace.point(pos,y,-1.45);
            turned(batch,mat,x,z,[[y,.105],[y+.20,.105],[y+.24,.065],[y+.29,.06],[y+.29,0]],8);
          }else wallFace.box(mat,pos,pos+.28+(k%3)*.05,y,y+.19+((k+j)%3)*.07,-1.56,-1.32);
        }
        for(let k=0;!floristBay && !bakeryBay && k<3;k++){
          const x=left+.83+k*span*.28,mat=stock[(j+k)%stock.length];
          wallFace.box(wood,x-.43,x+.43,1,1.085,-.62,-.17);
          for(let n=0;n<3;n++){
            const [px,,pz]=wallFace.point(x-.25+n*.24,1.085,-.40);
            const h=(j%3===1?.076:.17)+.015*n;
            turned(batch,mat,px,pz,[[1.085,.09],[1.085+h,.105],[1.11+h,.065],[1.12+h,0]],8);
          }
        }
      }
      // Upper arcade and iron grilles, seen through second-floor cutouts.
      upper.box(galleryWall,a,b,5.1,7.63,-.30,-.06);
      upper.box(soffit,a,a+.34,5.17,7.62,-.065,.095);
      // Paired timber door leaves, narrow lights and a solid transom under each arch.
      const doorCentre=u+.18,doorWidth=1.16;
      upper.panel(doorOak,doorCentre-doorWidth/2,doorCentre+doorWidth/2,5.174,7.36,-.035);
      for(const side of [-1,1]){
        const at=doorCentre+side*.284;
        upper.panel(officePane,at-.184,at+.184,5.53,6.99,-.019);
        upper.panel(soffit,at-.182,at+.182,6.78,6.80,-.012);
        upper.box(bronze,doorCentre+side*.06-.012,doorCentre+side*.06+.012,5.99,6.17,-.006,.029);
      }
      upper.panel(base,doorCentre-.009,doorCentre+.009,5.174,7.08,-.015);
      upper.panel(base,doorCentre-.56,doorCentre+.56,7.08,7.10,-.014);
      wallFace.box(steel,a,b,4.96,5.10,-.10,.01);
      wallFace.box(soffit,a,b,5.06,5.17,-galleryDepth,.15);
      upper.box(base,a,b,7.39,7.48,-.05,.15);
      upper.box(tile,a,a+.54,7.48,12.8,-.58,0);
      const left=a+.54,center=(left+b)/2,rad=radius;
      upper.panel(glass,left,b,7.48,12.75,-.16);
      for(let k=0;k<20;k++){
        const crown=t=>upper.point(center+rad*Math.cos(t),spring+rad*Math.sin(t),0);
        const l=k*Math.PI/20,r=(k+1)*Math.PI/20,L=crown(l),R=crown(r);
        batch.quad(tile,L,R,[R[0],12.82,R[2]],[L[0],12.82,L[2]]);
      }
      const grilleFrame=new THREE.Matrix4().makeRotationY(-Math.atan2(upper.tz,upper.tx));
      const anchor=upper.point(center,(spring+rad+grilleSill)/2,-.064);
      grilleFrame.setPosition(...anchor);
      grilleFrames.push(grilleFrame);
      // Daylight from the small high-level lights outlines the ironwork.
      for(let k=0;k<4;k++){
        const x=a+.55+k*(pitch-.72)/4,ww=(pitch-.72)/4-.17;
        upper.panel(soffit,x,x+ww,12.08,12.75,.014);
        upper.panel(skylight,x+.048,x+ww-.048,12.14,12.69,.018);
        upper.panel(sash,x+ww*.5-.016,x+ww*.5+.016,12.14,12.69,.021);
        const l=a+.02+k*pitch/4,r=a+(k+1)*pitch/4-.02;
        wallFace.panel(railGlass,l,r,5.23,6.19,.125);
        wallFace.box(bronze,l-.022,l+.009,5.18,6.24,.104,.155);
      }
      wallFace.box(bronze,a,b,6.20,6.25,.100,.165);
      upper.box(soffit,a,b,7.44,7.54,-.18,.13);
    }
  }
  // Interior face at the north termination. The 2026 mezzanine view shows
  // a divided fanlight beyond the bridges; its height and radius are estimates.
  // Keep the lining behind the recessed exterior fanlight and its jambs.
  const northEnd=wall(point(roofStart,front-galleryDepth),point(roofStart,back+galleryDepth));
  const centre=northEnd.length/2,fanSill=9.04,fanRadius=2.4;
  northEnd.panel(galleryWall,0,northEnd.length,4.64,14.83);
  northEnd.box(soffit,0,northEnd.length,fanSill-.14,fanSill,-.01,.10);
  const hub=northEnd.point(centre,fanSill,.031);
  const arc=(angle,r,d)=>northEnd.point(centre+r*Math.cos(angle),fanSill+r*Math.sin(angle),d);
  for(let k=0;k<36;k++){
    const a=k*Math.PI/36,b=(k+1)*Math.PI/36;
    batch.triangle(skylight,hub,arc(a,fanRadius,.031),arc(b,fanRadius,.031));
    batch.quad(soffit,arc(a,fanRadius,.05),arc(b,fanRadius,.05),arc(b,fanRadius+.18,.05),arc(a,fanRadius+.18,.05));
    beam(batch,sash,arc(a,.70,.053),arc(b,.70,.053),.044);
    if(k%6===0)beam(batch,sash,arc(a,.70,.055),arc(a,fanRadius,.055),.062);
  }
  arcadeKnees(parent,point,pitch,steel);
  const grilles=new THREE.InstancedMesh(
    new THREE.PlaneGeometry(2*radius,spring+radius-grilleSill),naveGrille(),grilleFrames.length);
  grilles.name='Marketplace arched lattice windows';
  grilleFrames.forEach((frame,index)=>grilles.setMatrixAt(index,frame));
  grilles.computeBoundingSphere();
  parent.add(grilles);
  const vertex=(u,v,y)=>{const [x,z]=point(u,v);return [x,y,z]};
  const truss=solid('#716758',.62);
  truss.emissive.set('#665d51');truss.emissiveIntensity=.38;
  const member=(u,v,y,t,w,h,r)=>steelMember(batch,truss,vertex(u,v,y),vertex(t,w,h),r);
  // Narrow clear lights between cream roof boards in the renovation view.
  // All purlins and glazing bars join the existing static nave batch.
  const glazingBar=solid('#9c9c96',.54), ceilingRib=solid('#a99883');
  glazingBar.emissive.set('#6c6e68');
  const roofLining=soffit.clone();
  roofLining.emissive.set('#b9a589');
  roofLining.onBeforeCompile=shader=>{
    const origin=point(0,0),end=point(1,0);
    shader.uniforms.boardAxis={value:new THREE.Vector2(end[0]-origin[0],end[1]-origin[1])};
    shader.vertexShader='uniform vec2 boardAxis; varying float boardU, clerestoryLight;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n boardU=dot(position.xz,boardAxis); clerestoryLight=smoothstep(12.72,15.02,position.y);');
    shader.fragmentShader='varying float boardU, clerestoryLight;\n'+shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      float course=boardU/.145;
      float aa=max(.001,fwidth(course));
      float seam=(1.-smoothstep(.005,.005+aa,abs(fract(course+.5)-.5)))*min(1.,.036/aa);
      float boards=1.-.17*seam+.017*cos(2.3*floor(course));
      diffuseColor.rgb*=boards;
      totalEmissiveRadiance*=mix(.52,1.0,clerestoryLight)*boards;`);
  };
  const clearBay=skylight.clone();
  clearBay.color.set('#c0cdda');clearBay.emissive.set('#d8e5ed');
  for(const side of [-1,1]){
    const eave=mid+side*((back-front)/2+galleryDepth),edge=mid+side*1.63;
    batch.quad(roofLining,vertex(roofStart,eave,12.72),vertex(end,eave,12.72),
      vertex(end,edge,15.02),vertex(roofStart,edge,15.02));
    for(let i=0;i<52;i++){
      const u=Math.max(roofStart,start+i*pitch/2),next=start+(i+1)*pitch/2;
      const glass=(i%7===3||i%11===0)?clearBay:skylight;
      batch.quad(glass,vertex(u,edge,15.02),vertex(next,edge,15.02),
        vertex(next,mid,15.88),vertex(u,mid,15.88));
      member(u,eave,12.65,u,mid,15.82,.055);
      member(u,eave,12.60,next,edge,14.91,.038);
      member(next,eave,12.60,u,edge,14.91,.038);
      for(let j=0;j<5;j++){
        const x=u+j*(next-u)/5;
        steelMember(batch,glazingBar,vertex(x,edge,14.99),vertex(x,mid,15.85),.034);
      }
    }
    for(let j=1;j<=3;j++){
      const r=j/4,v=eave+(edge-eave)*r,y=12.72+(15.02-12.72)*r-.054;
      steelMember(batch,ceilingRib,vertex(roofStart,v,y),vertex(end,v,y),.034);
    }
    member(roofStart,edge,14.91,end,edge,14.91,.062);
  }
  steelMember(batch,glazingBar,vertex(roofStart,mid,15.81),vertex(end,mid,15.81),.044);
  // The arch carries the pitched lights on short crown hangers. The open
  // centre is visible from the crossbridge and along the ground-floor aisle.
  for(let j=1;j<26;j++){
    const u=start+j*pitch;
    beam(batch,steel,vertex(u,mid,15.26),vertex(u,mid,15.84),.078);
    for(const side of [-1,1]){
      member(u,mid+side*1.42,15.02,u,mid,15.76,.043);
      const v=mid+side*2.82;
      const [x,,z]=vertex(u,v,0);
      turned(batch,steel,x,z,[[13.89,.082],[14.03,.11],[14.17,.080]],10);
      turned(batch,light,x,z,[[13.88,0],[13.88,.074]],10);
      beam(batch,steel,vertex(u,v,14.16),vertex(u,v,14.43),.032);
    }
  }
  // Retained mosaic floor sections span the aisle between the daylight wells.
  for(const [u,half] of [[-64,1.18],[-34,1.28],[0,4.4],[34,1.28],[64,1.18]]){
    const cross=wall(point(u,front),point(u,back));
    cross.box(bridge,0,cross.length,4.72,5.16,-half,half);
    slab(galleryTile,u-half,u+half,front,back,5.172);
    for(const side of [-1,1]){
      const d=side*half,edge=d+side*.018;
      // The dark fascia sits between a pale lower lip and a narrow deck edge.
      cross.box(steel,0,cross.length,4.81,5.075,edge-.022,edge+.022);
      cross.box(soffit,0,cross.length,4.72,4.77,edge-.034,edge+.034);
      cross.box(sash,0,cross.length,5.10,5.16,edge-.035,edge+.035);
      cross.box(sash,0,cross.length,6.07,6.115,d-.031,d+.031);
      const panels=Math.ceil(cross.length/1.18);
      for(let i=0;i<=panels;i++){
        const q=.045+(cross.length-.09)*i/panels;
        cross.box(steel,q-.022,q+.022,5.16,6.09,d-.022,d+.022);
        cross.box(sash,q-.045,q+.045,5.16,5.20,d-.034,d+.034);
      }
      for(const y of [5.36,5.56,5.76,5.96])
        cross.box(sash,0,cross.length,y-.007,y+.007,d-.008,d+.008);
    }
  }
  const canvas=solid('#8a493f'),rim=solid('#806344');
  const canopy=solid('#dfc9b7');
  canopy.emissive.set('#83756b');
  for(const [u,v] of displayCarts){
    const florist=u===displayCarts[0][0];
    const cart=wall(point(u,v),point(u+1,v));
    cart.box(florist?steel:wood,-1.07,1.07,florist?.80:.68,1.05,-.42,.42);
    cart.box(base,-1.12,1.12,1.02,1.09,-.46,.46);
    if(florist) floristWheels(batch,cart,steel,rim);
    else for(const x of [-.8,.8]){
      cart.box(steel,x-.025,x+.025,.38,.42,-.475,.475);
      for(const d of [-.36,.36]){
        beam(batch,steel,cart.point(x,.40,d),cart.point(x-.15,.69,d),.025);
        beam(batch,steel,cart.point(x,.40,d),cart.point(x+.15,.69,d),.025);
      }
    }
    for(const x of [-.8,.8])for(const d of [-.45,.45]){
      const circle=(a,r)=>cart.point(x+r*Math.cos(a),.40+r*Math.sin(a),d);
      if(!florist)for(let i=0;i<16;i++){
        const a=i*Math.PI/8,b=(i+1)*Math.PI/8;
        batch.quad(rim,circle(a,.345),circle(b,.345),circle(b,.31),circle(a,.31));
        batch.triangle(rim,cart.point(x,.40,d),circle(a,.31),circle(a+.043,.31));
      }
      cart.box(steel,x-.026,x+.026,1.06,2.12,d-.025,d+.025);
    }
    for(const d of [-.6,.6]){
      batch.quad(florist?canopy:canvas,cart.point(-1.23,florist?2.155:2.23,0),cart.point(1.23,florist?2.155:2.23,0),
        cart.point(1.23,2.10,d),cart.point(-1.23,2.10,d));
      cart.panel(canvas,-1.23,1.23,florist?2.06:1.99,2.10,d);
    }
    if(florist){
      const buckets=Array.from({length:9},(_,j)=>[-.83+(j%5)*.39+(j>4?.08:0),
        j<5?.22:-.18,1.09,[0,0,1,2,1,1,3,2,4][j]]);
      flowerBuckets(batch,cart,flowers,buckets);
      continue;
    }
    for(let j=0;j<11;j++){
      const [x,,z]=cart.point(-.88+(j%6)*.32,1.09,j<6?-.19:.18);
      turned(batch,stock[j%3],x,z,[[1.09,.085],[1.16,.125],[1.23,.085],[1.25,0]],10);
    }
  }
  for(const [u,side,text] of merchants){
    const v=side>0?back:front, face=wall(point(u,v),point(u,v-side));
    if(text==='Acme Bread'){
      const jamb=start+Math.ceil((u-start)/pitch)*pitch+.19;
      hangBakerySign(batch,parent,wall(point(jamb,v),point(jamb,v-side)),steel);
      continue;
    }
    face.box(steel,0,1.1,3.89,3.95,-.03,.03);
    face.box(soffit,.12,1.07,3.32,3.84,-.04,.04);
    facadeLettering(parent,face,text,.595,3.57,.045,.87,.26,'#503929');
    const reverse=wall(point(u,v-side*1.19),point(u,v));
    facadeLettering(parent,reverse,text,.595,3.57,.046,.87,.26,'#503929');
  }
}
