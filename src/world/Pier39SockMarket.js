// G-03 on Pier 39's lower-level leasing plan. Width, recess and rack depth
// are estimates from the photographed display windows and central entry.
import * as THREE from 'three';
import {printedDisplay} from './ShopFixtures.js';

const palettes=[
  ['#eee1bc','#ef3873','#22b5b1'],['#21232a','#a4c3da','#eee4d3'],
  ['#49404a','#a9cb49','#ed5994'],['#a91625','#f99e21','#f2d692'],
  ['#f1deae','#619b97','#d16c35'],['#302641','#966ca2','#e77cb9']
];

function knitSamples(){
  const canvas=document.createElement('canvas');
  canvas.width=768;canvas.height=256;
  const ctx=canvas.getContext('2d');
  for(const [i,[base,color,accent]] of palettes.entries()){
    ctx.save();ctx.translate(i*128,0);
    const fabric=new Path2D();
    fabric.moveTo(26,41);fabric.lineTo(99,43);fabric.lineTo(108,204);
    for(let toe=0;toe<5;toe++){
      const x=108-toe*17,tip=222+toe*3;
      fabric.quadraticCurveTo(x+2,tip,x-7,tip);
      fabric.quadraticCurveTo(x-16,tip+2,x-17,tip-9);
    }
    fabric.lineTo(23,158);fabric.closePath();
    ctx.save();ctx.clip(fabric);ctx.fillStyle=base;ctx.fillRect(0,0,128,256);
    for(let row=0;row<8;row++)for(let col=-1;col<3;col++){
      const x=col*56+(row%2)*28,y=61+row*36;
      ctx.fillStyle=(col+row+3)%3===0?base:row%2?color:accent;
      if(i>=4){ctx.fillRect(0,y,128,12);break;}
      ctx.beginPath();ctx.moveTo(x,y-35);ctx.lineTo(x+27,y);ctx.lineTo(x,y+35);ctx.lineTo(x-27,y);ctx.fill();
    }
    ctx.strokeStyle='rgba(254,246,214,.78)';ctx.setLineDash([2,4]);
    for(let x=-240;x<320;x+=56)for(const dx of [-200,200]){
      ctx.beginPath();ctx.moveTo(x,44);ctx.lineTo(x+dx,250);ctx.stroke();
    }
    ctx.setLineDash([]);ctx.strokeStyle='rgba(25,24,28,.20)';
    for(let x=1;x<128;x+=4){ctx.beginPath();ctx.moveTo(x,42);ctx.lineTo(x+4,249);ctx.stroke();}
    ctx.restore();
    ctx.fillStyle='#fff2d9';ctx.beginPath();ctx.roundRect(39,8,47,52,12);ctx.fill();
    ctx.fillStyle='#e64268';ctx.beginPath();ctx.roundRect(42,11,41,46,10);ctx.fill();
    ['#d72342','#facd28','#80b555','#51adcb','#a572ac'].forEach((ink,j)=>{
      ctx.fillStyle=ink;ctx.beginPath();ctx.arc(49+j*7,20-j%3*2,4,0,2*Math.PI);ctx.fill();
    });
    ctx.fillStyle='#fae2a8';ctx.fillRect(48,39,29,3);
    ctx.fillStyle='#28242a';ctx.beginPath();ctx.arc(62,13,2,0,2*Math.PI);ctx.fill();ctx.restore();
  }
  return canvas;
}

// One UV strip keeps the blue enamel, lamp pools and type continuous across
// the shallow bow. The jambs and returns stay three-dimensional at side angles.
function curvedSign(parent,frame,width,bow){
  const c=document.createElement('canvas');c.width=1536;c.height=256;
  const ctx=c.getContext('2d'),shade=ctx.createLinearGradient(0,0,0,c.height);
  shade.addColorStop(0,'#163b78');shade.addColorStop(.35,'#147dc0');shade.addColorStop(1,'#16467e');
  ctx.fillStyle=shade;ctx.fillRect(0,0,c.width,c.height);
  for(const t of [.20,.39,.60,.80]){
    ctx.save();ctx.translate(c.width*t,5);ctx.scale(1.2,1);
    const glow=ctx.createRadialGradient(0,0,1,0,0,144);
    glow.addColorStop(0,'rgba(255,252,219,.96)');glow.addColorStop(.10,'rgba(188,240,247,.72)');
    glow.addColorStop(.58,'rgba(76,194,229,.25)');glow.addColorStop(1,'rgba(48,135,180,0)');
    ctx.fillStyle=glow;ctx.fillRect(-144,-144,288,288);ctx.restore();
  }
  ctx.font='112px Georgia';ctx.textBaseline='middle';ctx.textAlign='center';
  ctx.fillStyle='#302e29';ctx.fillText('S O C K   M A R K E T',767,144,920);
  ctx.fillStyle='#fff0d4';ctx.fillText('S O C K   M A R K E T',768,136,920);
  const positions=[],uv=[];
  for(let i=0;i<18;i++)for(const [j,h] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
    const t=(i+j)/18,x=t*width;
    positions.push(...frame.point(x,2.75+.70*h,bow(x)+.003));uv.push(t,h);
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
  const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const face=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({map,emissiveMap:map,
    emissive:0xd6d5cc,roughness:.35,side:THREE.DoubleSide}));
  face.name='Sock Market curved enamel fascia';parent.add(face);
}

export function buildSockMarket(batch,parent,front,solid,glazing){
  const mat=(color,metal=0)=>{
    const m=solid(color,metal);m.emissive.copy(m.color).multiplyScalar(.49);return m;
  };
  const steel=mat('#8e8a81',.38),reveal=mat('#494642'),fascia=mat('#146aa5',.18);
  const plaster=mat('#ecdcb3'),maple=mat('#b07c4b'),shelf=mat('#c29461'),dark=mat('#373530');
  const light=mat('#fff1ce');light.emissive.set('#fff0bd');
  const ink=palettes.map(colors=>colors.map(c=>mat(c)));
  const clear=glazing.clone();clear.transparent=true;clear.opacity=.13;clear.depthWrite=false;
  const width=front.length,mid=width/2,doorL=mid-.99,doorR=mid+.99;
  const p=(x,y,z)=>front.point(x,y,z);
  const rack=printedDisplay(parent,knitSamples(),6,1,'Sock Market hanging samples',.24);
  function pegRow(start,y,d,count,pitch,seed){
    for(let i=0;i<count;i++){
      const x=start+i*pitch,id=(i+seed)%palettes.length;
      const h=.38+(id%4)*.024,w=.20+(id%3)*.009;
      front.box(steel,x+w*.48,x+w*.48+.009,y+.35,y+.36,d-.12,d+.015);
      for(let layer=0;layer<3;layer++)rack.add(front,x+.012*layer,y+.38-h-.005*layer,
        d-.042*layer,w,h,id);
    }
  }
  // The back display establishes a visible stop for the reconstructed front aisle.
  front.box(plaster,0,width,.09,2.85,-4.08,-4.0);
  front.box(plaster,0,.08,.09,2.85,-4.0,0);
  front.box(plaster,width-.08,width,.09,2.85,-4.0,0);
  front.box(maple,.01,width-.01,.085,.100,-4.0,.035);
  front.box(plaster,0,width,2.76,2.89,-4,.13);
  for(let row=0;row<5;row++){
    const y=.38+row*.435;
    front.box(shelf,.08,width-.08,y+.34,y+.37,-4.0,-3.92);
    pegRow(.14,y,-3.8,Math.floor((width-.30)/.17),.17,row);
  }
  // A freestanding rack is offset left of the doorway in the boardwalk photo.
  front.box(dark,doorL-.30,doorL+.37,.11,1.44,-2.35,-1.97);
  for(let row=0;row<3;row++)pegRow(doorL-.28,.21+row*.39,-1.84,4,.153,row+1);
  function stocking(x,y,d,h,angle,colors){
    // Offset oval cross sections pull the foot away from the calf at the instep.
    const sections=[[0,.11,.19,.10],[.065,.14,.24,.12],[.14,.115,.18,.078],
      [.22,.092,.10,.013],[.40,.088,.096,0],[.68,.114,.123,0],[.92,.130,.137,0],[1,.13,.137,0]];
    function at(t,a){
      const [height,rx,rz,offset]=t,vx=rx*Math.cos(a),vz=rz*Math.sin(a)+offset;
      return p(x+h*(vx*Math.cos(angle)+vz*Math.sin(angle)),y+h*height,d+h*(vz*Math.cos(angle)-vx*Math.sin(angle)));
    }
    for(let j=1;j<sections.length;j++){
      const lo=sections[j-1],hi=sections[j],bands=j>3?4:1;
      for(let k=0;k<bands;k++){
        const mix=t=>lo.map((v,c)=>v+(hi[c]-v)*t/bands);
        const a=mix(k),b=mix(k+1),cloth=colors[j<3?1:(j+k)%3===0?2:0];
        for(let side=0;side<12;side++){
          const s=side*Math.PI/6,e=(side+1)*Math.PI/6;
          batch.quad(cloth,at(a,s),at(a,e),at(b,e),at(b,s));
          if(j===7&&k===bands-1)batch.triangle(dark,p(x,y+h,d),at(b,e),at(b,s));
        }
      }
    }
  }
  for(const [a,b] of [[0,doorL],[doorR,width]]){
    front.box(steel,a,b,.10,.43,-.87,.10);
    front.box(plaster,a,b,.42,.45,-.87,.075);
    for(let i=0;i<5;i++){
      const x=a+.19+i*(b-a-.37)/4,y=.46+(i%3)*.24,d=-.12-(i%2)*.38;
      front.box(shelf,x-.13,x+.13,.45,y,d-.13,d+.13);
      stocking(x,y,d,.50+.14*((i+2)%4),-.66+i*.21,ink[(i+(a?3:0))%6]);
    }
    front.box(plaster,a,b,.10,2.66,-1.04,-1.0);
    for(let row=0;row<4;row++)pegRow(a+.09,.66+row*.41,-.88,Math.floor((b-a-.16)/.18),.18,row);
    front.panel(clear,a+.045,b-.045,.45,2.64,.084);
    for(const x of [a,b-.045])front.box(steel,x,x+.045,.10,2.75,-.50,.12);
  }
  rack.finish();
  front.box(dark,doorL+.04,doorR-.04,.10,.113,-.66,-.28);
  for(const x of [doorL,doorR-.065])front.box(steel,x,x+.065,.10,2.7,-.57,-.51);
  front.box(steel,doorL,doorR,2.53,2.67,-.59,-.49);
  for(const x of [doorL+.08,doorR-.08]){
    front.box(steel,x-.017,x+.017,.94,1.31,-.44,-.408);
    for(const y of [.94,1.29])front.box(steel,x-.017,x+.017,y,y+.019,-.52,-.415);
  }
  for(const d of [-.35,-1.35,-2.55,-3.55]){
    for(const x of [mid-.55,mid+.55])front.box(light,x-.06,x+.06,2.746,2.76,d-.06,d+.06);
  }
  const bow=x=>.10+.41*(1-((x-mid)/mid)**2);
  for(let j=0;j<18;j++){
    const a=width*j/18,b=width*(j+1)/18;
    for(const [material,y0,y1,lip] of [[reveal,2.62,2.75,.013],[fascia,2.75,3.45,0],[reveal,3.45,3.53,.012]]){
      batch.quad(material,p(a,y0,bow(a)+lip),p(b,y0,bow(b)+lip),p(b,y1,bow(b)+lip),p(a,y1,bow(a)+lip));
    }
    batch.quad(reveal,p(a,2.62,-.48),p(b,2.62,-.48),p(b,2.62,bow(b)+.013),p(a,2.62,bow(a)+.013));
  }
  for(let i=0;i<4;i++){
    const x=.7+i*(width-1.4)/3;
    front.box(light,x-.045,x+.045,2.61,2.62,-.08,.02);
  }
  curvedSign(parent,front,width,bow);
}
