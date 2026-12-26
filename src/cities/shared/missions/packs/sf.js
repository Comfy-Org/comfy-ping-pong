/**
 * A start on San Francisco's pack. IT ISN'T SWITCHED ON: San Francisco's manifest doesn't name it,
 * so nothing of it (or of this framework) is fetched there, and the city is exactly as it was.
 * It's here to show that the schema takes a second city as it is, and tests/missions.test.mjs
 * holds it to every rule Norfolk's is held to.
 *
 * To switch it on, add one line to cities/sf/index.js:
 *
 *   missions: () => import('../shared/missions/packs/sf.js'),
 *
 * (or move this file to cities/sf/ and name it there: a pack may live wherever its city likes).
 * boot.js does the rest, as it does for Norfolk.
 *
 * It keeps to the street's world ('lobby': from the building's doors along the water to Pier 39),
 * and to places the stream already walks to (stream/Tour.js), said in plain words for what's there.
 * Nothing upstairs, and nothing of the building the street begins at: schema.js would refuse it.
 * San Francisco's piers are their numbers, and those are the only numbers a pack may say (privacy.js).
 */
export const pack = {
  city: 'sf',
  title: 'Waterfront finds',
  /** The game's border, as the walk keeps to it (stream/Tour.js: BORDER). */
  bounds: { minX: -2700, maxX: 60, minZ: -600, maxZ: 40 },
  entries: [
    {
      id: 'bocce-courts', kind: 'discovery', title: 'Bocce Courts',
      note: 'Two courts of crushed shell, and a lawn to watch from.',
      hint: 'Somewhere to roll a ball, by the plaza',
      trigger: { type: 'near', at: [-346.4, -121.8], r: 12 },
    },
    {
      id: 'clock-tower', kind: 'discovery', title: 'The Clock Tower',
      note: 'A clock tower over the water, and an arcade through to the bay.',
      hint: 'The clock tower at the foot of the street',
      trigger: { type: 'near', at: [-414.8, -231.8], r: 16 },
    },
    {
      id: 'pier-7', kind: 'discovery', title: 'Pier 7',
      note: 'A long timber pier with lamps the whole way out.',
      hint: 'Planks and lamps, out over the bay',
      trigger: { type: 'near', at: [-846, -420], r: 14 },
    },
    {
      id: 'mist-bridge', kind: 'discovery', title: 'The Mist Bridge',
      note: 'A footbridge that breathes out mist.',
      hint: 'Mist over the water, further along',
      trigger: { type: 'near', at: [-1182.8, -465.8], r: 12 },
    },
    {
      id: 'pier-39', kind: 'discovery', title: 'Pier 39',
      note: 'A boardwalk, and the bay beyond the end of it.',
      hint: 'As far along the water as the street goes',
      trigger: { type: 'near', at: [-2571.8, -363], r: 16 },
    },
    {
      // Standing still at the far end of Pier 7.
      id: 'end-of-the-pier', kind: 'egg', title: 'End of the Line',
      note: 'Stood at the end of the pier until the city went quiet.',
      trigger: { type: 'near', at: [-823, -571], r: 6, dwell: 5, still: true },
      effect: ['ding', 'gull'],
    },
    {
      id: 'the-long-walk', kind: 'mission', title: 'The Long Walk',
      note: 'The whole waterfront, one end to the other.',
      order: 'sequence',
      steps: [
        { title: 'The clock tower', trigger: { type: 'near', at: [-414.8, -231.8], r: 16 } },
        { title: 'Pier 7', trigger: { type: 'near', at: [-846, -420], r: 14 } },
        { title: 'Pier 39', trigger: { type: 'near', at: [-2571.8, -363], r: 16 } },
      ],
    },
  ],
};

export default pack;
