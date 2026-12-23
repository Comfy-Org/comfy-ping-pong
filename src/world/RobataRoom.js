import * as THREE from 'three';

const ZONE = { id: 'robata', name: 'Ozumo · Robata Dining Room' };
const LEFT = 2.1, RIGHT = 13.95, END = 25.4;
const LEVEL = .75, CEILING = 4.33;
const TABLE = { u: 10.9, d: 19.86, length: 7.85, width: 1.05 };

// The long table and illuminated hearth face the same public aisle.
// The event floor plan gives their relationship; the dimensions here are estimated.
export class RobataRoom {
  constructor(hotel, start, stair) {
    this.hotel = hotel;
    this.wall = hotel.front;
    this.start = start;
    this.stair = stair;
    this.floorZone = ZONE;
  }

  contains(u, depth) {
    return depth >= this.start && depth < END && u > LEFT && u < RIGHT;
  }

  cutPartyWalls(batch) {
    // Both mapped building shells cross the restaurant at ground level.
    // The opening stays inside the new room's floor, ceiling and wall thickness.
    const bounds = this.hotel.bounds(LEFT+.03, RIGHT-.03, this.start-.02, END-.03);
    batch.cutBox(bounds, LEVEL-.015, CEILING+.02);
  }

  addWalkingArea(rects, cameras) {
    const {hotel, stair, start} = this;
    for(const box of [hotel.bounds(stair.left+.36, stair.right-.36, start-.8,start+.75),
      hotel.bounds(LEFT+.46,RIGHT-.48,start+.38,END-.46)]) {
      rects.push(box);
      cameras.push({...box, top:CEILING-.12});
    }
  }

  build() {
    const h = this.hotel, w = this.wall;
    const darkMetal = new THREE.MeshStandardMaterial({color:'#3f3630',metalness:.22,roughness:.65,side:THREE.DoubleSide});
    const paper = new THREE.MeshStandardMaterial({color:'#ead8b0',emissive:'#ca9048',side:THREE.DoubleSide});
    w.box(h.floor,LEFT,RIGHT,LEVEL-.12,LEVEL,-END,-this.start);
    w.box(h.black,LEFT,RIGHT,CEILING,CEILING+.15,-END,-this.start);
    w.box(h.black,LEFT-.08,LEFT,LEVEL,CEILING,-END,-this.start);
    w.box(darkMetal,RIGHT,RIGHT+.09,LEVEL,CEILING,-END,-this.start);
    w.panel(h.wood,LEFT,RIGHT,LEVEL,CEILING,-END);
    // Complete both shoulders of the opening between the low lounge and the raised floor.
    w.panel(darkMetal,LEFT,this.stair.left,LEVEL,CEILING,-this.start);
    w.panel(darkMetal,this.stair.right,RIGHT,LEVEL,CEILING,-this.start);
    for (let d=this.start+1;d<END;d+=1.46)
      w.box(h.black,RIGHT-.009,RIGHT+.01,LEVEL,CEILING,-d-.012,-d);
    for (const u of [4.0,7.3,11.8]) w.box(darkMetal,u,u+.15,CEILING-.19,CEILING,-END,-this.start);
    for (const d of [15.2,18.6,22.0,24.8]) w.box(darkMetal,LEFT,RIGHT,CEILING-.12,CEILING,-d-.13,-d);

    this.bottleWall();
    this.longTable();
    this.hearth(darkMetal);
    for (const [u,d] of [[12.94,15.55],[12.9,24.43],[3.3,24.25]]) {
      h.furniture(h.black,u-.23,u+.23,LEVEL,LEVEL+.12,d-.23,d+.23,'floor lamp');
      h.furniture(paper,u-.16,u+.16,LEVEL+.12,LEVEL+1.8,d-.16,d+.16);
      h.furniture(darkMetal,u-.17,u+.17,LEVEL+1.8,LEVEL+1.83,d-.17,d+.17);
    }
    // Stone joints across the aisle remain visible from the landing.
    for(let d=this.start+1.2;d<END;d+=1.2)
      w.box(h.shared.joint,LEFT,RIGHT,LEVEL,LEVEL+.0015,-d-.009,-d);
    this.floorLight();
  }

  floorLight() {
    const width=RIGHT-LEFT, length=END-this.start, c=document.createElement('canvas');
    c.width=512; c.height=512;
    const ctx=c.getContext('2d');
    ctx.fillStyle='#615b53'; ctx.fillRect(0,0,c.width,c.height);
    const scaleX=c.width/width, scaleY=c.height/length;
    for (const [u,d,r] of [[13,15.55,2.9],[12.9,24.43,3],[3.3,24.25,2.3],[3.35,19.8,2.5]]) {
      const x=(u-LEFT)*scaleX, y=(END-d)*scaleY;
      const grad=ctx.createRadialGradient(x,y,0,x,y,r*scaleX);
      grad.addColorStop(0,'rgba(251,194,106,.70)');grad.addColorStop(1,'rgba(251,194,106,0)');
      ctx.fillStyle=grad;ctx.fillRect(0,0,c.width,c.height);
    }
    ctx.strokeStyle='rgba(32,25,21,.38)'; ctx.lineWidth=.75;
    for(let y=0;y<512;y+=1.2*scaleY) {
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(512,y);ctx.stroke();
    }
    for(let x=0;x<512;x+=.9*scaleX) {
      ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,512);ctx.stroke();
    }
    const map=new THREE.CanvasTexture(c); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(width,length),new THREE.MeshStandardMaterial({map,roughness:.74}));
    plane.rotation.x=-Math.PI/2;plane.position.set((LEFT+RIGHT)/2,LEVEL+.003,-(this.start+END)/2);
    this.hotel.group.add(plane);
  }

  bottleWall() {
    // In the dining photograph a backlit bottle display terminates the view down the table.
    const h=this.hotel, w=this.wall, left=5.60, right=9.85, back=END-.08;
    const lighting=new THREE.MeshStandardMaterial({color:'#dec984',emissive:'#8f6930'});
    const glass=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.27});
    const shape=[[.054,0],[.065,.028],[.065,.205],[.034,.255],[.022,.28],[.022,.38]];
    const columns=23, rows=4;
    const bottles=new THREE.InstancedMesh(new THREE.LatheGeometry(shape.map(v=>new THREE.Vector2(...v)),9),glass,columns*rows);
    const labels=new THREE.InstancedMesh(new THREE.CylinderGeometry(.066,.066,.094,9),h.shared.trim,columns*rows);
    const m=new THREE.Matrix4(), colors=['#737c42','#84703d','#586c48','#986c42','#98a484'];
    w.box(h.black,left-.1,right+.1,LEVEL+.45,3.62,-END,-back+.06);
    for(let row=0;row<rows;row++){
      const y=1.43+row*.49;
      w.box(lighting,left,right,y,y+.41,-back+.07,-back+.08);
      w.box(h.wood,left,right,y-.07,y,-back,-back+.37);
      for(let col=0;col<columns;col++){
        const i=row*columns+col, u=left+.17+col*(right-left-.34)/(columns-1);
        bottles.setMatrixAt(i,m.makeTranslation(u,y,-back+.21));
        bottles.setColorAt(i,new THREE.Color(colors[(col+3*row)%colors.length]));
        labels.setMatrixAt(i,m.makeTranslation(u,y+.13,-back+.21));
      }
    }
    h.group.add(bottles,labels);
  }

  longTable() {
    const h=this.hotel, {u,d,width,length}=TABLE, near=d-length/2, far=d+length/2;
    h.furniture(h.wood,u-width/2,u+width/2,LEVEL+.71,LEVEL+.80,near,far,'communal table');
    for (const n of [near+.58,d,far-.58]) h.furniture(h.black,u-.35,u+.35,LEVEL,LEVEL+.72,n,n+.10);
    const c=document.createElement('canvas');c.width=256;c.height=1024;
    const ctx=c.getContext('2d'),data=ctx.createImageData(c.width,c.height);
    let seed=161;
    for(let x=0;x<c.width;x++)for(let y=0;y<c.height;y++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const wave=x+.85*Math.sin(y*.009+x*.015)+.3*Math.sin(y*.023);
      const fade=15*Math.cos(x*.046)+9*Math.sin(wave*1.8)+5*Math.sin(wave*.37)+(seed/4294967296-.5)*8;
      const k=(y*c.width+x)*4;
      data.data[k]=179+fade;data.data[k+1]=123+fade*.8;data.data[k+2]=65+fade*.55;data.data[k+3]=255;
    }
    ctx.putImageData(data,0,0);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
    const top=new THREE.Mesh(new THREE.PlaneGeometry(width,length),new THREE.MeshStandardMaterial({map,roughness:.45}));
    top.rotation.x=-Math.PI/2;top.position.set(u,LEVEL+.802,-d);h.group.add(top);

    const chair=new THREE.Group();
    const part=(geo,mat,x,y,z)=>{const mesh=new THREE.Mesh(geo,mat);mesh.position.set(x,y,z);chair.add(mesh);};
    const wood=h.wood;
    for(const x of [-.19,.19])for(const z of [-.18,.18])
      part(new THREE.CylinderGeometry(.025,.019,z>0?.70:.43,7),wood,x,z>0?.35:.215,z);
    part(new THREE.BoxGeometry(.44,.075,.44),h.black,0,.445,0);
    const back=new THREE.CatmullRomCurve3([[-.24,.64,0],[-.21,.71,.15],[0,.75,.225],[.21,.71,.15],[.24,.64,0]].map(v=>new THREE.Vector3(...v)));
    part(new THREE.TubeGeometry(back,16,.039,6,false),wood,0,0,0);
    const count=20, instances=chair.children.map(m=>new THREE.InstancedMesh(m.geometry,m.material,count));
    const plates=new THREE.InstancedMesh(new THREE.CylinderGeometry(.133,.103,.023,20),h.shared.trim,count);
    const napkins=new THREE.InstancedMesh(new THREE.BoxGeometry(.15,.032,.069),h.shared.dark,count);
    const glasses=new THREE.InstancedMesh(new THREE.LatheGeometry([[.035,0],[.036,.008],[.009,.014],[.009,.072],[.043,.105],[.046,.158],[.041,.18]].map(v=>new THREE.Vector2(...v)),12),
      new THREE.MeshStandardMaterial({color:'#d2cbba',transparent:true,opacity:.5,roughness:.2}),count);
    const chairPose=new THREE.Object3D(), m=new THREE.Matrix4();
    for(let i=0;i<count;i++) {
      const side=i%2?1:-1, n=near+.42+Math.floor(i/2)*(length-.84)/9;
      const seat=u+side*.96;
      chairPose.position.set(seat,LEVEL,-n);chairPose.rotation.y=side*Math.PI/2;chairPose.updateMatrix();
      chair.children.forEach((part,j)=>{part.updateMatrix();instances[j].setMatrixAt(i,m.multiplyMatrices(chairPose.matrix,part.matrix));});
      plates.setMatrixAt(i,m.makeTranslation(u+side*.33,LEVEL+.819,-n));
      napkins.setMatrixAt(i,m.makeTranslation(u+side*.33,LEVEL+.846,-n));
      glasses.setMatrixAt(i,m.makeTranslation(u+side*.15,LEVEL+.804,-n-.14));
      h.fixtures.push({...h.bounds(seat-.24,seat+.24,n-.24,n+.24),name:'Robata chair',top:LEVEL+.75});
    }
    h.group.add(...instances,plates,napkins,glasses);
  }

  hearth(metal) {
    const h=this.hotel, w=this.wall;
    h.furniture(h.copper,LEFT+.08,4.12,LEVEL,LEVEL+.90,16.6,22.6,'Robata kitchen counter');
    h.furniture(metal,LEFT+.05,4.18,LEVEL+.90,LEVEL+.98,16.55,22.65);
    h.furniture(h.black,LEFT+.05,4.27,3.15,3.43,16.4,22.8);
    h.furniture(metal,LEFT+.10,3.37,3.43,CEILING,17.25,22.05);
    const ember = new THREE.MeshStandardMaterial({color:'#87391f',emissive:'#983116',roughness:1});
    h.furniture(ember,2.73,3.93,LEVEL+.985,LEVEL+1.0,18.05,20.55);
    for(let n=18.05;n<=20.55;n+=.067)
      w.box(metal,2.71,3.96,LEVEL+1.008,LEVEL+1.03,-n-.023,-n);
    for(const n of [16.8,18.0,20.8,22.05])w.box(h.wood,4.12,4.13,LEVEL+.1,LEVEL+.80,-n-.42,-n);
  }
}
