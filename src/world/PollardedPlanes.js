import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {branchGeometry} from './EntranceTree.js';

// Dead.rabbit's bocce-court photo, April 2021. The curb trees fork below
// the green row across Steuart, then spread into old knuckles and bare shoots.
export class PollardedPlanes {
  constructor() {
    this.stems = [];
    this.twigs = [];
  }

  add(x,z,random,variation,limb) {
    const lean=(random()-.5)*.7;
    const fork=new THREE.Vector3(x+(random()-.5)*.35,3+random(),z);
    fork.x+=(variation()-.5)*.82;
    fork.z+=(variation()-.5)*.47;
    fork.y-=.45+variation()*.50;
    const radius=.21+variation()*.055;
    this.stems.push(branchGeometry([[x,-.025,z,radius*1.36],
      [x+.025,.26,z,radius],[x+(fork.x-x)*.27,1.25,z+.035,radius*.87],
      [...fork.toArray(),radius*.78]],9));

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
      this.stems.push(branchGeometry([[...fork.toArray(),radius*(side>0?.70:.55)],
        [...knee.toArray(),radius*.60],[...crotch.toArray(),radius*.51],[...end.toArray(),radius*.39]],8));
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
      this.stems.push(branchGeometry([[...base.toArray(),girth],[...elbow.toArray(),girth*.89],
        [...bend.toArray(),girth*.70],[...head.toArray(),.091],[...tip.toArray(),.062]],7));

      const sideYaw=angle+(i%2===0?1:-1)*(.62+.46*variation());
      const outward=new THREE.Vector3(Math.cos(sideYaw),0,Math.sin(sideYaw));
      const crook=bend.clone().addScaledVector(outward,.82+.55*variation());
      crook.y+=.20+.42*variation();
      const spur=crook.clone().addScaledVector(outward,.60+.51*variation());
      spur.y+=.38+.76*variation();
      this.stems.push(branchGeometry([[...bend.toArray(),girth*.64],[...crook.toArray(),.053],
        [...spur.toArray(),.037]],5));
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
        limb(this.twigs,knot,lateral,.029);
        limb(this.twigs,lateral,lateral.clone().add(new THREE.Vector3(sx*.45,.56,sz*.45)),.015);
      }
    }
  }

  finish(group,baseBark,batch) {
    if(!this.stems.length)return;
    const bark=baseBark.clone();
    bark.emissive.set('#393b39');
    const stems=new THREE.Mesh(mergeGeometries(this.stems),bark);
    stems.name='Steuart pollarded plane trees';
    stems.castShadow=stems.receiveShadow=true;
    group.add(stems);
    batch(new THREE.CylinderGeometry(.63,1,1,5),bark,this.twigs);
  }
}
