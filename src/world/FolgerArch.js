import * as THREE from 'three';

// The segmental arch in IMG_0212 has radial joints through the ring with
// shorter bricks at alternating heights. Keep the existing survey bay width.
export function folgerArchBrickwork(ctx,mid,cy,radius,start,sweep,thickness,colors) {
  const wedge=(inner,outer,a,b,color)=>{
    ctx.beginPath();ctx.arc(mid,cy,outer,a,b);ctx.arc(mid,cy,inner,b,a,true);
    ctx.closePath();ctx.fillStyle=color;ctx.fill();
  };
  wedge(radius,radius+thickness,start,start+sweep,'#c1a69c');
  const count=Math.ceil((radius+thickness*.5)*sweep/.091);
  for(let i=0;i<count;i++){
    const a=start+(i+.045)*sweep/count,b=start+(i+.955)*sweep/count;
    for(let row=0,base=0;base<thickness;row++){
      const end=Math.min(thickness,base+(row===0 && i%2===0?.11:.222));
      wedge(radius+base+.004,radius+end-.004,a,b,colors[(i*5+row*3)%colors.length]);
      base=end;
    }
  }
}

// The neighboring warehouse door is separate. These dark panels and the
// recessed transom fill the tall arches to its south. Frame setbacks are
// estimated from the difference between the face and reveal in the photograph.
export function folgerArchInfill(root,trim,glass,frame,mid,radius,cy,arcRadius,arcStart,bottom,relief,feature) {
  const top=cy+arcRadius;
  const shape=new THREE.Shape();
  shape.moveTo(mid-radius,bottom);
  shape.lineTo(mid-radius,cy+arcRadius*Math.sin(arcStart));
  shape.absarc(mid,cy,arcRadius,Math.PI-arcStart,arcStart,true);
  shape.lineTo(mid+radius,bottom);shape.closePath();
  const sash=new THREE.Mesh(new THREE.ShapeGeometry(shape,32),glass);
  sash.position.z=.046;root.add(sash);

  const front=.047+relief;
  const sections=32;
  const vertices=[],faces=[];
  const at=(r,a,z)=>[mid+r*Math.cos(a),cy+r*Math.sin(a),z];
  for(let i=0;i<=sections;i++){
    const a=arcStart+(Math.PI-2*arcStart)*i/sections;
    vertices.push(...at(arcRadius,a,.048),...at(arcRadius-.052,a,.051),
      ...at(arcRadius-.052,a,front-.034),...at(arcRadius+.013,a,front-.022));
    if(i)for(let j=0;j<3;j++){
      const q=(i-1)*4+j;faces.push(q,q+1,q+4,q+4,q+1,q+5);
    }
  }
  const arch=new THREE.BufferGeometry();
  arch.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  arch.setIndex(faces);arch.computeVertexNormals();
  root.add(new THREE.Mesh(arch,frame));
  const spring=cy+arcRadius*Math.sin(arcStart);
  for(const s of [-1,1])trim(mid+s*(radius-.029),bottom,.092,.058,spring-bottom,.086,frame);
  trim(mid,bottom,.113,radius*2,.062,.142,frame);
  trim(mid,top-.67,.058,radius*2-.1,.027,.02,frame);
  // Divide the tall infill below the lunette. Keep the original bronze
  // apron on the freight bay and the threshold behind the masonry.
  if(!feature){
    const head=bottom+2.36;
    trim(mid,head,.076,radius*2-.1,.085,.058,frame);
    trim(mid,bottom+.05,.078,radius*2-.1,.24,.058,frame);
    for(const x of [-.56,0,.56]){
      trim(mid+radius*x,bottom+.29,.08,.057,top-.95-bottom,.066,frame);
    }
    trim(mid,top-.64,.071,.047,.58,.043,frame);
  }
  if(feature) {
    // Narrow transom separator, shadow line above the apron, and the pair
    // of bronze inset sheets visible below the glazing behind the pickup.
    trim(mid,top-.65,.061,.020,.591,.018,frame);
    const bronze=new THREE.MeshStandardMaterial({color:'#60574d',emissive:'#201e1a',metalness:.34,roughness:.54});
    const seam=new THREE.MeshStandardMaterial({color:'#3d3b36',roughness:.71});
    trim(mid,bottom+.064,.069,radius*2-.12,1.14,.038,bronze);
    for(const s of [-1,1]){
      const cx=mid+s*radius*.55,w=radius*.69;
      trim(cx,bottom+.097,.096,w,1.04,.011,seam);
      trim(cx,bottom+.119,.106,w-.036,.998,.009,bronze);
    }
    trim(mid,bottom+1.184,.097,radius*2-.12,.023,.061,frame);
  }
}
