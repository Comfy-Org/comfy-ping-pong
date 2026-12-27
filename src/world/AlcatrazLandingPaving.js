import * as THREE from 'three';
import {pierPoint} from './PierOne.js';

// Estimated from the first two rows of joints in the August 2024 curb view.
// The frontage bearing, rather than the panorama projection, sets both axes.
const origin=[-1341.62,-59.06], pitch=[1.52,2.70];
const cos=1/Math.hypot(1,.36), sin=.36*cos;
function local([u,v]){
  const x=u-origin[0],y=v-origin[1];
  return [x*cos+y*sin,-x*sin+y*cos];
}
function world(s,d){
  return pierPoint([origin[0]+s*cos-d*sin,origin[1]+s*sin+d*cos]);
}

// Split a convex polygon at a joint or bevel edge, keeping either half.
function clip(poly,axis,cut,sign){
  const out=[];
  for(let i=0;i<poly.length;i++){
    const a=poly[i],b=poly[(i+1)%poly.length],da=sign*(a[axis]-cut),db=sign*(b[axis]-cut);
    if(da>=0)out.push(a);
    if(da*db<0){
      const t=da/(da-db);
      out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
    }
  }
  return out;
}

function strips(poly,axis,visit){
  if(poly.length<3)return;
  const values=poly.map(p=>p[axis]),lo=Math.min(...values),hi=Math.max(...values),step=pitch[axis];
  for(let i=Math.floor(lo/step);i<Math.ceil(hi/step);i++){
    const start=i*step,end=(i+1)*step;
    // Transverse expansion joints have a slightly wider shoulder.
    const bevel=axis===0?.010:.014;
    const cuts=[start,start+bevel,end-bevel,end];
    for(let j=1;j<cuts.length;j++){
      if(cuts[j]<=lo || cuts[j-1]>=hi)continue;
      const strip=clip(clip(poly,axis,cuts[j-1],1),axis,cuts[j],-1);
      if(strip.length>=3)visit(strip,i);
    }
  }
}

export function buildLandingPaving(parent,sunlight,entry,curb){
  // Connect the entry polygon to the actual curb polyline. The inset leaves
  // the painted curb cap visible, including its bend at the street lantern.
  const lip=curb.filter(([u])=>u<=entry[0][0] && u>=entry[1][0])
    .map(([u,v])=>[u,v+.39]);
  const perimeter=[...lip,...entry.slice(1),entry[0]].map(local);
  const faces=THREE.ShapeUtils.triangulateShape(perimeter.map(([x,y])=>new THREE.Vector2(x,y)),[]);
  const positions=[],colors=[],uv=[],indices=[];
  function patch(points,i,j){
    const first=positions.length/3;
    const tint=1+.024*Math.sin(i*35.47+j*91.17);
    for(const [s,d] of points){
      const side=Math.abs(s-Math.round(s/pitch[0])*pitch[0]);
      const end=Math.abs(d-Math.round(d/pitch[1])*pitch[1]);
      const shoulder=Math.min(1,side/.010,end/.014);
      const [x,z]=world(s,d),tone=tint*(.57+.43*shoulder);
      positions.push(x,.058+.004*shoulder,z);
      colors.push(tone,tone,tone);
      uv.push(s/1.67,d/1.67);
    }
    for(let k=1;k<points.length-1;k++)indices.push(first,first+k,first+k+1);
  }
  for(const face of faces){
    // End the concrete at a full joint before the ticket office. The
    // eighth row is estimated. Clip each triangle to retain the curb bends.
    const approach=clip(face.map(i=>perimeter[i]),1,8*pitch[1],-1);
    strips(approach,0,(column,i)=>{
      strips(column,1,(cell,j)=>patch(cell,i,j));
    });
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  const grain=new THREE.TextureLoader().load(new URL('./textures/transit-concrete.webp',import.meta.url).href);
  grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.colorSpace=THREE.SRGBColorSpace;grain.anisotropy=8;
  const concrete=new THREE.MeshStandardMaterial({map:grain,color:'#e1e0d8',roughness:.94,vertexColors:true,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const paving=new THREE.Mesh(geo,sunlight.apply(concrete,[.93,0,.07]));
  paving.name='Alcatraz Landing jointed concrete';paving.receiveShadow=true;
  parent.add(paving);
}
