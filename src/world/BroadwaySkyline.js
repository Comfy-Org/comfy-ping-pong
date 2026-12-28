import * as THREE from 'three';
import { broadwayBrick } from './BroadwayCorner.js';

// The broadcast block across from the piers, seen up Broadway. Retain
// the bayview footprint including the jog at the north end. Recesses,
// floor splits and roof plant heights are estimates from SFGATE's KGO
// exterior photos (18158733, 21303172) and Esri World Imagery.
function broadcastCenter(batch, wall, ring, top, finish, inset, brick, studioBay, concrete, ribbonBand) {
  const cap = finish('#ddd6c8'), shade = finish('#403935'), steel = finish('#454f54');
  const roof = finish('#a09c8e'), pane = finish('#506779');
  const faces = outline => outline.map((p,i) => wall(p,outline[(i+1)%outline.length]));
  const outer = faces(ring);
  // The brick plinth turns under the overhang. Cut the openings into
  // the long walls so the sill, end returns and recessed glass remain
  // distinct at grazing angles. The Vallejo corner has a deeper service
  // bay between a broad blind pier and the first bank of windows.
  const podium = inset(ring,.946);
  const soffit=top-8.15, sill=top-10.77;
  for (const [i,w] of faces(podium).entries()) {
    const L=w.length;
    if(i>4 || L<9){
      w.panel(brick,0,L,-.2,soffit);
      continue;
    }
    const end=L-(i===3 ? 12.9 : 1.7);
    const count=Math.round(end/11.6);
    let left=0;
    function opening(a,b,depth,tile,base=sill){
      const side=u=>batch.quad(shade,w.point(u,base,0),w.point(u,base,depth),
        w.point(u,soffit,depth),w.point(u,soffit,0));
      w.panel(brick,left,a,sill,soffit);
      side(a);side(b);
      batch.quad(steel,w.point(a,base,0),w.point(b,base,0),
        w.point(b,base,depth),w.point(a,base,depth));
      studioBay(w,a,b,base,soffit,depth,tile);
      left=b;
    }
    if(i!==3)w.panel(brick,0,L,-.2,sill);
    for(let j=0;j<count;j++){
      if(i===4 && (j===0 || j%3===2))continue;
      const b=end*(j+1)/count;
      opening(b-Math.min(8.35,end/count-.92),b,.38,(i+j)%2);
    }
    if(i===3){
      // The photo shows a low landing below the window sill. Fit
      // the service stair entirely under the cantilever, off the walk.
      const a=end+.48,b=end+4.76,landing=sill-1.00;
      w.panel(brick,0,a,-.2,sill);
      w.panel(brick,b,L,-.2,sill);
      w.panel(brick,a,b,-.2,landing);
      opening(a,b,1.14,2,landing);
      for(let k=0;k<4;k++){
        const h=landing-.17*k,d=-.29*k;
        batch.quad(roof,w.point(a,h,d),w.point(b,h,d),w.point(b,h,d-.29),w.point(a,h,d-.29));
        w.panel(shade,a,b,k===3 ? 1.39 : h-.17,h,d-.29);
        for(const u of [a,b])batch.quad(brick,w.point(u,1.39,d),w.point(u,1.39,d-.29),
          w.point(u,h,d-.29),w.point(u,h,d));
      }
    }
    w.panel(brick,left,L,sill,soffit);
  }

  // The lower ribbon nearly meets the fascia. Set the top storey
  // behind an open terrace, with a continuous shadow under each lip.
  const crown = inset(ring,.975);
  for (const [outline,lo,hi] of [[ring,-8.15,-6.06],[ring,-3.91,-1.38],[crown,-.19,1.56]]) {
    batch.floor(shade,outline,top+lo);
    batch.floor(cap,outline,top+hi);
    for (const w of faces(outline)) concrete(w,top+lo,top+hi);
  }
  for (const [scale,lo,hi,terrace] of [[.990,-6.06,-3.91,false],[.959,-1.38,-.19,true]]) {
    for (const [i,w] of faces(inset(ring,scale)).entries()) {
      if (i>4) {
        w.panel(pane,0,w.length,top+lo,top+hi);
        continue;
      }
      const n = Math.max(1,Math.round(w.length/2.03));
      ribbonBand(w,top+lo,top+hi,n,i,terrace);
      if (terrace) {
        const edge = outer[i];
        for (const y of [.38,.77,1.04]) edge.panel(steel,0,edge.length,top+lo+y,top+lo+y+.045);
        for (let j=0;j<n;j+=3) {
          const a = edge.length*j/n;
          edge.panel(steel,a,a+.06,top+lo,top+lo+1.04);
        }
      }
    }
  }

  // The long stair/plant enclosure parallels the south wall. Leave
  // clear roof between it, the shorter return and the cooling banks.
  const south = outer[4], deck = top+1.56;
  function housing(a,b,d,width,height,base=deck) {
    const high = deck+height;
    // A single closed top over four exposed faces. No interior lid or
    // hidden contact faces where the screen meets the roof deck.
    const corner=(u,v)=>south.point(u,high+.19,v);
    for(const z of [d,d+width])south.panel(roof,a,b,base,high+.19,z);
    for(const u of [a,b])batch.quad(roof,south.point(u,base,d),south.point(u,base,d+width),
      corner(u,d+width),corner(u,d));
    batch.quad(cap,corner(a,d),corner(a,d+width),corner(b,d+width),corner(b,d));
    // Only the two exposed sides of the tall plant rooms carry screens.
    if(height<2)return;
    south.panel(steel,a+.72,b-.72,base+.23,high-.23,d-.03);
    const end=(y,z)=>south.point(a-.025,y,d+z);
    batch.quad(steel,end(base+.23,.8),end(base+.23,width-.8),end(high-.23,width-.8),end(high-.23,.8));
  }
  // Stepped access head and open guard above the south plant screen.
  housing(11,42,8.6,10.4,2.56);
  housing(12,17,9.3,4.2,3.81,deck+2.75);
  for (const y of [3.33,3.88]) south.panel(steel,17,23,deck+y,deck+y+.07,9.12);
  for (let x=17;x<=23;x+=2) south.panel(steel,x,x+.08,deck+2.75,deck+3.93,9.12);
  housing(31,41,19,21,2.2);
  housing(49,64,32,13,3.1);
  for (let a=35;a<65;a+=7.5) housing(a,a+6.65,54,7,1.75);
}

// Four precast bays fit beneath the five ribbon tiles in the shared
// skyline atlas. Keep the joint shadow and form marks together at distance.
function precastPanels(ctx) {
  ctx.save();
  ctx.translate(0,192);
  const wash=ctx.createLinearGradient(0,0,0,64);
  for (const [y,tint] of [[0,'#a39887'],[.07,'#c4bcab'],[.78,'#d7cebd'],[.97,'#c5bcaf'],[1,'#92887b']]) {
    wash.addColorStop(y,tint);
  }
  ctx.fillStyle=wash;
  ctx.fillRect(0,0,320,64);
  // Add the aggregate before copying the panels into the distant
  // ribbon. Image data uses canvas coordinates, outside the transform.
  const grain=ctx.getImageData(0,192,320,64);
  for(let i=0;i<grain.data.length;i+=4){
    const tone=Math.sin(i*13.43+19*Math.cos(i*.87))*9;
    grain.data[i]+=tone+7;
    grain.data[i+1]+=tone+2;
    grain.data[i+2]+=tone-6;
  }
  ctx.putImageData(grain,0,192);
  for (let x=0;x<320;x++) {
    ctx.fillStyle='rgba(76,60,45,'+(.04+.026*Math.sin(x*43.1)+.014*Math.sin(x*.12))+')';
    ctx.fillRect(x,0,1,64);
  }
  for (let x=0;x<320;x+=80) {
    ctx.fillStyle='#938a7c';
    ctx.fillRect(x+1,0,1,64);
    ctx.fillStyle='#eee4ce';
    ctx.fillRect(x+2,0,1,64);
  }
  ctx.restore();
}

// One strip for the Commons. Put the glazing, brick piers and arches into
// the same mip chain as the neighboring window tiles. The upper row folds
// back on the mesh to form the banks of sloping windows.
function commonsStrip(ctx) {
  const pane = ['#456074','#718895','#344759','#587184'];
  ctx.save();
  ctx.translate(0,256);
  const fill = (color,x,y,w,h) => {
    ctx.fillStyle=color;
    ctx.fillRect(x,y,w,h);
  };
  for (let i=0;i<8;i++) {
    fill('#894234',0,0,128,256);
    for (let y=0;y<256;y+=2) for (let x=0;x<128;x+=6) {
      const v = Math.round(8*Math.sin(17*x+31*y));
      fill(`rgb(${160+v},${80+v},${57+v})`,x+(y%4 ? .5 : 0),y,5.6,1.6);
    }
    const light=(x,y,w,h,k)=>{
      fill('#362f30',x,y,w,h);
      fill(pane[k%4],x+2,y+2,w-4,h-4);
      fill('#a2a39a',x+2,y+2,w-4,1);
    };
    for (let j=i%3===1?2:0;j<6;j++) light(8+j*16,9,16,42,i);
    fill('#c79278',6,51,99,3);
    fill('#67332b',6,54,99,6);
    const n=i%2?3:2;
    for (let j=0;j<n;j++) {
      const x=9+j*96/n;
      light(x,67,96/n-4,39,i+j);
      fill('#302931',x,76,96/n-4,2);
    }
    fill('#dabba3',6,112,100,3);
    fill('#482b29',6,115,100,62);
    for (let j=0;j<3;j++) light(12+j*30,124,30,50,i+2);
    fill('#663830',106,0,6,188);
    fill('#c38869',112,0,2,188);
    fill('#51352d',0,188,128,5);
    // Deep, paired segmental openings in the street base.
    for (const x of [6,66]) {
      ctx.beginPath();
      ctx.moveTo(x,256);
      ctx.lineTo(x,209);
      ctx.quadraticCurveTo(x+28,195,x+56,209);
      ctx.lineTo(x+56,256);
      ctx.fillStyle='#30292a';
      ctx.fill();
      for (let j=0;j<2;j++) light(x+2+j*26,211,26,45,2);
    }
    ctx.translate(128,0);
  }
  ctx.restore();
}

// The passage falls under the first two bays. Use the same opening
// schedule for the atlas, recessed lights and brick returns.
const davisSash=[16,42,88,150,181,212,259,286,328,369].map((x,i)=>
  [x,x+(i===1||i===8?31:16)]);
// Davis elevation, after Bruce Damonte's street photograph. Keep the
// brick courses and small steel guards in the free area of the window
// atlas. Coordinates are relative to the 400 x 248 facade below.
function davisElevation(ctx) {
  ctx.save();
  ctx.translate(520,4);
  const rect=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  rect('#9b5946',0,0,400,248);
  // Decouple successive courses so the brick tones do not line up
  // into diagonal bands when the facade is viewed across the lot.
  let seed=202;
  for(let y=0;y<248;y+=2){
    for(let x=y%4?-3:0;x<400;x+=6){
      seed=(seed*16807)%2147483647;
      const v=seed%17-8;
      rect(`rgb(${196+v},${128+v},${107+v})`,x,y,5.5,1.65);
    }
  }
  for(const y of [75,126,179])rect('#794f41',0,y,400,1);
  const glass=['#97b1b9','#698690','#b0c5ca','#7996a7'];
  function sash(x,y,w,h,i){
    rect('#542f28',x-1,y-1,w+2,h+1);
    rect('#202f36',x,y,w,h);
    const light=ctx.createLinearGradient(0,y,0,y+h);
    light.addColorStop(0,'#26323c');
    light.addColorStop(.36,glass[i%4]);
    light.addColorStop(.62,i%3?'#9fbbc1':'#bccdca');
    light.addColorStop(1,'#405662');
    rect(light,x+2,y+3,w-4,h-5);
    rect('#afbec155',x+2,y+12,w-4,(h-12)*.47);
    rect('#242c3544',x+2,y+h-10,w-4,8);
    rect('#35404a',x,y+10,w,2);
    rect('#bbb4a9',x,y+h,w,1);
    if(w>24)rect('#35404a',x+w/2-1,y,2,h);
  }
  const guards=[[0,4,7],[3,6,9],[2,4,7]];
  for(const [j,[x,right]] of davisSash.entries()){
    for(let k=0;k<3;k++){
      const y=26+52*k;
      if(k===2&&j<2)continue;
      const width=right-x;
      sash(x,y,width,44,j+2*k);
      rect('#472f30',x-1,y,1,44);
      rect('#d5a48b',x+width,y,1,44);
      rect('#24212c88',x,y,width,5);
      rect('#d6bba8',x,y+44,width,1);
      if(guards[k].includes(j)){
        rect('#222d33',x-2,y+28,20,16);
        for(let l=0;l<4;l++)rect('#66747b',x-1,y+30+l*3,18,1);
      }
    }
  }
  // Reuse the cut-out area of the elevation for the passage walls.
  // Daylight enters from Davis and through the open roof of the court.
  const shade=ctx.createLinearGradient(16,0,88,0);
  shade.addColorStop(0,'#352c3222');
  shade.addColorStop(.46,'#251e29bb');
  shade.addColorStop(1,'#39232d66');
  rect(shade,16,130,72,118);
  rect('#482d2b',0,0,400,5);
  rect('#362a2a',88,182,310,66);
  // The shop glazing picks up the bright street horizon below its transom.
  const sky=ctx.createLinearGradient(0,197,0,243);
  sky.addColorStop(0,'#bfdddbaa');
  sky.addColorStop(.34,'#a4b4a044');
  sky.addColorStop(.83,'#294a47bb');
  sky.addColorStop(1,'#b4a79566');
  for(let i=0;i<7;i++){
    const x=90+i*31;
    sash(x,184,30,63,i+1);
    rect('#aed2bd55',x+2,198,26,42);
    rect(sky,x+2,197,26,46);
    // The upper storeys reflect sky, the shopfront reflects the
    // tree line across Davis. Keep this in the glass behind the piers.
    for(let dx=2;dx<28;dx+=2){
      const phase=i*30+dx;
      const h=12+6*Math.sin(phase*.083)+3*Math.sin(phase*.21)+2*Math.cos(phase*1.3);
      rect('#22362f88',x+dx,242-h,2,h);
    }
    rect('#e1eddb66',x+16,201,2,38);
  }
  rect('#9e5941',226,182,15,66);
  rect('#807e79',309,187,72,61);
  rect('#535555',349,188,30,60);
  for(let y=192;y<248;y+=5)rect('#848480',350,y,28,4);
  rect('#444949',313,201,28,47);
  rect('#696c6b',315,203,24,45);
  rect('#42474a',307,184,74,6);
  rect('#b26a50',381,182,19,66);
  ctx.restore();
}

// Davis and Vallejo. Fit sash, factory lights and paired storefronts
// in the last 96 px of the atlas. The head and jambs shade the glass.
function loftWindows(ctx) {
  ctx.save();
  ctx.translate(928,0);
  const rect=(c,x,y,w,h)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  function light(x,y,w,h,cols,rows,tone) {
    rect('#422f29',x,y,w,h);
    const reflection=ctx.createLinearGradient(0,y,0,y+h);
    reflection.addColorStop(0,'#192637');
    reflection.addColorStop(.28,tone);
    reflection.addColorStop(.50,tone);
    reflection.addColorStop(.54,'#475960');
    reflection.addColorStop(.78,'#58676a');
    reflection.addColorStop(1,'#2b383e');
    rect(reflection,x+4,y+6,w-7,h-10);
    // Vary the reflected street and blinds behind the steel lights.
    for(let i=0;i<cols;i++){
      rect(i%3===1?'#cdd7cc3d':'#13273726',x+4+i*(w-7)/cols,y+6,(w-7)/cols,h-10);
    }
    for(let j=1;j<rows;j++)rect('#252d33',x+3,y+h*j/rows,w-5,2);
    for(let i=1;i<cols;i++)rect('#282e33',x+w*i/cols,y+3,2,h-5);
    rect('#b99a80',x,y+h-2,w,2);
  }
  ['#91a7ae','#5c717d','#697f90'].forEach((tone,i)=>light(32*i,0,32,64,1,2,tone));
  light(0,68,96,88,5,4,'#8fa7b1');
  rect('#dad6c9',0,160,96,77);
  rect('#ae5142',4,222,88,15);
  for(const x of [4,50]) {
    light(x,163,42,25,2,1,'#473e36');
    light(x,188,42,32,2,1,x===4?'#9fb0ad':'#68797a');
  }
  ctx.restore();
}

// One atlas for single sashes, divided lights and broadcast ribbons.
// Draw the framing into each tile so it stays coplanar with the pane
// at long range. Small gutters keep the neighbouring tiles out of view.
function skylineGlazing(batch,finish) {
  const canvas=document.createElement('canvas');
  canvas.width=1024; canvas.height=928;
  const ctx=canvas.getContext('2d');
  const glass=['#4e6671','#79929b','#445464','#61757e'];
  const ribbon=['#939ea6','#b9bec0','#7e8b96','#657485','#707f8b'];
  for (let i=0;i<13;i++) {
    const x=i%8*64,y=Math.floor(i/8)*128;
    ctx.fillStyle='#343e46';
    ctx.fillRect(x,y,64,128);
    if (i>=8) {
      const reflection=ctx.createLinearGradient(x,y,x+2,y+64);
      reflection.addColorStop(0,'#1e2733');
      reflection.addColorStop(.16,i<11 ? '#62788c' : '#384952');
      reflection.addColorStop(.46,ribbon[i-8]);
      reflection.addColorStop(.85,i<11 ? '#819295' : '#514f4a');
      reflection.addColorStop(1,i<11 ? '#6c8191' : '#413f3d');
      ctx.fillStyle=reflection;
      ctx.fillRect(x+3,y+2,61,60);
      ctx.fillStyle='#a6adb0';
      ctx.fillRect(x+3,y+3,1,58);
      continue;
    }
    // Paired and single lights. Bake the head shade, reflected horizon
    // and occasional half-drawn blinds into the existing skyline atlas.
    const margin=i<4 ? 5 : 3;
    const light=ctx.createLinearGradient(x,y,x+12,y+120);
    light.addColorStop(0,'#243439');
    light.addColorStop(.23,glass[i%4]);
    light.addColorStop(.62,['#829fa5','#94aaa6','#698998','#89a3aa'][i%4]);
    light.addColorStop(1,'#52616a');
    ctx.fillStyle=light;
    ctx.fillRect(x+margin,y+5,64-margin*2,118);
    if(i===1||i===6){
      ctx.fillStyle='rgba(207,202,183,.54)';
      ctx.fillRect(x+margin,y+5,i===1?54:28,i===1?39:78);
    }
    ctx.fillStyle='#293139';
    ctx.fillRect(x,y+19,64,4);
    ctx.fillRect(x,y+74,64,4);
    if(i>=4)ctx.fillRect(x+30,y,4,128);
    ctx.fillStyle='#98a2a6';
    ctx.fillRect(x+1,y+125,62,2);
  }
  // Recessed metal screens below the Davis canopy. Keep the bars
  // and backing together as they recede into the same mip levels.
  const screen=ctx.createLinearGradient(0,136,0,248);
  screen.addColorStop(0,'#1b2022');
  screen.addColorStop(.43,'#3c4546');
  screen.addColorStop(1,'#222829');
  ctx.fillStyle=screen;
  ctx.fillRect(328,136,76,112);
  for(let x=330;x<402;x+=4){
    ctx.fillStyle=(x-330)%42 ? '#666966' : '#99998f';
    ctx.fillRect(x,136,2,112);
  }
  ctx.fillStyle='#151f26';
  for(const y of [139,165,231])ctx.fillRect(328,y,76,5);
  // Share the Davis screen tile with the adjoining painted masonry.
  // Shade the wall under the sill band and overhanging cornice.
  const stucco=ctx.createImageData(96,112);
  for(let y=0;y<112;y++){
    const h=(111-y)/14;
    const shadow=edge=>h<edge?Math.exp((h-edge)*3.8):0;
    const light=1-.28*shadow(7.41)-.21*shadow(3.62)-.2*shadow(1.28);
    for(let x=0;x<96;x++){
      const n=5*Math.sin(x*19.73+y*37.41+3*Math.cos(x*y));
      stucco.data.set([228*light+n,215*light+n,193*light+n,255],4*(96*y+x));
    }
  }
  ctx.putImageData(stucco,408,136);
  precastPanels(ctx);
  davisElevation(ctx);
  loftWindows(ctx);
  commonsStrip(ctx);
  // Pack five floors into each continuous opening. Reuse the sash
  // artwork above so the window bars, spandrels and panel joints
  // mip together at the waterfront without overlapping polygons.
  for(let i=0;i<8;i++){
    const x=i*64;
    for(let k=0;k<5;k++){
      const tile=(i<4?0:4)+(i+k)%4;
      ctx.fillStyle='#696966';
      ctx.fillRect(x,514+k*50,64,50);
      ctx.drawImage(canvas,64*tile,0,64,128,x,514+k*50,64,46);
    }
  }
  for(let k=0;k<5;k++){
    ctx.fillStyle='#e5dfd4';
    ctx.fillRect(520,514+50*k,64,50);
    ctx.fillStyle='#aaa9a2';
    ctx.fillRect(520,562+50*k,64,2);
  }
  // The broadcast windows repeat every 18 lights, with a six-light
  // phase shift between faces. Pack each ribbon and four sets of
  // precast panels into the unused lower right corner of the atlas.
  for(let j=0;j<18;j++){
    const tone=Math.floor(j/3)%3;
    ctx.drawImage(canvas,tone*64,128,64,64,586+j*24,514,24,54);
    ctx.drawImage(canvas,(3+j%2)*64,128,64,64,586+j*24,570,24,54);
  }
  for(let j=0;j<4;j++)ctx.drawImage(canvas,0,192,320,64,586+j*108,626,108,52);
  // Three recessed lights share a reflected horizon. The third tile
  // holds the shaded service door. Pack them below the concrete strip.
  for(let i=0;i<3;i++){
    const x=586+144*i,y=682;
    ctx.fillStyle='#211f21';ctx.fillRect(x,y,144,80);
    if(i===2){
      const lining=ctx.createLinearGradient(x,y,x,y+80);
      lining.addColorStop(0,'#201e1f');lining.addColorStop(.36,'#604c44');lining.addColorStop(1,'#866a5b');
      ctx.fillStyle=lining;ctx.fillRect(x+3,y+10,138,70);
      ctx.fillStyle='#655d55';ctx.fillRect(x+53,y+26,54,54);
      ctx.fillStyle='#2a2b29';ctx.fillRect(x+56,y+29,48,51);
      ctx.fillStyle='#827468';ctx.fillRect(x+58,y+31,44,49);
      continue;
    }
    const sky=ctx.createLinearGradient(x,y,x,y+80);
    sky.addColorStop(0,'#171c21');
    sky.addColorStop(.27,i ? '#656e70' : '#49545e');
    sky.addColorStop(.62,i ? '#97a2a2' : '#849497');
    sky.addColorStop(.82,'#4a4743');sky.addColorStop(1,'#343537');
    ctx.fillStyle=sky;ctx.fillRect(x+2,y+6,140,69);
    for(let j=0;j<28;j++){
      const h=12+10*Math.sin(j*.46+i)+6*Math.cos(j*1.5);
      ctx.fillStyle='rgba(37,41,36,.41)';ctx.fillRect(x+2+j*5,y+74-h,5,h);
    }
    ctx.fillStyle='#232427';
    for(const u of [47,95])ctx.fillRect(x+u,y+5,2,70);
    ctx.fillStyle='#81786e';ctx.fillRect(x+2,y+76,140,2);
  }
  // Group the small windows on the inward-facing walls into two
  // strips below the existing tiles. Each holds eight bays. Use the
  // same steel lights as the individual panels on the exposed faces.
  for(const [x,rows] of [[0,5],[512,3]]){
    ctx.fillStyle=x?'#dbd9cf':'#e5dfd4';
    ctx.fillRect(x,768,512,160);
    for(let k=0;k<rows;k++){
      const y=779+29*k;
      ctx.fillStyle='#b9b5ad';
      ctx.fillRect(x,y+25,512,1);
      for(let j=0;j<8;j++){
        const tile=4+(j+k)%4;
        ctx.drawImage(canvas,tile*64,0,64,128,x+j*64+12,y,40,22);
      }
    }
  }
  const mat=finish('#ffffff'),map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.anisotropy=4;
  mat.map=mat.emissiveMap=map;
  const uv=[];
  batch.surfaceUVs.set(mat,uv);
  function tileUV(x,y,width,height) {
    const left=(x+1)/canvas.width, right=(x+width-1)/canvas.width;
    const top=1-(y+1)/canvas.height, bottom=1-(y+height-1)/canvas.height;
    uv.push(left,bottom,right,bottom,right,top,left,bottom,right,top,left,top);
  }
  function glazing(w,a,b,lo,hi,depth,style,tone) {
    const tile=style*4+tone;
    w.panel(mat,a,b,lo,hi,depth);
    tileUV(tile%8*64,Math.floor(tile/8)*128,64,style===2 ? 64 : 128);
  }
  function sashStack(w,a,b,lo,hi,d,style){
    w.panel(mat,a,b,lo,hi,d);
    tileUV(style===8?520:64*style,514,64,250);
  }
  function studioBay(w,a,b,lo,hi,depth,tile){
    w.panel(mat,a,b,lo,hi,depth);
    tileUV(586+144*tile,682,144,80);
  }
  function ribbonBand(w,lo,hi,n,face,terrace){
    let start=terrace?0:[0,12,6][face%3];
    for(let j=0;j<n;){
      const count=Math.min(n-j,18-start);
      w.panel(mat,w.length*j/n,w.length*(j+count)/n,lo,hi);
      tileUV(586+start*24,terrace?570:514,24*count,54);
      j+=count;start=0;
    }
  }
  function concrete(w,lo,hi) {
    const bays=Math.max(1,Math.round(w.length/3.85));
    for (let i=0;i<bays;i+=16) {
      const n=Math.min(16,bays-i);
      w.panel(mat,w.length*i/bays,w.length*(i+n)/bays,lo,hi);
      tileUV(586,626,27*n,52);
    }
  }
  function strip(w,a,b,lo,hi,d,count,y=0,end=188,first=0,back=d,inset=0) {
    batch.quad(mat,w.point(a,lo,d),w.point(b,lo,d),w.point(b,hi,back),w.point(a+inset,hi,back));
    tileUV(first*128,256+y,count*128,end-y);
  }
  function courtWindows(w,floor,top,bays,cove){
    for(let j=0;j<bays;j+=8){
      const end=Math.min(j+8,bays);
      w.panel(mat,w.length*j/bays,w.length*end/bays,floor,top);
      tileUV(cove?0:512,768,(end-j)*64,cove?158:100);
    }
  }
  function davis(w,base,top,jamb,depth) {
    const u=x=>x*w.length/400, y=v=>base+(top-base)*(1-v/248);
    // Sample a single continuous elevation across the cut faces. Applying
    // the atlas gutter per brick strip would lose a course on every join.
    function face(l,r,t,b,d=0) {
      w.panel(mat,u(l),u(r),y(b),y(t),d);
      tileUV(519+l,3+t,r-l+2,b-t+2);
    }
    function recess(l,r,t,b,d) {
      face(l,r,t,b,d);
      const p=(x,v,z)=>w.point(u(x),y(v),z);
      for(const x of [l,r])batch.quad(jamb,p(x,t,0),p(x,b,0),p(x,b,d),p(x,t,d));
      for(const v of [t,b])batch.quad(jamb,p(l,v,0),p(r,v,0),p(r,v,d),p(l,v,d));
    }
    // The first two stacks bridge the passage. Keep the street shops
    // behind the structural piers, with the service door farther back.
    // Continuous brick piers with deep steel lights. The jambs run
    // past the floor bands, and one lintel and sill close each row.
    // All depths are behind the surveyed face, even at the passage.
    const inset=-.31;
    const pt=(x,v,d)=>w.point(u(x),y(v),d);
    face(0,400,0,26);
    let previous=0;
    for(const [i,[l,r]] of davisSash.entries()){
      const bottom=i<2?130:182;
      if(l>previous)face(previous,l,26,i<=2?130:182);
      for(const x of [l,r]){
        const end=x===88?130:bottom; // Lower jamb is the passage wall.
        batch.quad(jamb,pt(x,26,0),pt(x,end,0),pt(x,end,inset),pt(x,26,inset));
      }
      for(let t=26;t<bottom;t+=52){
        face(l,r,t,t+44,inset);
        face(l,r,t+44,t+52);
      }
      previous=r;
    }
    face(previous,400,26,182);
    for(const t of [26,78,130]){
      const a=t===130?88:16;
      for(const v of [t,t+44])
        batch.quad(jamb,pt(a,v,0),pt(previous,v,0),pt(previous,v,inset),pt(a,v,inset));
    }
    face(0,16,130,248);
    recess(88,226,182,248,-.52);
    face(226,241,182,248);
    recess(241,307,182,248,-.52);
    recess(307,381,182,248,-.94);
    face(381,400,182,248);
    const head=y(130);
    for(const x of [u(16),u(88)]){
      batch.quad(mat,w.point(x,base,0),w.point(x,base,-depth),
        w.point(x,head,-depth),w.point(x,head,0));
      tileUV(536,134,72,118);
    }
    return [u(16),u(88),head];
  }
  function grille(w,a,b,lo,hi,d) {
    w.panel(mat,a,b,lo,hi,d);
    tileUV(328,136,76,112);
  }
  function masonry(w,a,b,lo,hi,base){
    w.panel(mat,a,b,lo,hi);
    const top=248-14*(hi-base),bottom=248-14*(lo-base);
    tileUV(408,top-1,96,bottom-top+2);
  }
  function loftLight(w,a,b,lo,hi,d,tile) {
    w.panel(mat,a,b,lo,hi,d);
    if(tile==='shop')tileUV(928,160,96,77);
    else if(tile==='factory')tileUV(928,68,96,88);
    else tileUV(928+32*tile,0,32,64);
  }
  return {glazing,sashStack,strip,davis,courtWindows,grille,masonry,loftLight,concrete,ribbonBand,studioBay};
}

// Match unnamed OSM outlines by their first east/north vertex, independent
// of array order. Keep the courtyard cuts in the surveyed Front Street ring.
const parcels = new Map([
  ['-469,675.7','bayCommons'],
  ['-666.5,936.3','cove'], ['-651,895.5','davis'],
  ['-682.6,822','commons'], ['-618.4,943.5','loft'], ['-604.3,861.2','low'],
]);

// ACLA's Broadway Cove roof plan and Bruce Damonte's street elevations
// establish the relative heights. Floor heights and bay widths are estimates.
export function broadwayBlocks(batch, wall, finish, shell, inset) {
  const plaster = finish('#e5dfd4'), trim = finish('#aaa9a2'), steel = finish('#343e46');
  const glass = ['#4e6671','#79929b','#445464','#61757e'].map(finish);
  let brick;

  const {glazing,sashStack,strip,davis,courtWindows,grille,masonry,loftLight,concrete,ribbonBand,studioBay}=skylineGlazing(batch,finish);
  function windowBay(w,a,b,lo,hi,sign,tone,depth=0) {
    glazing(w,a,b,lo,hi,depth+.16*sign,b-a>1.6 ? 1 : 0,tone%4);
  }

  const stone=finish('#e5d2ba'),cheeks=finish('#8b8580');
  // LMS Broadway Cove photos looking down Front and across Vallejo.
  // Retain the OSM courts. The two street ends wrap the pale projecting
  // stacks around dark piers. Recesses and parapet heights are estimates.
  function coveElevation(w,base,floor,top,groups,corner) {
    const L=w.length;
    // The podium, roof and adjacent panels close the other faces.
    // Emit only the exposed surfaces and the returns into the openings.
    function pier(mat,l,r,lo,hi,back,face,left=true,right=true){
      w.panel(mat,l,r,lo,hi,face);
      const jamb=x=>batch.quad(mat,w.point(x,lo,back),w.point(x,lo,face),
        w.point(x,hi,face),w.point(x,hi,back));
      if(left)jamb(l);
      if(right)jamb(r);
    }
    w.panel(steel,0,L,floor,top);
    for(const [start,end,count,depth] of groups){
      const a=L*start,b=L*end,span=(b-a)/count;
      // A narrow recess between wings runs through the entire elevation.
      if(a>0)w.panel(trim,a-.68,a-.23,floor,top-.18,.18);
      const crown=top-.86;
      pier(stone,a,b,crown,top,0,depth);
      w.box(trim,a,b,top-.10,top+.07,0,depth+.09);
      const ledge=y=>{
        const p=(x,d)=>w.point(x,y,d);
        batch.quad(trim,p(a,depth-.15),p(a,depth+.35),p(b,depth+.35),p(b,depth-.15));
      };
      ledge(crown);
      for(let j=0;j<count;j++){
        const x=a+j*span,z=x+span;
        const outer=j===0||j===count-1;
        // The concrete columns carry a continuous dark shop canopy.
        pier(stone,x,x+.39,-.15,floor,0,depth);
        windowBay(w,x+.39,z-.06,base+.13,floor-.31,1,j);

        // Cut through the facing rather than stacking coplanar windows.
        // The tall paired lights sit forward of the narrow single sashes.
        const l=outer?(j===0?x+.44:z-2.65):x+span*.5-.62;
        const r=l+(outer?2.21:1.24);
        const face=outer?depth+.29:depth;
        pier(stone,x,l,floor,crown,0,depth,j===0,!outer);
        pier(stone,r,z,floor,crown,0,depth,!outer,j===count-1);
        if(outer){
          pier(cheeks,l-(j===0 ? .19 : .78),l,floor,crown,depth,face);
          pier(cheeks,r,r+(j===0 ? .78 : .19),floor,crown,depth,face);
        }
        sashStack(w,l,r,floor,crown,face-.14,(outer?4:0)+j%4);
      }
      pier(stone,b-.29,b,-.15,floor,0,depth);
      for(let k=0;k<5;k++){
        const y=floor+k*3.07;
        pier(trim,a,b,y-.08,y+.12,depth-.15,depth+.35);
        ledge(y-.08);
        ledge(y+.12);
      }
      w.box(steel,a,b,floor-.73,floor-.61,0,depth+.87);
      // Close the projecting corner where the end wraps onto the court side.
      if(corner===a || corner===b){
        const x=corner===0?-.4:L;
        w.box(stone,x,x+.4,-.15,top,0,depth);
        const edge=corner===0?-1.27:L;
        w.box(steel,edge,edge+1.27,floor-.73,floor-.61,0,depth+.87);
      }
    }
  }

  // The two east-facing returns frame the long view up Broadway and
  // Vallejo. LMS's dusk photo shows a narrow service end set forward
  // of the neighboring bays, with a raised parapet and deep metal sash.
  function coveReturn(w,base,floor,top,reverse){
    const L=w.length, joint=L*.60;
    const panel=(mat,a,b,lo,hi,d)=>w.panel(mat,reverse?L-b:a,reverse?L-a:b,lo,hi,d);
    const front=.72,head=top+.54;
    const p=(x,d,y)=>w.point(reverse?L-x:x,y,d);
    const jamb=(x,a,b,lo,hi,mat)=>batch.quad(mat,p(x,a,lo),p(x,b,lo),p(x,b,hi),p(x,a,hi));
    const ledge=(a,b,d,e,y,mat)=>batch.quad(mat,p(a,d,y),p(a,e,y),p(b,e,y),p(b,d,y));
    jamb(0,0,front,floor,head,plaster);
    jamb(joint,.25,front,floor,top,cheeks);
    jamb(joint,0,front,top,head,plaster);
    jamb(L,0,.25,floor,top,stone);
    const split=reverse?L-joint:joint;
    w.box(plaster,reverse?split:0,reverse?L:split,top,head,-.22,0);
    w.box(trim,reverse?split:0,reverse?L:split,head,head+.11,-.27,front+.07);
    w.box(trim,reverse?0:split,reverse?split:L,top,top+.11,-.18,.31);

    // Wider service doors below the paired lights. The upper window
    // boxes project past the panel joints, leaving dark side returns.
    const pitch=joint/3;
    for(let i=0;i<3;i++){
      const a=i*pitch,b=a+pitch;
      panel(cheeks,a,b,base,floor,.16);
      panel(steel,a+.1,b-.1,base+.13,floor-.35,.30);
      jamb(a,.12,front,base,floor,trim);
      panel(plaster,a,a+.26,-.2,floor,front);
      jamb(a+.26,.12,front,base,floor,trim);
    }
    ledge(0,joint,0,front,floor,cheeks);
    panel(plaster,joint-.21,joint,-.2,floor,front);
    jamb(joint,0,front,base,floor,cheeks);
    for(let i=0;i<2;i++){
      const a=joint+(L-joint)*i/2,b=a+(L-joint)/2;
      panel(trim,a,a+.19,-.2,floor,.34);
      windowBay(w,reverse?L-b:a+.19,reverse?L-a-.19:b,base+.12,floor-.23,1,i);
    }

    // Leave real openings. At the far crossing even a few centimetres
    // between parallel layers can disappear into the same depth sample.
    const edges=[0,L*.28,joint,L*.80,L];
    const stacks=[[.12,2.27],[.44,1.16],[.69,2.22],[.90,2.22]];
    for(const [i,[center,width]] of stacks.entries()){
      const a=L*center-width/2,b=a+width;
      const l=edges[i],r=edges[i+1];
      const depth=i<2?front:.25;
      const wide=i!==1, d=depth+(wide ? .28 : 0), crown=top-.86;
      const mat=i<2?plaster:stone,cap=i<2?head:top;
      panel(mat,l,r,crown,cap,depth);
      const column=(x,z,d,tile)=>sashStack(w,reverse?L-z:x,reverse?L-x:z,floor,crown,d,tile);
      column(l,a-.22,depth,8);
      column(b+.22,r,depth,8);
      for(const [outer,inner] of [[a-.22,a],[b+.22,b]]){
        panel(cheeks,Math.min(outer,inner),Math.max(outer,inner),floor,crown,d);
        if(wide)jamb(outer,depth,d,floor,crown,steel);
        jamb(inner,d-.17,d,floor,crown,steel);
      }
      if(wide){
        ledge(a-.22,b+.22,depth,d,crown,trim);
        ledge(a-.22,b+.22,depth,d,floor,steel);
      }
      column(a,b,d-.17,(wide?4:0)+i);
      ledge(a,b,d-.17,d,floor,trim);
      ledge(a,b,d-.17,d,crown,steel);
    }
  }

  // LMS overhead courtyard view. Set a shallow, glazed one-storey
  // wing across the back of the mapped opening, under paired white
  // lights. The estimated 3.6 m projection stays inside the side walls.
  function coveCourt(walls,base,floor,top){
    const depth=3.6;
    const point=(i,t)=>{
      const side=walls[i];
      const [x,,z]=side.point(t,base,0);
      return [x,z];
    };
    const a=point(8,walls[8].length-depth),b=point(10,depth);
    const entry=wall(a,b);
    const pad=base+.44;
    batch.floor(trim,[walls[8].origin,a,b,walls[11].origin],pad);
    const sill=wall(walls[8].origin,walls[11].origin);
    sill.panel(cheeks,0,sill.length,-.2,pad);
    batch.floor(cheeks,[a,walls[9].origin,walls[10].origin,b],floor);
    entry.panel(steel,0,entry.length,-.2,floor);
    for(let j=0;j<4;j++){
      const x=j*entry.length/4;
      windowBay(entry,x+.09,x+entry.length/4-.09,pad+.09,floor-.29,1,j);
    }
    entry.box(trim,0,entry.length,floor-.17,floor+.12,-.16,.14);
    for(const i of [8,9,10]){
      const side=walls[i],len=side.length;
      const count=i===9?5:4;
      side.panel(plaster,0,len,top-.86,top);
      side.box(trim,0,len,top-.11,top+.09,-.2,.08);
      for(let j=0;j<count;j++){
        const x=(j+.5)*len/count;
        const wide=i===9?j%2===0:j%2===1;
        const r=wide?1.02:.57;
        const l=j*len/count,b=(j+1)*len/count;
        side.panel(plaster,l,x-r,floor,top-.86);
        side.panel(plaster,x+r,b,floor,top-.86);
        sashStack(side,x-r,x+r,floor,top-.86,0,(wide?4:0)+(i+j)%4);
      }
    }
  }

  // The street photo looks through the two-storey opening into the
  // side court. Estimate wing depths from the Esri aerial, keeping both
  // ends of the cut inside the mapped outline. Behind the walk boundary.
  function davisFront(w,base,top) {
    const L=w.length, depth=11, width=L*.54;
    const [a,b,head]=davis(w,base,top,cheeks,depth);
    const p=(u,h,d)=>w.point(u,h,d);
    const plan=(u,d)=>{const [x,,z]=p(u,base,d);return [x,z];};
    w.panel(brick,0,L,-.2,base);
    batch.quad(cheeks,p(a,head,0),p(b,head,0),p(b,head,-depth),p(a,head,-depth));
    batch.quad(trim,p(a,base,0),p(b,base,0),p(b,base,-depth),p(a,base,-depth));
    const court=[plan(0,-24),plan(width,-24),plan(width,-depth),plan(0,-depth)];
    batch.floor(stone,court,base);
    for(const [l,r] of [[0,a],[b,width]])w.panel(brick,l,r,-.2,head,-depth);
    w.panel(plaster,0,width,head,top,-depth);

    // Damonte's Davis view shows daylight under a white roof frame.
    // The LMS aerial shows a lower return and a separate raised block
    // across the back of the open court. Estimate heights from the
    // storeys below. Keep all three volumes inside the existing wings.
    w.box(steel,0,L,top-.12,top+.14,-.15,.09);
    const x=L*.58,z=L*.94,lintel=top+1.96,cap=top+3.27;
    const left=x+.68,right=z-.68;
    const slab=(mat,a,b,y,d,e)=>batch.quad(mat,p(a,y,d),p(b,y,d),p(b,y,e),p(a,y,e));
    const side=(mat,u,y,h,d,e)=>batch.quad(mat,p(u,y,d),p(u,h,d),p(u,h,e),p(u,y,e));
    for(const [a,b] of [[x,left],[right,z]])w.panel(plaster,a,b,top,lintel,-.66);
    for(const u of [left,right])side(trim,u,top,lintel,-.66,-2.74);
    for(const u of [x,z])side(plaster,u,top,cap,-.66,-9.6);
    w.panel(plaster,x,z,lintel,cap,-.66);
    slab(trim,left,right,lintel,-.66,-2.74);
    slab(plaster,x,z,cap,-.66,-9.6);
    w.panel(plaster,x,z,top,cap,-9.6);
    for(let i=0;i<4;i++){
      const pitch=(right-left)/4;
      glazing(w,left+i*pitch,left+(i+1)*pitch,top,lintel,-2.74,1,i);
    }
    w.box(plaster,width+.8,L-1.25,top,top+1.04,-23.8,-9.6);
    w.box(plaster,2.3,L-3,top,top+2.22,-34.2,-26.6);
    w.box(trim,2.2,L-2.9,top+2.22,top+2.35,-34.3,-26.5);
    return court;
  }

  function housing(ring, base, cove) {
    const levels = cove ? 5 : 3;
    const floor = base+3.85, top = floor+levels*3.07+.86;
    const walls = ring.map((p,i)=>wall(p,ring[(i+1)%ring.length]));
    const street=walls[2];
    let passage,streetReturn;
    if(!cove){
      const court=davisFront(street,base,top);
      const side=[ring[1],...court,ring[2]];
      const returns=side.slice(1).map((end,i)=>wall(side[i],end));
      streetReturn=returns[4];
      passage=returns[3]; // Court face of the wing over the opening.
      walls.splice(1,1,...returns);
    }
    for(const w of walls){
      if(cove || (w!==street && w!==passage))w.panel(steel,0,w.length,-.2,floor);
    }
    if(cove)coveCourt(walls,base,floor,top);
    const roof = [];
    for (const [i,w] of walls.entries()) {
      const len = w.length;
      const front = cove && i===1;
      roof.push(w.origin);
      if(cove && i>=8 && i<=10)continue;
      if(cove && (i===3 || i===11)){
        coveReturn(w,base,floor,top,i===11);
        continue;
      }
      if(cove && (i===0 || i===2)){
        const groups=i===0 ? [[0,.62,5,.53],[.65,1,3,.31]]
          : [[0,.35,3,.69],[.38,1,5,.43]];
        coveElevation(w,base,floor,top,groups,i===0?0:i===2?len:null);
        continue;
      }
      if(!cove && (w===street || w===passage))continue;
      const bays = front ? 20 : Math.max(1,Math.round(len/4.25));
      // Reserve individual sash geometry for the exposed elevations.
      // Keep the narrow service slot between the wings simple.
      const detailed = cove ? i===7 : w===streetReturn;
      if (!front && !detailed) {
        // The long party wall behind the warehouse has no exposed
        // windows in the aerial. Keep the side court light and open.
        if(len<6 || (!cove && w===walls.at(-1)))w.panel(plaster,0,len,floor,top);
        else courtWindows(w,floor,top,bays,cove);
        continue;
      }
      const span = len/bays;
      for (let j=0;j<bays;j++) {
        const a=j*span, b=a+span;
        const lower = front && ((j>=4 && j<8) || (j>=12 && j<16));
        const high = top-(lower?3.07:0);
        if (lower) {
          const add = (u,d) => {const [x,,z]=w.point(u,top,d); roof.push([x,z]);};
          if (j===4 || j===12) {add(a,0); add(a,-2.35);}
          if (j===7 || j===15) {add(b,-2.35); add(b,0);}
        }
        const face = !cove || lower ? brick : stone;

        if (lower) {
          w.panel(plaster,a,b,high,top,-2.35);
          const p=(u,y,d)=>w.point(u,y,d);
          batch.quad(trim,p(a,high,0),p(b,high,0),p(b,high,-2.35),p(a,high,-2.35));
          const end=j===4 || j===12 ? a : j===7 || j===15 ? b : null;
          if(end!==null)batch.quad(plaster,p(end,high,0),p(end,high,-2.35),p(end,top,-2.35),p(end,top,0));
        }
        if (len<6) continue;
        if (front) {
          // Front Street. The two brick terraces each end in a tall
          // glazed bay. Keep the brick lights punched and the pale
          // outer stacks proud of the wall, as in the LMS corner view.
          const stack=j%4,wide=stack===0||stack===3;
          const glazed=lower && stack===3;
          const depth=glazed ? -.24 : !lower&&wide ? .28 : 0;
          const dx=glazed ? .16 : wide ? .97 : 1.53;
          const l=a+dx,r=b-dx;
          w.panel(stone,a,a+.35,base-.48,floor,.38);
          windowBay(w,a+.35,b-.06,base+.08,floor-.24,1,j);
          if(j===0)w.box(steel,0,len,floor-.73,floor-.61,0,.91);
          const cheek=wide&&!lower ? cheeks : face;
          const topLight=high-(lower ? .20 : .86);
          w.panel(face,a,b,topLight,high);
          for(const [edge,x] of [[a,l],[b,r]]){
            const lo=Math.min(edge,x),hi=Math.max(edge,x);
            w.panel(cheek,lo,hi,floor,topLight,depth);
            if(depth!==0){
              const p=(u,y,d)=>w.point(u,y,d);
              batch.quad(cheeks,p(edge,floor,0),p(edge,floor,depth),
                p(edge,topLight,depth),p(edge,topLight,0));
            }
          }
          if(!lower){
            sashStack(w,l,r,floor,topLight,depth,(wide?4:0)+j%4);
          }else for(let k=0;k<4;k++){
            const y=floor+k*3.07;
            const sill=glazed?y:y+.62;
            const headLight=glazed?Math.min(y+3.07,topLight):y+2.66;
            if(!glazed){
              w.panel(brick,l,r,y,sill);
              w.panel(brick,l,r,headLight,Math.min(y+3.07,topLight));
            }
            glazing(w,l,r,sill,headLight,depth,wide?1:0,(j+k)%4);
          }
          if(depth!==0)for(const y of [topLight,floor])
            batch.quad(trim,w.point(a,y,0),w.point(b,y,0),w.point(b,y,depth),w.point(a,y,depth));
          continue;
        }
        w.panel(face,a,b,floor,high);
        w.panel(face,a,a+.39,base-.7,floor,.51);
        windowBay(w,a+.45,b-.08,base+.19,floor-.23,1,i+j);
        if(cove){
          if(j%3===1){
            sashStack(w,a+.55,a+span*.42,floor,top-.86,.16,j%4);
            sashStack(w,b-span*.42,b-.55,floor,top-.86,.16,(j+1)%4);
          }else{
            w.panel(trim,a+.28,b-.28,floor,top-.86,.12);
            sashStack(w,a+.58,b-.58,floor,top-.86,.28,4+j%4);
          }
        }else for(let k=0;k<levels;k++){
          const y=floor+k*3.07;
          if(j%3===1){
            windowBay(w,a+.55,a+span*.42,y+.17,y+2.79,1,j+k);
            windowBay(w,b-span*.42,b-.55,y+.17,y+2.79,1,j+k+1);
          }else windowBay(w,a+.58,b-.58,y+.17,y+2.79,1,i+j+k);
        }
      }
      if (!front) w.panel(steel,0,len,top-.12,top,.045);
    }
    batch.floor(trim,roof,top);
    if (cove) {
      // The aerial shows a spine set back from the planted terraces
      // with white enclosures over the middle and north roof wings.
      const w=walls[1],L=w.length;
      for(const j of [0,8,16]){
        const a=L*j/20,b=L*(j+4)/20;
        for(let k=0;k<=5;k++){
          const y=floor+k*3.07;
          w.panel(trim,a,b,y-.085,y+.1,.46);
        }
      }
      // Separate the three white roof rooms with lower deck sections.
      for(const j of [0,8,16])w.box(trim,L*j/20,L*(j+4)/20,top-.12,top+.1,-.18,.08);
      for(const j of [4,12]){
        const a=L*j/20,b=L*(j+4)/20;
        w.box(trim,a,b,top,top+.09,-2.52,-2.35);
        w.box(plaster,a,b,top,top+.68,-10.6,-5.95);
      }
      for(const [a,b,back,d,h] of [[5,12,-24,-13,2.25],[L*.43,L*.58,-15,-3.8,2.62],
        [L-13,L-6,-29,-12,2.34]]){
        w.box(plaster,a,b,top,top+h,back,d);
        const run=b-a;
        for(const x of [a+.16*run,b-.26*run])windowBay(w,x,x+run*.10,top+.48,top+h-.55,1,2,d);
        w.box(trim,a-.11,b+.11,top+h,top+h+.13,back-.11,d+.11);
      }
      // Planted strips over the two lower brick fronts sit behind the lip.
      const planting=finish('#928451');
      for(const j of [4,12]){
        const a=L*j/20,b=L*(j+4)/20;
        w.box(steel,a,b,top-3.07,top-2.81,-.22,.08);
        w.box(planting,a+.25,b-.25,top-3.07,top-2.45,-2.32,-.34);
        for(let k=0;k<4;k++){
          const x=a+(k+.5)*L/20;
          windowBay(w,x-.72,x+.72,top-2.3,top-.72,1,k,-2.35);
        }
      }
    }
  }

  // JLL's NorthPark aerial and the Davis elevation by Bruce Damonte show
  // three rows around two garden courts on the south side of Broadway.
  // Keep the mapped superblock as the podium. Estimate the roof steps,
  // projecting flues and inward-facing sloped glazing within that outline.
  function commons(ring,base,height) {
    const row = wall(ring[0],ring[3]); // Front to Davis, positive depth into the block
    const deck = base+3.35;
    const coping = finish('#c38b74'), shadow = finish('#502f28');
    const terrace = finish('#914e3e'), garden = finish('#526043');
    shell(batch,ring,ring,-.2,deck,brick,garden);
    const at = (u,d) => {
      const [x,,z] = row.point(u,0,d);
      return [x,z];
    };
    const end = (u,a,b) => wall(at(u,a),at(u,b));
    const length = row.length;
    // Each mass sits on the podium. Keep four walls and a roof in
    // the skyline batch without buried undersides or stacked cap boxes.
    function mass(mat,roof,a,b,lo,hi,front,back) {
      row.panel(mat,a,b,lo,hi,front);
      row.panel(mat,a,b,lo,hi,back);
      const p=(u,d)=>row.point(u,hi,d);
      for (const u of [a,b]) batch.quad(mat,row.point(u,lo,front),row.point(u,lo,back),p(u,back),p(u,front));
      batch.quad(roof,p(a,front),p(b,front),p(b,back),p(a,back));
    }
    // Looking from Davis, the blocks are joined over the raised gardens.
    for (const [a,b] of [[14.6,34.8],[47.6,67.8]]) {
      for (const [u,sign] of [[1.6,1],[length-12,-1]]) {
        const top = base+height+.6;
        mass(brick,terrace,u,u+10,deck,top+.21,a,b);
        const face = end(sign>0?u:u+10,a,b);
        for (let j=0;j<4;j++) {
          const x=1.2+j*5;
          windowBay(face,x,x+2.7,deck+.56,deck+2.8,sign,j);
          windowBay(face,x,x+2.7,deck+3.63,deck+5.87,sign,j+1);
        }
      }
    }
    const davis=wall(ring[3],ring[2]);
    for (let i=0;i<10;i++) {
      const x=i*length/10;
      if (i!==2 && i!==7) {
        const start=i*davis.length/10+.8;
        davis.panel(shadow,start,start+6,base+.35,deck-.28,-.15);
        windowBay(davis,start+.24,start+5.76,base+.56,deck-.55,-1,i,-.15);
      }
      row.panel(shadow,x+.6,x+7.2,base+.6,deck-.36,-.09);
      row.panel(steel,x+.9,x+6.9,base+.72,deck-.68,-.17);
    }
    for (const [index,d] of [1,34,67].entries()) {
      const span=(length-3)/10;
      for (let j=0;j<10;j++) {
        const a=1.5+j*span, b=a+span;
        const step=(j+index*2)%5;
        const top=base+height+[.5,.5,1.9,1.1,.1][step];
        const front=d+(step===2 || step===3 ? 1.6 : .65);
        const back=d+13.7;
        mass(brick,terrace,a,b,deck,top+.24,front,back);
        // Stagger the chimney stacks across party walls to break the
        // long profile. A deep masonry cheek shades the projecting bay.
        mass(brick,coping,a+.25,a+1.71,deck,top+1.95,d-.42,front+.25);
        if (index===0 || j<2 || j>=8) {
          row.box(shadow,a+2,b-1,deck+.22,deck+3.06,front-.6,front);
          windowBay(row,a+2.18,b-1.18,deck+.4,deck+2.93,-1,j,front-.6);
          windowBay(row,a+2.27,a+3.54,top-2.68,top-.64,-1,j+1,front);
          windowBay(row,b-2.63,b-1.36,top-2.68,top-.64,-1,j+2,front);
        }
        if (step===2 || step===3) {
          row.box(brick,b-2.5,b-.35,top+.24,top+1.31,front+2,front+5.8);
        }
        if (j===0 || j===9) {
          const face=end(j===0?a:b,front,back);
          for (const x of [1,5,9]) {
            windowBay(face,x,x+2.26,deck+.42,deck+2.87,j===0?1:-1,index+x);
            windowBay(face,x+.38,x+1.88,top-2.73,top-.67,j===0?1:-1,x);
          }
        }
        if (step===1 || step===3) {
          const p=(u,h,z)=>row.point(u,top+.24+h,back-z);
          const l=a+1,r=b-.8;
          batch.quad(glass[1],p(l,0,0),p(r,0,0),p(r,1.66,3),p(l,1.66,3));
          for (const u of [l,r]) batch.triangle(brick,p(u,0,0),p(u,1.66,3),p(u,0,3));
          row.panel(terrace,l,r,top+.24,top+1.9,back-3);
        }
      }
    }
  }

  // Esri World Imagery and the Gateway aerial show two long banks, two
  // central clusters and shorter wings around planted courts. The Pacific
  // Avenue elevation guides the brick openings. Height, roof steps and
  // solarium depths are estimates for the landward view from Pier 7.
  function bayCommons(ring,base) {
    const row=wall(ring[3],ring[0]); // north to south, depth positive inland
    const deck=base+3.6, length=row.length;
    const garden=finish('#526448'), roof=finish('#ac624b');
    const point=(u,d)=>{
      const [x,,z]=row.point(u,0,d);
      return [x,z];
    };
    const side=(u,a,b)=>wall(point(u,a),point(u,b));
    const cap=(a,b,l,r,h,mat)=>batch.quad(mat,row.point(a,h,l),row.point(b,h,l),
      row.point(b,h,r),row.point(a,h,r));
    for (let j=0;j<4;j++) {
      const w=wall(ring[j],ring[(j+1)%4]);
      strip(w,0,w.length,-.2,deck,0,8,193,256);
    }
    batch.floor(garden,ring,deck);

    // Only the exterior faces and roof are visible above the podium.
    function bank(a,b,front,back,high) {
      const n=Math.round((b-a)/10);
      for (const d of [front,back]) strip(row,a,b,deck,high,d,n);
      for (const u of [a,b]) strip(side(u,front,back),0,back-front,deck,high,0,Math.round((back-front)/10));
      cap(a,b,front,back,high,roof);
    }
    bank(2,length-2,62,80,deck+9.4);
    bank(3,14,21,61,deck+6.7);
    bank(length-14,length-3,21,61,deck+6.7);
    for (const start of [18,44]) bank(start,start+20,32,51,deck+9.9);

    const pitch=(length-5)/8;
    const height=i=>deck+[9.3,10.4,9.1,9.8][i%4];
    const depth=i=>1+[0,1.1,.55,2.2][i%4];
    const sill=deck+6.3;
    for (let i=0;i<8;i++) {
      const a=2.5+i*pitch, b=a+pitch;
      const top=height(i);
      const front=depth(i), fold=front+1.65;
      strip(row,a,b,deck,sill,front,1,54,188,i);
      strip(row,a,b,sill,top,front,1,0,54,i,fold);
      row.panel(brick,a,b,deck,top,20);
      if (i===0 || i===7) {
        const end=side(i===0?a:b,front,20);
        strip(end,0,end.length,deck,sill,0,2,54,188);
        strip(end,0,end.length,sill,top,0,2,0,54,0,0,1.65);
      }
      // A single party wall closes both roofs. Only the cheek beside
      // the recessed bay and the step above the lower roof are exposed.
      if (i>0) {
        const edge=Math.min(front,depth(i-1));
        const high=Math.max(top,height(i-1));
        const p=(d,y)=>row.point(a,y,d);
        batch.quad(brick,p(edge,deck),p(20,deck),p(20,high),p(edge,sill));
        batch.triangle(brick,p(edge,sill),p(20,high),p(edge+1.65,high));
      }
      cap(a,b,fold,20,top,roof);
      // The projecting party walls turn up into a pair of chimney faces.
      const high=top+[1.65,.82,2.04,1.15][i%4];
      row.panel(brick,b-1.46,b-.37,deck,high,front-.36);
      const cheek=side(b-.37,front-.36,fold+.5);
      cheek.panel(brick,0,cheek.length,deck,high);
      cap(b-1.46,b-.37,front-.36,fold+.5,high,roof);
    }
  }

  // SF Planning 2016-007850ENV, figures 10 and 11. The Broadway
  // elevation is two storeys, with a lower service court on Davis.
  // Fit the narrow upper lights and projecting bands to the OSM lot.
  function broadwayReturn(ring,base) {
    const [corner,west,rear,east]=ring;
    const street=wall(west,corner),end=wall(corner,east);
    const L=end.length,turn=L*.55;
    const plan=(w,x,d)=>{const [u,,v]=w.point(x,0,d);return [u,v];};
    // Cut back the north end at the yard instead of stretching the
    // upper storey to the passage. The yard depth is estimated.
    const fold=plan(end,turn,0),inside=plan(end,turn,-5.8),gate=plan(end,L,-5.8);
    const parapet=base+7.96, belt=base+3.86, deck=parapet-.34;
    const shade=finish('#685f58'),cap=finish('#f4ede0');

    // Miter the bands on the actual oblique corner. The two street
    // faces share an edge, with caps only at the far end of each run.
    const miter=(street.tz*end.tx-street.tx*end.tz)/(1+street.tx*end.tx+street.tz*end.tz);
    function courses(w){
      const len=w.length;
      w.panel(trim,0,len,-.2,base+1.05);
      const left=(y,d)=>w.point(w===street?0:-miter*d,y,d);
      const right=(y,d)=>w.point(w===street?len+miter*d:len,y,d);
      const capEnd=w===street?left:right;
      for(const [mat,y,h,d] of [[cap,belt-.24,.18,.19],[stone,parapet-.55,.23,.21],
        [cap,parapet-.32,.13,.34]]){
        batch.quad(mat,left(y,d),right(y,d),right(y+h,d),left(y+h,d));
        batch.quad(shade,left(y,0),right(y,0),right(y,d),left(y,d));
        batch.quad(mat,left(y+h,0),right(y+h,0),right(y+h,d),left(y+h,d));
        batch.quad(mat,capEnd(y,0),capEnd(y,d),capEnd(y+h,d),capEnd(y+h,0));
      }
      w.panel(trim,0,len,parapet-.19,parapet);
    }
    // Three tall upper lights over each pair of broader openings.
    function elevation(w,openings){
      const len=w.length;
      function course(lo,hi,sill,head,lights){
        masonry(w,0,len,lo,sill,base);
        masonry(w,0,len,head,hi,base);
        let start=0;
        for(const [i,[x,width]] of lights.entries()){
          const a=x-width/2,b=x+width/2;
          masonry(w,start,a,sill,head,base);
          // The inland half is only seen at a distance from the public
          // crossing. Keep the openings but use the atlas for their shade.
          const d=w===street&&x<len/2?0:-.27;
          if(d){
            const p=(u,y,z)=>w.point(u,y,z);
            for(const u of [a,b])batch.quad(stone,p(u,sill,0),p(u,sill,d),p(u,head,d),p(u,head,0));
            for(const y of [sill,head])
              batch.quad(y===head?shade:stone,p(a,y,d),p(b,y,d),p(b,y,0),p(a,y,0));
          }
          glazing(w,a,b,sill,head,d,width>1.75?1:0,(i+1)%4);
          start=b;
        }
        masonry(w,start,len,sill,head,base);
      }
      course(base+1.05,belt,base+1.32,base+3.37,openings[0]);
      course(belt,parapet-.19,base+4.42,base+6.76,openings[1]);
      courses(w);
    }
    const pitch=street.length/4,lower=[],upper=[];
    for(let i=0;i<4;i++){
      const x=i*pitch;
      lower.push([x+.24*pitch,1.34],[x+.71*pitch,2.48]);
      upper.push([x+.20*pitch,1.18],[x+.55*pitch,1.18],[x+.79*pitch,1.18]);
    }
    elevation(street,[lower,upper]);
    elevation(wall(corner,fold),[[[1.07,1.04],[turn-2.58,2.57]],[[2.15,1.1],[turn-2.35,1.1]]]);
    const outline=[fold,inside,gate,rear,west];
    for(let i=1;i<outline.length;i++){
      const w=wall(outline[i-1],outline[i]);
      w.panel(plaster,0,w.length,-.2,parapet);
    }
    batch.floor(trim,[corner,...outline],deck);
    // A thin cantilever shades the recessed service gates visible in
    // the Davis photograph. Leave the rest of the court open to the sky.
    const roof=base+3.58;
    const slab=(mat,y,a,b)=>batch.quad(mat,end.point(turn,y,a),end.point(L,y,a),
      end.point(L,y,b),end.point(turn,y,b));
    slab(trim,base+.14,-5.8,0);
    end.panel(trim,turn,L,-.2,base+.14);
    slab(steel,roof-.23,-5.8,-1.4);
    slab(trim,roof,-5.8,-1.4);
    end.panel(stone,turn,L,roof-.23,roof,-1.4);
    grille(end,turn,L,base+.14,roof-.23,-1.59);
    const yard=wall(gate,east);
    yard.panel(plaster,0,yard.length-1.4,-.2,roof);
  }

  // Figure 11 of SF Planning 2016-007850ENV gives the two elevations
  // and the roof step. Estimate reveals and finishes from the adjacent
  // LMS street photo, and rooflights from Esri World Imagery.
  function loft(ring,base) {
    const davis=wall(ring[0],ring[1]), vallejo=wall(ring[0],ring[3]);
    const L=davis.length, depth=vallejo.length, step=depth*.42;
    const low=base+7.72, high=base+10.99;
    const lip=finish('#b77556'), reveal=finish('#543e35');
    const p=(u,d,h)=>davis.point(u,h,d);
    // Fold a lower roof behind the street parapet. Leave both street
    // elevations open for the window reveals, including the low wing.
    const cut=ring.slice(0,2).map(([x,z],i)=>{
      const [a,b]=ring[3-i];
      return [x+.42*(a-x),z+.42*(b-z)];
    });
    const rear=wall(ring[3],ring[2]), party=wall(ring[1],ring[2]);
    rear.panel(brick,0,rear.length,-.2,low);
    party.panel(brick,0,party.length,-.2,low);
    party.panel(brick,0,step,low,high);
    wall(...cut).panel(brick,0,L,low-.34,high);
    batch.floor(plaster,[...cut,ring[2],ring[3]],low-.32);
    batch.floor(plaster,[ring[0],ring[1],cut[1],cut[0]],high-.36);

    // Punch each row through the wall. Positive depth runs into the
    // building on Davis, negative on Vallejo. Reuse the skyline atlas.
    function bank(w,run,count,half,lo,hi,sign,upper){
      const pitch=run/count;
      const inset=sign*(upper ? .23 : .34);
      const sill=base+(upper?5.96:1.08),head=base+(upper?8.36:5.19);
      // The continuous courses above and below the openings share
      // two long faces. Split the base only at the service door.
      w.panel(brick,0,run,head,hi);
      if(upper)w.panel(brick,0,run,lo,sill);
      else{
        const door=3.5*pitch;
        w.panel(brick,0,door-half,lo,sill);
        w.panel(brick,door+half,run,lo,sill);
        w.panel(brick,door-half,door+half,lo,base);
      }
      let last=0;
      for(let i=0;i<count;i++){
        const x=(i+.5)*pitch,a=x-half,b=x+half;
        const bottom=!upper && i===3 ? base : sill;
        w.panel(brick,last,a,sill,head);
        for(const u of [a,b])batch.quad(reveal,w.point(u,bottom,0),w.point(u,head,0),
          w.point(u,head,inset),w.point(u,bottom,inset));
        for(const y of [bottom,head]){
          batch.quad(y===head?reveal:lip,w.point(a,y,0),w.point(b,y,0),
            w.point(b,y,inset),w.point(a,y,inset));
        }
        loftLight(w,a,b,bottom,head,inset,upper?(i+Math.floor(i/4))%3:'factory');
        last=b;
      }
      w.panel(brick,last,run,sill,head);
    }
    const split=base+5.53;
    bank(vallejo,depth,7,1.17,-.2,split,-1,false);
    bank(vallejo,step,5,.62,split,high,-1,true);
    vallejo.panel(brick,step,depth,split,low);
    vallejo.box(lip,0,depth,split,split+.16,-.03,.09);

    // Set the bank of industrial lights and two entries back under
    // the continuous white beam. Keep the wider blind piers to the north.
    const head=base+4.56;
    bank(davis,L,16,.58,head,high,1,true);
    davis.box(plaster,0,L,head,head+.54,-.14,.53);
    davis.panel(reveal,0,L,head,head+.09,-.15);
    const shop=L*27/42;
    const span=(L-shop)/3;
    for(let i=0;i<3;i++){
      const u=shop+i*span;
      loftLight(davis,u,u+span,base,head,.34,'shop');
      davis.box(plaster,u,u+.25,-.2,head,-.05,.33);
    }
    davis.panel(brick,shop,L,-.2,base,.34);
    let pier=0;
    for(const [a,b,entry] of [[1.55,5.26,false],[10.54,15.5,true],[16.54,20.5,false],[21.54,26.5,true]]){
      const left=a*L/42, right=b*L/42;
      davis.panel(brick,pier,left,-.2,head);
      pier=right;
      for(const x of [left,right])
        batch.quad(reveal,p(x,0,head),p(x,0,-.2),p(x,.53,-.2),p(x,.53,head));
      const sill=base+(entry ? 0 : 1.08);
      if(entry)davis.panel(brick,left,right,-.2,sill,.5);
      if(entry){
        // A continuous steel transom across the paired inset leaves.
        loftLight(davis,left,right,base+3.05,head,.48,'factory');
        const mid=(left+right)/2;
        glazing(davis,left,mid,sill,base+3.05,.48,1,0);
        glazing(davis,mid,right,sill,base+3.05,.48,1,2);
        davis.panel(steel,left,right,base+2.99,base+3.13,.38);
      }else{
        loftLight(davis,left,right,sill,head,.48,'factory');
        davis.panel(lip,left,right,sill-.16,sill,0);
        batch.quad(lip,p(left,0,sill),p(right,0,sill),p(right,.5,sill),p(left,.5,sill));
        davis.panel(brick,left,right,-.2,sill-.16,0);
      }
    }
    davis.panel(brick,pier,shop,-.2,head);
    for(const x of [shop,L]) {
      const d=.34;
      batch.quad(trim,p(x,0,-.2),p(x,0,head),p(x,d,head),p(x,d,-.2));
    }
    // The white belt sits under a projecting brick crown in the
    // Davis street view. Carry its coping around the change in height.
    davis.box(plaster,0,L,high-1.53,high-1.08,-.15,.04);
    davis.box(reveal,0,L,high-1.08,high-.94,-.24,.05);
    davis.box(brick,0,L,high-.94,high-.11,-.22,.29);
    davis.box(lip,0,L,high-.11,high+.06,-.28,.34);
    for(const [a,b,h] of [[0,step,high],[step,depth,low]]){
      vallejo.box(lip,a,b,h-.15,h+.06,-.29,.11);
      vallejo.panel(reveal,a,b,h-.4,h-.14,-.29);
      // Only the top of this coping is exposed along the party wall.
      batch.quad(trim,party.point(a,h,-.04),party.point(b,h,-.04),
        party.point(b,h,.25),party.point(a,h,.25));
    }
    wall(...cut).box(trim,0,L,high-.10,high+.06,-.09,.33);
    rear.panel(trim,0,L,low-.11,low+.06,.05);
    batch.quad(trim,rear.point(0,low+.06,.05),rear.point(L,low+.06,.05),
      rear.point(L,low+.06,-.24),rear.point(0,low+.06,-.24));

    // Individual raised skylights, offset around the larger roof
    // enclosures as in the aerial. Pitch and curb heights are estimated.
    for(const [d,h,centres] of [[8,high,[5,14,19,26,32]],[22,low,[5,11,17,23,29,35]],
      [28,low,[10,16,22,28,34]],[36,low,[12,18,24,30,36]]]){
      for(const x of centres){
        const corners=[[x-1,d-1],[x+1,d-1],[x+1,d+1],[x-1,d+1]];
        const top=corners.map(([u,v])=>p(x+.85*(u-x),d+.85*(v-d),h+.10+.19*(v-d)));
        batch.quad(glass[0],...top);
        for(let k=0;k<4;k++){
          const n=(k+1)%4;
          batch.quad(k===0?steel:trim,p(...corners[k],h-.37),p(...corners[n],h-.37),top[n],top[k]);
        }
      }
    }
    for(const [a,b,d,h] of [[7,12,6,high],[24,30,12,high],[4,8,32,low]]){
      for(const v of [d,d+3])davis.panel(trim,a,b,h-.36,h+.97,v);
      for(const u of [a,b])batch.quad(trim,p(u,d,h-.36),p(u,d+3,h-.36),p(u,d+3,h+.97),p(u,d,h+.97));
      batch.quad(plaster,p(a,d,h+.97),p(b,d,h+.97),p(b,d+3,h+.97),p(a,d+3,h+.97));
      davis.panel(steel,a+.28,b-.28,h+.12,h+.66,d-.02);
    }
  }

  return (name,first,ring,base,h) => {
    const kind = name==='ABC Broadcast Center (KGO/KRON)'?'studio':!name && parcels.get(first.join(','));
    if (!kind) return false;
    const side = kind==='studio'?4:0;
    brick ??= broadwayBrick(finish,wall(ring[side],ring[side+1]));
    if (kind==='studio') broadcastCenter(batch,wall,ring,base+h,finish,inset,brick,studioBay,concrete,ribbonBand);
    else if (kind==='bayCommons') bayCommons(ring,base);
    else if (kind==='commons') commons(ring,base,h);
    else if (kind==='cove' || kind==='davis') housing(ring,base,kind==='cove');
    else if (kind==='low') broadwayReturn(ring,base);
    else loft(ring,base);
    return true;
  };
}
