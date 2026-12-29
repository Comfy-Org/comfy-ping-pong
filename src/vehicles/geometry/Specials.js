import * as THREE from 'three';
import { TessellateModifier } from 'three/addons/modifiers/TessellateModifier.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WORK_RACK_TOP, wagonDoors } from '../Kinds.js';
import { cbox, flip, merge, sidePanel, tint } from './Parts.js';

/** Parts only one vehicle has: the work pickup's rack, the curb wagon's pulls, the sensor car's roof. */

// The two lobby viewpoints show a dark rack, pale longitudinal stock and
// a cross-bed tool chest. Dimensions and the obscured tie points are estimates.
export function workPickupRack(k) {
  const parts=[],stock=[], half=k.W*.43;
  const rail='#474c4c', edge='#9da4a4', aluminum='#c7cac7';
  const front=-.47,rear=-2.49,barY=2.035;
  const tube=(target,x,y,z,length,r,color)=>{
    const geo=new THREE.CylinderGeometry(r,r,length,10).rotateX(Math.PI/2).translate(x,y,z);
    target.push(tint(geo,color));
  };
  for(const side of [-1,1]){
    const x=side*half;
    for(const z of [rear,front]){
      parts.push(cbox(.15,.028,.21,x,k.deck+.026,z,rail));
      parts.push(cbox(.043,barY-k.deck,.048,x,(barY+k.deck)/2,z,rail));
      parts.push(cbox(.046,.28,.037,x,barY-.116,z+(z===rear?.087:-.087),edge,z===rear?.59:-.59));
    }
    parts.push(cbox(.049,.055,3.92,x,barY,-.70,rail));
    parts.push(cbox(.019,.013,3.89,x+side*.025,barY+.016,-.70,edge));
  }
  for(const z of [rear,front,1.12])parts.push(cbox(2*half+.09,.047,.047,0,barY+.016,z,rail));
  for(const [x,len,offset,r] of [[-.60,5.19,.004,.034],[-.50,4.68,-.13,.024],[.58,4.26,-.27,.025]]){
    tube(stock,x,2.10+r*.25,offset,len,r,'#e1e1dc');
    for(const z of [-1.82,.82])tube(parts,x,2.10+r*.25,z,.028,r+.003,rail);
    tube(stock,x,2.10+r*.25,offset+len/2-.005,.012,r*.80,'#858f92');
  }
  for(const x of [-half,half])for(const z of [rear,front])
    parts.push(cbox(.032,WORK_RACK_TOP-barY,.039,x,(WORK_RACK_TOP+barY)/2,z,edge));
  const toolZ=-.76;
  stock.push(cbox(k.W*.94,.247,.41,0,k.deck-.065,toolZ,'#8b9494'));
  stock.push(cbox(k.W*.96,.033,.447,0,k.deck+.076,toolZ,aluminum));
  parts.push(cbox(k.W*.94,.010,.017,0,k.deck+.054,toolZ+.212,rail));
  for(const x of [-.48,.48])parts.push(cbox(.098,.041,.016,x,k.deck+.005,toolZ+.214,'#596366'));
  // Low stamped tread catches light across the lid and top of the box face.
  for(let row=0;row<5;row++)for(let i=0;i<28;i++){
    const x=(i-13.5)*.064+(row%2)*.020;
    const ridge=new THREE.BoxGeometry(.004,.003,.031);
    ridge.rotateY((row%2?1:-1)*.69).translate(x,k.deck+.094,toolZ+(row-2)*.075);
    stock.push(tint(ridge,'#ccd2cf'));
  }
  return {frame:merge(parts),stock:merge(stock)};
}

// The wagon's plate sits low in the bumper in IMG_0212. The outer loop
// stitches to the existing rear stamping. Successive loops form the rolled
// paint lip, dark reveal and inset backing without a face across the opening.
export function wagonPlatePocket(boundary, painted, trim, rear) {
  function loop(halfWidth, bottom, top, dz, taper) {
    const mid=(bottom+top)/2;
    return [[-halfWidth+taper,bottom],[-halfWidth,mid],[-halfWidth,top],
      [0,top],[halfWidth,top],[halfWidth,mid],[halfWidth-taper,bottom],[0,bottom]]
      .map(([x,y])=>[x,y,rear+dz]);
  }
  function rim(outer,inner) {
    const indices=[];
    for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length;
      indices.push(i,j,j+8,i,j+8,i+8);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute([...outer,...inner].flat(),3));
    g.setIndex(indices);g.computeVertexNormals();return g;
  }
  const lip=loop(.405,.355,.601,-.008,.045);
  const opening=loop(.386,.364,.590,-.012,.039);
  const inside=loop(.341,.380,.561,.063,.032);
  painted.push(rim(boundary,lip),rim(lip,opening));
  trim.push(tint(rim(opening,inside),'#444a4c'));
  const back=sidePanel(inside.map(([x,y])=>[x,y]),-inside[0][2],1).rotateY(Math.PI/2);
  trim.push(tint(back,'#454a48'));
}

// An arched pull bridges the finger cup, meeting the panel at both ends.
// Section widths, crown and stand-off are scaled to IMG_0212.
export function wagonDoorHandle(k,side,z) {
  const points=[],faces=[],segments=12;
  const rings=[[-.095,-.005,.005,.009],[-.085,.006,.014,.014],
    [-.066,.023,.012,.016],[-.032,.030,.011,.016],[.031,.032,.011,.016],
    [.064,.026,.012,.016],[.084,.011,.014,.015],[.093,-.004,.006,.010]];
  for(const [dz,lift,thick,height] of rings) {
    for(let j=0;j<segments;j++){
      const a=j*2*Math.PI/segments;
      points.push(side*(k.W/2+lift+thick*Math.cos(a)),wagonDoors.handleHeight+height*Math.sin(a),z+dz);
      if(points.length>segments*3){
        const i=points.length/3-1,next=i-j+(j+1)%segments;
        faces.push(i-segments,next-segments,i,i,next-segments,next);
      }
    }
  }
  const grip=new THREE.BufferGeometry();
  grip.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  grip.setIndex(faces);grip.computeVertexNormals();
  if(side<0)flip(grip);
  return tint(grip,'#b7b0a4');
}

// Skin details are formed in the same coordinate system as the body and bent
// with it, so the rocker and lamps follow the curvature into the wheel arches.
export function sensorCarFascia(k, trim, lights) {
  const nose = k.L / 2;
  const tessellator = new TessellateModifier(0.10, 8);
  const front = (outline, offset, color) => {
    const shape = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
    // Interior vertices follow the bumper sweep as well as the perimeter.
    const surface = tessellator.modify(new THREE.ShapeGeometry(shape));
    return tint(surface.translate(0, 0, nose + offset), color);
  };
  const grille = [[-.43,.68],[-.39,.72],[.39,.72],[.43,.68],[.39,.48],
    [.32,.43],[-.32,.43],[-.39,.48]];
  trim.push(front(grille, .012, '#43474b'));
  trim.push(front(grille.map(([x,y]) => [x*.96,.57+(y-.57)*.91]), .019, '#101316'));
  // Broken rows catch light in the recessed grille mesh.
  for (let row = 0; row < 6; row++) {
    for (let col = -6; col <= 6; col++) {
      const x = col*.054 + (row%2)*.025, y = .46+row*.044;
      trim.push(front([[x-.018,y+.009],[x,y],[x+.018,y+.009],[x,y+.005]], .023, '#54595b'));
    }
  }
  for (const side of [-1, 1]) {
    const mirror = points => points.map(([x,y]) => [side*x,y]);
    trim.push(front(mirror([[.455,.695],[.74,.71],[.86,.764],[.80,.675],[.66,.642],[.50,.65]]), .021, '#252e35'));
    lights.push(front(mirror([[.48,.678],[.67,.674],[.82,.732],[.78,.699],[.67,.656],[.50,.66]]), .030, '#e2edf2'));
    trim.push(front(mirror([[.68,.59],[.79,.61],[.75,.40],[.69,.37]]), .021, '#181d21'));
    trim.push(tint(sidePanel([[1.90,.69],[2.27,.70],[2.31,.76],[2.12,.78],[1.85,.77]],
      side*(k.W/2+.006),side), '#31393e'));
    const rocker = [[-1.10,.36],[-.78,.47],[-.32,.46],[.73,.36],[1.03,.35],[1.03,.32],[-1.10,.30]];
    trim.push(tint(sidePanel(rocker,side*(k.W/2+.010),side), '#272b2e'));
  }
}

/** The carrier the sensor car's roof cameras look out of: an oval in plan, this wide and long, about a middle this far along the car. Its wall stands a lip's depth further out. */
export const RACK = { w: 1.35, l: 1.59, lip: .018, center: -.16 };
/** A roof camera: its face, its depth, how high over the roof its middle is, and how far its face stands off the rack's wall. */
export const ROOF_CAMERA = { w: .14, h: .06, d: .024, up: .238, proud: .005 };

/**
 * Where the sensor car's eight roof cameras are, and which way each looks: round the rack's wall, each one square
 * to the wall where it is, with its face standing off it. (They were set on an oval of their own inside the
 * wall's, and turned as if the wall were round. Six of the eight had part of their faces in the wall, and
 * the two that look back to either side lay in it there, two colours in one plane.)
 */
export function roofCameras(k) {
  const a = RACK.w/2+RACK.lip, b = RACK.l/2+RACK.lip, off = ROOF_CAMERA.proud-ROOF_CAMERA.d/2;
  return [-2.65,-1.70,-.57,0,.57,1.70,2.65,Math.PI].map((at) => {
    // The way the wall looks there: on an oval that is not the way out from its middle.
    const nx = Math.sin(at)/a, nz = Math.cos(at)/b, n = Math.hypot(nx,nz);
    return { x: a*Math.sin(at)+off*nx/n, y: k.H+ROOF_CAMERA.up, z: RACK.center+b*Math.cos(at)+off*nz/n, yaw: Math.atan2(nx,nz) };
  });
}

// Rack, roof cameras, lidar and corner modules are static pieces of the same
// trim mesh. The dark gap under the carrier is visible at street level.
export function roofSensors(k, coarse = false) {
  const parts = [];
  const white = '#eef0ee', black = '#171d23', optical = '#25394b';
  // (`coarse` is for the middle distance: the same pods and drums with their corners left square.)
  const box = (w,h,d,r,x,y,z,color) => {
    const shell = coarse ? new THREE.BoxGeometry(w,h,d) : new RoundedBoxGeometry(w,h,d,2,r);
    parts.push(tint(shell.translate(x,y,z), color));
  };
  const drum = (x,y,z,base,top,h,color) => {
    parts.push(tint(new THREE.CylinderGeometry(top,base,h,coarse ? 14 : 40).translate(x,y+h/2,z),color));
  };
  const roof = k.H, center = RACK.center;
  const carrier = (width,length,y,height,color) => {
    // A broad oval in plan with a short bevel at each lip.
    const outline = new THREE.Shape();
    outline.absellipse(0,0,width/2,length/2,0,Math.PI*2,false,0);
    const shell = new THREE.ExtrudeGeometry(outline,{depth:height,bevelEnabled:!coarse,
      bevelSegments:3,bevelSize:RACK.lip,bevelThickness:.015,curveSegments:coarse ? 8 : 32});
    shell.rotateX(-Math.PI/2).translate(0,roof+y,center);
    parts.push(tint(shell,color));
  };
  for (const x of [-.49,.49]) for (const z of [-.67,.32]) {
    box(.105,.15,.20,.042,x,roof+.068,z,black);
  }
  carrier(1.33,1.56,.13,.057,black);
  carrier(RACK.w,RACK.l,.197,.072,black);
  carrier(1.36,1.60,.279,.025,white);
  for (const { x, y, z, yaw } of roofCameras(k)) {
    const { w, h, d } = ROOF_CAMERA;
    const cam = coarse ? new THREE.BoxGeometry(w,h,d) : new RoundedBoxGeometry(w,h,d,2,.01);
    cam.rotateY(yaw).translate(x,y,z);
    parts.push(tint(cam,optical));
  }
  drum(0,roof+.30,center,.386,.345,.072,'#292e35');
  drum(0,roof+.372,center,.345,.34,.019,'#4686af');
  drum(0,roof+.391,center,.335,.267,.083,black);
  drum(0,roof+.474,center,.135,.12,.132,'#141a20');
  drum(0,roof+.606,center,.127,.12,.014,'#5f666c');
  for (const side of [-1,1]) {
    const x=side*(k.W/2+.012);
    box(.20,.153,.27,.055,x,k.belt+.028,1.43,black);
    box(.274,.247,.446,.085,x,k.belt+.177,1.46,white);
    box(.045,.171,.344,.056,x+side*.13,k.belt+.172,1.46,black);
    box(.197,.153,.033,.016,x,k.belt+.176,1.675,black);
    box(.071,.069,.020,.010,x+side*.035,k.belt+.176,1.695,optical);
    box(.044,.089,.12,.032,x+side*.145,k.belt+.176,1.53,optical);
    // A module at each rear corner: a dark body under a white cap. Close to, the body's rounded
    // top goes two centimetres up into the cap. From the middle distance the two are square, and
    // there the body stops at the cap's underside. (Square, and as tall as it is close to, it
    // ended in the cap's own ends and lay half a centimetre inside its sides: two colours in
    // one plane at each end, and near enough to one down each side.)
    const cap = k.deck-.065, capH = .075, foot = k.deck-.258;
    const [bodyH, bodyY] = coarse ? [cap-capH/2-foot, (cap-capH/2+foot)/2] : [.176, k.deck-.17];
    box(.226,bodyH,.33,.064,side*(k.W/2-.015),bodyY,-1.98,black);
    box(.236,capH,.33,.036,side*(k.W/2-.015),cap,-1.98,white);
  }
  return merge(parts);
}
