import * as THREE from 'three';

// Estimated from the three courses in IMG_0212. Use IMG_0208 only for the
// joint rhythm and finishes: the stitched view bows the entire frontage.
export const apronDepth = 1.80, drainWidth = .075, headerDepth = .19;
export const settWidth = .13;

// One mesh per finish. Keep the texture continuous across the eased edges
// and sink the joints into the stone, above the underlying walk at -3 mm.
function courses(parent, material, field=null) {
  const position = [], uv = [], color = [], indices = [];
  function corner(x,y,z,u,v,light) {
    if (field) {
      // The outer walk is lower than the apron. Fade the first and last
      // courses into their beds, meeting the raised header at its lip.
      const edge=Math.min(field.header ? z-field.start : Infinity,field.curb-z);
      light*=.78+.22*THREE.MathUtils.smoothstep(edge,0,.09);
      if (field.header && z===field.start) y=-.0005;
    }
    position.push(x,y,z);
    uv.push(u,v);
    color.push(light,light,light);
  }
  const joint=field ? -.003 : -.0005, face=field ? -.0013 : .003;
  // Join the last two four-corner rings of an eased paving stone.
  function stitch(t){
    for(let i=0;i<4;i++){
      const a=t-4+i,b=t-4+(i+1)%4;
      indices.push(a,b,b+4,a,b+4,a+4);
    }
  }
  // Wind nested rectangles from the bedding joint to the face. Each
  // loop shares its outer edge with the previous profile segment.
  function slab(x0,x1,z0,z1,u0,u1,v0,v1,profile,cut=null) {
    const first=position.length/3;
    const du=(u1-u0)/(x1-x0),dv=(v1-v0)/(z1-z0);
    function ring(l,r,near,far,y,k) {
      const t=position.length/3;
      for(const [x,z] of [[l,near],[l,far],[r,far],[r,near]])
        corner(x,y,z,u0+(x-x0)*du,v0+(z-z0)*dv,k);
      if(t!==first)stitch(t);
    }
    for(const [d,y,k] of profile)ring(x0+d,x1-d,z0+d,z1-d,y,k);
    if(cut){
      // Leave a genuine opening. Roll the cut edge down into the
      // seal instead of drawing a plate over an unbroken tile.
      const [l,r,a,b]=cut;
      for(const [d,y,k] of [[.009,face,.96],[.005,face-.0006,.78],[.003,joint,.25],[0,joint,.14]])
        ring(l-d,r+d,a-d,b+d,y,k);
    }else{
      const t=position.length/3-4;
      indices.push(t,t+1,t+2,t,t+2,t+3);
    }
  }
  // A narrow mortar bed and a two-stage eased edge on the three
  // courses of limestone. Keep the seven-column inlay pattern fixed.
  function flag(x0,x1,z0,z1,u0,u1,v0,v1,cut) {
    const gap=.0016+.0006*noise();
    const tone=.88+.18*noise();
    const shoulder=gap+.0024+.0012*noise();
    // Turn individual pieces within their own patch of stone so the
    // grain does not repeat across the doorway with the inlay pattern.
    if(noise()<.5)[u0,u1]=[u1,u0];
    if(noise()<.5)[v0,v1]=[v1,v0];
    slab(x0,x1,z0,z1,u0,u1,v0,v1,[
      [0,joint,.24],[gap,joint,.34],[shoulder,face-.0007,.74*tone],
      [shoulder+.002,face,tone]
    ],cut);
  }
  // The close view in IMG_0208 shows splayed sand joints and worn
  // corners. Keep the shared bed rectangular and vary only the face.
  // A fifth point on one corner keeps the near field under 65k vertices.
  let seed=208;
  function noise(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  }
  function sett(x0,x1,z0,z1,u0,u1,v0,v1) {
    const start=position.length/3;
    const width=x1-x0,depth=z1-z0;
    const turn=Math.floor(noise()*4),tone=.91+.13*noise();
    const y=face-.00065*noise();
    const cut=.003+.006*noise();
    // Start at the clipped corner, winding in the same order as slab.
    const point=(i,a,b,h,k)=>{
      const j=(i+turn)%4;
      const x=j<2 ? a : width-a, z=j===0||j===3 ? b : depth-b;
      corner(x0+x,h,z0+z,u0+x/width*(u1-u0),v0+z/depth*(v1-v0),k);
    };
    for(let i=0;i<4;i++)point(i,0,0,joint,.16+.08*noise());
    for(let i=0;i<4;i++){
      const d=.0042+.0024*noise();
      if(i===0){
        const a=turn%2 ? 0 : cut, b=cut-a;
        point(0,d+a,d+b,y,tone);
        point(0,d+b,d+a,y,tone);
      }else point(i,d,d,y,tone);
    }
    // One extra triangle closes the chamfer at the first corner.
    const t=start+4;
    indices.push(start,t+1,t);
    for(let i=0;i<4;i++){
      const a=start+i,b=start+(i+1)%4,c=t+i+1,d=t+(i+2)%5;
      indices.push(a,b,d,a,d,c);
    }
    indices.push(t,t+1,t+2,t,t+2,t+3,t,t+3,t+4);
  }
  // Cut the running bond back to a rectangle around the tree. Fan
  // tapered stones from its four sides to the skirt of the iron grate.
  // The inner edge and the dark bed beneath it tuck under the casting.
  function surround(x,z,half,back,front,round) {
    const path=[];
    const sides=[[-half,back],[-half,front],[half,front],[half,back]];
    for(let i=0;i<4;i++){
      const [a,b]=sides[i],[c,d]=sides[(i+1)%4];
      const count=i%2 ? 14 : 12;
      for(let j=0;j<count;j++){
        const u=a+(c-a)*j/count,v=b+(d-b)*j/count-z;
        const scale=.59/(round ? Math.hypot(u,v) : Math.max(Math.abs(u),Math.abs(v)));
        path.push([u,v,u*scale,v*scale]);
      }
    }
    const center=position.length/3;
    corner(x,joint,z,0,0,.12);
    for(let i=0;i<path.length;i++){
      const a=path[i],b=path[(i+1)%path.length];
      const base=position.length/3;
      const tone=1.06+.12*noise();
      // Use just the face of one atlas stone per wedge. The darker
      // shoulder meets the adjacent wedge at the shared mortar bed.
      const row=i%12,u=(i%6+(row%2)*.5)*.2,v=1.2-row*.1;
      for(const [inset,h,k] of [[0,joint,.19],[.003,face-.0008,.6],[.006,face,tone]]){
        const t=position.length/3;
        for(const [side,inside] of [[0,0],[1,0],[1,1],[0,1]]){
          const j=inside*2;
          const along=inset/Math.hypot(b[j]-a[j],b[j+1]-a[j+1]);
          const s=side ? 1-along : along;
          const at=n=>a[n]+s*(b[n]-a[n]);
          const across=inset/Math.hypot(at(2)-at(0),at(3)-at(1));
          const f=inside ? 1-across : across;
          corner(x+THREE.MathUtils.lerp(at(0),at(2),f),h,z+THREE.MathUtils.lerp(at(1),at(3),f),
            u+.01+.18*f,v-.005-.09*s,k);
        }
        if(t>base)stitch(t);
      }
      indices.push(base+3,base+2,center,base+8,base+9,base+10,base+8,base+10,base+11);
    }
  }
  function finish() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    material.vertexColors=true;
    const mesh = new THREE.Mesh(geometry,material);
    mesh.name=material.name;
    mesh.receiveShadow=true;
    parent.add(mesh);
    return geometry;
  }
  return {slab,flag,sett,surround,finish};
}

// Bake contact at the brick returns and the edge of the channel once.
// A second UV set keeps this falloff independent of the repeating inlays.
function apronContact(geometry,left,right,front,piers,doors) {
  const canvas=document.createElement('canvas');
  canvas.width=3072;
  canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/(right-left),canvas.height/apronDepth);
  ctx.translate(-left,0);
  ctx.fillStyle='white';
  ctx.fillRect(left,0,right-left,apronDepth);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  function shade(points,width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    // Broad bounce falloff and a narrow contact line at the mortar bed.
    for (const [scale,alpha] of [[1,.07],[.70,.10],[.47,.14],[.30,.17],[.18,.24],[.091,.46]]) {
      ctx.strokeStyle='rgba(0,0,0,'+alpha+')';
      ctx.lineWidth=width*scale;
      ctx.stroke();
    }
  }
  // Follow the brick all the way back to the glass on both exposed ends.
  for (const path of piers) {
    const outline=[[path[0][0],0],...path,[path.at(-1)[0],0]];
    shade(outline,.58);
    shade(outline,.084);
  }
  // The end piers are centred on the limits of the tiled apron.
  // Follow their exposed half-width and the return to the shop glass.
  for(const [x,dx] of [[left,.63],[right,-.63]])
    shade([[x,.64],[x+dx,.64],[x+dx,0]],.52);
  // The fixed glazing sits on a slimmer shoe than the metal sill.
  shade([[left,.048],[right,.048]],.28);
  shade([[doors.x0,.09],[doors.x1,.09]],.16);
  shade([[left,apronDepth],[right,apronDepth]],.15);
  const position=geometry.getAttribute('position'), uv=[];
  for (let i=0;i<position.count;i++) {
    uv.push((position.getX(i)-left)/(right-left),1-(position.getZ(i)-front)/apronDepth);
  }
  geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(uv,2));
  const map=new THREE.CanvasTexture(canvas);
  map.channel=1;
  map.anisotropy=4;
  return map;
}

// One half-metre panel, repeated along the straight channel. Dimensions
// follow the first 360 x 54 section of the existing three-panel grate map.
// The dark slot beds stay above the underlying walk and below the rails.
function channelPanels(parent,grate,left,right,channel) {
  const count=Math.round((right-left)/.5), pitch=(right-left)/count;
  const pos=[],uv=[],colors=[],index=[];
  function quad(a,b,c,d) {
    const i=pos.length/3;
    for (const [x,z,y,k] of [a,b,c,d]) {
      pos.push(x*pitch/360,y,z*drainWidth/54);
      uv.push(x/1080,1-z/54);
      colors.push(k,k,k);
    }
    index.push(i,i+1,i+2,i,i+2,i+3);
  }
  const top=.003, bed=-.0024;
  function bar(x0,x1,y0,y1,k0,k1) {
    quad([x0,12,y0,k0],[x0,48,y0,k0],[x1,48,y1,k1],[x1,12,y1,k1]);
  }
  // Shoulders, retaining angles and the continuous contact under each lip.
  const profile=[[0,.001,.42],[1,top,1.08],[3,top,1],[4,.002,.72],
    [12,.002,.88],[12,bed,.22],[48,bed,.22],[48,.002,.85],
    [51,.002,.78],[52,top,1.12],[53,top,1],[54,.001,.4]];
  for(let i=1;i<profile.length;i++){
    if(profile[i-1][0]===12 && profile[i][0]===48)continue;
    const a=profile[i-1], b=profile[i];
    quad([0,...a],[0,...b],[360,...b],[360,...a]);
  }
  bar(0,5,.002,.002,.5,1);
  for(let slot=0;slot<39;slot++){
    const x=5+slot*9;
    bar(x,x+3.9,.002,.002,1.24,1);
    bar(x+3.9,x+4.4,.002,bed,.72,.23);
    bar(x+4.4,x+8.5,bed,bed,.32,.32);
    bar(x+8.5,x+9,bed,.002,.23,.85);
  }
  bar(356,360,.002,.002,1,.5);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const iron=grate.clone();
  iron.vertexColors=true;
  iron.bumpMap=null;
  const panels=new THREE.InstancedMesh(geo,iron,count);
  panels.name='Spear slotted channel';
  panels.receiveShadow=true;
  const transform=new THREE.Matrix4();
  for(let i=0;i<count;i++)panels.setMatrixAt(i,transform.makeTranslation(left+i*pitch,0,channel));

  // Keep the same panel spacing when the slots become subpixel.
  const far=new THREE.Group();
  const drain=courses(far,grate);
  for(let i=0;i<count;i++)drain.slab(left+i*pitch,left+(i+1)*pitch,
    channel,channel+drainWidth,i/3,(i+1)/3,1,0,[[0,-.0005,.22],[.004,.003,1]]);
  drain.finish();
  const lod=new THREE.LOD();
  lod.position.set((left+right)/2,0,channel+drainWidth/2);
  for(const mesh of [panels,far])mesh.position.copy(lod.position).negate();
  lod.addLevel(panels,0);
  lod.addLevel(far,15,.12);
  parent.add(lod);
}

// Retain the existing daylight and tree shade. Bring out the flamed
// aggregate against a softer mip of the same stone, so the grain fades
// naturally at distance. Measure contact in metres from the steel lip.
function graniteFinish(material,lighting,border) {
  material.onBeforeCompile=shader=>{
    lighting(shader);
    shader.uniforms.spearLip={value:border};
    shader.fragmentShader='uniform float spearLip;\n'+shader.fragmentShader.replace(
      '#include <map_fragment>',`
        #include <map_fragment>
        vec3 average=diffuse*texture2D(map,vMapUv,1.5).rgb;
        vec3 grain=clamp(diffuseColor.rgb-average,vec3(-.13),vec3(.13));
        diffuseColor.rgb=max(vec3(.0),diffuseColor.rgb+1.05*grain);
        diffuseColor.rgb*=mix(.42,1.,smoothstep(.0,.052,settPosition.y-spearLip));
      `);
  };
}

export function spearPaving(parent, {left,right,front,doors,piers,stone,grate,header,socket}) {
  const channel = front+apronDepth, border = channel+drainWidth;
  const center=(doors.x0+doors.x1)/2, tileWidth=(doors.x1-doors.x0)/12;
  const limestone = courses(parent,stone);
  const {x:cx,z:cz,width,depth}=socket;
  const opening=[cx-width/2,cx+width/2,cz-depth/2,cz+depth/2];
  // Clip the end tiles to the piers. The seven-column texture starts on
  // the door centreline, except for two plain tiles below the fern bowl.
  const first = Math.floor((left-center)/tileWidth);
  const end = Math.ceil((right-center)/tileWidth);
  for (let col=first;col<end;col++) {
    const x=center+col*tileWidth;
    const x0=Math.max(left,x), x1=Math.min(right,x+tileWidth);
    if (x1-x0<.001) continue;
    const origin=col===11 || col===12 ? center+11*tileWidth : center;
    for (let row=0;row<3;row++) {
      const z=front+row*apronDepth/3;
      const cut=cx>=x0&&cx<x1&&cz>=z&&cz<z+apronDepth/3;
      limestone.flag(x0,x1,z,z+apronDepth/3,(x0-origin)/(7*tileWidth),(x1-origin)/(7*tileWidth),
        1-row/3,1-(row+1)/3,cut?opening:null);
    }
  }
  stone.aoMap=apronContact(limestone.finish(),left,right,front,piers,doors);

  // Fold the metal rim and inset the cover at the painted 12 and 19 px
  // boundaries of the 128 px socket map. Stay inside the paving profile.
  const lid=courses(parent,socket.material);
  lid.slab(...opening,0,1,1,0,[
    [0,-.0005,.26],[.002,.0028,1.12],[width*12/128,.0028,.98],
    [width*15/128,-.0018,.36],[width*19/128,-.0018,.44],[width*21/128,.0004,.94]
  ]);
  lid.finish();

  // The contact map also attenuates the direct fill under the canopy.
  stone.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',
      `#include <aomap_fragment>
       #ifdef USE_AOMAP
         reflectedLight.directDiffuse*=mix(1.,ambientOcclusion,.82);
       #endif`);
  };
  channelPanels(parent,grate,left,right,channel);

  // One end-on course of granite setts. Spread the remainder evenly so
  // both ends have a full stone and the long outer joint stays straight.
  graniteFinish(header,header.onBeforeCompile,border);
  const granite=courses(parent,header);
  const count=Math.round((right-left)/settWidth), step=(right-left)/count;
  for (let i=0;i<count;i++) {
    granite.sett(left+i*step,left+(i+1)*step,border,border+headerDepth,
      (i+.05)/12,(i+.95)/12,.98,.02);
  }
  granite.finish();
}

// Match the existing 130 x 100 mm running bond. The estimated 4–7 mm
// bevels meet at bed level. Faces stay below curb grade.
export function spearSetts(parent, granite, left, right, start, curb, strip=null) {
  const material=granite.clone();
  graniteFinish(material,granite.onBeforeCompile,start-headerDepth);
  material.name=strip ? 'Spear tree bay paving' : 'Spear running bond';
  material.bumpScale=.0018;
  material.color.set('#faf8f5');
  const close=new THREE.Group();
  const field=courses(close,material,{start,curb,header:!strip});
  const depth=.10;
  // One 6.5 m tree interval spans exactly 50 stones. Keep the two
  // short end cuts out of the staggered joints at the well surrounds.
  const wells=strip?.wells ?? [];
  const origin=wells[0] ?? left;
  const half=7*settWidth, back=start+23*depth;
  for(const x of wells)field.surround(x,strip.z,half,back,curb,x<=strip.east);
  let seed=212;
  for (let row=0;row*depth<curb-start;row++) {
    const z=start+row*depth, end=Math.min(curb,z+depth);
    const offset=row%2 ? -.5 : 0;
    const first=Math.floor((left-origin)/settWidth-offset)+offset;
    for (let col=first;origin+col*settWidth<right;col++) {
      const x=origin+col*settWidth;
      let x0=Math.max(left,x), x1=Math.min(right,x+settWidth);
      if(z>=back)for(const cx of wells){
        if(x0<cx-half-.0001)x1=Math.min(x1,cx-half);
        else if(x0<cx+half)x0=cx+half;
      }
      if(strip){
        // Absorb a narrow end chip into the adjacent cut stone.
        if(x0>left && x0-left<.025)x0=left;
        if(x1<right && right-x1<.025)x1=right;
        if(x1-x0<.025)continue;
      }
      // Sample one stone at a time from the six-by-twelve atlas. Leave
      // its painted mortar out of the new recessed joints, even on cuts.
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const tile=Math.floor(seed/4294967296*72);
      const r=Math.floor(tile/6);
      const u=(tile%6+(r%2)*.5)*.2, v=1.2-r*depth;
      const sample=t=>u+.009+.182*THREE.MathUtils.clamp((t-x)/settWidth,0,1);
      field.sett(x0,x1,z,end,sample(x0),sample(x1),v-.005,v-.005-.90*(end-z));
    }
  }
  field.finish();

  // Beyond the entrance use the original two triangles and continuous UVs.
  const width=right-left, length=curb-start;
  const flat=new THREE.PlaneGeometry(width,length).rotateX(-Math.PI/2);
  const uv=flat.attributes.uv;
  for (let i=0;i<uv.count;i++) {
    const offset=strip ? left-strip.anchor : 0;
    uv.setXY(i,(uv.getX(i)*width+offset)*.2/settWidth,(uv.getY(i)-1)*length);
  }
  const distant=new THREE.Mesh(flat,granite);
  distant.position.y=-.003;
  distant.receiveShadow=true;
  const lod=new THREE.LOD();
  lod.position.set((left+right)/2,0,(start+curb)/2);
  close.position.copy(lod.position).negate();
  lod.addLevel(close,0);
  lod.addLevel(distant,strip ? 14 : 25,.12);
  parent.add(lod);
}

// Cast sidewalk on the warehouse side. Continue the long joints of
// the granite curb through the tree strip. Saw cuts slope down from
// grade, with a narrow floated edge on each side of the joint.
export function warehouseWalk(parent,material,left,right,front,back) {
  const points=[],uv=[],light=[],indices=[];
  const bays=Math.round((right-left)/1.48);
  const pitch=(right-left)/bays;
  const breaks=[front,front+1.32,front+2.8,back];
  const corners=[[0,-.005,.39],[.009,-.001,.83],[.027,0,1.06]];
  const axis=(a,b)=>[...corners.map(([u,h,c])=>[a+u,h,c]),
    ...corners.map(([u,h,c])=>[b-u,h,c]).reverse()];
  for(let i=0;i<bays;i++) for(let j=0;j<breaks.length-1;j++){
    const base=points.length/3;
    const tone=1.04+.055*Math.sin(i*23.8+j*5.7);
    const xs=axis(left+i*pitch,left+(i+1)*pitch);
    const zs=axis(breaks[j],breaks[j+1]);
    for(const [k,[z,v,t]] of zs.entries())for(const [l,[x,u,s]] of xs.entries()){
      points.push(x,-.002+Math.min(u,v),z);
      uv.push(x*.43,z*.43);
      const c=tone*Math.min(s,t);
      light.push(c,c*.993,c*.96);
      if(k && l){
        const d=base+k*xs.length+l,b=d-xs.length;
        indices.push(b-1,d-1,d,b-1,d,b);
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(light,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const walk=new THREE.Mesh(geometry,material);
  walk.name='Spear warehouse walk';
  walk.receiveShadow=true;
  parent.add(walk);
}

// Five straight curb stones per frontage bay (estimated). Recess the end
// joints across the top and down the street face. Keep both ends flush
// with the adjoining curb strips. Fold the section into the existing 44 cm
// gutter, with a contact line at the toe and a joint at the asphalt.
export function spearCurb(parent,material,left,right,street,width,roadY,name='Spear frontage curb',side=-1) {
  const points=[],uv=[],light=[],indices=[];
  const section=[
    // distance behind curb, elevation, shade
    [width,-.002,.42],[width-.008,0,.88],[width-.03,0,1],
    [.025,0,1],[.012,-.003,.94],[.003,-.012,.73],[0,-.025,.53],
    [0,roadY+.045,.38],[0,roadY+.004,.105],
    [-.045,roadY+.005,.26],[-.16,roadY+.006,.33],
    [-.428,roadY+.009,.30],[-.44,roadY+.003,.105]
  ];
  const count=Math.round((right-left)/1.48),length=(right-left)/count;
  for(let i=0;i<count;i++) {
    const base=points.length/3;
    const tone=.96+.05*Math.sin(13.7*i);
    const cuts=[0,.007,length-.007,length];
    for(const [col,u] of cuts.entries()) {
      const seam=(col===0 && i>0) || (col===3 && i<count-1);
      const x=left+i*length+u;
      for(const [row,[back,h,shade]] of section.entries()) {
        const inset=seam ? .005 : 0;
        const z=street+side*(back+inset*(1-back/width)*THREE.MathUtils.smoothstep(back,-.045,0));
        const y=h-inset*(back<0 ? .45 : 1-h/roadY);
        points.push(x,y,z);
        uv.push(x*.72,(width-back-h)*.72);
        const v=tone*shade*(seam ? .36 : 1);
        light.push(v,v,v);
        if(col && row) {
          const d=base+col*section.length+row,b=d-section.length;
          if(side<0)indices.push(b-1,b,d,b-1,d,d-1);
          else indices.push(b-1,d,b,b-1,d-1,d);
        }
      }
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(light,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const curb=new THREE.Mesh(geometry,material);
  curb.name=name;
  curb.receiveShadow=true;
  parent.add(curb);
}

// Follow the same capsule as Howard's cycle divider in groundAt. The
// concrete pours share a continuous toe with rolled shoulders and rounded
// ends. Joint spacing and profile below the walking surface are estimates.
export function howardDivider(parent, material, x, radius, from, to, road) {
  const position = [], uv = [], color = [], indices = [];
  const section = [[0,.12,1],[radius-.06,.12,1],[radius-.018,.12,.94],
    [radius-.006,.117,.81],[radius,.111,.62],[radius,.025,.38],[radius,0,.14]];
  const start = from+radius, end = to-radius;
  const count = Math.round((end-start)/3.6), pitch = (end-start)/count;
  let previous, previousZ;
  function station(z, angle, joint = false) {
    const base = position.length/3;
    const dx = Math.cos(angle), dz = Math.sin(angle);
    for (const [i,[r,h,shade]] of section.entries()) {
      const px = x+r*dx, pz = z+r*dz;
      position.push(px,road+h*(joint ? .96 : 1),pz);
      uv.push(px+dx*(.12-h),pz+dz*(.12-h));
      const light = joint ? .31*shade : shade;
      color.push(light,light,light);
      if (previous !== undefined && i > 0) {
        const a = previous+i, b = base+i;
        // At a rounded end the centre vertices coincide. Emit one fan triangle.
        if (i>1 || previousZ!==z) indices.push(a-1,b-1,b);
        indices.push(a-1,b,a);
      }
    }
    previous = base;
    previousZ = z;
  }
  for (const side of [0,1]) {
    const angle = side*Math.PI, dir = side ? -1 : 1;
    const a = side ? end : start, b = side ? start : end;
    if (!side) station(a,angle);
    for (let i=1; i<count; i++) {
      const z = a+dir*i*pitch;
      station(z-dir*.021,angle);
      station(z,angle,true);
      station(z+dir*.021,angle);
    }
    for (let i=0; i<=32; i++) station(b,angle+i*Math.PI/32);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const divider = new THREE.Mesh(geo,material);
  divider.name = 'Howard cycle divider';
  divider.receiveShadow = true;
  parent.add(divider);
}
