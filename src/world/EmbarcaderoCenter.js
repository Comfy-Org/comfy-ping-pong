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
  // Glass in the upper storeys picks up the sky. Group the darker
  // reflections low on the wall and keep the returns in continuous shade.
  const tint=(r,g,b,v)=>`rgb(${r+v},${g+v},${b+v})`;
  for(let i=0;i<16;i++){
    const x=i*32;
    const tone=(i*7%9)-4;
    // The April oblique view shows pale vertical ribs, blue-grey
    // spandrels and groups of panes reflecting the same patch of sky.
    rect(tint(190,199,203,tone),x,0,32,2048);
    const reflectionLine=11+5*Math.cos(i*Math.PI/8)+3*Math.sin(i*Math.PI/4);
    for(let j=4;j<45;j++){
      const y=40*j;
      const sky=THREE.MathUtils.smoothstep(j,reflectionLine-1,reflectionLine+2);
      const light=tone+Math.round(22*sky+.6*j)+((i*5+j*7+i*j)%9)-4;
      const blue=Math.round(17*sky);
      rect(tint(143,160,174,tone+Math.round(9*sky)),x+5,y,22,40);
      rect('#768b9a',x+5,y,22,1);
      rect('#344e62',x+5,y+5,22,30);
      rect('#162839',x+7,y+5,18,30);
      rect(tint(19,36,51+blue,light),x+8,y+6,16,26);
      rect(tint(15,28,42+blue,light),x+8,y+29,16,3);
      if((13*i+7*j)%17<3){
        const drop=5+(i*j)%15;
        rect(tint(70,90,109,light),x+8,y+32-drop,16,drop);
      }
    }
    // Carry the lit arris and shaded reveal past the floor bands.
    rect('#dce2df',x+2,160,3,1640);
    rect('#899ca8',x+5,160,2,1640);
    rect('#253b51',x+25,160,2,1640);
    rect('#91a4b4',x+27,160,3,1640);
    // Tall blind flutes share the pier centres of the office bays.
    for(const [y,h] of [[120,40],[1800,64]]){
      rect('#455560',x,y,32,h);
      rect(tint(195,199,198,tone),x+3,y,23,h);
      rect('#dedfd9',x+3,y,4,h);
      rect('#9ba7ad',x+26,y,3,h);
      rect('#425566',x,y+h-4,32,2);
      rect('#d7dedd',x,y+h-2,32,2);
    }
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
  // Fold the UV strip into the window reveals. On the long walls
  // limit the folds to the bays framing the silhouette.
  return (w,lo,hi,first,last,count,depth=0,recess=0,edgeBays=count)=>{
    const a=first/2048,b=last/2048;
    const span=(u,v,d,e)=>{
      const left=u*w.length/count,right=v*w.length/count;
      batch.quad(mat,w.point(left,lo,d),w.point(right,lo,e),
        w.point(right,hi,e),w.point(left,hi,d));
      uv.push(u/16,a,v/16,a,v/16,b,u/16,a,v/16,b,u/16,b);
    };
    if(!recess)return span(0,count,depth,depth);
    const back=depth-recess;
    span(0,5/32,depth,depth);
    const bay=i=>{
      span(i+5/32,i+7/32,depth,back);
      span(i+7/32,i+25/32,back,back);
      span(i+25/32,i+27/32,back,depth);
      span(i+27/32,Math.min(i+1+5/32,count),depth,depth);
    };
    const lastRun=Math.max(count-edgeBays,edgeBays);
    for(let i=0;i<edgeBays;i++)bay(i);
    if(lastRun>edgeBays)span(edgeBays+5/32,lastRun+5/32,depth,depth);
    for(let i=lastRun;i<count;i++)bay(i);
  };
}

export function centerTowers(batch,wall,project,finish,roof){
  const panel=facade(batch,finish);
  const concrete=finish('#d8d7ce'),shadow=finish('#65717a'),soffit=finish('#494e52');
  return (id,base,height)=>{
    const {origin:[e,n],start,levels,parts}=towers[id];
    const nearest=id===4;
    // The high screen spans about two window pitches in the oblique
    // photograph. Only a low coping runs along the two lower shoulders.
    const screen=nearest ? 7.6 : levels===45 ? 6.6 : 5.4;
    const coping=nearest ? .54 : .8;
    const pitch=(height-screen)/levels;
    const at=(u,v)=>project([e+.988*u-.155*v,n+.155*u+.988*v]);
    const floor=j=>base+j*pitch;
    const roofAt=j=>floor(j)+(j===levels ? screen : coping);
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
      if(!nearest){
        panel(w,lo,head,(lo-base)*40/pitch,top*40,bays);
        panel(w,head,cap,1801,1863,bays);
        return;
      }
      if(!below){
        // The long north plinth is exposed from the pier. Stop its
        // glazing above grade, leaving a solid base under the terrain.
        if(w.length>20){
          w.panel(shadow,0,w.length,lo,0);
          panel(w,0,deck,1873,1943,16*Math.round(w.length/22));
        }else w.panel(shadow,0,w.length,lo,deck);
        panel(w,deck,ceiling,1953,2008,bays);
      }
      if(!below && (end || w.length>20)){
        // The four-window ends meet the broad shoulders at a solid
        // corner. Keep the glass inside the half-fin width there.
        const depth=Math.min(end ? .29 : .19,(end ? .18 : .13)*w.length/bays);
        panel(w,ceiling,floor(4),120,160,bays);
        panel(w,floor(4),head,160,top*40,bays,0,depth,end ? bays : 4);
        for(const y of [floor(4),head]){
          batch.quad(y===head ? soffit : shadow,w.point(0,y,0),w.point(w.length,y,0),
            w.point(w.length,y,-depth),w.point(0,y,-depth));
        }
      }else {
        const sill=below ? lo : ceiling;
        panel(w,sill,head,(sill-base)*40/pitch,top*40,bays);
      }
      // Keep a continuous shadow below the fluted screen and a
      // narrow, solid lip above the louvres, inside the roof outline.
      if(top===levels){
        w.panel(shadow,0,w.length,head,head+.26);
        panel(w,head+.26,cap,1801,1864,bays);
      }
      else w.panel(concrete,0,w.length,head,cap);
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
