import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

function piece(parts, geometry, tint, x, y, z) {
  geometry.translate(x,y,z);
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  flat.deleteAttribute('uv');
  const colors = new Float32Array(flat.attributes.position.count * 3);
  for (let i=0; i<colors.length; i+=3) tint.toArray(colors,i);
  flat.setAttribute('color',new THREE.BufferAttribute(colors,3));
  parts.push(flat);
}

// Counter display visible beyond the island at 0:46. Product colors and
// sizes are estimated; no brand marks are legible in the walkthrough.
export function counterDisplay(reflection) {
  const rack = [], goods = [];
  const frame = new THREE.Color('#534a40'), metal = new THREE.Color('#bbb9af');
  const box = (w,h,d) => new THREE.BoxGeometry(w,h,d);
  const packetColors = ['#bd6151','#bda04e','#62867d','#9c4b62','#dfc487','#688892']
    .map(c=>new THREE.Color(c));
  function packet(width,height,index) {
    const points = [], indices = [];
    for (const [y,w,depth] of [[0,.85,.004],[.16,.98,.019],[.68,1,.021],[1,.90,.004]]) {
      const lean = -.014*y + .004*Math.sin(index);
      for (const [side,front] of [[-1,1],[1,1],[1,-1],[-1,-1]])
        points.push(side*w*width/2 + .006*y*Math.sin(index), y*height, lean+front*depth);
    }
    for (let row=0; row<3; row++) for (let side=0; side<4; side++) {
      const a=row*4+side,b=row*4+(side+1)%4;
      indices.push(a,b,b+4,a,b+4,a+4);
    }
    indices.push(12,13,14,12,14,15,0,2,1,0,3,2);
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }
  const seam = new THREE.Color('#d9c9a8');
  for (let row=0; row<3; row++) {
    const y = .10*row, z = -.082*row;
    piece(rack,box(.68,.014,.108),frame,0,y+.017,z);
    piece(rack,box(.68,.006,.006),metal,0,y+.062,z+.052);
    for (const side of [-1,1]) {
      piece(rack,box(.009,y+.067,.009),frame,side*.332,(y+.067)/2,z+.052);
      piece(rack,box(.007,.007,.104),frame,side*.332,y+.062,z);
    }
    for (let i=0; i<6; i++) {
      const index = i + row*6;
      if (index === 8 || index === 16) continue;
      const x = -.261+.105*i+.005*Math.sin(index*7);
      const h=.105+.019*((i+row)%3), width=.079+.009*Math.cos(index);
      const color = packetColors[(i*5+row*2)%6];
      piece(goods,packet(width,h,index),color,x,y+.024,z);
      piece(goods,box(width*.88,.006,.010),seam,x+.005*Math.sin(index),y+.022+h,z-.010);
      const label=box(width*(index%2?.43:.60),h*.13,.002);
      piece(goods,label,seam,x+.003,y+.024+h*.46,z+.017+.004*Math.sin(index));

    }
  }
  // At 0:46 the rack ends beside two colorful stacks, a stainless carafe
  // and a dark cone. The package graphics are too soft to identify brands.
  const packageBox=(x,y,w,h,d,z,tint)=>piece(goods,box(w,h,d),new THREE.Color(tint),x,y,z);
  for(const [x,w,lower,upper] of [[.52,.139,'#d78449','#de9950'],[.739,.238,'#429d9b','#23556a']]){
    packageBox(x,.066,w,.128,.155,-.012,lower);
    packageBox(x+.004,.190,w+.010,.115,.153,-.022,upper);
    packageBox(x,.137,w*.94,.011,.004,.063,'#cfa18c');
    packageBox(x,.209,w*.60,.009,.002,.056,'#b7c7bd');
    packageBox(x-.020,.076,w*.44,.009,.002,.067,'#c6c9a8');
  }
  const steel=[];
  const vessel=(parts,x,z,profile,tint)=>piece(parts,new THREE.LatheGeometry(
    profile.map(([radius,y])=>new THREE.Vector2(radius,y)),24),new THREE.Color(tint),x,0,z);
  const carafeX=1.02;
  vessel(steel,carafeX,-.006,[[0,.002],[.062,.002],[.067,.014],[.060,.217],
    [.052,.237],[.052,.266],[.048,.270]],'#d5d2c9');
  vessel(goods,carafeX,-.006,[[.051,.252],[.055,.257],[.046,.268],[.029,.277],[0,.277]],'#3c3d38');
  const grip=new THREE.CatmullRomCurve3([[.047,.225],[.090,.225],[.099,.20],
    [.099,.080],[.088,.061],[.054,.068]].map(([x,y])=>new THREE.Vector3(x,y,.011)));
  piece(goods,new THREE.TubeGeometry(grip,16,.009,7,false),new THREE.Color('#303331'),carafeX,0,0);
  vessel(goods,1.28,-.055,[[.062,.003],[.068,.010],[.055,.126],[.040,.151],
    [.087,.234],[.084,.239],[.039,.170]],'#776148');
  vessel(goods,1.46,-.051,[[.042,.002],[.052,.012],[.052,.183],[.025,.219],
    [.014,.228],[.014,.256],[.013,.260],[0,.260]],'#92865a');
  vessel(goods,1.46,-.051,[[.053,.068],[.053,.151]],'#3b697b');
  vessel(goods,1.46,-.051,[[.017,.251],[.018,.269],[0,.269]],'#34383a');
  const display = new THREE.Group();
  for (const [parts,roughness,metalness] of [[rack,.50,.30],[goods,.62,.03]]) {
    const mesh = new THREE.Mesh(mergeGeometries(parts),
      new THREE.MeshStandardMaterial({vertexColors:true,roughness,metalness}));
    mesh.castShadow = mesh.receiveShadow = true;
    display.add(mesh);
  }
  display.add(new THREE.Mesh(mergeGeometries(steel),new THREE.MeshStandardMaterial({
    vertexColors:true,envMap:reflection,envMapIntensity:.84,metalness:.84,roughness:.23})));
  return display;
}

// The small lined basket stands at the aisle end of the booth bench (0:47).
export function linedBasket() {
  const basket = new THREE.Group();
  const profile = [[.077,0],[.089,.014],[.114,.24],[.112,.253],[.104,.253],[.100,.222],[.078,.036],[0,.036]];
  const body = new THREE.Mesh(new THREE.LatheGeometry(
    profile.map(([radius,y]) => new THREE.Vector2(radius,y)),24),
    new THREE.MeshStandardMaterial({color:0xb9b8b6,emissive:0x333238,roughness:.69,metalness:.12,side:THREE.DoubleSide}));
  body.castShadow = body.receiveShadow = true;
  basket.add(body);
  const vertices = [], indices = [], count = 48;
  for (let i=0; i<count; i++) {
    const angle=2*Math.PI*i/count, fold=Math.sin(7*angle+.6*Math.sin(3*angle));
    for (const [r,y] of [[.092,.16],[.101,.24],[.115,.265],[.118,.218]]) {
      const radius = r + .005*fold;
      const h = y + .010*Math.cos(5*angle+.4) + .004*fold;
      vertices.push(radius*Math.cos(angle),h,radius*Math.sin(angle));
    }
    const next = (i+1)%count;
    for (let j=0;j<3;j++) {
      const a=i*4+j,b=next*4+j;
      indices.push(a,a+1,b,b,a+1,b+1);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const liner=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    color:0xe2dfdd,emissive:0x5b595e,roughness:.64,side:THREE.DoubleSide,
  }));
  basket.name='Lined wastebasket by the booth';
  basket.add(liner);
  return basket;
}

// Serving items on the island at 1:02. Keep the near edge clear for a drink.
// The packet colors are visible; the print on the upright card is indistinct.
export function islandSetting() {
  const pieces=[];
  const add=(geo,tint,x,y,z)=>piece(pieces,geo,new THREE.Color(tint),x,y,z);
  function layer(w,h,d,tint,x,y,z) { add(new THREE.BoxGeometry(w,h,d),tint,x,y+h/2,z); }
  for(const [x,z,twist] of [[-.70,.07,-.12],[-.19,-.20,.16]]){
    const shell=new THREE.CylinderGeometry(.114,.090,.042,4).rotateY(Math.PI/4);
    shell.scale(1.32,1,1).rotateY(twist);
    add(shell,'#282d2a',x,.023,z);
    add(new THREE.BoxGeometry(.213,.008,.166).rotateY(twist),'#c7c7b9',x,.049,z);
    add(new THREE.BoxGeometry(.132,.002,.090).rotateY(twist),'#d9d2bf',x,.054,z);
  }
  const bowl=new THREE.LatheGeometry([[.050,0],[.070,.011],[.102,.045],[.097,.048],[.065,.018],[.048,.012]]
    .map(([r,y])=>new THREE.Vector2(r,y)),24);
  add(bowl,'#d4c6a9',-.64,.001,-.245);
  for(let i=0;i<5;i++){
    const rotation=.025*Math.sin(2*i);
    add(new THREE.BoxGeometry(.244,.009,.156).rotateY(rotation),
      i%2?'#347354':'#578566',.42+.006*Math.cos(1.4*i),.008+i*.009,.20);
  }
  layer(.175,.005,.105,'#e8e6d4',.425,.050,.201);
  const card=new THREE.PlaneGeometry(.165,.207).rotateX(-.13);
  add(card,'#d7a6ba',.14,.105,-.04);
  add(new THREE.PlaneGeometry(.165,.207).rotateX(Math.PI+.13),'#d4c6bd',.14,.105,-.068);
  for(const [w,h,tint,x,y] of [[.145,.028,'#8a6076',0,.182],[.075,.073,'#baa5b2',-.027,.109],
    [.042,.053,'#d7c9b3',.040,.108],[.127,.021,'#e5d7c7',0,.041]]){
    add(new THREE.PlaneGeometry(w,h).rotateX(-.13),tint,.14+x,y,-.038-(y-.105)*.131);
  }
  const mesh=new THREE.Mesh(mergeGeometries(pieces),new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.57,side:THREE.DoubleSide,
  }));
  mesh.name='Serving dishes and napkins on the kitchen island';
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

// Subdivide the paper so the printed artwork follows its folded surface.
function paperSheet(cols, rows, point) {
  const xyz=[], uv=[], indices=[];
  for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
    const u=i/cols,v=j/rows;
    xyz.push(...point(u,v)); uv.push(u,v);
    if(i<cols && j<rows){
      const a=j*(cols+1)+i,b=a+cols+1;
      indices.push(a,a+1,b,a+1,b+1,b);
    }
  }
  const sheet=new THREE.BufferGeometry();
  sheet.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));
  sheet.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  sheet.setIndex(indices);sheet.computeVertexNormals();
  return sheet;
}

function printedPaper(width,height,draw) {
  const page=document.createElement('canvas');
  page.width=width;page.height=height;
  draw(page.getContext('2d'));
  const map=new THREE.CanvasTexture(page);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  return new THREE.MeshStandardMaterial({map,emissiveMap:map,emissive:0x77736a,roughness:.94,side:THREE.DoubleSide});
}

// Behind the far pedestal, the sign stands between a small white cylinder
// and a folded card. Its lead hangs down to the outlet beneath the rear edge.
export function boothSignFittings() {
  const parts=[];
  const add=(geo,tint,x,y,z)=>piece(parts,geo,new THREE.Color(tint),x,y,z);
  add(new THREE.CylinderGeometry(.039,.035,.065,20),'#e9e4db',-.002,.030,.057);
  add(new THREE.CylinderGeometry(.010,.010,.023,12),'#dcd9d0',-.002,.074,.057);
  for(const side of [-1,1]){
    const card=new THREE.BoxGeometry(.122,.122,.002).rotateX(side*.19);
    add(card,side>0?'#dbd1b7':'#b7ac90',.277,.055,.027+side*.012);
  }
  add(new THREE.BoxGeometry(.095,.118,.008),'#aba7a0',-.041,-.211,-.221);
  add(new THREE.BoxGeometry(.041,.038,.033),'#2e2c2c',-.04,-.215,-.202);
  const lead=new THREE.CatmullRomCurve3([[-.151,.014,-.012],[-.278,.002,-.085],
    [-.345,-.016,-.098],[-.357,-.125,-.104],[-.274,-.239,-.133],
    [-.170,-.281,-.159],[-.046,-.227,-.184]].map(v=>new THREE.Vector3(...v)));
  add(new THREE.TubeGeometry(lead,28,.0045,6,false),'#262832',0,0,0);
  const finish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.72});
  // Simulate soft light returning from the white top onto the card and cup.
  finish.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=.30*vColor.rgb;');
  };
  const fittings=new THREE.Mesh(mergeGeometries(parts),finish);
  fittings.name='Booth tabletop fittings and power lead';
  fittings.castShadow=fittings.receiveShadow=true;
  return fittings;
}

// The two countertop views at 0:59 and 1:02 show a white dispenser with a
// bright screen, a recessed, blue-lit cup well and a narrow drip tray.
export function counterDispenser() {
  const unit=new THREE.Group();
  unit.name='Blue-lit kitchen dispenser';
  const shell=new THREE.Shape();
  shell.moveTo(-.123,.008); shell.lineTo(.123,.008); shell.lineTo(.123,.46);
  shell.quadraticCurveTo(.123,.48,.102,.48); shell.lineTo(-.102,.48);
  shell.quadraticCurveTo(-.123,.48,-.123,.46); shell.closePath();
  const well=new THREE.Path();
  well.moveTo(-.099,.025); well.lineTo(-.099,.236);
  well.quadraticCurveTo(-.099,.291,-.050,.302);
  well.quadraticCurveTo(.016,.318,.063,.292);
  well.quadraticCurveTo(.097,.273,.097,.229);
  well.lineTo(.097,.025); well.closePath();
  shell.holes.push(well);
  const enamel=new THREE.MeshStandardMaterial({color:'#dbd8d0',emissive:'#706d66',roughness:.44});
  const casing=new THREE.Mesh(new THREE.ExtrudeGeometry(shell,{
    depth:.210,bevelEnabled:true,bevelSize:.0025,bevelThickness:.0025,bevelSegments:2,curveSegments:12,
  }),enamel);
  casing.position.z=-.11;unit.add(casing);
  const face=(w,h,mat,x,y,z)=>{
    const pane=new THREE.Mesh(new THREE.PlaneGeometry(w,h),mat);
    pane.position.set(x,y,z);unit.add(pane);
  };
  const liner=document.createElement('canvas');liner.width=128;liner.height=192;
  const ctx=liner.getContext('2d'),light=ctx.createRadialGradient(45,15,1,57,57,171);
  light.addColorStop(0,'#30cfff');light.addColorStop(.19,'#457fff');
  light.addColorStop(.52,'#627fdf');light.addColorStop(1,'#7c82b9');
  ctx.fillStyle=light;ctx.fillRect(0,0,128,192);
  const finish=canvas=>{
    const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace;
    return new THREE.MeshBasicMaterial({map,toneMapped:false});
  };
  face(.215,.299,finish(liner),0,.164,-.105);
  // Let the blue light wrap around the curved throat of the recess. The
  // outer shell hides the liner at its rim when viewed from the side.
  const rim=well.getPoints(12),walls=[],tints=[];
  const inner=(v,z)=>[v.x*.982,.16+(v.y-.16)*.985,z];
  for(let i=1;i<rim.length;i++){
    const a=rim[i-1],b=rim[i];
    for(const [v,z] of [[a,-.104],[b,-.104],[b,.099],[a,-.104],[b,.099],[a,.099]]){
      walls.push(...inner(v,z));
      const tint=new THREE.Color(z<0?'#6488ee':'#9295bd');
      if(v.y>.23 && v.x<.018)tint.lerp(new THREE.Color('#47baf5'),z<0?.65:.28);
      tints.push(tint.r,tint.g,tint.b);
    }
  }
  const sides=new THREE.BufferGeometry();
  sides.setAttribute('position',new THREE.Float32BufferAttribute(walls,3));
  sides.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  unit.add(new THREE.Mesh(sides,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide})));
  const display=document.createElement('canvas');display.width=256;display.height=144;
  const ui=display.getContext('2d');
  ui.fillStyle='#83c7e7';ui.fillRect(0,0,256,144);
  ui.fillStyle='#badfee';ui.fillRect(6,15,244,29);
  for(let i=0;i<3;i++){
    ui.fillStyle=['#80c4d9','#55a9d1','#95cae6'][i];ui.fillRect(9+i*82,47,73,54);
  }
  ui.fillStyle='#b1dce5';ui.fillRect(7,108,242,29);
  ui.fillStyle='#4584b8';ui.fillRect(97,124,61,13);
  const trim=new THREE.MeshBasicMaterial({color:'#98a3a7'});
  face(.225,.134,trim,0,.392,.103);
  face(.215,.124,finish(display),0,.392,.104);
  const parts=[];
  const add=(geo,t,x,y,z)=>piece(parts,geo,new THREE.Color(t),x,y,z);
  add(new THREE.CylinderGeometry(.012,.009,.027,16),'#415362',-.023,.287,.002);
  add(new THREE.BoxGeometry(.214,.010,.193),'#a5a7ba',0,.025,.019);
  for(let i=-4;i<=4;i++)add(new THREE.BoxGeometry(.181,.0015,.005),'#596078',0,.031,.022+i*.017);
  // The low dark stack sits against the left side of the appliance.
  for(let i=0;i<3;i++)add(new THREE.CylinderGeometry(.050,.046,.007,24),'#363839',
    -.171,.005+.007*i,.069);
  unit.add(new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48})));
  return unit;
}

// Preserve the ordinary room reflection and resolve the small but bright
// blue source that disappears when the room panorama is filtered for varnish.
export function reflectBoothLight(material, center, strength, coverage) {
  const previous = material.onBeforeCompile;
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => key + '/booth-light';
  material.onBeforeCompile = function(shader, renderer) {
    previous.call(this, shader, renderer);
    shader.uniforms.boothLight = {value: center};
    shader.uniforms.boothFinish = {value: new THREE.Vector2(strength,coverage)};
    shader.vertexShader = 'varying vec3 boothSurface;\n' + shader.vertexShader.replace(
      '#include <project_vertex>', '#include <project_vertex>\nboothSurface=(modelMatrix*vec4(transformed,1.)).xyz;');
    shader.fragmentShader = `varying vec3 boothSurface;
      uniform vec3 boothLight;
      uniform vec2 boothFinish;
      ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 topNormal=inverseTransformDirection(normal,viewMatrix);
        if(topNormal.y>.92 && boothSurface.y>.73){
          vec3 toSign=normalize(boothLight-boothSurface);
          vec3 fromEye=normalize(boothSurface-cameraPosition);
          vec3 bounce=reflect(fromEye,topNormal);
          // Grazing light stretches along the line of sight. Angular spread
          // comes from the varnish and the apparent width of the lit booth.
          float across=1.-dot(normalize(bounce.xz+vec2(.00001)),normalize(toSign.xz));
          float rise=bounce.y-toSign.y;
          float sheen=exp(-148.*across-42.*rise*rise)*boothFinish.x;
          float coat=boothFinish.y*smoothstep(.035,.57,sheen);
          outgoingLight=mix(outgoingLight,vec3(.002,.026,.94),coat);
        }
        #include <opaque_fragment>`);
  };
  material.needsUpdate=true;
}

// The green bench reads as a fine, matte weave in the dining-table close-up.
// One small repeating tile serves both modules, including the curved top edge.
export function finishDiningBooths(props){
  if(!props.length)return;
  const size=128, pixels=new Uint8Array(size*size*4);
  let seed=218;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const warp=(x%4===0 ? -7 : 1), pick=(y%4===0 ? -6 : 1);
    const over=(Math.floor(x/4)+Math.floor(y/4))%2;
    const fiber=244+(over ? warp+.4*pick : pick+.4*warp)+7*(seed/4294967296-.5);
    const index=4*(y*size+x);
    pixels[index]=pixels[index+1]=pixels[index+2]=fiber;pixels[index+3]=255;
  }
  const tile=new THREE.DataTexture(pixels,size,size);
  tile.colorSpace=THREE.SRGBColorSpace;tile.wrapS=tile.wrapT=THREE.RepeatWrapping;
  tile.magFilter=THREE.LinearFilter;tile.minFilter=THREE.LinearMipmapLinearFilter;
  tile.generateMipmaps=true;tile.anisotropy=4;tile.needsUpdate=true;
  for(const {obj} of props)obj.traverse(mesh=>{
    if(!mesh.isMesh)return;
    const {position,normal}=mesh.geometry.attributes,uv=new Float32Array(2*position.count);
    for(let i=0;i<position.count;i++){
      // The recessed plinth samples one texel. Cloth grain runs along the
      // module and up its back, turning around the end caps.
      if(position.getY(i)<.09)continue;
      const end=Math.abs(normal.getX(i))>.7;
      uv[2*i]=(end ? position.getZ(i) : position.getX(i))/.072;
      uv[2*i+1]=(end ? position.getY(i) : position.getY(i)+position.getZ(i))/.072;
    }
    mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    mesh.material.map=tile;mesh.material.bumpMap=tile;mesh.material.bumpScale=.00032;
    mesh.material.needsUpdate=true;
  });
}

// Matt's 1:01 reverse view resolves the kraft-lined bag, paper towel spindle,
// blue tissue carton and orange edging. Footprints are estimated from the tabletop.
export function diningSupplies(reflection) {
  const setting=new THREE.Group(),paper=[],steel=[];
  const add=(geo,color,x,y,z)=>piece(paper,geo,new THREE.Color(color),x,y,z);
  const bx=.50,bz=.255;
  const green='#437963',kraft='#b79871';
  const ink=printedPaper(512,400,ctx=>{
    ctx.fillStyle=green;ctx.fillRect(0,0,512,400);
    const fold=ctx.createLinearGradient(0,0,512,38);
    for(const [t,c] of [[0,'#527f6d'],[.09,'#578371'],[.13,green],[.46,'#527e68'],[.64,green],[.87,'#416c59'],[1,'#53826c']])fold.addColorStop(t,c);
    ctx.fillStyle=fold;ctx.fillRect(0,0,512,400);
    ctx.strokeStyle='rgba(25,55,42,.28)';ctx.lineWidth=2;
    ctx.beginPath();ctx.moveTo(0,309);ctx.lineTo(245,305);ctx.lineTo(512,315);ctx.stroke();
    ctx.font='500 75px Arial';ctx.textAlign='center';ctx.fillStyle='#e7d5a8';
    ctx.fillText('sweetgreen',256,222,390);
  });
  const printed=[];
  for(const side of [-1,1]){
    const face=(u,v)=>{
      const hem=v**4*(.006*Math.sin(u*13+.5)+.003*Math.sin(u*21+side));
      const crease=Math.sin(Math.PI*u)*(.004*Math.sin(14*u+4*v)+.004*Math.cos(11*v-3*u));
      return [bx+side*(.069+.009*v+crease),.003+.217*v+hem,bz+side*(.5-u)*(.246+.014*v)];
    };
    printed.push(paperSheet(12,5,face));
    add(paperSheet(12,5,(u,v)=>{
      const [x,y,z]=face(u,v);return [x-.0015*side,y,z];
    }),kraft,0,0,0);
    const gusset=(u,v,inset)=>[bx+(u-.5)*(.138+.018*v),.003+.217*v,
      bz+side*(.123+.007*v-.026*(1-Math.abs(2*u-1))*v-inset)];
    add(paperSheet(2,4,(u,v)=>gusset(u,v,0)),green,0,0,0);
    add(paperSheet(2,4,(u,v)=>gusset(u,v,.0015)),kraft,0,0,0);
    const handle=new THREE.CatmullRomCurve3([[-.052,.191],[-.050,.274],[-.036,.314],
      [0,.329],[.036,.316],[.050,.274],[.052,.191]].map(([z,y])=>
        new THREE.Vector3(bx+side*(.070+.012*(y-.191)/.124),y,bz+z)));
    add(new THREE.TubeGeometry(handle,22,.00165,6,false),'#b89569',0,0,0);
  }
  add(new THREE.BoxGeometry(.145,.004,.253),kraft,bx,.004,bz);
  setting.add(new THREE.Mesh(mergeGeometries(printed),ink));

  const rx=-.24,rz=.015;
  const lathe=profile=>new THREE.LatheGeometry(profile.map(([r,y])=>new THREE.Vector2(r,y)),40);
  // In the reverse view the paper has shallow embossed scrolls and a
  // lift at the loose edge. Keep the engraving in a filtered bump map.
  const emboss=document.createElement('canvas');
  emboss.width=256;emboss.height=128;
  const relief=emboss.getContext('2d');
  relief.fillStyle='#808080';relief.fillRect(0,0,256,128);
  for(let row=-1;row<=2;row++)for(let col=-1;col<5;col++){
    const x=col*64+(row%2)*32, y=row*64;
    relief.beginPath();
    relief.moveTo(x-29,y+9);relief.bezierCurveTo(x-10,y+20,x+21,y+9,x+12,y-12);
    relief.bezierCurveTo(x+7,y-25,x-9,y-18,x-7,y-8);
    relief.setLineDash([1.8,2.7]);relief.lineWidth=1.8;
    relief.strokeStyle='#aaaaaa';relief.stroke();
  }
  const reliefMap=new THREE.CanvasTexture(emboss);
  reliefMap.wrapS=reliefMap.wrapT=THREE.RepeatWrapping;
  reliefMap.repeat.set(2,2);reliefMap.anisotropy=4;
  const rollPaper=new THREE.MeshStandardMaterial({color:'#f4eee1',emissive:'#544f48',roughness:.96,
    bumpMap:reliefMap,bumpScale:.00036,side:THREE.DoubleSide});
  const roll=new THREE.Mesh(new THREE.CylinderGeometry(.065,.065,.231,40,1,true),rollPaper);
  roll.position.set(rx,.1285,rz);setting.add(roll);
  add(lathe([[.065,.244],[.022,.244],[.022,.013]]),'#eee7d8',rx,0,rz);
  add(lathe([[.020,.015],[.022,.015],[.022,.244],[.020,.244]]),kraft,rx,0,rz);
  add(paperSheet(10,3,(u,v)=>{const angle=u*1.04+.19;return [
    rx+(.0655+.004*u*u)*Math.cos(angle),.014+.229*v+.0018*u,rz+.0655*Math.sin(angle)];
  }),'#f4eee1',0,0,0);
  piece(steel,lathe([[0,0],[.076,0],[.077,.002],[.077,.012],[.075,.014],[.066,.015],
    [.019,.015],[.011,.019],[.011,.244],[.018,.246],[.018,.270],[.017,.273],[0,.273]]),
    new THREE.Color('#d3d1cc'),rx,.001,rz);

  const cx=-.27,cz=-.225;
  const carton=printedPaper(384,192,ctx=>{
    ctx.fillStyle='#294979';ctx.fillRect(0,0,384,192);
    const palette=['#55a8a1','#df8b55','#efb669','#5889b4'];
    for(let i=-1;i<12;i++){
      const x=9+37*i, y=128+(i%3)*26, dir=i%2===0?1:-1;
      ctx.fillStyle=palette[(i+5)%4];
      ctx.beginPath();ctx.moveTo(x,y+54);
      ctx.bezierCurveTo(x+dir*16,y+16,x+dir*24,y-25,x+dir*21,y-56);
      ctx.bezierCurveTo(x+dir*2,y-33,x-3*dir,y+22,x,y+54);ctx.fill();
      ctx.fillStyle=palette[(i+6)%4];
      ctx.beginPath();ctx.moveTo(x+9,6);ctx.quadraticCurveTo(x+10,39,x+23,52);
      ctx.quadraticCurveTo(x+28,27,x+9,6);ctx.fill();
    }
  });
  const pack=new THREE.Mesh(new THREE.BoxGeometry(.137,.116,.222),carton);
  pack.position.set(cx,.063,cz);setting.add(pack);
  for(const y of [.006,.122]){
    for(const sign of [-1,1]){
      add(new THREE.BoxGeometry(.006,.007,.231),'#c98640',cx+sign*.070,y,cz);
      add(new THREE.BoxGeometry(.144,.007,.006),'#c98640',cx,y,cz+sign*.112);
    }
  }
  for(const x of [-.069,.069])for(const z of [-.112,.112]){
    add(new THREE.BoxGeometry(.005,.114,.005),'#ca8846',cx+x,.064,cz+z);
  }
  add(new THREE.BoxGeometry(.031,.002,.135),'#433a35',cx+.003,.127,cz);
  // A single tissue folds over the long side facing the bag.
  add(paperSheet(24,12,(u,v)=>{
    const over=Math.min(v/.42,1), drop=Math.max(0,(v-.42)/.58);
    const pleat=(center,width)=>Math.max(0,1-Math.abs(u-center)/width);
    const ridge=.009*pleat(.29+.06*v,.12)-.007*pleat(.55-.07*v,.08)+.006*pleat(.79,.11);
    const x=cx+.004+.079*over+.014*drop+ridge*(.3+.7*drop);
    const y=.131+.018*Math.sin(over*Math.PI)-drop*(.078+.012*u)+.003*pleat(.53,.20);
    return [x,y,cz+(u-.5)*(.127+.055*over+.024*drop)+.008*drop*drop];
  }),'#fff9ed',0,0,0);
  setting.add(new THREE.Mesh(mergeGeometries(paper),new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.87,side:THREE.DoubleSide})));
  setting.add(new THREE.Mesh(mergeGeometries(steel),new THREE.MeshStandardMaterial({
    vertexColors:true,metalness:.82,roughness:.26,envMap:reflection})));
  setting.name='Supplies on the dining table';
  for(const mesh of setting.children)mesh.castShadow=mesh.receiveShadow=true;
  return setting;
}

/** Three loose vines trail below the wall pocket in the 1:00 kitchen view. */
export function kitchenPlanterVines(){
  const parts=[];
  const stem=new THREE.Color('#637449'),blade=new THREE.Color();
  for(const [strand,drop] of [.46,.71,.54].entries()){
    const offset=(strand-1)*.125;
    const at=t=>new THREE.Vector3(offset+.036*Math.sin(6*t+strand),-drop*t,
      .036+.027*Math.sin(5*t+strand)-.12*t);
    const curve=new THREE.CatmullRomCurve3([0,.25,.5,.75,1].map(at));
    piece(parts,new THREE.TubeGeometry(curve,15,.0019,5,false),stem,0,0,0);
    for(let i=0;i<9;i++){
      const t=(i+.48)/9,side=i%2?1:-1,leaf=at(t);
      const w=.018*(1-.47*t),l=w*2.5;
      const points=[0,0,0,side*w,-.005,.010,side*l,-l*.79,.009,side*w*.61,-.029,.019,side*w*.87,-.019,.026];
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
      geo.setIndex([0,1,4,1,2,4,2,3,4,3,0,4]);geo.computeVertexNormals();
      blade.setHSL(.218+(i%3)*.012,.28,.21+(i%4)*.027);
      piece(parts,geo,blade,leaf.x,leaf.y,leaf.z);
    }
  }
  return new THREE.Mesh(mergeGeometries(parts),
    new THREE.MeshStandardMaterial({vertexColors:true,roughness:.78,side:THREE.DoubleSide}));
}

// In the 0:45 and 0:50 views the color display and a separate dark plaque
// face the dining chairs. The visible cable drops behind the chair backs.
export function kitchenPierDisplay() {
  const rack=new THREE.Group(),parts=[];
  rack.name='Kitchen pier display and cable';
  const dark=new THREE.Color('#292727'),silver=new THREE.Color('#7f807d');
  const box=(w,h,d,color,x,y,z)=>piece(parts,new THREE.BoxGeometry(w,h,d),color,x,y,z);
  const screenX=-.105, height=2.205;
  box(.145,.13,.019,dark,screenX,height,.010);
  box(.232,.202,.023,dark,screenX,height,.028);
  box(.168,.218,.006,silver,.121,height+.003,.004);
  box(.158,.208,.004,dark,.121,height+.003,.009);
  const wire=new THREE.CatmullRomCurve3([
    [screenX+.04,height-.091,.027],[-.040,1.97,.007],[-.039,1.64,.006],
    [-.030,1.12,.006],[-.017,.55,.006],[-.009,.27,.008],[.019,.15,.019],
  ].map(v=>new THREE.Vector3(...v)));
  piece(parts,new THREE.TubeGeometry(wire,26,.0038,6,false),new THREE.Color('#4b4844'),0,0,0);
  for(const y of [.51,1.57])box(.015,.007,.008,silver,y<1?-.017:-.038,y,.011);
  rack.add(new THREE.Mesh(mergeGeometries(parts),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62})));

  // A single atlas for both faces. The program and plaque lettering are
  // too small to transcribe; only color, line weight and placement are fitted.
  const sheet=document.createElement('canvas');sheet.width=384;sheet.height=180;
  const ink=sheet.getContext('2d');
  const wash=ink.createLinearGradient(0,0,150,180);
  wash.addColorStop(0,'#283e77');wash.addColorStop(.44,'#672b73');wash.addColorStop(.74,'#323859');wash.addColorStop(1,'#612c6b');
  ink.fillStyle=wash;ink.fillRect(0,0,192,180);
  for(const [x,y,r,c] of [[28,29,13,'#ceb9cf'],[66,28,11,'#7eadbe'],[109,30,13,'#d299b4'],
    [149,26,11,'#849bc8'],[151,137,11,'#ac639b'],[24,144,9,'#8969ba']]){
    ink.fillStyle=c;ink.beginPath();ink.arc(x,y,r,0,Math.PI*2);ink.fill();
    ink.fillStyle='#756f96';ink.fillRect(x-r*.67,y+r*.38,r*1.34,r*.32);
  }
  for(let j=0;j<9;j++){
    const w=8+(j*7)%9;ink.fillStyle=j%3?'#e5d7e5':'#bfc7d7';
    ink.fillRect(10+j*19,91+(j%2)*2,w,5);ink.fillRect(12+j*19,101,w*.76,3);
  }
  ink.fillStyle='#2e3034';ink.fillRect(192,0,192,180);
  ink.fillStyle='#696970';ink.fillRect(201,17,174,2);
  for(let row=0;row<6;row++){
    ink.fillStyle=row===0?'#8e8d94':'#606167';
    ink.fillRect(207,34+row*17,153-(row*31)%78,row===0?4:2);
  }
  const map=new THREE.CanvasTexture(sheet);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  for(const [i,x,w,h,z] of [[0,screenX,.215,.183,.040],[1,.121,.151,.201,.0115]]){
    const geo=new THREE.PlaneGeometry(w,h),uv=geo.attributes.uv;
    for(let n=0;n<uv.count;n++)uv.setX(n,.004+(i+uv.getX(n)*.984)*.5);
    const mat=new THREE.MeshStandardMaterial({map,roughness:i?.62:.29,
      emissive:i?'#111113':'#a8adc4',emissiveMap:map});
    const face=new THREE.Mesh(geo,mat);face.position.set(x,height,z);rack.add(face);
  }
  return rack;
}
