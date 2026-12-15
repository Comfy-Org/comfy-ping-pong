import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

function horseGeometry(coat,saddle){
  const pieces=[],pose=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  const sphere=new THREE.SphereGeometry(1,14,10).toNonIndexed();
  const limb=new THREE.CylinderGeometry(1,1,1,8).toNonIndexed();
  function part(shape,color){
    pose.updateMatrix();
    const g=shape.clone().applyMatrix4(pose.matrix),rgb=new THREE.Color(color);
    const values=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<values.length;i+=3)rgb.toArray(values,i);
    g.setAttribute('color',new THREE.BufferAttribute(values,3));pieces.push(g);
  }
  function oval(color,x,y,z,rx,ry,rz,tilt=0){
    pose.position.set(x,y,z);pose.scale.set(rx,ry,rz);pose.rotation.set(0,0,tilt);part(sphere,color);
  }
  function rod(color,start,end,radius){
    const a=new THREE.Vector3(...start),b=new THREE.Vector3(...end),direction=b.clone().sub(a);
    pose.position.copy(a).lerp(b,.5);pose.scale.set(radius,direction.length(),radius);
    pose.quaternion.setFromUnitVectors(up,direction.normalize());part(limb,color);
  }
  const mane='#79533c',hoof='#443d37',brass='#c5a260';
  oval(coat,0,.70,0,.54,.246,.165);oval(coat,.37,.97,0,.185,.365,.139,-.49);
  oval(coat,.56,1.20,0,.210,.125,.109,-.30);oval(coat,.70,1.15,0,.109,.097,.091,-.30);
  oval(mane,.29,1.11,0,.085,.26,.09,-.47);oval(mane,-.52,.62,0,.077,.32,.064,-.26);
  oval(saddle,-.042,.853,0,.254,.103,.176);oval(mane,-.039,.921,0,.159,.062,.128);
  for(const side of [-1,1]){
    oval(coat,.48,1.35,side*.065,.040,.094,.027,-.22);
    oval(hoof,.558,1.236,side*.102,.019,.018,.008);
    rod(brass,[.51,1.28,side*.098],[.645,1.11,side*.099],.013);
    rod(mane,[.645,1.11,side*.099],[.15,.96,side*.159],.012);
    for(const dir of [-1,1]){
      const knee=dir*.40+side*.077,foot=knee-dir*.16;
      rod(coat,[dir*.32,.59,side*.091],[knee,.31,side*.102],.055);
      oval(coat,knee,.31,side*.102,.058,.061,.051);
      rod(coat,[knee,.31,side*.102],[foot,.10,side*.11],.039);
      oval(hoof,foot+.012,.085,side*.11,.065,.046,.049);
    }
  }
  const merged=mergeGeometries(pieces);for(const g of pieces)g.dispose();sphere.dispose();limb.dispose();
  return merged;
}

// All three rows turn about one hub. Each coat shares a mesh across both
// decks, while its riders rise and fall at different phases along their poles.
export class CarouselHorses {
  constructor(parent,cx,cz,orientation){
    this.rotor=new THREE.Group();this.rotor.name='Pier 39 carousel mounts';
    this.rotor.position.set(cx,0,cz);this.orientation=orientation;parent.add(this.rotor);
    this.pose=new THREE.Object3D();
    const sets=[[],[],[],[]],mounts=[];
    for(const [radius,count,base,scale] of [[4.42,12,.44,1.1],[3.32,10,.44,.96],[2.50,10,3.28,.88]]){
      for(let i=0;i<count;i++){
        const angle=2*Math.PI*(i+.35)/count;
        const mount={x:radius*Math.cos(angle),z:radius*Math.sin(angle),angle,base,scale,phase:i*2.4+radius};
        sets[i%4].push(mount);mounts.push(mount);
      }
    }
    const poles=new THREE.InstancedMesh(new THREE.CylinderGeometry(.022,.022,1,9),
      new THREE.MeshStandardMaterial({color:0xd3ae69,roughness:.32,metalness:.32}),mounts.length);
    mounts.forEach(({x,z,base},i)=>{
      const top=base>3?5.36:5.47,low=base-.11;
      this.pose.position.set(x,(low+top)/2,z);this.pose.scale.set(1,top-low,1);
      this.pose.updateMatrix();poles.setMatrixAt(i,this.pose.matrix);
    });
    this.rotor.add(poles);
    const coats=['#efdfc3','#d6bb92','#956144','#5c514a'],saddles=['#9b3034','#3d7772','#527fa0','#844456'];
    const finish=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.48});
    this.rows=sets.map((positions,index)=>{
      const mesh=new THREE.InstancedMesh(horseGeometry(coats[index],saddles[index]),finish,positions.length);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,2.9,0),6.2);
      this.rotor.add(mesh);return {mesh,positions};
    });
    this.update(0);
  }
  update(time,viewer){
    const origin=this.rotor.position;
    if(viewer&&(viewer.x-origin.x)**2+(viewer.z-origin.z)**2>120**2)return;
    this.rotor.rotation.y=this.orientation-time*.19;
    for(const {mesh,positions} of this.rows){
      positions.forEach(({x,z,angle,base,scale,phase},i)=>{
        this.pose.position.set(x,base+.20*(1+Math.sin(time*1.32+phase)),z);
        this.pose.rotation.set(0,-angle-Math.PI/2,0);this.pose.scale.setScalar(scale);
        this.pose.updateMatrix();mesh.setMatrixAt(i,this.pose.matrix);
      });
      mesh.instanceMatrix.needsUpdate=true;
    }
  }
}
