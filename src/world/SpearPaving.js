import * as THREE from 'three';

// Estimated from the three courses in IMG_0212. Use IMG_0208 only for the
// joint rhythm and finishes: the stitched view bows the entire frontage.
export const apronDepth = 1.80, drainWidth = .075, headerDepth = .19;
export const settWidth = .13;

// One mesh per finish. Keep the texture continuous across the eased edges
// and sink the joints into the stone, above the underlying walk at -3 mm.
function courses(parent, material) {
  const position = [], uv = [], color = [], indices = [];
  function corner(x,y,z,u,v,light) {
    position.push(x,y,z);
    uv.push(u,v);
    color.push(light,light,light);
  }
  function slab(x0,x1,z0,z1,u0,u1,v0,v1,bevel,shade) {
    const start = position.length/3;
    for (const inset of [0,bevel]) {
      const du = inset*(u1-u0)/(x1-x0), dv = inset*(v1-v0)/(z1-z0);
      const y = inset ? .003 : -.0005, light = inset ? 1 : shade;
      corner(x0+inset,y,z0+inset,u0+du,v0+dv,light);
      corner(x0+inset,y,z1-inset,u0+du,v1-dv,light);
      corner(x1-inset,y,z1-inset,u1-du,v1-dv,light);
      corner(x1-inset,y,z0+inset,u1-du,v0+dv,light);
    }
    for (let i=0;i<4;i++) {
      const a=start+i, b=start+(i+1)%4;
      indices.push(a,b,b+4,a,b+4,a+4);
    }
    const t=start+4;
    indices.push(t,t+1,t+2,t,t+2,t+3);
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
  return {slab,finish};
}

// Bake contact at the brick returns and the edge of the channel once.
// A second UV set keeps this falloff independent of the repeating inlays.
function apronContact(geometry,left,right,front,piers) {
  const canvas=document.createElement('canvas');
  canvas.width=1536;
  canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.scale(canvas.width/(right-left),canvas.height/apronDepth);
  ctx.translate(-left,0);
  ctx.fillStyle='white';
  ctx.fillRect(left,0,right-left,apronDepth);
  ctx.lineJoin='round';
  function shade(points,width) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    for (const point of points.slice(1)) ctx.lineTo(...point);
    for (const scale of [1,.6,.32,.15]) {
      ctx.strokeStyle='rgba(0,0,0,.18)';
      ctx.lineWidth=width*scale;
      ctx.stroke();
    }
  }
  for (const path of piers) shade(path,.26);
  shade([[left,0],[right,0]],.15);
  shade([[left,apronDepth],[right,apronDepth]],.075);
  const position=geometry.getAttribute('position'), uv=[];
  for (let i=0;i<position.count;i++) {
    uv.push((position.getX(i)-left)/(right-left),1-(position.getZ(i)-front)/apronDepth);
  }
  geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(uv,2));
  const map=new THREE.CanvasTexture(canvas);
  map.channel=1;
  return map;
}

export function spearPaving(parent, {left,right,front,center,piers,tileWidth,stone,grate,header}) {
  const channel = front+apronDepth, border = channel+drainWidth;
  const limestone = courses(parent,stone);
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
      limestone.slab(x0,x1,z,z+apronDepth/3,(x0-origin)/(7*tileWidth),(x1-origin)/(7*tileWidth),
        1-row/3,1-(row+1)/3,.0026,.28);
    }
  }
  stone.aoMap=apronContact(limestone.finish(),left,right,front,piers);

  // Separate half-metre grates. The outside angles sit flush with the stone.
  const drain = courses(parent,grate);
  for (let x=left;x<right;x+=.5) {
    const stop=Math.min(right,x+.5);
    drain.slab(x,stop,channel,border,(x-left)/1.5,(stop-left)/1.5,1,0,.004,.22);
  }
  drain.finish();

  // One end-on course of granite setts. Spread the remainder evenly so
  // both ends have a full stone and the long outer joint stays straight.
  const granite=courses(parent,header);
  const count=Math.round((right-left)/settWidth), step=(right-left)/count;
  for (let i=0;i<count;i++) {
    granite.slab(left+i*step,left+(i+1)*step,border,border+headerDepth,
      i/12,(i+1)/12,1,0,.004,.42);
  }
  granite.finish();
}
