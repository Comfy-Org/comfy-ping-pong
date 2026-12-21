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
  const panes=['#364959','#273747','#435869','#344555','#536674','#303f52','#2b3a4a'];
  for(let i=0;i<16;i++){
    const x=i*32;
    rect('#c5c5bf',x,0,32,2048);
    for(let j=4;j<45;j++){
      const y=40*j,k=(i*17+j*11+(i^j)*5)%panes.length;
      rect('#afb2af',x,y,32,1);
      rect('#767e80',x+5,y+4,22,30);
      rect('#151f29',x+6,y+5,20,29);
      rect(panes[k],x+9,y+6,16,26);
      if((13*i+7*j)%17<2)rect('#86929a',x+9,y+21,16,10);
      rect('#dad6cd',x+1,y,3,40);
      rect('#989b98',x+28,y,2,40);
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
  const map=new THREE.CanvasTexture(image);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=THREE.RepeatWrapping;map.anisotropy=8;
  const mat=finish('#ffffff');
  mat.name='Embarcadero Center precast fins and glazing';
  mat.map=mat.emissiveMap=map;
  mat.emissive.set('#8a98ab');
  const uv=[];
  batch.surfaceUVs.set(mat,uv);
  return (w,lo,hi,first,last,count)=>{
    const u=count/16,a=first/2048,b=last/2048;
    w.panel(mat,0,w.length,lo,hi,0);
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
      panel(w,lo,head,(lo-base)*40/pitch,top*40,bays);
      panel(w,head,cap,1801,1863,bays);
      if(!nearest || below)return;

      // Open-backed fins against the solid facade. Only the six east
      // faces need full-height relief at promenade viewing distances.
      const fin=(x,width,y,h,depth)=>{
        w.panel(concrete,x,x+width,y,h,depth);
        for(const s of [x,x+width]){
          batch.quad(shadow,w.point(s,y,0),w.point(s,y,depth),w.point(s,h,depth),w.point(s,h,0));
        }
      };
      if(end){
        for(let i=0;i<4;i++)fin(i*w.length/4,.18,floor(3),cap,.15);
        // Solid end blades shade the glass between the projecting piers.
        fin(w.length-.21,.21,base,floor(3),1.05);
      }
      if(end || w.length>20){
        const count=Math.ceil(bays/4);
        for(let i=0;i<count;i++)fin(i*w.length/count,.56,base,floor(3),1.05);
        w.box(soffit,0,w.length,floor(3)-.25,floor(3),0,1.08);
        w.panel(concrete,0,w.length,floor(3)-.26,floor(3),1.09);
        w.box(shadow,0,w.length,floor(1)-.25,floor(1),0,.68);
      }
    };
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
