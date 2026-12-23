import * as THREE from 'three';

// Local metres on the downtown grid. Snap the nearly coincident party walls
// of the bayview.json building parts (© OpenStreetMap contributors, ODbL)
// to a common line. Each strip gives its far side, west/east ends and roof
// level. The six bay-facing setbacks on Four follow Dead.rabbit's April
// 2021 photographs. CTBUH gives 173.7 m and 45 floors for the high pair.
// Intermediate levels, column pitches and podium recesses are estimates.
const towers={
  1:{origin:[-671.8,360.5],start:-16.4,levels:45,parts:[
    [-10.8,-18.9,17.8,31],[-4.3,-31.1,37.5,37],[.4,-33.1,35.1,45],
    [5.5,-37.5,29.4,45],[11.3,-37.5,26.8,37],[16.5,-25.2,16.3,31]]},
  2:{origin:[-574.15,417.8],start:-17.8,levels:34,parts:[
    [-11.1,-27.1,38.9,26],[-7.2,-31.8,38.9,26],[-1.8,-34.3,35.1,34],
    [5.5,-40,35.1,34],[10.1,-40,39,26],[16,-33.8,39,26]]},
  3:{origin:[-473.45,431],start:-16.9,levels:34,parts:[
    [-10.3,-38.4,29.5,26],[-2.9,-38.4,34.1,26],[-.8,-35.4,34.1,34],
    [8.55,-35.4,40.6,34],[14.5,-37.9,40.6,26],[17.9,-37.9,32.3,26]]},
  4:{origin:[-371.15,450.95],start:-18.5,levels:45,parts:[
    [-11.1,-30,26.6,39],[-4.7,-30.1,29.1,42],[1.3,-30.1,31.8,45],
    [6.55,-31.5,29.35,45],[13.6,-29.8,28.8,42],[19,-24.25,27,39]]}
};

// One atlas for all four towers. Explicit bay UVs keep the windows upright
// around every return, including the narrow notches between adjacent wings.
function facade(batch,finish){
  const image=document.createElement('canvas');
  image.width=512;image.height=2048;
  const ctx=image.getContext('2d');
  const rect=(color,x,y,w,h)=>{
    ctx.fillStyle=color;ctx.fillRect(x,image.height-y-h,w,h);
  };
  const panes=['#304458','#263749','#334e62','#31495c','#3f586b','#263d53','#192639'];
  for(let i=0;i<16;i++){
    const x=i*32;
    rect('#c5c5bf',x,0,32,2048);
    for(let j=4;j<45;j++){
      const y=40*j,k=(i*17+j*11+(i^j)*5)%panes.length;
      // Continuous pale flutes flank a narrow, deep steel reveal.
      // Keep the verticals legible when the full tower fits on screen.
      rect('#858d90',x+6,y+4,21,31);
      rect('#101a24',x+7,y+5,20,30);
      rect(panes[k],x+9,y+6,16,27);
      if((13*i+7*j)%17<2)rect('#677985',x+9,y+22,16,11);
      rect('#e6e3da',x,y,3,40);
      rect('#919699',x+29,y,3,40);
      rect('#acafab',x+3,y,26,1);
    }
    // Continue the same bay coordinates through the blind fluted course,
    // deep lower glazing and solid plinth. The top screen has its own UVs.
    for(const [y,h] of [[120,40],[1800,64]]){
      rect('#777e80',x,y,32,h);
      rect('#d2d1c8',x+2,y,20,h);
      rect('#ebe8dc',x+2,y,4,h);
    }
    rect('#e1ded3',x,1860,32,4);
    for(let j=0;j<3;j++){
      const y=j*40;
      rect('#292f32',x,y,32,40);
      rect(panes[(i+j)%7],x+1,y+2,29,24);
      rect('#191f21',x,y+26,32,7);
      rect('#a6a69d',x,y+33,32,7);
      if(i%4===0)rect('#b9bab3',x,y,8,40);
    }
    rect('#888985',x,0,32,4);
  }
  // Reserve the unused top of the atlas for Four's lower terrace.
  // The plinth, shaded storey and planted returns share a single draw.
  rect('#c5c6bd',0,1872,512,72);
  rect('#626b68',0,1872,512,5);
  for(let x=0;x<512;x+=64){
    rect('#959a98',x,1872,1,72);
    rect('#d9d8cb',x+1,1872,2,72);
    if(x>=128 && x<384){
      rect('#303d40',x+9,1887,46,31);
      rect('#58717b',x+12,1890,39,25);
      rect('#222e35',x+30,1890,3,26);
      rect('#3b494f',x+11,1907,41,9);
    }
  }
  for(let x=0;x<512;x+=32){
    rect('#1b282e',x,1952,32,58);
    rect(panes[x/32%7],x+2,1955,28,46);
    rect('#57707a',x+2,1981,28,14);
    rect('#131e22',x,2002,32,8);
  }
  rect('#34452f',0,2016,512,32);
  let seed=109;
  for(let i=0;i<2200;i++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    rect(['#243824','#667144','#435436','#36472c'][seed>>>30],
      (seed>>>10)%512,(seed>>>21)%29+2016,5,4);
  }
  // Ivy hangs over portions of the parapet in the plaza photograph.
  for(let i=0;i<512;i++){
    const t=Math.min(i,512-i);
    const drop=19-t*.24+3*Math.sin(i*.19)+3*Math.cos(i*.056)+2*Math.cos(i*1.6);
    for(let j=0;j<drop;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      rect(['#233b2c','#405b3d','#627347','#2b4f32'][seed>>>30],i,1943-j,1,1);
    }
  }
  const map=new THREE.CanvasTexture(image);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;map.anisotropy=8;
  const mat=finish('#ffffff');
  mat.name='Embarcadero Center precast fins and glazing';
  mat.map=mat.emissiveMap=map;
  mat.emissive.set('#a1aab2');
  const uv=[];
  batch.surfaceUVs.set(mat,uv);
  return (w,lo,hi,first,last,count,depth=0)=>{
    const u=count/16,a=first/2048,b=last/2048;
    w.panel(mat,0,w.length,lo,hi,depth);
    uv.push(0,a,u,a,u,b,0,a,u,b,0,b);
  };
}

export function centerTowers(batch,wall,project,finish,roof){
  const panel=facade(batch,finish);
  const concrete=finish('#d8d7ce'),shadow=finish('#65717a'),soffit=finish('#494e52');
  return (id,base,height)=>{
    const {origin:[e,n],start,levels,parts}=towers[id];
    const nearest=id===4;
    const screen=nearest ? 4.65 : 2.8;
    const pitch=(height-screen)/levels;
    const at=(u,v)=>project([e+.988*u-.155*v,n+.155*u+.988*v]);
    const floor=j=>base+j*pitch;
    const roofAt=j=>floor(j)+(j===levels ? screen : 1.6);
    // The April 2021 plaza view shows a continuous raised deck below
    // the stepped tower, with a deep recessed storey above the plinth.
    // Heights and projections are estimated against the office pitch.
    const deck=floor(1.36),ceiling=floor(3);
    const face=(a,b,top,below=0,end=false)=>{
      const w=wall(a,b);
      const bays=nearest && end ? 4 : Math.max(1,Math.round(w.length/1.54));
      const head=floor(top),cap=roofAt(top);
      // The texture clamps below its base course to meet the sloping terrain.
      const lo=below ? roofAt(below) : -4;
      if(w.length<1){
        w.panel(shadow,0,w.length,lo,cap);
        return;
      }
      if(nearest && !below){
        w.panel(shadow,0,w.length,lo,deck);
        panel(w,deck,ceiling,1953,2008,bays);
        panel(w,ceiling,head,120,top*40,bays);
      }else panel(w,lo,head,(lo-base)*40/pitch,top*40,bays);
      panel(w,head,cap,1801,1863,bays);
      if(!nearest || below)return;

      if(end){
        // Narrow blades on the six water-facing sections.
        for(let i=0;i<4;i++){
          const x=i*w.length/4;
          w.panel(concrete,x,x+.16,ceiling,cap,.17);
          for(const s of [x,x+.16]){
            batch.quad(shadow,w.point(s,ceiling,0),w.point(s,ceiling,.17),w.point(s,cap,.17),w.point(s,cap,0));
          }
        }
      }
    };
    if(nearest){
      const south=-22.8,east=33.6,north=parts.at(-1)[0],west=parts[0][1];
      const run=(a,b)=>wall(at(...a),at(...b));
      // The lower wall spans the tower setbacks. Cap it with one deck
      // and carry the same horizontal joint around both exposed corners.
      const inner=parts[0][2];
      const corners=[[west,south],[east,south],[east,north],[inner,north],[inner,start],[west,start]];
      batch.floor(roof,corners.map(([u,v])=>at(u,v)),deck);
      for(let i=0;i<corners.length;i++){
        if(i===3 || i===4)continue; // Both inner faces meet the tower.
        const w=run(corners[i],corners[(i+1)%corners.length]);
        panel(w,-.25,deck,1873,1943,16*Math.max(1,Math.round(w.length/22)));
        w.panel(concrete,0,w.length,deck-.12,deck+.48,.06);
        w.panel(shadow,0,w.length,deck-.24,deck-.12,.025);
        batch.quad(concrete,w.point(0,deck+.48,.06),w.point(w.length,deck+.48,.06),
          w.point(w.length,deck+.48,-.24),w.point(0,deck+.48,-.24));
      }
      // Unlettered, closed opening at the north end of the lower wall.
      const service=run([east,8.55],[east,17.7]);
      service.panel(soffit,0,service.length,0,3.18,.03);
      service.panel(shadow,.26,service.length-.26,.08,2.82,.05);
      for(let j=1;j<6;j++)service.panel(soffit,.26,service.length-.26,j*.46,j*.46+.045,.065);
      service.box(concrete,-.20,service.length+.20,3.18,3.50,0,.42);
      // Deep transverse blades support the fluted belt. Planted panels
      // occupy the ends of the projecting walls facing the plaza.
      let v=start;
      for(const [next,,u] of parts){
        const w=run([u,v],[u,next]);
        const out=east-u-.4;
        batch.quad(soffit,w.point(0,ceiling,0),w.point(w.length,ceiling,0),
          w.point(w.length,ceiling,.48),w.point(0,ceiling,.48));
        const width=1.18;
        const blade=run([u,v],[u,v+width]);
        batch.quad(concrete,w.point(0,ceiling,0),w.point(width,ceiling,0),
          w.point(width,ceiling,out),w.point(0,ceiling,out));
        for(const s of [0,width]){
          batch.quad(concrete,w.point(s,deck,0),w.point(s,deck,out),w.point(s,ceiling,out),w.point(s,ceiling,0));
        }
        for(let j=0;j<4;j++){
          const step=(ceiling-deck)/4;
          panel(blade,deck+j*step,deck+(j+1)*step,2017,2046,1,out);
        }
        v=next;
      }
      // The broad southern canopy has a thin fascia and dark soffit,
      // with large glazed openings between the supporting piers.
      const w=run([west,start],[east,start]);
      const span=w.length,projection=start-south;
      w.panel(concrete,0,span,ceiling-.82,ceiling,projection);
      w.panel(shadow,0,span,ceiling-.98,ceiling-.82,projection-.08);
      batch.quad(roof,w.point(0,ceiling,0),w.point(span,ceiling,0),
        w.point(span,ceiling,projection),w.point(0,ceiling,projection));
      // Close the returns where the terrace extends past the office wall.
      w.panel(soffit,inner-west,span,deck,ceiling,0);
      batch.quad(concrete,w.point(0,ceiling,0),w.point(0,ceiling,projection),
        w.point(0,ceiling-.82,projection),w.point(0,ceiling-.82,0));
      for(let i=0;i<9;i++){
        const a=span*i/9,b=span*(i+1)/9;
        batch.quad(soffit,w.point(a,ceiling-.82,0),w.point(b,ceiling-.82,0),
          w.point(b,ceiling-.82,projection),w.point(a,ceiling-.82,projection));
        w.panel(concrete,a,a+.64,deck,ceiling-.82,projection-.55);
        for(const u of [a,a+.64]){
          batch.quad(shadow,w.point(u,deck,projection-1.25),w.point(u,deck,projection-.55),
            w.point(u,ceiling-.82,projection-.55),w.point(u,ceiling-.82,projection-1.25));
        }
        w.panel(shadow,a,a+.64,deck,ceiling-.82,projection-1.25);
        // Exposed beams below the continuous concrete edge.
        w.panel(shadow,a,a+.64,ceiling-.82,ceiling-.46,projection+.015);
      }
      const end=run([east,south],[east,start]);
      end.panel(concrete,0,end.length,ceiling-.82,ceiling);
      panel(end,deck+.48,ceiling-.82,1953,2008,4,-.55);
      w.panel(concrete,span-.55,span,deck,ceiling-.82,projection-.55);
      w.panel(shadow,span-2.5,span-.55,deck,ceiling-.82,projection-.55);
    }
    let v=start,prior;
    for(const part of parts){
      const [next,left,right,top]=part;
      const sw=at(left,v),se=at(right,v),ne=at(right,next),nw=at(left,next);
      face(se,ne,top,0,true);
      face(nw,sw,top);
      batch.floor(roof,[sw,se,ne,nw],roofAt(top));
      if(!prior)face(sw,se,top);
      else {
        // Only the exposed ends and the wall above the lower roof survive
        // at a shared edge. This avoids stacked glazing inside the tower.
        const [,l,r,h]=prior;
        if(l!==left)face(sw,at(l,v),left<l?top:h);
        if(r!==right)face(at(r,v),se,right>r?top:h);
        const a=at(Math.max(l,left),v),b=at(Math.min(r,right),v);
        if(top>h)face(a,b,top,h);
        if(top<h)face(b,a,h,top);
      }
      if(part===parts.at(-1))face(ne,nw,top);
      v=next;
      prior=part;
    }
  };
}
