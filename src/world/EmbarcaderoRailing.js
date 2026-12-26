import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// Port of San Francisco, Rincon Park promenade photos. Estimate a
// 2.46 m bay and ten narrow uprights between the wider concrete posts.
// Local +z faces the walk. The gaps above the pavement stay open.
const bay=2.46;
const uprightStart=.33,uprightPitch=.20;
const ironBay=1.84,ironStart=.046,ironPitch=(ironBay-2*ironStart)/16;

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
  // Short flared sockets ease the chamfered uprights into the sill.
  // Split below the coping to confine its shade to the upper ends.
  const corners=[[-.048,-.065],[.048,-.065],[.048,.059],[.040,.067],[-.040,.067],[-.048,.059]];
  const rings=[[.25,1.16],[.29,1],[.825,1],[.927,1]];
  for(let i=0;i<10;i++){
    const u=uprightStart+i*uprightPitch;
    for(let j=0;j<corners.length;j++){
      const [x,z]=corners[j],[a,b]=corners[(j+1)%corners.length];
      for(let k=1;k<rings.length;k++){
        const [lo,r]=rings[k-1],[hi,t]=rings[k];
        batch.quad(stone,[u+x*r,lo,z*r],[u+a*r,lo,b*r],[u+a*t,hi,b*t],[u+x*t,hi,z*t]);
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
  // Keep the rear fade inside the apron, including at the narrow iron edge.
  const rear=iron ? .078 : .36,front=iron ? .36 : .64;
  const pitch=iron ? ironPitch : uprightPitch;
  const first=iron ? ironStart+pitch : uprightStart;
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=96;
  const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(256,96);
  const span=iron ? ironBay : bay, radius=iron ? .073 : .165;
  // Feather past each iron base so the last plate has a full shadow.
  // Share the fade between adjacent bays without another draw per end.
  const bleed=iron ? .17 : 0,width=span+2*bleed;
  for(let j=0;j<96;j++)for(let i=0;i<256;i++){
    const x=Math.min(i+.5,255.5-i)*width/256-bleed;
    const z=(j+.5)/96*(front+rear)-rear,d=Math.abs(z);
    const dx=x-first-Math.max(0,Math.round((x-first)/pitch))*pitch;
    const foot=Math.hypot(Math.max(0,Math.abs(x)-radius),Math.max(0,d-radius));
    const sill=iron ? .21*Math.exp(-d*d*90) : .32*Math.exp(-d*d*29);
    const bar=.075*Math.exp(-((dx/pitch)**2*13+d*d*(iron ? 70 : 26)));
    const fade=THREE.MathUtils.smoothstep(z,-rear,-rear*.68);
    const weight=iron ? THREE.MathUtils.smoothstep(x,-bleed,bleed) : 1;
    const alpha=weight*fade*(.67*Math.exp(-foot*(iron ? 24 : 17))+sill+bar);
    pixels.data.set([24,23,22,255*alpha],4*(j*256+i));
  }
  ctx.putImageData(pixels,0,0);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  map.repeat.set(1/width,1/(front+rear));
  map.offset.set(bleed/width,front/(front+rear));
  const shade=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  shade.userData.groundTiling=true;
  return {shade,span,rear,front,bleed};
}

function contactPanel(part,iron=false){
  const {shade,span,rear,front,bleed}=contactTile(iron);
  const y=iron ? .002 : 0;
  part.quad(shade,[-bleed,y,-rear],[-bleed,y,front],[span+bleed,y,front],[span+bleed,y,-rear]);
}

// Bake concrete occlusion or enamel and cap colors on the template
// so each set of instances still shares a single material and draw.
function install(batch,parent,name,placements,build,finish){
  batch.instanceFixture(parent,name,placements,build);
  const geo=parent.getObjectByName(name).geometry;
  const pos=geo.getAttribute('position'),colors=new Float32Array(pos.count*3);
  const gray=new THREE.Color();
  for(let i=0;i<pos.count;i++){
    const tint=finish(pos.getY(i),pos.getZ(i));
    const color=typeof tint==='number' ? gray.setScalar(tint) : tint;
    color.toArray(colors,i*3);
  }
  geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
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
  stone.vertexColors=true;
  install(batch,parent,'Embarcadero concrete posts',posts,cast(railPost),y=>{
    if(y<.17)return y<.06 ? .43 : .74;
    if(y>1.03 && y<1.05)return .38;
    return 1;
  });
  install(batch,parent,'Embarcadero open panels',panels,cast(railPanel),(y,z)=>{
    if(y<.20)return y<.185 ? .78 : .32;
    if(y<.26)return Math.abs(z)<.085 ? .54 : .88;
    if(y>.92 && y<.96)return Math.abs(z)<.085 ? .37 : .61;
    return 1;
  });
  batch.instanceFixture(parent,'Embarcadero rail contact',shadows,b=>contactPanel(b));
}

// Pier 14, SF 4 (Wikimedia Commons). Eight crossed panels under a
// rolled cap. Bay pitch, iron sections and post heights are estimates.
function grille(batch,w,metal){
  const pitch=ironPitch;
  const rail=(x,y,u,h,r,d=0)=>beam(batch,metal,[x,y,d],[u,h,d],r);
  rail(0,.108,ironBay,.108,.036);
  rail(0,.843,ironBay,.843,.032);
  rail(0,.966,ironBay,.966,.018);
  rail(0,1.072,ironBay,1.072,.032);
  // Rounded crown, rolled lips and a flat underside seated on the carrier.
  const profile=[[-.031,1.088],[.031,1.088],[.038,1.098],[.038,1.115],
    [.030,1.126],[0,1.131],[-.030,1.126],[-.038,1.115],[-.038,1.098]];
  for(let i=0;i<profile.length;i++){
    const [z,y]=profile[i],[d,h]=profile[(i+1)%profile.length];
    batch.quad(metal,[.03,y,z],[ironBay-.03,y,z],[ironBay-.03,h,d],[.03,h,d]);
  }
  for(let i=1;i<16;i++){
    const x=ironStart+i*pitch;
    rail(x,.11,x,1.08,.019);
    if(i%2===0)continue;
    rail(x-pitch,.85,x+pitch,1.08,.021,-.003);
    rail(x+pitch,.85,x-pitch,1.08,.021,.003);
    w.box(metal,x-.023,x+.023,.943,.989,-.022,.022);
  }
}

export function buildApronRail(parent,batch,wall,runs){
  const metal=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.46,metalness:.2,side:THREE.DoubleSide});
  const posts=[],panels=[];
  for(const {path,y,endPost} of runs){
    for(let i=1;i<path.length;i++){
      const w=wall(path[i-1],path[i]);
      const n=Math.max(1,Math.round(w.length/ironBay)),pitch=w.length/n;
      const place=u=>new THREE.Matrix4().makeRotationY(-Math.atan2(w.tz,w.tx)).setPosition(...w.point(u,y,0));
      for(let j=0;j<n;j++){
        const pose=place(j*pitch);
        posts.push(pose);
        panels.push(pose.clone().scale(new THREE.Vector3(pitch/ironBay,1,1)));
      }
      // Joined spans share the next post. Close each freestanding span once.
      if(endPost && i===path.length-1)posts.push(place(w.length));
    }
  }
  const enamel=new THREE.Color('#284d49'),recess=new THREE.Color('#193332');
  const brown=new THREE.Color('#80482e'),lip=new THREE.Color('#55301f'),crown=new THREE.Color('#a06d47');
  install(batch,parent,'Embarcadero iron posts',posts,(part,w)=>{
    w.box(metal,-.073,.073,-.06,.022,-.073,.073);
    for(const x of [-.052,.052])for(const z of [-.052,.052]){
      turned(part,metal,x,z,[[.022,.011],[.032,.011],[.034,0]],6);
    }
    turned(part,metal,0,0,[[.022,.062],[.043,.062],[.051,.058],[.077,.048],
      [.087,.048],[.091,.053],[.124,.053],[.129,.048],[.817,.048],[.82,.054],[.87,.054],
      [.874,.048],[1.06,.048],[1.065,.057],[1.126,.057],[1.133,.047],[1.147,.047],
      [1.152,.066],[1.16,.066],[1.164,.063],[1.19,.063],[1.198,.055],[1.213,.024],[1.216,0]],12);
  },y=>{
    if(y>1.195)return crown;
    if(y>1.162)return brown;
    if(y>1.155)return lip;
    return y>1.13 || y<.025 ? recess : enamel;
  });
  install(batch,parent,'Embarcadero cross panels',panels,(part,w)=>grille(part,w,metal),(y,z)=>{
    if(y>1.124)return crown;
    if(y>1.096)return brown;
    return y>1.087 && Math.abs(z)>.025 ? lip : enamel;
  });
  batch.instanceFixture(parent,'Embarcadero iron contact',panels,b=>contactPanel(b,true));
}
