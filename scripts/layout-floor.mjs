// Writes every prop of the office floor except the room shell and the ping-pong table/net into
// public/assets/office/office_layout.json: the game room's furniture, the desks, the lounge, the
// meeting rooms and the kitchen. Re-running replaces what it wrote before (everything but those
// three base entries), so the file always matches this script.
// Laid out from a walkthrough video of the real office (17th floor, 201 Spear St): the game room
// is a building corner with windows west and south, open onto the desks to the north.
// Positions are metres, bottom-centre origin, rotY in degrees (0 = front faces +Z).
import { readFile, writeFile } from 'node:fs/promises';

const path = new URL('../public/assets/office/office_layout.json', import.meta.url);
const BASE = /^(room_shell|pingpong_table|pingpong_net)\.glb$/;
const layout = JSON.parse(await readFile(path, 'utf8')).filter((e) => BASE.test(e.file) && !e.zone);
const out = [];
const add = (zone, file, x, y, z, rotY = 0, extra = {}) => out.push({ file, position: [x, y, z], rotY, zone, ...extra });
const flat = { castShadow: false };

// Game room. The north side is open onto the desks except a short wall (x 0.4 … 7.5) with the TV,
// and under it the orange sofa, the ladder shelf at its open end.
add('game', 'wall_tv.glb', 2.3, 1.25, -6.5, 0, flat);
add('game', 'sofa.glb', 2.3, 0, -5.98, 0);
add('game', 'ladder_shelf.glb', 0.85, 0, -6.25, 0);
add('game', 'lounge_chair.glb', 4.5, 0, -5.6, -15);
add('game', 'coat_rack.glb', 5.9, 0, -6.05);
add('game', 'wall_posters.glb', 5.6, 1.6, -6.5, 0, flat);
add('game', 'exit_sign.glb', 6.6, 2.55, -6.5, 0, flat);
// The east wall is the core: the elevator, the paddles, a tree, the whiteboard in the far corner.
add('game', 'paddle_rack.glb', 7.44, 1.2, -1.2, -90, flat);
add('game', 'fire_extinguisher_sign.glb', 7.47, 1.3, -3.6, -90, flat);
add('game', 'potted_tree.glb', 7.0, 0, -2.6);
add('game', 'rolling_whiteboard.glb', 6.3, 0, 5.9, 180);
// West windows, by the table's far end: the drinks fridge and the arcade basketball.
add('game', 'drinks_fridge.glb', -7.12, 0, -1.5, 90);
add('game', 'arcade_basketball.glb', -6.25, 0, -3.5, 90);
add('game', 'potted_tree.glb', -7.0, 0, 1.2, 40);
// The south-west corner: two round café tables (chess and cards), the foosball table against the
// south windows, the duck portrait on the pillar between them.
for (const z of [2.9, 4.9]) {
  add('game', 'cafe_table.glb', -5.6, 0, z);
  add('game', 'cafe_chair.glb', -6.25, 0, z, 90);
  add('game', 'cafe_chair.glb', -4.95, 0, z, -90);
  add('game', 'pendant_light.glb', -5.6, 2.6, z);
}
add('game', 'foosball_table.glb', -2.1, 0, 6.0, 0); // right against the glass, clear of the table's south end
add('game', 'duck_portrait.glb', -3.6, 1.2, 5.94, 180, flat);

// Open desk area: back-to-back rows of standing desks between the west windows and the walkway
// along the meeting rooms; the third row stops short of the lounge.
// (Rows 4 m apart leave an aisle between the chairs; pillars stand in it, Floor.js COLUMNS.)
const DESK_X = [-5.6, -4, -2.4, -0.8, 0.8, 2.4];
for (const [rz, xs] of [[-9.8, DESK_X], [-13.8, DESK_X], [-17.8, DESK_X.slice(3)]]) {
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
for (const [x, z] of [[-4.3, -11.8], [2.1, -11.8], [-1.5, -15.8], [2.1, -15.8]]) add('desks', 'wall_planter.glb', x, 1.5, z, 90, flat);
add('desks', 'rolling_whiteboard.glb', 4.35, 0, -19.4, -90);
add('desks', 'exit_sign.glb', -3.6, 2.64, -6.72, 180, flat); // on the bulkhead over the opening
add('desks', 'fire_extinguisher_sign.glb', -5.06, 1.3, -11.8, -90, flat);

// Lora Lounge, the north-west corner (windows on two sides): the sofa faces the TV on its
// rolling stand, with the windows behind it.
add('lounge', 'sectional_sofa.glb', -5.0, 0, -17.2, 180);
add('lounge', 'marble_coffee_table.glb', -5.8, 0, -19.0);
add('lounge', 'marble_coffee_table.glb', -4.2, 0, -19.0);
add('lounge', 'tv_rolling_stand.glb', -5.0, 0, -20.1);
add('lounge', 'potted_tree.glb', -3.0, 0, -20.0);
add('lounge', 'floor_lamp_paper.glb', -7.05, 0, -20.1);
add('lounge', 'kids_bookshelf.glb', -2.6, 0, -18.8, -90);
add('lounge', 'beanbag.glb', -3.45, 0, -17.6, -120);
add('lounge', 'printer_bench.glb', -7.1, 0, -19.0, 90); // the 3D printer, by the west windows
add('lounge', 'shop_stool.glb', -6.35, 0, -19.0, -90);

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
