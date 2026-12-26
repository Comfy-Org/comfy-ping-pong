/**
 * Norfolk's pack: what there is to find round Scope Plaza and on the way down to the river
 * (cities/norfolk/index.js names this file as the city's `missions`). A start on it, not the whole
 * of it: thirteen places, five Easter eggs and three missions.
 *
 * Everything is where the scene has it, in the scene's own frame (cities/norfolk/frame.js: +x
 * east-south-east, +z south-south-west, metres). Each point is on ground a walker can get to from
 * the plaza, which tests/missions-test.mjs walks out and checks; most are the stream's own stops
 * (cities/norfolk/tour.js).
 *
 * What it says is what's there, in plain words: "The Great Dome", not the building's name. No
 * business, no person, nothing lettered, no number (schema.js refuses a pack that has one).
 * Nothing's placed indoors: the city is its streets.
 */

/** Where the arena's dome is, and how far out the walk round it runs (m): outside the buttresses' feet. */
const DOME = [-14.8, -37.1];
const ROUND = 64;
/** The pool's rim, and a stride beyond it all the way round: [minX, minZ, maxX, maxZ]. */
const POOLSIDE = [-39.5, 44.5, 9.5, 78.5];
/** A point on that walk, `quarter` quarter-turns round from its north side. */
const side = (quarter) => [DOME[0] + Math.round(Math.sin((quarter * Math.PI) / 2)) * ROUND, DOME[1] - Math.round(Math.cos((quarter * Math.PI) / 2)) * ROUND];
/** The two ends of the concert hall's front, at the foot of its steps. */
const FRONT = { north: [46, 38], south: [46, 88] };
const end = (at) => ({ type: 'near', at, r: 5 });

export const pack = {
  city: 'norfolk',
  title: 'Downtown finds',
  /** The city's walk (frame.js: WALK). Every point is inside it. */
  bounds: { minX: -590, maxX: 430, minZ: -430, maxZ: 1100 },
  entries: [
    // ------------------------------------------------------------ the plaza

    {
      id: 'the-plaza', kind: 'discovery', title: 'The Plaza',
      note: 'A stone terrace a few steps above the street, between the arena and the concert hall.',
      trigger: { type: 'zone', id: 'scope-plaza' },
    },
    {
      id: 'great-dome', kind: 'discovery', title: 'The Great Dome',
      note: 'A concrete shell riding on a ring of flying buttresses.',
      hint: 'The round roof north of the plaza',
      // Under its south side, where the doors are: between the buttresses' feet and the pool.
      trigger: { type: 'near', at: [-14.8, 27], r: 9 },
      chunk: 'arena',
    },
    {
      id: 'reflecting-pool', kind: 'discovery', title: 'Reflecting Pool',
      note: 'A long pool with jets playing across it, and the dome standing over it.',
      hint: 'Water, under the dome',
      trigger: { type: 'area', box: POOLSIDE },
    },
    {
      id: 'colonnade', kind: 'discovery', title: 'The Colonnade',
      note: 'Tall piers down the whole front of the concert hall.',
      hint: 'The hall across the plaza',
      trigger: { type: 'near', at: [46, 62], r: 10 },
      chunk: 'hall',
    },
    {
      id: 'open-pavilion', kind: 'discovery', title: 'The Open Pavilion',
      note: 'A roof on slender posts, and nothing under it but shade.',
      hint: 'A roof with no walls, south of the hall',
      trigger: { type: 'near', at: [41, 144], r: 13 },
      chunk: 'pavilion',
    },

    // ------------------------------------------------------------ downtown

    {
      id: 'the-green', kind: 'discovery', title: 'The Green',
      note: 'A lawn in the middle of downtown, its paths meeting at a ring of flowers.',
      hint: 'A lawn, some blocks south',
      trigger: { type: 'zone', id: 'macarthur-center-green' },
    },
    {
      id: 'light-rail', kind: 'discovery', title: 'Light Rail Platform',
      note: 'Rails set flush in the avenue, and a windbreak to wait behind.',
      hint: 'Where the trams stop on the avenue',
      trigger: { type: 'near', at: [-84, 242], r: 12 },
    },
    {
      id: 'theatre-row', kind: 'discovery', title: 'Theatre Row',
      note: 'Marquees lean out over the sidewalk, lamps and all.',
      hint: 'Lamps over a sidewalk, to the west',
      trigger: { type: 'near', at: [-168, 274], r: 14 },
    },
    {
      id: 'domed-memorial', kind: 'discovery', title: 'The Domed Memorial',
      note: 'Columns, a portico and a cupola, set back in a court of its own.',
      hint: 'A second dome, far smaller, to the south',
      trigger: { type: 'near', at: [91, 622], r: 34 },
    },

    // ------------------------------------------------------------ the river

    {
      id: 'riverfront', kind: 'discovery', title: 'The Riverfront',
      note: 'Open water at the foot of the city, and a rail to lean on.',
      hint: 'Where downtown runs out',
      trigger: { type: 'near', at: [-129, 1073], r: 16 },
    },
    {
      id: 'marina', kind: 'discovery', title: 'The Marina',
      note: 'A basin cut into the shore, behind its breakwater.',
      hint: 'East along the water',
      trigger: { type: 'near', at: [16, 1073], r: 16 },
    },
    {
      id: 'festival-lawn', kind: 'discovery', title: 'Festival Lawn',
      note: 'A great sweep of grass facing the river.',
      hint: 'Grass by the river, to the west',
      trigger: { type: 'near', at: [-373, 958], r: 22 },
    },
    {
      id: 'battleship-pier', kind: 'discovery', title: 'Battleship Pier',
      note: 'A grey hull longer than the block it is moored beside.',
      hint: 'Past the lawn, where the river walk ends',
      trigger: { type: 'near', at: [-427.5, 777], r: 16 },
    },

    // ------------------------------------------------------------ Easter eggs

    {
      // F at the pool's south rim.
      id: 'wishing-pool', kind: 'egg', title: 'Wishing Pool',
      note: 'A wish made at the water, and ripples to carry it.',
      trigger: { type: 'interact', at: [-15, 76.8], r: 1.6, label: 'Make a wish' },
      effect: 'ding',
    },
    {
      // F under the middle of the pavilion's roof.
      id: 'curtain-call', kind: 'egg', title: 'Curtain Call',
      note: 'A bow under the pavilion roof, to an empty plaza.',
      trigger: { type: 'interact', at: [41, 144], r: 1.6, label: 'Take a bow' },
      chunk: 'pavilion',
      effect: ['ding', 'cheer', 'confetti'],
    },
    {
      // One end of the hall's front to the other, either way, at a run: the clock starts as you leave the first.
      id: 'overture', kind: 'egg', title: 'Late for the Overture',
      note: 'The length of the colonnade at a dead run.',
      trigger: { type: 'any', of: [
        { type: 'sequence', within: 10, of: [end(FRONT.north), end(FRONT.south)] },
        { type: 'sequence', within: 10, of: [end(FRONT.south), end(FRONT.north)] },
      ] },
      effect: ['ding', 'cheer'],
    },
    {
      // Standing still on the court of blue tile north of the avenue.
      id: 'blue-tiles', kind: 'egg', title: 'Blue Tiles',
      note: 'Stood still on a court of blue tile that most people walk straight past.',
      trigger: { type: 'near', at: [-29, -208], r: 5, dwell: 3, still: true },
    },
    {
      id: 'seen-it-all', kind: 'egg', title: 'Seen It All',
      note: 'Every place downtown has to show, found on foot.',
      hint: 'For whoever finds every place',
      trigger: { type: 'found', kind: 'discovery' },
      effect: ['fanfare', 'confetti', 'dance'],
    },

    // ------------------------------------------------------------ missions

    {
      id: 'plaza-rounds', kind: 'mission', title: 'Plaza Rounds',
      note: 'The three things the plaza is for.',
      // (Each step is one of the places above being found: move the place, and the mission moves with it.)
      steps: [
        { title: 'The dome', trigger: { type: 'found', ids: ['great-dome'] } },
        { title: 'The pool', trigger: { type: 'found', ids: ['reflecting-pool'] } },
        { title: 'The colonnade', trigger: { type: 'found', ids: ['colonnade'] } },
      ],
    },
    {
      // The plaza's second mission: it isn't asked for until the first is done.
      id: 'full-circle', kind: 'mission', title: 'Full Circle',
      note: 'All the way round the dome, outside its buttresses.',
      after: ['plaza-rounds'],
      steps: ['North side', 'East side', 'South side', 'West side'].map((title, quarter) => ({ title, trigger: { type: 'near', at: side(quarter), r: 16 } })),
      effect: ['fanfare', 'confetti'],
    },
    {
      id: 'to-the-river', kind: 'mission', title: 'Down to the River',
      note: 'South through downtown until the street gives out.',
      order: 'sequence',
      steps: [
        { title: 'Theatre Row', trigger: { type: 'near', at: [-168, 274], r: 16 } },
        { title: 'The old high street', trigger: { type: 'near', at: [-176, 852], r: 16 } },
        { title: 'The water’s edge', trigger: { type: 'near', at: [-129, 1073], r: 18 } },
      ],
      effect: ['fanfare', 'gull'],
    },
  ],
};

export default pack;
