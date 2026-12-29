/**
 * Norfolk's pack: what there is to find round Scope Plaza, on the way down to the river, and in
 * the parts of town built out since (cities/norfolk/index.js names this file as the city's
 * `missions`). Twenty-four places, nine Easter eggs and eight missions.
 *
 * Everything is where the scene has it, in the scene's own frame (cities/norfolk/frame.js: +x
 * east-south-east, +z south-south-west, metres). Each point is on ground a walker can get to from
 * the plaza and out of doors, which tests/missions-test.mjs walks out and checks; most of the first
 * set are the stream's own stops (cities/norfolk/tour.js), and the second set was stood at and
 * looked at, one by one. The third set is views: a place to stand and a thing to look at from it.
 *
 * Every step of every mission here is a place (or waits for one), so the tracker can point the way
 * to each of them: nothing is written for that below (README.md: the way).
 *
 * Each mission and each Easter egg has a line of its own for the tracker to say when it's finished
 * (`done`): short, and about the doing of it, where its `note` is about the thing.
 *
 * Each Easter egg that has a place has a `clue`: given once, when the walker first comes near it
 * without finding it, and its line in the list from then on. A clue says what sort of thing might
 * be done there, and never where: by then the walker's standing beside it.
 *
 * The walk along the shore comes after the walk down to the river, as the dome's missions come one
 * after another: the river's are a pair. Its steps are six of the places above, by their own points.
 *
 * The two races can be run again (`again`): the lap of the dome, and the length of the pool and
 * back. Each has its best time kept, and said in the list. The lap the other way round is an
 * Easter egg, and is found once.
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
/**
 * A lap of that walk against the clock: from a standing start on the north side (a second of
 * standing there, which nobody does by walking past), by way of the other three, and back to
 * where it began. `turn` is 1 by the east (as Full Circle names its sides) and -1 by the west.
 * The whole way round is about 360 m on foot: a sprint has twenty seconds to spare, and a jog
 * hasn't (tests/missions-test.mjs measures it on the real ground, and says if that stops being so).
 */
const LAP = 90;
const lap = (turn) => [
  { type: 'near', at: side(0), r: 6, dwell: 1, still: true },
  ...[1, 2, 3].map((n) => ({ type: 'near', at: side(n * turn), r: 16 })),
  { type: 'near', at: side(0), r: 16 },
];
/**
 * The pool's long south rim, between the water and the row of flags: its two ends, a stride out
 * past the corners. The west end is off the usual way (the plaza begins east of the pool, and the
 * dome's doors are north of it), so that's where the standing start is.
 */
const RIM = { west: [-39, 80], east: [9, 80] };
/**
 * The length of that rim and back against the clock: from a standing start at the west end, round
 * the east end, and home. About 80 m on foot: a sprint has five seconds to spare, and a jog hasn't
 * (tests/missions-test.mjs measures it on the real ground, and says if that stops being so).
 */
const LENGTHS = 20;
const lengths = [
  { type: 'near', at: RIM.west, r: 4, dwell: 1, still: true },
  { type: 'near', at: RIM.east, r: 6 },
  { type: 'near', at: RIM.west, r: 8 },
];
/** The two ends of the concert hall's front, at the foot of its steps. */
const FRONT = { north: [46, 38], south: [46, 88] };
const end = (at) => ({ type: 'near', at, r: 5 });

/**
 * The second set: places the city has built out since the first. Each is said once here, and is
 * both a place to find and a step of the walk between them ("Crosstown", below): move one, and
 * the mission moves with it.
 */
const SECOND = {
  /** The south walk of the avenue north of the dome, east of the boulevard: a tree in every bay. */
  avenue: { type: 'near', at: [128, -150], r: 16 },
  /** The lot under the painted side walls, where the shopping street runs north. */
  painted: { type: 'near', at: [-176, -188], r: 14 },
  /** The middle of the light-rail stop on the square: both platforms and the rails between. */
  station: { type: 'near', at: [0.4, 675.6], r: 14 },
  /** Under the bridge from the market to the far side of the drive. */
  footbridge: { type: 'near', at: [95, 958], r: 14 },
  /** The two rings of jets in the paving at the market's landing: this far out is the outer ring and a stride. */
  jets: { type: 'near', at: [-74.8, 1037.7], r: 10 },
};

/**
 * The shore, from the marina in the east to the ship in the west: six places the pack has had since
 * its first two sets. Each is said once here, and is both a place to find and a step of the walk
 * along the water ("Along the Shore", below), as the second set's are of Crosstown.
 */
const SHORE = {
  /** The basin's quay, behind its breakwater. */
  marina: { type: 'near', at: [16, 1073], r: 16 },
  /** The rail at the foot of the city, where the street down through town gives out. */
  rail: { type: 'near', at: [-129, 1073], r: 16 },
  /** On the lawn in front of the stage, which faces west down the park. */
  roof: { type: 'near', at: [-268, 1024.6], r: 12 },
  /** The middle of the park's great lawn. */
  lawn: { type: 'near', at: [-373, 958], r: 22 },
  /** The ring of jets at the park's north gate. */
  fountain: { type: 'near', at: [-382, 898.6], r: 12 },
  /** The pier beside the hull, where the river walk ends. */
  ship: { type: 'near', at: [-427.5, 777], r: 16 },
};

/**
 * The third set: views. Each is a place to stand and a thing to look at from there, and is found by
 * standing still at the one with the eye turned toward the other for a moment (a trigger's
 * `facing`). Each was stood at and looked at; tests/missions-test.mjs --shots pictures them all, to
 * be looked at again when what stands between the two has changed.
 */
const view = (at, r, facing) => ({ type: 'near', at, r, facing, arc: 25, dwell: 1.5, still: true });
/** The river walk west of the inlet, from the kiosk to the bend: [minX, minZ, maxX, maxZ]. */
const RIVER_WALK = [-325, 1036, -200, 1074];
/**
 * A point far out toward the sun from the middle of that walk (cities/norfolk/Ground.js: SUN, low
 * and north of west). tests/missions-test.mjs holds this to the scene's own sun: move the sun, and
 * the check says to move this.
 */
const SUNWARD = [-3236, 1445];

export const pack = {
  city: 'norfolk',
  title: 'Downtown finds',
  // (What's said when the last of them is found, whatever it is: the list's own first line from then on.)
  done: 'From the dome to the water, and nothing left unturned.',
  /** The city's walk (frame.js: WALK). Every point is inside it. */
  bounds: { minX: -590, maxX: 430, minZ: -430, maxZ: 1100 },
  entries: [
    // ------------------------------------------------------------ the plaza

    {
      id: 'the-plaza', kind: 'discovery', title: 'The Plaza',
      note: 'A stone terrace a few steps above the street, between the arena and the concert hall.',
      // (Found anywhere on the terrace; gone back to where the game sets you down on it.)
      trigger: { type: 'zone', id: 'scope-plaza', at: [30, 78], r: 8 },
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
      // (Found anywhere on the lawn; gone back to the middle of it, where the paths meet.)
      trigger: { type: 'zone', id: 'macarthur-center-green', at: [-32, 326], r: 10 },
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
      trigger: SHORE.rail,
    },
    {
      id: 'marina', kind: 'discovery', title: 'The Marina',
      note: 'A basin cut into the shore, behind its breakwater.',
      hint: 'East along the water',
      trigger: SHORE.marina,
    },
    {
      id: 'festival-lawn', kind: 'discovery', title: 'Festival Lawn',
      note: 'A great sweep of grass facing the river.',
      hint: 'Grass by the river, to the west',
      trigger: SHORE.lawn,
    },
    {
      id: 'battleship-pier', kind: 'discovery', title: 'Battleship Pier',
      note: 'A grey hull longer than the block it is moored beside.',
      hint: 'Past the lawn, where the river walk ends',
      trigger: SHORE.ship,
    },

    // ------------------------------------------------------------ the second set: built out since

    {
      // (Not until its trees are up: they're a piece of the city that's built in its own time.)
      id: 'avenue-of-trees', kind: 'discovery', title: 'The Avenue of Trees',
      note: 'Street trees down both walks, each in an iron collar with flowers at its foot.',
      hint: 'Shade, along the wide road north of the dome',
      trigger: SECOND.avenue,
      chunk: 'trees-brambleton',
    },
    {
      id: 'painted-walls', kind: 'discovery', title: 'The Painted Walls',
      note: 'Blank side walls done over in folded bands of colour.',
      hint: 'Colour, where the shopping street runs north',
      trigger: SECOND.painted,
    },
    {
      id: 'square-station', kind: 'discovery', title: 'Station on the Square',
      note: 'White-columned shelters either side of the rails, where the line turns the corner.',
      hint: 'Where the rails come off the avenue, to the south',
      trigger: SECOND.station,
    },
    {
      id: 'footbridge', kind: 'discovery', title: 'The Footbridge',
      note: 'A trussed bridge over the drive, from the market to the far side.',
      hint: 'Over the road, on the town side of the market',
      trigger: SECOND.footbridge,
    },
    {
      id: 'landing-jets', kind: 'discovery', title: 'The Landing Jets',
      note: 'Rings of jets straight up out of the paving, with room to stand between.',
      hint: 'Water with no pool to hold it, by the river',
      trigger: SECOND.jets,
    },
    {
      id: 'sail-roof', kind: 'discovery', title: 'The Sail Roof',
      note: 'A stage under a white roof drawn up to two peaks, facing the lawn.',
      hint: 'A white roof by the river, like a tent',
      trigger: SHORE.roof,
    },
    {
      id: 'tail-fountain', kind: 'discovery', title: 'The Tail Fountain',
      note: 'A split tail in weathered metal, rising out of a ring of jets.',
      hint: 'Water at the north gate of the riverside park',
      trigger: SHORE.fountain,
    },

    // ------------------------------------------------------------ the third set: views

    {
      // South of the pool, on the plaza's axis: the dome whole, over the jets.
      id: 'dome-over-water', kind: 'discovery', title: 'The Dome over the Water',
      note: 'The whole shell on its buttresses, with the pool’s jets playing across the foot of it.',
      hint: 'From the south end of the pool, looking back at the dome',
      trigger: view([-15, 88], 5, DOME),
      chunk: 'arena',
    },
    {
      // The pavement at the head of the crossing, on the boulevard's far side from the hall.
      id: 'hall-across-boulevard', kind: 'discovery', title: 'The Hall across the Boulevard',
      note: 'The concert hall whole, over the width of the boulevard and a line of street trees.',
      hint: 'From the far pavement of the boulevard, east of the hall',
      trigger: view([196, 110], 5, [60, 62]),
      chunk: 'hall',
    },
    {
      // Halfway along the quay, with the ship's bow ahead.
      id: 'ship-from-quay', kind: 'discovery', title: 'The Ship from the Quay',
      note: 'The long guns and the grey tower over them, down the length of the quay.',
      hint: 'From the quay by the museum, looking along it to the ship',
      trigger: view([-345, 790], 6, [-461, 750]),
    },
    {
      // At the rail where the inlet comes in, looking north over it.
      id: 'town-over-inlet', kind: 'discovery', title: 'The Town over the Inlet',
      note: 'Towers of glass and one old front of red brick among them, over still water.',
      hint: 'From the rail at the inlet, looking back up into town',
      trigger: view([-141, 1039], 5, [-176, 852]),
    },

    // ------------------------------------------------------------ Easter eggs

    {
      // F at the pool's south rim.
      id: 'wishing-pool', kind: 'egg', title: 'Wishing Pool',
      note: 'A wish made at the water, and ripples to carry it.',
      done: 'It won’t come true if it’s told.',
      clue: 'Water this still is asking to be wished on.',
      trigger: { type: 'interact', at: [-15, 76.8], r: 1.6, label: 'Make a wish' },
      effect: 'ding',
    },
    {
      // F under the middle of the pavilion's roof.
      id: 'curtain-call', kind: 'egg', title: 'Curtain Call',
      note: 'A bow under the pavilion roof, to an empty plaza.',
      done: 'Not a soul clapped. A fine bow, all the same.',
      clue: 'A roof with no walls is a stage, to the right sort of person.',
      trigger: { type: 'interact', at: [41, 144], r: 1.6, label: 'Take a bow' },
      chunk: 'pavilion',
      effect: ['ding', 'cheer', 'confetti'],
    },
    {
      // One end of the hall's front to the other, either way, at a run: the clock starts as you leave the first.
      id: 'overture', kind: 'egg', title: 'Late for the Overture',
      note: 'The length of the colonnade at a dead run.',
      done: 'At the doors with a moment in hand.',
      clue: 'The bell has gone, and the doors are the length of the front away.',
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
      done: 'Most people never look down.',
      clue: 'There’s more underfoot here than most stop to look at.',
      trigger: { type: 'near', at: [-29, -208], r: 5, dwell: 3, still: true },
    },
    {
      // Standing still inside the inner ring of the landing's jets.
      id: 'soaked', kind: 'egg', title: 'Soaked',
      note: 'Stood in the middle of the jets until there was no point in leaving.',
      done: 'Dry again by the far side of town, with luck.',
      clue: 'There’s room to stand in the very middle, for anyone who dares.',
      trigger: { type: 'near', at: SECOND.jets.at, r: 1.6, dwell: 2, still: true },
      effect: ['ding', 'cheer'],
    },
    {
      // Standing still anywhere at the stop on the square, for as long as a tram might take.
      id: 'missed-the-tram', kind: 'egg', title: 'Missed the Tram',
      note: 'Stood at the stop long enough to have missed two.',
      done: 'There’ll be another along. There always is.',
      clue: 'Nothing’s due. A patient soul might wait all the same.',
      trigger: { type: 'near', at: SECOND.station.at, r: 12, dwell: 8, still: true },
    },
    {
      // The lap (below) the other way round: nothing says so, and it's as fast.
      id: 'widdershins', kind: 'egg', title: 'Widdershins',
      note: 'Round the dome the wrong way, from a standing start, and every bit as fast.',
      done: 'Against the grain, and none the slower for it.',
      clue: 'A lap goes two ways round.',
      trigger: { type: 'sequence', within: LAP, of: lap(-1) },
      chunk: 'arena',
      effect: ['ding', 'cheer'],
    },
    {
      // Anywhere on the river walk, standing still with the eye turned into the sun over the water.
      id: 'golden-hour', kind: 'egg', title: 'Golden Hour',
      note: 'Stood on the river walk and looked straight into the low sun.',
      done: 'Worth the squint.',
      clue: 'Low sun on the water rewards a long look.',
      trigger: { type: 'area', box: RIVER_WALK, facing: SUNWARD, arc: 12, dwell: 4, still: true },
      effect: ['ding', 'gull'],
    },
    {
      id: 'seen-it-all', kind: 'egg', title: 'Seen It All',
      note: 'Every place downtown has to show, found on foot.',
      done: 'Nothing left to find but the odd surprise.',
      hint: 'For whoever finds every place',
      trigger: { type: 'found', kind: 'discovery' },
      effect: ['fanfare', 'confetti', 'dance'],
    },

    // ------------------------------------------------------------ missions

    {
      id: 'plaza-rounds', kind: 'mission', title: 'Plaza Rounds',
      note: 'The three things the plaza is for.',
      done: 'Dome, pool and colonnade: the plaza, all of it.',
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
      done: 'Every buttress passed, and back where it began.',
      after: ['plaza-rounds'],
      steps: ['North side', 'East side', 'South side', 'West side'].map((title, quarter) => ({ title, trigger: { type: 'near', at: side(quarter), r: 16 } })),
      effect: ['fanfare', 'confetti'],
    },
    {
      // The plaza's third: Full Circle again, against the clock. The list says how long; the tracker counts it down.
      id: 'victory-lap', kind: 'mission', title: 'Victory Lap',
      note: 'Once round the dome against the clock, from a standing start.',
      done: 'Round in time, with breath to spare.',
      after: ['full-circle'],
      order: 'sequence',
      within: LAP,
      // (Once it's run it can be run again, from the same standing start, for a better time.)
      again: true,
      steps: ['On your marks: north side, standing', 'East side', 'South side', 'West side', 'North side again'].map((title, n) => ({ title, trigger: lap(1)[n] })),
      effect: ['fanfare', 'cheer', 'confetti'],
    },
    {
      // The plaza's other race, and a short one: along the pool's south rim and back. It asks only for the plaza's
      // first, so it's there to be run as soon as the pool's been found.
      id: 'two-lengths', kind: 'mission', title: 'Two Lengths',
      note: 'The length of the pool and back at a run, from a standing start.',
      done: 'There and back, and not a toe wet.',
      after: ['plaza-rounds'],
      order: 'sequence',
      within: LENGTHS,
      again: true,
      steps: ['On your marks: west end, standing', 'The east end', 'The west end again'].map((title, n) => ({ title, trigger: lengths[n] })),
      effect: ['fanfare', 'cheer', 'confetti'],
    },
    {
      id: 'to-the-river', kind: 'mission', title: 'Down to the River',
      note: 'South through downtown until the street gives out.',
      done: 'Nothing further south but water.',
      order: 'sequence',
      steps: [
        { title: 'Theatre Row', trigger: { type: 'near', at: [-168, 274], r: 16 } },
        { title: 'The old high street', trigger: { type: 'near', at: [-176, 852], r: 16 } },
        { title: 'The water’s edge', trigger: { type: 'near', at: [-129, 1073], r: 18 } },
      ],
      effect: ['fanfare', 'gull'],
    },
    {
      // The river's second: it isn't asked for until the walk down to the water is done. West along the shore from the
      // marina, past the rail that walk ended at, through the park, and north to the ship: about half a mile on foot.
      id: 'along-the-shore', kind: 'mission', title: 'Along the Shore',
      note: 'West along the water from the marina, as far as the ship.',
      done: 'The river on the left hand, all the way to the ship.',
      after: ['to-the-river'],
      order: 'sequence',
      steps: [
        { title: 'The marina', trigger: SHORE.marina },
        { title: 'The rail at the water', trigger: SHORE.rail },
        { title: 'The white roof', trigger: SHORE.roof },
        { title: 'The great lawn', trigger: SHORE.lawn },
        { title: 'The fountain at the gate', trigger: SHORE.fountain },
        { title: 'The ship', trigger: SHORE.ship },
      ],
      effect: ['fanfare', 'gull'],
    },
    {
      // The second set, one after another, from the avenue by the dome down to the river: about a mile on foot.
      id: 'crosstown', kind: 'mission', title: 'Crosstown',
      note: 'From the avenue of trees to the jets by the river, the long way.',
      done: 'Right across town, and every step of it on foot.',
      order: 'sequence',
      steps: [
        { title: 'The avenue of trees', trigger: SECOND.avenue },
        { title: 'The painted walls', trigger: SECOND.painted },
        { title: 'The station on the square', trigger: SECOND.station },
        { title: 'The footbridge', trigger: SECOND.footbridge },
        { title: 'The jets on the landing', trigger: SECOND.jets },
      ],
      effect: ['fanfare', 'confetti'],
    },
    {
      // The third set: each step is one of the views above being found, in whatever order they're come to.
      id: 'postcards', kind: 'mission', title: 'Postcards',
      note: 'Views worth stopping for: stand where each is best, and look.',
      done: 'Four views, and not a camera between them.',
      steps: [
        { title: 'The dome, over the water', trigger: { type: 'found', ids: ['dome-over-water'] } },
        { title: 'The hall, across the boulevard', trigger: { type: 'found', ids: ['hall-across-boulevard'] } },
        { title: 'The ship, from the quay', trigger: { type: 'found', ids: ['ship-from-quay'] } },
        { title: 'The town, over the inlet', trigger: { type: 'found', ids: ['town-over-inlet'] } },
      ],
      effect: ['fanfare', 'confetti'],
    },
  ],
};

export default pack;
