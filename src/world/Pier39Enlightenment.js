// Lower Building G, on the concourse corner below Swiss Louis. Frontage, door
// swing and display depths are estimates from Troy McCormick's 2023 photographs.
import {printedDisplay} from './ShopFixtures.js';
import {beam,turned,finishPierTimber} from './WaterfrontFixtures.js';

function artwork(){
  const c=document.createElement('canvas');c.width=1024;c.height=768;
  const ctx=c.getContext('2d');
  function lotus(x,y,size,ink){
    ctx.save();ctx.translate(x,y);ctx.scale(size,size);
    ctx.lineWidth=.038;ctx.strokeStyle=ink;
    for(const a of [-1.08,-.65,0,.65,1.08]){
      ctx.save();ctx.rotate(a);ctx.beginPath();ctx.moveTo(0,.31);
      ctx.bezierCurveTo(-.44,.12,-.32,-.46,0,-.84);
      ctx.bezierCurveTo(.32,-.43,.42,.08,0,.31);ctx.stroke();ctx.restore();
    }
    ctx.restore();
  }
  // Each cell carries a single graphic. Stretch the sign and the textile panels
  // to their different physical aspect ratios when applying this shared atlas.
  ctx.fillStyle='#342019';ctx.fillRect(0,0,256,256);
  function portrait(x,y,w,h){
    ctx.save();ctx.translate(x,y);ctx.scale(w/90,h/160);
    const bronze=ctx.createLinearGradient(0,0,90,10);
    bronze.addColorStop(0,'#40251f');bronze.addColorStop(.45,'#895741');
    bronze.addColorStop(.74,'#db9d76');bronze.addColorStop(1,'#613d32');
    ctx.fillStyle=bronze;ctx.beginPath();ctx.moveTo(2,8);ctx.lineTo(83,8);
    ctx.bezierCurveTo(96,61,72,145,46,157);ctx.bezierCurveTo(20,152,1,95,2,8);ctx.fill();
    for(let j=0;j<5;j++)for(let k=0;k<8;k++){
      const a=6+k*10,b=5+j*5+Math.abs(4-k)*2;
      ctx.fillStyle=j%2?'#8d6151':'#5b3c30';ctx.beginPath();ctx.ellipse(a,b,4.4,5.7,-.18,0,Math.PI*2);ctx.fill();
    }
    ctx.strokeStyle='#4f3027';ctx.lineWidth=3.8;
    for(const x0 of [10,46]){
      ctx.beginPath();ctx.moveTo(x0,61);ctx.quadraticCurveTo(x0+14,53,x0+28,65);ctx.stroke();
      ctx.beginPath();ctx.moveTo(x0,73);ctx.quadraticCurveTo(x0+14,82,x0+26,72);ctx.stroke();
    }
    ctx.beginPath();ctx.moveTo(43,75);ctx.lineTo(38,100);ctx.quadraticCurveTo(44,104,50,100);ctx.stroke();
    ctx.beginPath();ctx.moveTo(29,118);ctx.quadraticCurveTo(42,125,57,117);ctx.stroke();ctx.restore();
  }
  portrait(-10,-9,48,256);
  ctx.save();ctx.scale(.37,1);ctx.fillStyle='#fff1d5';ctx.font='small-caps 113px Papyrus, Georgia, serif';
  ctx.textBaseline='middle';ctx.fillText('Enlightenment',111,125,563);ctx.restore();
  ctx.save();ctx.translate(0,512);ctx.fillStyle='#38231c';ctx.fillRect(0,0,256,256);
  portrait(39,-5,154,212);ctx.fillStyle='#f4dfc7';ctx.textAlign='center';
  ctx.font='small-caps 26px Georgia';ctx.fillText('Enlightenment',128,233,237);ctx.restore();
  lotus(139,207,33,'#e3afa2');
  ctx.strokeStyle='#462d25';ctx.lineWidth=6;ctx.beginPath();ctx.arc(384,128,102,0,Math.PI*2);ctx.stroke();
  lotus(384,152,92,'#462d25');
  const colors=['#344986','#974137','#a5a7a0','#97404e'];
  const glyphs=['☸','☼','愛','❀'];
  for(let i=0;i<4;i++){
    const x=i*256,y=256;
    ctx.fillStyle=colors[i];ctx.fillRect(x+4,y+3,248,249);
    for(let k=0;k<31;k++){
      ctx.strokeStyle=k%2?'rgba(255,248,210,.12)':'rgba(44,23,18,.14)';
      ctx.beginPath();ctx.moveTo(x+k*8+4,y+3);ctx.quadraticCurveTo(x+k*8+11,y+129,x+k*8+4,y+251);ctx.stroke();
    }
    ctx.fillStyle='#27232a';ctx.fillRect(x+4,y+90,248,72);
    ctx.textAlign='center';ctx.fillStyle='#2b252a';ctx.font='60px serif';
    for(const off of [53,210])ctx.fillText(glyphs[i],x+128,y+off);
    ctx.fillStyle='#eddfba';ctx.font='italic 14px Georgia';
    ctx.fillText(['Letting go','Stillness','Love','Compassion'][i],x+128,y+125);
  }
  return c;
}

export function buildEnlightenment(batch,parent,front,wall,solid,glass){
  const paint=(color,metal=0)=>{
    const m=solid(color,metal);m.emissive.copy(m.color).multiplyScalar(.56);return m;
  };
  const orange=paint('#c76536'),edge=paint('#f6dcb0'),mahogany=paint('#7e492e'),gold=paint('#ae8e53',.28);
  const cream=paint('#dfcc9e'),black=paint('#332b2a'),rug=paint('#56524b'),timber=paint('#8f7961');
  const ivory=paint('#d9d2b9'),wood=paint('#936b4a'),red=paint('#a64d35'),metal=paint('#8d7356',.32);
  const leaves=['#e7bd57','#8d71af','#d4996e','#e3d6ac','#7fa2ad'].map(c=>paint(c));
  const display=printedDisplay(parent,artwork(),4,3,'Enlightenment storefront graphics and cloth',.2);
  const pane=glass.clone();pane.transparent=true;pane.opacity=.17;pane.depthWrite=false;
  const p=(u,y,d)=>front.point(u,y,d);
  const width=front.length,left=3.27,right=5.72,middle=(left+right)/2;
  function post(a,b,d0,d1){
    front.box(orange,a,b,.09,3.49,d0,d1);
    for(const y of [1.14,1.58,3.17,3.46])front.box(edge,a-.012,b+.012,y,y+.026,d0-.013,d1+.013);
  }
  post(.02,.21,-.24,.13);post(1.72,2.73,-.19,.64);post(width-.23,width,-.21,.13);
  display.add(front,1.85,.40,.654,.74,.74,1);
  for(const [a,b] of [[.21,1.72],[2.73,left],[right,width-.23]]){
    front.box(orange,a,b,.09,.30,-.15,.075);
    front.panel(pane,a,b,.30,2.36,.05);
    for(const y of [.30,2.30])front.box(mahogany,a,b,y,y+.063,-.12,.077);
  }
  front.box(cream,0,.07,.11,3.46,-3.79,.06);
  front.box(cream,width-.07,width,.11,3.46,-3.79,.06);
  front.box(cream,.05,width-.04,.11,3.46,-3.87,-3.79);
  front.box(wood,.04,width-.04,.086,.102,-3.79,.0);
  front.box(rug,left,right,.102,.114,-.98,.03);
  front.box(timber,0,width,3.48,3.53,-3.83,1.14);
  finishPierTimber(front,timber,wood);
  front.box(edge,width-.18,width+.05,.09,3.54,-.21,.19);
  for(let u=.10;u<width;u+=.63)front.box(timber,u,u+.13,3.39,3.50,-3.79,1.14);
  const bulb=paint('#fff3ce');bulb.emissive.set('#fff0ca');
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=left+.34+i*.79,d=-.73-j*2.09;
    front.box(black,x-.077,x+.077,3.33,3.42,d-.071,d+.071);
    front.box(bulb,x-.047,x+.047,3.32,3.332,d-.044,d+.044);
  }
  const arch=u=>2.75-.07*(u-middle)**2;
  const start=2.71,end=width-.20;
  for(let i=0;i<18;i++){
    const a=start+(end-start)*i/18,b=start+(end-start)*(i+1)/18;
    batch.quad(orange,p(a,arch(a),.07),p(b,arch(b),.07),p(b,3.48,.07),p(a,3.48,.07));
    batch.quad(pane,p(a,2.35,.03),p(b,2.35,.03),p(b,arch(b),.03),p(a,arch(a),.03));
    beam(batch,mahogany,p(a,arch(a),.08),p(b,arch(b),.08),.052);
  }
  front.box(orange,0,start,2.36,3.48,-.13,.07);
  front.box(mahogany,start,end,2.30,2.37,-.10,.10);
  for(const u of [left,right])front.box(mahogany,u-.035,u+.035,2.35,arch(u),-.1,.08);
  front.box(black,2.82,width-.27,2.80,3.38,.075,.13);
  display.add(front,2.83,2.805,.135,width-3.11,.574,0);
  const bladeA=p(2.49,0,.60),bladeB=p(2.81,0,1.26);
  const blade=wall([bladeA[0],bladeA[2]],[bladeB[0],bladeB[2]]);
  blade.box(black,0,blade.length,2.62,3.47,-.025,.025);
  const bladeBack=wall([bladeB[0],bladeB[2]],[bladeA[0],bladeA[2]]);
  for(const face of [blade,bladeBack])display.add(face,.009,2.63,.028,face.length-.018,.83,8);
  function door(hinge,side,ids){
    const a=p(hinge,0,.06),b=p(hinge+side*.73,0,1.03);
    const ends=side>0?[a,b]:[b,a];
    const f=wall(...ends.map(q=>[q[0],q[2]])),w=f.length;
    for(const x of [0,w-.064])f.box(orange,x,x+.064,.11,2.30,-.031,.031);
    for(const [y,h] of [[.11,.18],[2.11,.19]])f.box(orange,.05,w-.05,y,y+h,-.03,.03);
    f.panel(pane,.062,w-.062,.29,2.13);
    for(const [i,id] of ids.entries()){
      const x=.09+i*w*.43;
      beam(batch,metal,f.point(x+.012,1.98,.047),f.point(x+w*.36,1.98,.047),.014);
      display.add(f,x,.43,.048,w*.37,1.55,4+id);
    }
  }
  door(left,-1,[0,1]);door(right,1,[2,3]);
  // The near walnut cabinet bounds the front aisle under the upstairs dining deck.
  front.box(black,.19,3.27,.10,.99,-3.47,-.60);
  front.box(wood,.14,3.31,.99,1.05,-3.51,-.56);
  front.box(black,.16,width-.14,.11,.97,-3.75,-3.05);
  front.box(wood,.12,width-.12,.97,1.03,-3.77,-3.01);
  const sideA=p(width-.076,0,-.63),sideB=p(width-.076,0,-3.08);
  const inside=wall([sideB[0],sideB[2]],[sideA[0],sideA[2]]);
  inside.box(black,0,inside.length,.10,.98,-.002,.27);
  inside.box(wood,0,inside.length,.98,1.031,-.01,.285);
  for(let i=0;i<5;i++){
    const x=.12+i*.47;
    inside.box(mahogany,x,x+.33,1.42,2.15,-.008,.027);
    inside.box(ivory,x+.019,x+.311,1.44,2.13,.028,.039);
    display.add(inside,x+.035,1.62,.041,.25,.23,1);
  }
  const pull=paint('#a18c72',.38),walnut=paint('#43302c');
  for(let i=0;i<4;i++)for(let j=0;j<2;j++){
    const u=.025+i*.60,y=.18+j*.38;
    inside.box(walnut,u,u+.57,y,y+.35,.27,.282);
    inside.box(pull,u+.23,u+.34,y+.24,y+.253,.282,.306);
  }
  for(let i=0;i<7;i++){
    const x=.36+i*.83;
    front.box(walnut,x,x+.75,.22,.88,-3.05,-3.034);
    front.box(pull,x+.31,x+.43,.72,.739,-3.034,-3.00);
    const [bx,,bz]=p(x+.24,1.03,-3.19);
    turned(batch,gold,bx,bz,[[1.031,.053],[1.054,.080],[1.12,.108],[1.128,.105],[1.115,.094],[1.062,.052]],16);
  }
  const frames=[.49,1.48,2.47,3.46,4.45,5.44];
  for(const [i,x] of frames.entries()){
    front.box(mahogany,x,x+.72,1.37,2.37,-3.78,-3.71);
    front.box(i%2?ivory:cream,x+.037,x+.683,1.41,2.33,-3.71,-3.70);
    display.add(front,x+.08,1.60,-3.69,.56,.55,1);
  }
  function gemstoneTree(x,d,h,index,base){
    const [wx,,wz]=p(x,base,d);
    turned(batch,wood,wx,wz,[[base,.125],[base+.036,.142],[base+.078,.116]],12);
    const tip=p(x+.023,base+h*.70,d-.014);
    beam(batch,metal,p(x,base+.065,d),tip,.029);
    for(let i=0;i<13;i++){
      const a=i*2.40,spread=h*(.19+.16*(i%4)/3),y=base+h*(.53+.40*(i%5)/4);
      const xx=x+Math.cos(a)*spread,dd=d+Math.sin(a)*spread;
      beam(batch,metal,p(x,base+h*(.26+.22*(i%3)/2),d),p(xx,y,dd),.012);
      for(let k=0;k<5;k++){
        const [gx,,gz]=p(xx+.039*Math.cos(a+k*2),y,dd+.037*Math.sin(a+k*2));
        const top=y+k*.010;turned(batch,leaves[(index+Math.floor(i/5))%leaves.length],gx,gz,[[top,.005],[top+.013,.019],[top+.033,.009]],5);
      }
    }
  }
  for(let i=0;i<9;i++)gemstoneTree(.61+i*.62,-3.34,.42+(i%3)*.09,i%5,1.03);
  for(let i=0;i<4;i++)gemstoneTree(width-.21,-1.02-i*.51,.27+i%2*.11,i+1,1.032);
  for(let i=0;i<4;i++){
    const d=-1.05-i*.47;
    front.box(red,2.79,3.12,1.05,1.13,d-.16,d+.15);
    gemstoneTree(2.96,d,.55+i%2*.12,i,1.13);
  }
  // Carved figurines stand below the gemstone trees. Elliptical ring sections
  // give the ears a thin edge and the trunk a continuous curved silhouette.
  function carvingPart(material,x,d,y,rx,rd,ry){
    const at=(i,j)=>{
      const a=i*Math.PI/5,b=j*Math.PI/5-Math.PI/2;
      return p(x+rx*Math.cos(b)*Math.cos(a),y+ry*Math.sin(b),d+rd*Math.cos(b)*Math.sin(a));
    };
    for(let i=0;i<10;i++)for(let j=0;j<5;j++)
      batch.quad(material,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1));
  }
  function elephant(x,d,scale,material){
    const y=1.05,part=(dx,dd,dy,a,b,c)=>carvingPart(material,x+dx*scale,d+dd*scale,y+dy*scale,a*scale,b*scale,c*scale);
    for(const dx of [-.10,.10])for(const dd of [-.07,.07])part(dx,dd,.09,.049,.043,.10);
    part(0,0,.22,.17,.105,.13);part(.14,0,.263,.097,.088,.10);
    for(const side of [-1,1])part(.105,side*.082,.27,.066,.023,.094);
    for(const side of [-1,1]){
      carvingPart(black,x+.199*scale,d+side*.068*scale,y+.295*scale,.014*scale,.010*scale,.012*scale);
      for(let i=0;i<6;i++){
        const a=Math.PI*(.12+i*.14);
        carvingPart(metal,x+(.105+.043*Math.cos(a))*scale,d+side*.104*scale,y+(.275+.058*Math.sin(a))*scale,.006*scale,.003*scale,.008*scale);
      }
    }
    part(.216,0,.187,.039,.038,.094);part(.231,0,.103,.028,.029,.045);
  }
  for(let i=0;i<6;i++)elephant(3.18,-.81-i*.41,.69+i%3*.14,i%3?ivory:gold);
  display.finish();
}
