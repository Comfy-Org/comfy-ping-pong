import * as THREE from 'three';
import { addPottedShrubs } from './EntrancePlanters.js';
import { griffonTrees } from './SteuartStreetTrees.js';

// Steuart hotel block. The Harbor Court entry photograph shows a short
// yellow curb, a dark inset mat and tapered pots. Sizes are estimates in m.
function hotelApron(batch, w, solid, harbor, parent, shade) {
  const door = 22.21;
  const bronze = solid('#af7846', .46), rim = solid('#d7a76d', .39);
  const charcoal = solid('#626269'), rubber = solid('#272725');
  const threshold = solid('#a49069', .48);
  charcoal.map = new THREE.TextureLoader().load(new URL('./textures/ferry-promenade-concrete.webp',import.meta.url).href);
  charcoal.map.wrapS = charcoal.map.wrapT = THREE.RepeatWrapping;
  charcoal.map.repeat.set(1, 2);
  charcoal.map.colorSpace = THREE.SRGBColorSpace;
  charcoal.userData.groundTiling = true;
  w.box(rubber, door-1.85, door+1.85, .001, .009, -.39, 2.27);
  w.box(charcoal, door-1.79, door+1.79, .009, .014, -.35, 2.21);
  w.box(threshold, door-1.82, door+1.82, .009, .024, -.41, -.31);
  for (const u of [door-.90, door+.90]) {
    w.box(rubber, u-.008, u+.008, .014, .016, -.31, 2.21);
  }
  shade(w.point(door, 0, .56), 4.1, 2.62, .69);
  const sites = [];
  for (const u of [door-2.40, door+2.40, 16.38, 9.72, 6.48, .68]) {
    const tall = u > 17;
    const width = tall ? .24 : .28, height = tall ? .91 : .69;
    const depth = .43;
    const corners = (r, y) => [[-r,-r],[r,-r],[r,r],[-r,r]].map(([x,z])=>w.point(u+x,y,depth+z));
    const foot = width-.065;
    w.box(rubber, u-foot, u+foot, 0, .035, depth-foot, depth+foot);
    const low = corners(foot, .035), high = corners(width, height);
    const lip = corners(width, height+.018), inside = corners(width-.024, height+.018);
    for (let i=0; i<4; i++) {
      const next = (i+1)%4;
      batch.quad(bronze, low[i], low[next], high[next], high[i]);
      batch.quad(rim, high[i], high[next], lip[next], lip[i]);
      batch.quad(rim, lip[i], lip[next], inside[next], inside[i]);
    }
    batch.quad(charcoal, ...inside);
    sites.push(w.point(u, height+.018, depth));
    shade(w.point(u, 0, depth), .72, .61, .57);
    shade(w.point(u, 0, depth), .49, .42, .92);
    harbor.fixtures.push({...harbor.bounds(u-width,u+width,-depth-width,-depth+width),
      name: 'Steuart entrance planter', top: height});
  }
  // Stretch the foliage upwards from the rim, following the narrow clipped
  // silhouette beside the doors. Group equal pot heights at their soil level.
  for (const tall of [true, false]) {
    const plants = new THREE.Group();
    const row = sites.filter(([,y]) => (y > .85) === tall);
    plants.position.y = row[0][1];
    plants.scale.y = tall ? 1.53 : 1.86;
    addPottedShrubs(plants, row.map(([x,,z]) => [x,0,z]), {
      branches: 96, scale: tall ? .64 : .81, green: true, name: 'Steuart entrance shrubs',
    });
    parent.add(plants);
  }
}

function treeWells(shade, parent) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const fade = ctx.createRadialGradient(32,32,8,32,32,32);
  fade.addColorStop(0,'#fff'); fade.addColorStop(1,'#000');
  ctx.fillStyle = fade; ctx.fillRect(0,0,64,64);
  const patchGeometry = new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const contact = new THREE.MeshBasicMaterial({color: '#171513', transparent: true, opacity: .77,
      depthWrite: false, alphaMap: new THREE.CanvasTexture(canvas)});
  for (const [x,z] of griffonTrees) {
    // The street casting includes its own bevel and concrete surround.
    // A single shared soft contact patch sits above the slotted grate.
    const patch = new THREE.Mesh(patchGeometry, contact);
    patch.position.set(x,.021,z);
    parent.add(patch);
    shade([x,0,z], 2.16, 1.98, .29);
    shade([x,0,z], 1.26, 1.26, .65);
  }
}


// SFMTA Steuart two-way drawing (sheet 6). Fit the section between the
// existing walk and the tree wells across from it. Taper the west lane
// at the junctions. This does not extend either walking boundary.
function steuartRoad(batch,ground,solid,curb,asphalt,concrete,walk){
  const L=curb.length;
  const point=(u,d)=>{
    const [x,,z]=curb.point(u,0,d);
    return [x,z];
  };
  const joints=solid('#696965'),lip=solid('#aaa799'),paint=solid('#d4d1c5');
  const grade=-.088;
  // Hold the surveyed street section and tree line. Ease the opposite
  // curb into the narrower stretch at the hotel. Taper radii and the
  // resurfacing limits are estimates between the existing width samples.
  const section=[[0,12.32],[55,12.04],[87,11.90]];
  function taper(end,width,n){
    const [u,w]=section.at(-1);
    for(let i=1;i<=n;i++){
      const t=i/n;
      section.push([u+(end-u)*t,w+(width-w)*t*t*(3-2*t)]);
    }
  }
  taper(92,11.18,6);
  section.push([100,11.18]);
  taper(105,11.84,6);
  section.push([115,11.8],[132,11.7]);
  taper(L,10.16,8);
  const overlay=asphalt.clone();
  overlay.map=new THREE.TextureLoader().load(new URL('./textures/herb-caen-asphalt.webp',import.meta.url).href);
  overlay.map.wrapS=overlay.map.wrapT=THREE.RepeatWrapping;
  overlay.map.colorSpace=THREE.SRGBColorSpace;
  overlay.map.repeat.set(.095,.095);
  overlay.map.rotation=.32;
  overlay.map.anisotropy=4;
  overlay.color.set('#aaa9ad');
  const channel=solid('#888881');
  function farEdge(u,width){
    const at=(inset,y)=>curb.point(u,y,width-inset);
    return [at(-.16,.004),at(-.026,.004),at(0,-.019),at(0,grade+.012),
      at(.33,grade+.004),at(.37,grade+.004),at(.37,grade)];
  }
  // SFMTA Steuart two-way plan. The pale parking strip continues
  // past the hotel. Narrow it from the angled bays to the parallel
  // loading zone 50 feet north of Howard, within the surveyed curve.
  const parking=overlay.clone();
  parking.color.set('#c5c1ba');
  const pavingEnd=section[1][0],lane=4.08;
  const parallel=L-50*.3048, taperStart=L-82*.3048;
  const parkingWidth=u=>{
    const t=THREE.MathUtils.clamp((u-taperStart)/(parallel-taperStart),0,1);
    return lane-1.62*t*t*(3-2*t);
  };
  // Split the former single asphalt polygon at the stall tips. Keep
  // the expansion joint flush so mesh and ground sample the same plane.
  function parkingStrip(a,b,left,right){
    const x=parkingWidth(a),y=parkingWidth(b);
    ground.floor(parking,[point(a,left),point(b,right),point(b,y-.042),point(a,x-.042)],grade);
    ground.floor(joints,[point(a,x-.042),point(b,y-.042),point(b,y),point(a,x)],grade);
  }
  // Split the straight edge at the exact stall transitions, retaining
  // the existing stations and width of the curved sidewalk opposite.
  for(const u of [taperStart,parallel]){
    const i=section.findIndex(([x])=>x>u);
    const [a,wa]=section[i-1],[b,wb]=section[i];
    section.splice(i,0,[u,wa+(wb-wa)*(u-a)/(b-a)]);
  }
  for(let i=1;i<section.length;i++){
    const [a,wa]=section[i-1],[b,wb]=section[i];
    const start=point(a,wa),end=point(b,wb);
    if(a>=pavingEnd)parkingStrip(a,b,.38,.38);
    ground.floor(overlay,[point(a,parkingWidth(a)),point(b,parkingWidth(b)),point(b,wb-.37),point(a,wa-.37)],grade);
    // Use the back of the curb as the edge of the walk, so the flat
    // Annex slab cannot cover the sloping nose. Keep the joint at z=-78.
    const near=farEdge(a,wa),farSide=farEdge(b,wb);
    if(start[1]<-78 && end[1]<-78){
      ground.quad(concrete,near[0],farSide[0],[end[0],0,-78],[start[0],0,-78]);
    }
    // Continue the same gutter through the full Annex frontage.
    [lip,lip,lip,channel,joints,joints].forEach((mat,j)=>
      ground.quad(mat,near[j],farSide[j],farSide[j+1],near[j+1]));
  }
  // A poured gutter and a narrow asphalt seam run along the low curb.
  const gutter=solid('#898882');
  // SFMTA two-way plan, Steuart between Mission and Howard. The near
  // curb steps out in the 55 ft break between the first parking rows.
  // Fit the 4 ft projection and estimated tapers inside the roadway.
  const start=88*.3048,end=143*.3048,out=4*.3048;
  const bulb=[];
  // Sample the two tapers once for the walk, stone nose and gutter.
  // Use horizontal tangents at the original curb and the loading edge.
  for(const side of [1,-1])for(let i=0;i<=8;i++){
    const t=side===1 ? i/8 : 1-i/8;
    bulb.push([(side===1 ? start : end)+side*2.77*t,out*t*t*(3-2*t)]);
  }
  ground.floor(walk,bulb.map(([u,d])=>point(u,d)),0);
  const edge=[[0,0],...bulb,[pavingEnd,0],[L,0]];
  for(let i=1;i<edge.length;i++){
    const [a,d]=edge[i-1],[b,e]=edge[i];
    if(b<=pavingEnd)parkingStrip(a,b,d+.38,e+.38);
    if(d||e){
      // A broad stone top falls to a rounded lip over a dark riser.
      // Both tapers meet the existing straight curb at the same grade.
      const profile=(u,v)=>[curb.point(u,0,v-.34),curb.point(u,.008,v-.22),
        curb.point(u,.008,v-.024),curb.point(u,0,v-.009),
        curb.point(u,-.018,v),curb.point(u,grade+.004,v)];
      const left=profile(a,d),right=profile(b,e);
      for(const [k,mat] of [concrete,lip,lip,lip].entries())
        ground.quad(mat,left[k],right[k],right[k+1],left[k+1]);
      batch.quad(joints,left[4],right[4],right[5],left[5]);
    }
    // Hold the pan level along the curb and blend its outer
    // edge into the asphalt. Use the same slope for footsteps and mesh.
    const slope=(e-d)/(b-a);
    const pan=(x,z)=>{
      const dx=x-curb.origin[0],dz=z-curb.origin[1];
      const u=dx*curb.tx+dz*curb.tz, offset=dz*curb.tx-dx*curb.tz-d-(u-a)*slope;
      return grade+.004*Math.min(1,(.38-offset)/.22);
    };
    ground.floor(gutter,[point(a,d),point(b,e),point(b,e+.16),point(a,d+.16)],grade+.004);
    ground.floor(gutter,[point(a,d+.16),point(b,e+.16),point(b,e+.38),point(a,d+.38)],pan);
  }
  batch.strip(joints,edge.map(([u,d])=>point(u,d+.39)),.055,grade+.001);
  // The proposal flips the diagonal stalls to face north. Measured in
  // feet from Mission, the 55 ft loading break and hydrant stay unmarked.
  for(const [start,count] of [[16,6],[143,10],[282,14]]){
    for(let i=0;i<=count;i++){
      const u=(start+12*i)*.3048;
      batch.strip(paint,[point(u,.48),point(u+3.18,3.66)],.093,grade+.008);
    }
  }
  // Leave both red zones open. The final pair of angled spaces
  // ends at the blend into the parallel strip.
  for(const feet of [82,72,62]){
    const u=L-feet*.3048;
    const tip=parkingWidth(u)-.34;
    batch.strip(paint,[point(u,.48),point(u+tip-.48,parkingWidth(u+tip-.48)-.34)],.09,grade+.008);
  }
  // Two parallel stalls inside the 48 ft commercial zone. End the
  // corner-side marking before the pedestrian landing.
  for(const feet of [2,26,50]){
    const u=L-feet*.3048;
    batch.strip(paint,[point(u,.48),point(u,2.32)],.09,grade+.008);
  }
  const centre=solid('#caa951');
  for(const offset of [-.1,.1]){
    const stripe=[[4,7.48],[112,7.18],[132,7.08]];
    for(let i=1;i<=8;i++){
      const t=i/8;
      stripe.push([132+(L-5-132)*t,7.08-.96*t*t*(3-2*t)]);
    }
    batch.strip(centre,stripe.map(([u,d])=>point(u,d+offset)),.095,grade+.008);
  }
  // Share the last curb and carriageway section with the Howard ramp.
  return [start,end,{curb:farEdge(L,section.at(-1)[1]),road:curb.point(L,grade,0)}];
}

export function buildSteuartSidewalk(batch, ground, wall, solid, concrete, site) {
  const {west,east,wallZ,curbZ,harbor,griffon,parent} = site;
  const length = east-west, slope = (curbZ(east)-curbZ(west))/length;
  const curbLine = wall([west,curbZ(west)], [east,curbZ(east)]);
  const count = Math.round(length/2.05), pitch = curbLine.length/count;
  const walk = concrete.clone();
  // The shared paving texture contains joints. Align its rows and columns
  // with the curb blocks so there is a single grid, even at grazing angles.
  walk.map = concrete.map.clone();
  walk.map.matrixAutoUpdate = false;
  const {tx,tz} = curbLine;
  walk.map.matrix.set(tx/pitch,-tz/pitch,-(west*tx+curbZ(west)*tz)/pitch,
    tz/pitch,tx/pitch,((curbZ(west)-.22)*tx-west*tz)/pitch,0,0,1);
  walk.color.set('#d6d6d5');
  walk.map.anisotropy = 8;

  // Bake contact shade in street coordinates. Only the paved strip samples
  // this texture, with no per-frame shadow passes or new lights.
  const canvas = document.createElement('canvas');
  canvas.width = 4096; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'white'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.scale(canvas.width/length, canvas.height/10);
  function shade([x,,z], rx, rz, strength) {
    ctx.save();
    ctx.translate(x-west, 10+z-curbZ(x));
    ctx.scale(rx,rz);
    const falloff = ctx.createRadialGradient(0,0,.08,0,0,1);
    falloff.addColorStop(0, 'rgba(0,0,0,'+strength+')');
    falloff.addColorStop(.54, 'rgba(0,0,0,'+strength*.38+')');
    falloff.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = falloff; ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  // Slight tonal variation between adjacent pours, aligned to the curb.
  ctx.save();
  ctx.transform(1,0,-slope,1,9.78*slope,0);
  for (let i=0; i<count; i++) {
    const left = i*length/count;
    ctx.fillStyle = 'rgba(0,0,0,' + (.028+.022*Math.sin(i*7.51)) + ')';
    ctx.fillRect(left,0,length/count,10);
  }
  ctx.restore();
  const wallShade = ctx.createLinearGradient(0,-.25,0,3.2);
  wallShade.addColorStop(0,'#3d3d3d'); wallShade.addColorStop(.55,'#acacac');
  wallShade.addColorStop(1,'white');
  ctx.fillStyle = wallShade; ctx.fillRect(0,0,length,3.2);
  // The hotel batches are already uploaded. Reuse their coordinate frames
  // on the sidewalk batch for thresholds, mat and canopy feet.
  function frontage({origin, tx, tz, length}) {
    return wall(origin, [origin[0]+tx*length, origin[1]+tz*length]);
  }
  if (harbor) {
    hotelApron(batch,frontage(harbor.front),solid,harbor,parent,shade);
    // The black canopy on the next parcel begins just past the hotel.
    shade(harbor.front.point(harbor.front.length+1.97,0,.74),2.9,2.1,.57);
  }
  if (griffon) {
    const mid = griffon.length*.455, canopy = frontage(griffon);
    const foot = solid('#574e48');
    shade(canopy.point(mid,0,1), 2.55,2.12,.47);
    for (const u of [mid-1.56,mid+1.56]) {
      canopy.box(foot, u-.086,u+.086, .001,.038, 1.93,2.105);
      const footCenter=canopy.point(u,0,2.018);
      const [x,,z]=footCenter;
      site.colliders.push({name:'Steuart canopy post',minX:x-.086,maxX:x+.086,
        minZ:z-.088,maxZ:z+.088,top:2.82});
      shade(footCenter,.36,.35,.82);
    }
  }
  treeWells(shade,parent);
  const ao = new THREE.CanvasTexture(canvas);
  ao.matrixAutoUpdate = false;
  ao.matrix.set(1/length,0,-west/length, slope/10,.1,curbZ(0)/10, 0,0,1);
  walk.aoMap = ao;
  walk.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <aomap_fragment>',
      '#include <aomap_fragment>\nreflectedLight.directDiffuse *= ambientOcclusion;');
  };
  const [bulbStart,bulbEnd,howardEnd]=steuartRoad(batch,ground,solid,curbLine,site.asphalt,concrete,walk);
  ground.floor(walk, [[west,wallZ(west)-.35],[east,wallZ(east)-.35],
    [east,curbZ(east)],[west,curbZ(west)]], 0);

  const stone = solid('#ada99f'), bevel = solid('#c4bfb4'), joint = solid('#635e56');
  // Resolve the loading paint in curb metres, including the transition
  // to bare concrete at the hotel. Split the face at the same stations.
  const shopStart=harbor?(harbor.front.origin[0]-west)/curbLine.tx:Infinity;
  const shopEnd=shopStart+17/curbLine.tx;
  const yellow = solid('#dbaa49');
  // Omit the old straight curb across the interior of the extension.
  for(const [a,b] of [[0,bulbStart],[bulbEnd,curbLine.length]])
    curbLine.panel(joint,a,b,-.17,0,-.007);
  // SFMTA two-way plan, east curb measured south from Mission. Keep
  // the three white loading stalls and the hydrant break on exact cuts
  // even where the paint changes partway across a precast curb block.
  const loading=227*.3048, hydrant=263*.3048, resume=282*.3048;
  const white=solid('#dddcd5'), red=solid('#9a4137');
  const breaks=[loading,hydrant,resume,shopStart,shopEnd,
    ...[97,82,62,50,2].map(ft=>curbLine.length-ft*.3048)].sort((a,b)=>a-b);
  for (let i=0; i<count; i++) {
    let start=i*pitch+.009, end=(i+1)*pitch-.009;
    if(start<bulbStart)end=Math.min(end,bulbStart);
    else start=Math.max(start,bulbEnd);
    if(end<=start)continue;
    const rounded=start>=resume;
    if(!rounded){
      curbLine.box(stone,start,end,-.17,-.018,-.22,0);
      curbLine.box(stone,start,end,-.018,.008,-.22,-.024);
    }
    const cuts=[start,...breaks.filter(u=>u>start && u<end),end];
    for(let k=1;k<cuts.length;k++){
      const a=cuts[k-1],b=cuts[k],u=(a+b)/2;
      const feetToHoward=(curbLine.length-u)/.3048;
      const commercial=feetToHoward>=2 && feetToHoward<50;
      const restricted=(feetToHoward>82 && feetToHoward<97) || (feetToHoward>50 && feetToHoward<62);
      const color=u>=loading && u<resume ? (u<hydrant?white:red)
        : restricted ? red : commercial || (u>=shopStart && u<shopEnd) ? yellow : null;
      if(rounded){
        // Roll the cap down to the gutter along the hotel and loading
        // bays. The curb colour follows the stone around the radius.
        const profile=u=>[[-.22,0],[-.15,.008],[-.031,.008],[-.011,.003],
          [0,-.012],[0,-.036],[0,-.079],[0,-.17]].map(([d,y])=>curbLine.point(u,y,d));
        const l=profile(a),r=profile(b);
        const lip=color||bevel;
        [stone,lip,lip,lip,color||stone,color===yellow?stone:color||stone,stone].forEach((mat,j)=>
          batch.quad(mat,l[j],r[j],r[j+1],l[j+1]));
        for(const edge of [l,r]){
          if(edge===l ? a!==start : b!==end)continue;
          for(let j=1;j<edge.length-1;j++)batch.triangle(joint,edge[0],edge[j],edge[j+1]);
        }
        continue;
      }
      batch.quad(color||bevel,curbLine.point(a,-.018,0),curbLine.point(b,-.018,0),
        curbLine.point(b,.008,-.024),curbLine.point(a,.008,-.024));
      if(color){
        batch.quad(color,curbLine.point(a,.01,-.135),curbLine.point(b,.01,-.135),
          curbLine.point(b,.01,-.024),curbLine.point(a,.01,-.024));
        curbLine.panel(color,a,b,color===yellow?-.036:-.079,-.018,.002);
      }
    }
  }
  return howardEnd;
}
