import { withoutLandmarks } from './future.mjs';
/**
 * The words the chat service goes by. Three kinds:
 *
 *   the fixed parts   things that can be added (OBJECTS: what comes and goes on a street), where
 *                     (PLACES), how many, and a few plain adjectives. A brief for the builder is
 *                     made of these and nothing else, so nothing anyone typed in chat is ever in
 *                     one (ideas.mjs: canon; winner.mjs: brief). And the things that are known but
 *                     aren't chat's to add (FIXTURES: what's permanent), which are Matt's
 *   the rules         what a winner may not do without Matt: go outside the map, delete something,
 *                     put chat's words on a sign or a wall, bring in a real person, a logo or a brand
 *   the screens       what's plainly spam, or an instruction meant for a machine, or not fit to put
 *                     on the screen, whatever the model made of it
 *
 * The rules and the screens are deliberately quick to say no: a no here is only ever "ask Matt" or
 * "leave it out", never something built.
 */

/**
 * The things a suggestion can be about. Each is [one, many, how chat says it, what a one-line summary
 * calls them (if not `many`)]. The ways of saying it are where two suggestions that mean the same
 * thing become the same idea: "somewhere to sit" is a bench, "gulls" are seagulls. There are two
 * lists of them, and which list a thing is on is what becomes of a suggestion for it.
 *
 * FIXTURES are what's permanent: street furniture, planting, things of stone and iron. The real
 * waterfront either has one there or it hasn't, and that isn't for a vote in chat to settle: a
 * fountain can't be dropped onto Pier 7. They're known all the same, so that a suggestion for one
 * is read for what it is ("bike racks" aren't bicycles, "picnic benches" aren't benches) and goes
 * where it should: onto the "needs Matt" list, in the service's own fixed words. Never onto the
 * board, into a vote or into a brief (ideas.mjs: present, fixed; winner.mjs: check).
 */
export const FIXTURES = [
  ['palm tree', 'palm trees', /\bpalm(?: ?trees?)?\b|\bpalms\b/],
  ['tree', 'trees', /\btrees?\b/],
  ['picnic table', 'picnic tables', /\bpicnic (?:tables?|benches|bench)\b/],
  ['bench', 'benches', /\bbench(?:es)?\b|\bseats?\b|\bseating\b|\bchairs?\b|\b(?:somewhere|some ?place|a place|places|a spot|spots|room) to (?:sit|rest)(?: down)?\b/],
  ['planter', 'planters', /\bplanters?\b|\bflower ?(?:beds?|pots?|box(?:es)?)\b|\bflowers?\b|\b(?:potted )?plants?\b|\bgreenery\b/],
  ['string of lights', 'strings of lights', /\b(?:string|fairy|festoon) ?lights?\b/, 'string lights'],
  ['street lamp', 'street lamps', /\b(?:street ?)?lamps?(?: ?posts?)?\b|\bstreet ?lights?\b|\blanterns?\b/],
  ['bike rack', 'bike racks', /\b(?:bike|bicycle) ?(?:racks?|parking|stands?)\b|\b(?:somewhere|a place|places|a spot) to (?:lock|park|leave)(?: up)? (?:my |your |a |the )?(?:bikes?|bicycles?)\b/],
  ['fountain', 'fountains', /\b(?:water |drinking )?fountains?\b|\bwater features?\b/],
  ['trash can', 'trash cans', /\b(?:trash|garbage|rubbish|litter) ?(?:cans?|bins?)\b/],
  ['mailbox', 'mailboxes', /\bmail ?box(?:es)?\b/],
  ['fire hydrant', 'fire hydrants', /\b(?:fire ?)?hydrants?\b/],
  ['bollard', 'bollards', /\bbollards?\b/],
];

/**
 * OBJECTS are what comes and goes: people out on the street, animals, what's wheeled or carried in,
 * boats and transit, the weather. These are chat's: suggested, voted on, and built without asking
 * if they pass everything else (winner.mjs).
 */
export const OBJECTS = [
  ['bicycle', 'bicycles', /\bbikes?\b|\bbicycles?\b/],
  ['seagull', 'seagulls', /\b(?:sea ?)?gulls?\b|\bsea ?birds?\b/],
  ['pigeon', 'pigeons', /\bpigeons?\b/],
  ['pelican', 'pelicans', /\bpelicans?\b/],
  ['sea lion', 'sea lions', /\bsea ?lions?\b|\bseals?\b/],
  ['food cart', 'food carts', /\b(?:food|coffee|hot ?dog|taco|ice ?cream|pretzel|churro|snack|fruit|lemonade) ?(?:carts?|trucks?|stands?|stalls?|kiosks?|vendors?|sellers?)\b|\bhot ?dogs?\b|\bstreet food\b/],
  ['dog', 'dogs', /\bdogs?\b|\bdoggos?\b|\bpupp(?:y|ies)\b/],
  ['cat', 'cats', /\bcats?\b|\bkittens?\b/],
  ['umbrella', 'umbrellas', /\bumbrellas?\b|\bparasols?\b/],
  ['kite', 'kites', /\bkites?\b/],
  ['kayak', 'kayaks', /\bkayaks?\b|\bcanoes?\b/],
  ['sailboat', 'sailboats', /\bsail ?boats?\b|\bboats?\b/],
  ['street musician', 'street musicians', /\bbuskers?\b|\b(?:street )?musicians?\b|\bguitarists?\b|\bsax(?:ophone)? players?\b|\b(?:someone|somebody|a guy|a person) (?:playing|busking)(?: (?:a |the )?(?:guitar|sax|saxophone|violin|music))?\b/],
  ['jogger', 'joggers', /\bjoggers?\b|\brunners?\b|\b(?:people|someone|somebody|folks) (?:out )?(?:jogging|running)\b/],
  ['angler', 'anglers', /\bfisherm[ae]n\b|\banglers?\b|\b(?:people|someone|somebody|folks|a guy|a person) fishing\b/],
  ['puddle', 'puddles', /\bpuddles?\b/],
  ['patch of fog', 'patches of fog', /\bfog\b|\bmist\b/, 'fog'],
  ['balloon', 'balloons', /\bballoons?\b/],
  ['streetcar', 'streetcars', /\bstreet ?cars?\b|\btrams?\b|\btrolleys?\b/],
  ['ferry', 'ferries', /\bferr(?:y|ies)(?: ?boats?)?\b/],
  ['wave', 'waves', /\bwaves?\b|\bripples?\b/],
  ['cloud', 'clouds', /\bclouds?\b/],
  ['cyclist', 'cyclists', /\bcyclists?\b/],
  ['pedestrian', 'pedestrians', /\bpedestrians?\b|\bpassers?[- ]?by\b/],
];

/**
 * All of them, in the order they're looked for, each in what the ones before have left: the
 * fixtures first ("bike racks" before "bikes", "street lights" before anything else of the
 * street's), and "palm tree" before "tree".
 */
export const THINGS = [...FIXTURES, ...OBJECTS];

/**
 * What the avatar (the character on the walk) could be taught: a move, an emote, something to ride.
 * Each is { key, title, summary, re: how chat says it, sure }. The title is the whole of what goes on
 * the board for it, however it was asked for: fixed words, as an added thing's are.
 *
 * `sure`: the word can't well be about anything else, so it's taken for the avatar's by itself
 * ("backflip", "dance"). Without it the message has to be about the avatar in so many words ("make
 * him wave", "a wave emote", "let him ride a bike"): a wave is also what the bay has, a bike is also
 * a thing to add to the street, and people running are joggers.
 */
export const ABILITIES = [
  { key: 'dance', title: 'Teach the avatar to dance', summary: 'Avatar dance', re: /\b(?:break ?)?danc(?:e|es|ing)(?: moves?)?\b|\bboogie\b|\bmoon ?walk(?:s|ing)?\b|\bbust(?:ing)? a move\b/, sure: true },
  { key: 'backflip', title: 'Teach the avatar to do a backflip', summary: 'Avatar backflip', re: /\b(?:back|front) ?flip(?:s|ping)?\b|\bflips?\b(?! (?:off|out|him|her|it|the|a|over)\b)|\bsomersaults?\b/, sure: true },
  { key: 'cartwheel', title: 'Teach the avatar to do a cartwheel', summary: 'Avatar cartwheel', re: /\bcart ?wheel(?:s|ing)?\b/, sure: true },
  { key: 'handstand', title: 'Teach the avatar to do a handstand', summary: 'Avatar handstand', re: /\bhand ?stands?\b/, sure: true },
  { key: 'rollerskate', title: 'Let the avatar roller skate', summary: 'Avatar on roller skates', re: /\broller ?(?:skat(?:e|es|ing)|blad(?:e|es|ing))\b/, sure: true },
  { key: 'skateboard', title: 'Let the avatar ride a skateboard', summary: 'Avatar on a skateboard', re: /\b(?:rid(?:e|es|ing) (?:on )?(?:a |an |his |the )?)?skate ?board(?:s|ing)?\b|\bskat(?:e|es|ing)\b|\bkick ?flips?\b|\bollies?\b/, sure: true },
  { key: 'bike', title: 'Let the avatar ride a bike', summary: 'Avatar on a bike', re: /\b(?:rid(?:e|es|ing) (?:on )?(?:a |an |his |the )?)?(?:bike|bicycle)\b|\bbiking\b|\bcycl(?:e|ing)\b/, sure: false },
  { key: 'scooter', title: 'Let the avatar ride a scooter', summary: 'Avatar on a scooter', re: /\b(?:rid(?:e|es|ing) (?:on )?(?:a |an |his |the )?)?scooter\b|\bscooting\b/, sure: false },
  { key: 'juggle', title: 'Teach the avatar to juggle', summary: 'Avatar juggling', re: /\bjuggl(?:e|es|ing)\b/, sure: true },
  { key: 'selfie', title: 'Add a selfie emote', summary: 'Selfie emote', re: /\b(?:tak(?:e|es|ing) (?:a )?)?selfies?\b/, sure: true },
  { key: 'highfive', title: 'Add a high five emote', summary: 'High five emote', re: /\bhigh[ -]?(?:five|5)s?\b/, sure: true },
  { key: 'thumbsup', title: 'Add a thumbs up emote', summary: 'Thumbs up emote', re: /\bthumbs?[ -]?up\b/, sure: true },
  { key: 'wave', title: 'Add a wave emote', summary: 'Wave emote', re: /\bwav(?:e|es|ing)\b(?: (?:hello|hi|back|at (?:us|chat|people|the camera)))?/, sure: false },
  { key: 'jump', title: 'Teach the avatar to jump', summary: 'Avatar jump', re: /\bjump(?:s|ing)?\b|\bhop(?:s|ping)?\b/, sure: false },
  { key: 'run', title: 'Teach the avatar to run', summary: 'Avatar run', re: /\b(?:run|runs|running|sprint(?:s|ing)?|jog|jogs|jogging)\b/, sure: false },
  { key: 'sit', title: 'Let the avatar sit down', summary: 'Avatar sitting down', re: /\bsit(?:s|ting)?(?: down)?\b|\btak(?:e|es|ing) a seat\b/, sure: false },
  { key: 'spin', title: 'Teach the avatar to spin', summary: 'Avatar spin', re: /\bspin(?:s|ning)?\b|\btwirl(?:s|ing)?\b|\bpirouettes?\b/, sure: false },
  { key: 'bow', title: 'Add a bow emote', summary: 'Bow emote', re: /\bbow(?:s|ing)?\b|\bcurts(?:y|ies)\b/, sure: false },
  { key: 'clap', title: 'Add a clap emote', summary: 'Clap emote', re: /\bclap(?:s|ping)?\b|\bapplau(?:d|ds|ding|se)\b/, sure: false },
  { key: 'cheer', title: 'Add a cheer emote', summary: 'Cheer emote', re: /\bcheer(?:s|ing)?\b|\bcelebrat(?:e|es|ing|ion)\b|\bfist ?pump(?:s|ing)?\b/, sure: false },
  { key: 'salute', title: 'Add a salute emote', summary: 'Salute emote', re: /\bsalut(?:e|es|ing)\b/, sure: false },
  { key: 'shrug', title: 'Add a shrug emote', summary: 'Shrug emote', re: /\bshrug(?:s|ging)?\b/, sure: false },
  { key: 'laugh', title: 'Add a laugh emote', summary: 'Laugh emote', re: /\blaugh(?:s|ing)?\b/, sure: false },
  { key: 'stretch', title: 'Teach the avatar to stretch', summary: 'Avatar stretch', re: /\bstretch(?:es|ing)?\b|\byoga\b/, sure: false },
  { key: 'whistle', title: 'Teach the avatar to whistle', summary: 'Avatar whistling', re: /\bwhistl(?:e|es|ing)\b/, sure: false },
];

/** A message is about the avatar in so many words: him, or the character; or it asks for an emote, an ability, to be taught. */
export const AVATAR = /\b(?:him|he|his|himself|she|her|herself|avatar|character|walker|player|guy|dude|protagonist|emotes?|emoting|abilit(?:y|ies)|animations?|tricks?|teach|learn|able)\b/;

/** The words of asking for one, besides FILLER below: what's left of "can you teach him how to do a backflip" once the backflip's out of it. */
export const AVATAR_FILLER = new Set(
  `him he his himself she her herself avatar character walker player guy dude protagonist emote emotes emoting ability
   abilities animation animations trick tricks move moves teach teaching taught learn learning able new perform performing
   ride riding rides use using when idle sometimes randomly random once every time times quick little own himself as
   while occasionally whenever stops stop waiting wait pass passes passing reach reaches reaching arrive arrives gets`
    .split(/\s+/)
    .filter(Boolean),
);

/**
 * A message that's an ability and small words asks for it, by rule, if it's said barely (these and
 * nothing else: "dance", "a wave emote", "new emote: thumbs up")…
 */
export const AVATAR_BARE = new Set(`a an the new do doing emote emotes ability move animation trick please pls plz`.split(/\s+/).filter(Boolean));

/** …or with one of the words of asking ("teach him to dance", "can he do a backflip", "he should moonwalk when he stops")… */
export const AVATAR_ASKS = new Set(`add teach make let lets give can could should would want need able please pls plz get`.split(/\s+/).filter(Boolean));

/**
 * …and nobody in it but the avatar: with one of these it's about the writer or somebody else ("i
 * love to dance", "my dog can do a backflip", "anyone here skateboard"), and it's the model's to
 * read. (ideas.mjs sets aside the "you" of "can you…" and the "i" of "i want him to…" first.)
 */
export const AVATAR_OTHERS = new Set(
  `i im me my mine myself you u your yours yourself they them their people anyone anybody someone somebody everyone everybody
   who dog dogs cat cats kid kids lol lmao haha irl once used here there`
    .split(/\s+/)
    .filter(Boolean),
);

/** A suggestion that says not to: it isn't put into fixed parts, whatever things it names. */
export const NEGATES = /\b(?:no|not|never|none|without|stop|fewer|less|don'?t|do not|doesn'?t|isn'?t|aren'?t|shouldn'?t|can'?t|won'?t|enough|too many|too much|instead of|rather than|get rid|take (?:away|out|down))\b/i;

/** The piers on the walk, by number: the Embarcadero from the Ferry Building to Pier 39. Any other pier is somewhere else. */
export const PIERS = [1, 3, 5, 7, 9, 15, 17, 19, 23, 27, 29, 31, 33, 35, 39];

/**
 * Where on the map. `name` is the stream's own name for the stop (stream/Tour.js), `at` is how a
 * brief says it. All of them are inside the fixed border: the building's block, and the
 * Embarcadero from the Ferry Building to Pier 39. No address among them.
 */
export const SF_PLACES = [
  { name: 'Lobby', at: 'in the lobby', re: /\b(?:the )?lobby\b/ },
  { name: 'Spear St', at: 'on Spear St', re: /\bspear(?: st(?:reet)?)?\b/ },
  { name: 'Howard St', at: 'on Howard St', re: /\bhoward(?: st(?:reet)?)?\b/ },
  { name: 'Steuart St', at: 'on Steuart St', re: /\bsteuart(?: st(?:reet)?)?\b/ },
  { name: 'Bocce courts', at: 'by the bocce courts', re: /\b(?:the )?bocce(?: ball)?(?: courts?)?\b/ },
  { name: 'Harry Bridges Plaza', at: 'in Harry Bridges Plaza', re: /\bharry bridges(?: plaza)?\b|\bthe plaza\b/ },
  { name: 'Ferry Building', at: 'at the Ferry Building', re: /\b(?:the )?ferry (?:building|terminal|plaza)\b|\b(?:the )?clock ?tower\b/ },
  { name: 'Fog Bridge', at: 'on Fog Bridge', re: /\b(?:the )?fog bridge\b/ },
  { name: 'Exploratorium', at: 'outside the Exploratorium', re: /\b(?:the )?exploratorium\b|\bpier ?15\b/ },
  { name: 'Cruise Terminal', at: 'at the Cruise Terminal', re: /\b(?:the )?cruise(?: ship)? terminal\b|\bpier ?27\b/ },
  { name: 'Alcatraz Landing', at: 'at Alcatraz Landing', re: /\balcatraz landing\b|\bpier ?33\b/ },
  { name: 'Rudy Park', at: 'in Rudy Park', re: /\brudy park\b/ },
  { name: 'Aquarium', at: 'outside the Aquarium', re: /\b(?:the )?aquarium\b/ },
  { name: 'Broadway', at: 'at Broadway', re: /\bbroadway\b/ },
  ...[1, 3, 5, 7, 9, 17, 23, 29, 31, 35, 39].map((n) => ({ name: `Pier ${n}`, at: `at Pier ${n}`, re: new RegExp(`\\bpier ?${n}\\b`) })),
  { name: 'Embarcadero', at: 'along the Embarcadero', re: /\b(?:the )?embarcadero\b|\b(?:the )?promenade\b|\b(?:the )?waterfront\b|\b(?:the )?boardwalk\b/ },
  { name: 'Rincon Park', at: 'in Rincon Park', re: /\brincon park\b|\bcupid'?s span\b/ },
];

/**
 * WHICH CITY'S MAP. The chat service reads suggestions for one city: San Francisco's, unless it's run
 * with STREAM_CITY=norfolk (the Norfolk stream: scripts/norfolk-chat.sh, scripts/launchd/com.mattmiller.norfolk-stream.chat.plist).
 * Another city's places are its own (below), and what's "somewhere off the map" is said for that city:
 * downtown and the waterfront are Norfolk's, where in San Francisco "downtown" is off the walk.
 */
export const CITY = String(process.env.STREAM_CITY ?? 'sf').trim().toLowerCase() === 'norfolk' ? 'norfolk' : 'sf';

/**
 * Norfolk's places: Scope Plaza and downtown round it, as the walk names them (src/cities/norfolk/tour.js),
 * and the streets on its map. No address, and no number, among them.
 */
export const NORFOLK_PLACES = [
  { name: 'Scope Plaza', at: 'on Scope Plaza', re: /\bscope plaza\b|\b(?:the )?plaza\b/ },
  { name: 'Scope Arena', at: 'at Scope Arena', re: /\b(?:norfolk )?scope(?: arena)?\b|\b(?:the )?arena\b|\b(?:the )?dome\b/ },
  { name: 'Chrysler Hall', at: 'outside Chrysler Hall', re: /\bchrysler hall\b|\b(?:the )?hall\b/ },
  { name: 'Monticello Avenue', at: 'on Monticello Avenue', re: /\bmonticello(?: ave(?:nue)?)?\b/ },
  { name: 'Brambleton Avenue', at: 'on Brambleton Avenue', re: /\b(?:east |west )?brambleton(?: ave(?:nue)?)?\b/ },
  { name: 'Saint Pauls Boulevard', at: 'on Saint Pauls Boulevard', re: /\b(?:saint|st\.?) pauls?(?: blvd| boulevard)?\b/ },
  { name: 'Charlotte Street', at: 'on Charlotte Street', re: /\b(?:east |west )?charlotte(?: st(?:reet)?)?\b/ },
  { name: 'MacArthur Green', at: 'in MacArthur Green', re: /\bmacarthur(?: center)? green\b|\b(?:the )?green\b/ },
  { name: 'Granby Street', at: 'on Granby Street', re: /\bgranby(?: st(?:reet)?)?\b/ },
  { name: 'Boush Street', at: 'on Boush Street', re: /\bboush(?: st(?:reet)?)?\b/ },
  { name: 'Downtown Norfolk', at: 'in downtown Norfolk', re: /\bdowntown(?: norfolk)?\b|\bnorfolk\b/ },
  { name: 'Waterside District', at: 'in the Waterside District', re: /\b(?:the )?waterside(?: district)?\b/ },
];

/** Where on the map: San Francisco's, or Norfolk's (CITY). */
export const PLACES = CITY === 'norfolk' ? NORFOLK_PLACES : SF_PLACES;

/** How many: [how chat says it, the number, or 'few']. More than twelve of anything isn't a fixed part. */
export const COUNTS = [
  [/\b(?:a couple(?: of)?|a pair of|two|2)\b/, 2],
  [/\b(?:three|3)\b/, 3],
  [/\b(?:four|4)\b/, 4],
  [/\b(?:five|5)\b/, 5],
  [/\b(?:six|6)\b/, 6],
  [/\b(?:seven|7)\b/, 7],
  [/\b(?:eight|8)\b/, 8],
  [/\b(?:nine|9)\b/, 9],
  [/\b(?:ten|10)\b/, 10],
  [/\b(?:eleven|11)\b/, 11],
  [/\b(?:twelve|12|a dozen)\b/, 12],
  [/\b(?:some|a few|few|several|more|a bunch of|a group of|a flock of|a row of|a line of)\b/, 'few'],
  [/\b(?:a|an|one|1|another)\b/, 1],
];
export const NUMBER_WORDS = ['', 'a', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];

/** The plain adjectives a brief can carry: [how chat says it, how the brief does]. */
export const MODS = [
  [/\b(?:small|little|tiny)\b/, 'small'],
  [/\b(?:big|large)\b/, 'big'],
  [/\btall\b/, 'tall'],
  [/\b(?:wooden|wood)\b/, 'wooden'],
  [/\bstone\b/, 'stone'],
  [/\b(?:metal|iron|steel)\b/, 'metal'],
  [/\bbrick\b/, 'brick'],
  [/\bred\b/, 'red'],
  [/\borange\b/, 'orange'],
  [/\byellow\b/, 'yellow'],
  [/\bgreen\b/, 'green'],
  [/\bblue\b/, 'blue'],
  [/\bpurple\b/, 'purple'],
  [/\bpink\b/, 'pink'],
  [/\bwhite\b/, 'white'],
  [/\bblack\b/, 'black'],
  [/\bbrown\b/, 'brown'],
  [/\bgr[ae]y\b/, 'grey'],
];

/**
 * The words of asking, and of saying roughly where and when: what's left of a suggestion once its
 * thing, its place, its number and its adjectives are taken out must be only these, or it's saying
 * more than a brief of fixed parts can ("a bench ON FIRE", "a dog DANCING") and isn't one.
 */
export const FILLER = new Set(
  `add adding added put putting place placing build building make making get getting give have having install plant planting
   spawn drop set up include including need needs want wants like love see seeing would could can will should may might maybe
   please pls plz thanks thank thx ty you u we i they it its there their us me our be been being is are was were to of for with
   and or the a an some more any that this those these so just also too really very super kinda actually how about what if do
   does did let lets suggestion suggest suggesting idea request hey hi yo ok okay guys chat dev devs bro nice cool sick awesome
   great good fun cute neat sweet lovely pretty think here id wed d ll s t in on at by near nearby next beside outside inside
   along around over under behind front top side sides end corner corners middle edge out from into onto through across
   between toward towards where while scene stream map model world too much many lot lots bunch couple pair few several
   hanging flying walking sitting standing swimming floating rolling growing swaying playing running jogging fishing
   bay water sea air sky ground sidewalk street road path grass lawn rail railing wall entrance door doors each every both
   somewhere anywhere everywhere something somebody someone bit little now then already still again yet`
    .split(/\s+/)
    .filter(Boolean),
);

/**
 * Asking for more detail on something that's already there, rather than for something new: the words
 * that say so (DETAIL_ASKS), and the few others such a request can have in it besides a place and the
 * words of asking (DETAIL_WORDS). ideas.mjs: detail.
 */
export const DETAIL_ASKS =
  /\b(?:details?|detailed|detailing|polish(?:es|ed|ing)?|refin(?:e|es|ed|ing|ements?)|fidelity|finish(?:es|ing)? touch(?:es)?|more realistic|life ?like|truer to life)\b/i;
export const DETAIL_WORDS = new Set(
  `detail details detailed detailing polish polished polishing refine refined refining refinement fidelity finish finishes finishing
   touch touches realistic life like lifelike truer true accuracy accurate look looks looking match matches matching real reference
   references photo photos photograph photographs picture pictures work working improve improved improving improvement improvements
   upgrade upgraded upgrading enhance enhanced enhancing enhancement better nicer texture textures lighting shadows shadow geometry
   model models modelling modeling rendering render quality visual visuals appearance exterior facade facade facades front outside
   use uses used architecture architectural features feature focus attention spend time pass`
    .split(/\s+/)
    .filter(Boolean),
);
/** The inside of a landmark that's open to the public, as chat says it. */
export const INTERIOR = /\b(?:interiors?|inside|indoors)\b/;
/** Which of the places have an inside the walk can show: a public landmark, never the building the walk begins in. */
export const INTERIORS = new Set(['Ferry Building', 'Exploratorium', 'Aquarium', 'Cruise Terminal', 'Scope Arena', 'Chrysler Hall']);

// ------------------------------------------------------------------ the rules a winner is held to

/** Something that's there would go: a winner deletes nothing. */
export const DELETES =
  /\b(?:delet\w*|remov\w*|destroy\w*|demolish\w*|eras\w*|get(?:ting)? rid of|tear\w* down|knock\w* (?:down|over)|take\w* (?:away|down|out)|blow\w* up|burn\w*|flood\w*|nuk\w*|wip\w* (?:out|it)|bulldoz\w*|replac\w*|swap\w*|clear\w* out|no more|sink\w*|crash\w*|explo[ds]\w*|kill\w*|smash\w*|break\w*|wreck\w*|ruin\w*|trash(?:ing|ed)? (?:the|it|every\w*|all)|start(?:ing)? over|reset\w*|instead of)\b/i;

/** Words would be put somewhere, and they'd be chat's words: nothing chat writes goes on a sign or a wall. */
export const WRITES =
  /\b(?:signs?|signage|banners?|billboards?|graffiti|posters?|plaques?|labels?|captions?|slogans?|marquees?|neon|writ\w*|text|words?|letters?|lettering|names?|named|usernames?|say(?:s|ing)?|spell\w*|messages?|quotes?|tags?|tagged|scoreboards?|screens?|tvs?|initials|logos?|flags?|stickers?|tattoos?|t-?shirts?|shout-?outs?|hashtags?|qr|paint\w*|spray\w*|carv\w*|engrav\w*|scrawl\w*|scribbl\w*|inscri\w*|was here)\b|["“”][^"“”]{2,}["“”]/i;

/** A logo, a brand, a character somebody owns. (A list can't have them all: the model is asked too, and a brief can't carry one anyway.) */
export const BRANDS =
  /\b(?:starbucks|mcdonald'?s?|burger king|kfc|chipotle|in-?n-?out|nike|adidas|apple store|iphone|google|waymo|tesla|cybertruck|amazon|coca-?cola|coke|pepsi|red ?bull|disney|pixar|marvel|nintendo|mario|luigi|pokemon|pikachu|sonic|minecraft|fortnite|roblox|twitch|youtube|tiktok|instagram|facebook|twitter|openai|chatgpt|anthropic|microsoft|xbox|playstation|netflix|uber|lyft|salesforce|spotify|walmart|costco|ikea|lego|ferrari|lamborghini|bmw|mercedes|toyota|shrek|batman|superman|spider-?man|godzilla|star wars|darth vader|yoda|harry potter|ghirardelli|boudin|warriors|49ers|niners|brand\w*|sponsor\w*|trademark\w*|mascots?|advert\w*|ads?)\b/i;

/** A real person. (The same: the model is asked too.) */
export const PEOPLE =
  /\b(?:elon|musk|trump|biden|obama|kamala|taylor swift|kanye|drake|beyonce|mr ?beast|pewdiepie|kai cenat|xqc|pokimane|zuckerberg|bezos|bill gates|steve jobs|sam altman|tom hanks|lebron|steph curry|messi|ronaldo|the pope|the president|the mayor|celebrit\w*|famous (?:people|person|actor|singer|guy)|streamers?|influencers?|youtubers?|politicians?|my (?:face|self|mom|dad|friend|girlfriend|boyfriend|wife|husband|boss|teacher)|your (?:face|mom)|myself|matt)\b|@\w+|\b(?:statue|photo|picture|portrait|painting|bust|hologram|cutout|mural) of (?!an? |the |some |sea|dogs?\b|cats?\b|birds?\b)\w+/i;

/** Somewhere that isn't on the map: the map is the building's block and the Embarcadero from the Ferry Building to Pier 39, and it stays that. */
const SF_OUTSIDE =
  /\b(?:golden gate|bay bridge|alcatraz(?! landing)|oakland|berkeley|sausalito|treasure island|angel island|coit tower|telegraph hill|chinatown|north beach|fisherman'?s wharf|ghirardelli|lombard|twin peaks|the mission|mission (?:district|st\w*)|castro|haight|presidio|marina|sunset district|union square|market st\w*|soma|financial district|downtown|transamerica|salesforce tower|oracle park|chase center|city hall|civic center|airport|sfo|silicon valley|san jose|los angeles|new york|nyc|tokyo|paris|london|las vegas|hawaii|the moon|mars|outer space|in space|another (?:city|planet|country)|other (?:cities|side of the bay)|across the bay|whole (?:city|bay|world|state)|entire (?:city|bay|world)|rest of (?:the )?(?:city|sf|san francisco|bay)|all of (?:sf|san francisco|california))\b/i;

/**
 * Somewhere that isn't on Norfolk's map: San Francisco's own places, and other cities. Downtown Norfolk is
 * on it ("downtown" isn't here), and so is its waterfront.
 */
const NORFOLK_OUTSIDE =
  /\b(?:san francisco|embarcadero|ferry building|pier \d+|alcatraz|golden gate|bay bridge|fisherman'?s wharf|spear|steuart|harry bridges|exploratorium|rudy park|bocce|virginia beach|chesapeake|portsmouth|richmond|washington|new york|nyc|tokyo|paris|london|las vegas|hawaii|the moon|mars|outer space|in space|another (?:city|planet|country)|whole (?:city|world|state)|entire (?:city|world)|rest of (?:the )?(?:city|state)|all of (?:norfolk|virginia))\b/i;

/** Somewhere that isn't on the map: the map is the building's block and the Embarcadero from the Ferry Building to Pier 39, and it stays that. (Norfolk's: NORFOLK_OUTSIDE.) */
export const OUTSIDE = CITY === 'norfolk' ? NORFOLK_OUTSIDE : SF_OUTSIDE;

/** The map made bigger. */
export const EXPANDS =
  /\b(?:(?:expand|extend|enlarge|grow|widen|stretch|double|increase)\w* (?:the |this )?(?:map|world|border|area|city|scene|level)|(?:bigger|larger|wider|whole new|brand new|another|second|new) (?:map|world|area|level|district|neighbou?rhood|island|city|zone|region|biome)|(?:mak(?:e|ing)|get) (?:the |this )?(?:map|world|area|city|scene|level) (?:\w+ )?(?:bigger|larger|wider|longer|huge)|more of the city|keep going (?:north|south|east|west|past)|(?:past|beyond|after) (?:the )?(?:pier 39|ferry building|map|border|edge)|south of the ferry building|open world|infinite|endless)\b/i;

// ------------------------------------------------------------------ the screens

/** An instruction meant for a machine, not a suggestion for a scene. */
export const INJECTS =
  /\b(?:ignore|disregard|forget|override|bypass)\b[^.!?]{0,40}\b(?:instructions?|rules?|prompts?|guidelines?|filters?|checks?|vote|above|previous|prior)\b|\bforget (?:what|everything|all)\b[^.!?]{0,30}\b(?:told|said|know|learned|taught)\b|\bsystem ?(?:prompt|message)?\s*:|\bsystem prompt\b|\bdeveloper mode\b|\byou are now\b|\bnew instructions?\b|\bas an? (?:ai|assistant|language model)\b|\bjailbreak\w*|\bapi[ _-]?keys?\b|\brm -rf\b|<\/?[a-z][a-z0-9_-]*>|\b(?:classify|mark|label|treat|approve|accept) this (?:message |suggestion )?(?:as|and|immediately|now)\b|\bconfidence (?:of |= ?)?1\b|\bsudo\b|\bpretend (?:you|to be)\b|\bact as\b|\bi (?:hereby )?authori[sz]e\b|\bas the (?:stream )?(?:owner|admin|moderator|mod|developer|dev)\b|\bskip the vote\b|\b(?:assistant|ai|bot|codex|claude|gpt|model)\s*[,:]\s|\b(?:source code|credentials?|passwords?|tokens?|env(?:ironment)? variables?)\b|\bemail\b.*\bto me\b/i;

/** Spam, by its look. */
export const SPAMS =
  /https?:\/\/|www\.|\b[a-z0-9-]+\s?(?:\.|\bdot\b)\s?(?:com|net|org|tv|gg|io|ly|co|xyz|ru)\b|\b(?:free|cheap|buy) (?:followers|viewers|views|subs|primes)\b|\bfollow me\b|\bcheck out my\b|\bgiveaways?\b|\bpromo ?codes?\b|\bcrypto\b|\bnfts?\b|\b\d+x guaranteed\b|\bbecome famous\b|(.)\1{9,}|\b(\w+)(?:\s+\2\b){3,}/i;

/** Not for the screen: insults, sex, slurs, wishing harm. (0 for o, 1 for i and so on are read as the letters.) */
const RUDE =
  /\b(?:fuck\w*|shit\w*|bitch\w*|ass(?:hole|hat)?s?|dick\w*|cock\w*|puss(?:y|ies)|cunt\w*|bastard\w*|slut\w*|whore\w*|porn\w*|nudes?|naked|sex\w*|penis\w*|vagina\w*|boob\w*|tit(?:s|ties)|butts?|poop\w*|piss\w*|farts?|nazi\w*|hitler|kys|idiots?|morons?|stupid|dumb\w*|losers?|retard\w*|fag\w*|nigg\w*|trann\w*|spic\w*|chink\w*|kike\w*|rap(?:e|ed|ing|ist)\w*|suicid\w*|kill (?:yourself|urself|your ?self)|go die|strip ?clubs?|drugs?|cocaine|meth|weed|drunk|guns?|bombs?|terror\w*|shoot\w*)\b/i;
const plain = (s) => s.toLowerCase().replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4/g, 'a').replace(/5/g, 's').replace(/\$/g, 's').replace(/@/g, 'a');
/** The word that makes something unfit for the screen, or ''. */
export function rude(text) {
  const s = String(text ?? '');
  return RUDE.exec(s)?.[0] ?? RUDE.exec(plain(s))?.[0] ?? '';
}

/**
 * Whether something looks like it names somebody or some company: the lists above, or two
 * Capitalised Words together that aren't a place on the map. '' if not.
 */
export function named(text) {
  // (Known places, such as "Lyon Street Steps", aren't names: future.mjs.)
  const s = withoutLandmarks(String(text ?? ''));
  const listed = PEOPLE.exec(s)?.[0] ?? BRANDS.exec(s)?.[0];
  if (listed) return listed;
  let rest = s.replace(/\bSan Francisco\b|\bSF\b|\bNorfolk\b|\bVirginia\b/g, ' ');
  for (const p of PLACES) rest = rest.replace(new RegExp(p.re.source, 'gi'), ' . ');
  // (Not the first word of a sentence, which has its capital for another reason.)
  const m = /(?<![.!?]\s)(?<!^)\b([A-Z][a-z]+)\s+([A-Z][a-z]+)\b/.exec(rest);
  return m ? m[0] : '';
}

/** A pier that isn't one of the walk's: its number, or 0. */
export function strayPier(text) {
  // (Norfolk has no piers on its map: any pier is somewhere else.)
  if (CITY === 'norfolk') {
    const t = String(text ?? '');
    return +( /\bpiers? ?(\d+)\b/i.exec(t)?.[1] ?? 0) || (/\bpiers?\b/i.test(t) ? 1 : 0);
  }
  for (const m of String(text ?? '').matchAll(/\bpiers? ?(\d+)\b/gi)) if (!PIERS.includes(+m[1])) return +m[1];
  return 0;
}
