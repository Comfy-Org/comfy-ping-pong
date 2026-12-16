/**
 * The stream's tour (stream/Stream.js walks it, round and round): from 201 Spear's lobby out into
 * San Francisco, along the water to Pier 39, and back to the lobby. All of it is on the street, the
 * one world that runs from the lobby to Pier 39, inside the game's own border: the stream doesn't
 * take the elevator, so there's no office in it. A stop is somewhere to walk to, and perhaps
 * something to do there.
 *
 *   at      [x, z] in the street's frame; or 'bocce' (asked of the game when it's wanted, so it's
 *           right wherever the courts have been put)
 *   fine    the way there is indoors: found on a finer grid, through doorways
 *   pace    0 a walk (the usual), 1 a jog
 *   linger  stop here and look round, for about this long (s)
 *   look    while lingering, turn to face this point first: [x, z]
 *   act     'bocce'
 *
 * The points are only where to aim for. Each is taken to the nearest place that can be walked to
 * from where the walker is (stream/Nav.js), so the tour still goes round when the street's been
 * built on since: Codex adds to it every few minutes.
 *
 * The ids are remembered (Stream.js keeps the stop the walk has got to, to carry on from it when
 * the page is loaded again): a stop that's renamed is one the walk can't be picked up at.
 */
export const TOUR = [
  // 201 Spear's lobby: where it begins, and where each time round ends.
  { id: 'lobby', at: [6.0, 7.4], fine: true, linger: 10 },
  // Out through the doors onto Spear St, and round the corner onto Howard.
  { id: 'spear-out', at: [5.6, 12.6], fine: true },
  { id: 'spear-howard', at: [-14.5, 12.4], linger: 9, look: [-60, 40] },
  { id: 'howard', at: [-15.2, -60] },
  { id: 'howard-steuart', at: [-15, -94], linger: 6 },
  { id: 'steuart', at: [-129.8, -96] },
  // One Market: the courts, and a game on them.
  { id: 'bocce', at: 'bocce', act: 'bocce', linger: 6 },
  // The Ferry Building: across the plaza, through its hall, out to the water.
  { id: 'harry-bridges', at: [-416.2, -180], linger: 12, look: [-412, -246] },
  { id: 'ferry-portico', at: [-414.8, -231.8], linger: 5 },
  { id: 'ferry-hall', at: [-408, -261.8], linger: 8 },
  { id: 'ferry-bayside', at: [-405, -290.2], linger: 12, look: [-380, -420] },
  // North along the Embarcadero.
  { id: 'pier-1', at: [-589.5, -302.2], linger: 6 },
  { id: 'pier-3', at: [-739.5, -297] },
  { id: 'pier-5', at: [-810.8, -299.2] },
  { id: 'pier-7', at: [-846, -420], linger: 8 },
  { id: 'pier-7-end', at: [-823, -571], linger: 14, look: [-700, -700] }, // (by the rail at the tip, with the deck behind for the camera)
  { id: 'broadway', at: [-935.2, -312.8] },
  { id: 'pier-9', at: [-1029.8, -330.8], linger: 5 },
  { id: 'exploratorium', at: [-1136.3, -351], linger: 8 },
  { id: 'fog-bridge', at: [-1182.8, -465.8], linger: 12 },
  { id: 'pier-17', at: [-1242, -381] },
  { id: 'pier-23', at: [-1430.2, -411], linger: 7 },
  { id: 'cruise-terminal', at: [-1601.2, -474.8], linger: 12 },
  { id: 'pier-29', at: [-1763.2, -429.8] },
  { id: 'pier-31', at: [-1890.8, -437.2] },
  { id: 'alcatraz-landing', at: [-1979.2, -453], linger: 12, look: [-1960, -700] },
  { id: 'pier-35', at: [-2130, -401.2] },
  { id: 'rudy-park', at: [-2276.2, -369.8], linger: 10 },
  { id: 'aquarium', at: [-2421.8, -318], linger: 6 },
  { id: 'pier-39', at: [-2571.8, -363], linger: 14 },
  { id: 'pier-39-walk', at: [-2619.8, -375], linger: 12 },
  // And back the way it came, at a jog, with a breather now and then.
  { id: 'back-rudy-park', at: [-2276.2, -369.8], pace: 1 },
  { id: 'back-cruise-terminal', at: [-1601.2, -474.8], pace: 1, linger: 8 },
  { id: 'back-pier-17', at: [-1242, -381], pace: 1 },
  { id: 'back-pier-7', at: [-852, -318], pace: 1, linger: 8 },
  { id: 'back-ferry', at: [-405, -290.2], pace: 1 },
  { id: 'back-harry-bridges', at: [-416.2, -180], pace: 1, linger: 8 },
  { id: 'back-steuart', at: [-129.8, -96], pace: 1 },
  { id: 'back-howard', at: [-15.2, -60], pace: 1 },
  { id: 'back-spear', at: [-14.5, 12.4] },
  // In off the street again, to the lobby.
  { id: 'spear-door', at: [5.6, 12.3], fine: true, linger: 5, look: [5.6, 4] },
];
