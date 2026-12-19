// Writes every prop of the office floor except the room shell and the ping-pong table/net into
// public/assets/office/office_layout.json: the game room's furniture, the desks, the lounge, the
// meeting rooms and the kitchen. Re-running replaces what it wrote before (everything but those
// three base entries), so the file always matches this script.
// Laid out from a walkthrough video of the real office (17th floor, 201 Spear St); the rooms
// themselves are Floor.js's. The game room has windows on the west (bays between white piers
// every 3 m, at z … -3, 0, 3 …), the corridor from reception at its south-east (Comfy's doors open into reception at the end of the elevator banks; the desk on your left), the closets and
// the lift lobby east, and opens onto the desks at its north-east.
// Positions are metres, bottom-centre origin, rotY in degrees (0 = front faces +Z).
import { readFile, writeFile } from 'node:fs/promises';
import { DESK_WIDTH, FIRST_DESK_BANK, END_MEETING, deskWing, BOOTH_X, COLUMNS, GLASS_ROOMS, TEAM_OFFICE, SINGLE_OFFICES, KITCHEN, KITCHEN_PIER, KITCHEN_BINS, RETURN_MEETING } from '../src/world/OfficeWorkspace.js';

const path = new URL('../public/assets/office/office_layout.json', import.meta.url);
const BASE = /^(room_shell|pingpong_table|pingpong_net)\.glb$/;
const layout = JSON.parse(await readFile(path, 'utf8')).filter((e) => BASE.test(e.file) && !e.zone);
const out = [];
const add = (zone, file, x, y, z, rotY = 0, extra = {}) => out.push({ file, position: [x, y, z], rotY, zone, ...extra });
const flat = { castShadow: false };

// Game room, along the west windows from the south: the foosball table, the duck portrait on
// the pier, the exercise station, the drinks fridge in front of the next pier, the arcade
// basketball past the table's north end, then the glass meeting room (Floor.js) with its
// whiteboard in front.
add('game', 'foosball_table.glb', -3.6, 0, 4.5, 90);
add('game', 'duck_portrait.glb', -3.9, 1.2, 3.0, 90, flat);
add('game', 'weight_rack.glb', -3.72, 0, 1.5, 90);
add('game', 'drinks_fridge.glb', -3.62, 0, 0.0, 90);
add('game', 'arcade_basketball.glb', -2.75, 0, -2.0, 90);
add('game', 'potted_tree.glb', -3.55, 0, -4.4, 40);
add('game', 'rolling_whiteboard.glb', END_MEETING.maxX - 0.95, 0, END_MEETING.maxZ + 0.45, 0);
// Two round café tables (chess and cards) by the foosball, a paper floor lamp by the window.
for (const [x, z] of [[-2.6, 3.9], [-0.7, 5.0]]) {
  add('game', 'cafe_table.glb', x, 0, z);
  add('game', 'cafe_chair.glb', x - 0.65, 0, z, 90);
  add('game', 'cafe_chair.glb', x + 0.65, 0, z, -90);
  add('game', 'pendant_light.glb', x, 2.85, z);
}
add('game', 'floor_lamp_paper.glb', -3.55, 0, 5.55);
// The east wall: the orange sofa facing the table, the TV over it, the ladder shelf at its north
// end; the paddles, the posters and the coat rack towards the corridor.
// From the table the sofa leads straight past the shelf to the end of the wall.
const shelfZ = deskWing.bounds(TEAM_OFFICE).minZ + 0.82;
const sofaZ = shelfZ + 2.0;
add('game', 'sofa.glb', 2.68, 0, sofaZ, -90);
add('game', 'wall_tv.glb', 3.08, 1.3, sofaZ, -90, flat);
add('game', 'ladder_shelf.glb', 2.85, 0, shelfZ, -90);
add('game', 'paddle_rack.glb', 3.08, 1.2, -0.4, -90, flat);
add('game', 'fire_extinguisher_sign.glb', 3.09, 1.3, 0.6, -90, flat);
add('game', 'wall_posters.glb', 3.08, 1.6, 2.1, -90, flat);
add('game', 'coat_rack.glb', 2.8, 0, 3.75); // at the corridor's mouth
add('corridor', 'corridor_film_prints.glb', 4.398, 1.735, 7.03, -90, flat); // by the closet doors
// Mustard swivel chairs in a row down the corridor, against the conference room's glass.
for (const [x, z, facing] of [[3.19, 6.73, 12], [3.06, 7.57, 17], [2.87, 9.20, 138]])
  add('corridor', 'corridor_lounge_chair.glb', x, 0, z, facing);
add('corridor', 'cafe_table_corridor.glb', 2.9, 0, 8.32);
add('corridor', 'corridor_table_plant.glb', 2.9, 0.485, 8.32);
add('game', 'corridor_exit_blade.glb', 2.86, 2.922, 3.8, 0, flat); // at the corridor's end

// Reception, through Comfy's doors (Floor.js: the slatted desk on your left, the black cabinet,
// the glass rooms). Ahead-left, the cream sofa faces the doors across two round coffee tables on a
// rug, two green swivel chairs on its right, TVs on stands and globe lamps behind it, globe
// pendants over it. Straight ahead, a round table with black chairs in the window nook.
add('reception', 'reception_sectional_sofa.glb', 9.84, 0, 11.50, -90);
add('reception', 'cafe_table_reception_walnut.glb', 8.48, 0, 10.03);
add('reception', 'cafe_table_reception_walnut.glb', 8.38, 0, 10.91);
add('reception', 'reception_art_books.glb', 8.45, .43, 10.07, 24);
add('reception', 'reception_table_journal.glb', 8.40, .43, 10.94, -17);
add('reception', 'cafe_table_reception_tulip.glb', 6.96, 0, 10.11);
add('reception', 'lounge_chair.glb', 6.93, 0, 9.05, 48, { tint: '#365b48' });
add('reception', 'lounge_chair.glb', 7.14, 0, 11.18, 84, { tint: '#365b48' });
for (const [x, z] of [[8.0, 10.1], [8.65, 10.7], [9.2, 10.2]])
  add('reception', 'pendant_light.glb', x, 2.85, z);
for (const z of [10.79, 12.11]) add('reception', 'reception_tv_rolling_stand.glb', 10.78, 0, z, -90);
add('reception', 'reception_floor_lamp_globes.glb', 10.54, 0, 9.91, 90);
add('reception', 'window_cabinet.glb', 7.55, 0, 13.95, 180);
add('reception', 'cafe_table_window.glb', 5.85, 0, 13.05);
add('reception', 'dining_chair_black_nook.glb', 5.66, 0, 12.28, 12);
add('reception', 'dining_chair_black_nook.glb', 6.50, 0, 13.48, -123);
// The Latent Space, the small glass room in the far corner by the windows: a round table, two
// chairs, a whiteboard.
add('reception', 'cafe_table.glb', -3.2, 0, 11.5);
add('reception', 'office_chair_mesh.glb', -3.2, 0, 10.95, 0);
add('reception', 'office_chair_mesh.glb', -2.6, 0, 11.7, -90);
add('reception', 'rolling_whiteboard.glb', -1.95, 0, 11.4, -90);

// One long, round-ended table behind the corridor glass. The two rows of
// camel-upholstered swivel chairs face one another across its cable pedestal.
add('conference', 'dining_table_wood_conference.glb', -0.7, 0, 7.7, 90);
add('conference', 'conference_table_connections.glb', -.71, .744, 7.47, 90);
for (const z of [6.7, 7.7, 8.7]) {
  add('conference', 'conference_office_chair_mesh.glb', -1.55, 0, z, 90);
  add('conference', 'conference_office_chair_mesh.glb', 0.15, 0, z, -90);
}

// Furniture uses the desk's local axes, so a rotated desk carries its screens and chair with it.
function workstation(x, z, heading, { dual = false, whiteBack = false, standing = false, shelf = false, zone = 'desks' } = {}) {
  const radians = heading * Math.PI / 180;
  const place = (file, across, forward, height, rotation, extra) => {
    const px = x + across * Math.cos(radians) + forward * Math.sin(radians);
    const pz = z - across * Math.sin(radians) + forward * Math.cos(radians);
    add(zone, file, px, height, pz, heading + rotation, extra);
  };
  const top = standing ? 1.06 : 0.74;
  place('standing_desk.glb', 0, 0, 0, 0, standing ? { scaleY: top / 0.74 } : {});
  for (const across of dual ? [-0.33, 0.33] : [0]) {
    const monitor=shelf ? 'monitor_shelf.glb' : whiteBack ? 'monitor_white.glb' : 'monitor_black.glb';
    place(monitor, across, shelf ? -.13 : -.21, top, 0, flat);
  }
  place('office_chair_mesh.glb', 0, 0.91, 0, 180);
}

// From the sofa the paired low worktops sit at the carpet edge, end-on to the windows.
const { x: firstBankX, z: windowDeskZ } = FIRST_DESK_BANK;
workstation(firstBankX, windowDeskZ, -90, { dual: true });
workstation(firstBankX, windowDeskZ + DESK_WIDTH, -90, { whiteBack: true });
// The three tops share a straight edge in plan, including the raised one at the sofa end.
const raisedDeskRowX = firstBankX + 0.78;
workstation(raisedDeskRowX, windowDeskZ, 90);
workstation(raisedDeskRowX, windowDeskZ + DESK_WIDTH, 90);
workstation(raisedDeskRowX, windowDeskZ + 2 * DESK_WIDTH, 90, { whiteBack: true, standing: true });
add('desks', 'walking_pad.glb', firstBankX - 0.42, 0, windowDeskZ + 2.5 * DESK_WIDTH, 90);

// The remaining banks use the long wing's local axes.
const wingStart = out.length;
// From 0:37 to 0:43 the aisle runs along the ends of paired rows, beside the glass.
const aisleWidth = 1.75;
const aisleDeskX = GLASS_ROOMS[0].minX - aisleWidth - DESK_WIDTH / 2;
const windowDeskX = aisleDeskX - 2 * DESK_WIDTH;
const rowsToKitchen = [
  { z: -11.85, count: 3, raised: 2, whiteBack: 1 },
  { z: -15.85, count: 3, raised: 1, whiteBack: 2, shelf: true },
  { z: -20.35, count: 3, raised: 1, whiteBack: 2 },
  { z: -25.20, count: 2, raised: -1, whiteBack: 1 },
];
for (const { z, count, raised, whiteBack, shelf } of rowsToKitchen) {
  for (let seat = 0; seat < count; seat++) {
    const x = windowDeskX + seat * DESK_WIDTH;
    workstation(x, z + 0.40, 0, { dual: seat === 0, standing: seat === raised, shelf: shelf && seat === raised });
    workstation(x, z - 0.40, 180, { whiteBack: seat === whiteBack });
  }
}
// Two facing banks of three in the return wing, parallel to the long-wing desks.
for (const bankX of [-5.4, 1.15]) {
  for (const offset of [-1.60, 0, 1.60]) {
    workstation(bankX + offset, -33.15 + 0.40, 0, { dual: offset === 0 });
    workstation(bankX + offset, -33.15 - 0.40, 180, { whiteBack: offset === 1.60 });
  }
}
// The pot's back touches the 0.50 m pier. Its fitted GLB is centered in its 0.30 m depth.
for (const [x, z] of COLUMNS) add('desks', 'wall_planter.glb', x + 0.25 + 0.15, 1.76, z, 90, flat);
// Along the fixed pane between the doorways, wheels just inside the aisle.
add('desks', 'rolling_whiteboard.glb', GLASS_ROOMS[0].minX - 0.32, 0, GLASS_ROOMS[0].minZ + 2.48, -90);
// The exit sign hangs on the shared sofa wall just before the turn.
add('desks', 'exit_sign.glb', GLASS_ROOMS[0].minX + 0.55, 2.48, GLASS_ROOMS[0].maxZ + 0.12, 0, flat);
add('desks', 'fire_extinguisher_sign.glb', COLUMNS[0][0] + 0.27, 1.3, COLUMNS[0][1], 90, flat);

// Lounge seating faces the bay windows at the outside of the turn.
add('lounge', 'sectional_sofa.glb', -12.0, 0, -30.95, 180);
add('lounge', 'marble_coffee_table.glb', -12.46, 0, -32.5);
add('lounge', 'marble_coffee_table.glb', -11.48, 0, -32.5);
for (const x of [-12.67, -11.02]) add('lounge', 'tv_rolling_stand.glb', x, 0, -34.4);
add('lounge', 'beanbag.glb', -10.0, 0, -34.1);
add('lounge', 'printer_bench.glb', -13.5, 0, -29.4, 90);

for (const room of [TEAM_OFFICE, RETURN_MEETING]) {
  const z = (room.minZ + room.maxZ) / 2;
  add('meeting', 'dining_table_wood.glb', (room.minX + room.maxX) / 2, 0, z);
  for (const x of [(room.minX + room.maxX) / 2 - 0.55, (room.minX + room.maxX) / 2 + 0.55]) {
    add('meeting', 'office_chair_mesh.glb', x, 0, z + 0.78, 180);
    add('meeting', 'office_chair_mesh.glb', x, 0, z - 0.78);
  }
}

// A single workstation faces the back wall, leaving the aisle-side doorway clear.
for (const room of SINGLE_OFFICES) {
  workstation(room.maxX - 0.70, (room.minZ + room.maxZ) / 2, -90, { zone: 'office' });
}

// The sage bench backs onto the desk aisle. Either end gives access to the kitchen.
const diningZ = KITCHEN.minZ + 3.3;
const kitchenProp = (file, inset, y, z, rot = 0, extra) =>
  add('kitchen', file, KITCHEN.minX + inset, y, z, rot, extra);
for (const offset of [-1.01,1.01])
  kitchenProp('green_booth.glb', 0.36, 0, diningZ+offset, 90);
kitchenProp('dining_table_wood_kitchen.glb', 1.26, 0, diningZ, 90);
for (const z of [diningZ - 0.48, diningZ + 0.48])
  kitchenProp('dining_chair_black_kitchen.glb', 2.08, 0, z, -90);
// The reverse view at 1:01 shows a round pedestal at each end of the wood table.
for (const offset of [-1.49,1.49]) {
  kitchenProp('cafe_table_kitchen.glb', 1.22, 0, diningZ+offset);
  if (offset < 0) kitchenProp('cafe_chair_beige.glb', 1.96, 0, diningZ+offset, -90);
  else {
    // Beyond the green bag at 1:01 the cream chair faces the end of the
    // table. Its rounded back rises behind the left half of the pedestal.
    kitchenProp('cafe_chair_beige.glb', 1.37, 0, diningZ+offset+.64, 176);
  }
}

const pier = KITCHEN_PIER;
add('kitchen','wall_planter.glb',pier.x,1.77,pier.z+pier.depth/2+.15,0,flat);
for(const {x,z} of KITCHEN_BINS) add('kitchen','kitchen_pedal_bin.glb',x,0,z);

// A fourth cylinder hangs over the walnut table in the view toward the desks at 0:45.
kitchenProp('pendant_cylinder.glb', 1.29, 2.6, diningZ, 0, flat);

const boothZ = KITCHEN.maxZ - 0.88;
kitchenProp('booth_table.glb', BOOTH_X - KITCHEN.minX, 0, boothZ, 90);
kitchenProp('booth_bench_grey.glb', BOOTH_X - KITCHEN.minX - 0.84, 0, boothZ, 90);
kitchenProp('booth_bench_grey.glb', BOOTH_X - KITCHEN.minX + 0.84, 0, boothZ, -90);
// The illuminated hashtag and its wall wash are part of the booth in Floor.js.
kitchenProp('kitchen_island.glb', 4.55, 0, KITCHEN.minZ + 2.15);
kitchenProp('fridge_steel.glb', 5.92, 0, KITCHEN.maxZ - 0.61, 180);
for (const inset of [3.65, 4.55, 5.45])
  kitchenProp('pendant_cylinder.glb', inset, 2.6, KITCHEN.minZ + 2.15, 0, flat);

for (const prop of out.slice(wingStart)) {
  const [x, y, z] = prop.position;
  const world = deskWing.point({ x, z });
  prop.position = [world.x, y, world.z];
  prop.rotY -= 90;
}
const meetingX = (END_MEETING.minX + END_MEETING.maxX) / 2 - 0.20;
const meetingZ = (END_MEETING.minZ + END_MEETING.maxZ) / 2;
add('meeting', 'cafe_table.glb', meetingX, 0, meetingZ);
add('meeting', 'office_chair_mesh.glb', meetingX - 0.7, 0, meetingZ + 0.23, 110);
add('meeting', 'office_chair_mesh.glb', meetingX + 0.15, 0, meetingZ - 0.78, -10);

const round = (v) => (Array.isArray(v) ? v.map((n) => Math.round(n * 1000) / 1000) : v);
await writeFile(path, JSON.stringify([...layout, ...out.map((e) => ({ ...e, position: round(e.position) }))], null, 1) + '\n');
console.log(`${out.length} floor entries written (${layout.length} kept)`);
