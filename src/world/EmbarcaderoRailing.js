import * as THREE from 'three';

// Port of San Francisco, Rincon Park promenade photos. Estimate a
// 2.46 m bay and ten narrow uprights between the wider concrete posts.
// Local +z faces the walk. The gaps above the pavement stay open.
const bay=2.46;

function railPanel(batch,stone) {
  // Sweep the sill and coping between posts. Their ends are buried
  // inside the posts, including where the run turns by the piazza.
  function beam(profile) {
    for(let i=0;i<profile.length;i++){
      const [d,y]=profile[i],[e,h]=profile[(i+1)%profile.length];
      batch.quad(stone,[.08,y,d],[bay-.08,y,d],[bay-.08,h,e],[.08,h,e]);
    }
  }
  beam([[-.10,.102],[.10,.102],[.10,.218],[.087,.234],[-.087,.234],[-.10,.218]]);
  beam([[-.115,.927],[.115,.927],[.115,.956],[.127,.966],[.127,1.027],
    [.114,1.041],[0,1.046],[-.114,1.041],[-.127,1.027],[-.127,.966],[-.115,.956]]);
  const corners=[[-.044,-.058],[.044,-.058],[.044,.058],[-.044,.058]];
  for(let i=0;i<10;i++){
    const u=.33+i*.20;
    for(let j=0;j<4;j++){
      const [x,z]=corners[j],[a,b]=corners[(j+1)%4];
      batch.quad(stone,[u+x,.234,z],[u+a,.234,b],[u+a,.927,b],[u+x,.927,z]);
    }
  }
}

function railPost(batch,stone) {
  // Eased vertical edges, splayed foot and a slightly crowned top.
  const section=(y,r)=>[[-r+.014,-r],[r-.014,-r],[r,-r+.014],[r,r-.014],
    [r-.014,r],[-r+.014,r],[-r,r-.014],[-r,-r+.014]].map(([x,z])=>[x,y,z]);
  // Continue the footing into the lower apron beyond the public paving.
  let rim=section(-.21,.169);
  for(const [y,r] of [[.075,.169],[.105,.154],[1.067,.154],[1.083,.138]]){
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
function contactTile(){
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=96;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(256,96);
  for(let j=0;j<96;j++)for(let i=0;i<256;i++){
    const x=Math.min(i+.5,255.5-i)*bay/256, d=Math.abs((j+.5)/96-.36);
    const foot=Math.hypot(Math.max(0,x-.16),Math.max(0,d-.16));
    const alpha=.52*Math.exp(-foot*13)+.24*Math.exp(-d*d*23);
    pixels.data.set([24,23,22,255*alpha],4*(j*256+i));
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(1/bay,1);
  map.offset.y=.64;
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
  batch.instanceFixture(parent,'Embarcadero concrete posts',posts,cast(railPost));
  batch.instanceFixture(parent,'Embarcadero open panels',panels,cast(railPanel));
  batch.instanceFixture(parent,'Embarcadero rail contact',shadows,b=>{
    b.quad(contactTile(),[0,0,-.36],[0,0,.64],[bay,0,.64],[bay,0,-.36]);
  });
}
