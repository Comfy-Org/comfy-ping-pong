import * as THREE from 'three';

// The six pollarded planes between the Steuart bend and the end of the
// bocce terrace. Keep the existing square well size and trunk coordinates.
export const courtPlane=(x,kind)=>kind==='pollarded' && x>=-390 && x<=-331;

// Estimated recess and cast-iron grate. Follow a quadrant of the square from
// corner to corner with concentric arcs, leaving real gaps above the soil.
function casting(){
  const vertices=[],colors=[];
  const point=(a,r,y)=>[r*Math.cos(a),y,r*Math.sin(a)];
  const square=(a,r,y)=>point(a,r/Math.max(Math.abs(Math.cos(a)),Math.abs(Math.sin(a))),y);
  const tint=new THREE.Color();
  const quad=(color,a,b,c,d)=>{
    tint.set(color);
    for(const v of [a,b,c,a,c,d]){
      vertices.push(...v);
      colors.push(tint.r,tint.g,tint.b);
    }
  };
  const iron='#514f48', edge='#7a776b', recess='#26231e';
  // Work outward from the root flare. Faces are wound upward.
  for(let i=0;i<96;i++){
    const a=i*Math.PI/48,b=(i+1)*Math.PI/48;
    const band=(color,r,h,s,k,inner=point,outer=inner,start=a,end=b)=>{
      quad(color,inner(start,r,h),inner(end,r,h),outer(end,s,k),outer(start,s,k));
    };
    band('#211d19',.15,.005,.34,.005);
    band('#41372a',.34,.005,.446,.005);
    band(recess,.446,.005,.64,.005,point,square);
    band(edge,.404,.008,.415,.015);
    band(iron,.415,.015,.435,.015);
    for(const radius of [.435,.529]){
      const left=a+.011,right=b-.011,end=radius+.073;
      quad(iron,point(left,radius,.015),point(right,radius,.015),point(right,end,.015),point(left,end,.015));
      for(const angle of [left,right]){
        quad(recess,point(angle,radius,.006),point(angle,radius,.015),point(angle,end,.015),point(angle,end,.006));
      }
      band(iron,end,.015,end+.021,.015);
    }
    band(iron,.623,.015,.644,.015,point,square);
    // The square bevels only need vertices at the four corners.
    if(i%24!==0)continue;
    const frame=(...args)=>band(...args,square,square,a-Math.PI/4,a+Math.PI/4);
    frame(edge,.644,.015,.65,.009);
    frame(recess,.65,.009,.661,.009);
    frame('#868071',.661,.009,.674,.018);
    frame('#aca391',.674,.018,.781,.018);
    frame('#817a6f',.781,.018,.8,.006);
    frame('#564f46',.8,.006,.8,-.025);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  return geo;
}

// Project the lower scaffold onto the sidewalk along the outdoor sun vector.
// Let it soften towards the terrace and die away before the stepped seating.
function treeShade(trees){
  const canvas=document.createElement('canvas');
  canvas.width=256*trees.length;canvas.height=256;
  const ctx=canvas.getContext('2d');
  ctx.scale(32,32);ctx.translate(2,6.5);
  ctx.lineCap='round';
  for(const {x,z,branches} of trees){
    ctx.save();
    ctx.beginPath();ctx.rect(-2,-6.5,8,8);ctx.clip();
    // Stroke a complete limb at once to avoid dark dots at the joints.
    ctx.filter='blur(2px)';
    for(const path of branches){
      const h=path[0][1];
      ctx.lineWidth=path[0][3]+path.at(-1)[3]+.04;
      ctx.strokeStyle='rgba(0,0,0,'+(.60*Math.max(0,1-h/5.3))+')';
      ctx.beginPath();
      for(const [a,y,b] of path)ctx.lineTo(a-x+.30*y/.62,b-z-.72*y/.62);
      ctx.stroke();
    }
    ctx.filter='none';
    const fade=ctx.createLinearGradient(0,-5,0,-1.25);
    fade.addColorStop(0,'transparent');fade.addColorStop(1,'black');
    ctx.globalCompositeOperation='destination-in';
    ctx.fillStyle=fade;ctx.fillRect(-2,-6.5,8,8);
    ctx.globalCompositeOperation='source-over';
    const shade=ctx.createRadialGradient(0,0,.25,0,0,1.14);
    shade.addColorStop(0,'rgba(0,0,0,.98)');
    shade.addColorStop(.30,'rgba(0,0,0,.47)');
    shade.addColorStop(1,'transparent');
    ctx.fillStyle=shade;ctx.fillRect(-1.2,-1.2,2.4,2.4);
    ctx.restore();ctx.translate(8,0);
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.anisotropy=4;
  return texture;
}

export function addCourtWells(group,trees){
  if(!trees.length)return;
  const grates=new THREE.InstancedMesh(casting(),new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.83,side:THREE.DoubleSide
  }),trees.length);
  grates.name='Bocce walk tree wells';
  grates.receiveShadow=true;
  const vertices=[],uv=[];
  const pose=new THREE.Matrix4();
  trees.forEach(({x,z},i)=>{
    // Top of the Steuart curb apron, including the junction seam at the last tree.
    grates.setMatrixAt(i,pose.makeRotationY(-.02).setPosition(x,.019,z));
    for(const [u,v] of [[0,0],[0,1],[1,1],[0,0],[1,1],[1,0]]){
      vertices.push(x-2+u*8,.039,z-6.5+v*8);
      uv.push((i+u)/trees.length,1-v);
    }
  });
  const sheet=new THREE.BufferGeometry();
  sheet.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  sheet.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const shadows=new THREE.Mesh(sheet,new THREE.MeshBasicMaterial({
    map:treeShade(trees),transparent:true,opacity:.74,depthWrite:false,toneMapped:false
  }));
  shadows.name='Bocce walk tree shade';
  group.add(grates,shadows);
}
