// Writes every prop of the office floor except the room shell and the ping-pong table/net into
// public/assets/office/office_layout.json: the game room's furniture, the desks, the lounge, the
// meeting rooms and the kitchen. Re-running replaces what it wrote before (everything but those
// three base entries), so the file always matches this script.
// Laid out from a walkthrough video of the real office (17th floor, 201 Spear St); the rooms
// themselves are Floor.js's. The game room has windows on the west (bays between white piers
// every 3 m, at z … -3, 0, 3 …), the corridor from reception at its south-east (Comfy's doors open into reception from the lift lobby's west side; the desk on your left), the closets and
// the lift lobby east, and opens onto the desks at its north-east.
// Positions are metres, bottom-centre origin, rotY in degrees (0 = front faces +Z).
import { readFile, writeFile } from 'node:fs/promises';

const path = new URL('../public/assets/office/office_layout.json', import.meta.url);
const BASE = /^(room_shell|pingpong_table|pingpong_net)\.glb$/;
const layout = JSON.parse(await readFile(path, 'utf8')).filter((e) => BASE.test(e.file) && !e.zone);
const out = [];
const add = (zone, file, x, y, z, rotY = 0, extra = {}) => out.push({ file, position: [x, y, z], rotY, zone, ...extra });
const flat = { castShadow: false };

// Game room, along the west windows from the south: the foosball table, the duck portrait on
// the pier, the weight rack (Floor.js), the drinks fridge in front of the next pier, the arcade
// basketball past the table's north end, then the glass meeting room (Floor.js) with its
// whiteboard in front.
add('game', 'foosball_table.glb', -3.6, 0, 4.5, 90);
add('game', 'duck_portrait.glb', -3.9, 1.2, 3.0, 90, flat);
add('game', 'drinks_fridge.glb', -3.62, 0, 0.0, 90);
add('game', 'arcade_basketball.glb', -2.75, 0, -2.0, 90);
add('game', 'potted_tree.glb', -3.55, 0, -4.4, 40);
add('game', 'rolling_whiteboard.glb', -2.2, 0, -6.25, 0);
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
add('game', 'sofa.glb', 2.68, 0, -2.6, -90);
add('game', 'wall_tv.glb', 3.08, 1.3, -2.6, -90, flat);
add('game', 'ladder_shelf.glb', 2.85, 0, -4.55, -90);
add('game', 'paddle_rack.glb', 3.08, 1.2, -0.4, -90, flat);
add('game', 'fire_extinguisher_sign.glb', 3.09, 1.3, 0.6, -90, flat);
add('game', 'wall_posters.glb', 3.08, 1.6, 2.1, -90, flat);
add('game', 'coat_rack.glb', 2.8, 0, 3.75); // at the corridor's mouth
add('corridor', 'wall_posters.glb', 4.28, 1.6, 7.08, -90, flat); // by the closet doors
// Mustard swivel chairs in a row down the corridor, against the conference room's glass.
for (const [x, z] of [[3.07, 7.2], [2.91, 8.0], [2.74, 8.8]]) add('corridor', 'lounge_chair.glb', x, 0, z, 160, { tint: '#b08a3a' });
add('game', 'exit_sign.glb', 3.8, 2.55, 3.52, 0, flat); // at the corridor's end

// The north-west meeting room: a round table, two chairs.
add('meeting', 'cafe_table.glb', -2.6, 0, -8.2);
add('meeting', 'office_chair_mesh.glb', -3.3, 0, -8.2, 90);
add('meeting', 'office_chair_mesh.glb', -1.9, 0, -8.2, -90);

// Reception, through Comfy's doors (Floor.js: the slatted desk on your left, the black cabinet,
// the glass rooms). Ahead-left, the cream sofa faces the doors across two round coffee tables on a
// rug, two green swivel chairs on its right, TVs on stands and globe lamps behind it, globe
// pendants over it. Straight ahead, a round table with black chairs in the window nook.
add('reception', 'sectional_sofa.glb', -2.2, 0, 16.3, 160);
add('reception', 'marble_coffee_table.glb', -1.8, 0, 15.2);
add('reception', 'lounge_chair.glb', -0.5, 0, 14.7, -47, { tint: '#46684f' }); // green velvet
add('reception', 'lounge_chair.glb', -0.3, 0, 16.0, -81, { tint: '#46684f' });
for (const [x, z] of [[-2.3, 15.0], [-1.7, 15.5], [-1.2, 15.0]]) add('reception', 'pendant_light.glb', x, 2.85, z);
for (const x of [-2.9, -1.5]) add('reception', 'tv_rolling_stand.glb', x, 0, 16.95, 180);
add('reception', 'floor_lamp_paper.glb', -3.75, 0, 16.7);
add('reception', 'floor_lamp_paper.glb', -0.8, 0, 16.85);
add('reception', 'cafe_table.glb', -3.3, 0, 12.95); // the window nook
add('reception', 'dining_chair_black.glb', -2.7, 0, 12.95, -90);
add('reception', 'dining_chair_black.glb', -3.4, 0, 13.55, 180);
add('reception', 'exit_sign.glb', 4.38, 2.55, 14.1, -90, flat); // over Comfy's doors
// The Latent Space, the small glass room in the far corner by the windows: a round table, two
// chairs, a whiteboard.
add('reception', 'cafe_table.glb', -3.2, 0, 11.5);
add('reception', 'office_chair_mesh.glb', -3.2, 0, 10.95, 0);
add('reception', 'office_chair_mesh.glb', -2.6, 0, 11.7, -90);
add('reception', 'rolling_whiteboard.glb', -1.95, 0, 11.4, -90);

// The conference room behind the game room: a long table (two pushed together) running parallel
// to the corridor, chairs down both sides.
for (const z of [6.85, 8.55]) add('conference', 'dining_table_wood.glb', -0.7, 0, z, 90);
for (const z of [6.7, 7.7, 8.7]) {
  add('conference', 'office_chair_mesh.glb', -1.55, 0, z, 90);
  add('conference', 'office_chair_mesh.glb', 0.15, 0, z, -90);
}

// The lift lobby: exit signs at both ends.
add('elevators', 'exit_sign.glb', 4.62, 2.5, 14.1, 90, flat);
add('elevators', 'exit_sign.glb', 6.05, 2.5, -6.48, 0, flat);

// Open desk area: back-to-back rows of standing desks between the west windows and the walkway
// along the meeting rooms; the first and third rows stop short of the north-west meeting room and
// the lounge.
// (Rows 4 m apart leave an aisle between the chairs; pillars stand in it, Floor.js COLUMNS.)
const DESK_X = [-2.4, -0.8, 0.8, 2.4];
for (const [rz, xs] of [[-9.8, DESK_X.slice(2)], [-13.8, DESK_X], [-17.8, DESK_X.slice(2)]]) {
  for (const x of xs) {
    const i = DESK_X.indexOf(x);
    for (const side of [1, -1]) {
      const z = rz + side * 0.4; // the desk's centre; it faces away from the spine
      const rot = side > 0 ? 0 : 180; // desk and screen face the person, who faces the spine
      add('desks', 'standing_desk.glb', x, 0, z, rot);
      add('desks', (i + (side > 0 ? 0 : 1)) % 3 ? 'monitor_black.glb' : 'monitor_white.glb', x, 0.74, rz + side * 0.12, rot, flat);
      // The chair sits on the spine side of the desk and turns to face it (its seat faces +Z like the other props).
      add('desks', 'office_chair_mesh.glb', x, 0, rz + side * 1.3, side > 0 ? 180 : 0);
    }
  }
}
// Planters on the east faces of the pillars (Floor.js COLUMNS), signs, a whiteboard in the walkway.
for (const [x, z] of [[-2.7, -11.8], [2.1, -11.8], [-1.5, -15.8], [2.1, -15.8]]) add('desks', 'wall_planter.glb', x, 1.5, z, 90, flat);
add('desks', 'rolling_whiteboard.glb', 4.35, 0, -19.4, -90);
add('desks', 'exit_sign.glb', 1.2, 3.05, -6.72, 180, flat); // on the bulkhead over the opening
add('desks', 'fire_extinguisher_sign.glb', -3.46, 1.3, -11.8, -90, flat);

// Lora Lounge, the north-west corner (windows on two sides): the sofa faces the TV on its
// rolling stand, the 3D printer by the west windows.
add('lounge', 'sectional_sofa.glb', -1.9, 0, -17.3, 180);
add('lounge', 'marble_coffee_table.glb', -2.6, 0, -19.0);
add('lounge', 'marble_coffee_table.glb', -1.2, 0, -19.0);
add('lounge', 'tv_rolling_stand.glb', -1.9, 0, -20.1);
add('lounge', 'potted_tree.glb', -0.3, 0, -20.0);
add('lounge', 'floor_lamp_paper.glb', -3.6, 0, -20.0);
add('lounge', 'printer_bench.glb', -3.55, 0, -17.0, 90); // the 3D printer

// Two glass meeting rooms off the walkway (x 4.8 … 8; Floor.js MEET).
for (const cz of [-13.4, -18.1]) {
  add('meeting', 'cafe_table.glb', 6.4, 0, cz);
  add('meeting', 'cafe_chair.glb', 5.75, 0, cz, 90);
  add('meeting', 'cafe_chair.glb', 7.05, 0, cz, -90);
}

// Kitchen + dining (x 8 … 17): inside, against the core, no windows. The island and pendants,
// the counter along the south wall (Floor.js), the grey booth under the # neon on the purple wall.
add('kitchen', 'kitchen_island.glb', 12.25, 0, -9.4);
add('kitchen', 'fridge_steel.glb', 16.15, 0, -7.12, 180);
for (const x of [11.25, 12.25, 13.25]) add('kitchen', 'pendant_cylinder.glb', x, 2.6, -9.4, 0, flat);
add('kitchen', 'booth_bench_grey.glb', 16.25, 0, -12.95, 0);
add('kitchen', 'booth_table.glb', 16.25, 0, -12.2);
add('kitchen', 'booth_bench_grey.glb', 16.25, 0, -11.45, 180);
add('kitchen', 'duck_plush.glb', 16.1, 0.75, -12.2, -90);
add('kitchen', 'hashtag_neon.glb', 16.97, 1.45, -12.2, -90, flat);
add('kitchen', 'green_booth.glb', 10.3, 0, -13.65, 0);
add('kitchen', 'green_booth.glb', 10.3, 0, -14.35, 180);
add('kitchen', 'booth_table.glb', 10.3, 0, -12.75);
add('kitchen', 'booth_table.glb', 10.3, 0, -15.25);
add('kitchen', 'dining_table_wood.glb', 13.4, 0, -15.0, 90);
for (const z of [-15.6, -15.0, -14.4]) {
  add('kitchen', 'dining_chair_black.glb', 12.6, 0, z, 90);
  add('kitchen', 'dining_chair_black.glb', 14.2, 0, z, -90);
}
for (const x of [11.0, 14.2]) {
  add('kitchen', 'cafe_table.glb', x, 0, -18.4);
  add('kitchen', 'cafe_chair_beige.glb', x - 0.65, 0, -18.4, 90);
  add('kitchen', 'cafe_chair_beige.glb', x + 0.65, 0, -18.4, -90);
}
add('kitchen', 'coffee_bar.glb', 12.6, 0, -20.17);
add('kitchen', 'high_top_table.glb', 15.9, 0, -17.6);
add('kitchen', 'shop_stool.glb', 15.9, 0, -18.2);
add('kitchen', 'shop_stool.glb', 15.9, 0, -17.0, 180);
add('kitchen', 'shop_stool.glb', 15.3, 0, -17.6, 90);

const round = (v) => (Array.isArray(v) ? v.map((n) => Math.round(n * 1000) / 1000) : v);
await writeFile(path, JSON.stringify([...layout, ...out.map((e) => ({ ...e, position: round(e.position) }))], null, 1) + '\n');
console.log(`${out.length} floor entries written (${layout.length} kept)`);
