import * as THREE from 'three';

// The narrow, warm-lit evergreen at the last window bank in Matt’s 0:44 view.
// The desks hide its base, so the stand and the lowest boughs are estimated.
export function addOfficeWindowTree(parent,x,z) {
  const tree=new THREE.Group();
  tree.name='Lit evergreen at the window desks';
  tree.position.set(x,0,z);
  parent.add(tree);
  const stand=new THREE.Mesh(new THREE.CylinderGeometry(.15,.12,.23,12),
    new THREE.MeshStandardMaterial({color:0x49443c,roughness:.88}));
  stand.position.y=.115;tree.add(stand);
  const positions=[],colors=[],lights=[];
  const forest=['#344736','#4a6044','#385137','#53674c','#607453'].map(c=>new THREE.Color(c));
  let seed=429;
  const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const point=(a,r,h,offset=0)=>[r*Math.cos(a)-offset*Math.sin(a),h,r*Math.sin(a)+offset*Math.cos(a)];
  function sprig(a,r,h,l,w,lift,tone,stemAngle=a) {
    const dx=r*(Math.cos(stemAngle)-Math.cos(a)),dz=r*(Math.sin(stemAngle)-Math.sin(a));
    const foot=point(a,r,h),left=point(a,r+l*.52,h+.035,w),right=point(a,r+l*.52,h+.025,-w);
    const tip=point(a,r+l,h+lift),ridge=point(a,r+l*.50,h+.056);
    for(const v of [foot,left,ridge,left,tip,ridge,tip,right,ridge,right,foot,ridge]){
      positions.push(v[0]+dx,v[1],v[2]+dz);colors.push(tone.r,tone.g,tone.b);
    }
  }
  for(let tier=0;tier<16;tier++){
    const t=tier/16,h=.28+t*1.66,radius=.40*(1-t)**.72;
    const count=5+Math.round((1-t)*5);
    for(let b=0;b<count;b++){
      const a=tier*2.4+(b+random()*.26)*Math.PI*2/count;
      const length=radius*(.82+.19*random()),y=h+.047*random();
      sprig(a,.006,y,length,length*.13,-length*.28,forest[b%3]);
      for(let k=1;k<=5;k++)for(const side of [-1,1]){
        const f=k/7;
        const angle=a+side*(.47+.18*random());
        sprig(angle,length*f,y-.20*length*f,length*(.48-.26*f),
          .018+length*.053,.018-length*.08,forest[Math.floor(random()*forest.length)],a);
      }
    }
  }
  sprig(.4,0,1.85,.022,.016,.098,forest[2]);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  tree.add(new THREE.Mesh(geo,new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.94,side:THREE.DoubleSide,
  })));
  for(let i=0;i<109;i++){
    const t=(i+.4)/109,a=t*13*Math.PI,r=.40*(1-t)**.72*(.91+.12*random());
    lights.push(point(a,r,.31+1.55*t+.029*Math.sin(3*a)));
  }
  const bulbs=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.012,0),
    new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),lights.length);
  const pose=new THREE.Object3D(),color=new THREE.Color();
  lights.forEach(([bx,by,bz],i)=>{
    pose.position.set(bx,by,bz);pose.scale.setScalar(.71+.58*random());pose.updateMatrix();
    bulbs.setMatrixAt(i,pose.matrix);
    bulbs.setColorAt(i,color.set(i%4===0?'#ffdf97':i%3===0?'#ffc465':'#fff0bf'));
  });
  tree.add(bulbs);
}
