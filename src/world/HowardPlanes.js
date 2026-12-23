import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {branchGeometry} from './EntranceTree.js';
import {treeWellCasting} from './CourtTreeWells.js';

// The view down Howard from Spear shows a narrow clear bole, a fork
// above the traffic head and loose fans of smaller branches. Heights,
// root flutes and iron sections are estimated. Retain the surveyed sites.
export class HowardPlanes {
  trees=[];
  parts=[];

  stem(x,z,near,round,fork,leader,random){
    const tree={x,z,near,round,random,paths:[],leaders:[]};
    this.trees.push(tree);
    const radius=.143+.024*random();
    const sway=(random()-.5)*.056;
    const path=[[x,-.02,z,.226],[x,.14,z,.169],[x,.46,z+sway,radius],
      [x+sway,1.3,z,radius*.91],[x,2.05,z-sway,radius*.86],
      [x+.53*(fork.x-x),2.56,z,radius*.84],[...fork.toArray(),radius]];
    const stem=branchGeometry(path,24);
    const {position,uv}=stem.attributes;
    for(let i=0;i<position.count;i++){
      const dx=position.getX(i)-x,dz=position.getZ(i)-z,h=position.getY(i);
      const angle=Math.atan2(dz,dx);
      const ridge=(.5+.5*Math.cos(5*angle+z+h+.75*Math.sin(3*angle)))**2;
      const flare=1+(.30*ridge-.05)*(1-THREE.MathUtils.smoothstep(h,0,.48));
      position.setXYZ(i,x+flare*dx,h,z+flare*dz);
      uv.setXY(i,uv.getX(i)+z*.37,uv.getY(i)*1.2+x*.17);
    }
    stem.computeVertexNormals();
    this.parts.push(stem);
    tree.paths.push(path);
    tree.lift=random()*1.65-.75;
    if(leader){
      this.branch(tree,[[...fork.toArray(),radius],[...leader.toArray(),.065]]);
    }else{
      // On the lower row, divide the trunk into three unequal leaders.
      // The smaller branches fork off them at different heights.
      for(let i=0;i<3;i++){
        const angle=2.094*i+z;
        const end=fork.clone().add(new THREE.Vector3(.44*Math.cos(angle),
          .63+random()*.92,.68*Math.sin(angle)));
        const bend=fork.clone().lerp(end,.52);
        bend.x+=.17*(random()-.5);
        this.branch(tree,[[...fork.toArray(),.108],[...bend.toArray(),.094],[...end.toArray(),.078]]);
        tree.leaders.push(end);
      }
    }
    return tree;
  }

  branch(tree,path){
    this.parts.push(branchGeometry(path,7));
    tree.paths.push(path);
  }

  // Shift the forks independently of the shared street seed. Small
  // sprays reuse the existing branch and leaf instances.
  bough(tree,base,knee,tip,dz,wood,limb){
    const {random}=tree;
    tip.y+=tree.lift+random()*1.7-.85;
    tip.z+=dz*.85;
    knee.z+=dz*.42;
    if(tree.leaders.length){
      const distance=p=>p.distanceToSquared(tip);
      base=tree.leaders.reduce((a,b)=>distance(a)<distance(b)?a:b);
      knee.y=Math.max(knee.y,base.y+.28);
      tip.y=Math.max(tip.y,knee.y+.46);
    }
    const angle=Math.atan2(tip.z-base.z,tip.x-base.x);
    const offset=(a,dir,d,h)=>a.clone().add(new THREE.Vector3(d*Math.cos(dir),h,d*Math.sin(dir)));
    const hand=random()<.5 ? 1 : -1;
    const side=angle+hand*1.15;
    const crook=offset(knee.clone().lerp(tip,.43),side,.14+random()*.32,.02);
    this.branch(tree,[[...base.toArray(),.078],[...knee.toArray(),.062],
      [...crook.toArray(),.037],[...tip.toArray(),.009]]);
    for(const [start,yaw] of [[knee,side],[crook,angle-hand*.94]]){
      const joint=offset(start,yaw,.39+.54*random(),.24+.47*random());
      const end=offset(joint,yaw+.42*hand,.32+.44*random(),.46+.37*random());
      limb(wood,start,joint,.038);
      limb(wood,joint,end,.024);
      for(const direction of [-1,1]){
        const shoot=offset(joint,yaw+direction,.31+.25*random(),.18+.41*random());
        limb(wood,joint,shoot,.016);
        limb(wood,shoot,offset(shoot,yaw+.7*direction,.23,.29+.27*random()),.009);
        limb(wood,end,offset(end,yaw+direction,.22+.34*random(),.25+.39*random()),.012);
      }
    }
  }

  // Short outer sprays break up the clear space between the main
  // leaf clusters. Keep their bases on the coarse limbs at distance.
  spray(tree,knee,tip,crowns,colors){
    const {random}=tree;
    const size=.55+.5*random();
    const center=knee.clone().lerp(tip,.07+.22*random());
    for(let i=0;i<2;i++){
      const q=new THREE.Quaternion().setFromEuler(new THREE.Euler(
        random()-.4,tree.z+i*1.57,random()-.5,'YXZ'));
      crowns.push(new THREE.Matrix4().compose(center,q,new THREE.Vector3(size,size*.78,1)));
      colors.push(new THREE.Color().setHSL(.17+.06*random(),.32,.49+.08*random(),THREE.SRGBColorSpace));
    }
  }

  finish(group,bark){
    if(!this.trees.length)return;
    const material=bark.clone();
    material.color.set('#e4ddcb');
    material.emissive.set('#574936');
    material.emissiveIntensity=.26;
    const geometry=mergeGeometries(this.parts);
    // Soil darkens the flutes at the foot of the tree, even when
    // dynamic shadows are disabled on the street camera.
    const pos=geometry.attributes.position;
    const colors=new Float32Array(3*pos.count);
    for(let i=0;i<pos.count;i++){
      const t=THREE.MathUtils.smoothstep(pos.getY(i),.01,.43);
      colors.fill(.19+.81*t,3*i,3*i+3);
    }
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    material.vertexColors=true;
    const wood=new THREE.Mesh(geometry,material);
    wood.name='Howard plane trunks and forks';
    wood.castShadow=wood.receiveShadow=true;
    group.add(wood);
    for(const g of this.parts)g.dispose();
    const iron=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.82,side:THREE.DoubleSide});
    for(const round of [false,true]){
      const row=this.trees.filter(t=>t.round===round);
      if(!row.length)continue;
      const wells=new THREE.InstancedMesh(treeWellCasting(round),iron,row.length);
      row.forEach(({x,z},i)=>wells.setMatrixAt(i,new THREE.Matrix4().makeTranslation(x,0,z)));
      wells.name=round?'Howard round grates':'Howard square grates';
      wells.receiveShadow=true;
      group.add(wells);
    }
    group.add(contactShade(this.trees));
  }
}

// The near walk already receives moving shadows. Project a short, soft
// lower trunk shadow on both pavements and darken the exposed root pocket.
// One atlas clips each projection to its side of the curb.
function contactShade(trees){
  const canvas=document.createElement('canvas');
  const width=4,depth=6,scale=48;
  canvas.width=width*scale*trees.length;canvas.height=depth*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  const vertices=[],uv=[];
  trees.forEach(({x,z,near,paths},i)=>{
    const left=near ? -.74 : -3.21;
    ctx.save();
    ctx.translate(width*i,0);
    ctx.beginPath();ctx.rect(0,0,width,depth);ctx.clip();
    ctx.translate(-left,depth-1);
    ctx.lineCap='round';
    for(const path of paths){
      const h=path[0][1];
      if(h>4)continue;
      ctx.filter=h>2?'blur(4px)':'blur(2px)';
      ctx.strokeStyle='rgba(0,0,0,'+(.52-.09*h)+')';
      ctx.lineWidth=path[0][3]+path[1][3]+.045;
      ctx.beginPath();
      for(const [a,y,b] of path)ctx.lineTo(a-x+.30*y/.62,b-z-.72*y/.62);
      ctx.stroke();
    }
    ctx.filter='none';
    const shade=ctx.createRadialGradient(0,0,.12,0,0,1.17);
    shade.addColorStop(0,'rgba(0,0,0,.97)');
    shade.addColorStop(.28,'rgba(0,0,0,.56)');
    shade.addColorStop(.68,'rgba(0,0,0,.19)');
    shade.addColorStop(1,'transparent');
    ctx.fillStyle=shade;
    ctx.fillRect(-1.2,-1.2,2.4,2.4);
    ctx.globalCompositeOperation='destination-in';
    for(const [dx,dz] of [[width,0],[0,depth]]){
      const fade=ctx.createLinearGradient(left,1-depth,left+dx,1-depth+dz);
      for(const t of [0,.09,.92,1])fade.addColorStop(t,t===0||t===1?'transparent':'black');
      ctx.fillStyle=fade;ctx.fillRect(left,1-depth,width,depth);
    }
    ctx.restore();
    for(const [u,v] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
      vertices.push(x+left+u*width,.022,z+1-v*depth);
      uv.push((i+u)/trees.length,v);
    }
  });
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  const map=new THREE.CanvasTexture(canvas);
  map.anisotropy=4;
  const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    map,transparent:true,depthWrite:false,opacity:.72,toneMapped:false
  }));
  mesh.name='Howard plane contact shadows';
  return mesh;
}
