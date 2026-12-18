import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boothSignFittings, counterDispenser, counterDisplay, diningSupplies, finishDiningBooths, islandSetting, kitchenPierDisplay, kitchenPlanterVines, linedBasket, reflectBoothLight } from './OfficeKitchenFixtures.js';
import { addDeskWindowFinishes, rollerScreenMaterial } from './OfficeWindowShades.js';
import { addOfficeWindowTree } from './OfficeWindowTree.js';
import { finishWorktops, finishDeskChairBacks, keyboardCase, desktopMouse, firstDeskAccessories, loungeDeskAccessories, windowDeskBasket } from './OfficePeripherals.js';
import { fitOfficeLanding, officeJambPlate, officeEntranceLeaf, landingAirReturn, officeExitBlade } from './OfficeLiftHall.js';
import { officeDaypack } from './OfficeDaypack.js';
import { addMonitorDetails } from './OfficeMonitors.js';
import { RoomReflectionProbe } from './RoomReflectionProbe.js';
import { loadBayView } from './BayView.js';
import {
  HALL, KITCHEN, KITCHEN_PIER, KITCHEN_BINS, GLASS_ROOMS, TEAM_OFFICE, SINGLE_OFFICES, COLUMNS, DESK_AREAS,
  RETURN_WING, LOUNGE, RETURN_MEETING, RETURN_SPACE, deskWing, liftHall,
  BOOTH_X, TURN, END_MEETING, WINDOW_AISLE, FIRST_DESK_BANK, DESK_WIDTH,
} from './OfficeWorkspace.js';

export { HALL };

/**
 * The 17th floor, laid out from a walkthrough video of the real office. Built procedurally:
 * floors, walls, window bays, ceilings, the glass rooms, the lift lobby and the kitchen
 * cabinets. The furniture comes from office_layout.json (see scripts/layout-floor.mjs).
 *
 * The walk in the video: out of the lift lobby (elevators down both sides) through Comfy's
 * double doors into reception, past the glass conference room, down a short corridor into the
 * game room, out past the orange sofa to the desks, the kitchen, the lounge, the meeting rooms,
 * and back to the lift lobby through its side door.
 *
 * Comfy's front doors and the return door to the desk aisle face one another across the
 * elevator banks. Reception opens left to the seating and right to the conference corridor.
 *
 * Walking space is a set of rectangles for the walker's centre (rooms plus the doorways
 * between them); walls inside rooms are collider boxes like the furniture.
 */

/** The game room: windows west, solid south wall, the closets east, open to the desks north-east. */
const GAME = { minX: -4.2, maxX: 3.2, minZ: -6.6, maxZ: 6.0 };
/** The lift lobby: the real car's doors in its east wall (Elevator.js), more down both sides. */
export const LIFT = { minX: 4.6, maxX: 7.5, minZ: -9.8, maxZ: 3.4, ceil: 2.8 };
/** The two office entries line up with the aisle between the elevator banks. */
const LIFT_CENTER = (LIFT.minX + LIFT.maxX) / 2;
const LEAF_WIDTH = 0.87;
const FRONT_DOOR = [LIFT_CENTER - LEAF_WIDTH, LIFT_CENTER + LEAF_WIDTH];
const SIDE_DOOR = [LIFT_CENTER - 0.55, LIFT_CENTER + 0.55];
const RECEPTION = { minX: GAME.minX, maxX: LIFT.minX - 0.1, minZ: 9.4, maxZ: 14.3 };
const FRONT_ROOM = { minX: RECEPTION.maxX, maxX: 11.2, minZ: LIFT.maxZ, maxZ: RECEPTION.maxZ };
/** The small glass room in reception's far corner, by the west windows (on its own, clear of the
 * conference room). */
const LATENT = { minX: GAME.minX, maxX: -1.6, minZ: 10.6, maxZ: 12.4, door: [-2.7, -1.8] };
/** The rooms along reception's south side: Pixel (glass) and VAE (dark glass, behind the desk). */
const SOUTH = { minZ: RECEPTION.maxZ, maxZ: RECEPTION.maxZ + 3.2, pixel: [-0.4, 2.3] };
/**
 * The corridor runs north from reception to the game room: closet doors down its right side (the
 * lift lobby's wall), the conference room's slanted glass on its left, then it opens on the left
 * into the game room, by the coat rack.
 */
const CORRIDOR = { minX: GAME.maxX, maxX: LIFT.minX - 0.1, minZ: 3.4, maxZ: RECEPTION.minZ };
// The closet wall continues behind all three corridor prints in the walkthrough.
const CLOSET_WALL_END = 7.78;
/** The conference room, a long room between the game room and reception, along the west windows; its
 * glass front runs on a slant beside the corridor, (n, 6.0) to (s, 10.4). */
const CONF = { minX: GAME.minX, maxX: 3.15, minZ: GAME.maxZ, maxZ: RECEPTION.minZ };
const CONF_GLASS = { n: 2.9, s: 2.2 };
// The walkthrough at 0:17 shows a rectangular, bound rug inside the
// glazing. Its extent is estimated against the tabletop and caster bases.
const CONF_RUG = { minX:-2.78, maxX:1.34, minZ:6.07, maxZ:9.33 };
/** Where the elevators are in the lift lobby (door centres, z), each side. */
const LIFT_DOORS = { east: [-4.25, -1.85], west: [-4.25, -1.85, 0.55] };
const WALL_H = 3.6;
const OPEN_CEIL = 3.4; // exposed, painted white: game room, corridor, reception, conference room
const DROP_CEIL = 2.9; // tiles over the desks, lounge and meeting rooms
const KITCHEN_CEIL = 3.2;
/** White piers between the window bays, every 3 m as in the video. */
const PIER = { w: 0.9, d: 0.3 };
const M = 0.26; // the walker's radius, plus a hair

/**
 * The game room's linear ceiling lights (Office.js hangs a spotlight under each segment; the
 * middle run, over the table, casts the shadows).
 */
export const GAME_LIGHTS = { x: [-2.4, 0, 2.2], z: [-3.2, -0.5, 2.2], y: 2.95 };

/** Named areas, for the HUD, the narrator and the footsteps. The first that contains a point wins. */
export const ZONES = [
  { id: 'game', name: 'Game room', surface: 'wood', ...GAME },
  { id: 'corridor', name: 'Corridor', surface: 'wood', ...CORRIDOR },
  { id: 'elevators', name: 'Lift lobby', surface: 'concrete', ...liftHall.bounds(LIFT) },
  ...[FRONT_ROOM, RECEPTION].map(bounds => ({ id: 'reception', name: 'Reception', surface: 'wood', ...bounds })),
  { id: 'conference', name: 'Conference room', surface: 'carpet', ...CONF_RUG },
  { id: 'conference', name: 'Conference room', surface: 'wood', ...CONF },
  { id: 'meeting', name: 'Meeting room', surface: 'carpet', ...END_MEETING },
  { id: 'desks', name: 'Desk aisle', surface: 'wood', ...TURN },
  { id: 'meeting', name: 'Meeting room', surface: 'carpet', ...deskWing.bounds(RETURN_MEETING) },
  { id: 'office', name: 'Office space', surface: 'carpet', ...deskWing.bounds(RETURN_SPACE) },
  { id: 'lounge', name: 'Lora Lounge', surface: 'carpet', ...deskWing.bounds(LOUNGE) },
  { id: 'meeting', name: 'Team office', surface: 'carpet', ...deskWing.bounds(TEAM_OFFICE) },
  ...SINGLE_OFFICES.map(room => ({ id: 'office', name: 'Private office', surface: 'carpet', ...deskWing.bounds(room) })),
  { id: 'kitchen', name: 'Kitchen', surface: 'concrete', ...deskWing.bounds(KITCHEN) },
  ...DESK_AREAS.map(area => ({ id: 'desks', name: 'Desks', surface: 'carpet', ...deskWing.bounds(area) })),
];

export function zoneAt(x, z) {
  return ZONES.find((r) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) ?? null;
}

export function buildFloor(scene, shell, arena) {
  const floor = new THREE.Group();
  floor.name = 'office_floor';
  const wing = new THREE.Group(), lifts = new THREE.Group();
  deskWing.place(wing);
  liftHall.place(lifts);
  floor.add(wing, lifts);
  scene.add(floor);
  let g = floor;
  const colliders = [];
  const solid = (minX, maxX, minZ, maxZ, name = 'wall') => {
    const rect = { minX, maxX, minZ, maxZ, name };
    colliders.push(g === wing ? deskWing.bounds(rect) : g === lifts ? liftHall.bounds(rect) : rect);
  };

  const wallMat = findMaterial(shell, 'white_wall')?.clone() ?? new THREE.MeshStandardMaterial({ color: 0xf2f0ec, roughness: 0.9 });
  wallMat.side = THREE.FrontSide;
  // Daylight bouncing round the white rooms (the renderer doesn't model it): the paint glows a little.
  wallMat.emissive = new THREE.Color(0x45433f);
  const baseMat = findMaterial(shell, 'baseboard') ?? new THREE.MeshStandardMaterial({ color: 0xe8e6e0 });
  const finishMap=(url)=>{
    const texture=new THREE.TextureLoader().load(url);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
    texture.anisotropy=8;
    return texture;
  };
  const boards=finishMap(new URL('./textures/office-oak-boards.webp',import.meta.url).href);
  const oak=new THREE.MeshStandardMaterial({map:boards,roughness:.58});
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
  const box = (w, h, d, material, x, y, z, { cast = true, parent = g } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y + h / 2, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const plane = (w, d, material, x, y, z, down = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), material);
    m.rotation.x = down ? Math.PI / 2 : -Math.PI / 2;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  /** Continuous boards along the walk past the sofa. Width and joint spacing are photo estimates. */
  const oakFloor = (r) => {
    const w = r.maxX - r.minX;
    const d = r.maxZ - r.minZ;
    const m = plane(w, d, oak, (r.minX + r.maxX) / 2, 0, (r.minZ + r.maxZ) / 2);
    const uv = m.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (r.minX+uv.getX(i)*w)/1.44, (-r.maxZ+uv.getY(i)*d)/3.6);
    return m;
  };
  /** A wall along x (at z) or along z (at x), centred on the line, with a baseboard on each side. */
  const wall = (ax, from, to, at, { h = WALL_H, y = 0, material = wallMat, base = true } = {}) => {
    const len = to - from;
    const mid = (from + to) / 2;
    const m = ax === 'x' ? box(len, h, 0.2, material, mid, y, at) : box(0.2, h, len, material, at, y, mid);
    if (base && y === 0)
      for (const s of [-1, 1]) {
        if (ax === 'x') box(len, 0.09, 0.02, baseMat, mid, 0, at + s * 0.11, { cast: false });
        else box(0.02, 0.09, len, baseMat, at + s * 0.11, 0, mid, { cast: false });
      }
    return m;
  };

  hideShell(shell);
  // Reception's sitting area (the sofa faces the doors, across the coffee tables).
  const RC = { x: 8.65, z: 10.45 };

  // ---- floors
  const gameBoards=oakFloor(GAME);
  // Two receiving planes for the sun visible at 0:28. These small light maps
  // were projected through the west bay with the actual stationary meshes.
  const lightMap=(url)=>{
    const map=new THREE.TextureLoader().load(url);
    map.colorSpace=THREE.SRGBColorSpace;
    map.channel=1;
    return map;
  };
  const gameDaylight=lightMap(new URL('./textures/game-room-sun-oak.webp',import.meta.url).href);
  const tableDaylight=lightMap(new URL('./textures/game-room-sun-table.webp',import.meta.url).href);
  const litOak=oak.clone();
  litOak.lightMap=gameDaylight;litOak.lightMapIntensity=3.6;
  gameBoards.material=litOak;
  // Keep the board texture in metres; the second UV set spans the room once.
  gameBoards.geometry.setAttribute('uv1',new THREE.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));
  const table=arena.props.find(prop=>prop.file==='pingpong_table.glb')?.obj;
  table?.updateWorldMatrix(true,true);
  table?.traverse(mesh=>{
    if(!mesh.isMesh || mesh.material.name!=='surface')return;
    const pos=mesh.geometry.attributes.position,normal=mesh.geometry.attributes.normal;
    const nm=new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const uv=[],v=new THREE.Vector3(),n=new THREE.Vector3();
    for(let i=0;i<pos.count;i++){
      v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
      n.fromBufferAttribute(normal,i).applyNormalMatrix(nm);
      if(v.y>.735 && n.y>.7)uv.push((v.x+.78)/1.56,(1.39-v.z)/2.78);
      else uv.push(.5,.5); // dark texel for the underside and folding frame
    }
    mesh.geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(uv,2));
    mesh.material=mesh.material.clone();
    mesh.material.lightMap=tableDaylight;
    mesh.material.lightMapIntensity=3.0;
  });
  oakFloor({ ...CORRIDOR, maxZ: GAME.maxZ });
  oakFloor({ ...CORRIDOR, minX: CONF_GLASS.s, minZ: GAME.maxZ });
  // One daylight field crosses both oak rectangles beside the round reception table.
  const nookOak=oak.clone();
  nookOak.lightMap=lightMap(new URL('./textures/reception-window-daylight.webp',import.meta.url).href);
  nookOak.lightMapIntensity=3.25;
  nookOak.color.set('#c1b2ab');
  nookOak.roughness=.47;
  const nookChairs=arena.props.filter(p=>p.file==='dining_chair_black_nook.glb')
    .sort((a,b)=>a.obj.position.z-b.obj.position.z);
  if(nookChairs.length===2) fitChairShadows(nookOak,nookChairs);
  for (const area of [RECEPTION, FRONT_ROOM]) {
    const boards=oakFloor(area);
    boards.material=nookOak;
    // The 0:15 approach shows the long joints running parallel to the window.
    // Use world coordinates so the end joints meet across the two meshes.
    const grain=[],light=[];
    for(const z of [area.minZ,area.maxZ]) for(const x of [area.minX,area.maxX]) {
      grain.push(z/1.44,x/3.6);
      light.push((x-RECEPTION.minX)/(FRONT_ROOM.maxX-RECEPTION.minX),
        (FRONT_ROOM.maxZ-z)/(FRONT_ROOM.maxZ-FRONT_ROOM.minZ));
    }
    boards.geometry.setAttribute('uv',new THREE.Float32BufferAttribute(grain,2));
    boards.geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(light,2));
  }
  oakFloor({ minX: RECEPTION.minX, maxX: RECEPTION.maxX, minZ: SOUTH.minZ, maxZ: SOUTH.maxZ });
  const carpetTex = finishMap(new URL('./textures/office-loop-carpet.webp',import.meta.url).href);
  const carpet = mat(0xffffff, { map: carpetTex, bumpMap: carpetTex, bumpScale: .0025, roughness: 1 });
  // The desk-aisle view at 0:43 resolves crosswise charcoal yarn through
  // the lighter pile. The private rooms retain their own finer finish.
  const deskPile=finishMap(new URL('./textures/desk-aisle-carpet.webp',import.meta.url).href);
  const deskCarpet=mat(0xffffff,{map:deskPile,bumpMap:deskPile,bumpScale:.0017,roughness:.98});
  // Use metric UVs so the tile grid continues at the same scale across adjoining rectangles.
  const finish = (area, material, repeatMeters, height = 0, ceiling = false) => {
    const width = area.maxX - area.minX;
    const depth = area.maxZ - area.minZ;
    const face = plane(width, depth, material, (area.minX + area.maxX) / 2, height,
      (area.minZ + area.maxZ) / 2, ceiling);
    const uv = face.geometry.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (area.minX + uv.getX(i) * width) / repeatMeters,
        ((ceiling ? area.minZ : -area.maxZ) + uv.getY(i) * depth) / repeatMeters);
    }
    return face;
  };
  const carpetAreas = [...DESK_AREAS, ...GLASS_ROOMS, RETURN_MEETING, RETURN_SPACE];
  oakFloor(WINDOW_AISLE);
  oakFloor({ ...TURN, maxX: END_MEETING.maxX, minZ: END_MEETING.maxZ });
  finish(END_MEETING, carpet, 1.2);
  g = wing;
  for (const area of carpetAreas) finish(area, DESK_AREAS.includes(area) ? deskCarpet : carpet, 1.2);
  g = floor;
  // The west bay beyond the conference room throws a narrow diagonal across
  // the carpet through the reception glass. Only fixed furniture is baked.
  const conferenceBounds={...CONF,maxX:CONF_GLASS.s};
  const conferenceLight=lightMap(new URL('./textures/conference-sun-carpet.webp',import.meta.url).href);
  const conferenceOak=oak.clone();
  conferenceOak.lightMap=conferenceLight;
  conferenceOak.lightMapIntensity=3.5;
  const boardsInRoom=oakFloor(conferenceBounds);
  boardsInRoom.material=conferenceOak;
  boardsInRoom.geometry.setAttribute('uv1',new THREE.Float32BufferAttribute([0,1,1,1,0,0,1,0],2));
  const pile=finishMap(new URL('./textures/conference-ribbed-rug.webp',import.meta.url).href);
  const rugMaterial=mat(0xffffff,{map:pile,bumpMap:pile,bumpScale:.0008,roughness:1,
    lightMap:conferenceLight,lightMapIntensity:3.5});
  const conferenceRug=finish(CONF_RUG,rugMaterial,.38,.005);
  conferenceRug.name='Conference room bound rug';
  const lightUv=[],edgeUv=[];
  for(const z of [CONF_RUG.minZ,CONF_RUG.maxZ])for(const x of [CONF_RUG.minX,CONF_RUG.maxX]){
    lightUv.push((x-CONF.minX)/(CONF_GLASS.s-CONF.minX),(CONF.maxZ-z)/(CONF.maxZ-CONF.minZ));
    edgeUv.push(x-CONF_RUG.minX,z-CONF_RUG.minZ);
  }
  conferenceRug.geometry.setAttribute('uv1',new THREE.Float32BufferAttribute(lightUv,2));
  conferenceRug.geometry.setAttribute('rugPoint',new THREE.Float32BufferAttribute(edgeUv,2));
  rugMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec2 rugPoint; varying vec2 vRugPoint;\n'+shader.vertexShader.replace(
      '#include <uv_vertex>','#include <uv_vertex>\n vRugPoint=rugPoint;');
    shader.fragmentShader='varying vec2 vRugPoint;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 toEdge=min(vRugPoint,vec2(${(CONF_RUG.maxX-CONF_RUG.minX).toFixed(3)},${(CONF_RUG.maxZ-CONF_RUG.minZ).toFixed(3)})-vRugPoint);
      float binding=1.-smoothstep(.005,.010,min(toEdge.x,toEdge.y));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.063,.057,.049),binding);
    `);
  };
  const aggregate=finishMap(new URL('./textures/office-kitchen-concrete.webp',import.meta.url).href);
  const concrete=mat(0xffffff,{map:aggregate,roughness:.36,metalness:.035});
  g = wing;
  finish(KITCHEN, concrete, 2.4);
  g = lifts;
  fitOfficeLanding(lifts, LIFT, LIFT_CENTER, (LIFT_DOORS.west[0]+LIFT_DOORS.west[2])/2, plane, finishMap);
  // Rugs: the lounge's, and reception's under the sofa.
  g = wing;
  plane(4.0, 3.2, mat(0x2f3338, { roughness: 1 }), -11.8, 0.006, -32.5);
  g = floor;
  const receptionRug = finishMap(new URL('./textures/reception-rug.webp', import.meta.url).href);
  plane(4.05, 3.62, mat(0xffffff, { map: receptionRug, roughness: 1 }), RC.x + 0.09, 0.006, RC.z);

  // ---- outer walls: window bays between white piers on the west, north and south.
  const glass = new THREE.MeshStandardMaterial({ color: 0xcfe3ea, transparent: true, opacity: 0.18, roughness: 0.05, metalness: 0.1, depthWrite: false });
  const mullion = mat(0x2a2d31, { roughness: 0.4, metalness: 0.6 });
  const shade = mat(0x24262a, { roughness: 0.9 });
  const windowWall = (ax, from, to, at, inward, piers = [], gameBays = false, lowWindowEnd = from) => {
    // ax 'x': wall runs along x at z = at; 'z': runs along z at x = at. inward = +1/-1 normal.
    const len = to - from;
    const mid = (from + to) / 2;
    const t = 0.2;
    const place = (w, h, y, m, cast = true, off = 0, c = mid) =>
      ax === 'x' ? box(w, h, t, m, c, y, at - (inward * t) / 2 + inward * off, { cast }) : box(t, h, w, m, at - (inward * t) / 2 + inward * off, y, c, { cast });
    const lowWindow = lowWindowEnd > from;
    const sill=gameBays ? .16 : lowWindow ? .09 : .45;
    place(len,sill,0,wallMat);
    if(lowWindow) {
      place(to-lowWindowEnd,.45-sill,sill,wallMat,true,0,(to+lowWindowEnd)/2);
      const width=lowWindowEnd-from;
      place(width,.032,sill,mullion,false,.061,from+width/2);
      for (const jamb of [from+.025,lowWindowEnd-.025])
        place(.05,2.75-sill,sill,mullion,false,.06,jamb);
    }
    place(len, WALL_H - 2.75, 2.75, wallMat);
    const deskWindows = g === wing;
    if (deskWindows) addDeskWindowFinishes(g,ax,from,to,at,piers,PIER.w);
    else if (!gameBays) place(len, 0.12, 2.63, shade, false, 0.1);
    const addPane=(start,end,bottom,finish)=>{
      const pane=new THREE.Mesh(new THREE.PlaneGeometry(end-start,2.75-bottom),finish);
      const center=(start+end)/2;
      pane.position.set(ax==='x'?center:at,(bottom+2.75)/2,ax==='x'?at:center);
      pane.rotation.y=ax==='x'?(inward>0?0:Math.PI):inward*Math.PI/2;
      pane.renderOrder=2;
      g.add(pane);
    };
    if(lowWindow) {
      // Daylit glass behind the two black chairs at 0:15. The reflected room is
      // captured from the game and reprojected as the viewer moves down the aisle.
      const finish=glass.clone();
      finish.emissive.set('#b4cfe2');
      finish.opacity=.33;
      const room=new RoomReflectionProbe(new URL('./textures/reception-window-reflection.webp',import.meta.url).href,{
        origin:[0,0],axis:[1,0],min:[RECEPTION.minX,0,FRONT_ROOM.minZ],
        max:[FRONT_ROOM.maxX,OPEN_CEIL,at],capture:[5.94,1.34,13.88]
      });
      room.apply(finish,{strength:.70,blur:1.15,normalWeight:.27});
      addPane(from,lowWindowEnd,sill,finish);
      addPane(lowWindowEnd,to,.45,glass);
    } else addPane(from,to,sill,glass);
    if (!deskWindows && !gameBays) for (let s = from; s <= to + 1e-3; s += len / Math.round(len / 1.5)) {
      if (lowWindow && s<lowWindowEnd) continue;
      const x = ax === 'x' ? s : at - inward * 0.05;
      const z = ax === 'x' ? at - inward * 0.05 : s;
      box(0.06, 2.3, 0.06, mullion, x, 0.45, z, { cast: false });
    }
    if(gameBays){
      const trim=mat('#a4a39e',{metalness:.23,roughness:.46});
      // West game-room windows in the 0:28 walkthrough frame. Reveal depth and
      // blind drop are estimated against the piers. The light is recessed and unlit.
      const plaster=mat('#ded6bd',{emissive:0x302d25});
      const bezel=new THREE.RingGeometry(.036,.048,20);
      const aperture=new THREE.CircleGeometry(.036,20);
      const dark=mat('#49463f');
      const starts=[from,...piers.map(p=>p+PIER.w/2)];
      const ends=[...piers.map(p=>p-PIER.w/2),to];
      for(let i=0;i<starts.length;i++){
        const width=ends[i]-starts[i],center=(ends[i]+starts[i])/2;
        if(width<.12)continue;
        box(.51,.26,width,plaster,at+.20,2.75,center,{cast:false});
        place(width-.04,.145,2.605,shade,false,.096,center);
        place(width-.04,.012,2.597,trim,false,.102,center);
        if(width<1)continue;
        for(const [geo,finish] of [[bezel,trim],[aperture,dark]]){
          const inset=new THREE.Mesh(geo,finish);
          inset.rotation.x=Math.PI/2;
          inset.position.set(at+.28,2.748,center);
          g.add(inset);
        }
      }
      place(len,.021,sill,trim,false,.125);
      for(const p of piers)for(const side of [-1,1])
        place(.023,2.75-sill,sill,trim,false,.065,p+side*(PIER.w/2+.012));
    }
    for (const p of piers) {
      if (ax === 'x') box(PIER.w, WALL_H, PIER.d, wallMat, p, 0, at + inward * (PIER.d / 2 - 0.02));
      else box(PIER.d, WALL_H, PIER.w, wallMat, at + inward * (PIER.d / 2 - 0.02), 0, p);
    }
  };
  const every3 = (from, to, start) => {
    const out = [];
    for (let p = start; p < to - 0.4; p += 3) if (p > from + 0.4) out.push(p);
    return out;
  };
  const westPiers=every3(GAME.minZ,SOUTH.maxZ,-6);
  windowWall('z',GAME.minZ,GAME.maxZ,GAME.minX,1,westPiers.filter(z=>z<GAME.maxZ),true);
  windowWall('z',GAME.maxZ,SOUTH.maxZ,GAME.minX,1,westPiers.filter(z=>z>=GAME.maxZ));
  windowWall('z', TURN.minZ, GAME.minZ, GAME.minX, 1);
  windowWall('x', TURN.minX, TURN.maxX, TURN.minZ, 1, [END_MEETING.maxX]);
  box(0.53, WALL_H, 0.30, wallMat, WINDOW_AISLE.maxX, 0, WINDOW_AISLE.minZ + 0.09);

  g = wing;
  windowWall('z', HALL.minZ, HALL.maxZ, HALL.minX, 1, every3(HALL.minZ, HALL.maxZ, HALL.minZ + 1.5));
  windowWall('x', HALL.minX, HALL.maxX, HALL.minZ, 1, every3(HALL.minX, HALL.maxX, -7.5));
  g = floor;
  windowWall('x', RECEPTION.minX, RECEPTION.maxX, SOUTH.maxZ, -1, [-0.4, 2.3]);
  windowWall('x', FRONT_ROOM.minX, FRONT_ROOM.maxX, FRONT_ROOM.maxZ, -1, [7.55], false, 7.55-PIER.w/2);
  wall('z', FRONT_ROOM.minZ, LIFT.minX, FRONT_ROOM.maxX);
  wall('z', LIFT.maxX, FRONT_ROOM.maxZ, FRONT_ROOM.maxX);
  wall('z', FRONT_ROOM.maxZ, SOUTH.maxZ, RECEPTION.maxX);
  g = wing;
  wall('z', HALL.minZ, RETURN_WING.maxZ, HALL.maxX + 0.1);
  g = floor;
  // The real view from 201 Spear (3D, from OpenStreetMap); the painted backdrops if it can't load.
  // (Nearest buildings 38 m out from the hall's centre: clear of reception, the floor's far corner.)
  loadBayView(floor, { near: 38 }).catch((e) => {
    console.warn('bay view unavailable, using painted backdrops', e);
    addViews(floor);
  });

  // ---- inside walls
  // Between the game room and the desks: open from the meeting room's glass to the closets, a
  // bulkhead over the opening (down to the desks' drop ceiling).
  // (It runs on over the north-west meeting room's glass too.)
  box(GAME.maxX - GAME.minX, WALL_H - DROP_CEIL, 0.2, wallMat, (GAME.minX + GAME.maxX) / 2, DROP_CEIL, GAME.minZ, { cast: false });
  // Only the return wing meets the rear lift door. The inner walls close off the core.
  g = lifts;
  wall('x', LIFT.minX, SIDE_DOOR[0], LIFT.minZ);
  wall('x', SIDE_DOOR[1], LIFT.maxX, LIFT.minZ);
  box(SIDE_DOOR[1] - SIDE_DOOR[0], WALL_H - 2.2, 0.2, wallMat, LIFT_CENTER, 2.2, LIFT.minZ, { cast: false });
  solid(LIFT.minX, SIDE_DOOR[0], LIFT.minZ - 0.1, LIFT.minZ + 0.1);
  solid(SIDE_DOOR[1], LIFT.maxX, LIFT.minZ - 0.1, LIFT.minZ + 0.1);
  g = floor;
  // The game room's east wall (the sofa's), the wall at the corridor's end, the game room's south
  // wall (the conference room is behind it). The game room is open to the corridor between.
  const sofaCorner = deskWing.bounds(GLASS_ROOMS[0]);
  wall('z', sofaCorner.minZ, CORRIDOR.minZ, sofaCorner.minX);
  solid(sofaCorner.minX - 0.1, sofaCorner.minX + 0.1, sofaCorner.minZ, CORRIDOR.minZ);
  // Daylight from the glazed room opposite lifts the paint at the corridor turn.
  const closetPaint=wallMat.clone();
  closetPaint.emissive.set('#88857e');
  wall('x', GAME.maxX, CORRIDOR.maxX, CORRIDOR.minZ,{material:closetPaint});
  wall('x', GAME.minX, CONF_GLASS.n, GAME.maxZ);
  // Closet doors down the corridor's east side (on the lift lobby's wall).
  // The white pair in the 0:20 frame shares one lever at the meeting
  // edge. Three exposed hinges run down each outside stile.
  const closetFace=RECEPTION.maxX-.112;
  const reflection=finishMap(new URL('./textures/office-corridor-reflection.webp',import.meta.url).href);
  reflection.mapping=THREE.EquirectangularReflectionMapping;
  closetPair(g,closetFace,5.42,reflection);
  const prints=arena.props.find(prop=>prop.file==='corridor_film_prints.glb');
  prints?.obj.traverse(mesh=>{
    if(!mesh.isMesh)return;
    mesh.material.envMap=reflection;
    mesh.material.envMapIntensity=1.15;
    mesh.material.emissiveMap=mesh.material.map;
    mesh.material.emissive.set('#646362');
    reflectOfficeStrips(mesh.material);
  });
  // The filmed bin has the same bowed steel front and flat lid as the
  // kitchen bins. Give this copy the reflection from the corridor turn.
  const template=arena.props.find(prop=>prop.file==='kitchen_pedal_bin.glb');
  if(template){
    const bin=template.obj.clone(true);
    bin.name='Office corridor pedal bin';
    bin.rotation.y=-Math.PI/2;
    bin.position.set(CORRIDOR.maxX-.28,0,CORRIDOR.minZ+.29);
    // In the corridor frame the steel skirt reaches almost to the floor.
    // Reduce the base and pedal height together on the corridor copy.
    bin.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const steel=mesh.material.name==='steel';
      mesh.geometry=mesh.geometry.clone();
      const positions=mesh.geometry.getAttribute('position');
      for(let i=0;i<positions.count;i++){
        const y=positions.getY(i);
        if(y<.045)positions.setY(i,y*.42);
      }
      mesh.geometry.computeBoundingBox();
      mesh.geometry.computeBoundingSphere();
      if(!steel)return;
      mesh.material=mesh.material.clone();
      mesh.material.color.set('#b8c2d0');
      mesh.material.envMap=reflection;
      mesh.material.envMapIntensity=1.5;
      mesh.material.metalness=.94;
      mesh.material.roughness=.18;
    });
    g.add(bin);
    solid(bin.position.x-.165,bin.position.x+.165,bin.position.z-.181,bin.position.z+.181,'bin');
  }
  // The corridor shares a short closet wall with reception. Its open end faces the glass room.
  wall('z', CORRIDOR.minZ, CLOSET_WALL_END, RECEPTION.maxX,{material:closetPaint});
  solid(RECEPTION.maxX - 0.1, RECEPTION.maxX + 0.1, CORRIDOR.minZ, CLOSET_WALL_END);
  // The reception desk backs onto the entrance wall, east of the oak doors.
  wall('x', FRONT_ROOM.minX, FRONT_ROOM.maxX, FRONT_ROOM.minZ);
  g = lifts;
  wall('x', LIFT.minX, FRONT_DOOR[0], LIFT.maxZ);
  wall('x', FRONT_DOOR[1], LIFT.maxX, LIFT.maxZ);
  box(2 * LEAF_WIDTH, WALL_H - 2.3, 0.2, wallMat, LIFT_CENTER, 2.3, LIFT.maxZ, { cast: false });
  // The conference room's south wall: solid behind the Latent Space, glass onto reception.
  g = floor;
  wall('x', CONF.minX, LATENT.maxX, CONF.maxZ);
  const oakDoor = mat(0xc9a171, { roughness: 0.55, emissive: 0x493b28 });
  const doorGlass = new THREE.MeshStandardMaterial({ color: 0xd8e8ee, transparent: true, opacity: 0.3, roughness: 0.05, depthWrite: false });
  const exitFace = exitSignMaterial();
  const vestibuleCeiling=LIFT.ceil-.29;
  g = lifts;
  for (const z of [LIFT.minZ, LIFT.maxZ]) {
    if(z===LIFT.maxZ){
      const sign=officeExitBlade();sign.position.set(LIFT_CENTER,vestibuleCeiling,z-.47);g.add(sign);
      continue;
    }
    box(0.34, 0.18, 0.24, mat(0xf1f0eb), LIFT_CENTER, 2.37, z, { cast: false });
    for (const side of [-1, 1]) {
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.31, 0.155), exitFace);
      sign.position.set(LIFT_CENTER, 2.46, z + side * 0.121);
      sign.rotation.y = side === 1 ? 0 : Math.PI;
      g.add(sign);
    }
  }
  const leafGrain=finishMap(new URL('./textures/office-oak-veneer.webp',import.meta.url).href);
  const entranceOak=mat(0xffebc7,{map:leafGrain,roughness:.50,emissive:0x756448,emissiveMap:leafGrain,emissiveIntensity:.35});
  const entranceHinges = [];
  for (const side of [-1, 1]) {
    const hinge = new THREE.Group();
    hinge.name = 'Comfy entrance hinge';
    hinge.position.set(LIFT_CENTER + side * LEAF_WIDTH, 0, LIFT.maxZ);
    g.add(hinge);
    hinge.add(officeEntranceLeaf(side,LEAF_WIDTH,entranceOak,doorGlass));
    if (side === 1) comfySign(hinge, -LEAF_WIDTH / 2, 1.54, 0);
    entranceHinges.push({ hinge, side });
  }
  door(g, oakDoor, doorGlass, SIDE_DOOR[0] + 0.05, LIFT.minZ + 0.1 + (SIDE_DOOR[1] - SIDE_DOOR[0]) / 2 - 0.05, 2.2, SIDE_DOOR[1] - SIDE_DOOR[0] - 0.1, 'z');
  // The return door stands open beside its jamb.
  solid(SIDE_DOOR[0] + 0.02, SIDE_DOOR[0] + 0.08, LIFT.minZ + 0.1, LIFT.minZ + SIDE_DOOR[1] - SIDE_DOOR[0]);

  g = floor;
  // ---- glass rooms
  const alu = mat(0xb7bcc2, { roughness: 0.35, metalness: 0.7 });
  const mGlass = new THREE.MeshStandardMaterial({ color: 0xd8e8ee, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  const glassWall = (w, d, x, z, h = DROP_CEIL) => {
    const p = box(w, h, d, mGlass, x, 0, z, { cast: false });
    p.renderOrder = 2;
    box(w + 0.02, 0.05, d + 0.02, alu, x, h - 0.05, z, { cast: false });
    box(w + 0.02, 0.05, d + 0.02, alu, x, 0, z, { cast: false });
  };
  // Each meeting room opens west onto the same continuous desk aisle.
  const officePane = (x0, x1, z0, z1) => {
    glassWall(Math.max(0.04, x1 - x0), Math.max(0.04, z1 - z0), (x0 + x1) / 2, (z0 + z1) / 2);
    solid(x0 - 0.025, x1 + 0.025, z0 - 0.025, z1 + 0.025, 'glass');
  };
  g = wing;
  for (const room of GLASS_ROOMS) {
    const doorEnd = room.minZ + 1.38;
    officePane(room.minX, room.minX, room.minZ, room.minZ + 0.34);
    officePane(room.minX, room.minX, doorEnd, room.maxZ);
    // Frameless leaf held open inside the room, with a vertical pull on the aisle side.
    officePane(room.minX, room.minX + 0.98, doorEnd, doorEnd);
    box(0.025, 0.60, 0.045, alu, room.minX + 0.84, 0.93, doorEnd - 0.045, { cast: false });
    for (const z of [room.minZ + 0.34, doorEnd, room.maxZ]) {
      box(0.065, DROP_CEIL, 0.05, alu, room.minX, 0, z, { cast: false });
    }
  }
  // The meeting rooms and the core provide the kitchen's two backing walls.
  // Its other edges open directly onto the long desks and the return lounge.
  const partition = (axis, start, end, at) => {
    wall(axis, start, end, at);
    if (axis === 'x') solid(start, end, at - 0.1, at + 0.1);
    else solid(at - 0.1, at + 0.1, start, end);
  };
  // Each private office shares one full-height wall with its neighbor toward ping-pong.
  for (const room of SINGLE_OFFICES) partition('x', room.minX, room.maxX, room.maxZ);
  const lastMeeting = GLASS_ROOMS.at(-1);
  partition('z', lastMeeting.minZ, GLASS_ROOMS[0].maxZ, lastMeeting.maxX);
  partition('x', KITCHEN.minX, KITCHEN.maxX, KITCHEN.maxZ);
  // The closet is enclosed behind the fridge wall. Its flush door faces the kitchen.
  const closetBack = KITCHEN.maxZ + 2.15;
  partition('z', KITCHEN.maxZ, closetBack, KITCHEN.maxX);
  partition('x', lastMeeting.maxX, KITCHEN.maxX, closetBack);
  const closetX = (lastMeeting.maxX + KITCHEN.maxX) / 2;
  box(0.89, 2.13, 0.042, mat(0xe9e6df), closetX, 0, KITCHEN.maxZ - 0.116);
  box(0.13, 0.025, 0.055, alu, closetX + 0.28, 1.02, KITCHEN.maxZ - 0.153);
  partition('z', KITCHEN.minZ, KITCHEN.maxZ, KITCHEN.maxX);
  partition('x', RETURN_MEETING.minX, RETURN_SPACE.maxX, RETURN_SPACE.maxZ);
  partition('z', RETURN_SPACE.minZ, RETURN_SPACE.maxZ, RETURN_SPACE.minX);
  for (const room of [RETURN_MEETING, RETURN_SPACE]) {
    const z = room.minZ;
    officePane(room.minX + 1.25, room.maxX, z, z);
    box(0.055, DROP_CEIL, 0.05, alu, room.minX + 1.25, 0, z, { cast: false });
  }
  g = floor;
  // The small office has a solid wall toward the table and a glazed doorway on the aisle.
  const endRoom = END_MEETING;
  const endDoor = endRoom.minZ + 0.58;
  partition('x', endRoom.minX, endRoom.maxX, endRoom.maxZ);
  officePane(endRoom.maxX, endRoom.maxX, endRoom.minZ, endDoor);
  officePane(endRoom.maxX, endRoom.maxX, endDoor + 1.05, endRoom.maxZ);

  // The conference room south of the game room: its glass front onto the corridor runs on a slant,
  // with a bulkhead over it; a wooden slat ceiling and a poster inside.
  {
    const dx = CONF_GLASS.s - CONF_GLASS.n;
    const dz = CONF.maxZ - CONF.minZ;
    const len = Math.hypot(dx, dz);
    const slant = new THREE.Group();
    slant.position.set((CONF_GLASS.n + CONF_GLASS.s) / 2, 0, (CONF.minZ + CONF.maxZ) / 2);
    slant.rotation.y = Math.atan2(dx, dz);
    g.add(slant);
    // Baked in the modeled corridor, between the closet and the glass.
    const corridor = new RoomReflectionProbe(new URL('./textures/conference-corridor-reflection.webp',import.meta.url).href,{
      origin:[0,0],axis:[1,0],min:[2.14,0,3.4],max:[4.5,OPEN_CEIL,10.6],capture:[3.26,1.37,7.75]
    });
    const conferenceGlass=mGlass.clone();
    conferenceGlass.color.set('#cbd4c9');
    conferenceGlass.opacity=.28;
    corridor.apply(conferenceGlass,{strength:.88,blur:.85,normalWeight:.56});
    const pane = box(0.026, 2.7, len, conferenceGlass, 0, 0, 0, { cast: false, parent: slant });
    pane.renderOrder = 2;
    const leafEdge=len/2-1.2;
    box(.06,.05,len,alu,0,2.65,0,{cast:false,parent:slant});
    // A shoe secures the fixed pane. The pivoting leaf clears the oak at its foot.
    box(.06,.05,len-1.2,alu,0,0,-.60,{cast:false,parent:slant});
    box(.007,2.61,.009,alu,0,.033,leafEdge,{cast:false,parent:slant});
    fitConferencePulls(slant,leafEdge,reflection);
    box(0.2, WALL_H - 2.7, len, wallMat, 0, 2.7, 0, { cast: false, parent: slant });
    for (let i = 0; i < 8; i++) {
      const z0 = CONF.minZ + (dz * i) / 8;
      const x0 = CONF_GLASS.n + (dx * (i + 0.5)) / 8;
      solid(x0 - 0.12, x0 + 0.06, z0, z0 + dz / 8, 'glass');
    }
    const oak = mat(0xa0723f, { roughness: 0.7 });
    for (let x = CONF.minX + 0.35; x < CONF_GLASS.s - 0.05; x += 0.16) box(0.05, 0.08, dz - 0.2, oak, x, 2.85, (CONF.minZ + CONF.maxZ) / 2, { cast: false });
    plane(CONF_GLASS.s - CONF.minX, dz, mat(0x2a2522, { roughness: 1, side: THREE.DoubleSide }), (CONF.minX + CONF_GLASS.s) / 2, 3.0, (CONF.minZ + CONF.maxZ) / 2, true);
    // Immediately to the right of the rose print at 0:17 there is daylight
    // below a partly lowered solar shade. Estimate its 38 cm drop against
    // the case above the glass. The outside facade shows through the weave.
    const bayCenter=7.5,shadeWidth=3-PIER.w-.045;
    const fabric=rollerScreenMaterial();
    fabric.opacity=.54;
    fabric.color.set('#aaa69c');
    const roller=new THREE.Mesh(new THREE.PlaneGeometry(shadeWidth,.38),fabric);
    roller.rotation.y=Math.PI/2;
    roller.position.set(CONF.minX+.116,2.63-.19,bayCenter);
    roller.renderOrder=1;
    roller.name='Conference west solar shade';
    g.add(roller);
    box(.020,.015,shadeWidth,shade,CONF.minX+.117,2.242,bayCenter,{cast:false});
    // The rose print is on the white pier between two west windows.
    const art=finishMap(new URL('./textures/conference-pier-print.webp',import.meta.url).href);
    const print=new THREE.Mesh(new THREE.PlaneGeometry(.54,.86),mat(0xffffff,{map:art,roughness:.81}));
    print.rotation.y=Math.PI/2;
    print.position.set(CONF.minX+PIER.d-.016,1.73,9);
    print.receiveShadow=true;g.add(print);
  }
  // The conference room's glass onto reception, east of its solid west end.
  glassWall(CONF_GLASS.s - LATENT.maxX, 0.04, (LATENT.maxX + CONF_GLASS.s) / 2, CONF.maxZ, 2.7);
  box(CONF_GLASS.s - LATENT.maxX, WALL_H - 2.7, 0.2, wallMat, (LATENT.maxX + CONF_GLASS.s) / 2, 2.7, CONF.maxZ, { cast: false });
  solid(LATENT.maxX, CONF_GLASS.s, CONF.maxZ - 0.05, CONF.maxZ + 0.05, 'glass');
  // The Latent Space: a white wall by the window, then glass and its door, glass on its east side,
  // a solid back wall (open floor between it and the conference room).
  {
    const L = LATENT;
    box(L.maxX - L.minX, WALL_H, 0.12, wallMat, (L.minX + L.maxX) / 2, 0, L.minZ);
    solid(L.minX, L.maxX, L.minZ - 0.06, L.minZ + 0.06, 'wall');
    const wallEnd = L.door[0] - 0.3;
    box(wallEnd - L.minX, WALL_H, 0.12, wallMat, (L.minX + wallEnd) / 2, 0, L.maxZ);
    glassWall(L.door[0] - wallEnd, 0.04, (wallEnd + L.door[0]) / 2, L.maxZ, 2.7);
    glassWall(L.maxX - L.door[1], 0.04, (L.door[1] + L.maxX) / 2, L.maxZ, 2.7);
    door(g, alu, mGlass, (L.door[0] + L.door[1]) / 2, L.maxZ, 2.7, L.door[1] - L.door[0], 'x');
    glassWall(0.04, L.maxZ - L.minZ, L.maxX, (L.minZ + L.maxZ) / 2, 2.7);
    box(L.maxX - L.minX, WALL_H - 2.7, L.maxZ - L.minZ, wallMat, (L.minX + L.maxX) / 2, 2.7, (L.minZ + L.maxZ) / 2, { cast: false });
    roomLabel(g, 'The Latent Space', L.door[1] + 0.25, 1.5, L.maxZ + 0.03, 0);
    solid(L.minX, L.maxX, L.maxZ - 0.06, L.maxZ + 0.06, 'glass');
    solid(L.maxX - 0.05, L.maxX + 0.05, L.minZ, L.maxZ, 'glass');
  }
  // Pixel and VAE, across reception's south side: Pixel's glass front (a ramen print inside), VAE's
  // dark glass doors behind the desk.
  {
    const [p0, p1] = SOUTH.pixel;
    const z = SOUTH.minZ;
    box(p0 - RECEPTION.minX, WALL_H, 0.2, wallMat, (RECEPTION.minX + p0) / 2, 0, z); // behind the sofa
    glassWall(p1 - p0, 0.04, (p0 + p1) / 2, z, 2.7);
    box(0.06, 2.7, 0.05, alu, p0 + 1.0, 0, z, { cast: false }); // the door's edge
    box(p1 - p0, WALL_H - 2.7, 0.2, wallMat, (p0 + p1) / 2, 2.7, z, { cast: false });
    roomLabel(g, 'Pixel', p0 + 1.25, 1.5, z - 0.04, Math.PI, true);
    box(0.2, WALL_H, SOUTH.maxZ - z, wallMat, p1, 0, (z + SOUTH.maxZ) / 2); // Pixel | VAE
    box(0.2, WALL_H, SOUTH.maxZ - z, wallMat, p0, 0, (z + SOUTH.maxZ) / 2); // behind the sofa | Pixel
    const smoke = new THREE.MeshStandardMaterial({ color: 0x1c2026, transparent: true, opacity: 0.82, roughness: 0.1, metalness: 0.2 });
    const vaeW = RECEPTION.maxX - p1;
    box(0.4, WALL_H, 0.2, wallMat, p1 + 0.2, 0, z);
    box(vaeW - 0.6, 2.5, 0.04, smoke, p1 + 0.4 + (vaeW - 0.6) / 2, 0, z, { cast: false });
    box(vaeW - 0.6, WALL_H - 2.5, 0.2, wallMat, p1 + 0.4 + (vaeW - 0.6) / 2, 2.5, z, { cast: false });
    box(0.2, WALL_H, 0.2, wallMat, RECEPTION.maxX - 0.1, 0, z);
    for (const x of [p1 + 1.0, p1 + 1.5]) box(0.03, 1.2, 0.03, alu, x, 0.5, z - 0.04, { cast: false }); // long pulls
    roomLabel(g, 'VAE', p1 + 0.22, 1.5, z - 0.11, Math.PI, true);
    // Inside Pixel: a round table and the ramen print on its back wall; inside VAE, a lit screen.
    box(1.1, 0.74, 1.1, mat(0xc9a679, { roughness: 0.6 }), (p0 + p1) / 2, 0, (z + SOUTH.maxZ) / 2);
    box(0.9, 0.65, 0.02, mat(0xd89b5a, { roughness: 0.8, emissive: 0x3a2510 }), (p0 + p1) / 2 + 0.6, 1.2, SOUTH.maxZ - 0.15, { cast: false });
    box(1.3, 0.75, 0.04, new THREE.MeshBasicMaterial({ color: 0x7d63d8 }), p1 + vaeW / 2, 1.1, SOUTH.maxZ - 0.2, { cast: false });
    solid(RECEPTION.minX, RECEPTION.maxX, z - 0.1, z + 0.1, 'south_rooms');
  }

  // ---- the lift lobby's elevators (the real one is Elevator.js's, in the east wall at z 0 … 1.1)
  const steel = mat(0xc3bcb1, { metalness: 0.22, roughness: 0.37, emissive: 0x736f68 });
  const doorSteel = mat(0xbcb8b1, { metalness: 0.18, roughness: 0.43, emissive: 0x686662 });
  // Baked from six game views at eye height between the banks. Both
  // metals share the texture; the recessed leaves have the softer finish.
  const bankProbe=new RoomReflectionProbe(new URL('./textures/office-landing-steel.webp',import.meta.url).href,{
    origin:[14.6,0],axis:[0,1],min:[LIFT.minX,0,LIFT.minZ],
    max:[LIFT.maxX,LIFT.ceil,LIFT.maxZ],capture:[LIFT_CENTER,1.42,-1.85],
  });
  bankProbe.apply(steel,{strength:.80,blur:1.8,normalWeight:.56});
  bankProbe.apply(doorSteel,{strength:.64,blur:2.8,normalWeight:.48});
  const hallPanel = mat(0xf4f2ec, { roughness: 0.28, emissive: 0x98968e });
  g = lifts;
  wall('z', LIFT.minZ, LIFT.maxZ, LIFT.minX - 0.1);
  // IMG_0220, 0:00 and 1:18. The ivory facing returns above each bank.
  // Estimated .13 m recess on closed bays. The working bay has its own
  // deep jamb and its indicator and call plate sit proud of a thinner facing.
  for (const [wallX, inward] of [[LIFT.minX, 1], [LIFT.maxX, -1]]) {
    const panel = (from, to, y, height, depth) =>
      box(depth, height, to-from, hallPanel, wallX+inward*depth/2, y, (from+to)/2);
    let start = LIFT.minZ;
    for (const center of LIFT_DOORS.west) {
      const live = inward < 0 && !LIFT_DOORS.east.includes(center);
      const half = live ? .612 : .568;
      const head = live ? 2.282 : 2.218;
      const end = center-half;
      if (live) {
        // Step back through the panel joint ahead of the working controls.
        const joint = (start+end)/2;
        panel(start,joint,0,LIFT.ceil,.155);
        panel(joint,end,0,LIFT.ceil,.008);
      } else {
        panel(start,end,0,LIFT.ceil,.155);
        liftDoor(g,steel,doorSteel,wallX,center,inward);
      }
      panel(end,center+half,head,LIFT.ceil-head,live ? .008 : .155);
      start = center+half;
    }
    panel(start,LIFT.maxZ,0,LIFT.ceil,inward < 0 ? .008 : .155);
  }
  // A lower, flat ceiling with downlights.
  plane(LIFT.maxX - LIFT.minX, LIFT.maxZ - LIFT.minZ, mat(0xf4f3f0, { roughness: 0.9, side: THREE.DoubleSide, emissive: 0xb4b1ab }), (LIFT.minX + LIFT.maxX) / 2, LIFT.ceil, (LIFT.minZ + LIFT.maxZ) / 2, true);
  const soffit = mat(0xf5f3ec, { emissive: 0x8a857d });
  const cove = new THREE.MeshBasicMaterial({ color: 0xfff6e5 });
  const downlightGeo = new THREE.CircleGeometry(0.045, 12);
  const length = LIFT.maxZ - LIFT.minZ;
  for (const side of [-1, 1]) {
    const x = LIFT_CENTER + side * 1.10;
    box(0.70, 0.13, length, soffit, x, LIFT.ceil - 0.13, LIFT.minZ + length / 2, { cast: false });
    box(0.04, 0.025, length, cove, x - side * 0.36, LIFT.ceil - 0.078, LIFT.minZ + length / 2, { cast: false });
    for (let z = LIFT.minZ + 1; z < LIFT.maxZ; z += 1.6) {
      const lamp = new THREE.Mesh(downlightGeo, cove);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(x, LIFT.ceil - 0.132, z);
      g.add(lamp);
    }
  }
  // The paired return grilles face the bank above the front vestibule.
  const bulkheadZ=LIFT.maxZ-1.40;
  box(1.52,.35,.35,soffit,LIFT_CENTER,LIFT.ceil-.35,bulkheadZ,{cast:false});
  const airReturn=landingAirReturn();
  airReturn.position.set(LIFT_CENTER,LIFT.ceil-.17,bulkheadZ-.177);
  g.add(airReturn);
  // At 0:02 the sign is suspended from a lower tiled vestibule ceiling.
  // Two crossed seams meet above the doors beyond the transverse header.
  const vestibuleStart=bulkheadZ+.17, vestibuleDepth=LIFT.maxZ-vestibuleStart;
  // At 0:02 the oak pair sits at the back of a short, narrower vestibule.
  // Estimate the returns from the exposed wall beside each .87 m leaf.
  const returnWidth=.40, returnStart=bulkheadZ-.175, returnLength=LIFT.maxZ-returnStart;
  const baseTrim=mat(0xcac7bd,{roughness:.53,emissive:0x66645e});
  for(const sign of [-1,1]){
    const wallEdge=sign<0 ? LIFT.minX : LIFT.maxX;
    const x=wallEdge-sign*returnWidth/2, z=returnStart+returnLength/2;
    box(returnWidth,vestibuleCeiling,returnLength,hallPanel,x,0,z);
    box(returnWidth+.008,.073,returnLength+.012,baseTrim,x,0,z-.006,{cast:false});
    solid(x-returnWidth/2,x+returnWidth/2,returnStart,LIFT.maxZ,'office vestibule return');
  }
  // Small red fitting and adjacent dark plate on the right-hand return.
  // The video establishes their silhouettes; the lettering is unresolved.
  const station=mat(0x8e323a,{roughness:.39,emissive:0x552127});
  const inset=mat(0x37342f,{roughness:.45,emissive:0x29241e});
  const stationX=LIFT.minX+.224;
  box(.088,.115,.027,station,stationX,1.054,returnStart-.014);
  box(.066,.024,.014,inset,stationX,1.102,returnStart-.031,{cast:false});
  box(.058,.009,.012,hallPanel,stationX,1.135,returnStart-.032,{cast:false});
  box(.048,.081,.009,inset,stationX+.11,1.068,returnStart-.006,{cast:false});
  const grid=mat(0xcdccc5,{emissive:0x8c8982});
  box(LIFT.maxX-LIFT.minX,.03,vestibuleDepth,grid,LIFT_CENTER,vestibuleCeiling,vestibuleStart+vestibuleDepth/2,{cast:false});
  const panelWidth=(LIFT.maxX-LIFT.minX)/3,panelDepth=vestibuleDepth/2;
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)
    box(panelWidth-.008,.012,panelDepth-.008,soffit,LIFT.minX+(i+.5)*panelWidth,
      vestibuleCeiling-.008,vestibuleStart+(j+.5)*panelDepth,{cast:false});



  g = floor;
  // ---- ceilings (from the office photos)
  // Game room, corridor, reception and conference room: exposed, the deck and ducts painted
  // white, linear lights hanging under it.
  const sprayTex = sprayTexture(.67);
  const whiteDeck = new THREE.MeshStandardMaterial({ color: 0xf6f5f2, map: sprayTex, bumpMap: sprayTex, bumpScale: .028, emissive: 0xd6d4cf, emissiveMap: sprayTex, roughness: 1, side: THREE.DoubleSide });
  whiteDeck.map.repeat.set(9, 8);
  plane(RECEPTION.maxX - GAME.minX, CONF.maxZ - GAME.minZ, whiteDeck, (GAME.minX + RECEPTION.maxX) / 2, OPEN_CEIL, (GAME.minZ + CONF.maxZ) / 2, true);
  plane(RECEPTION.maxX - RECEPTION.minX, SOUTH.maxZ - CONF.maxZ, whiteDeck, (RECEPTION.minX + RECEPTION.maxX) / 2, OPEN_CEIL, (CONF.maxZ + SOUTH.maxZ) / 2, true);
  plane(FRONT_ROOM.maxX - FRONT_ROOM.minX, FRONT_ROOM.maxZ - FRONT_ROOM.minZ, whiteDeck,
    (FRONT_ROOM.minX + FRONT_ROOM.maxX) / 2, OPEN_CEIL, (FRONT_ROOM.minZ + FRONT_ROOM.maxZ) / 2, true);
  const duct = mat(0xf2f1ee, { roughness: 0.55, metalness: 0.1 });
  for (const [x0, x1, z] of [[GAME.minX, RECEPTION.maxX, -4.6], [GAME.minX, GAME.maxX, 3.8], [RECEPTION.minX, FRONT_ROOM.maxX, 12.6]]) {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, x1 - x0, 18), duct);
    d.rotation.z = Math.PI / 2;
    d.position.set((x0 + x1) / 2, OPEN_CEIL - 0.3, z);
    g.add(d);
  }
  addClosetConduits(g,RECEPTION.maxX,OPEN_CEIL);
  // The linear lights: white bars on thin cables, one run per GAME_LIGHTS x, and two in reception.
  const bar = new THREE.MeshBasicMaterial({ color: 0xfffbf2 });
  const housing = mat(0xf0efec, { roughness: 0.5 });
  const cable = mat(0x444444);
  const linear = (x, z0, z1) => {
    const len = z1 - z0;
    box(0.07, 0.05, len, housing, x, GAME_LIGHTS.y + 0.01, (z0 + z1) / 2, { cast: false });
    box(0.05, 0.012, len - 0.02, bar, x, GAME_LIGHTS.y, (z0 + z1) / 2, { cast: false });
    for (const z of [z0 + 0.2, z1 - 0.2]) box(0.006, OPEN_CEIL - GAME_LIGHTS.y - 0.06, 0.006, cable, x, GAME_LIGHTS.y + 0.06, z, { cast: false });
  };
  for (const x of GAME_LIGHTS.x) linear(x, -5.4, 4.6);
  linear(4.95, 5.4, 11.6);
  linear(7.25, 5.6, 12.5);
  // Sprinklers on the exposed ceiling.
  const chrome = mat(0xd8dadc, { roughness: 0.25, metalness: 0.9 });
  const white = mat(0xf4f3f0, { roughness: 0.6 });
  const sprinklerGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.012, 14);
  const stemGeo = new THREE.CylinderGeometry(0.01, 0.012, 0.05, 8);
  const sprinkler = (x, y, z) => {
    const rose = new THREE.Mesh(sprinklerGeo, chrome);
    rose.position.set(x, y - 0.008, z);
    const stem = new THREE.Mesh(stemGeo, chrome);
    stem.position.set(x, y - 0.04, z);
    g.add(rose, stem);
  };
  for (let x = GAME.minX + 1.2; x < GAME.maxX; x += 3) for (let z = GAME.minZ + 1.5; z < GAME.maxZ; z += 3) sprinkler(x, OPEN_CEIL - 0.45, z);

  // Desks, lounge, meeting rooms: a drop ceiling of 2'x2' acoustic tiles (speckled and fissured)
  // in a white T-bar grid, 2'x4' troffer lights, sprinkler heads, smoke detectors and return-air
  // grilles. Lights point down, so the tiles get a little glow of their own (bounce light).
  const tileMap = acousticTileTexture();
  const tiles = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tileMap, bumpMap: tileMap, bumpScale: 1.2, emissive: 0x8a8781, emissiveMap: tileMap, roughness: 1, side: THREE.DoubleSide });
  finish(TURN, tiles, 0.6, DROP_CEIL, true);
  g = wing;
  for (const area of carpetAreas) finish(area, tiles, 0.6, DROP_CEIL, true);
  const panel = new THREE.MeshBasicMaterial({ map: trofferTexture() });
  const troffer = (x, z, w, d) => {
    plane(w, d, panel, x, DROP_CEIL - 0.006, z, true);
  };
  for (const area of carpetAreas) {
    for (let x = area.minX + 1.4; x < area.maxX - 0.45; x += 3) {
      for (let z = area.minZ + 0.9; z < area.maxZ - 0.65; z += 2.8) {
        // In the desk views at 0:38 and 0:43 each diffuser fills one tile.
        if (DESK_AREAS.includes(area)) {
          const center = value => (Math.floor(value / .6) + .5) * .6;
          troffer(center(x), center(z), .60, .60);
        } else troffer(x, z, .60, 1.20);
      }
    }
  }
  g = floor;
  troffer((endRoom.minX + endRoom.maxX) / 2, (endRoom.minZ + endRoom.maxZ) / 2, 0.6, 1.2);
  troffer((endRoom.minX + endRoom.maxX) / 2, (endRoom.maxZ + TURN.maxZ) / 2, 0.6, 1.2);
  troffer(1.25, -11.65, 0.6, 1.2);
  troffer(1.25, -8.35, 0.6, 1.2);
  g = wing;
  // The 1:01 view along the dining table shows small recessed lights one tile
  // in from the kitchen edge. The aperture and spacing are photo estimates.
  const downlight = recessedSquareLight();
  const lightBays = [-24.9, -21.9, -18.9];
  const aisleLamps = new THREE.InstancedMesh(downlight.geometry, downlight.material, lightBays.length);
  for (const [i, z] of lightBays.entries())
    aisleLamps.setMatrixAt(i, new THREE.Matrix4().makeTranslation(-8.7, DROP_CEIL, z));
  aisleLamps.name = 'Recessed lights beside the dining aisle';
  wing.add(aisleLamps);
  sprinkler(-8.7, DROP_CEIL, -23.7);
  const grille = new THREE.MeshStandardMaterial({ map: grilleTexture(), roughness: 0.8, side: THREE.DoubleSide });
  for (const [x,z] of COLUMNS) {
    sprinkler(x + 0.65, DROP_CEIL, z);
    plane(0.6, 0.6, grille, x + 1.6, DROP_CEIL - 0.004, z, true);
  }
  const detGeo = new THREE.CylinderGeometry(0.065, 0.07, 0.035, 20);
  for (const [x, z] of [[-3.8, -11.4], [-4, -16], [-4, -23], [3, -30]]) {
    const det = new THREE.Mesh(detGeo, white);
    det.position.set(x, (x > LIFT.minX && z > LIFT.minZ ? LIFT.ceil : DROP_CEIL) - 0.02, z);
    g.add(det);
  }

  // Kitchen: exposed ceiling, the deck sprayed with grey-white fireproofing, white round ducts,
  // a run of pipes and a cable tray (the pendants come from the layout).
  // (Lit from below by bounce light the renderer doesn't model, so it glows a little itself.)
  const kTex = sprayTexture(.78);
  const spray = new THREE.MeshStandardMaterial({ map: kTex, emissive: 0xa4a198, emissiveMap: kTex, roughness: 1, side: THREE.DoubleSide });
  spray.bumpMap = spray.map;
  spray.bumpScale = .003;
  finish(KITCHEN, spray, .68, KITCHEN_CEIL, true);
  const width = KITCHEN.maxX - KITCHEN.minX;
  const middleX = (KITCHEN.maxX + KITCHEN.minX) / 2;
  const kduct = mat(0xf1efea, { emissive: 0xa8a092, roughness: .78, metalness: .035 });
  for (const z of [KITCHEN.minZ + 0.8, KITCHEN.maxZ - 0.8]) {
    box(width, 0.2, 0.17, spray, middleX, KITCHEN_CEIL - 0.2, z, { cast: false });
    const duct = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.115, width, 16), kduct);
    duct.rotation.z = Math.PI / 2;
    duct.position.set(middleX, KITCHEN_CEIL - 0.22, z + 0.25);
    g.add(duct);
    // Narrow collars wrap the painted round duct. The conduit hangs tight
    // to the deck next to it, as seen above the pendants at 0:50.
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(.019,.019,width,10),kduct);
    conduit.rotation.z=Math.PI/2;
    conduit.position.set(middleX,KITCHEN_CEIL-.085,z+.49);
    g.add(conduit);
    for(const u of [-.34,0,.34]){
      const collar=new THREE.Mesh(new THREE.CylinderGeometry(.122,.122,.028,16),kduct);
      collar.rotation.z=Math.PI/2;
      collar.position.copy(duct.position);collar.position.x+=width*u;
      g.add(collar);
    }
  }
  // Keep the bottom edges inside the kitchen so they meet the tiles edge to edge.
  const sideTrim = .16;
  box(sideTrim, KITCHEN_CEIL - DROP_CEIL, KITCHEN.maxZ - KITCHEN.minZ, wallMat,
    KITCHEN.minX + sideTrim/2, DROP_CEIL, (KITCHEN.minZ + KITCHEN.maxZ) / 2, { cast: false });

  // The return desk ceiling meets the high kitchen deck along this edge.
  // The 0:45 view shows a painted fascia above the lights and the open aisle below.
  const fascia = mat(0xe1d8c7, { emissive: 0xaa9983, roughness: .93 });
  const returnFace = box(width - sideTrim, KITCHEN_CEIL - DROP_CEIL, .08, fascia,
    middleX + sideTrim/2, DROP_CEIL, KITCHEN.minZ + .04, { cast: false });
  returnFace.name = 'Kitchen return soffit';

  // ---- columns (wall planters hang on them)
  for (const [x, z] of COLUMNS) {
    box(0.5, DROP_CEIL, 0.5, wallMat, x, 0, z);
    solid(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 'column');
  }

  const pier=KITCHEN_PIER;
  const pierPaint=wallMat.clone();
  pierPaint.emissive.set('#78766e');
  box(pier.width,KITCHEN_CEIL,pier.depth,pierPaint,pier.x,0,pier.z);
  const display=kitchenPierDisplay();
  display.rotation.y=-Math.PI/2;
  display.position.set(pier.x-pier.width/2,0,pier.z);
  g.add(display);
  const vines=kitchenPlanterVines();
  vines.position.set(pier.x,1.996,pier.z+pier.depth/2+.298);
  g.add(vines);
  const binReflection=finishMap(new URL('./textures/kitchen-bin-reflection.webp',import.meta.url).href);
  binReflection.mapping=THREE.EquirectangularReflectionMapping;
  for(const prop of arena.props){
    if(prop.file!=='kitchen_pedal_bin.glb')continue;
    prop.obj.traverse(mesh=>{
      if(!mesh.isMesh || mesh.material.name!=='steel')return;
      mesh.material.envMap=binReflection;
      mesh.material.metalness=.86;
      mesh.material.roughness=.235;
      mesh.material.envMapIntensity=1.48;
      mesh.material.needsUpdate=true;
    });
  }
  solid(pier.x-pier.width/2,pier.x+pier.width/2,pier.z-pier.depth/2,pier.z+pier.depth/2,'kitchen pier');
  for(const {x,z,width,depth} of KITCHEN_BINS){
    solid(x-width/2,x+width/2,z-depth/2,z+depth/2,'kitchen pedal bin');
  }

  // The lit tree stands beyond the third planter in the walkthrough.
  const treeX=HALL.minX+.58,treeZ=-25.98;
  addOfficeWindowTree(g,treeX,treeZ);
  solid(treeX-.20,treeX+.20,treeZ-.20,treeZ+.20,'window tree stand');

  // Built-in oak cabinets behind the rounded island. Recess the doors above the worktop.
  const veneer=finishMap(new URL('./textures/office-oak-veneer.webp',import.meta.url).href);
  const wood=mat(0xffffff,{map:veneer,roughness:.57,emissive:0x979186,emissiveMap:veneer,emissiveIntensity:.38});
  const toe=mat(0x716558,{roughness:.78});
  const quartz = mat(0xf2eee3, { roughness: 0.35 });
  const brushed = mat(0x9b9990, { roughness: 0.4, metalness: 0.45 });
  const cabinets = new THREE.Group();
  cabinets.position.set(KITCHEN.maxX, 0, KITCHEN.minZ);
  cabinets.rotation.y = -Math.PI / 2;
  g.add(cabinets);
  const cabinetBox = (w, h, d, material, x, y, z, options) =>
    box(w, h, d, material, x, y, z, { ...options, parent: cabinets });
  const cabinetStart = 0.22;
  const cabinetEnd = cabinetStart + 5.14; // fitted run from the return-wing end of the kitchen
  const run = cabinetEnd - cabinetStart;
  const center = (cabinetStart + cabinetEnd) / 2;
  const back = 0.11;
  const sinkX = cabinetStart + 1.8, halfSink = 0.29;
  const leftEdge = cabinetStart - 0.02, rightEdge = cabinetEnd + 0.02;
  cabinetBox(run,.095,.53,toe,center,0,back+.265);
  // Leave a real recess beneath the quartz cutout for the steel bowl.
  for(const [start,end] of [[cabinetStart,sinkX-halfSink],[sinkX+halfSink,cabinetEnd]])
    cabinetBox(end-start,.72,.595,wood,(start+end)/2,.095,back+.296);
  cabinetBox(halfSink*2,.59,.595,wood,sinkX,.095,back+.296);
  for (const [start, end] of [[leftEdge, sinkX - halfSink], [sinkX + halfSink, rightEdge]]) {
    cabinetBox(end - start, 0.055, 0.66, quartz, (start + end) / 2, 0.82, back + 0.32);
  }
  for (const [front, rear] of [[-0.01, 0.16], [0.52, 0.65]]) {
    cabinetBox(2 * halfSink, 0.055, rear - front, quartz, sinkX, 0.82, back + (front + rear) / 2);
  }
  const basin=mat('#b4b5af',{envMap:binReflection,metalness:.78,roughness:.29});
  cabinetBox(2 * halfSink, 0.02, 0.36, basin, sinkX, 0.69, back + 0.34);
  for (const side of [-1, 1]) {
    cabinetBox(0.015, 0.17, 0.36, basin, sinkX + side * halfSink, 0.70, back + 0.34);
    cabinetBox(2 * halfSink, 0.17, 0.015, basin, sinkX, 0.70, back + 0.34 + side * 0.18);
  }
  const strainer=new THREE.Mesh(new THREE.RingGeometry(.024,.041,24),basin);
  strainer.rotation.x=-Math.PI/2;strainer.position.set(sinkX,.711,back+.32);
  cabinets.add(strainer);
  const drain=new THREE.Mesh(new THREE.CircleGeometry(.024,24),toe);
  drain.rotation.copy(strainer.rotation);drain.position.copy(strainer.position);cabinets.add(drain);
  cabinetBox(run, 0.57, 0.045, quartz, center, 0.875, back + 0.025, { cast: false });
  // Small cream tiles and the wash from the strip beneath the uppers in
  // the walkthrough. The baked light shares one surface across the run.
  const field=document.createElement('canvas');field.width=1024;field.height=128;
  const brush=field.getContext('2d');
  const wash=brush.createLinearGradient(0,0,0,128);
  wash.addColorStop(0,'#fff0c8');wash.addColorStop(.16,'#f3e0c6');wash.addColorStop(1,'#c9c4b8');
  brush.fillStyle=wash;brush.fillRect(0,0,1024,128);
  // At 0:46 the long cream courses catch a pale bevel along each bed joint.
  // Vertical joints are faint in the pan. The tile length is estimated.
  const tileWidth=48, tileHeight=128/6;
  for(let row=0;row<6;row++){
    const y=row*tileHeight;
    for(let x=(row%2)*tileWidth/2-tileWidth;x<1024;x+=tileWidth){
      const warmth=.025*(1+Math.sin(x*.87+row*5.29));
      brush.fillStyle='rgba(164,142,106,'+warmth+')';
      brush.fillRect(x+1,y+1,tileWidth-2,tileHeight-1);
      brush.fillStyle='rgba(117,110,93,.12)';brush.fillRect(x,y,.7,tileHeight);
    }
    brush.fillStyle='rgba(125,114,98,.22)';brush.fillRect(0,y,1024,.75);
    brush.fillStyle='rgba(255,247,216,.8)';brush.fillRect(0,y+.8,1024,.96);
  }
  const ceramic=canvasTex(field);
  const backsplash=new THREE.Mesh(new THREE.PlaneGeometry(run,.56),mat(0xffffff,{
    map:ceramic,emissive:0xb4a998,emissiveMap:ceramic,roughness:.39}));
  backsplash.position.set(center,1.155,back+.049);cabinets.add(backsplash);
  const cabinetLabel=mat(0xe2dac7,{emissive:0x686253}), labelHeaders=[mat(0x514d44),mat(0x7d8e74)];
  const panels = 8;
  const step = run / panels;
  for (let i = 0; i < panels; i++) {
    const x = cabinetStart + (i + 0.5) * step;
    // At 0:46 the steel dishwasher sits below the snacks, followed by a
    // bank of drawers and two cupboard doors. Closed oak uppers span the run.
    if(i===4){
      cabinetBox(step-.015,.707,.032,brushed,x,.10,back+.617);
      cabinetBox(step-.022,.072,.010,toe,x,.733,back+.638);
      cabinetBox(step*.48,.018,.054,brushed,x,.737,back+.655);
    }else{
      const count=i===5?4:1,pitch=.72/count;
      for(let j=0;j<count;j++){
        const bottom=.096+j*pitch;
        cabinetBox(step-.012,pitch-.007,.027,wood,x,bottom,back+.617);
        cabinetBox(.145,.016,.037,brushed,x,bottom+pitch-.047,back+.648,{cast:false});
      }
    }
    if(i>=6){
      // Two pale labels below the handles are visible to the right of the
      // snack shelves. Their small print is unresolved in both passes.
      cabinetBox(.151,.060,.002,cabinetLabel,x,.669,back+.632,{cast:false});
      cabinetBox(.151,.010,.002,labelHeaders[i-6],x,.719,back+.634,{cast:false});
    }
    cabinetBox(step-.010,.84,.36,wood,x,1.44,back+.18);
    const edge=x+(i%2===0?1:-1)*(step/2-.064);
    cabinetBox(.014,.131,.029,brushed,edge,1.488,back+.374,{cast:false});
  }
  solid(KITCHEN.maxX - back - 0.65, KITCHEN.maxX - back, KITCHEN.minZ + cabinetStart, KITCHEN.minZ + cabinetEnd, 'cabinets');
  cabinetBox(run, 0.018, 0.04, new THREE.MeshBasicMaterial({ color: 0xfff0c8 }),
    center, 1.43, back + 0.32, { cast: false });
  const faucetPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(sinkX, 0.877, back + 0.115), new THREE.Vector3(sinkX, 1.17, back + 0.12),
    new THREE.Vector3(sinkX, 1.21, back + 0.255), new THREE.Vector3(sinkX, 1.10, back + 0.31),
  ]);
  cabinets.add(new THREE.Mesh(new THREE.TubeGeometry(faucetPath, 14, 0.016, 8, false), brushed));
  const appliance = mat(0x333538, { roughness: 0.42 });
  const smokedGlass = mat(0x1e2122, { roughness: .19, metalness: .20 });
  const ovenX = cabinetStart + .47, brewerX = cabinetStart + .97;
  cabinetBox(.43, .27, .32, appliance, ovenX, .875, back + .31);
  cabinetBox(.33, .205, .009, smokedGlass, ovenX - .034, .906, back + .475);
  cabinetBox(.012, .14, .025, brushed, ovenX + .102, .943, back + .49);
  cabinetBox(.19, .315, .14, appliance, brewerX, .875, back + .21);
  cabinetBox(.21, .055, .28, appliance, brewerX, 1.144, back + .28);
  cabinetBox(.21, .035, .28, appliance, brewerX, .875, back + .28);
  const carafe = new THREE.Mesh(new THREE.LatheGeometry(
    [[.047, 0], [.067, .015], [.069, .063], [.053, .129], [.049, .136]]
      .map(([radius, y]) => new THREE.Vector2(radius, y)), 20), smokedGlass);
  carafe.position.set(brewerX, .911, back + .335);
  cabinets.add(carafe);
  cabinetBox(.015, .081, .019, appliance, brewerX + .079, .954, back + .335);
  for (const y of [.951, 1.027])
    cabinetBox(.037, .012, .019, appliance, brewerX + .067, y, back + .335);
  const dispenser=counterDispenser();
  dispenser.position.set(cabinetStart+1.37,.875,back+.34);
  cabinets.add(dispenser);
  const snacks = counterDisplay(binReflection);
  snacks.position.set(center+.26,.875,back+.40);
  cabinets.add(snacks);
  // The blue hashtag stands on the booth table against a pale blue-violet alcove wall.
  const felt = document.createElement('canvas');
  felt.width = felt.height = 128;
  const fiber = felt.getContext('2d');
  fiber.fillStyle = '#aca9ba';
  fiber.fillRect(0,0,128,128);
  let thread = 931;
  const nextFiber = () => (thread = (Math.imul(thread,1664525)+1013904223) >>> 0) / 4294967296;
  for (let i=0; i<4200; i++) {
    const x = nextFiber()*128, y = nextFiber()*128;
    fiber.strokeStyle = i%3 ? 'rgba(51,48,65,.14)' : 'rgba(231,230,235,.30)';
    fiber.beginPath();
    fiber.moveTo(x,y);
    fiber.lineTo(x+nextFiber()*2.4-1.2,y+.4+nextFiber()*1.7);
    fiber.stroke();
  }
  const weave = canvasTex(felt);
  weave.repeat.set(5,6);
  box(1.88, 2.52, 0.08, mat(0xffffff, { map: weave, emissive: 0x67626a, emissiveMap: weave, roughness: 1 }), BOOTH_X, 0,
    KITCHEN.maxZ - 0.15, { cast: false });
  // The white return behind the left-hand bench ends just before the
  // basket. Its length and position are inferred from the seat in the video.
  const boothSide = BOOTH_X + 1.25, boothEnd = KITCHEN.maxZ - 1.81;
  const wallDepth = KITCHEN.maxZ - .10 - boothEnd;
  box(.105,2.52,wallDepth,wallMat,boothSide,0,boothEnd+wallDepth/2);
  box(.018,.080,wallDepth,baseMat,boothSide-.059,0,boothEnd+wallDepth/2);
  solid(boothSide-.053,boothSide+.053,boothEnd,KITCHEN.maxZ-.10,'booth return');
  const basket = linedBasket();
  const binX = boothSide-.165, binZ = boothEnd+.084;
  basket.position.set(binX,.018,binZ);
  g.add(basket);
  solid(binX-.11,binX+.11,binZ-.11,binZ+.11,'booth wastebasket');
  const deskBasket=windowDeskBasket();
  const basketX=-11.56,basketZ=-14.96;
  deskBasket.position.set(basketX,.018,basketZ);
  g.add(deskBasket);
  solid(basketX-.132,basketX+.132,basketZ-.132,basketZ+.132,'desk wastebasket');

  const signZ=KITCHEN.maxZ-.42;
  boothSign(g, BOOTH_X, signZ);
  const signCenter=wing.localToWorld(new THREE.Vector3(BOOTH_X,1.17,signZ-.081));
  g = floor;
  finishDiningBooths(arena.props.filter(prop=>prop.file==='green_booth.glb'));
  const walnut=finishMap(new URL('./textures/dining-walnut.webp',import.meta.url).href);
  const conferenceTable=arena.props.find(prop=>prop.file==='dining_table_wood_conference.glb');
  if(conferenceTable){
    const grain=finishMap(new URL('./textures/conference-veneer.webp',import.meta.url).href);
    conferenceTable.obj.traverse(mesh=>{
      if(mesh.material?.name==='veneer') fitWalnutTop(mesh,grain,3.14,1.04,.707,.744);
    });
  }
  const dining=arena.props.find(prop=>prop.file==='dining_table_wood_kitchen.glb');
  if(dining){
    // A cross-joint interrupts the streaked walnut top at 1:01. The thin
    // exposed edges have their own horizontal grain in the bottom of the atlas.
    // Baked from the game at the tabletop. Reproject the room onto the finish
    // so the ceiling and booth shift in the varnish as the player walks by.
    const wingOrigin=deskWing.point({x:0,z:0});
    const diningRoom=new RoomReflectionProbe(new URL('./textures/dining-room-reflection.webp',import.meta.url).href,{
      origin:[wingOrigin.x,wingOrigin.z],axis:[0,1],
      min:[HALL.minX,0,KITCHEN.minZ],max:[KITCHEN.maxX,KITCHEN_CEIL,KITCHEN.maxZ],
      capture:[-7.04,.79,-24.50],
    });
    dining.obj.traverse(mesh=>{
      if(!mesh.isMesh || mesh.material.name!=='walnut')return;
      fitWalnutTop(mesh,walnut,1.8,.9,.715,.76);
      const finish=mesh.material;
      finish.vertexColors=false;
      finish.envMap=binReflection;finish.envMapIntensity=.64;
      finish.emissiveMap=walnut;finish.emissive.set('#7b6d5c');
      finish.roughness=.34;
      diningRoom.apply(finish,{strength:.56,blur:1.6,normalWeight:.12});
      reflectBoothLight(finish,signCenter,1.52,.98);
    });
    const supplies=diningSupplies(binReflection);
    supplies.position.copy(dining.obj.position);
    supplies.position.y=new THREE.Box3().setFromObject(dining.obj).max.y;
    supplies.quaternion.copy(dining.obj.quaternion);
    g.add(supplies);
  }
  // Both white tops share the same satin finish. The sign is visible in the
  // one behind the bag at 1:01 and fades as the viewer turns back to the aisle.
  let pedestalFinish;
  for(const prop of arena.props.filter(p=>p.file==='cafe_table_kitchen.glb')){
    prop.obj.traverse(mesh=>{
      if(!mesh.isMesh || mesh.material.name!=='satin')return;
      if(!pedestalFinish){
        pedestalFinish=mesh.material.clone();
        reflectBoothLight(pedestalFinish,signCenter,.94,.64);
      }
      mesh.material=pedestalFinish;
    });
  }
  const island = arena.props.find(prop => prop.file === 'kitchen_island.glb');
  if (island) {
    island.obj.traverse(mesh=>{
      if(!mesh.isMesh || mesh.material.name!=='oakSkin')return;
      const pos=mesh.geometry.attributes.position;
      const uv=new Float32Array(pos.count*2);
      for(let i=0;i<pos.count;i++){
        const x=pos.getX(i),z=pos.getZ(i);
        // Carry the upright grain around the curved ends of the veneer.
        const end=Math.max(-.85,Math.min(.85,x));
        const angle=Math.atan2(x-end,Math.abs(z+.047));
        uv[2*i]=(end+.40*angle)*1.55;
        uv[2*i+1]=pos.getY(i)*.92;
      }
      mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
      mesh.material.map=veneer;mesh.material.emissiveMap=veneer;
      mesh.material.emissive.set('#a8a08d');mesh.material.emissiveIntensity=.40;
      mesh.material.needsUpdate=true;
    });
    const surface = new THREE.Box3().setFromObject(island.obj).max.y;
    const serving=islandSetting();
    serving.quaternion.copy(island.obj.quaternion);
    serving.position.copy(island.obj.position);
    serving.position.y=surface;
    g.add(serving);
  }
  finishDeskChairBacks(arena.props.filter(p=>p.file==='office_chair_mesh.glb'));
  addDesktopDetails(g, arena.props);
  addMonitorDetails(g, arena.props);
  finishReceptionCloth(arena.props, finishMap(new URL('./textures/reception-cloth.webp', import.meta.url).href));
  const pack = officeDaypack();
  pack.rotation.y = -.43;
  pack.position.set(FIRST_DESK_BANK.x - .29,.017,FIRST_DESK_BANK.z + 1.40 * DESK_WIDTH);
  g.add(pack);
  // The white monitor carton sits directly behind the walking pad at the wood/carpet seam.
  const cartonX = FIRST_DESK_BANK.x - 0.23, cartonZ = FIRST_DESK_BANK.z + 2.15 * DESK_WIDTH;
  box(0.67, 0.47, 0.16, mat(0xebe9e3), cartonX, 0, cartonZ);
  const cartonArt = document.createElement('canvas');
  cartonArt.width = 120;
  cartonArt.height = 80;
  const print = cartonArt.getContext('2d');
  print.fillStyle = '#dedcd5';
  print.fillRect(0, 0, 120, 80);
  print.fillStyle = '#292e33';
  print.fillRect(21, 14, 78, 49);
  print.fillRect(57, 63, 6, 6);
  print.fillRect(47, 69, 26, 2);
  const ink = print.createLinearGradient(24, 52, 96, 21);
  for (const [i, color] of ['#e89541', '#d14a63', '#6959b6', '#3268ac'].entries()) ink.addColorStop(i / 3, color);
  print.fillStyle = ink;
  print.fillRect(24, 17, 72, 42);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.64, 0.43), mat(0xffffff, { map: canvasTex(cartonArt) }));
  label.position.set(cartonX, 0.25, cartonZ + 0.081);
  g.add(label);
  solid(cartonX - 0.335, cartonX + 0.335, cartonZ - 0.08, cartonZ + 0.08, 'carton');

  // The loose lead from the screen disappears behind the two back
  // cushions at 0:31. Fit it in the TV's own frame so its anchor follows
  // the bezel if the prop is moved.
  const gameScreen=arena.props.find(prop=>prop.file==='wall_tv.glb')?.obj;
  if(gameScreen){
    const path=new THREE.CatmullRomCurve3([
      [.18,.019,-.012],[.182,-.061,-.014],[.169,-.127,-.021],
      [.173,-.196,-.025],[.139,-.292,-.020],[.153,-.381,-.018],
      [.118,-.477,-.024],[.127,-.585,-.033],[.116,-.693,-.038],
    ].map(coords=>new THREE.Vector3(...coords)));
    const lead=new THREE.Mesh(new THREE.TubeGeometry(path,32,.0038,5,false),
      mat('#45413b',{roughness:.76}));
    gameScreen.add(lead);
  }
  // Reception desk immediately left of the entrance, black cabinet at the window pier ahead.
  const desk = new THREE.Group();
  desk.position.set(8.85, 0, 4.65);
  desk.rotation.y = Math.PI;
  g.add(desk);
  receptionDesk(desk, 0, 0);
  solid(7.9, 9.8, 3.85, 5.63, 'reception_desk');
  solid(7.05, 8.05, FRONT_ROOM.maxZ - 0.63, FRONT_ROOM.maxZ, 'cabinet');

  // The doors rest closed for the view across the lifts and swing into reception on approach.
  function updateDoors(dt, walkers) {
    const near = walkers.some(({ pos }) => {
      const local = liftHall.local(pos);
      return Math.abs(local.x - LIFT_CENTER) < 1.65 && Math.abs(local.z - LIFT.maxZ) < 2.4;
    });
    const opening = near ? Math.PI / 2 : 0;
    for (const { hinge, side } of entranceHinges)
      hinge.rotation.y = THREE.MathUtils.damp(hinge.rotation.y, side * opening, 10, dt);
  }

  // ---- lighting: a few broad fixtures per area, plus one shadow light that follows you
  const lights = [];
  const spot = (x, z, y, color, intensity, distance, angle) => {
    const l = new THREE.SpotLight(color, intensity, distance, angle, 1, 2);
    l.position.set(x, y, z);
    l.target.position.set(x, 0, z);
    g.add(l, l.target);
    if (g !== floor) { floor.attach(l); floor.attach(l.target); }
    lights.push(l);
    return l;
  };
  g = wing;
  // The troffers serve the window banks and their walking aisle.
  for (const z of [-11.85, -15.85, -20.35, -25.20]) {
    spot(-11.4, z, DROP_CEIL - 0.05, 0xfffaf4, 32, 12, 1.35);
  }
  spot(BOOTH_X, KITCHEN.maxZ - 0.75, KITCHEN_CEIL - 0.28, 0x9085ff, 4, 4, 1.15); // booth glow
  spot(-11.8, -32.5, DROP_CEIL - 0.05, 0xffe2bd, 10, 9, 1.3); // lounge
  spot(-0.5, -33.5, DROP_CEIL - 0.1, 0xfff6ea, 12, 14, 1.35); // return desks
  g = floor;
  spot(6.05, 12.4, OPEN_CEIL - 0.4, 0xfff6e7, 12, 9, 1.2); // window seating
  g = wing;
  spot((lastMeeting.minX + lastMeeting.maxX) / 2, (lastMeeting.minZ + lastMeeting.maxZ) / 2, DROP_CEIL - 0.05, 0xfff6ea, 7, 8, 1.3); // meeting rooms
  spot(-10.25, -7.8, DROP_CEIL - 0.05, 0xfffaf5, 23, 8, 1.3); // window desks
  spot(-6.5, -8.2, DROP_CEIL - 0.05, 0xfff6ea, 5, 6, 1.3); // the north-west meeting room
  spot(KITCHEN.minX + 4.0, KITCHEN.minZ + 3.2, KITCHEN_CEIL - 0.1, 0xffe9cc, 14, 13, 1.3); // kitchen + dining
  g = lifts;
  for (const z of [-8, -4.4, -1.0, 2.2]) spot(6.05, z, LIFT.ceil - 0.05, 0xfff3e2, 6, 6, 1.3); // lift lobby
  g = floor;
  for (const [x, z] of [[8.65, 10.45], [6.2, 5.5], [0.4, 11.6]]) spot(x, z, OPEN_CEIL - 0.4, 0xfff3e0, 9, 9, 1.3); // reception
  spot(-0.7, 7.7, OPEN_CEIL - 0.4, 0xfff3e0, 8, 9, 1.3); // conference room
  spot(3.8, 5.6, OPEN_CEIL - 0.4, 0xfff3e0, 5, 7, 1.2); // corridor
  const follow = spot(0, -12, DROP_CEIL - 0.1, 0xfff3e0, 0, 7, 1.0);
  follow.castShadow = true;
  follow.shadow.mapSize.set(1024, 1024);
  follow.shadow.camera.near = 0.2;
  follow.shadow.camera.far = 7;
  follow.shadow.bias = -0.0004;
  follow.shadow.normalBias = 0.03;

  // ---- where the walker's centre may go: rooms, and the doorways between them
  const wallIn = 0.1 + M;
  const winIn = PIER.d + 0.05 + M; // clear of the piers
  // Include both sides of each seam in a single rectangle so a walking step can cross it.
  const frontAccess = (inset, roomTop, doorTop) => [
    { minX: FRONT_ROOM.minX + inset, maxX: FRONT_ROOM.maxX - inset,
      minZ: FRONT_ROOM.minZ + inset, maxZ: FRONT_ROOM.maxZ - inset, top: roomTop },
    liftHall.bounds({ minX: FRONT_DOOR[0] + inset, maxX: FRONT_DOOR[1] - inset,
      minZ: LIFT.maxZ - 0.8, maxZ: LIFT.maxZ + 0.8, top: doorTop }),
    { minX: CORRIDOR.maxX - 0.65, maxX: FRONT_ROOM.minX + 0.65,
      minZ: CLOSET_WALL_END + .10 + inset, maxZ: RECEPTION.maxZ - inset, top: roomTop },
  ];
  const wingAccess = (inset, top) => [
    { minX: HALL.minX + inset, maxX: GLASS_ROOMS[0].maxX - inset, minZ: KITCHEN.maxZ, maxZ: HALL.maxZ, top },
    { minX: HALL.minX + inset, maxX: KITCHEN.maxX - inset, minZ: KITCHEN.minZ, maxZ: KITCHEN.maxZ, top },
    { minX: RETURN_MEETING.minX, maxX: RETURN_SPACE.maxX - inset, minZ: RETURN_MEETING.minZ - 0.5, maxZ: RETURN_MEETING.maxZ - inset, top },
    { ...RETURN_WING, minX: HALL.minX + inset, maxX: HALL.maxX - inset, minZ: HALL.minZ + inset, top },
  ].map(deskWing.bounds);
  const workspaceAccess = (inset, top) => [
    { minX: GAME.minX + inset, maxX: GAME.maxX + 0.8, minZ: TURN.minZ + inset, maxZ: GAME.minZ, top },
    { minX: GAME.minX + inset, maxX: GAME.maxX - inset, minZ: GAME.minZ - 0.8, maxZ: GAME.minZ + 0.8, top },
    ...wingAccess(inset, top),
  ];
  const rects = [
    { minX: GAME.minX + winIn, maxX: GAME.maxX - wallIn, minZ: GAME.minZ + wallIn, maxZ: GAME.maxZ - wallIn },
    ...workspaceAccess(winIn),
    // the corridor: its mouth into the game room, down past the glass, along reception's south side
    { minX: GAME.maxX - 0.7, maxX: CORRIDOR.maxX - wallIn, minZ: CORRIDOR.minZ + wallIn, maxZ: GAME.maxZ - wallIn },
    { minX: CONF_GLASS.n + 0.1 + M, maxX: CORRIDOR.maxX - wallIn, minZ: GAME.maxZ - 0.6, maxZ: RECEPTION.minZ + 0.6 },
    { minX: LATENT.maxX + 0.05 + M, maxX: RECEPTION.maxX - wallIn, minZ: RECEPTION.minZ + wallIn, maxZ: RECEPTION.maxZ - wallIn },
    { minX: RECEPTION.minX + winIn, maxX: RECEPTION.maxX - wallIn, minZ: LATENT.maxZ + 0.06 + M, maxZ: RECEPTION.maxZ - wallIn },
    { minX: RECEPTION.minX + winIn, maxX: RECEPTION.maxX - wallIn, minZ: RECEPTION.minZ + wallIn, maxZ: LATENT.minZ - 0.06 - M },
    liftHall.bounds({ minX: LIFT.minX + wallIn, maxX: LIFT.maxX - wallIn, minZ: LIFT.minZ + wallIn, maxZ: LIFT.maxZ - wallIn }),
    ...frontAccess(wallIn),
    liftHall.bounds({ minX: SIDE_DOOR[0] + M, maxX: SIDE_DOOR[1] - M, minZ: LIFT.minZ - 0.8, maxZ: LIFT.minZ + 0.8 }),
  ];
  // …and the camera (with the ceiling height of each part).
  const camRects = [
    { minX: GAME.minX + 0.1, maxX: GAME.maxX - 0.1, minZ: GAME.minZ + 0.1, maxZ: GAME.maxZ - 0.1, top: GAME_LIGHTS.y - 0.1 },
    ...workspaceAccess(0.12, DROP_CEIL - 0.15),
    { minX: CORRIDOR.minX - 0.1, maxX: CORRIDOR.maxX - 0.1, minZ: CORRIDOR.minZ + 0.1, maxZ: CORRIDOR.maxZ - 0.1, top: GAME_LIGHTS.y - 0.1 },
    { minX: CONF_GLASS.s, maxX: CORRIDOR.maxX - 0.1, minZ: GAME.maxZ, maxZ: RECEPTION.minZ + 0.2, top: GAME_LIGHTS.y - 0.1 },
    { minX: RECEPTION.minX + 0.1, maxX: RECEPTION.maxX - 0.1, minZ: RECEPTION.minZ + 0.1, maxZ: RECEPTION.maxZ - 0.1, top: GAME_LIGHTS.y - 0.1 },
    liftHall.bounds({ minX: LIFT.minX+.1, maxX: LIFT.maxX-.1, minZ: LIFT.minZ+.1, maxZ: bulkheadZ-.20, top:LIFT.ceil-.15 }),
    liftHall.bounds({ minX: LIFT.minX+.1, maxX: LIFT.maxX-.1, minZ: bulkheadZ-.22, maxZ:LIFT.maxZ-.1, top:vestibuleCeiling-.15 }),
    ...frontAccess(0.12, OPEN_CEIL - 0.4, 2.2),
    liftHall.bounds({ minX: SIDE_DOOR[0] + 0.05, maxX: SIDE_DOOR[1] - 0.05, minZ: LIFT.minZ - 0.3, maxZ: LIFT.minZ + 0.3, top: 2.1 }),
  ];

  // Places the camera must not go even though they're inside: behind the meeting rooms' glass.
  const camBlocks = [
    ...colliders.filter(c => c.name === 'glass' || c.name === 'wall' || c.name === 'cabinets'),
    { minX: CONF.minX, maxX: CONF_GLASS.s + 0.1, minZ: CONF.minZ + 0.05, maxZ: CONF.maxZ },
    { minX: LATENT.minX, maxX: LATENT.maxX + 0.15, minZ: LATENT.minZ - 0.15, maxZ: LATENT.maxZ + 0.15 },
  ];

  const ceilAt = (x, z) => {
    const id = zoneAt(x, z)?.id;
    return id === 'elevators' ? LIFT.ceil : id === 'kitchen' ? KITCHEN_CEIL : id === 'reception' || id === 'corridor' ? OPEN_CEIL - 0.4 : DROP_CEIL;
  };
  let wasInGame = true;
  return {
    group: floor,
    landingDoorMaterial: doorSteel,
    landingJambMaterial: steel,
    colliders,
    rects,
    camRects,
    camBlocks,
    updateDoors,
    lights: lights.filter((l) => l !== follow),
    follow,
    /** Per frame, with the local walker's position (or null when nobody is walking). */
    update(pos) {
      const inGame = !pos || zoneAt(pos.x, pos.z)?.id === 'game';
      // Out of the game room, one shadow light hangs over you; the game room's shadow maps stop updating.
      if (!inGame) {
        follow.position.set(pos.x + 0.4, ceilAt(pos.x, pos.z) - 0.1, pos.z + 0.6);
        follow.target.position.set(pos.x, 0, pos.z);
        follow.target.updateMatrixWorld();
      }
      follow.intensity = THREE.MathUtils.lerp(follow.intensity, inGame ? 0 : 7, 0.1);
      if (inGame !== wasInGame) {
        for (const l of arena.roomShadowLights ?? []) {
          l.shadow.autoUpdate = inGame;
          l.shadow.needsUpdate = true;
        }
        follow.shadow.autoUpdate = !inGame;
        wasInGame = inGame;
      }
    },
  };
}

/**
 * The shell GLB is a 15 × 13 m box; the real room is smaller and its walls, ceiling and lights
 * are built here. Keep its white paint and baseboard materials.
 */
function hideShell(shell) {
  shell.traverse((o) => {
    if (o.isMesh) o.visible = false;
  });
}

/** A freestanding acrylic sign, with the blue light on the wall baked into a soft decal. */
function boothSign(group, x, z) {
  // Outline the joined acrylic strokes and their central opening so the
  // two crossbars share a continuous luminous face at the intersections.
  const outer = [
    [-.19,0],[-.09,0],[-.09,.23],[.085,.23],[.085,0],[.185,0],
    [.185,.23],[.31,.23],[.31,.33],[.185,.33],[.185,.49],[.31,.49],
    [.31,.59],[.185,.59],[.185,.82],[.085,.82],[.085,.59],[-.09,.59],
    [-.09,.82],[-.19,.82],[-.19,.59],[-.31,.59],[-.31,.49],[-.19,.49],
    [-.19,.33],[-.31,.33],[-.31,.23],[-.19,.23],
  ];
  const hole = [[-.09,.33],[-.09,.49],[.085,.49],[.085,.33]];
  const slope = (u,v) => u + .13 * (v - .41);
  const outline = (path, points) => {
    points.forEach(([u,v],i) => i ? path.lineTo(slope(u,v),v) : path.moveTo(slope(u,v),v));
    path.closePath();
    return path;
  };
  const shape = outline(new THREE.Shape(),outer);
  shape.holes.push(outline(new THREE.Path(),hole));
  const sign = new THREE.Group();
  sign.position.set(x,.76,z);
  sign.rotation.y = Math.PI;
  group.add(sign);
  const casing = new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{
    depth:.075,bevelEnabled:true,bevelSize:.005,bevelThickness:.005,bevelSegments:2,
  }),new THREE.MeshStandardMaterial({color:0x242734,roughness:.4}));
  sign.add(casing,boothSignFittings());

  const faceCanvas = document.createElement('canvas');
  faceCanvas.width = 192; faceCanvas.height = 208;
  const face = faceCanvas.getContext('2d');
  face.setTransform(240,0,0,-240,96,204);
  const diffuser = face.createRadialGradient(0,.40,.04,0,.41,.52);
  diffuser.addColorStop(0,'#6affff');
  diffuser.addColorStop(.64,'#28caff');
  diffuser.addColorStop(1,'#1476ff');
  face.fillStyle = diffuser;
  face.fillRect(-.4,-.02,.8,.88);
  const edge = new Path2D();
  outline(edge,outer); outline(edge,hole);
  face.lineJoin = 'round';
  face.strokeStyle = '#2849bd'; face.lineWidth = .014; face.stroke(edge);
  face.strokeStyle = '#20283d'; face.lineWidth = .006; face.stroke(edge);
  const faceGeo = new THREE.ShapeGeometry(shape);
  const xy = faceGeo.getAttribute('position'), uv = faceGeo.getAttribute('uv');
  for (let i=0; i<xy.count; i++)
    uv.setXY(i,(96+240*xy.getX(i))/192,(4+240*xy.getY(i))/208);
  const lit = new THREE.Mesh(faceGeo,new THREE.MeshBasicMaterial({
    map:canvasTex(faceCanvas),toneMapped:false,
  }));
  lit.position.z = .081;
  sign.add(lit);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const glow = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  glow.addColorStop(0, 'rgba(42,110,255,0.76)');
  glow.addColorStop(.45, 'rgba(69,82,244,0.48)');
  glow.addColorStop(1, 'rgba(59,82,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 128, 128);
  const wash = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 2.3),
    new THREE.MeshBasicMaterial({ map: canvasTex(canvas), transparent: true, depthWrite: false }));
  wash.rotation.y = Math.PI;
  wash.position.set(x, 1.24, KITCHEN.maxZ - 0.196);
  group.add(wash);
  const sideWash = new THREE.Mesh(new THREE.PlaneGeometry(1.62,2.28),wash.material);
  sideWash.rotation.y = -Math.PI/2;
  sideWash.position.set(x+1.194,1.28,KITCHEN.maxZ-.955);
  group.add(sideWash);
  // On the 70 cm wide white top the blue spill is strongest at the feet.
  const tabletop = new THREE.Mesh(new THREE.PlaneGeometry(.65,.52),wash.material);
  tabletop.rotation.x = -Math.PI / 2;
  tabletop.position.set(x,.752,z-.17);
  group.add(tabletop);
}

// Faces sample the upper part of the walnut atlas. The narrow band below
// carries edge grain around the ends and sides of each top.
function fitWalnutTop(mesh,texture,width,depth,bottom,top) {
  const {position,normal}=mesh.geometry.attributes;
  const uv=new Float32Array(position.count*2);
  for(let i=0;i<position.count;i++){
    const x=position.getX(i)/width+.5, z=position.getZ(i)/depth+.5;
    const face=Math.abs(normal.getY(i))>.75;
    uv[2*i]=.001+.998*(!face && Math.abs(normal.getX(i))>.7 ? z : x);
    uv[2*i+1]=face ? .201+.798*z : .001+.197*(position.getY(i)-bottom)/(top-bottom);
  }
  mesh.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2));
  mesh.material.map=texture;
  mesh.material.needsUpdate=true;
}

// Continuous cloth coordinates across the separate cushions and the rolled arms.
// The generated shells use metres. The imported tub chair has a scaled inner mesh.
function finishReceptionCloth(props, cloth) {
  const seats = new Set(['lounge_chair.glb', 'corridor_lounge_chair.glb', 'reception_sectional_sofa.glb']);
  const mapped = new Set();
  for (const { file, obj } of props) {
    if (!seats.has(file)) continue;
    obj.traverse(mesh => {
      if (!mesh.isMesh) return;
      const geometry = mesh.geometry;
      if (!mapped.has(geometry)) {
        const pos = geometry.attributes.position;
        const uv = new Float32Array(pos.count * 2);
        const scale = mesh.getWorldScale(new THREE.Vector3());
        for (let i = 0; i < pos.count; i++) {
          const z = pos.getZ(i) * scale.z;
          uv[i * 2] = (pos.getX(i) * scale.x + z * .54) / .47;
          uv[i * 2 + 1] = (pos.getY(i) * scale.y + z * .85) / .47;
        }
        geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        mapped.add(geometry);
      }
      mesh.material.map = cloth;
      mesh.material.roughness = .91;
      mesh.material.needsUpdate = true;
    });
  }
}

/** Add keyboards and mice in two draw calls across all workstations, using their fitted height. */
function addDesktopDetails(group, props) {
  const desks = props.filter(prop => prop.file === 'standing_desk.glb');
  if (!desks.length) return;
  finishWorktops(desks);
  const loungeSofa=props.find(({file,obj})=>{
    if(file!=='sectional_sofa.glb')return false;
    const {x,z}=deskWing.local(obj.position);
    return x>=LOUNGE.minX && x<=LOUNGE.maxX && z>=LOUNGE.minZ && z<=LOUNGE.maxZ;
  });
  const loungeDesk=loungeSofa && desks.reduce((nearest,next)=>
    next.obj.position.distanceToSquared(loungeSofa.obj.position)<nearest.obj.position.distanceToSquared(loungeSofa.obj.position)
      ? next : nearest).obj;
  const keys=keyboardCase();
  const keyboard = new THREE.InstancedMesh(keys.geometry, keys.material, desks.length);
  const mouse = new THREE.InstancedMesh(desktopMouse(),
    new THREE.MeshStandardMaterial({vertexColors:true, roughness:.76}), desks.length);
  const local = new THREE.Object3D();
  const bounds = new THREE.Box3();
  for (const [i, { obj }] of desks.entries()) {
    obj.updateWorldMatrix(true, true);
    const top = bounds.setFromObject(obj).max.y;
    local.position.set(-0.07, 0, 0.18).applyQuaternion(obj.quaternion).add(obj.position);
    local.position.y = top + 0.009;
    local.quaternion.copy(obj.quaternion);
    local.scale.setScalar(1);
    local.updateMatrix();
    keyboard.setMatrixAt(i, local.matrix);
    local.position.set(0.29, 0, 0.17).applyQuaternion(obj.quaternion).add(obj.position);
    local.position.y = top + 0.0005;
    local.updateMatrix();
    mouse.setMatrixAt(i, local.matrix);
    if(obj===loungeDesk){
      const accessories=loungeDeskAccessories();
      accessories.position.set(obj.position.x,top,obj.position.z);
      accessories.quaternion.copy(obj.quaternion);
      group.add(accessories);
    }
    if(Math.abs(obj.position.x-FIRST_DESK_BANK.x)<.02 &&
       Math.abs(obj.position.z-FIRST_DESK_BANK.z-DESK_WIDTH)<.02) {
      const accessories=firstDeskAccessories();
      accessories.position.set(obj.position.x,top,obj.position.z);
      accessories.quaternion.copy(obj.quaternion);
      group.add(accessories);
    }
  }
  group.add(keyboard, mouse);
}

/** An elevator in the lift lobby: a deep steel portal, closed steel doors, the call button. */
function liftDoor(g, steel, doorSteel, wallX, z, inward) {
  const W = 1.1;
  const H = 2.2;
  const add = (depth, height, width, material, offset, y, along) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(depth,height,width),material);
    mesh.position.set(wallX+inward*offset,y+height/2,z+along);
    mesh.receiveShadow = true;
    g.add(mesh);
    return mesh;
  };
  // Thin folded steel lines the opening from the stone face back to the
  // leaves. In the front view only its edge is visible.
  for (const side of [-1,1]) {
    add(.147,H,.018,steel,.0845,0,side*(W/2+.009));
    add(.016,H,W/2-.004,doorSteel,.019,0,side*W/4);
  }
  add(.147,.018,W+.036,steel,.0845,H,0);
  add(.145,.008,W,steel,.084,0,0);
  // The two small black jamb plates nearest the oak entrance are legible
  // in the reverse view. Their mounting height and plate size are estimates.
  if (inward > 0 && z !== LIFT_DOORS.west[0]) {
    const plate=officeJambPlate(z === LIFT_DOORS.west[2] ? 'A' : 'B');
    plate.position.set(wallX+inward*.092,1.51,z+W/2-.001);
    g.add(plate);
  }
  add(.011,.22,.105,steel,.161,.99,-.91);
  const btn=new THREE.Mesh(new THREE.CircleGeometry(.018,16),new THREE.MeshBasicMaterial({color:0xd4cbbb}));
  btn.position.set(wallX+inward*.168,1.10,z-.91);
  btn.rotation.y=inward*Math.PI/2;
  g.add(btn);
}

// Each channel is the shadow of one of the actual chairs in its placed
// orientation. Sitting pulls the chair away from the table along the floor.
function fitChairShadows(oak,chairs) {
  const shadows=new THREE.TextureLoader().load(new URL('./textures/reception-chair-shadows.webp',import.meta.url).href);
  shadows.flipY=false;
  oak.onBeforeCompile=shader=>{
    shader.uniforms.chairShadows={value:shadows};
    shader.uniforms.nearChair={value:chairs[0].obj.position};
    shader.uniforms.farChair={value:chairs[1].obj.position};
    shader.vertexShader='varying vec2 receptionFloor;\n'+shader.vertexShader.replace('#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nreceptionFloor=(modelMatrix*vec4(transformed,1.)).xz;');
    shader.fragmentShader='varying vec2 receptionFloor; uniform sampler2D chairShadows; uniform vec3 nearChair,farChair;\n'+
      shader.fragmentShader.replace('#include <lights_fragment_maps>',THREE.ShaderChunk.lights_fragment_maps.replace(
        'vec3 lightMapIrradiance',`
        vec2 offset=vec2(1.10,1.72), extent=vec2(2.,2.28);
        float nearMask=texture2D(chairShadows,(receptionFloor-nearChair.xz+offset)/extent).r;
        float farMask=texture2D(chairShadows,(receptionFloor-farChair.xz+offset)/extent).g;
        lightMapTexel.rgb*=1.-max(nearMask,farMask);
        vec3 lightMapIrradiance`));
  };
}

// Back-to-back pulls on the conference leaf at 0:16 in the walkthrough.
// The lower mounting pin sits well above the shoe. Bar lengths are estimated.
function fitConferencePulls(leaf,edge,reflection) {
  const steel=new THREE.MeshStandardMaterial({color:'#c1bcb0',metalness:.83,roughness:.24,
    envMap:reflection,envMapIntensity:1.1});
  const parts=[], z=edge+.13;
  for(const side of [-1,1]) {
    const x=side*.079;
    parts.push(new THREE.CylinderGeometry(.014,.014,2.07,16).translate(x,1.37,z));
    for(const y of [.52,2.24]) {
      parts.push(new THREE.CylinderGeometry(.009,.009,.066,12).rotateZ(Math.PI/2).translate(side*.048,y,z));
      parts.push(new THREE.CylinderGeometry(.02,.02,.006,16).rotateZ(Math.PI/2).translate(side*.017,y,z));
    }
  }
  for(const y of [.064,2.588]) {
    parts.push(new THREE.BoxGeometry(.054,.074,.179).translate(0,y,edge+1.094));
    parts.push(new THREE.CylinderGeometry(.014,.014,.036,12).translate(0,y<1?.013:2.642,edge+1.134));
  }
  const fittings=new THREE.Mesh(mergeGeometries(parts),steel);
  fittings.name='Conference glass door fittings';
  fittings.receiveShadow=true;
  leaf.add(fittings);
}

/** A wood door with a tall glass strip, swung open flat against a wall (hinge at x, centre z). */
function door(g, wood, glassMat, x, z, h, w, ax, glassFraction = 0.42) {
  const leaf = new THREE.Group();
  const t = 0.045;
  const frame = (ww, hh, y, zz) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(t, hh, ww), wood);
    m.position.set(0, y + hh / 2, zz);
    m.castShadow = true;
    leaf.add(m);
  };
  const gw = w * glassFraction;
  frame((w - gw) / 2, h, 0, -(w + gw) / 4 - 0.0);
  frame((w - gw) / 2, h, 0, (w + gw) / 4);
  frame(gw, 0.25, 0, 0);
  frame(gw, 0.3, h - 0.3, 0);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(0.01, h - 0.55, gw), glassMat);
  pane.position.set(0, 0.25 + (h - 0.55) / 2, 0);
  pane.renderOrder = 2;
  leaf.add(pane);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.14), new THREE.MeshStandardMaterial({ color: 0xb0b3b6, metalness: 0.85, roughness: 0.3 }));
  handle.position.set(0.04, 1.0, w / 2 - 0.1);
  leaf.add(handle);
  leaf.position.set(x, 0, z);
  if (ax !== 'z') leaf.rotation.y = Math.PI / 2;
  g.add(leaf);
  return leaf;
}

// The 0:19 corridor frame shows parallel white conduits sweeping out of the
// closet wall. Bend radii and the runs beyond the photographed elbow are estimates.
function addClosetConduits(parent,wallX,ceilingY) {
  const paint=new THREE.MeshStandardMaterial({color:'#eeede7',emissive:'#a6a098',metalness:.12,roughness:.56});
  const straps=new THREE.MeshStandardMaterial({color:'#d8d7d0',emissive:'#87847d',metalness:.23,roughness:.42});
  const tubes=[],mounts=[];
  function bank(count,cx,cz,y,endZ,radius,pitch) {
    const outer=.17+(count-1)*pitch;
    for(let i=0;i<count;i++){
      const bend=.17+i*pitch;
      const curve=new THREE.CurvePath();
      const start=new THREE.Vector3(wallX,y,cz-bend);
      const tangent=new THREE.Vector3(cx,y,cz-bend);
      const exit=new THREE.Vector3(cx-bend,y,cz);
      curve.add(new THREE.LineCurve3(start,tangent));
      const k=.552285*bend;
      curve.add(new THREE.CubicBezierCurve3(tangent,new THREE.Vector3(cx-k,y,cz-bend),
        new THREE.Vector3(cx-bend,y,cz-k),exit));
      const end=new THREE.Vector3(cx-bend,y,endZ);
      curve.add(new THREE.LineCurve3(exit,end));
      // The bundle rises into the deck at the end of its visible run.
      curve.add(new THREE.QuadraticBezierCurve3(end,new THREE.Vector3(end.x,y,endZ+.11),
        new THREE.Vector3(end.x,y+.11,endZ+.11)));
      curve.add(new THREE.LineCurve3(new THREE.Vector3(end.x,y+.11,endZ+.11),
        new THREE.Vector3(end.x,ceilingY+.01,endZ+.11)));
      tubes.push(new THREE.TubeGeometry(curve,64,radius,10,false));
    }
    const width=outer-.17+2*radius+.052,mid=cx-(.17+outer)/2;
    for(const z of [cz+.29,endZ-.30]){
      mounts.push(new THREE.BoxGeometry(width,.015,.035).translate(mid,y-radius-.004,z));
      for(const side of [-1,1]){
        const x=mid+side*(width/2-.011);
        mounts.push(new THREE.BoxGeometry(.017,ceilingY-y+radius,.031).translate(x,(ceilingY+y-radius)/2,z));
        mounts.push(new THREE.CylinderGeometry(.010,.010,.006,8).translate(x,y-radius-.013,z));
      }
    }
  }
  bank(10,3.52,6.16,ceilingY-.155,8.40,.017,.041);
  bank(5,3.46,4.44,ceilingY-.244,5.49,.015,.039);
  for(const [name,parts,material] of [['Painted closet conduits',tubes,paint],['Ceiling conduit straps',mounts,straps]]){
    const mesh=new THREE.Mesh(mergeGeometries(parts),material);
    mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);
    for(const geometry of parts)geometry.dispose();
  }
}

// Resolve the narrow suspended lights that blur together in the room panorama.
// The film on each print curves slightly, so a strip bends as the viewer passes.
function reflectOfficeStrips(material) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.printLightX={value:new THREE.Vector3(...GAME_LIGHTS.x)};
    shader.uniforms.printLightY={value:GAME_LIGHTS.y};
    shader.vertexShader='varying vec3 printSurface;\n'+shader.vertexShader.replace(
      '#include <project_vertex>','#include <project_vertex>\n printSurface=(modelMatrix*vec4(transformed,1.0)).xyz;');
    shader.fragmentShader='varying vec3 printSurface; uniform vec3 printLightX; uniform float printLightY;\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`
        vec3 ray=reflect(normalize(printSurface-cameraPosition),inverseTransformDirection(normal,viewMatrix));
        if(ray.y>.015){
          vec2 ceiling=printSurface.xz+ray.xz*(printLightY-printSurface.y)/ray.y;
          vec3 dx=abs(ceiling.x-printLightX);
          float dist=min(dx.x,min(dx.y,dx.z));
          float extent=smoothstep(-5.55,-5.28,ceiling.y)*(1.-smoothstep(4.5,4.72,ceiling.y));
          float edge=max(.044,fwidth(ceiling.x));
          float core=1.-smoothstep(.020,.020+edge,dist);
          float bloom=exp(-dist*dist/.095);
          outgoingLight+=vec3(.97,.98,1.)*(core*.40+bloom*.14)*extent;
        }
        #include <opaque_fragment>`);
  };
  material.needsUpdate=true;
}

/** The flush pair on the right of the office corridor, just before the game room. */
function closetPair(parent,x,z,reflection) {
  const pair=new THREE.Group();
  pair.rotation.y=-Math.PI/2;
  pair.position.set(x,0,z);
  parent.add(pair);
  const finish=new THREE.MeshStandardMaterial({color:'#eeeee7',emissive:'#918d84',roughness:.52});
  const joint=new THREE.MeshStandardMaterial({color:'#837e72',roughness:.84});
  const nickel=new THREE.MeshStandardMaterial({color:'#b1b2aa',emissive:'#494942',envMap:reflection,envMapIntensity:1.2,metalness:.69,roughness:.285});
  const width=.78, height=2.31;
  const parts=new Map();
  const put=(material,geometry,u,y,d)=>{
    if(!parts.has(material))parts.set(material,[]);
    parts.get(material).push(geometry.translate(u,y,d));
  };
  const box=(material,w,h,d,u,y,out)=>put(material,new THREE.BoxGeometry(w,h,d),u,y,out);
  const soft=(material,w,h,d,r,u,y,out)=>put(material,new RoundedBoxGeometry(w,h,d,2,r),u,y,out);
  const dark=new THREE.MeshStandardMaterial({color:'#424441',roughness:.61});
  const plastic=new THREE.MeshStandardMaterial({color:'#deded8',emissive:'#686963',roughness:.56});
  const lcd=new THREE.MeshStandardMaterial({color:'#9fa9a3',emissive:'#525a54',roughness:.38,metalness:.12});
  const faceDisc=(mat,r,depth,u,y,out)=>put(mat,new THREE.CylinderGeometry(r,r,depth,16).rotateX(Math.PI/2),u,y,out);
  box(joint,2*width+.012,height+.007,.012,0,(height+.007)/2,.006);
  for(const side of [-1,1]){
    box(finish,width-.005,height-.008,.019,side*width/2,.005+(height-.008)/2,.018);
    for(const y of [.21,1.08,1.99]){
      const u=side*(width-.015);
      soft(nickel,.028,.091,.004,.0015,u,y+.045,.030);
      put(dark,new THREE.CylinderGeometry(.0058,.0058,.095,10),side*width,y+.045,.036);
      for(let j=0;j<5;j++){
        const radius=j%2 ? .0070 : .0077;
        put(nickel,new THREE.CylinderGeometry(radius,radius,.0175,12),side*width,y+.009+j*.019,.036);
      }
      for(const dy of [.015,.072]){
        faceDisc(dark,.0024,.0007,u,y+dy,.0322);
        box(nickel,.0032,.0008,.0008,u,y+dy,.0327);
      }
    }
  }
  // The lever projects from a round rose, with a second small escutcheon above it.
  faceDisc(joint,.030,.004,.061,1.003,.031);
  faceDisc(nickel,.028,.009,.061,1.003,.036);
  faceDisc(nickel,.019,.007,.061,1.10,.032);
  box(dark,.003,.009,.001,.061,1.10,.036);
  soft(nickel,.022,.022,.043,.004,.061,1.003,.059);
  soft(nickel,.107,.021,.023,.006,.106,1.003,.084);

  // The walkthrough resolves the grey display and the three pairs of vents.
  // Faceplate thicknesses and the printing on the display cannot be measured.
  const sensor=.914, plate=1.101, controlsY=1.154, wallFace=-.012;
  soft(joint,.078,.139,.012,.005,sensor,controlsY,wallFace+.006);
  soft(plastic,.082,.142,.031,.007,sensor,controlsY,wallFace+.024);
  soft(lcd,.052,.052,.002,.002,sensor-.003,controlsY+.008,wallFace+.040);
  for(const dy of [-.048,.011,.044]){
    for(const offset of [-.005,.005])
      box(dark,.001,.020,.005,sensor+.0412,controlsY+dy,wallFace+.023+offset);
  }
  soft(plastic,.075,.121,.008,.003,plate,controlsY,wallFace+.004);
  for(const dy of [-.045,.045])faceDisc(joint,.002,.001,plate,controlsY+dy,wallFace+.008);
  for(const [material,list] of parts){
    // RoundedBoxGeometry is non-indexed. Normalize before merging the fittings.
    const faces=list.map(geometry=>geometry.index?geometry.toNonIndexed():geometry);
    pair.add(new THREE.Mesh(mergeGeometries(faces),material));
  }
}
/** Reception's desk: a curved wall of pale wood slats with a white top, open towards the wall. */
function receptionDesk(g, x, z) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 32;
  const k = c.getContext('2d');
  k.fillStyle = '#b48a5c';
  k.fillRect(0, 0, 256, 32);
  for (let i = 0; i < 256; i += 8) {
    k.fillStyle = i % 16 ? '#c9a072' : '#d4ad80';
    k.fillRect(i, 0, 6, 32);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
  const slats = new THREE.MeshStandardMaterial({ map: t, roughness: 0.7, side: THREE.DoubleSide });
  const R = 0.9;
  const arc = Math.PI * 1.25;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 1.05, 40, 1, true, -arc / 2 + Math.PI, arc), slats);
  body.position.set(x, 0.525, z);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);
  const top = new THREE.Mesh(new THREE.RingGeometry(R - 0.3, R + 0.04, 40, 1, -arc / 2 + Math.PI / 2, arc), new THREE.MeshStandardMaterial({ color: 0xf3f1ec, roughness: 0.3, side: THREE.DoubleSide }));
  top.rotation.x = -Math.PI / 2;
  top.position.set(x, 1.06, z);
  g.add(top);
}

/** The tall black cabinet with the Comfy sign that you see through the front doors. */
/** The green exit lettering above both ends of the elevator aisle. */
function exitSignMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e7fff0';
  ctx.fillRect(0, 0, 128, 64);
  ctx.fillStyle = '#049442';
  ctx.font = 'bold 49px Helvetica, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EXIT', 64, 34, 118);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshBasicMaterial({ map: texture });
}

/** The Comfy sign on the front door's glass: yellow on black, readable from both sides. */
function comfySign(g, x, y, z) {
  const t=new THREE.TextureLoader().load(new URL('./textures/office-door-placard.svg',import.meta.url).href);
  t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;
  for (const side of [1, -1]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.175), new THREE.MeshBasicMaterial({ map: t }));
    sign.position.set(x, y, z + side * 0.022);
    sign.rotation.y = side > 0 ? 0 : Math.PI;
    g.add(sign);
  }
}

/** A small room-name card beside a glass door, facing +z (rotY 0) or -z (rotY π). */
function roomLabel(g, text, x, y, z, rotY, dark = false) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const k = c.getContext('2d');
  k.fillStyle = dark ? '#f4f3f0' : '#ffffff';
  k.fillRect(0, 0, 256, 64);
  k.fillStyle = '#222';
  k.font = '28px Helvetica, Arial, sans-serif';
  k.textAlign = 'center';
  k.textBaseline = 'middle';
  k.fillText(text, 128, 34);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.06), new THREE.MeshBasicMaterial({ map: t }));
  m.position.set(x, y, z);
  m.rotation.y = rotY;
  g.add(m);
}

function findMaterial(root, name) {
  let found = null;
  root.traverse((o) => {
    if (found || !o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m.name === name) found = m;
  });
  return found;
}

/** A square tile with a grout line (carpet tiles, concrete, ceiling tiles). */
function tileTexture(fill, line, lineWidth, noise) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = fill;
  x.fillRect(0, 0, 128, 128);
  // A little grain so big floors don't look like flat paint.
  const img = x.getImageData(0, 0, 128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const n = (Math.random() - 0.5) * 18 * (1 - noise + 0.3);
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  x.putImageData(img, 0, 0);
  x.strokeStyle = line;
  x.lineWidth = lineWidth;
  x.strokeRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** One 2'x2' acoustic ceiling tile in its T-bar: off-white, pin-holed and fissured, edges shadowed. */
function acousticTileTexture() {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  x.fillStyle = '#efede8';
  x.fillRect(0, 0, N, N);
  const img = x.getImageData(0, 0, N, N);
  for (let i = 0; i < img.data.length; i += 4) {
    let v = (Math.random() - 0.5) * 10;
    if (Math.random() < 0.02) v -= 35 + Math.random() * 30; // pinholes
    img.data[i] += v;
    img.data[i + 1] += v;
    img.data[i + 2] += v;
  }
  x.putImageData(img, 0, 0);
  // Fissures: short wandering grooves.
  x.strokeStyle = 'rgba(160,156,148,0.35)';
  x.lineCap = 'round';
  for (let k = 0; k < 70; k++) {
    let px = Math.random() * N;
    let py = Math.random() * N;
    let a = Math.random() * Math.PI * 2;
    x.lineWidth = 0.8 + Math.random() * 1.2;
    x.beginPath();
    x.moveTo(px, py);
    for (let j = 0; j < 5; j++) {
      a += (Math.random() - 0.5) * 1.4;
      px += Math.cos(a) * 4;
      py += Math.sin(a) * 4;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  // The tile sits a touch above the grid: a soft shadow inside its edge, then the white T-bar.
  const sh = x.createLinearGradient(0, 0, 0, 12);
  for (const [w, h, rot] of [[N, 12, 0], [N, 12, 1], [N, 12, 2], [N, 12, 3]]) {
    x.save();
    x.translate(N / 2, N / 2);
    x.rotate((rot * Math.PI) / 2);
    x.translate(-N / 2, -N / 2);
    const gr = x.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(120,116,110,0.35)');
    gr.addColorStop(1, 'rgba(120,116,110,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, w, h);
    x.restore();
  }
  void sh;
  x.strokeStyle = '#f7f7f5';
  x.lineWidth = 6;
  x.strokeRect(0, 0, N, N);
  x.strokeStyle = 'rgba(150,150,146,0.7)';
  x.lineWidth = 1;
  x.strokeRect(3.5, 3.5, N - 7, N - 7);
  return canvasTex(c);
}

/** Shallow white trim, inset baffle and opal lens under an acoustic tile. */
function recessedSquareLight() {
  const vertices = [], colors = [];
  const square = (radius, y) => [[-radius,y,-radius],[radius,y,-radius],
    [radius,y,radius],[-radius,y,radius]];
  function quad(a, b, c, d, color) {
    const tint = new THREE.Color(color);
    for (const v of [a,b,c,a,c,d]) {
      vertices.push(...v);
      colors.push(tint.r,tint.g,tint.b);
    }
  }
  const outer = square(.088,-.016), rim = square(.070,-.016), lens = square(.061,-.003);
  for (let i=0; i<4; i++) {
    const j = (i+1)%4;
    quad(outer[i],outer[j],rim[j],rim[i], '#bcb9b2');
    quad(rim[i],rim[j],lens[j],lens[i], '#65635f');
  }
  quad(...lens, '#fffbed');
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return {geometry, material:new THREE.MeshBasicMaterial({vertexColors:true})};
}

/** A 2'x4' troffer: white frame, glowing diffuser with a fine prismatic grid and two brighter tubes. */
function trofferTexture() {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#e9e8e4';
  x.fillRect(0, 0, 128, 256);
  const gr = x.createLinearGradient(10, 0, 118, 0);
  gr.addColorStop(0, '#f2f1ec');
  gr.addColorStop(0.3, '#ffffff');
  gr.addColorStop(0.5, '#f6f5f0');
  gr.addColorStop(0.7, '#ffffff');
  gr.addColorStop(1, '#f2f1ec');
  x.fillStyle = gr;
  x.fillRect(9, 9, 110, 238);
  x.strokeStyle = 'rgba(200,198,190,0.35)';
  x.lineWidth = 1;
  for (let i = 9; i < 119; i += 4) {
    x.beginPath();
    x.moveTo(i, 9);
    x.lineTo(i, 247);
    x.stroke();
  }
  for (let j = 9; j < 247; j += 4) {
    x.beginPath();
    x.moveTo(9, j);
    x.lineTo(119, j);
    x.stroke();
  }
  x.strokeStyle = '#d4d3ce';
  x.lineWidth = 2;
  x.strokeRect(8, 8, 112, 240);
  return canvasTex(c);
}

/** A return-air grille: a frame around parallel dark slots. */
function grilleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#e6e5e1';
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#5d5f62';
  for (let i = 14; i < 114; i += 7) x.fillRect(12, i, 104, 3.2);
  x.strokeStyle = '#cfceca';
  x.lineWidth = 3;
  x.strokeRect(8, 8, 112, 112);
  return canvasTex(c);
}

/** Sprayed-on fireproofing on an exposed deck: lumpy, grey-white, with darker pits. */
function sprayTexture(paintOpacity=0) {
  const N = 256;
  const c = document.createElement('canvas');
  c.width = c.height = N;
  const x = c.getContext('2d');
  x.fillStyle = '#cfccc6';
  x.fillRect(0, 0, N, N);
  // Lumps at a few sizes (wrapped so the texture tiles).
  for (const [count, r0, r1, a] of [[260, 6, 14, 0.18], [900, 2, 5, 0.22], [2500, 0.6, 1.6, 0.3]]) {
    for (let k = 0; k < count; k++) {
      const px = Math.random() * N;
      const py = Math.random() * N;
      const r = r0 + Math.random() * (r1 - r0);
      const light = Math.random() < 0.55;
      x.fillStyle = light ? `rgba(245,243,238,${a})` : `rgba(120,116,110,${a})`;
      for (const [ox, oy] of [[0, 0], [N, 0], [-N, 0], [0, N], [0, -N]]) {
        x.beginPath();
        x.arc(px + ox, py + oy, r, 0, Math.PI * 2);
        x.fill();
      }
    }
  }
  if(paintOpacity){
    x.fillStyle='rgba(226,223,214,'+paintOpacity+')';
    x.fillRect(0,0,N,N);
  }
  return canvasTex(c);
}

function canvasTex(c) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Fallback backdrops (if bayview.json is missing): the bay to the north and west, a brick building to the east. */
function addViews(g) {
  const view = (draw, w, h, x, y, z, rotY) => {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, fog: false }));
    m.position.set(x, y, z);
    m.rotation.y = rotY;
    g.add(m);
  };
  // The backdrops sit ~14 m out; the horizon is drawn at canvas 52%, near eye height.
  const bay = (seed) => (x, w, h) => {
    const horizon = h * 0.52;
    const sky = x.createLinearGradient(0, 0, 0, horizon);
    sky.addColorStop(0, '#8fb6d9');
    sky.addColorStop(1, '#e6eef2');
    x.fillStyle = sky;
    x.fillRect(0, 0, w, horizon);
    // Far hills.
    x.fillStyle = '#9aa9b4';
    x.beginPath();
    x.moveTo(0, horizon);
    for (let i = 0; i <= 40; i++) x.lineTo((i / 40) * w, horizon - 30 - 40 * Math.abs(Math.sin(i * 0.55 + seed)) - 20 * Math.sin(i * 1.7 + seed * 2));
    x.lineTo(w, horizon);
    x.fill();
    // A low skyline on the far shore.
    let r = seed * 99;
    const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
    for (let px = 0; px < w; px += 18 + rnd() * 30) {
      const bh = 10 + rnd() * 60;
      x.fillStyle = `rgb(${120 + rnd() * 30},${132 + rnd() * 30},${145 + rnd() * 25})`;
      x.fillRect(px, horizon - bh, 14 + rnd() * 20, bh);
    }
    // The bay.
    const sea = x.createLinearGradient(0, horizon, 0, h);
    sea.addColorStop(0, '#7f9fb3');
    sea.addColorStop(1, '#3d6177');
    x.fillStyle = sea;
    x.fillRect(0, horizon, w, h - horizon);
    x.strokeStyle = 'rgba(255,255,255,0.18)';
    for (let i = 0; i < 160; i++) {
      const yy = horizon + Math.pow(rnd(), 1.6) * (h - horizon);
      const len = 10 + ((yy - horizon) / (h - horizon)) * 60;
      x.lineWidth = 1 + ((yy - horizon) / (h - horizon)) * 2;
      const xx = rnd() * w;
      x.beginPath();
      x.moveTo(xx, yy);
      x.lineTo(xx + len, yy);
      x.stroke();
    }
  };
  const H = 24;
  const Y = 1.6 - H * 0.02; // canvas 52% from the top lands at ~eye height
  view(bay(1), 64, H, 2, Y, HALL.minZ - 14, 0);
  view(bay(4), 64, H, HALL.minX - 14, Y, -7, Math.PI / 2);
  view(bay(7), 48, H, 0, Y, SOUTH.maxZ + 14, Math.PI);
}
