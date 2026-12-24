import * as THREE from 'three';
import { RobataRoom } from './RobataRoom.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';

const LOUNGE = { id: 'ozumo', name: 'Ozumo · Sake Lounge' };
const ENTRY = [7.1, 9.1];
const ROOM_WIDTH = 16.8;
const STEPS = { left: 7.1, right: 9.3, start: 11.2, tread: .31, rise: .15, count: 5 };
const LANDING = STEPS.start + STEPS.count * STEPS.tread;
const finish = (color, roughness = .75, glow) => new THREE.MeshStandardMaterial({
  color, roughness, side: THREE.DoubleSide, emissive: glow ?? 0,
});

// The event plan locates the bar, banquettes, public aisle and change of level.
// Widths and depths are estimates in metres fitted to the mapped Steuart footprint.
export class HarborCourt {
  constructor(front, shared) {
    this.front = front;
    this.shared = shared;
    this.robata = new RobataRoom(this, LANDING+1.35, STEPS);
    this.fixtures = [];
    this.settings = [];
    this.group = new THREE.Group();
    this.group.name = 'Harbor Court Hotel';
    this.group.position.set(front.origin[0], 0, front.origin[1]);
    this.group.rotation.y = -Math.atan2(front.tz, front.tx);
    this.cream = finish('#d6d1c1');
    this.black = finish('#272624');
    this.wood = finish('#75432b', .43, '#130905');
    this.leather = finish('#85482e', .67, '#120907');
    this.copper = finish('#996336', .45, '#251207');
    this.floor = finish('#615a50', .84, '#191613');
    this.glow = finish('#ffd498', .4, '#e39a4a');
  }

  build(parent, sides, ring, height) {
    const w = this.front;
    for (const side of sides) {
      if (side !== w) side.panel(this.cream, 0, side.length, -.18, height);
    }
    w.batch.floor(this.shared.joint, ring, height);
    this.robata.cutPartyWalls(w.batch);
    const facade=this.streetMaterials(height);
    this.upperFloors(height,facade);
    this.streetEntrance(facade);
    this.sakeLounge();
    this.loungeFinishes();
    this.robata.build();
    const plates = new THREE.InstancedMesh(new THREE.CylinderGeometry(.13,.096,.024,18), this.shared.trim, this.settings.length);
    this.settings.forEach(([u,d],i) => plates.setMatrixAt(i,new THREE.Matrix4().makeTranslation(u,.809,-d)));
    this.group.add(plates);
    w.batch.finish(parent, 'Harbor Court masonry and Ozumo furnishings');
    parent.add(this.group);
  }

  streetMaterials(height) {
    const w=this.front;
    const plaster=finish('#eee9df',.91);
    const map=new THREE.TextureLoader().load(new URL('./textures/pier-35-wing-plaster.webp',import.meta.url).href);
    map.colorSpace=THREE.SRGBColorSpace;
    map.wrapS=map.wrapT=THREE.RepeatWrapping;
    map.repeat.set(1/w.length,1/height);
    map.anisotropy=4;
    plaster.map=map;
    plaster.userData={wallTiling:true,wallBasis:[w.tx,w.tz]};
    // Use the Steuart row's street capture for the oblique panes as well
    // as the front lights. Each face reflects its own part of the street.
    const probe=new RoomReflectionProbe(new URL('./textures/steuart-row-probe.webp',import.meta.url).href,{
      origin:[-152,-101.81],axis:[1,0],min:[-72,-.08,-2.5],max:[72,44,24],capture:[0,3.3,-2.35],
    });
    const glazing=(color,strength)=>probe.apply(finish(color,.31),{strength,blur:.54,normalWeight:.55});
    const facade={plaster,sash:finish('#393937',.52),glass:glazing('#182526',.68),
      blind:glazing('#88847b',.35),timber:finish('#593323',.53),stone:finish('#bfab91',.85)};
    facade.display=probe.apply(finish('#3a3936',.32),{strength:.84,normalWeight:.77,blur:.55,backOpacity:.25});
    facade.display.transparent=true;
    facade.display.opacity=.57;
    facade.display.depthWrite=false;
    facade.display.forceSinglePass=true;
    return facade;
  }

  // Steuart side only. Fit the pale, canted hotel bays to the mapped
  // frontage. Projections, frame widths and blind positions are estimates
  // from the two exterior entrance views.
  upperFloors(height, m) {
    const w=this.front, L=w.length, base=4.34, cap=height-.63;
    const width=L/7, pitch=(cap-base)/7;
    w.panel(m.plaster,0,L,base,height);
    for(let i=0;i<7;i++){
      const mid=(i+.5)*width;
      // The two narrow cheeks turn back into a shallow vertical reveal.
      const faces=[[-1.09,.045],[-.62,.65],[.62,.65],[1.09,.045]];
      for(const sign of [-1,1]){
        const u=mid+sign*1.14;
        w.box(m.plaster,u-.068,u+.068,base,cap,-.015,.091);
        w.panel(this.shared.joint,u-.016,u+.016,base,cap,.094);
      }
      for(let row=0;row<7;row++){
        const y=base+row*pitch+.14, sill=y+.34, head=y+pitch-.34;
        const shade=(row*11+i*7+row*i+i*i*3)%17;
        const drop=shade<4?5:shade<7?2:shade<10?3:0;
        // The stone sill and top flashing span the entire faceted plan,
        // including the horizontal closures against the backing wall.
        for(const [h,mat] of [[y,this.shared.joint],[head+.13,this.shared.frame]]){
          w.batch.quad(mat,...faces.map(([u,d])=>w.point(mid+u,h,d)));
          w.batch.quad(mat,w.point(mid-1.09,h,0),w.point(mid-1.09,h,.045),
            w.point(mid+1.09,h,.045),w.point(mid+1.09,h,0));
        }
        for(let j=1;j<faces.length;j++){
          const [a,d]=faces[j-1],[b,e]=faces[j];
          const band=(mat,lo,hi,push=0)=>w.batch.quad(mat,
            w.point(mid+a,lo,d+push),w.point(mid+b,lo,e+push),
            w.point(mid+b,hi,e+push),w.point(mid+a,hi,d+push));
          band(m.plaster,y,sill);
          band(this.shared.trim,head,head+.13);
          const pane=(head-sill)/5;
          if(drop<5)band(m.glass,sill,head-drop*pane);
          if(drop)band(m.blind,head-drop*pane,head);
          for(let k=0;k<=5;k++){
            const rail=sill+k*pane;
            band(m.sash,rail-.024,rail+.024,.012);
          }
        }
        for(const [u,d] of faces){
          w.box(m.sash,mid+u-.047,mid+u+.047,sill-.026,head+.024,d-.044,d+.043);
          w.panel(this.shared.trim,mid+u-.024,mid+u+.024,sill-.026,head+.024,d+.047);
        }
      }
    }
    w.box(this.shared.joint,0,L,cap,cap+.08,-.015,.14);
    w.box(m.plaster,0,L,cap+.08,height-.12,-.015,.17);
    w.box(this.shared.trim,0,L,height-.12,height,-.23,.25);
  }

  streetEntrance(m) {
    const w=this.front, shop=ROOM_WIDTH+.16, door=22.21;
    // Recess the paired wood doors behind a projecting stone portal.
    // Keep the existing sill, mat and planter coordinates on the walk.
    const blocks=finish('#ffedd8',.86);
    blocks.map=new THREE.TextureLoader().load(new URL('./textures/ferry-west-stone.webp',import.meta.url).href);
    blocks.map.colorSpace=THREE.SRGBColorSpace;
    blocks.map.wrapS=blocks.map.wrapT=THREE.RepeatWrapping;
    blocks.map.repeat.set(1/5.85,1/3.24);
    blocks.map.anisotropy=4;
    blocks.userData=m.plaster.userData;
    // Continue the stone courses through the shade of the canopy.
    const shaded=blocks.clone();
    shaded.color.set('#b8ab96');
    for(const [a,b] of [[shop,door-2.04],[door+2.04,w.length]]){
      w.box(blocks,a,b,-.12,4.34,-.45,.015);
      w.box(this.shared.joint,a,b,0,.19,0,.044);
    }
    w.box(shaded,door-2.04,door+2.04,2.84,3.11,-.46,.015);
    w.box(blocks,door-2.04,door+2.04,3.11,4.34,-.46,.015);
    // Sloped inner returns catch light on the street edge of the portal.
    const opening=(half,top,d)=>[[-half,0],[-half,top],[half,top],[half,0]]
      .map(([u,y])=>w.point(door+u,y,d));
    const reveal=opening(.955,2.83,.155),inset=opening(.89,2.74,.036);
    for(let j=0;j<3;j++)w.batch.quad(m.stone,reveal[j],reveal[j+1],inset[j+1],inset[j]);
    w.box(m.timber,door-2.04,door+2.04,-.05,2.84,-.53,-.425);
    for(const side of [-1,1]){
      const jamb=door+side*1.12, light=door+side*1.66;
      w.box(m.stone,jamb-.165,jamb+.165,0,2.83,.036,.155);
      w.box(m.timber,door+side*1.09-.20,door+side*1.09+.20,0,2.74,-.425,.036);
      for(let y=.54;y<2.83;y+=.54)w.panel(this.shared.joint,jamb-.165,jamb+.165,y,y+.01,.157);
      w.box(m.timber,light-.375,light+.375,.015,2.84,-.43,-.025);
      w.panel(m.glass,light-.32,light+.32,.19,2.76,-.02);
      const u=door+side*.48;
      w.panel(m.glass,u-.405,u+.405,.22,2.65,-.419);
      w.box(m.timber,u-.48,u+.48,1.04,1.16,-.42,-.38);
      w.box(this.copper,u-.395,u+.395,1.08,1.115,-.38,-.36);
      const pull=door+side*.088;
      w.box(this.copper,pull-.017,pull+.017,.91,1.37,-.415,-.34);
    }
    w.box(m.stone,door-1.285,door+1.285,2.83,3.04,.036,.155);
    w.box(m.timber,door-1.29,door+1.29,2.74,2.84,-.425,.036);
    // Banded canopy with a recessed underside, clear of the sidewalk.
    w.box(this.black,door-2.85,door+2.85,3.08,4.01,-.03,1.96);
    for(const y of [3.04,3.16,3.96])
      w.box(this.shared.trim,door-2.89,door+2.89,y,y+.067,0,2);
    const soffit=finish('#a38669',.69,'#4a372b');
    for(let i=0;i<6;i++){
      const u=door-2.77+i*.925;
      w.box(soffit,u,u+.908,3.02,3.08,.16,1.9);
      if(i===1 || i===4){
        const corner=(x,d)=>w.point(u+x,3.016,d);
        w.batch.quad(this.glow,corner(.37,1.12),corner(.54,1.12),corner(.54,1.29),corner(.37,1.29));
      }
    }

    // Charcoal siding wraps the piers between the display windows. The
    // doorway spans the same two metres as the interior walk rectangle.
    w.panel(this.black,0,shop,2.65,4.34,.001);
    w.box(m.sash,0,shop,4.18,4.34,-.01,.19);
    const slats=(a,b,lo,hi)=>{
      for(let y=lo;y<hi-.065;y+=.113)w.box(this.shared.dark,a,b,y,y+.064,-.004,.087);
    };
    slats(0,shop,2.65,4.16);
    for(const [left,right] of [[0,ENTRY[0]],[ENTRY[1],shop]]){
      w.box(this.black,left,right,0,.22,-.15,.06);
      w.panel(m.display,left+.42,right-.42,.22,2.65,-.06);
      const bays=Math.ceil((right-left)/2.5);
      for(let i=1;i<bays;i++){
        const u=left+(right-left)*i/bays;
        w.box(this.black,u-.052,u+.052,.22,2.65,-.13,.07);
      }
      for(const [a,b] of [[left,left+.42],[right-.42,right]]){
        w.box(this.black,a,b,.22,2.65,-.135,0);
        slats(a,b,.24,2.65);
      }
    }
    const mid=(ENTRY[0]+ENTRY[1])/2;
    w.box(this.black,mid-1.62,mid+1.62,2.68,2.86,-.12,.67);
    // Suspended outriggers tie the two existing lantern runs back to
    // the slatted face above the glass. No supports in the entrance aisle.
    for(const u of [.64,4.52,8.32,12.16]){
      w.box(this.black,u-.04,u+.04,3.35,3.42,0,2.18);
      for(const a of [u-.018,u+.018]){
        const anchor=(h,d)=>w.point(a,h,d);
        w.batch.quad(this.black,anchor(4.1,.08),anchor(4.14,.08),anchor(3.45,2.12),anchor(3.41,2.12));
      }
    }
    this.lanterns();
  }

  lanterns() {
    const lantern = new THREE.LatheGeometry([[.10,-.21],[.17,-.17],[.19,-.08],
      [.19,.08],[.17,.17],[.10,.21]].map(p=>new THREE.Vector2(...p)),12);
    const reds = new THREE.InstancedMesh(lantern,finish('#b92d20',.68,'#370903'),10);
    const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(.10,.10,.04,12),this.black,20);
    const matrix = new THREE.Matrix4(), w=this.front;
    for(let row=0;row<2;row++) {
      const d = .78+row*1.35;
      w.box(this.black,.6,12.2,3.32,3.35,d,d+.025);
      for(let i=0;i<5;i++){
        const u=1.1+i*2.5+row*.35, y=2.98+.08*Math.cos(i*1.8);
        w.box(this.black,u-.01,u+.01,y+.21,3.34,d,d+.016);
        const index=row*5+i;
        reds.setMatrixAt(index,matrix.makeTranslation(u,y,d));
        for(let k=0;k<2;k++)cap.setMatrixAt(index*2+k,matrix.makeTranslation(u,y+(k-.5)*.44,d));
      }
    }
    this.group.add(reds,cap);
  }

  bounds(left,right,near,far) {
    const pts=[this.front.point(left,0,-near),this.front.point(right,0,-near),
      this.front.point(left,0,-far),this.front.point(right,0,-far)];
    return {minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),
      minZ:Math.min(...pts.map(p=>p[2])),maxZ:Math.max(...pts.map(p=>p[2]))};
  }

  furniture(mat,left,right,lo,hi,near,far,name) {
    this.front.box(mat,left,right,lo,hi,-far,-near);
    if(name)this.fixtures.push({...this.bounds(left,right,near,far), name, top:hi});
  }

  sakeLounge() {
    const w=this.front, end=ROOM_WIDTH, depth=LANDING+1.35;
    w.box(this.floor,0,end,-.16,.018,-depth,.02);
    w.box(this.black,0,end,3.78,4.35,-depth,0);
    w.box(this.wood,-.10,.03,0,3.8,-depth,0);
    w.box(this.black,end-.05,end+.12,0,3.8,-depth,0);
    w.panel(this.wood,0,STEPS.left,0,3.8,-depth);
    w.panel(this.wood,STEPS.right,end,0,3.8,-depth);
    // Five treads ascend toward the Robata dining room in the restaurant's published plan.
    for(let i=0;i<STEPS.count;i++) {
      const near=STEPS.start+i*STEPS.tread;
      w.box(this.wood,STEPS.left,STEPS.right,0,(i+1)*STEPS.rise,-near-STEPS.tread,-near);
    }
    w.box(this.wood,STEPS.left,STEPS.right,0,STEPS.count*STEPS.rise,-depth,-LANDING);
    for(const u of [STEPS.left,STEPS.right]) {
      w.box(this.black,u-.045,u+.045,0,1.55,-depth,-STEPS.start);
      this.fixtures.push({...this.bounds(u-.045,u+.045,STEPS.start,depth),name:'stair cheek'});
    }
    // Long bar and the glowing bottle island visible opposite the banquettes.
    this.furniture(this.wood,8.95,10.50,.05,.99,2.65,10.18,'sake bar');
    this.furniture(this.black,8.85,10.64,.99,1.08,2.55,10.28);
    w.box(this.glow,10.501,10.518,.25,.29,-10.14,-2.69);
    this.bottleRack();
    for (let i=0;i<6;i++) {
      const n=2.94+1.22*i;
      this.fixtures.push({...this.bounds(10.90,11.44,n-.04,n+.49),name:'bar stool',top:.71});
      for (const u of [10.94,11.36]) for (const d of [n,n+.39])
        this.furniture(this.black,u,u+.047,0,.65,d,d+.047);
      this.furniture(this.black,10.94,11.41,.18,.215,n+.39,n+.43);
      this.furniture(this.wood,10.90,11.44,.65,.71,n-.04,n+.49);
    }
    for (const near of [2.15,7.15]) {
      this.furniture(this.leather,15.60,16.64,.18,.52,near,near+4.05,'banquette');
      this.furniture(this.leather,16.41,16.65,.50,1.08,near,near+4.05);
      for(let i=0;i<2;i++)this.table(14.58,near+.12+i*2,1.83);
    }
    for(let i=0;i<4;i++){
      const n=1.20+2.58*i;
      this.furniture(this.leather,.44,1.24,.08,.54,n,n+1.78,'lounge seat');
      this.furniture(this.leather,.40,.61,.51,.93,n,n+1.78);
      this.table(2.4,n+.22,1.34);
    }
    for(let d=1.3;d<13;d+=2.7) {
      for(const u of [3.5,7.7,13.4]) w.box(this.glow,u-.08,u+.08,3.75,3.78,-d-.075,-d+.075);
    }
  }

  table(u,n,length) {
    this.furniture(this.black,u-.25,u+.25,0,.72,n+.16,n+length-.16);
    this.furniture(this.wood,u-.51,u+.51,.72,.79,n,n+length,'table');
    for(const d of [n+.25,n+length-.25]) this.settings.push([u-.11,d]);
  }

  loungeFinishes() {
    // Bake the limestone joints and warm pools below the counter lights into a single floor map.
    // This avoids adding shadow-casting lights to the whole city for a small interior.
    const width=ROOM_WIDTH, depth=LANDING+1.35;
    const canvas=document.createElement('canvas');
    canvas.width=1024; canvas.height=864;
    const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(canvas.width,canvas.height);
    let seed=165;
    for(let y=0;y<canvas.height;y++)for(let x=0;x<canvas.width;x++) {
      const u=x*width/canvas.width, d=y*depth/canvas.height;
      const col=Math.floor(u/.90),row=Math.floor(d/1.35);
      const seam=Math.min(u%.90,.90-u%.90,d%1.35,1.35-d%1.35)<.011;
      seed=(1664525*seed+1013904223)>>>0;
      const grain=(seed/4294967296-.5)*9;
      const stone=74+4*Math.sin(col*67+row*23)+grain-(seam?13:0);
      const barLight=49*Math.exp(-((u-10.65)**2)/1.2)
        *Math.max(0,Math.min(1,d-2.2,10.7-d));
      const windowLight=18*Math.exp(-d*.66);
      const k=(y*canvas.width+x)*4;
      pixels.data[k]=stone+windowLight+barLight*1.6;
      pixels.data[k+1]=stone-3+windowLight+barLight*.83;
      pixels.data[k+2]=stone-8+windowLight+barLight*.22;
      pixels.data[k+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    const map=new THREE.CanvasTexture(canvas);
    map.colorSpace=THREE.SRGBColorSpace;
    map.anisotropy=4;
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(width,depth),
      new THREE.MeshStandardMaterial({map,roughness:.68}));
    floor.rotation.x=-Math.PI/2;
    // Plane v=1 is the back of this room. Sample the map starting at the street.
    map.repeat.y=-1;map.offset.y=1;
    floor.position.set(width/2,.019,-depth/2);
    this.group.add(floor);

    const w=this.front, panels=[finish('#815238',.56),this.copper,finish('#a76b41',.55)];
    for(let i=0;i<12;i++)for(let row=0;row<3;row++) {
      const near=.18+i*1.10, y=.12+row*1.16;
      w.box(panels[(7*i+row*2)%3],.26,.30,y,y+1.14,-near-1.085,-near);
    }
    const ribs=[finish('#915c39',.52),finish('#a56a44',.48),finish('#61402d',.58)];
    for(let i=0;i<81;i++) {
      const near=2.66+i*.092;
      w.box(ribs[(i*5+Math.floor(i/3))%3],10.506,10.53,.34,.98,-near-.081,-near);
    }
    w.box(this.glow,10.525,10.548,.91,.932,-10.14,-2.69);
    // Break up the long ceiling with recessed tracks, as seen from the banquette.
    for(const u of [7.6,11.8,15.1])w.box(this.wood,u,u+.12,3.67,3.77,-depth,-.2);
  }

  bottleRack() {
    const w=this.front, start=2.8, count=34, stride=.207;
    const bottle=new THREE.LatheGeometry([[.05,0],[.067,.025],[.067,.215],[.034,.26],
      [.024,.29],[.024,.36],[.029,.36],[.029,.386]].map(p=>new THREE.Vector2(...p)),8);
    const bottles=new THREE.InstancedMesh(bottle,finish('#ffffff',.34),count*3*2);
    const labels=new THREE.InstancedMesh(new THREE.CylinderGeometry(.068,.068,.13,8),finish('#e2d8ba'),bottles.count);
    const matrix=new THREE.Matrix4(), colors=['#739967','#ada475','#865e33','#b2b9ab'];
    for(let row=0;row<3;row++){
      const y=2.02+row*.46;
      w.box(this.black,9.05,10.43,y-.07,y,-10.0,-2.62);
      w.box(finish(['#75ba6b','#d2a46c','#86b4c7'][row],.4,['#39772d','#6f4520','#33586a'][row]),10.43,10.45,y-.045,y,-10,-2.62);
      for(let side=0;side<2;side++)for(let i=0;i<count;i++){
        const index=(row*2+side)*count+i, u=9.2+side*1.04, d=-start-i*stride;
        bottles.setMatrixAt(index,matrix.makeTranslation(u,y,d));
        bottles.setColorAt(index,new THREE.Color(colors[(row+i*7+side)%colors.length]));
        labels.setMatrixAt(index,matrix.makeTranslation(u,y+.13,d));
      }
    }
    for(const u of [9.05,10.41]) for(const d of [2.65,9.95])
      w.box(this.black,u,u+.04,1.96,3.79,-d-.04,-d);
    this.group.add(bottles,labels);
  }

  local(x,z) {
    const w=this.front, dx=x-w.origin[0], dz=z-w.origin[1];
    return {u:dx*w.tx+dz*w.tz, depth:dx*w.tz-dz*w.tx};
  }

  zoneAt(x,z) {
    const {u,depth}=this.local(x,z);
    if (this.robata.contains(u,depth)) return this.robata.floorZone;
    return u>0 && u<ROOM_WIDTH && depth>.05 && depth<LANDING+1.35 ? LOUNGE : null;
  }

  heightAt(x,z) {
    const {u,depth}=this.local(x,z);
    if (this.robata.contains(u,depth)) return STEPS.count*STEPS.rise;
    if(u>STEPS.left && u<STEPS.right && depth>=STEPS.start)
      return STEPS.rise*Math.min(STEPS.count,1+Math.floor((depth-STEPS.start)/STEPS.tread));
    return .018;
  }

  addWalkingArea(rects,cameras,colliders) {
    // Inset each rectangle by the wall skew plus player clearance. Only the doorway crosses the glazing.
    for(const bounds of [this.bounds(ENTRY[0]+.35,ENTRY[1]-.35,-.9,.9),
      this.bounds(.45,ROOM_WIDTH-.5,.40,LANDING+.85)]) {
      rects.push(bounds);
      cameras.push({...bounds,top:3.65});
    }
    this.robata.addWalkingArea(rects,cameras);
    colliders.push(...this.fixtures);
  }
}
