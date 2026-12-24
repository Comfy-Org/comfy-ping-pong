import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// Port of San Francisco, Rincon Park promenade photos. Estimate a
// 2.46 m bay and ten narrow uprights between the wider concrete posts.
// Local +z faces the walk. The gaps above the pavement stay open.
const bay=2.46;

function railPanel(batch,stone) {
  // Sweep the sill and coping between posts. Their ends are buried
  // inside the posts, including where the run turns by the piazza.
  function sweep(profile) {
    for(let i=0;i<profile.length;i++){
      const [d,y]=profile[i],[e,h]=profile[(i+1)%profile.length];
      batch.quad(stone,[.08,y,d],[bay-.08,y,d],[bay-.08,h,e],[.08,h,e]);
    }
  }
  // Recessed joint under the bevel of the lower rail, visible from
  // the walkway. Keep daylight under the sill along the full run.
  sweep([[-.10,.088],[.10,.088],[.109,.102],[.109,.183],[.096,.187],
    [.096,.20],[.114,.205],[.114,.222],[.092,.25],[-.092,.25],[-.10,.225]]);
  sweep([[-.115,.927],[.115,.927],[.115,.956],[.127,.966],[.127,1.027],
    [.114,1.041],[0,1.046],[-.114,1.041],[-.127,1.027],[-.127,.966],[-.115,.956]]);
  // Split the uprights once for the shaded sockets. Narrow
  // chamfers catch oblique light without widening the posts.
  const corners=[[-.048,-.065],[.048,-.065],[.048,.059],[.040,.067],[-.040,.067],[-.048,.059]];
  const heights=[.25,.60,.927];
  for(let i=0;i<10;i++){
    const u=.33+i*.20;
    for(let j=0;j<corners.length;j++){
      const [x,z]=corners[j],[a,b]=corners[(j+1)%corners.length];
      for(let k=1;k<heights.length;k++){
        const lo=heights[k-1],hi=heights[k];
        batch.quad(stone,[u+x,lo,z],[u+a,lo,b],[u+a,hi,b],[u+x,hi,z]);
      }
    }
  }
}

function railPost(batch,stone) {
  // Eased vertical edges, splayed foot and a slightly crowned top.
  const section=(y,r)=>[[-r+.014,-r],[r-.014,-r],[r,-r+.014],[r,r-.014],
    [r-.014,r],[-r+.014,r],[-r,r-.014],[-r,-r+.014]].map(([x,z])=>[x,y,z]);
  // Continue the footing into the lower apron beyond the public paving.
  let rim=section(-.21,.169);
  for(const [y,r] of [[.056,.169],[.087,.154],[.174,.154],[1.029,.154],[1.033,.147],[1.044,.147],[1.05,.154],[1.067,.154],[1.083,.138]]){
    const next=section(y,r);
    for(let j=0;j<8;j++){
      const k=(j+1)%8;
      batch.quad(stone,rim[j],rim[k],next[k],next[j]);
    }
    rim=next;
  }
  for(let j=0;j<8;j++)batch.triangle(stone,rim[j],rim[(j+1)%8],[0,1.092,0]);
}

// One tile per bay. The low beam casts a soft band, strongest against
// the feet and fading into the paving on either side of the rail.
function contactTile(iron=false){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=96;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(256,96);
  const span=iron ? ironBay : bay, radius=iron ? .073 : .165;
  for(let j=0;j<96;j++)for(let i=0;i<256;i++){
    const x=Math.min(i+.5,255.5-i)*span/256;
    const d=Math.abs((j+.5)/96*(iron ? .36 : 1)-(iron ? 0 : .36));
    const foot=Math.hypot(Math.max(0,x-radius),Math.max(0,d-radius));
    const sill=iron ? .21*Math.exp(-d*d*90) : .32*Math.exp(-d*d*29);
    const alpha=.63*Math.exp(-foot*(iron ? 24 : 17))+sill;
    pixels.data.set([24,23,22,255*alpha],4*(j*256+i));
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(1/span,iron ? 1/.36 : 1);
  map.offset.y=iron ? 1 : .64;
  const shade=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  shade.userData.groundTiling=true;
  return shade;
}

export function buildEmbarcaderoRailing(parent,batch,wall,ground,solid,shore){
  const stone=solid('#f4f5f4',.88);
  const map=new THREE.TextureLoader().load(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.repeat.setScalar(1.35);
  map.anisotropy=4;
  stone.map=map;
  // Project the grain onto all three axes. A wall-only projection
  // pulls a single row of texels across the top of the handrail.
  function cast(build){
    return template=>{
      build(template,stone);
      const positions=template.parts.get(stone),uv=[];
      for(let i=0;i<positions.length;i+=3){
        const x=positions[i],y=positions[i+1],z=positions[i+2];
        uv.push(x+.64*z,y+.54*z);
      }
      template.surfaceUVs=new Map([[stone,uv]]);
    };
  }
  const posts=[],panels=[],shadows=[];
  // Keep the broadest post inside the old shoulder clearance. Split
  // at the park paving joint so the shade rests on both slab heights.
  const edge=x=>[x,shore(x)+.39];
  // Last join is the intersection with the diagonal end of the walkway.
  const path=[edge(-138.3),edge(145.2),edge(215.9),[215.9,-168.65],
    [272.436,-145.034],[295.5,-135.4]];
  for(let i=1;i<path.length;i++){
    const w=wall(path[i-1],path[i]);
    const count=Math.round(w.length/bay),pitch=w.length/count;
    const pose=(u,y,scale)=>new THREE.Matrix4().makeRotationY(-Math.atan2(w.tz,w.tx))
      .scale(new THREE.Vector3(scale,1,1)).setPosition(...w.point(u,y,0));
    for(let j=0;j<count;j++){
      const u=j*pitch;
      const [x,,z]=w.point(u+pitch/2,0,0);
      const level=ground.heightAt(x,z);
      posts.push(pose(u,.02,posts.length%4===2 ? 1.36 : 1));
      panels.push(pose(u,.02,pitch/bay));
      shadows.push(pose(u,level+.002,pitch/bay));
    }
    if(i===path.length-1)posts.push(pose(w.length,.02,1.36));
  }
  // Bake occlusion once on the two shared meshes. Geometry stays
  // instanced and the aggregate texture is continuous across bevels.
  stone.vertexColors=true;
  function install(name,placements,build,tone){
    batch.instanceFixture(parent,name,placements,cast(build));
    const geo=parent.getObjectByName(name).geometry;
    const position=geo.getAttribute('position'), colors=[];
    for(let i=0;i<position.count;i++){
      const shade=tone(position.getY(i));
      colors.push(shade,shade,shade);
    }
    geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  }
  install('Embarcadero concrete posts',posts,railPost,y=>{
    if(y<.17)return y<.06 ? .43 : .74;
    if(y>1.03 && y<1.05)return .38;
    return 1;
  });
  install('Embarcadero open panels',panels,railPanel,y=>{
    if(y<.20)return y<.185 ? .78 : .32;
    if(y<.26)return .88;
    if(y>.92 && y<.96)return .59;
    return 1;
  });
  batch.instanceFixture(parent,'Embarcadero rail contact',shadows,b=>{
    b.quad(contactTile(),[0,0,-.36],[0,0,.64],[bay,0,.64],[bay,0,-.36]);
  });
}

// Pier 14, SF 4 (Wikimedia Commons). Eight crossed panels under a
// rolled cap. Bay pitch, iron sections and post heights are estimates.
const ironBay=1.84;
function grille(batch,w,metal){
  const a=.046,b=ironBay-a,pitch=(b-a)/16;
  const rail=(x,y,u,h,r,d=0)=>beam(batch,metal,[x,y,d],[u,h,d],r);
  rail(0,.108,ironBay,.108,.036);
  rail(0,.843,ironBay,.843,.032);
  rail(0,.966,ironBay,.966,.016);
  const cap=(x,i)=>[x,1.103+.032*Math.sin(i*Math.PI/4),.032*Math.cos(i*Math.PI/4)];
  for(let i=0;i<8;i++)batch.quad(metal,cap(0,i),cap(ironBay,i),cap(ironBay,i+1),cap(0,i+1));
  for(let i=1;i<16;i++){
    const x=a+i*pitch;
    rail(x,.11,x,1.092,.017);
    if(i%2===0)continue;
    rail(x-pitch,.85,x+pitch,1.085,.015,-.003);
    rail(x+pitch,.85,x-pitch,1.085,.015,.003);
    w.box(metal,x-.020,x+.020,.944,.988,-.021,.021);
  }
}

export function buildApronRail(parent,batch,wall,runs){
  const metal=new THREE.MeshStandardMaterial({color:'#324744',roughness:.43,metalness:.24,side:THREE.DoubleSide});
  const posts=[],panels=[];
  for(const {path,y} of runs){
    for(let i=1;i<path.length;i++){
      const w=wall(path[i-1],path[i]);
      const n=Math.max(1,Math.round(w.length/ironBay)),pitch=w.length/n;
      const place=u=>new THREE.Matrix4().makeRotationY(-Math.atan2(w.tz,w.tx)).setPosition(...w.point(u,y,0));
      for(let j=0;j<n;j++){
        const pose=place(j*pitch);
        posts.push(pose);
        panels.push(pose.clone().scale(new THREE.Vector3(pitch/ironBay,1,1)));
      }
    }
  }
  batch.instanceFixture(parent,'Embarcadero iron posts',posts,(part,w)=>{
    w.box(metal,-.073,.073,-.06,.022,-.073,.073);
    turned(part,metal,0,0,[[.02,.066],[.052,.066],[.079,.048],[.817,.048],[.82,.054],[.87,.054],
      [.874,.048],[1.075,.048],[1.079,.057],[1.122,.057],[1.128,.047],[1.151,.047],
      [1.157,.066],[1.196,.066],[1.222,.03],[1.226,0]],12);
  });
  batch.instanceFixture(parent,'Embarcadero cross panels',panels,(part,w)=>grille(part,w,metal));
  // The deck is on the positive-depth side. Stop the shade at the
  // seawall so it cannot float over open water below the rail.
  batch.instanceFixture(parent,'Embarcadero iron contact',panels,part=>{
    part.quad(contactTile(true),[0,.002,0],[0,.002,.36],[ironBay,.002,.36],[ironBay,.002,0]);
  });
}
