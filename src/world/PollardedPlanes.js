import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {addCourtWells,courtPlane} from './CourtTreeWells.js';
import {branchGeometry} from './EntranceTree.js';

// Fine shoots grow alternately along a crooked leader. One tapered mesh
// serves the whole row; the silhouettes stay visible against the windows.
function winterShoot(){
  const pieces=[];
  const append=(a,b,r0,r1)=>{
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start);
    const tube=new THREE.CylinderGeometry(r1,r0,delta.length(),5,1,true);
    tube.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));
    const mid=start.lerp(end,.5);tube.translate(mid.x,mid.y,mid.z);pieces.push(tube);
  };
  const nodes=[[0,0,0],[.22,.23,.04],[.49,.37,-.03],[.68,.65,-.08],[.84,.88,-.035]];
  for(let i=1;i<nodes.length;i++){
    append(nodes[i-1],nodes[i],.019-.003*(i-1),.019-.003*i);
    const [x,y,z]=nodes[i],side=i%2 ? 1 : -1;
    const joint=[x+.025,y+.23,z+side*.21];
    append(nodes[i],joint,.011,.007);
    append(joint,[x+.12,y+.49,z+side*.35],.007,.002);
    if(i<4)append(joint,[x-.065,y+.36,z+side*.37],.006,.002);
  }
  const mesh=mergeGeometries(pieces);
  for(const g of pieces)g.dispose();
  return mesh;
}

// Short pendulous fruit stalks are visible against the light upper windows.
// The stem starts at the third node of the shared winter shoot.
function winterFruit(){
  const stalk=new THREE.CylinderGeometry(.004,.004,.132,4,1,true).translate(0,-.066,0);
  const ball=new THREE.SphereGeometry(.027,6,4).translate(0,-.141,0);
  const geometry=mergeGeometries([stalk,ball]);
  stalk.dispose();ball.dispose();
  return geometry;
}

// Dead.rabbit's bocce-court photo, April 2021. The curb trees fork below
// the green row across Steuart, then spread into old knuckles and bare shoots.
export class PollardedPlanes {
  constructor() {
    this.stems = [];
    this.twigs = [];
    this.crowns = [];
    this.courtTrees = [];
  }

  add(x,z,random,variation,limb) {
    const sprays=[],fruit=[];
    const court=courtPlane(x,'pollarded');
    this.crowns.push({x,z,sprays,fruit});
    const addShoot=(p,yaw,roll,size)=>{
      const rotation=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,-yaw,roll,'YXZ'));
      const pose=new THREE.Matrix4().compose(p,rotation,new THREE.Vector3(size,size,size));
      sprays.push(pose);
      if(court && sprays.length%3===1){
        const knot=new THREE.Vector3(.68,.65,-.08).applyMatrix4(pose);
        fruit.push(new THREE.Matrix4().makeScale(1,.84+.21*size,1).setPosition(knot));
      }
    };
    const lean=(random()-.5)*.7;
    const fork=new THREE.Vector3(x+(random()-.5)*.35,3+random(),z);
    fork.x+=(variation()-.5)*.82;
    fork.z+=(variation()-.5)*.47;
    fork.y-=.45+variation()*.50;
    const radius=.21+variation()*.055;
    const branches=[];
    const stem=(path,sides)=>{
      if(court)branches.push(path);
      this.stems.push(branchGeometry(path,sides));
    };
    const trunk=[[x,-.025,z,radius*1.36],
      [x+.025,.26,z,radius],[x+(fork.x-x)*.27,1.25,z+.035,radius*.87],
      [...fork.toArray(),radius*.78]];
    if(court){
      this.courtTrees.push({x,z,branches});
      // One continuous sweep from the root flare to the fork. Ease the
      // lean in above head height, inside the same collision envelope.
      const path=[trunk[0],[x+.012,.115,z,radius*1.15],trunk[1],
        [x+.03,.59,z+.014,radius*.94],[x+(fork.x-x)*.15,1.25,z+.035,radius*.87],
        [x+(fork.x-x)*.29,1.72,z+.024,radius*.82],
        [...fork.clone().lerp(new THREE.Vector3(x,1.72,z),.23).toArray(),radius*.88],
        [...fork.toArray(),radius*.99],
        [fork.x,fork.y+.14,fork.z,.01]];
      const wood=branchGeometry(path,28);
      const {position:pos,uv}=wood.attributes;
      for(let i=0;i<pos.count;i++){
        const dx=pos.getX(i)-x,dz=pos.getZ(i)-z;
        const a=Math.atan2(dz,dx);
        // Five buttresses narrow into twisted flutes above the grate.
        // Keep the toe inside the iron's 40 cm radius opening.
        const y=pos.getY(i),t=1-THREE.MathUtils.smoothstep(y,.02,.76);
        const ridge=Math.pow(.5+.5*Math.cos(5*a+x+.95*y+.56*Math.sin(3*a-z)),2);
        const k=1+t*(.32*ridge-.077+.024*Math.sin(7*a+x+1.3*y));
        const limit=THREE.MathUtils.lerp(.387,.29,THREE.MathUtils.smoothstep(y,.05,.34));
        const scale=y<.35 ? Math.min(k,limit/Math.hypot(dx,dz)) : k;
        pos.setXYZ(i,x+dx*scale,y,z+dz*scale);
        // Offset the peeling plates independently of the shared street RNG.
        uv.setXY(i,uv.getX(i)+x*.137,uv.getY(i)*1.24+z*.71);
      }
      wood.computeVertexNormals();
      wood.userData.rootFlare=true;
      this.stems.push(wood);
      branches.push(path);
    }else stem(trunk,9);

    const start=random()*Math.PI, leaders=[];
    const axis=new THREE.Vector3(Math.cos(start),0,Math.sin(start));
    for(const side of [-1,1]){
      const crotch=fork.clone().addScaledVector(axis,side*(.52+.48*variation()));
      crotch.y+=.94+.53*variation();
      const knee=fork.clone().lerp(crotch,.49);
      knee.x+=lean*.36;
      const end=crotch.clone().addScaledVector(axis,side*.43);
      end.y+=.56+.46*variation();
      leaders.push(end);
      if(court){
        // In the court view the old horizontal limbs spread below
        // the upright leaders. Fit an unequal pair to each existing fork.
        // Lengths and pollard head sizes are estimates against the lamps.
        const phase=x*1.71+side*2.3;
        const reach=1.86+.44*Math.sin(phase);
        const yaw=start+(side>0?0:Math.PI)+.85+.35*Math.cos(phase);
        const offset=(p,angle,d,h)=>p.clone().add(new THREE.Vector3(d*Math.cos(angle),h,d*Math.sin(angle)));
        const sweep=offset(crotch,yaw-.26,.52,-.13);
        const spur=offset(crotch,yaw,reach*.64,.19);
        const tip=offset(spur,yaw+.38,reach*.4,.37+.23*Math.cos(phase));
        const knuckle=offset(tip,yaw+.24,.16,.19);
        stem([[...crotch.toArray(),.104],[...sweep.toArray(),.076],
          [...spur.toArray(),.065],[...tip.toArray(),.087],[...knuckle.toArray(),.036]],8);
        // Crooked secondary forks carry short fans across the windows.
        for(const turn of [-1,1]){
          const angle=yaw+turn*(.71+.18*Math.sin(phase));
          const base=turn<0?spur:tip;
          const bend=offset(base,angle,.57,.12+turn*.18);
          const outer=offset(bend,angle-.33*turn,.51,.30+.21*Math.sin(phase));
          stem([[...base.toArray(),.052],[...bend.toArray(),.039],[...outer.toArray(),.018]],5);
          addShoot(bend,angle+turn*.86,-.58,.89);
          addShoot(outer,angle,-.33,1.12);
          addShoot(outer,angle-turn*.68,.23,.77);
        }
        addShoot(knuckle,yaw,-.31,1.26);
        addShoot(knuckle,yaw+.71,.57,1.15);
        addShoot(tip,yaw-.42,.18,1.02);
        // Round off the fork under the shared branch junction. No
        // extra random draws, so trees away from the courts stay put.
        const root=fork.clone().lerp(knee,-.24);
        stem([[...root.toArray(),radius*.5],[...fork.toArray(),radius*.74],
          [...knee.toArray(),radius*.60],[...crotch.toArray(),radius*.70],
          [...crotch.clone().lerp(end,.27).toArray(),radius*.49],[...end.toArray(),radius*.42]],10);
      }else{
        stem([[...fork.toArray(),radius*(side>0?.70:.55)],
          [...knee.toArray(),radius*.60],[...crotch.toArray(),radius*.51],[...end.toArray(),radius*.39]],8);
      }
    }
    for(let i=0;i<7;i++){
      const angle=start+i*Math.PI*2/7+random()*.6;
      const dx=Math.cos(angle),dz=Math.sin(angle),spread=4.4*(.5+random()*.5);
      const base=leaders[dx*axis.x+dz*axis.z>0?1:0];
      const elbow=base.clone().add(new THREE.Vector3(dx*spread*.46,.36+random()*.75,dz*spread*.46));
      const tip=new THREE.Vector3(x+dx*spread,fork.y+3.45+random()*1.65,z+dz*spread);
      const bend=elbow.clone().lerp(tip,.39);
      bend.x-=dz*(.25+.4*variation());
      bend.z+=dx*(.22+.25*variation());
      bend.y-=.35;
      const head=tip.clone().lerp(bend,.08),girth=.078+.037*variation();
      // The old heading cuts flare just below a cluster of thinner shoots.
      const collar=tip.clone().lerp(bend,.18);
      stem([[...base.toArray(),girth],[...elbow.toArray(),girth*.89],
        [...bend.toArray(),girth*.70],[...collar.toArray(),girth*.88],[...head.toArray(),girth*1.19],[...tip.toArray(),girth*.71]],7);

      const sideYaw=angle+(i%2===0?1:-1)*(.62+.46*variation());
      const outward=new THREE.Vector3(Math.cos(sideYaw),0,Math.sin(sideYaw));
      const crook=bend.clone().addScaledVector(outward,.82+.55*variation());
      crook.y+=.20+.42*variation();
      const spur=crook.clone().addScaledVector(outward,.60+.51*variation());
      spur.y+=.38+.76*variation();
      stem([[...bend.toArray(),girth*.64],[...crook.toArray(),.053],
        [...spur.toArray(),.037]],5);
      // Lower lateral sprays project across the green canopy as seen from
      // the courts. Keep the gaps below the main fork and between crowns.
      addShoot(crook,sideYaw+.61,-.38,1.12);
      addShoot(spur,sideYaw-.46,-.20,1.37);
      for(const turn of [-.48,.37]){
        const end=spur.clone().add(new THREE.Vector3(Math.cos(sideYaw+turn)*.89,
          .50+.58*variation(),Math.sin(sideYaw+turn)*.89));
        limb(this.twigs,spur,end,.028);
      }
      for(let j=0;j<5;j++){
        const theta=angle+j*1.9+(variation()-.5)*.7,lift=1+random(),reach=.68+.24*j;
        const sx=Math.cos(theta),sz=Math.sin(theta);
        const knot=tip.clone().add(new THREE.Vector3(sx*reach,.65+lift*.3,sz*reach));
        const end=knot.clone().add(new THREE.Vector3(sx*.55+dx*.25,lift,sz*.55+dz*.25));
        limb(this.twigs,tip,knot,.052);
        const bend=knot.clone().lerp(end,.57);
        bend.x+=sz*(variation()-.5)*.46;
        bend.z-=sx*(variation()-.5)*.46;
        limb(this.twigs,knot,bend,.035);
        limb(this.twigs,bend,end,.024);
        const bud=end.clone().add(new THREE.Vector3(-sz*.32,.65+variation()*.35,sx*.32));
        limb(this.twigs,end,bud,.013);
        limb(this.twigs,end,end.clone().add(new THREE.Vector3(Math.cos(theta+.72)*.51,
          .56,Math.sin(theta+.72)*.51)),.021);
        const lateral=knot.clone().add(new THREE.Vector3(Math.cos(theta-.83)*.82,
          .56+variation()*.47,Math.sin(theta-.83)*.82));
        if(court && j%2){
          // Stagger short outer sprays across the taller leaders. They
          // share the existing winter shoot geometry and distance cutoff.
          addShoot(bend,theta+1.27,.11+.16*Math.sin(i+x),.80);
          addShoot(end,theta-.83,.07,.94);
        }
        addShoot(lateral,theta-.41,-.14,.94+.095*j);
        if(j%2===0)addShoot(end,theta+.44,.25,.92+.10*j);
        limb(this.twigs,knot,lateral,.029);
        limb(this.twigs,lateral,lateral.clone().add(new THREE.Vector3(sx*.45,.56,sz*.45)),.015);
      }
    }
  }

  finish(group,baseBark,batch) {
    if(!this.stems.length)return;
    addCourtWells(group,this.courtTrees);
    const bark=baseBark.clone();
    const plates=new THREE.TextureLoader().load(new URL('./textures/steuart-plane-bark.webp',import.meta.url).href);
    plates.colorSpace=THREE.SRGBColorSpace;plates.wrapS=plates.wrapT=THREE.RepeatWrapping;plates.anisotropy=4;
    bark.map=plates;bark.bumpMap=plates;bark.bumpScale=.0028;bark.emissive.set('#252827');
    const geometry=mergeGeometries(this.stems);
    // Occlusion rises a short way up the collar, strongest at soil level.
    const colors=new Uint8Array(3*geometry.attributes.position.count).fill(255);
    let offset=0;
    for(const stem of this.stems){
      const pos=stem.attributes.position;
      if(stem.userData.rootFlare){
        for(let i=0;i<pos.count;i++){
          const light=80+175*THREE.MathUtils.smoothstep(pos.getY(i),.02,.46);
          colors.fill(light,offset+3*i,offset+3*i+3);
        }
      }
      offset+=3*pos.count;
    }
    bark.vertexColors=true;
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
    const stems=new THREE.Mesh(geometry,bark);
    stems.name='Steuart pollarded plane trees';
    stems.castShadow=stems.receiveShadow=true;
    group.add(stems);
    const shootBark=new THREE.MeshStandardMaterial({color:'#6d6a61',roughness:.97});
    batch(new THREE.CylinderGeometry(.63,1,1,5),shootBark,this.twigs);
    const shoot=winterShoot(),pods=winterFruit();
    const husk=new THREE.MeshStandardMaterial({color:'#503c2b',roughness:1});
    // Cull fine wood in sections of four trees. Their meters-wide scaffolds
    // remain in the original merged mesh at every viewing distance.
    for(let i=0;i<this.crowns.length;i+=4){
      const row=this.crowns.slice(i,i+4);
      const matrices=row.flatMap(crown=>crown.sprays);
      const detail=new THREE.InstancedMesh(shoot,shootBark,matrices.length);
      const center=new THREE.Vector3((row[0].x+row.at(-1).x)/2,5,(row[0].z+row.at(-1).z)/2);
      const local=new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z);
      matrices.forEach((pose,k)=>detail.setMatrixAt(k,pose.premultiply(local)));
      detail.computeBoundingSphere();
      const fruit=row.flatMap(crown=>crown.fruit);
      if(fruit.length){
        const podsInRow=new THREE.InstancedMesh(pods,husk,fruit.length);
        podsInRow.name='Court plane seed heads';
        fruit.forEach((pose,k)=>podsInRow.setMatrixAt(k,pose.premultiply(local)));
        detail.add(podsInRow);
      }
      const lod=new THREE.LOD();lod.name='Steuart winter shoots';lod.position.copy(center);
      lod.addLevel(detail,0);lod.addLevel(new THREE.Group(),95,.12);group.add(lod);
    }
  }
}
