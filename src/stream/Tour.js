/**
 * The stream's tour (stream/Stream.js walks it, round and round): up to the office, then down and
 * out along the water to Pier 39, and back. All of it inside the game's own border. A stop is
 * somewhere to walk to, and perhaps something to do there.
 *
 *   world   the floor it's on: 'lobby' (the street: one world, from 201 Spear's own lobby to
 *           Pier 39) or 'office' (the 17th floor)
 *   at      [x, z] in that floor's frame; or 'elevator', 'table', 'bocce' (asked of the game when
 *           it's wanted, so they're right wherever those have been put)
 *   fine    the way there is indoors: found on a finer grid, through doorways
 *   pace    0 a walk (the usual), 1 a jog
 *   linger  stop here and look round, for about this long (s)
 *   look    while lingering, turn to face this point first: [x, z]
 *   act     'up' / 'down' (the elevator), 'pingpong', 'bocce'
 *
 * The points are only where to aim for. Each is taken to the nearest place that can be walked to
 * from where the walker is (stream/Nav.js), so the tour still goes round when the street's been
 * built on since: Codex adds to it every few minutes.
 */
export const TOUR = [
  // 201 Spear: in off the street, through the lobby, and up.
  { id: 'spear-door', world: 'lobby', at: [5.6, 12.3], fine: true, linger: 5, look: [5.6, 4] },
  { id: 'lobby', world: 'lobby', at: [6.0, 7.4], fine: true, linger: 10 },
  { id: 'lift-up', world: 'lobby', at: 'elevator', fine: true, act: 'up' },
  // The 17th floor.
  { id: 'reception', world: 'office', at: [5.5, 10.6], fine: true, linger: 9 },
  { id: 'game-room', world: 'office', at: [0.6, 3.9], fine: true, linger: 6 },
  { id: 'table', world: 'office', at: 'table', fine: true, act: 'pingpong' },
  { id: 'desk-aisle', world: 'office', at: [0, -10.8], fine: true, linger: 6 },
  { id: 'kitchen', world: 'office', at: [17.6, -5.6], fine: true, linger: 9 },
  { id: 'lounge', world: 'office', at: [28.6, -12.4], fine: true, linger: 8 },
  { id: 'lift-down', world: 'office', at: 'elevator', fine: true, act: 'down' },
  // Out onto Spear St, and round the corner onto Howard.
  { id: 'spear-out', world: 'lobby', at: [5.6, 12.6], fine: true },
  { id: 'spear-howard', world: 'lobby', at: [-14.5, 12.4], linger: 9, look: [-60, 40] },
  { id: 'howard', world: 'lobby', at: [-15.2, -60] },
  { id: 'howard-steuart', world: 'lobby', at: [-15, -94], linger: 6 },
  { id: 'steuart', world: 'lobby', at: [-129.8, -96] },
  // One Market: the courts, and a game on them.
  { id: 'bocce', world: 'lobby', at: 'bocce', act: 'bocce', linger: 6 },
  // The Ferry Building: across the plaza, through its hall, out to the water.
  { id: 'harry-bridges', world: 'lobby', at: [-416.2, -180], linger: 12, look: [-412, -246] },
  { id: 'ferry-portico', world: 'lobby', at: [-414.8, -231.8], linger: 5 },
  { id: 'ferry-hall', world: 'lobby', at: [-408, -261.8], linger: 8 },
  { id: 'ferry-bayside', world: 'lobby', at: [-405, -290.2], linger: 12, look: [-380, -420] },
  // North along the Embarcadero.
  { id: 'pier-1', world: 'lobby', at: [-589.5, -302.2], linger: 6 },
  { id: 'pier-3', world: 'lobby', at: [-739.5, -297] },
  { id: 'pier-5', world: 'lobby', at: [-810.8, -299.2] },
  { id: 'pier-7', world: 'lobby', at: [-846, -420], linger: 8 },
  { id: 'pier-7-end', world: 'lobby', at: [-823, -571], linger: 14, look: [-700, -700] }, // (by the rail at the tip, with the deck behind for the camera)
  { id: 'broadway', world: 'lobby', at: [-935.2, -312.8] },
  { id: 'pier-9', world: 'lobby', at: [-1029.8, -330.8], linger: 5 },
  { id: 'exploratorium', world: 'lobby', at: [-1136.3, -351], linger: 8 },
  { id: 'fog-bridge', world: 'lobby', at: [-1182.8, -465.8], linger: 12 },
  { id: 'pier-17', world: 'lobby', at: [-1242, -381] },
  { id: 'pier-23', world: 'lobby', at: [-1430.2, -411], linger: 7 },
  { id: 'cruise-terminal', world: 'lobby', at: [-1601.2, -474.8], linger: 12 },
  { id: 'pier-29', world: 'lobby', at: [-1763.2, -429.8] },
  { id: 'pier-31', world: 'lobby', at: [-1890.8, -437.2] },
  { id: 'alcatraz-landing', world: 'lobby', at: [-1979.2, -453], linger: 12, look: [-1960, -700] },
  { id: 'pier-35', world: 'lobby', at: [-2130, -401.2] },
  { id: 'rudy-park', world: 'lobby', at: [-2276.2, -369.8], linger: 10 },
  { id: 'aquarium', world: 'lobby', at: [-2421.8, -318], linger: 6 },
  { id: 'pier-39', world: 'lobby', at: [-2571.8, -363], linger: 14 },
  { id: 'pier-39-walk', world: 'lobby', at: [-2619.8, -375], linger: 12 },
  // And back the way it came, at a jog, with a breather now and then.
  { id: 'back-rudy-park', world: 'lobby', at: [-2276.2, -369.8], pace: 1 },
  { id: 'back-cruise-terminal', world: 'lobby', at: [-1601.2, -474.8], pace: 1, linger: 8 },
  { id: 'back-pier-17', world: 'lobby', at: [-1242, -381], pace: 1 },
  { id: 'back-pier-7', world: 'lobby', at: [-852, -318], pace: 1, linger: 8 },
  { id: 'back-ferry', world: 'lobby', at: [-405, -290.2], pace: 1 },
  { id: 'back-harry-bridges', world: 'lobby', at: [-416.2, -180], pace: 1, linger: 8 },
  { id: 'back-steuart', world: 'lobby', at: [-129.8, -96], pace: 1 },
  { id: 'back-howard', world: 'lobby', at: [-15.2, -60], pace: 1 },
  { id: 'back-spear', world: 'lobby', at: [-14.5, 12.4] },
];

/**
 * Which of the haiku's places a spot belongs to (public/stream/haiku.json is grouped by these):
 * 'office', 'spear', 'bocce', 'ferry', 'embarcadero', 'pier39'. `zone`: the id the street (or the
 * office) gives the ground there.
 */
export function placeOf(world, zone = '', x = 0) {
  if (world !== 'lobby') return 'office';
  if (zone === 'lobby' || zone === 'cafe') return 'office';
  if (zone === 'embarcadero-plaza' || zone === 'one-market') return 'bocce';
  if (zone.startsWith('ferry') || zone === 'harry-bridges-plaza' || zone === 'south-basin') return 'ferry';
  if (zone.startsWith('pier-39') || zone === 'aquarium-plaza' || x < -2400) return 'pier39';
  if (x > -205 && ['street', 'howard', 'steuart', 'mission', 'ozumo', 'robata'].includes(zone)) return 'spear';
  return 'embarcadero';
}

/** The office's rooms, by the ids world/Floor.js gives them (the street names its own: Lobby.zoneAt). */
export const ROOMS = {
  game: 'Game room',
  corridor: 'Corridor',
  elevators: 'Lift lobby',
  reception: 'Reception',
  conference: 'Conference room',
  meeting: 'Meeting room',
  desks: 'Desks',
  office: 'Office',
  lounge: 'Lora Lounge',
  kitchen: 'Kitchen',
};
