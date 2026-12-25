import * as THREE from 'three';

// IMG_0208 shows individual stone setts laid radially around the iron;
// IMG_0212 shows the split plates and exposed soil beside the curb.
// Estimated radii are .34 m at the opening, .65 m at the iron edge and
// .86 m at the outside of the stone. Both wells stay flush with the walk.
export function entranceTreeWells(sites,environment) {
  const size=512,mid=size/2,scale=mid/.86;
  const canvas=()=>Object.assign(document.createElement('canvas'),{width:size,height:size});
  const color=canvas(),finish=canvas();
  const ctx=color.getContext('2d'),fc=finish.getContext('2d');
  const pixels=ctx.createImageData(size,size),properties=fc.createImageData(size,size);
  let seed=212;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const count=36,rotation=.087;
  const stoneTone=Array.from({length:count},()=>random()*23-11);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const dx=(x-mid+.5)/scale,dy=(y-mid+.5)/scale,r=Math.hypot(dx,dy);
    const a=Math.atan2(dy,dx)+Math.PI, sector=(a+rotation)*count/(2*Math.PI);
    const grain=random();
    let red,green,blue,rough,metal;
    if(r>.66){
      const v=166+stoneTone[Math.floor(sector)%count];
      const grit=grain*33-17+(random()<.045?-29:0);
      red=v+grit;green=v+grit+1;blue=v+grit-1;
      rough=229;metal=0;
    }else if(r<.337+.009*Math.sin(a*7)){
      const v=60+grain*38+12*Math.sin(41*dx+23*dy);
      red=v;green=v*.87;blue=v*.72;rough=247;metal=0;
    }else{
      const lip=r>.647, rim=lip || Math.abs(r-.354)<.004;
      const split=Math.min(Math.abs(Math.sin(a-.30)),Math.abs(Math.cos(a-.30)))*r<.004;
      const worn=.48+.29*Math.sin(dx*23+dy*11)+.13*Math.sin(dy*55);
      const v=(split?41:rim?101:68+12*worn)+grain*19;
      const recess=1-.53*Math.exp(-Math.abs(r-.635)/.015);
      red=(v+3)*recess;green=(v+1)*recess;blue=(v-2)*recess;
      // Small smooth dark patches at the outside catch the street reflection.
      const damp=r>.48 && Math.sin(a*3+.7)+.24*Math.cos(r*62+a*4)>1.03;
      rough=damp?69:rim?122:184;metal=split?18:rim?130:70;
    }
    const k=4*(y*size+x);
    pixels.data.set([red,green,blue,255],k);
    properties.data.set([255,rough,metal,255],k);
  }
  ctx.putImageData(pixels,0,0);fc.putImageData(properties,0,0);
  // Fine cast slots follow the curve of the plates. Keep the division lines
  // clear and gather the pale leaf fragments close to the tree opening.
  for(let row=0;row<4;row++){
    const rad=(.384+row*.067)*scale,n=34+row*5;
    for(let i=0;i<n;i++){
      const a=2*Math.PI*(i+.37*row)/n;
      if(Math.min(Math.abs(Math.cos(a-.30)),Math.abs(Math.sin(a-.30)))<.065)continue;
      const cx=mid+rad*Math.cos(a),cy=mid+rad*Math.sin(a);
      ctx.save();ctx.translate(cx,cy);ctx.rotate(a+.12);
      ctx.fillStyle='rgba(35,34,31,.72)';ctx.fillRect(-3.2,-.9,6.4,1.8);
      ctx.fillStyle='rgba(169,163,145,.46)';ctx.fillRect(-3.2,.9,6.4,.7);
      ctx.restore();
    }
  }
  for(let i=0;i<350;i++){
    const a=random()*2*Math.PI,r=(.20+.23*random()**.7)*scale;
    const x=mid+r*Math.cos(a),y=mid+r*Math.sin(a);
    ctx.fillStyle=['#706653','#a39373','#b0a28a','#534c41'][i%4];
    ctx.beginPath();ctx.ellipse(x,y,.45+random()*1.9,.4+random()*.9,a,0,2*Math.PI);ctx.fill();
  }
  // IMG_0212: irregular chips nestle against the collar. A thin wet patch
  // picks up the sky on the outboard plate, with islands of dull iron inside.
  for(let i=0;i<155;i++){
    const a=random()*2*Math.PI,r=(.284+.09*random()+.013*Math.sin(6*a))*scale;
    const x=mid+r*Math.cos(a),y=mid+r*Math.sin(a),w=.8+random()**2*4.2;
    ctx.save();ctx.translate(x,y);ctx.rotate(a+random()*3.1);
    ctx.fillStyle=['#685a46','#a99b80','#948068','#bcab8b'][i%4];
    ctx.beginPath();ctx.moveTo(-w,0);ctx.lineTo(-.3*w,-.37*w);ctx.lineTo(.81*w,-.27*w);
    ctx.lineTo(w,.36*w);ctx.lineTo(-.16*w,.24*w);ctx.fill();ctx.restore();
  }
  for(let i=0;i<3;i++){
    const cx=mid+scale*(.50+i*.016),cy=mid+scale*(.13-i*.09);
    const patch=new Path2D();
    for(let j=0;j<32;j++){
      const a=2*Math.PI*j/32;
      const rad=.82+.12*Math.cos(3*a+i)+.13*Math.sin(7*a+2*i)+.09*random();
      const x=cx+Math.cos(a)*rad*scale*.084, y=cy+Math.sin(a)*rad*scale*.14;
      if(j===0)patch.moveTo(x,y);else patch.lineTo(x,y);
    }
    patch.closePath();
    ctx.fillStyle='rgba(119,124,119,.41)';ctx.fill(patch);
    fc.fillStyle='rgb(255,43,150)';fc.fill(patch);
  }
  function texture(source){
    const map=new THREE.CanvasTexture(source);map.anisotropy=8;
    return map;
  }
  const map=texture(color),surface=texture(finish);map.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.MeshStandardMaterial({map,roughnessMap:surface,metalnessMap:surface,
    roughness:1,metalness:1,envMap:environment,envMapIntensity:.64});
  // A low raised ring catches light at the inner ends of the stone setts.
  // Section heights are estimates. The outer bevel returns to the sidewalk at -3 mm.
  const profile=[[.001,-.006],[.327,-.006],[.35,-.001],[.36,.000],
    [.628,-.004],[.639,-.003],[.645,.009],[.651,.013],[.661,.012],
    [.665,-.007],[.671,0],[.696,0],[.853,0],[.86,-.007],[.86,-.012]];
  // Cut the stone outside the iron into 36 wedges in the same instanced mesh.
  // Sample both sides of each joint (roughly 5 mm shoulders) and continue
  // the angle grid through the iron so the two edges always meet.
  const span=2*Math.PI/count, steps=[0,.007,span/3,2*span/3,span-.007];
  const points=[],uv=[],indices=[],light=[],segments=count*steps.length;
  for(const [row,[r,h]] of profile.entries()){
    for(let j=0;j<=segments;j++){
      const step=j%steps.length;
      const angle=-rotation-Math.floor(j/steps.length)*span-steps[step];
      const x=r*Math.cos(angle), z=r*Math.sin(angle);
      let height=h, shade=1;
      if(r>=.665){
        const joint=step===0 || r===.665 || r===.86;
        if(joint) height=Math.min(h,-.007);
        shade=joint ? .31 : r===.671 ? .69 : 1;
      }
      points.push(x,height,z);uv.push(.5+x/1.72,.5-z/1.72);
      light.push(shade,shade,shade);
      if(row && j){
        const d=row*(segments+1)+j,c=d-1,b=d-segments-1,a=b-1;
        indices.push(a,c,d,a,d,b);
      }
    }
  }
  const face=new THREE.BufferGeometry();
  material.vertexColors=true;
  face.setAttribute('color',new THREE.Float32BufferAttribute(light,3));
  face.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  face.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  face.setIndex(indices);face.computeVertexNormals();
  const wells=new THREE.InstancedMesh(face,material,sites.length);
  wells.name='201 Spear radial tree surrounds';wells.receiveShadow=true;
  sites.forEach(([x,z],i)=>{
    const pose=new THREE.Matrix4().makeRotationY(i*.82);
    wells.setMatrixAt(i,pose.setPosition(x,.009,z));
  });
  // Thin dry leaves and petioles collect against the outer lip in IMG_0208.
  // Each tree has its own sparse arrangement; the fragments share one mesh.
  const blades=[],colors=[],faces=[],tint=new THREE.Color();
  function point(x,y,z,color){
    blades.push(x,y,z);tint.set(color);colors.push(tint.r,tint.g,tint.b);
  }
  for(const [x,z] of sites) for(let i=0;i<12;i++){
    const a=random()*Math.PI*2;
    const radius=i<8?.56+.072*random():.29+.068*random();
    const cx=x+radius*Math.cos(a),cz=z+radius*Math.sin(a);
    const yaw=a+1.1+random()*1.3,dx=Math.cos(yaw),dz=Math.sin(yaw);
    const len=.033+random()*.078,width=len*(.067+random()*.075);
    const dry=['#b8a56c','#baaa7d','#9c884e','#c1b765'][i%4];
    const first=blades.length/3;
    const h=.011+.002*random();
    point(cx-dx*len*.48,h+.003,cz-dz*len*.48,dry);
    point(cx-dz*width,h,cz+dx*width,dry);
    point(cx+dx*len*.12,h+.0035,cz+dz*len*.12,'#a29664');
    point(cx+dz*width*.82,h+.001,cz-dx*width*.82,dry);
    point(cx+dx*len*.52,h+.006,cz+dz*len*.52,dry);
    for(const j of [0,1,2,0,2,3,1,4,2,2,4,3])faces.push(first+j);
  }
  // The through-door view also shows one pale, bent sliver crossing the water.
  const rightTree=sites.find(site=>site[3]==='right');
  if(rightTree){
    const [x,z]=rightTree,first=blades.length/3;
    for(const [dx,dz,h,c] of [[-.611,-.084,.003,'#c3bba5'],[-.576,-.082,.004,'#e1dbc3'],
      [-.545,-.100,.004,'#e3dfcd'],[-.530,-.088,.008,'#a79f85'],[-.420,-.133,.012,'#cfc8b1'],
      [-.397,-.137,.016,'#b6af98']]) point(x+dx,.0096+h,z+dz,c);
    for(const j of [0,1,2,1,3,2,2,3,4,3,5,4])faces.push(first+j);
  }
  const litter=new THREE.BufferGeometry();
  litter.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
  litter.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  litter.setIndex(faces);litter.computeVertexNormals();
  const leaves=new THREE.Mesh(litter,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,side:THREE.DoubleSide}));
  leaves.receiveShadow=true;wells.add(leaves);
  // At the right tree IMG_0212 resolves sky in a shallow puddle beside the
  // iron lip. At a steep angle the cast plate is still visible through it.
  if(rightTree){
    const streetReflection=new THREE.TextureLoader().load(new URL('./textures/spear-well-reflection.webp',import.meta.url).href);
    streetReflection.colorSpace=THREE.SRGBColorSpace;
    const vertices=[],triangles=[];
    for(let i=0;i<=36;i++){
      const t=i/36,angle=2.35+1.79*t,width=Math.pow(Math.sin(t*Math.PI),.68);
      const outer=.628-.004*Math.cos(t*27);
      const inner=outer-width*(.127+.024*Math.sin(39*t)+.015*Math.cos(61*t));
      for(const radius of [inner,outer]) vertices.push(radius*Math.cos(angle),.0096,radius*Math.sin(angle));
      if(i){const j=i*2;triangles.push(j-2,j,j-1,j-1,j,j+1);}
    }
    const surface=new THREE.BufferGeometry();
    surface.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    surface.setIndex(triangles);
    const water=new THREE.Mesh(surface,new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true,
      uniforms:{streetImage:{value:streetReflection}},
      vertexShader:`varying vec3 point;
        void main(){
          point=(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
        }`,
      fragmentShader:`uniform sampler2D streetImage; varying vec3 point;
        void main(){
          vec3 incident=normalize(point-cameraPosition);
          vec3 ray=reflect(incident,vec3(0.,1.,0.));
          vec2 uv=.5+.5*ray.xz/(1.+ray.y);
          float fresnel=.0204+.9796*pow(1.-abs(incident.y),5.);
          // Water darkens the porous iron beneath the reflected street.
          float opacity=.54+.46*fresnel;
          gl_FragColor=vec4(texture2D(streetImage,uv).rgb*(.08+.92*fresnel)/opacity,opacity);
          #include <colorspace_fragment>
        }`
    }));
    water.name='Rainwater in the Spear entrance tree well';
    water.position.set(rightTree[0],0,rightTree[1]);wells.add(water);
  }
  return wells;
}
