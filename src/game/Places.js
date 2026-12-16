/**
 * Where a game can begin. The start screen lists these (ui/Lobby.js), and the game then loads the
 * one that's chosen and nothing else (game/Loading.js).
 *
 * `world` is the floor a place is on: 'office' (the 17th floor of 201 Spear), or 'lobby' (the
 * street: one world, from the building's own lobby along the waterfront to Pier 39). A place on
 * the street says where you stand and which way you face, in the street's own frame (world/Lobby.js).
 *
 * Nothing here needs three.js: the start screen is up before any of the game's code is fetched.
 */
export const PLACES = {
  office: { name: 'The office', where: '201 Spear · 17th floor', world: 'office', loading: 'Setting up the office', go: 'Enter the office' },
  // The Spear St sidewalk in front of the building's doors, facing them.
  street: { name: 'Spear St', where: 'Outside 201 Spear', world: 'lobby', at: { x: 5.6, z: 12.3, yaw: Math.PI }, loading: 'Heading down to Spear St', go: 'Start on Spear St', tip: 'the office is up the elevator, on 17' },
  // The lawn end of the two courts by One Market (game/Bocce.js), facing down them.
  bocce: { name: 'Bocce courts', where: 'By One Market', world: 'lobby', at: { x: -346.4, z: -121.8, yaw: -Math.PI / 2 }, loading: 'Heading to the bocce courts', go: 'Start at the bocce courts', tip: 'F at a court to play bocce' },
  // Harry Bridges Plaza, facing the Ferry Building across The Embarcadero.
  ferry: { name: 'Ferry Building', where: 'The Embarcadero', world: 'lobby', at: { x: -416, z: -180, yaw: Math.PI }, loading: 'Heading to the Ferry Building', go: 'Start at the Ferry Building' },
  // On the boardwalk inside Pier 39's entrance, looking down it past the shops.
  pier39: { name: 'Pier 39', where: 'Fisherman’s Wharf', world: 'lobby', at: { x: -2572, z: -363, yaw: -Math.PI / 2 }, loading: 'Heading to Pier 39', go: 'Start at Pier 39' },
};

const KEY = 'start';
/** Where you began last time (the office, the first time). */
export const loadStart = () => {
  try {
    const v = localStorage.getItem(KEY);
    return v in PLACES ? v : 'office';
  } catch {
    return 'office';
  }
};
export const saveStart = (id) => {
  try {
    localStorage.setItem(KEY, id);
  } catch {}
};
