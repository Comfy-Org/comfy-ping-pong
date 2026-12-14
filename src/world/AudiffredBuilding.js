import * as THREE from 'three';
import { facadeLettering } from './FacadeLettering.js';

// Real-world metres per tile keep the brick courses aligned around the corners.
function coursedMaterial(slate) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = slate ? '#343e44' : '#a08372';
  ctx.fillRect(0, 0, c.width, c.height);
  let seed = 1889;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const width = slate ? 64 : 48, rows = slate ? 6 : 12;
  const columns = Math.round(c.width / width), dx = c.width / columns, dy = c.height / rows;
  for (let y=0; y<rows; y++) {
    for (let x=0; x<columns; x++) {
      const u = (x - (y%2)*.5)*dx, v = y*dy, tone = Math.round(random()*23);
      ctx.fillStyle = slate ? `rgb(${63+tone},${73+tone},${79+tone})` : `rgb(${114+tone},${57+tone},${43+tone})`;
      for (const offset of [0,c.width]) {
        ctx.fillRect(u+offset, v, dx-1.8, dy-1.8);
      }
    }
  }
  const pixels=ctx.getImageData(0,0,c.width,c.height);
  for (let i=0;i<pixels.data.length;i+=4) {
    const grain=Math.round((random()-.5)*16);
    for(let j=0;j<3;j++) pixels.data[i+j]+=grain;
  }
  ctx.putImageData(pixels,0,0);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  return new THREE.MeshStandardMaterial({map,roughness:slate?.74:.91,side:THREE.DoubleSide});
}

class Cladding {
  constructor(material, width, height) {
    this.material=material; this.width=width; this.height=height;
    this.positions=[]; this.uv=[];
  }
  quad(a,b,c,d,length,height) {
    const u=length/this.width, v=height/this.height;
    this.positions.push(...a,...b,...c,...a,...c,...d);
    this.uv.push(0,0,u,0,u,v,0,0,u,v,0,v);
  }
  finish(group) {
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.computeVertexNormals();
    const mesh=new THREE.Mesh(g,this.material);
    mesh.castShadow=mesh.receiveShadow=true; group.add(mesh);
  }
}

// Cast-iron relief along the fascia. A continuous vine meets a rosette at each repeat.
function ironFrieze(w, left, right, trim, backing) {
  const lo=3.57, hi=4.01, repeat=Math.max(1,Math.round((right-left)/.48));
  w.panel(backing,left,right,lo,hi,.167);
  for(let i=0;i<repeat;i++){
    const span=(right-left)/repeat, u=left+span*(i+.5), y=(lo+hi)/2;
    for(let j=0;j<12;j++){
      const vine=(k,r)=>{const angle=k*Math.PI/6;
        return w.point(u+Math.cos(angle)*span*r,y+Math.sin(angle)*r*.30,.184);};
      w.batch.quad(trim,vine(j,.39),vine(j,.47),vine(j+1,.47),vine(j+1,.39));
    }
    for(let petal=0;petal<4;petal++){
      const angle=petal*Math.PI/2, p=(r,a)=>w.point(u+Math.cos(a)*r,y+Math.sin(a)*r,.188);
      w.batch.quad(trim,p(0,0),p(.076,angle-.5),p(.118,angle),p(.076,angle+.5));
    }
  }
}

function archedWindow(w, mid, half, glass, trim, sash) {
  const sill=4.28, spring=6.52, rise=.28;
  w.box(sash,mid-half-.055,mid+half+.055,sill,spring,0,.04);
  w.panel(glass,mid-half,mid+half,sill+.04,spring,.047);
  w.panel(sash,mid-half,mid+half,5.29,5.34,.053);
  w.box(trim,mid-half-.10,mid+half+.10,sill-.10,sill,0,.12);
  for (const edge of [mid-half,mid+half])
    w.box(trim,edge-.04,edge+.04,sill,spring,0,.095);
  const pt=(i,offset) => {
    const a=i*Math.PI/12;
    return w.point(mid+(half+offset)*Math.cos(a),spring+(rise+offset)*Math.sin(a),.093);
  };
  for (let i=0;i<12;i++){
    w.batch.triangle(glass,w.point(mid,spring,.093),pt(i,0),pt(i+1,0));
    w.batch.quad(trim,pt(i,0),pt(i,.085),pt(i+1,.085),pt(i+1,0));
  }
}

function dormer(w,u,glass,stone,sash) {
  const half=.48, low=8.04, high=9.85;
  w.box(stone,u-half-.10,u+half+.10,low,high,-.64,.055);
  w.panel(glass,u-half,u+half,low+.11,high-.075,.064);
  w.panel(sash,u-half,u+half,low+.91,low+.95,.075);
  w.box(stone,u-half-.13,u+half+.13,low-.08,low,-.40,.13);
  const triangle=(material,base,rise,width,depth) => w.batch.triangle(material,
    w.point(u-width,base,depth),w.point(u+width,base,depth),w.point(u,base+rise,depth));
  triangle(stone,high,.39,half+.17,.09);
  triangle(sash,high+.046,.22,half-.01,.095);
  triangle(stone,high+.065,.16,half-.11,.1);
  for (const sign of [-1,1]) {
    w.batch.quad(stone,w.point(u,high+.39,.09),w.point(u+sign*(half+.17),high,.09),
      w.point(u+sign*(half+.17),high,-.60),w.point(u,high+.39,-.60));
  }
}

export function buildAudiffred(parent, batch, sides, materials, height) {
  const group=new THREE.Group();
  group.name='Audiffred Building';
  const brick=new Cladding(coursedMaterial(false),2.65,.9);
  const roof=new Cladding(coursedMaterial(true),1.75,.90);
  const stone=materials.trim, iron=materials.dark, glass=materials.clearGlass;
  const awning=new THREE.MeshStandardMaterial({color:'#25303a',roughness:.92,side:THREE.DoubleSide});
  const eave=7.64, top=height-.23, roofRing=[];
  for (const w of sides) {
    const L=w.length, partyWall=w.tz<-.8;
    brick.quad(w.point(0,-.17,0),w.point(L,-.17,0),w.point(L,eave,0),w.point(0,eave,0),L,eave+.17);
    const a=w.point(.86,top,-.86), b=w.point(L-.86,top,-.86);
    roof.quad(w.point(0,eave,0),w.point(L,eave,0),b,a,L,top-eave);
    roofRing.push([a[0],a[2]]);
    w.box(stone,.86,L-.86,top,height,-.90,-.81);
    if(partyWall) continue;
    const long=L>25, n=long?12:4, bay=L/n;
    w.box(stone,0,L,3.43,4.15,0,.16);
    w.box(iron,0,L,3.46,3.51,.15,.19);
    w.box(stone,0,L,eave-.19,eave,0,.26);
    for(let u=.08;u<L-.1;u+=.19) w.box(stone,u,u+.073,eave-.29,eave-.18,.045,.22);
    for(let i=0;i<n;i++) {
      const left=i*bay, right=left+bay, mid=(left+right)/2;
      w.box(iron,left+.04,right-.04,.01,3.43,0,.11);
      const entry = !long && i===n-1;
      const glazing = materials.glass;
      w.panel(glazing,left+.19,right-.19,entry?.10:.80,3.26,.116);
      if (entry) {
        const halfDoor=.70;
        w.box(stone,left+.14,mid-halfDoor,.04,2.78,.12,.28);
        w.box(stone,mid+halfDoor,right-.14,.04,2.78,.12,.28);
        w.box(iron,mid-.027,mid+.027,.04,2.78,.12,.16);
        for(const u of [mid-.11,mid+.11])w.box(stone,u-.016,u+.016,.89,1.19,.16,.22);
      } else {
        w.panel(stone,left+.23,right-.23,.18,.68,.118);
        w.panel(iron,mid-.021,mid+.021,.72,2.80,.12);
      }
      for (const y of [3.15,3.22,3.32])w.box(stone,left,left+.22,y,y+.035,.12,.27);
      if(Math.abs(mid-L/2)>Math.min(6.3,L*.50)/2+bay*.48)
        ironFrieze(w,left+.055,right-.045,stone,iron);
      w.box(iron,left+.14,right-.14,2.78,2.84,.10,.15);
      w.box(stone,left+.035,left+.18,.05,3.36,.095,.20);
      w.box(stone,left,left+.22,3.24,3.41,.095,.27);
      const hasAwning=long || i<3;
      if(hasAwning) {
        w.batch.quad(awning,w.point(left+.15,3.22,.22),w.point(right-.15,3.22,.22),
          w.point(right-.15,2.86,1.08),w.point(left+.15,2.86,1.08));
        w.box(awning,left+.15,right-.15,2.71,2.86,1.05,1.08);
      }
      archedWindow(w,mid,bay*(i%3===0?.29:.19),glass,stone,iron);
      dormer(w,mid,glass,stone,iron);
      if (i>0 && i%3===0) {
        w.box(materials.joint,left-.17,left+.17,eave,top-.13,-.65,-.02);
        w.box(stone,left-.22,left+.22,top-.32,top-.16,-.75,.045);
      }
    }
    for(const end of [0,L-.32]) for(let row=0;row<10;row++)
      w.box(stone,end,end+(row%2?.25:.32),4.18+row*.34,4.34+row*.34,0,.065);
    facadeLettering(group,w,'The Audiffred Building',L/2,3.82,.173,Math.min(6.3,L*.50),.41,'#333233');
  }
  batch.floor(materials.joint,roofRing,height);
  brick.finish(group); roof.finish(group);
  batch.finish(group,'Cast iron storefront and dormers');
  parent.add(group);
}
