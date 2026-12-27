import * as THREE from 'three';
import { beam, turned } from './WaterfrontFixtures.js';

// Port of San Francisco, Rincon Park promenade photos. Estimate a
// 2.46 m bay and ten narrow uprights between the wider concrete posts.
// Local +z faces the walk. The gaps above the pavement stay open.
const bay=2.46;
const uprightStart=.33,uprightPitch=.20;
// A plain interval separates the first full cross from each post.
const ironBay=1.84,ironStart=.048,crosses=8;
const intervals=2*crosses+2,ironPitch=(ironBay-2*ironStart)/intervals;

function railPanel(batch,stone) {
  // Sweep the sill and coping between posts. Their ends are buried
  // inside the posts, including where the run turns by the piazza.
  const ends=[.12,.26,bay-.26,bay-.12];
  function sweep(profile) {
    for(let i=0;i<profile.length;i++){
      const [d,y]=profile[i],[e,h]=profile[(i+1)%profile.length];
      // The shorter end facets carry the contact shade at each socket.
      for(let j=1;j<ends.length;j++){
        const a=ends[j-1],b=ends[j];
        batch.quad(stone,[a,y,d],[b,y,d],[b,h,e],[a,h,e]);
      }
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
  const corners=[[-.046,-.064],[.046,-.064],[.046,.055],[.035,.066],[-.035,.066],[-.046,.055]];
  const rings=[[.25,1.23],[.275,1.23],[.302,1],[.825,1],[.927,1]];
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
  for(const [y,r] of [[.042,.169],[.067,.169],[.083,.157],[.092,.157],[.097,.154],
    [.179,.154],[.94,.154],[1.016,.154],[1.022,.145],[1.034,.145],
    [1.041,.161],[1.067,.161],[1.084,.138]]){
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
    // Contact at the plate, softer skylight occlusion below the rail.
    // Let the faint upright shadows fall just forward of the sill.
    const core=Math.exp(-foot*(iron ? 47 : 34));
    const ambient=Math.exp(-foot*(iron ? 13 : 10));
    const sill=iron ? .26*Math.exp(-d*d*117) : .38*Math.exp(-d*d*37);
    const bar=(iron ? .075 : .093)*Math.exp(-((dx/pitch)**2*9+(z-.07)**2*(iron ? 72 : 40)));
    const fade=THREE.MathUtils.smoothstep(z,-rear,-rear*.68);
    const weight=iron ? THREE.MathUtils.smoothstep(x,-bleed,bleed) : 1;
    const alpha=weight*fade*(.64*core+.28*ambient+sill+bar);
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
    const tint=finish(pos.getY(i),pos.getZ(i),pos.getX(i));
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
    if(y<.05)return .34;
    if(y<.09)return .86;
    if(y<.17)return .58;
    if(y>1.02 && y<1.04)return .35;
    return y>1.012 && y<1.02 ? .67 : 1;
  });
  install(batch,parent,'Embarcadero open panels',panels,cast(railPanel),(y,z,x)=>{
    const end=Math.min(x,bay-x)<.13 ? .49 : 1;
    if(y<.20)return end*(y<.185 ? .78 : .32);
    if(y<.26)return end*(Math.abs(z)<.085 ? .37 : .88);
    if(y<.28)return .73;
    if(y>.92 && y<.96)return end*(Math.abs(z)<.085 ? .35 : .61);
    return end;
  });
  batch.instanceFixture(parent,'Embarcadero rail contact',shadows,b=>contactPanel(b));
}

// Pier 14, SF 4 (Wikimedia Commons). Eight crossed panels under a
// rolled cap. Bay pitch, iron sections and post heights are estimates.
function grille(batch,w,metal){
  const pitch=ironPitch;
  const rail=(x,y,u,h,r,d=0)=>beam(batch,metal,[x,y,d],[u,h,d],r);
  rail(0,.108,ironBay,.108,.028);
  rail(0,.843,ironBay,.843,.024);
  rail(0,.966,ironBay,.966,.018);
  rail(0,1.072,ironBay,1.072,.032);
  // Rounded crown, rolled lips and a flat underside seated on the carrier.
  const profile=[[-.031,1.088],[.031,1.088],[.038,1.098],[.038,1.115],
    [.030,1.126],[0,1.131],[-.030,1.126],[-.038,1.115],[-.038,1.098]];
  for(let i=0;i<profile.length;i++){
    const [z,y]=profile[i],[d,h]=profile[(i+1)%profile.length];
    batch.quad(metal,[.03,y,z],[ironBay-.03,y,z],[ironBay-.03,h,d],[.03,h,d]);
  }
  for(let i=1;i<intervals;i++){
    const x=ironStart+i*pitch;
    rail(x,.11,x,1.08,.016);
    if(i%2)continue;
    // Offset the two flat straps and seat their crossing in a raised boss.
    rail(x-pitch,.85,x+pitch,1.08,.017,-.005);
    rail(x+pitch,.85,x-pitch,1.08,.017,.005);
    w.box(metal,x-.021,x+.021,.945,.987,-.019,.019);
    w.panel(metal,x-.014,x+.014,.952,.98,.0205);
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
  const enamel=new THREE.Color('#174449'),recess=new THREE.Color('#10282d');
  const edge=new THREE.Color('#396469'),band=new THREE.Color('#1e3438');
  const brown=new THREE.Color('#73432e'),lip=new THREE.Color('#482820'),crown=new THREE.Color('#b58056');
  install(batch,parent,'Embarcadero iron posts',posts,(part,w)=>{
    w.box(metal,-.073,.073,-.06,.022,-.073,.073);
    for(const x of [-.052,.052])for(const z of [-.052,.052]){
      turned(part,metal,x,z,[[.022,.011],[.032,.011],[.034,0]],6);
    }
    turned(part,metal,0,0,[[.022,.064],[.038,.064],[.045,.059],[.052,.059],[.075,.048],
      [.087,.048],[.091,.054],[.124,.054],[.129,.048],[.817,.048],[.82,.055],[.87,.055],
      [.874,.048],[1.036,.048],[1.044,.057],[1.114,.057],[1.12,.048],[1.144,.048],
      [1.148,.064],[1.155,.064],[1.159,.061],[1.187,.061],[1.194,.056],[1.216,0]],12);
  },y=>{
    if(y>1.192)return crown;
    if(y>1.157)return brown;
    if(y>1.146)return lip;
    if(y>1.118 || y<.025)return recess;
    // Shade the lower faces of both collars and pick out the rolled rims.
    if(y>1.04)return y>1.11 ? edge : band;
    if(y>.818 && y<.872)return y>.86 ? edge : band;
    if(y<.049)return y<.04 ? band : edge;
    return enamel;
  });
  install(batch,parent,'Embarcadero cross panels',panels,(part,w)=>grille(part,w,metal),(y,z)=>{
    if(y>1.124)return crown;
    if(y>1.096)return brown;
    if(y>1.087 && Math.abs(z)>.025)return lip;
    if(y>.94 && y<.99 && z>.018)return z>.020 ? edge : recess;
    return y<.124 ? band : enamel;
  });
  batch.instanceFixture(parent,'Embarcadero iron contact',panels,b=>contactPanel(b,true));
}
