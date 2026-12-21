// Stream mode (?stream=1): the game plays itself, for a screen nobody's holding. It goes straight in with no
// start screen, the character starts in the building's lobby and walks out along the water (no elevator, no office),
// the computer plays bocce against itself, what's recently been built is shown beside the walk as a before and an
// after with their dates, and every so often "Recently changed" has the whole screen. Along the top of the walk is a
// strip that says what's building next (what chat picked, then the passes to come along the waterfront, every line checked
// twice: [queue]) with the vote's clock at its right-hand end ([pill]: "NEXT VOTE 42:18", or "VOTE CLOSING 0:20 ·
// !1 !2 !3"), and in its corner a round map with the walker in the middle; the strip and the map go while "Recently
// changed" has the screen, and the clock stays. Nothing on the screen says which building it is (no address, in the overlays, the feed
// or the street's own signs), and nothing's shown of upstairs. Nothing reaches it from the
// keyboard or the mouse, nothing's asked of any other site, and when the walker's stopped it finds another way or
// cuts to the next stop. A page that's loaded again (because a new build is being served, say) carries on from the
// stop it had got to, and a new feed is shown with no reload at all. Where it walks isn't a fixed way round
// ([explore]): it chooses the next place itself, not one it's just been to, leaning toward what's just been built,
// never outside the border, and with ?seed= the same walk every time. While the chat service is running (its two
// files are served and keep changing) the panel goes round its cards: the vote with its tally as it stands, the
// board, what chat picked, how to suggest; with counts and titles and nobody's name. H gives the walker to the host
// (keys or a gamepad, walking and looking only) and H again hands it back to the tour at the nearest stop. Then: the
// files it reads being missing or broken, and the game without ?stream=1 being just as it was. The map has the city
// under the game's ground (the bay, the buildings' footprints, from the game's OpenStreetMap files, with their
// credit), and in the walk's other bottom corner is where the walker is in words: the street or the place, and the
// part of town, never a building's number. And there's music under it: the tracks in public/stream/music in a shuffled
// order with none twice running, each fading into the next, quiet, quieter in host mode or with the microphone live,
// off with ?music=0, M, or the control file (no reload), and nothing about a track on the screen; its list of tracks
// is read again every half minute ([tracks]), so one can be added or taken away with the stream going: what's playing
// plays on, a list that can't be read changes nothing, and a stream with no tracks starts when it's given some. And the panel has
// parts of its own that are always there ([sidebar]): "Building now" at its top (what's being built right now, from
// the settings: always that, whatever chat has picked; a pick that's queued is first in "Building next"), a notice from the host when there is one, and at its foot a support card with a QR
// code made on the page and a bar of what's been raised (three surfaces, each its own dark teal, the words on
// each plain to read); all set in one file, /stream/sidebar.json, read again every
// few seconds, so that it can be changed while the stream is live. With real chat and nothing suggested yet, the
// panel says it's waiting for an idea; and a vote that's an hour long takes turns with the other cards until its last
// five minutes, and is pinned from then until its result has been up ([strip]: with the service's files read as they
// really are, some seconds old, the clock only ever counts down, and the vote is pinned once and stays pinned).
//
// Chat can make the avatar dance ([emote]: src/stream/Emotes.js, "!dance", and "!cheer"): the chat service says when, in
// /stream/ideas.json, and the walker stops, turns to the camera and does it, with "CHAT TRIGGERED !dance" over the walk,
// then walks on; &emote=dance does one with no chat. The panel says what the service has taken note of ("Added to the
// next vote", "Already built. Type !dance in chat!"), and suggests ideas three at a time from a bank of them ([prompts]:
// src/stream/Prompts.js), none of them something that's built.
// The update screen ([brb]: src/stream/Brb.js, "Updating San Francisco. Be right back") is off unless /stream/maintenance.json
// says `"active": true` or the address says &brb=1: a second's fade over the whole picture and a second's fade back, its
// lines of status taking turns, the file's own words in place of the screen's where they may be shown. The file is always
// a made-up one here (a route), and the script that writes it is run in a folder of its own: the stream's own file is
// never written, so nothing here can put the screen up for anybody watching.
//
//   node tests/stream-test.mjs [--url=…] [--skip=files,tour,explore,bocce,loop,update,map,music,tracks,chat,ideas,sidebar,strip,emote,brb,host,broken,normal] [--shots] [--w=1920] [--h=1080]
//
// --shots saves a few pictures of it into --out (screenshots/).
// Everything runs at ?pace=brisk (the walker sprints, stops are short, bocce is one frame, the screen changes sooner).
import { launch, tally, enter, arg, has, sleep, URL, OUT, ROOT } from './env.mjs';
import { checked, blocked } from '../scripts/building/safe.mjs';
import { TOUR, LINKS, BORDER, ICONIC, Explorer, heat as heatOf } from '../src/stream/Tour.js';
import { clock, PILL, HOLD } from '../src/stream/Overlay.js';
import { upNext, upcoming, line as queueLine, pass as queuePass, WALK, BUILDING_NEXT, FROM_CHAT, QUEUE } from '../src/stream/Queue.js';
import { SIDEBAR_DEFAULTS, BUILD_STATES, readSidebar, raisedOf } from '../src/stream/Sidebar.js';
import { qr, qrPath, QUIET } from '../src/stream/Qr.js';
import { keepLive, LIVE_FILES } from '../vite.config.js';
import { discreet, plainSign, addressed, upstairs, numbered, showable } from '../src/stream/Discreet.js';
import { chart as cityChart, inside as within } from '../src/stream/MapData.js';
import { placeAt, fit, STREETS, SPOTS, DISTRICTS } from '../src/stream/Places.js';
import { Music, Shuffle, files as musicFiles, listed as musicListed, control as musicControl, VOLUME, DUCK, FADE, LIST, CREDIT } from '../src/stream/Music.js';
import { MAINTENANCE_URL, BRB, BRB_MOST, BRB_WORDS, readMaintenance, headlineOf, forcedBy } from '../src/stream/Maintenance.js';
import { EMOTES, EMOTE, ACK, ACK_SAYS, emoteOf, builtAs, readAction, readCommands, readAcks } from '../src/stream/Emotes.js';
import { PROMPTS, PROMPT_BANK, pool as promptPool, trio as promptTrio, done as promptDone } from '../src/stream/Prompts.js';
import { present as chatPresent, fixed as chatFixed } from '../server/chat/ideas.mjs';
import { FIXTURES as CHAT_FIXTURES, OBJECTS as CHAT_OBJECTS } from '../server/chat/words.mjs';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import path from 'node:path';

const skip = arg('skip', '').split(',');
const SHOTS = has('shots');
const J = JSON.stringify;
const W = Number(arg('w', '1920'));
const H = Number(arg('h', '1080'));
if (SHOTS) mkdirSync(OUT, { recursive: true });
const { check, done } = tally();
const ORIGIN = new globalThis.URL(URL).origin;
const read = (file) => JSON.parse(readFileSync(path.join(ROOT, 'public/stream', file), 'utf8'));
/** "Wed 16 Dec, 2:55 am" */
const DATE = /^\w{3} \d{1,2} \w{3}, \d{1,2}:\d\d [ap]m$/;

// ------------------------------------------------------------------ the files it reads

const feed = read('feed.json');
const approved = read('approved.json');
if (!skip.includes('files')) {
  const bad = feed.entries.filter((e) => !e.id || !e.text?.trim() || Number.isNaN(Date.parse(e.time)) || !/^img\/[\w.-]+\.jpe?g$/.test(e.image) || !existsSync(path.join(ROOT, 'public/stream', e.image)));
  check(`[files] the feed has a few recent builds, each with what was done, when, and a picture that's there`, feed.entries.length >= 3 && feed.entries.length <= 10 && bad.length === 0, `${feed.entries.length} builds; bad: ${JSON.stringify(bad.map((e) => e.id))}`);
  const undated = feed.entries.filter((e) => !e.previous?.id || Number.isNaN(Date.parse(e.previous?.time)) || Date.parse(e.previous.time) > Date.parse(e.time));
  check(`[files] each has the date of what was there before, and it's no later than the change`, undated.length === 0, `undated: ${JSON.stringify(undated.map((e) => e.id))}`);
  const inside = (e, r) => Array.isArray(r) && r[0] >= 0 && r[1] >= 0 && r[0] + r[2] <= e.size[0] && r[1] + r[3] <= e.size[1] && r[2] > 100 && r[3] > 100;
  check(`[files] every picture's two views are marked, inside it, side by side (so none is shown whole, with its page's own words)`, feed.entries.every((e) => inside(e, e.before) && inside(e, e.after) && e.before[0] + e.before[2] <= e.after[0]), JSON.stringify(feed.entries.filter((e) => e.before).length) + ' marked');

  // No address, anywhere in the feed: not the building's, and not any other building's number.
  const raw = readFileSync(path.join(ROOT, 'public/stream/feed.json'), 'utf8');
  const said = feed.entries.map((e) => `${e.text} ${e.image} ${e.place ?? ''}`);
  const found = [/201\s*Spear/i.exec(raw)?.[0], /\b\d+\s+Spear\b/i.exec(raw)?.[0], /\b\d+\s+(Howard|Steuart|Main|Market|Mission)\s+(St|Street)\b/i.exec(raw)?.[0], /\bone\s+market\b/i.exec(raw)?.[0], ...said.map((t) => addressed(t))].filter(Boolean);
  check(`[files] no "201 Spear" in feed.json, and no building's number in front of a street ("<number> Spear")`, found.length === 0 && feed.entries.every((e) => discreet(e.text) === e.text), JSON.stringify(found));
  // Nothing from upstairs: the 17th floor, the office, the ping pong room, the inside of the elevator.
  const UP = /\b17th\b|seventeenth|\boffices?\b|ping[\s-]?pong|table[\s-]tennis|game[\s-]?room|\belevators?\b|\blift\s+(cab|car|interior)\b|upstairs|rooftop|conference|workspace/i;
  const up = feed.entries.filter((e) => UP.test(`${e.text} ${e.image}`) || upstairs(e.text) || !['street', 'lobby'].includes(e.place) || !showable(e));
  check(`[files] no build of the office in feed.json (17th floor, office, ping pong room, elevator interior): each is the street's or the lobby's`, up.length === 0 && feed.entries.length > 0, JSON.stringify(up.map((e) => `${e.id} ${e.place}: ${e.text}`)));
  const carries = feed.entries.filter((e) => numbered(e.text));
  check(`[files] and none of something that has the building's number on it (the mat, the canopy's address, a plate)`, carries.length === 0, JSON.stringify(carries.map((e) => e.text)));
  // The feed is kept up to date with nobody looking (scripts/stream-building-status.mjs), so each line has passed a second check too, by a
  // list of its own (scripts/building/safe.mjs): no room or furniture of the building, not its own front door, no number but a pier's.
  const strict = feed.entries.filter((e) => !checked(e.text).ok || blocked(e.image.replace(/[-_.]/g, ' ')));
  check(`[files] every line in the feed passes the second, stricter check as well (and its picture isn't named for anything indoors)`, strict.length === 0, JSON.stringify(strict.map((e) => [e.id, checked(e.text).why])));

  // The rules themselves (src/stream/Discreet.js).
  const rules = [
    [discreet('Match the honed limestone and fine joints in the 201 Spear lobby'), 'Match the honed limestone and fine joints in the lobby'],
    [discreet('Straighten the 201 Spear paving, drain and granite border along the curb'), 'Straighten the paving, drain and granite border along the curb'],
    [discreet('Place the two parked scooters beside the sedan at 201 Spear'), 'Place the two parked scooters beside the sedan at the lobby'],
    [discreet('201 Spear St: polish the brass'), 'The lobby: polish the brass'],
    [discreet('Match the smoked glass of 211 Main through the window'), 'Match the smoked glass of Main St through the window'],
    [discreet('Fit the white hydrant along the One Market curb'), 'Fit the white hydrant along the Market St curb'],
    [discreet('Extend the Pier 39 boardwalk to Pier Market'), 'Extend the Pier 39 boardwalk to Pier Market'],
    [discreet('Model the Pier 39 Market awning'), 'Model the Pier 39 Market awning'],
    [plainSign('201 SPEAR'), 'SPEAR'],
    [plainSign('201'), ''],
    [plainSign('201 TENANT LOUNGE'), 'TENANT LOUNGE'],
    [plainSign('88    THE TOWERS AT RINCON    88'), 'THE TOWERS AT RINCON'],
    [plainSign('155'), ''],
    [plainSign('188 The Embarcadero'), 'The Embarcadero'],
    [plainSign('PIER 39'), 'PIER 39'],
    [plainSign('39'), '39'],
    [plainSign('1008'), '1008'],
    [plainSign('1   Main Prison / Cellhouse'), '1   Main Prison / Cellhouse'],
    [plainSign('S P E A R'), 'S P E A R'],
    [addressed('Outside 201 Spear'), '201'],
    [addressed('the door of 88 Howard'), '88 Howard'],
    [addressed('Rincon Hill to Pier 39'), ''],
    [addressed(`${BUILDING_NEXT} ${FROM_CHAT} ${PILL.next} ${PILL.vote}`), ''],
    [!!upstairs('Match 17th-floor reception and corridor seating'), true],
    [!!upstairs('Fit the ping pong room lights'), true],
    [!!upstairs('Match the brushed steel inside the elevator'), true],
    [!!upstairs('Fit the poster wall at the office corridor turn'), true],
    [!!upstairs('Fit the low bound charcoal runner along the lift bank'), false],
    [!!upstairs('Model the recessed Spear tree wells and broken lower bark'), false],
    [showable({ text: 'Hang the lanterns along Pier 7', place: 'street' }), true],
    [showable({ text: 'Hang the lanterns along Pier 7', place: 'office' }), false],
    [showable({ text: 'Match the raised canopy address' }), false],
  ];
  const wrong = rules.filter(([got, want]) => got !== want);
  check(`[files] the rules: an address is taken out of a line and off a sign (pier and streetcar numbers stay), and upstairs is known by its words`, wrong.length === 0, JSON.stringify(wrong));
  // (Only Matt approves: the stream's copy of the list has nothing the queue's "Approved" section hasn't.)
  const queue = path.join(homedir(), 'codex-watch/idea-queue.md');
  const listed = existsSync(queue) ? [.../^## Approved[^\n]*\n([\s\S]*?)(?=^## |(?![\s\S]))/m.exec(readFileSync(queue, 'utf8'))?.[1].matchAll(/^- (SF-\d+): /gm) ?? []].map((m) => m[1]) : null;
  // (And not always all of it: the updater leaves out an idea whose words don't pass both privacy checks. scripts/building/feed.mjs.)
  check(`[files] approved.json has only what's under Approved in the idea queue`, Array.isArray(approved) && (listed ? approved.every((a) => listed.includes(a.id)) && approved.length <= listed.length : approved.length === 0), `approved.json ${JSON.stringify(approved.map((a) => a.id))}, queue ${JSON.stringify(listed)}`);
  const stops = TOUR.map((s) => s.id);
  check(
    `[files] the walk is from the lobby, by the street: no elevator, no office, bocce on the way`,
    stops[0] === 'lobby' && !stops.some((id) => /^back-/.test(id)) && LINKS.every(([a, b]) => stops.includes(a) && stops.includes(b)) && new Set(stops).size === stops.length && TOUR.every((s) => (Array.isArray(s.at) && s.at.length === 2) || s.at === 'bocce') && TOUR.every((s) => !s.act || s.act === 'bocce') && TOUR.some((s) => s.act === 'bocce') && !stops.some((id) => /lift|elevator|office|table|reception|lounge|kitchen|roof|floor|upstairs/.test(id)),
    `${stops.length} places, ${LINKS.length} links between them`,
  );
  const names = TOUR.map((t) => t.name).filter(Boolean);
  const odd = names.filter((n) => addressed(n) || upstairs(n) || (/\d/.test(n) && !/^Pier \d+$/.test(n)));
  check(`[files] the map's names for the stops are plain ones (Lobby, Spear St, Bocce courts, Ferry Building, Pier 39): never a building's number`, names.length >= 30 && odd.length === 0 && ['Lobby', 'Spear St', 'Howard St', 'Bocce courts', 'Ferry Building', 'Pier 39'].every((n) => names.includes(n)), JSON.stringify(odd));
  // "Building next", along the top of the walk (src/stream/Queue.js): chat's pick, then the passes to come. Every line of it checked twice.
  const texts = (list) => list.map((i) => i.text);
  const queued = upNext({ picked: 'Avatar dance', building: 'Pier 35 railings', recent: [] });
  check(`[queue] the strip is called "BUILDING NEXT" (it pairs with "BUILDING NOW" beside it), and what's in it is chat's pick first, said to be from chat, then the passes to come along the waterfront: the places the walk meets after the one being built`, J(queued) === J([{ text: 'Avatar dance (from chat)', from: 'chat' }, { text: 'Aquarium', from: 'pass' }, { text: 'Pier 39', from: 'pass' }, { text: 'Bocce courts', from: 'pass' }]) && BUILDING_NEXT === 'BUILDING NEXT' && FROM_CHAT === '(from chat)', J(queued));
  const on = upcoming({ building: 'Pier 9 bulkhead', recent: ['Added benches at the Exploratorium', 'Pier 17 railings'] });
  const lately = upcoming({ building: 'Refining SF waterfront details', recent: ['Pier 23 canopy', 'Pier 9 doors'] });
  const round = upcoming({ building: 'Pier 39 entrance', recent: [] });
  const nowhere = upcoming({ building: 'Refining SF waterfront details', recent: [] });
  check(
    `[queue] the passes to come: on from where the builder is, leaving out where it's just been; from where it last was if it doesn't say; round to the first after the last; and from the first if nothing's known`,
    on.join() === 'Fog Bridge,Pier 23,Cruise Terminal' && lately.join() === 'Cruise Terminal,Pier 29,Pier 31' && round.join() === 'Bocce courts,Harry Bridges Plaza,Ferry Building' && nowhere.join() === round.join() && upcoming({ building: 'Pier 35 railings', count: 1 }).join() === 'Aquarium',
    J({ on, lately, round, nowhere }),
  );
  const plain = WALK.map((w) => w.name);
  check(
    `[privacy] the places a pass can be said to be coming to are public ones on the waterfront, by name (${plain.length} of them, Bocce courts to Pier 39): no street, no lobby, no number but a pier's`,
    plain.length >= 15 && plain[0] === 'Bocce courts' && plain.at(-1) === 'Pier 39' && plain.includes('Ferry Building') && new Set(plain).size === plain.length && plain.every((n) => queuePass(n) === n && !addressed(n) && !upstairs(n) && checked(n).ok && (!/\d/.test(n) || /^Pier \d+$/.test(n)) && !/\b(St|Lobby|Spear|Howard|Steuart|Market|Broadway|Embarcadero)\b/.test(n)),
    plain.join(', '),
  );
  // What mustn't be up there, whoever wrote it: an address, a door's number, anything of upstairs.
  const never = ['Add a dog outside 201 Spear St', 'Dog at 201 Spear', '201 Spear lobby', 'New sign at 1 Market St', 'Ping pong table in the 17th floor office', 'A dog by the elevator', 'The 17th floor', 'Desks in the office', 'Reception sofa upstairs', 'Lanterns at 88 Howard'];
  const let_ = never.filter((t) => upNext({ picked: t, listed: [] }).length || upNext({ listed: [t] }).length || queueLine(t) || queuePass(t));
  check(`[privacy] a line with an address, a door's number or anything of upstairs in it never gets into "Building next", as chat's pick or as the host's: it's left out, not rewritten (${never.length} tried)`, let_.length === 0 && queueLine('Avatar dance') === 'Avatar dance' && queueLine('Seagulls at Pier 7') === 'Seagulls at Pier 7', J(let_));
  const hosts = upNext({ picked: 'Teach the avatar to dance', listed: ['Pier 39 entrance', '201 Spear lobby', 'the 17th floor office', 'Elevator doors', 'Spear St entrance', "Matt's desk", 'Ferry Building clock tower', 'Pier 7 boardwalk', 7, null], building: 'Pier 35 railings' });
  check(`[queue] the host's own list of what's coming (sidebar.json, "queue") is the list when there is one, after chat's pick, each line through the same two checks and one more: every word of it a known public place or thing`, J(texts(hosts)) === J(['Teach the avatar to dance (from chat)', 'Pier 39 entrance', 'Ferry Building clock tower', 'Pier 7 boardwalk']) && J(upNext({ listed: [] })) === '[]' && queuePass('Spear St entrance') === '' && queuePass('Pier 39 entrance') === 'Pier 39 entrance', J(texts(hosts)));
  const long = 'Teach the avatar a long and winding dance all the way along the pier';
  const musicians = upNext({ picked: 'Street musicians in Harry Bridges Plaza', listed: [] });
  check(`[queue] chat's pick may be as long as the service's own one line of an idea runs (${QUEUE.pick} characters: "Street musicians in Harry Bridges Plaza" is one), and a pass ${QUEUE.most}; anything longer is left out whole`, upNext({ picked: long, listed: [] }).length === 0 && long.length > QUEUE.pick && J(musicians.map((i) => i.text)) === J(['Street musicians in Harry Bridges Plaza (from chat)']) && queueLine('x'.repeat(QUEUE.most + 1)) === '' && queuePass('Pier 39 ' + 'entrance '.repeat(5).trim()) === '' && [...queued, ...hosts].every((i) => i.text.length <= QUEUE.pick + FROM_CHAT.length + 1), J(musicians));
  // The map's city, from the game's own two files (src/stream/MapData.js).
  const view = (f) => JSON.parse(readFileSync(path.join(ROOT, 'public/assets/view', f), 'utf8'));
  const city = cityChart(view('street.json'), view('bayview.json'));
  const onLand = (x, z) => city.land.some((l) => within(l, x, z));
  const inBlock = (x, z) => city.blocks.some((b) => within(b, x, z));
  const at = (id) => TOUR.find((t) => t.id === id).at;
  check(`[files] the map's land is the city's own shore: the streets are on it, the bay off the piers isn't`, city.land.length >= 1 && onLand(...at('spear-howard')) && onLand(...at('harry-bridges')) && onLand(...at('pier-39-walk')) && onLand(-1000, 200) && !onLand(-800, -600) && !onLand(-380, -420) && !onLand(-630, -400) && !onLand(-1500, -900), JSON.stringify({ land: city.land.length, points: city.land[0]?.pts.length / 2 }));
  check(`[files] the buildings are on it by their footprints: the lobby's and the Ferry Building's among several hundred, and no street is inside one`, city.blocks.length > 300 && inBlock(...at('lobby')) && inBlock(...at('ferry-hall')) && !inBlock(...at('spear-howard')) && !inBlock(...at('harry-bridges')) && city.streets.length > 20 && city.parks.length > 5, JSON.stringify({ blocks: city.blocks.length, streets: city.streets.length, parks: city.parks.length }));
  const kept = new Set([...city.land, ...city.blocks, ...city.parks, ...city.streets].flatMap((x) => Object.keys(x)));
  check(`[privacy] only shapes are taken from the map's files: no building's name or address comes with them`, [...kept].every((k) => ['pts', 'box', 'width'].includes(k)) && !/spear|\b201\b|name/i.test(JSON.stringify([...kept])) && city.credit === '© OpenStreetMap', JSON.stringify([...kept]));
  const none = cityChart(null, null);
  check(`[files] without the files there's no city and no credit (the map is the game's ground alone)`, none.land.length === 0 && none.blocks.length === 0 && none.credit === '' && cityChart({ buildings: 'x', streets: [{ kind: 'primary', p: [[1, 'a']] }] }, { coast: [[1, 2], 'x', [[0, 0]]], buildings: [{ p: null }] }).blocks.length === 0, '');

  // Where the walker is, in words (src/stream/Places.js).
  const shownNames = [...Object.values(STREETS), ...SPOTS.map((x) => x.name), ...DISTRICTS.map((x) => x.name)];
  const numbers = shownNames.filter((n) => /\d/.test(n) && !/^Pier \d{1,2}$/.test(n));
  check(`[privacy] every name the readout can show is written in the stream's own code, and none is a building's number`, shownNames.length >= 20 && shownNames.every((n) => fit(n) && !addressed(n) && !upstairs(n)) && numbers.length === 0 && !/spro|lobby|caf|floor|office/i.test(shownNames.join()), JSON.stringify(numbers));
  check(`[privacy] and a name with a number in it that isn't a pier's is never fit to show`, !fit('201 Spear') && !fit('201 Spear St') && !fit('Suite 1700') && !fit('17th floor') && !fit('Pier 139') && fit('Pier 39') && fit('Pier 7') && fit('Spear St') && !fit(''), '');
  const spot = (id) => (id === 'bocce' ? [-360, -130] : (TOUR.find((t) => t.id === id)?.at ?? null));
  const where = (x, z, zone, last) => {
    const q = placeAt(x, z, zone, spot, last);
    return `${q.name} / ${q.district}`;
  };
  check(
    `[place] the street by the game's own ground, the place round the tour's stops, the part of town by how far along the shore`,
    where(6, 7.4, 'lobby') === 'Spear St / Rincon Hill' && where(-5, 20, 'street') === 'Spear St / Rincon Hill' && where(-25, -40, 'howard') === 'Howard St / Rincon Hill' && where(-100, -95, 'steuart') === 'Steuart St / Rincon Hill' && where(-416, -180, 'harry-bridges-plaza') === 'Harry Bridges Plaza / Financial District' && where(-408, -262, 'ferry-hall') === 'Ferry Building / Financial District' && where(-600, -300, 'waterfront') === 'The Embarcadero / Financial District' && where(-830, -500, 'pier-seven') === 'Pier 7 / Northeast Waterfront' && where(-1300, -390, 'embarcadero') === 'The Embarcadero / Northeast Waterfront' && where(-1601, -475, 'x') === 'Cruise Terminal / Northeast Waterfront' && where(-2600, -372, 'pier-39-entrance') === "Pier 39 / Fisherman's Wharf",
    [where(6, 7.4, 'lobby'), where(-416, -180, 'harry-bridges-plaza'), where(-830, -500, 'pier-seven'), where(-2600, -372, 'pier-39-entrance')].join('; '),
  );
  check(`[privacy] the game's own name for the ground is never read: ground it has no street for is the Embarcadero by the water, and the street it was on before anywhere else`, where(-1300, -390, '201-spear-lobby') === 'The Embarcadero / Northeast Waterfront' && where(-60, -40, 'one-market-plaza', 'Howard St') === 'Howard St / Rincon Hill' && where(-60, -40, '', undefined) === 'Spear St / Rincon Hill', where(-60, -40, 'one-market-plaza', 'Howard St'));
  // The music (src/stream/Music.js).
  const music = JSON.parse(readFileSync(path.join(ROOT, 'public/stream/music/tracks.json'), 'utf8'));
  const tunes = musicFiles(music);
  check(`[files] the music: ${tunes.length} tracks listed (it can be added to: [tracks]), each a file that's there`, tunes.length >= 3 && music.tracks.length === tunes.length && tunes.every((f) => existsSync(path.join(ROOT, 'public/stream/music', f)) && statSync(path.join(ROOT, 'public/stream/music', f)).size > 500e3), JSON.stringify(tunes));
  check(`[files] only plain .mp3 names are taken from the list: nothing from another folder or another site`, musicFiles({ tracks: [{ file: '../secret.mp3' }, { file: 'https://example.com/a.mp3' }, { file: 'a b.mp3' }, { file: 'fine-1.mp3' }, { file: 'fine-1.mp3' }, { file: 7 }, null] }).join() === 'fine-1.mp3' && musicFiles(null).length === 0 && musicFiles({ tracks: 'x' }).length === 0, '');
  let twice = 0;
  let whole = true;
  for (let n = 2; n <= 8; n++) {
    const order = new Shuffle(n);
    const seq = Array.from({ length: n * 60 }, () => order.next());
    twice += seq.filter((v, i) => i > 0 && v === seq[i - 1]).length;
    for (let k = 0; k < seq.length; k += n) whole &&= new Set(seq.slice(k, k + n)).size === n;
  }
  const orders = new Set(Array.from({ length: 12 }, () => Array.from({ length: 8 }, ((o) => () => o.next())(new Shuffle(8))).join()));
  check(`[music] the order is shuffled: every track once a round, a different order each time, and never the same track twice running (2 to 8 tracks, 60 rounds each)`, twice === 0 && whole && orders.size >= 10 && new Shuffle(1).next() === 0 && new Shuffle(0).next() === -1, JSON.stringify({ twice, whole, orders: orders.size }));
  check(`[music] it's quiet (${VOLUME} of full), ducked to ${DUCK * 100}% of that, with a few seconds' fade from one track to the next`, VOLUME >= 0.25 && VOLUME <= 0.35 && DUCK >= 0.25 && DUCK <= 0.35 && FADE >= 2 && FADE <= 6, JSON.stringify({ VOLUME, DUCK, FADE }));
  check(`[music] the control file is taken at its word only where it's what it should be`, JSON.stringify(musicControl({ music: false, mic: true, volume: 0.2 })) === '{"music":false,"mic":true,"volume":0.2}' && JSON.stringify(musicControl({ music: 'no', mic: 1, volume: 7 })) === '{}' && JSON.stringify(musicControl(null)) === '{}' && JSON.stringify(musicControl([false])) === '{}', '');
  const player = readFileSync(path.join(ROOT, 'src/stream/Music.js'), 'utf8');
  check(`[privacy] a track's title is never read, and the one thing said on the screen is "${CREDIT}"`, !/\.title\b|\btitle:/.test(player) && CREDIT === '♪ AI-generated music' && music.tracks.every((t) => t.title && !player.includes(t.title)), '');

  // The list of tracks, read again with the stream going (Music.js: _list, _relist; Shuffle.relist). The order first, by itself.
  const lcg = (seed) => () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  check(
    `[tracks] what's read from tracks.json is a list to go by only if it is one: a list with nothing in it is ("no tracks"), and nothing at all, or a list of things that aren't tracks here, isn't`,
    JSON.stringify(musicListed({ tracks: [{ file: 'a.mp3' }, { file: '../b.mp3' }, { file: 'c.mp3' }] })) === '["a.mp3","c.mp3"]' && JSON.stringify(musicListed({ tracks: [] })) === '[]' && [null, undefined, 'a.mp3', 7, ['a.mp3'], {}, { tracks: 'all' }, { tracks: null }, { tracks: [{ file: '../x.mp3' }, { file: 7 }, null] }].every((v) => musicListed(v) === null),
    '',
  );
  {
    // Two tracks added, with none, some or all of the round gone: they're in the round that's going.
    let wrong = 0;
    let next = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const order = new Shuffle(5, lcg(seed));
      const gone = Array.from({ length: seed % 6 }, () => order.next());
      const left = order.bag.length;
      order.relist(7, [0, 1, 2, 3, 4], gone.at(-1) ?? -1);
      const round = Array.from({ length: left + 2 }, () => order.next());
      if (new Set(round).size !== left + 2 || !round.includes(5) || !round.includes(6) || round.some((i) => gone.includes(i)) || round[0] === gone.at(-1)) wrong++;
      if (round[0] >= 5) next++;
      // (And then it's a round of all seven, as ever.)
      const after = Array.from({ length: 7 }, () => order.next());
      if (new Set(after).size !== 7 || after[0] === round.at(-1)) wrong++;
    }
    check(`[tracks] tracks added to the list are in the round that's going, anywhere in what's left of it (the very next one, ${next} times in 300), before anything that's been played comes round again`, wrong === 0 && next > 60 && next < 290, JSON.stringify({ wrong, next }));
  }
  {
    // The list changing every which way under it: tracks taken off (what's playing among them), new ones, another order, one taken off and put back.
    let bad = 0;
    let draws = 0;
    let changes = 0;
    for (let seed = 1; seed <= 80; seed++) {
      const random = lcg(seed);
      const mix = (list) => list.map((f) => [random(), f]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
      let names = ['a', 'b', 'c', 'd'];
      let made = 0;
      let playing = '';
      const order = new Shuffle(names.length, random);
      for (let step = 0; step < 60; step++) {
        if (random() < 0.5) {
          const fresh = Array.from({ length: Math.floor(random() * 3) }, () => `new-${++made}`);
          const back = random() < 0.3 && playing && !names.includes(playing) ? [playing] : [];
          const list = mix([...names.filter(() => random() < 0.7), ...fresh, ...back]);
          const added = list.filter((f) => !names.includes(f));
          const rest = order.bag.map((i) => names[i]).filter((f) => list.includes(f));
          order.relist(list.length, names.map((f) => list.indexOf(f)), list.indexOf(playing));
          const now = order.bag.map((i) => list[i]);
          // (What was left of the round, in its order, less what's gone; every new one, once; nothing that isn't on the list.)
          if (JSON.stringify(now.filter((f) => !added.includes(f))) !== JSON.stringify(rest) || added.some((f) => now.filter((g) => g === f).length !== 1) || now.some((f) => f === undefined)) bad++;
          names = list;
          changes++;
        }
        for (let k = Math.floor(random() * 3); k > 0; k--) {
          const i = order.next();
          draws++;
          if (names.length ? !(Number.isInteger(i) && i >= 0 && i < names.length) || (names.length > 1 && names[i] === playing) : i !== -1) bad++;
          if (i >= 0) playing = names[i];
        }
      }
    }
    check(`[tracks] and with the list changed every which way (${changes} times: tracks taken off, the one playing among them, new ones, another order, one taken off and put back while it plays), what's left of the round is kept in its order, nothing that's gone is chosen, and the track that's playing is never the next (${draws} tracks chosen)`, bad === 0 && changes > 1500 && draws > 3000, JSON.stringify({ bad, changes, draws }));
  }
  // Then the player itself, with stand-ins for what the browser gives it: two <audio>s whose clocks go on when they're told to, and a server
  // that answers as it's told to.
  {
    const real = { fetch: globalThis.fetch, document: globalThis.document };
    const turn = () => new Promise((done) => setImmediate(done));
    const says = (body) => ({ ok: true, status: 200, json: async () => body });
    const ok = (...names) => says({ tracks: names.map((file) => ({ file, title: 'A title nobody reads' })) });
    const fails = (status) => ({ ok: false, status, json: async () => ({ tracks: [{ file: 'wrong.mp3' }] }) });
    const ABC = ['a.mp3', 'b.mp3', 'c.mp3'];
    const rig = async ({ reply, on = true, seed = 7, length = 200 } = {}) => {
      const net = { reply, asked: [] };
      const chosen = [];
      const audio = () => {
        const heard = {};
        let src = '';
        const a = {
          volume: 1,
          paused: true,
          ended: false,
          error: null,
          readyState: 0,
          currentTime: 0,
          duration: NaN,
          begun: 0,
          addEventListener: (type, fn) => (heard[type] = fn),
          fire: (type) => heard[type]?.(),
          play: () => ((a.paused = false), a.begun++, Promise.resolve()),
          pause: () => void (a.paused = true),
          get src() {
            return src;
          },
          set src(v) {
            src = v;
            chosen.push(v.split('/').pop());
            Object.assign(a, { paused: true, ended: false, error: null, readyState: 4, currentTime: 0, duration: length });
          },
        };
        return a;
      };
      globalThis.document = { createElement: (tag) => (tag === 'audio' ? audio() : { hidden: false }) };
      globalThis.fetch = (url, opts) => {
        if (!/\/tracks\.json$/.test(url)) return Promise.resolve(says(null));
        net.asked.push({ url, cache: opts?.cache });
        const r = typeof net.reply === 'function' ? net.reply() : net.reply;
        return r === 'down' ? Promise.reject(new TypeError('Failed to fetch')) : Promise.resolve(r);
      };
      const music = new Music({ root: { appendChild() {}, insertBefore() {} }, black: null }, { on, random: lcg(seed) });
      /** `seconds` go by, a frame at a time, and the players' clocks with them. */
      const run = async (seconds, dt = 0.25) => {
        for (let t = 0; t < seconds - 1e-9; t += dt) {
          for (const a of music.players) {
            if (a.paused || a.ended) continue;
            a.currentTime = Math.min(a.duration, a.currentTime + dt);
            if (a.currentTime >= a.duration) {
              a.ended = true;
              a.fire('ended');
            }
          }
          music.update(dt);
          await turn();
        }
      };
      /** The list's read now, as it is at the half minute, and a frame goes by. */
      const reread = () => ((music._due = 0), run(0.25));
      /** What mustn't change when the list does: which player it is, what each has, whether it's going, how many times it's been begun. */
      const hold = () => JSON.stringify({ cur: music.cur, fading: music._fading > 0, players: music.players.map((a) => [a.src, a.paused, a.ended, a.begun]), file: music.file, plays: music.state.plays, errors: music.state.errors });
      await turn();
      return { music, net, chosen, run, reread, hold };
    };
    try {
      // When it's read.
      let r = await rig({ reply: ok(...ABC) });
      let m = r.music;
      const first = { asked: r.net.asked.length, tracks: m.state.tracks, going: !m.now.paused, file: m.file[m.cur] };
      await r.run(LIST - 0.5);
      const before = r.net.asked.length;
      await r.run(1);
      const after = r.net.asked.length;
      await r.run(270);
      check(
        `[tracks] tracks.json is read as the page starts and again every ${LIST} s (${r.net.asked.length} times in five minutes), never from a cache; the same list again changes nothing`,
        LIST === 30 && first.asked === 1 && first.tracks === 3 && first.going && ABC.includes(first.file) && before === 1 && after === 2 && r.net.asked.length === 11 && r.net.asked.every((q) => q.url === '/stream/music/tracks.json' && q.cache === 'no-store') && m.state.lists === 11 && m.state.kept === 0 && m.state.changes === 1,
        JSON.stringify({ first, before, after, asked: r.net.asked.length, state: [m.state.lists, m.state.kept, m.state.changes] }),
      );

      // A track's added (at the head of the list: everything else's place in it moves).
      r = await rig({ reply: ok(...ABC) });
      m = r.music;
      await r.run(20);
      const X = m.state.file;
      let was = { hold: r.hold(), now: m.now, time: m.now.currentTime, track: m.state.track, volume: m.now.volume, part: m.part.join() };
      r.net.reply = ok('new.mp3', ...ABC);
      await r.reread();
      const added = { same: r.hold() === was.hold && m.now === was.now && m.part.join() === was.part && m.now.volume === was.volume, went: m.now.currentTime - was.time, tracks: m.state.tracks, track: m.state.track, at: m.tracks[m.index[m.cur]], file: m.file[m.cur] };
      const begun = r.chosen.length;
      await r.run(600);
      const round = r.chosen.slice(begun);
      check(
        `[tracks] a track added while another plays: the list has it at its next reading, and what's playing isn't touched (the same player, the same file, its clock going on, nothing begun again), only found again by its name in the new list`,
        added.same && added.went === 0.25 && added.tracks === 4 && added.track === was.track + 1 && added.at === X && added.file === X && m.state.changes === 2,
        JSON.stringify({ added, was: was.track }),
      );
      check(`[tracks] and the new track is played in the round that's going: the next three are it and the two that hadn't been played, before the first comes round again`, round.length === 3 && [...round].sort().join() === [...ABC.filter((f) => f !== X), 'new.mp3'].sort().join(), JSON.stringify({ first: X, round }));

      // The track that's playing is taken off the list.
      r = await rig({ reply: ok(...ABC) });
      m = r.music;
      await r.run(20);
      const Z = m.state.file;
      const rest = ABC.filter((f) => f !== Z);
      was = { hold: r.hold(), now: m.now, time: m.now.currentTime };
      r.net.reply = ok(...rest);
      await r.reread();
      const off = { same: r.hold() === was.hold && m.now === was.now, went: m.now.currentTime - was.time, tracks: m.state.tracks, track: m.state.track };
      await r.run(1);
      off.file = m.state.file;
      off.playing = m.state.playing;
      await r.run(176);
      const fade = { fading: m.state.fading, both: m.players.every((a) => !a.paused && !a.ended), out: m.file[m.cur], into: m.file[1 - m.cur] };
      await r.run(1200);
      const since = r.chosen.slice(1);
      check(
        `[tracks] a track taken off the list while it's playing plays on, known by its name still (and by no place in the list), to its end and its fade into one that is on the list; and it isn't chosen again (${since.length} tracks on)`,
        off.same && off.went === 0.25 && off.tracks === 2 && off.track === -1 && off.file === Z && off.playing && fade.fading && fade.both && fade.out === Z && rest.includes(fade.into) && since.length >= 6 && since.every((f, i) => rest.includes(f) && f !== (i ? since[i - 1] : Z)),
        JSON.stringify({ Z, off, fade, since }),
      );

      // The list changes part way through a fade from one track into the next: both of them taken off it.
      r = await rig({ reply: ok(...ABC) });
      m = r.music;
      await r.run(198);
      const [out, into] = [m.file[m.cur], m.file[1 - m.cur]];
      const third = ABC.find((f) => f !== out && f !== into);
      was = { hold: r.hold(), fading: m._fading, part: [...m.part], cur: m.cur };
      r.net.reply = ok(third);
      await r.reread();
      const mid = { same: r.hold() === was.hold, fading: m._fading, part: [...m.part], both: m.players.every((a) => !a.paused && !a.ended), tracks: m.state.tracks };
      await r.run(4);
      const done = { file: m.state.file, track: m.state.track, sounding: m.players.filter((a) => !a.paused && !a.ended).length, cur: m.cur };
      await r.run(600);
      const then = r.chosen.slice(2);
      check(
        `[tracks] a change of list part way through a fade leaves the fade going (both tracks taken off the list: they cross all the same, and the one coming in plays to its end); then it's on to what the list has, the one track, over again`,
        was.fading > 0 && was.fading < FADE && mid.same && mid.tracks === 1 && was.fading - mid.fading === 0.25 && mid.both && mid.part[was.cur] < was.part[was.cur] && mid.part[1 - was.cur] > was.part[1 - was.cur] && mid.part.every((v) => v > 0 && v < 1) && done.file === into && done.track === -1 && done.sounding === 1 && done.cur === 1 - was.cur && then.length >= 2 && then.every((f) => f === third),
        JSON.stringify({ out, into, third, was: [was.fading, was.part], mid, done, then }),
      );

      // What can't be read, or isn't a list.
      r = await rig({ reply: ok(...ABC) });
      m = r.music;
      await r.run(20);
      was = { hold: r.hold(), time: m.now.currentTime, tracks: m.tracks.join(), bag: m.order.bag.join() };
      const bad = {
        'the server answers 500': fails(500),
        'the file is gone (404)': fails(404),
        'no answer at all': 'down',
        'half a file': { ok: true, status: 200, json: async () => Promise.reject(new SyntaxError('Unexpected end of JSON input')) },
        'a file that says nothing': says(null),
        'no list in it': says({ updated: 'today' }),
        'a list that is not one': says({ tracks: 'all of them' }),
        'a list of things that are not tracks here': says({ tracks: [{ file: '../../secret.mp3' }, { file: 'https://example.com/a.mp3' }, { file: 7 }] }),
        'only names': says(['a.mp3']),
        'only a word': says('a.mp3'),
      };
      const changed = [];
      for (const [what, reply] of Object.entries(bad)) {
        const kept = m.state.kept;
        r.net.reply = reply;
        await r.reread();
        if (m.state.kept !== kept + 1 || m.tracks.join() !== was.tracks || m.order.bag.join() !== was.bag || r.hold() !== was.hold || m.state.changes !== 1 || m.state.tracks !== 3) changed.push(what);
      }
      const went = m.now.currentTime - was.time;
      r.net.reply = ok(...ABC, 'd.mp3');
      await r.reread();
      check(
        `[tracks] a tracks.json that can't be read, or isn't a list, changes nothing (${Object.keys(bad).length} ways: ${Object.keys(bad).join('; ')}): the tracks it had, the round it was in, and what's playing, which plays on; and the next good one is taken`,
        changed.length === 0 && went === 0.25 * Object.keys(bad).length && m.state.kept === Object.keys(bad).length && m.state.tracks === 4 && m.state.changes === 2 && r.hold() === was.hold,
        JSON.stringify({ changed, went, kept: m.state.kept, tracks: m.state.tracks }),
      );

      // "tracks": [] is no tracks: what's playing plays out, and that's all. Then there are some again.
      r = await rig({ reply: ok('a.mp3', 'b.mp3') });
      m = r.music;
      await r.run(20);
      was = { hold: r.hold() };
      r.net.reply = ok();
      await r.reread();
      const none = { same: r.hold() === was.hold, tracks: m.state.tracks, playing: m.state.playing };
      await r.run(190);
      const over = { playing: m.state.playing, fading: m.state.fading, chosen: r.chosen.length, errors: m.state.errors, credit: m.state.credit };
      r.net.reply = ok('e.mp3', 'f.mp3');
      await r.run(LIST + 1);
      const back = { playing: m.state.playing, file: m.state.file, chosen: r.chosen.length, plays: m.state.plays, credit: m.state.credit };
      check(
        `[tracks] a list with nothing in it is no tracks: what's playing plays to its end and nothing follows it; and when the list has tracks again, the music starts by itself at the next reading`,
        none.same && none.tracks === 0 && none.playing && !over.playing && !over.fading && over.chosen === 1 && over.errors === 0 && !over.credit && back.playing && ['e.mp3', 'f.mp3'].includes(back.file) && back.chosen === 2 && back.plays === 2 && back.credit,
        JSON.stringify({ none, over, back }),
      );

      // None at first.
      r = await rig({ reply: fails(404) });
      m = r.music;
      await r.run(65);
      const empty = { asked: r.net.asked.length, kept: m.state.kept, tracks: m.state.tracks, chosen: r.chosen.length, playing: m.state.playing, errors: m.state.errors };
      r.net.reply = ok('a.mp3', 'b.mp3');
      await r.run(LIST);
      const found = { playing: m.state.playing, tracks: m.state.tracks, chosen: r.chosen.length, plays: m.state.plays, file: m.state.file };
      check(
        `[tracks] with no tracks.json when the page starts it's silent, and goes on asking; when there is one, the music starts by itself (within ${LIST} s)`,
        empty.asked === 3 && empty.kept === 3 && empty.tracks === 0 && empty.chosen === 0 && !empty.playing && empty.errors === 0 && found.playing && found.tracks === 2 && found.chosen === 1 && found.plays === 1 && ['a.mp3', 'b.mp3'].includes(found.file),
        JSON.stringify({ empty, found }),
      );
      // With the music off: nothing's asked for, and nothing starts till it's on.
      r = await rig({ reply: ok('a.mp3', 'b.mp3'), on: false });
      await r.run(65);
      const offAsked = r.net.asked.length;
      r.music.mute(false);
      await r.run(1);
      const onNow = { asked: r.net.asked.length, playing: r.music.state.playing, chosen: r.chosen.length };
      r = await rig({ reply: ok() });
      r.music.mute(true);
      r.net.reply = ok('a.mp3', 'b.mp3');
      await r.run(65);
      const quiet = { asked: r.net.asked.length, chosen: r.chosen.length, tracks: r.music.state.tracks };
      r.music.mute(false);
      await r.run(1);
      const loud = { asked: r.net.asked.length, chosen: r.chosen.length, playing: r.music.state.playing, tracks: r.music.state.tracks };
      check(
        `[tracks] with the music off the list isn't asked for, and tracks that come meanwhile start nothing; turned on, it's read at once and the music starts`,
        offAsked === 0 && onNow.asked === 1 && onNow.playing && onNow.chosen === 1 && quiet.asked === 1 && quiet.chosen === 0 && quiet.tracks === 0 && loud.asked === 2 && loud.chosen === 1 && loud.playing && loud.tracks === 2,
        JSON.stringify({ offAsked, onNow, quiet, loud }),
      );

      // Taken off the list and put back while it's still playing: it's on the list again, and it isn't the next.
      let twice = 0;
      let lost = 0;
      for (let seed = 1; seed <= 24; seed++) {
        r = await rig({ reply: ok(...ABC), seed, length: 40 });
        await r.run(5);
        const P = r.music.state.file;
        const others = ABC.filter((f) => f !== P);
        r.net.reply = ok(...others);
        await r.reread();
        const list = seed % 2 ? [...others, P] : [P, ...others];
        r.net.reply = ok(...list);
        await r.reread();
        if (r.music.state.track !== list.indexOf(P) || r.music.file[r.music.cur] !== P || r.chosen.length !== 1) lost++;
        await r.run(120);
        if (r.chosen.length < 3 || r.chosen.some((f, i) => i > 0 && f === r.chosen[i - 1])) twice++;
      }
      check(`[tracks] a track taken off the list and put back while it's still playing is found on the list again, and isn't the next one played (24 orders tried)`, twice === 0 && lost === 0, JSON.stringify({ twice, lost }));

      // An answer that comes after a later one's.
      r = await rig({ reply: ok('a.mp3', 'b.mp3') });
      const slow = {};
      r.net.reply = () => new Promise((answer) => (slow.answer = answer));
      await r.reread();
      r.net.reply = ok(...ABC);
      await r.reread();
      const newer = r.music.state.tracks;
      slow.answer(ok('a.mp3'));
      await turn();
      await turn();
      check(`[tracks] an answer that comes late, after a later reading's, isn't taken for news`, newer === 3 && r.music.state.tracks === 3 && r.music.tracks.join() === ABC.join() && r.music.state.changes === 2 && r.net.asked.length === 3, JSON.stringify({ newer, tracks: r.music.tracks, asked: r.net.asked.length }));
    } finally {
      globalThis.fetch = real.fetch;
      if (real.document === undefined) delete globalThis.document;
      else globalThis.document = real.document;
    }
  }
  // The update screen (src/stream/Brb.js, src/stream/Maintenance.js): its file, its words, and the script that writes the file.
  {
    const given = readFileSync(path.join(ROOT, 'public/stream/maintenance.json'), 'utf8');
    check(`[brb] the update screen's file is in the repo and says it's off: { "active": false }, and nothing else; and a build leaves the stream's own copy as it is`, J(JSON.parse(given)) === '{"active":false}' && MAINTENANCE_URL === '/stream/maintenance.json' && LIVE_FILES.includes('stream/maintenance.json'), given);
    const on = [true].map((active) => readMaintenance({ active })?.active);
    const off = [false, 'true', 1, 'on', null, undefined, {}, []].map((active) => readMaintenance({ active })?.active);
    check(`[brb] on is "active": true and nothing else: not "true", not 1, not a file with no say; and what isn't a file at all is no reading`, J(on) === '[true]' && off.every((a) => a === false) && readMaintenance(null) === null && readMaintenance([]) === null && readMaintenance('on') === null && readMaintenance({})?.active === false, J(off));
    const own = [BRB_WORDS.kicker, BRB_WORDS.headline, BRB_WORDS.sub, BRB_WORDS.detail, ...BRB_WORDS.status];
    const notOk = own.filter((t) => !checked(t).ok || addressed(t) || discreet(t) !== t || /\d/.test(t.replace(/\bPier \d{1,2}\b/g, '')));
    check(`[privacy] the screen's own words pass both checks every line of the stream does: no address, no number but a pier's, nothing of indoors (${own.length} lines)`, notOk.length === 0 && BRB_WORDS.headline === 'Updating San Francisco' && BRB_WORDS.sub === 'Be right back' && BRB_WORDS.status.length >= 5 && new Set(BRB_WORDS.status).size === BRB_WORDS.status.length && BRB_WORDS.status.every((t) => t.length <= BRB_MOST.status && !/[.…]$/.test(t)), J(notOk));
    const read = readMaintenance({ active: true, headline: 'Rebuilding Pier 39', detail: '  A new   boardwalk is going in.  ', status: ['Counting sea lions...', 'Feeding the gulls…', 'Counting sea lions', 7, null, ''] });
    check(`[brb] the file's own words are taken where it gives some: a headline, a detail, lines of status (tidied, said once each, with no "…" of their own)`, J(read) === J({ active: true, headline: 'Rebuilding Pier 39', detail: 'A new boardwalk is going in.', status: ['Counting sea lions', 'Feeding the gulls'] }), J(read));
    const never = ['Rebuilding 201 Spear', 'New doors at 201 Spear St', 'Polishing the lobby at 211 Main', 'Fixing the 17th floor office', 'Tidying the ping pong room', 'Riding the elevator', 'Back in 10 minutes', 'See mattmiller.dev for more', 'Sweeping Spear St entrance'];
    const let_ = never.filter((t) => readMaintenance({ active: true, headline: t }).headline || readMaintenance({ active: true, detail: t }).detail || readMaintenance({ active: true, status: [t] }).status.length);
    const long = readMaintenance({ active: true, headline: 'x'.repeat(BRB_MOST.headline + 1), detail: 'y '.repeat(BRB_MOST.detail), status: Array.from({ length: 30 }, (_, i) => `Counting gulls on Pier ${i + 1}`) });
    check(`[privacy] a line of the file's with an address, a door's number, anything of upstairs or a number that isn't a pier's is never shown, as headline, detail or status: it's left out, and the screen says its own (${never.length} tried)`, let_.length === 0 && long.headline === '' && long.detail === '' && long.status.length === BRB_MOST.lines, J(let_));
    check(`[brb] a headline is its first word small over the rest large ("Updating" over "San Francisco"); and &brb=1 is on, &brb=0 off, anything else the file's to say`, J(headlineOf(BRB_WORDS.headline)) === J({ top: 'Updating', big: 'San Francisco' }) && J(headlineOf('Paused')) === J({ top: '', big: 'Paused' }) && J(headlineOf('Rebuilding Pier 39')) === J({ top: 'Rebuilding', big: 'Pier 39' }) && forcedBy('1') === true && forcedBy('0') === false && forcedBy(null) === null && forcedBy('yes') === null && forcedBy('') === null, '');
    check(`[brb] it fades in about a second, reads its file every couple, and a line of status has a few seconds`, BRB.fade >= 0.8 && BRB.fade <= 1.2 && BRB.poll >= 1 && BRB.poll <= 5 && BRB.turn >= 3 && BRB.turn <= 8 && BRB.swap < 1, J(BRB));

    // A build of the game leaves the stream's own copy of the file as it is (vite.config.js: keepLive), whichever way it says.
    {
      const tmp = mkdtempSync(path.join(tmpdir(), 'stream-brb-build-'));
      const kept = path.join(tmp, 'dist/stream/maintenance.json');
      /** What a build does to dist: empties it, and copies public into it (`says`: what public's file says). */
      const build = async (says) => {
        const plugin = keepLive();
        plugin.configResolved({ root: tmp, build: { outDir: 'dist' } });
        await plugin.buildStart();
        rmSync(path.join(tmp, 'dist'), { recursive: true, force: true });
        mkdirSync(path.dirname(kept), { recursive: true });
        writeFileSync(kept, says);
        await plugin.closeBundle();
        return readFileSync(kept, 'utf8');
      };
      const first = await build(given);
      writeFileSync(kept, '{"active":true,"detail":"Up, while a build is made"}');
      const up = await build(given);
      writeFileSync(kept, given);
      const down = await build('{"active":true}');
      check(`[brb] a build of the game doesn't take the update screen down, or put it up: the first build gives the stream the repo's file (off); after that the stream's own copy is left as it is, whatever public's says`, first === given && up === '{"active":true,"detail":"Up, while a build is made"}' && down === given, J({ first, up, down }));
      rmSync(tmp, { recursive: true, force: true });
    }

    // The picture behind it: large enough for the screen and the slow move across it.
    const art = readFileSync(path.join(ROOT, 'src/stream/brb-backdrop.jpg'));
    let size = null;
    for (let i = 2; i < art.length - 9 && !size; ) {
      if (art[i] !== 0xff) break;
      const kind = art[i + 1];
      const len = art.readUInt16BE(i + 2);
      if (kind >= 0xc0 && kind <= 0xc3) size = [art.readUInt16BE(i + 7), art.readUInt16BE(i + 5)];
      i += 2 + len;
    }
    check(`[brb] the picture behind it is there, a JPEG larger than the screen (so the move across it never shows a soft edge), and not a heavy one`, art[0] === 0xff && art[1] === 0xd8 && !!size && size[0] >= 2400 && Math.abs(size[0] / size[1] - 16 / 9) < 0.01 && art.length > 150e3 && art.length < 900e3, J({ size, kb: Math.round(art.length / 1024) }));

    // The script that writes the file (scripts/stream-maintenance.mjs), in a folder of its own: never the stream's.
    const tmp = mkdtempSync(path.join(tmpdir(), 'stream-brb-'));
    for (const d of ['public/stream', 'dist/stream']) {
      mkdirSync(path.join(tmp, d), { recursive: true });
      writeFileSync(path.join(tmp, d, 'maintenance.json'), given);
    }
    const real = ['public/stream/maintenance.json', 'dist/stream/maintenance.json'].map((f) => (existsSync(path.join(ROOT, f)) ? readFileSync(path.join(ROOT, f), 'utf8') : null));
    const run = (...args) => {
      try {
        return { code: 0, out: execFileSync(process.execPath, [path.join(ROOT, 'scripts/stream-maintenance.mjs'), ...args, `--root=${tmp}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) };
      } catch (e) {
        return { code: e.status, out: `${e.stdout ?? ''}${e.stderr ?? ''}` };
      }
    };
    const both = () => ['dist/stream', 'public/stream'].map((d) => readFileSync(path.join(tmp, d, 'maintenance.json'), 'utf8'));
    const said = [run('status')];
    said.push(run('on'));
    const up = both();
    said.push(run('on', '--headline', 'Rebuilding Pier 39', '--detail', 'A new boardwalk is going in.', '--status', 'Counting sea lions...', '--status', 'Rolling the fog back in'));
    const worded = both();
    check(`[brb] the script puts it up: "on" writes { "active": true } to the build's file and to public's, whole and the same, and says so; with words, those too`, said[0].code === 0 && /update screen: off/.test(said[0].out) && said[1].code === 0 && /update screen: ON/.test(said[1].out) && up[0] === up[1] && J(JSON.parse(up[0])) === '{"active":true}' && said[2].code === 0 && worded[0] === worded[1] && J(JSON.parse(worded[0])) === J({ active: true, headline: 'Rebuilding Pier 39', detail: 'A new boardwalk is going in.', status: ['Counting sea lions', 'Rolling the fog back in'] }) && /Rebuilding \/ Pier 39/.test(said[2].out), said.map((r) => r.code).join());
    const bad = run('on', '--detail', 'New doors at 201 Spear St', '--status', 'Fixing the 17th floor office');
    check(`[privacy] the script won't write a line the stream wouldn't show: it says which and why, and the files are as they were`, bad.code === 1 && /201 Spear St/.test(bad.out) && /an address/.test(bad.out) && /upstairs/.test(bad.out) && J(both()) === J(worded), bad.out.slice(0, 200));
    const down = run('off');
    const kept = both();
    const reset = run('off', '--reset');
    const clean = both();
    const left = ['dist/stream', 'public/stream'].flatMap((d) => readdirSync(path.join(tmp, d))).filter((f) => f !== 'maintenance.json');
    check(`[brb] "off" takes it down and keeps the words for next time (saying it has); "off --reset" leaves the file as the repo has it, byte for byte; nothing's left beside either file`, down.code === 0 && /update screen: off/.test(down.out) && /kept from before/.test(down.out) && JSON.parse(kept[0]).active === false && JSON.parse(kept[0]).headline === 'Rebuilding Pier 39' && kept[0] === kept[1] && reset.code === 0 && clean[0] === given && clean[1] === given && left.length === 0, J({ kept: kept[0], left }));
    const usage = run('sideways');
    check(`[brb] and none of that touched the stream's own two files (the script was run in a folder of its own); a word it doesn't know changes nothing`, J(['public/stream/maintenance.json', 'dist/stream/maintenance.json'].map((f) => (existsSync(path.join(ROOT, f)) ? readFileSync(path.join(ROOT, f), 'utf8') : null))) === J(real) && usage.code === 1 && J(both()) === J(clean), J(real));
    rmSync(tmp, { recursive: true, force: true });
  }
  // ---- "!dance": what the page makes of the chat service's word. (No browser.)
  {
    const at = '2026-12-18T18:00:00.000Z';
    const plus = (s) => new Date(Date.parse(at) + s * 1000).toISOString();
    const file = (action, more = {}) => ({ updated: plus(2), action, ...more });
    const glb = (name) => {
      const b = readFileSync(path.join(ROOT, 'public/models', name));
      return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
    };
    const models = readdirSync(path.join(ROOT, 'public/models')).filter((f) => /^(matt|deep|steven)\.glb$/.test(f));
    const clips = models.map((m) => [m, (glb(m).animations ?? []).map((a) => a.name)]);
    check(`[emote] chat's commands for the avatar are "!dance" and "!cheer": each is a clip every character has (${models.join(', ')}), played for a few seconds. There's no "!wave": the models have no clip of one`, J(Object.keys(EMOTES)) === J(['dance', 'cheer']) && EMOTES.dance.clip === 'win_floss' && EMOTES.dance.seconds >= 5 && EMOTES.dance.seconds <= 8 && EMOTES.cheer.clip === 'win_victory_jump' && models.length === 3 && clips.every(([, names]) => Object.values(EMOTES).every((e) => names.includes(e.clip))) && !clips.some(([, names]) => names.some((n) => /wave/i.test(n))) && !emoteOf('wave'), J(clips));
    check(`[emote] a command is known by its word, with or without the "!", in any case`, emoteOf('dance') === EMOTES.dance && emoteOf('!Dance') === EMOTES.dance && emoteOf(' !CHEER ') === EMOTES.cheer && emoteOf('') === null && emoteOf(null) === null && emoteOf('constructor') === null && emoteOf('toString') === null);
    const a = { id: 'dance-abc123', cmd: 'dance', at, cooldownUntil: plus(75) };
    check(`[emote] the service's record is read for which command, how old it is and how long before the next: { id, cmd, age, cooldown }`, J(readAction(file(a))) === J({ id: 'dance-abc123', cmd: 'dance', age: 2, cooldown: 75 }) && readAction(file({ ...a, cmd: 'cheer' })).cmd === 'cheer' && readAction(file({ ...a, cooldownUntil: 'soon' })).cooldown === 0, J(readAction(file(a))));
    const bad = [null, undefined, 'dance', 7, [], [a], { ...a, cmd: 'wave' }, { ...a, cmd: 'constructor' }, { ...a, cmd: 7 }, { ...a, id: '' }, { ...a, id: 'x'.repeat(60) }, { ...a, id: '<b>dance</b>' }, { ...a, id: 7 }, { ...a, at: 'now' }, { ...a, at: undefined }];
    check(`[emote] what isn't one is nothing: no record, a command the page doesn't know, an id that isn't one, no time (${bad.length} tried)`, bad.every((x) => readAction(file(x)) === null) && readAction(null) === null && readAction({}) === null && readAction({ action: a }) === null, J(bad.filter((x) => readAction(file(x)) !== null)));
    check(`[emote] what chat can type is what the service says it takes, of what the page can do`, J(readCommands({ commands: [{ cmd: 'dance', cooldown: 75 }, { cmd: 'cheer', cooldown: 75 }] })) === J(['dance', 'cheer']) && J(readCommands({ commands: ['dance', { cmd: 'wave' }, { cmd: 'dance' }, null, 7, { cmd: 'toString' }] })) === J(['dance']) && J(readCommands({})) === '[]' && J(readCommands(null)) === '[]' && J(readCommands({ commands: 'dance' })) === '[]');
    // What the service has taken note of.
    const k = (o) => ({ id: `k${Math.random().toString(36).slice(2, 9)}`, at, ...o });
    const acks = (...list) => readAcks({ updated: plus(3), acks: list });
    const said = acks(k({ kind: 'queued', summary: 'Seagulls at Pier 7' }), k({ kind: 'backed', summary: 'Dog at the Ferry Building' }), k({ kind: 'built', cmd: 'dance' }), k({ kind: 'live', summary: 'Avatar dance', cmd: 'dance' }), k({ kind: 'live', summary: 'Seagulls at Pier 7' }), k({ kind: 'built', cmd: 'cheer' }));
    check(`[acks] what the service has taken note of is said in fixed words: "Added to the next vote" and the idea; "One more vote of support"; "Already built" and "Type !dance in chat!"; "Now live" and what it is`, J(said.map((x) => [x.kind, x.tag, x.text])) === J([['queued', 'Added to the next vote', 'Seagulls at Pier 7'], ['backed', 'One more vote of support', 'Dog at the Ferry Building'], ['built', 'Already built', 'Type !dance in chat!'], ['live', "Now live · chat's pick", 'Avatar dance. Type !dance in chat!'], ['live', "Now live · chat's pick", 'Seagulls at Pier 7'], ['built', 'Already built', 'Type !cheer in chat!']]) && said.every((x) => x.age === 3), J(said.map((x) => [x.tag, x.text])));
    const never = ['Dog outside 201 Spear St', 'Add a dog at 1 Market St', 'Ping pong in the 17th floor office', 'A plant by the elevator', '@pier_pal wants a dog', 'pier_pal: add a dog', 'BayBridge_Bea asked for gulls', 'visit twitch.tv/freefollowers', 'Dog at the Ferry Building <b>', 'x'.repeat(80), '', 7, null];
    const let_ = never.flatMap((summary) => [acks(k({ kind: 'queued', summary })), acks(k({ kind: 'backed', summary })), acks(k({ kind: 'live', summary })), acks(k({ kind: 'live', summary, cmd: 'dance' }))]).flat();
    check(`[privacy] a summary with an address, a number, anything of upstairs, somebody's handle, a link or markup in it is never said: that acknowledgement is left out, not rewritten (${never.length} tried, each four ways)`, let_.length === 0, J(let_.map((x) => x.text)));
    const odd = acks(k({ kind: 'thanks', summary: 'Seagulls at Pier 7' }), k({ kind: 'built' }), k({ kind: 'built', cmd: 'wave' }), k({ kind: 'queued' }), k({ kind: 'queued', summary: 'Avatar dance' }), k({ kind: 'backed', summary: 'Cheer emote' }), { kind: 'queued', summary: 'Seagulls at Pier 7', at }, { id: 'k1', kind: 'queued', summary: 'Seagulls at Pier 7' }, null, 'built', k({ kind: 'toString', summary: 'Pier 7' }));
    const stale = readAcks({ updated: plus(ACK.fresh + 5), acks: [k({ kind: 'built', cmd: 'dance' })] });
    const twice = acks({ id: 'k7', kind: 'built', cmd: 'dance', at }, { id: 'k7', kind: 'built', cmd: 'dance', at });
    check(`[acks] one of a kind the page doesn't know, with nothing to say, with no id or time, or that's old news, isn't said; nor that something built already is "in the running" (a dance, from a service that didn't know); nor the same one twice`, odd.length === 0 && stale.length === 0 && twice.length === 1 && readAcks(null).length === 0 && readAcks({ updated: at, acks: 'built' }).length === 0, J([odd, stale, twice.length]));
    check(`[acks] its words are short enough for the panel, and none says a name`, Object.values(ACK_SAYS).every((t) => t.length <= 26 && queueLine(t.replace(/[·’']/g, ' ').replace(/\s+/g, ' '), 40) !== '') && ACK.show >= 5 && ACK.show <= 10, J(ACK_SAYS));
    check(`[emote] something to build that's really an emote the avatar has is known for it: the service's own words for it, or anything that says it of the avatar; not a thing for the waterfront with the word in it`, builtAs('Teach the avatar to dance') === EMOTES.dance && builtAs('Avatar dance') === EMOTES.dance && builtAs('teach him to dance') === EMOTES.dance && builtAs('Cheer emote') === EMOTES.cheer && builtAs('a dance floor at Pier 39') === null && builtAs('Avatar juggling') === null && builtAs('Add a dog at the Ferry Building') === null && builtAs('') === null && builtAs(null) === null);
  }

  // ---- What the panel suggests. (No browser.)
  {
    const all = [...PROMPT_BANK.details, ...PROMPT_BANK.abilities];
    const from = promptPool();
    const says = all.map((p) => p.say);
    check(`[prompts] the panel's suggestions are a bank of them (${PROMPT_BANK.details.length} for the waterfront, ${PROMPT_BANK.abilities.length} for the avatar), not three written into the page`, all.length >= 24 && PROMPT_BANK.details.length >= 16 && PROMPT_BANK.abilities.length >= 8 && new Set(says).size === says.length && from.details.length === PROMPT_BANK.details.length && from.abilities.length === PROMPT_BANK.abilities.length && !/teach him to dance|\['(?:a bench by the Ferry Building|add a ferry at Alcatraz Landing)'/.test(readFileSync(path.join(ROOT, 'src/stream/Overlay.js'), 'utf8')), `${all.length}`);
    check(`[prompts] "teach him to dance" is gone: nothing that's built is suggested (no dancing, no cheering)`, !says.some((t) => /danc|cheer|floss|boogie/i.test(t)) && all.every((p) => !builtAs(p.say) && !promptDone(p)) && promptDone({ say: 'teach the avatar to dance', has: ['dance'] }) && promptDone({ say: 'teach him to dance', has: [] }) && J(promptPool({ bank: { details: [], abilities: [{ say: 'teach the avatar to dance', has: ['dance'] }, { say: 'add a cheer emote', has: ['cheer'] }, { say: 'teach the avatar to juggle', has: ['juggle'] }] } }).abilities) === J(['teach the avatar to juggle']), J(says.filter((t) => builtAs(t))));
    const failing = says.filter((t) => queueLine(t, PROMPTS.most) !== t || !checked(t).ok || addressed(t) || upstairs(t) || /\d/.test(t.replace(/\bPier \d{1,2}\b/g, '')) || t.length > PROMPTS.most);
    check(`[privacy] every suggestion passes the stream's two checks as it stands: a public place on the waterfront or the avatar, no address, no number but a pier's, nothing of indoors`, failing.length === 0, J(failing));
    // And each is one the chat service takes (server/chat: its rules alone, no model): the panel doesn't ask for what would be turned away.
    const turned = all.filter((p) => {
      const s = chatPresent(p.say);
      return !!s.review || !!s.fixture || !s.canon || !chatFixed(p.say) || !p.has.every((h) => s.title.toLowerCase().includes(h));
    });
    const permanent = says.filter((t) => CHAT_FIXTURES.some(([, , re]) => re.test(t.toLowerCase())));
    const street = new Set(CHAT_OBJECTS.map((o) => o[0]));
    check(`[prompts] all ${all.length} are taken by the chat service as they stand: each an idea in its fixed parts (what comes and goes on the waterfront, or an ability), and none for Matt's list. Nothing permanent is suggested: no bench, string lights, palm trees, fountain, picnic tables, bike racks, flowers or lanterns. And each is an asking ("add …", "teach the avatar …"), which is what the service's model takes for a suggestion`, all.length >= 32 && all.length <= 38 && PROMPT_BANK.details.every((p) => /^add /.test(p.say)) && PROMPT_BANK.abilities.every((p) => /^(?:add|teach|let|make) /.test(p.say)) && turned.length === 0 && permanent.length === 0 && PROMPT_BANK.details.every((p) => street.has(chatPresent(p.say).canon?.object)) && chatPresent('a bench by the Ferry Building').fixture?.[0] === 'bench' && !!chatPresent('a fountain in Harry Bridges Plaza').review, J({ turned: turned.map((p) => p.say), permanent }));
    const unfit = { details: [{ say: 'a dog outside 201 Spear St', has: ['dog'] }, { say: 'a plant in the 17th floor office', has: ['plant'] }, { say: 'a statue by the elevator', has: ['statue'] }, { say: 'gulls on Pier 7', has: ['seagull', 'pier 7'] }, { say: 7, has: [] }, null, { say: 'a kite over Rudy Park' }], abilities: [{ say: 'teach the avatar to juggle upstairs', has: ['juggle'] }] };
    check(`[privacy] one that didn't pass would be left out, not rewritten`, J(promptPool({ bank: unfit })) === J({ details: ['gulls on Pier 7'], abilities: [] }), J(promptPool({ bank: unfit })));
    const turns = Array.from({ length: 40 }, (_, n) => promptTrio(from, n));
    const kinds = (t) => [t.filter((x) => from.details.includes(x)).length, t.filter((x) => from.abilities.includes(x)).length];
    check(`[prompts] three are up at a time: two for the waterfront and one for the avatar, none twice`, turns.every((t) => t.length === 3 && new Set(t).size === 3 && J(kinds(t)) === J([2, 1])), J(turns.slice(0, 3)));
    const seen = new Set(turns.flat());
    const again = turns.findIndex((t, i) => i > 0 && J(t) === J(turns[0]));
    check(`[prompts] and they rotate: each turn is three others, every one in the bank has its turn, and the same three don't come round together for a long while (${again < 0 ? 'not in 40 turns' : `${again} turns`})`, turns.every((t, i) => i === 0 || !t.some((x) => turns[i - 1].includes(x))) && seen.size === all.length && (again < 0 || again >= 12), `${seen.size} of ${all.length}`);
    check(`[prompts] three are up for about half a minute (${PROMPTS.every} s), with a fade between`, PROMPTS.every >= 20 && PROMPTS.every <= 30 && PROMPTS.fade > 0.2 && PROMPTS.fade < 1);
    const taken = promptPool({ built: ['Add a streetcar at the Ferry Building', 'Teach the avatar to juggle', 'Add a few seagulls at Pier 7', null, 7] });
    check(`[prompts] what chat has picked already, built or waiting to be, isn't suggested again: with the streetcar, the gulls and juggling picked, those three are out and the rest stay`, from.details.includes('add a streetcar at the Ferry Building') && from.details.includes('add gulls on Pier 7') && !taken.details.includes('add a streetcar at the Ferry Building') && !taken.details.includes('add gulls on Pier 7') && !taken.abilities.includes('teach the avatar to juggle') && taken.details.length === from.details.length - 2 && taken.abilities.length === from.abilities.length - 1 && taken.details.includes('add clouds over the Ferry Building') && taken.details.includes('add fog rolling over Pier 7'), J([taken.details.length, taken.abilities.length]));
    check(`[prompts] with few left to go round there are fewer up, and with none, none`, J(promptTrio({ details: ['a'], abilities: [] }, 3)) === J(['a']) && J(promptTrio({ details: [], abilities: [] }, 1)) === '[]' && promptTrio({ details: ['a', 'b', 'c'], abilities: ['x'] }, 1).length === 3 && promptTrio(from, -4).length === 3 && promptTrio(from, NaN).length === 3);
    const pure = ['Emotes.js', 'Prompts.js'].map((f) => readFileSync(path.join(ROOT, 'src/stream', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, ''));
    check(`[prompts] nothing is asked of a model or of anywhere else for them: the bank is in the page's own code`, pure.every((src) => !/fetch\(|XMLHttpRequest|WebSocket|https?:\/\//.test(src)));
  }
  check(`[files] the haiku are gone`, !existsSync(path.join(ROOT, 'public/stream/haiku.json')) && !existsSync(path.join(ROOT, 'scripts/haiku-check.mjs')), '');
}

// ------------------------------------------------------------------ a page

const browser = await launch();

/**
 * The game at `query`, watched from its first moment: whether the start screen's menu was ever shown, what was
 * asked for, and anything that went wrong. `routes`: files to answer with something else ({ pattern: reply, or a
 * function that makes one; CUT for no answer }). `keep`: what's in localStorage before the page first loads.
 */
/** For `routes`: the connection drops, and there's no answer at all. */
const CUT = { cut: true };

async function open(query, { routes = {}, w = W, h = H, keep = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errors = [];
  const asked = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${String(e).slice(0, 200)}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`console: ${m.text().slice(0, 200)}`));
  page.on('request', (r) => asked.push(r.url()));
  // (The chat service's files aren't there unless a check serves them: whatever a run of the service has left in public/stream is no part of this.
  // Nor are the panel's settings: it has its defaults. Nor the update screen's file: it's off, whatever anyone has left it at.)
  for (const f of ['ideas', 'vote', 'control', 'sidebar', 'maintenance']) await page.route(`**/stream/${f}.json`, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
  for (const [pattern, reply] of Object.entries(routes)) {
    await page.route(pattern, (route) => {
      const r = typeof reply === 'function' ? reply() : reply;
      return r === CUT ? route.abort('connectionreset') : route.fulfill(r);
    });
  }
  await page.addInitScript((keep) => {
    if (keep && !sessionStorage.getItem('kept')) {
      for (const [k, v] of Object.entries(keep)) localStorage.setItem(k, v);
      sessionStorage.setItem('kept', '1');
    }
    window.__seen = { menu: 0, back: 0, said: '', worlds: {}, rides: 0 };
    // (Every piece of text painted on a canvas, as it's painted: the street's signs are, and the map's names.)
    window.__drawn = new Set();
    for (const C of [window.CanvasRenderingContext2D, window.OffscreenCanvasRenderingContext2D]) {
      if (!C) continue;
      for (const name of ['fillText', 'strokeText']) {
        const draw = C.prototype[name];
        C.prototype[name] = function (text, ...rest) {
          if (window.__drawn.size < 20000) window.__drawn.add(String(text));
          return draw.call(this, text, ...rest);
        };
      }
    }
    const look = () => {
      // (Where the walk is, each frame it's on the screen. Before that the loading card is up, and the game's 'office'
      // is only the name it starts with: nothing of it is fetched. A ride is the elevator having the walker.)
      const ex = window.game?.explore;
      const on = window.stream && window.stream.state && window.stream.state !== 'starting';
      if (ex && on) {
        window.__seen.worlds[ex.world] = (window.__seen.worlds[ex.world] ?? 0) + 1;
        if (ex.cinematic) window.__seen.rides++;
      }
      if (document.querySelector('.lobby .card.menu')) window.__seen.menu++;
      const back = document.querySelector('.lobby [data-a=back]');
      if (back && back.offsetParent) window.__seen.back++;
      const said = document.querySelector('.lobby .card')?.textContent.trim();
      if (said) window.__seen.said = said.slice(0, 80);
      requestAnimationFrame(look);
    };
    requestAnimationFrame(look);
  }, keep);
  await page.goto(URL + (query ? `?${query}` : ''));
  return { ctx, page, errors, asked };
}

/** Waits for the stream to be going. */
const going = (page) => page.waitForFunction(() => window.stream && window.game && !game.curtain && !!stream.stop && stream.state !== 'starting' && stream.state !== 'cut', null, { timeout: 180000 });

/** What the stream's doing, and what's on the screen. */
const look = (page) =>
  page.evaluate(() => {
    const s = window.stream;
    const g = window.game;
    const ex = g.explore;
    const w = g.players[g.localSide].walk;
    const shown = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    const box = (e) => {
      if (!shown(e)) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height };
    };
    const px = (e) => (e ? parseFloat(getComputedStyle(e).fontSize) : 0);
    /** A build as it's drawn in `root` (the panel, or the whole screen). */
    const build = (root) => {
      const q = (sel) => root?.querySelector(sel);
      const all = (sel) => [...(root?.querySelectorAll(sel) ?? [])];
      return {
        box: box(root),
        ink: root ? +getComputedStyle(root).opacity : 0,
        in: !!q('.so-build')?.classList.contains('in'),
        title: q('.so-title')?.textContent ?? '',
        what: q('.so-what')?.textContent ?? '',
        prints: all('.so-print').map((p) => ({ kind: p.className.replace('so-print', '').trim(), mat: box(p.querySelector('.so-mat')) })),
        dates: all('.so-date').map((d) => ({ tag: d.querySelector('b')?.textContent ?? '', when: d.querySelector('time')?.textContent ?? '', box: box(d) })),
        type: { title: px(q('.so-title')), date: px(q('.so-date')), what: px(q('.so-what')) },
      };
    };
    const next = document.querySelector('.so-next');
    /** There to be seen: laid out, and not put away. */
    const seen = (e) => shown(e) && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05;
    const strip = document.querySelector('.so-banner');
    const corner = document.querySelector('.so-map');
    // (What's up next in the strip: the lines that are showing, as they read; `line` is where the last of them ends, `small` the smallest words in it.)
    const tag = strip?.querySelector('.so-queue-tag');
    const lines = [...(strip?.querySelectorAll('.so-item') ?? [])].filter((e) => shown(e));
    const chip = document.querySelector('.so-pill');
    return {
      banner: { box: box(strip), seen: seen(strip), text: strip?.innerText.replace(/\s+/g, ' ').trim() ?? '', tag: tag?.textContent ?? '', items: lines.map((e) => e.textContent.replace(/^ · /, '')), type: px(strip?.querySelector('p')), small: Math.min(px(tag), ...lines.flatMap((e) => [...e.querySelectorAll('.so-item-text, em')].map(px))), line: (lines.at(-1) ?? tag)?.getBoundingClientRect().right ?? 0, cut: lines.some((e) => e.getBoundingClientRect().right > e.parentElement.getBoundingClientRect().right + 1) },
      pill: { box: box(chip?.firstElementChild), seen: seen(chip), text: chip?.textContent ?? '', type: Math.min(...[...(chip?.querySelectorAll('b, time, span') ?? [])].filter((e) => e.textContent).map(px)), closing: !!chip?.classList.contains('closing') },
      recent: s.overlay.entries.map((e) => e.text),
      map: { ...JSON.parse(JSON.stringify(s.map.state)), box: box(corner), seen: seen(corner), round: corner ? getComputedStyle(corner).borderTopLeftRadius : '', tab: corner?.querySelector('.so-north')?.textContent ?? '' },
      credit: { box: box(document.querySelector('.so-credit')), seen: seen(document.querySelector('.so-credit')), text: document.querySelector('.so-credit')?.textContent ?? '', type: px(document.querySelector('.so-credit')) },
      place: { ...s.place.state, box: box(document.querySelector('.so-here')), seen: seen(document.querySelector('.so-here')), text: document.querySelector('.so-street')?.textContent ?? '', under: document.querySelector('.so-district')?.textContent ?? '', type: px(document.querySelector('.so-street')), small: px(document.querySelector('.so-district')), line: box(document.querySelector('.so-street')), u: Math.min(innerWidth / 100, innerHeight / 56.25) },
      yaw: w?.yaw ?? 0,
      worlds: Object.keys(window.__seen?.worlds ?? {}),
      rides: window.__seen?.rides ?? 0,
      state: s.state,
      stop: s.stop?.id,
      index: s.index,
      lap: s.lap,
      games: s.games,
      resumed: s.resumed,
      hop: { ...s.hop },
      walk: { seed: s.walk.seed, at: s.walk.at, dest: s.walk.dest, path: [...s.walk.path], picks: s.walk.picks, trail: [...s.walk.trail], seen: { ...s.walk.seen }, heat: [...s.walk.heat].map(([k, v]) => [k, +v.toFixed(3)]) },
      ahead: [...s._at.ahead],
      leg: s._at.leg,
      waiting: s.build.waiting,
      build: { ...s.build },
      shows: window.__shows ?? [],
      lens: g.camera.fov,
      stats: { ...s.stats, errors: [...s.stats.errors], log: s.stats.log.slice(-6) },
      where: s.where,
      world: ex.world,
      active: ex.active,
      at: w ? [w.pos.x, w.pos.z] : null,
      speed: w?.speed ?? 0,
      looked: performance.now() - ex._lastLook,
      o: JSON.parse(JSON.stringify(s.overlay.state)),
      side: build(document.querySelector('.so-side')),
      show: build(document.querySelector('.so-show')),
      next: { shown: shown(next), text: next?.textContent ?? '' },
      canvas: box(g.renderer.domElement),
      board: box(document.querySelector('.bocce')),
      old: document.querySelectorAll('.so-verse, .so-line, .so-place').length,
      hud: Object.fromEntries(['.hud .help', '.hud .explore-help', '.hud .prompt', '.hud .status', '.hud .hints-tip', '.narration', '.touch-ui', '.lobby'].map((sel) => [sel, shown(document.querySelector(sel))])),
      body: document.body.className,
      frames: document.querySelectorAll('iframe, video').length,
      keys: ex.keys.size,
      host: { ...s.host },
      hostKeys: s._keys.size,
      tag: { seen: seen(document.querySelector('.so-host')), text: document.querySelector('.so-host')?.textContent ?? '', box: box(document.querySelector('.so-host')) },
      cam: ex.yaw,
      stick: { x: ex.stick.x, y: ex.stick.y, run: ex.stick.run },
      playing: !!g.bocce.play,
      lock: !!document.pointerLockElement,
      kept: localStorage.getItem('stream-walk'),
      mark: window.__mark ?? null,
    };
  });

/** What the map's canvas has on it: how much of it is drawn on, how many colours, and whether its middle is the arrow's pale fog. */
const mapInk = (page) =>
  page.evaluate(() => {
    const c = document.querySelector('.so-map canvas');
    if (!c?.width) return null;
    const n = c.width;
    const d = c.getContext('2d').getImageData(0, 0, n, n).data;
    let drawn = 0;
    let water = 0;
    let pale = 0;
    let bright = 0;
    const colours = new Set();
    for (let i = 0; i < d.length; i += 4 * 7) {
      if (d[i + 3] > 200) drawn++;
      // (The bay's blue; the pale of what can be walked on; and how light the whole of it is.)
      if (d[i + 2] > 170 && d[i + 2] - d[i] > 70) water++;
      if (d[i] > 215 && d[i + 1] > 215 && d[i + 2] > 205) pale++;
      bright += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      colours.add(`${d[i] >> 4},${d[i + 1] >> 4},${d[i + 2] >> 4},${d[i + 3] >> 6}`);
    }
    const all = d.length / 28;
    const mid = (Math.floor(n / 2) * n + Math.floor(n / 2)) * 4;
    return { size: n, drawn: drawn / all, water: water / all, pale: pale / all, bright: bright / all / 255, colours: colours.size, middle: [d[mid], d[mid + 1], d[mid + 2], d[mid + 3]] };
  });
/** Every word on the screen: the page's own text, what's been painted on any canvas, and what the loading card said. */
const words = (page) => page.evaluate(() => ({ page: document.body.innerText, drawn: [...window.__drawn], said: window.__seen.said, title: document.title, hush: window.__hush?.changed ?? null }));
/**
 * A door number on a sign (written out here, apart from the stream's own rule): the building's, three figures and
 * nothing else, a number in front of a street, or the same number either side of a name. A pier's number, a
 * streetcar's four figures and the "1   Main Prison" of a map's key are none of them.
 */
const DOORS = [/\b201\b/, /^\s*\d{3}\s*$/, /\b\d{2,5} (?:the )?(?:spear|howard|steuart|main|market|mission|folsom|beale|fremont|embarcadero)\b/i, /^\s*(\d{1,5})\s.*\s\1\s*$/, /\bone\s+market\b/i];
const door = (t) => DOORS.map((d) => d.exec(t)?.[0]).find(Boolean) ?? '';
/** The addresses in them (there should be none). */
const addresses = (w) => [...[...w.page.split('\n'), w.said].map((t) => [addressed(t), t]), ...w.drawn.map((t) => [door(t), t])].filter(([found]) => found).map(([found, t]) => `${found.trim()} (in "${t.trim().slice(0, 60)}")`);
/** The arrow's heading on the map, from the walker's own (Explore's yaw is 0 along +z, and the street's frame is turned 44° from north). */
const compass = (yaw) => ((180 - (yaw * 180) / Math.PI + 44) % 360 + 360) % 360;
const turn = (a, b) => Math.abs(((a - b + 540) % 360) - 180);

const until = async (page, test, seconds, every = 250) => {
  const end = Date.now() + seconds * 1000;
  let s;
  for (;;) {
    s = await look(page);
    if (test(s) || Date.now() > end) return s;
    await sleep(every);
  }
};
const shot = (page, n, label) => SHOTS && page.screenshot({ path: path.join(OUT, `stream-brisk-${W}x${H}_${n}-${label}.jpg`), type: 'jpeg', quality: 88 });
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const near = (a, b, by) => Math.abs(a - b) <= by;
const outside = (asked) => asked.filter((u) => !u.startsWith(ORIGIN) && !/^(data|blob):/.test(u));
const fine = (errors) => errors.filter((e) => !/Failed to load resource/.test(e));
const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const gone = { status: 404, contentType: 'text/plain', body: 'Not found' };
const order = (id) => TOUR.findIndex((s) => s.id === id);

// ------------------------------------------------------------------ the walk, from the lobby

if (!skip.includes('tour')) {
  const t = await open('stream=1&pace=brisk', { keep: { start: 'office', character: 'deep' } });
  const { page } = t;
  await going(page);
  // (What has the whole screen, and when, is written down as it happens: nothing's missed between two looks.)
  await page.evaluate(() => {
    window.__shows = [];
    let was = '';
    let round = -1;
    const tick = () => {
      const show = stream.overlay.state.show;
      const now = show ? `${show.id} ${show.n}` : '';
      if (now && now !== was) {
        if (show.n === 1) round++;
        window.__shows.push({ id: show.id, n: show.n, of: show.of, round, state: stream.state, stop: stream.stop?.id });
      }
      was = now;
      requestAnimationFrame(tick);
    };
    tick();
  });
  let s = await look(page);
  const seen = await page.evaluate(() => ({ ...window.__seen, start: localStorage.getItem('start'), character: localStorage.getItem('character'), url: location.search, name: game.players[game.localSide].def.name }));
  check(`[tour] straight in: no start screen, no Back on the loading card`, seen.menu === 0 && seen.back === 0 && !s.hud['.lobby'] && /Setting out from the lobby/.test(seen.said) && !addressed(seen.said), JSON.stringify(seen));
  check(`[tour] it begins in the building's lobby`, s.stop === 'lobby' && s.resumed === '' && s.world === 'lobby' && s.where?.zone === 'lobby' && s.at && dist(s.at, [6.0, 7.4]) < 2.5 && s.stats.cuts === 1 && s.stats.stops === 0, JSON.stringify({ stop: s.stop, where: s.where, at: s.at?.map((v) => +v.toFixed(1)), cuts: s.stats.cuts }));
  check(`[tour] your own choices aren't touched, and the address still says stream`, seen.start === 'office' && seen.character === 'deep' && /stream=1/.test(seen.url) && seen.name === 'Matt', JSON.stringify(seen));
  check(`[tour] prompts, help and touch controls are put away`, /\bstream\b/.test(s.body) && !/\btouch\b/.test(s.body) && Object.values(s.hud).every((v) => !v), JSON.stringify(s.hud));
  await sleep(1200);
  await shot(page, 1, 'lobby');

  // What's recently been built, beside the walk.
  s = await until(page, (x) => x.o.build && x.side.in && x.side.prints.length === 2 && x.side.prints.every((p) => p.mat), 30);
  const entry = feed.entries[s.o.build?.index ?? -1];
  const side = s.side;
  check(`[tour] the panel is the right-hand third of the screen, top to bottom, and the game draws itself in the rest`, !!side.box && near(side.box.x, (W * 2) / 3, 2) && near(side.box.w, W / 3, 2) && near(side.box.h, H, 1) && near(s.canvas.w, (W * 2) / 3, 2) && near(s.canvas.x, 0, 1) && near(s.canvas.h, H, 1) && /\bstream-side\b/.test(s.body) && s.lens > 50, JSON.stringify({ side: side.box, canvas: s.canvas, lens: s.lens }));
  const [before, after] = side.prints;
  check(
    `[tour] in it: "Recently changed", the before above the after, each a good size for a panel that has more than them in it`,
    side.title === 'Recently changed' && before?.kind === 'before' && after?.kind === 'after' && before.mat.y + before.mat.h <= after.mat.y && [before, after].every((p) => p.mat.h >= H * 0.11 && p.mat.w >= (W / 3) * 0.3 && p.mat.x >= side.box.x && p.mat.x + p.mat.w <= W),
    JSON.stringify({ title: side.title, prints: side.prints }),
  );
  check(
    `[tour] the date beside each, and what was done under them`,
    !!entry && side.what === entry.text && s.o.build.id === entry.id && side.dates.length === 2 && side.dates[0].tag === 'before' && side.dates[1].tag === 'after' && side.dates.every((d) => DATE.test(d.when)) && side.dates[0].when === s.o.build.before && side.dates[1].when === s.o.build.after && [[side.dates[0], before], [side.dates[1], after]].every(([d, p]) => d.box.x >= p.mat.x + p.mat.w - 1 && d.box.y >= p.mat.y - 1 && d.box.y + d.box.h <= p.mat.y + p.mat.h + 1),
    JSON.stringify({ what: side.what, dates: side.dates.map((d) => `${d.tag} ${d.when}`) }),
  );
  // (Watched on a phone held upright, a 1920-wide picture is about 400 wide: 0.02 of the width is 38px here and 8px there.)
  const foot = side.dates.length && side.what ? await page.evaluate(() => document.querySelector('.so-side .so-what').getBoundingClientRect().bottom) : Infinity;
  check(`[tour] the words are big enough to read on a phone, and it all fits`, side.type.date >= W * 0.02 && side.type.what >= W * 0.022 && side.type.title >= W * 0.026 && foot <= H - 8 && side.box.y + side.box.h <= H && side.dates.every((d) => d.box.x + d.box.w <= W - 8), JSON.stringify(side.type));
  check(`[tour] no haiku, and no place name, anywhere`, s.old === 0 && !t.asked.some((u) => /haiku/.test(u)), `${s.old} of the old overlay's elements`);
  check(`[tour] no "Up next" while nothing's approved`, approved.length ? s.next.shown : !s.next.shown && s.next.text === '', JSON.stringify(s.next));

  // Along the top of the walk: what's up next.
  const strip = s.banner;
  const coming = upNext({ building: SIDEBAR_DEFAULTS.building.label, recent: s.recent });
  check(
    `[tour] a slim strip along the top of the walk says what's up next, in one line that fits, clear of the panel: "BUILDING NEXT", then the passes to come along the waterfront (${strip.items.join(', ')})`,
    strip.seen && strip.tag === BUILDING_NEXT && strip.text === `${BUILDING_NEXT} ${strip.items.join(' · ')}` && strip.items.length >= 2 && J(s.o.queue.items) === J(coming) && J(strip.items) === J(s.o.queue.up) && J(strip.items) === J(coming.slice(0, strip.items.length).map((c) => c.text)) && !strip.cut && near(strip.box.x, 0, 1) && near(strip.box.y, 0, 1) && near(strip.box.w, (W * 2) / 3, 2) && strip.box.h >= H * 0.04 && strip.box.h <= H * 0.075 && strip.small >= W * 0.017 - 0.05 && strip.type < side.type.title && strip.line <= strip.box.x + strip.box.w - 8 && strip.box.x + strip.box.w <= side.box.x + 1,
    JSON.stringify({ ...strip, queue: s.o.queue }),
  );
  check(`[privacy] every line of it is a public place on the waterfront by its name: no address, nothing of upstairs, no number but a pier's`, s.o.queue.items.length >= 2 && s.o.queue.items.every((i) => i.from === 'pass' && queuePass(i.text) === i.text && checked(i.text).ok && !addressed(i.text) && !upstairs(i.text) && (!/\d/.test(i.text) || /^Pier \d+$/.test(i.text))), JSON.stringify(s.o.queue.items));
  check(`[tour] with no chat being read there's no vote to give a time for: the clock at the end of the strip isn't there`, !s.pill.seen && !s.o.pill.on && s.o.pill.text === '' && !s.o.votePinned, JSON.stringify(s.o.pill));
  // In its bottom left corner: the map.
  let chart = s.map;
  let ink = await mapInk(page);
  check(
    `[tour] a round map sits in the bottom left corner of the walk, about 300px across at 1080p, clear of the panel and the strip`,
    chart.seen && !!chart.box && near(chart.box.w, chart.box.h, 1) && chart.box.w >= W * 0.146 && chart.box.w <= W * 0.167 && chart.box.x >= 8 && chart.box.x <= W * 0.04 && chart.box.y + chart.box.h <= H - 8 && chart.box.y + chart.box.h >= H * 0.95 && chart.box.x + chart.box.w <= side.box.x - W * 0.3 && chart.box.y >= strip.box.y + strip.box.h + H * 0.3 && chart.round === '50%' && chart.tab === 'N' && chart.north === 'up' && chart.span >= 100 && chart.span <= 260,
    JSON.stringify({ box: chart.box, round: chart.round, tab: chart.tab, north: chart.north, span: chart.span, seen: chart.seen }),
  );
  check(
    `[tour] it's drawn from the game's own ground, with the walker an arrow in the middle of it, where the walker is`,
    !!ink && ink.drawn > 0.03 && ink.pale > 0.02 && ink.colours >= 4 && ink.middle[0] > 180 && ink.middle[1] > 180 && ink.middle[3] > 200 && dist([chart.x, chart.z], s.at) < 1 && chart.kept >= 1 && chart.drawn > 5,
    JSON.stringify({ ink, at: [chart.x, chart.z], walker: s.at }),
  );

  // It walks: out of the doors and down the street.
  const first = s;
  s = await until(page, (x) => x.stats.stops >= 1 && x.state === 'walking' && x.speed > 1 && x.where?.zone !== 'lobby' && dist(x.at, first.at) > 4, 60, 100);
  check(`[tour] the walker walks out of the lobby into the street, and the camera's being turned for it`, s.stats.stops >= 1 && s.speed > 1 && s.looked < 200 && dist(s.at, first.at) > 4 && s.where?.zone !== 'lobby' && s.stats.cuts === 1, JSON.stringify({ stops: s.stats.stops, moved: +dist(s.at, first.at).toFixed(1), speed: +s.speed.toFixed(1), looked: Math.round(s.looked), stop: s.stop, zone: s.where?.zone }));
  await shot(page, 2, 'street');
  // The map goes with it: the arrow is where the walker is, pointing the way the walker faces; the way round is a line on it, and the stops have their names.
  chart = s.map;
  const named = TOUR.map((t) => t.name).filter(Boolean);
  check(`[tour] on the map the arrow moves with the walker, and points the way it's facing (north is up)`, chart.seen && dist([chart.x, chart.z], s.at) < 1.5 && dist([chart.x, chart.z], [first.map.x, first.map.z]) > 3 && turn(chart.heading, compass(s.yaw)) < 3 && chart.north === 'up', JSON.stringify({ at: [chart.x, chart.z], walker: s.at, heading: Math.round(chart.heading), facing: Math.round(compass(s.yaw)) }));
  s = await until(page, (x) => x.map.legs >= 1 && x.map.ahead >= 1 && x.map.ahead === x.ahead.length && x.map.labels.length >= 1 && x.state === 'walking', 30, 100);
  chart = s.map;
  check(`[tour] the way to where it's going is on it (found ahead of the walker), and the stops by their plain names, the one being walked to among them`, chart.legs >= 1 && chart.ahead >= 1 && chart.ahead === s.ahead.length && s.ahead.includes(s.leg) && chart.labels.length >= 1 && chart.labels.every((n) => named.includes(n) && !addressed(n)) && chart.target === (TOUR[s.index].name ?? '') && s.stats.planned >= 1, JSON.stringify({ legs: chart.legs, ahead: s.ahead, labels: chart.labels, target: chart.target, stop: s.stop, dest: s.walk.dest }));
  const facing = s;
  let shownWords = await words(page);
  check(`[tour] nothing on the screen has an address in it: not the page, not the loading card, not a sign painted in the street`, addresses(shownWords).length === 0 && shownWords.page.includes(BUILDING_NEXT) && !/201/.test(shownWords.title), JSON.stringify(addresses(shownWords).slice(0, 5)));
  check(`[tour] the street's own signs are painted without the door number (the game tried to paint it; the stream didn't let it)`, Array.isArray(shownWords.hush) && shownWords.hush.some(([was]) => /201/.test(was)) && shownWords.hush.every(([, now]) => !addressed(now)) && !shownWords.drawn.some((t) => /\b201\b/.test(t)) && shownWords.drawn.some((t) => /PIER/.test(t)), JSON.stringify({ changed: shownWords.hush?.slice(0, 8), left: shownWords.drawn.filter((t) => /\b201\b/.test(t)) }));

  // "Recently changed" takes the whole screen, goes through a few builds, and gives the walk back.
  s = await until(page, (x) => !!x.o.show && x.show.in && x.show.ink > 0.95 && x.show.prints.length === 2, 60, 100);
  const [left, right] = s.show.prints;
  check(`[tour] "Recently changed" takes the whole screen when the walker reaches a stop`, s.state === 'showing' && !!s.show.box && near(s.show.box.x, 0, 1) && near(s.show.box.y, 0, 1) && near(s.show.box.w, W, 1) && near(s.show.box.h, H, 1) && s.show.title === 'Recently changed' && s.speed < 0.2 && s.shows[0]?.state === 'showing', JSON.stringify({ state: s.state, box: s.show.box, title: s.show.title, speed: +s.speed.toFixed(2), shows: s.shows }));
  check(
    `[tour] before on the left half and after on the right, both large`,
    left?.kind === 'before' && right?.kind === 'after' && left.mat.x + left.mat.w <= W / 2 && right.mat.x >= W / 2 && [left, right].every((p) => p.mat.w >= W * 0.2 && (p.mat.h >= H * 0.5 || p.mat.w >= W * 0.4)) && near(left.mat.w, right.mat.w, W * 0.03) && near(left.mat.x + left.mat.w / 2, W - (right.mat.x + right.mat.w / 2), W * 0.03),
    JSON.stringify(s.show.prints),
  );
  const shownEntry = feed.entries.find((e) => e.id === s.o.show.id);
  check(
    `[tour] a date under each, and the one line of what was done`,
    !!shownEntry && s.show.what === shownEntry.text && s.show.dates.length === 2 && s.show.dates[0].tag === 'before' && s.show.dates[1].tag === 'after' && s.show.dates.every((d) => DATE.test(d.when)) && s.show.dates[0].when === s.o.show.before && s.show.dates[1].when === s.o.show.after && s.show.dates[0].box.y >= left.mat.y + left.mat.h - 1 && s.show.dates[1].box.y >= right.mat.y + right.mat.h - 1 && s.show.dates[0].box.x < W / 2 && s.show.dates[1].box.x >= W / 2 && s.show.type.date >= W * 0.024 && s.show.type.what >= W * 0.027,
    JSON.stringify({ what: s.show.what, dates: s.show.dates.map((d) => `${d.tag} ${d.when}`), type: s.show.type }),
  );
  check(`[tour] while it has the screen, the strip along the top and the map are put away`, !s.banner.seen && !s.map.seen, JSON.stringify({ banner: s.banner.seen, map: s.map.seen }));
  shownWords = await words(page);
  check(`[tour] and nothing in it has an address either`, addresses(shownWords).length === 0 && shownWords.page.includes('Recently changed'), JSON.stringify(addresses(shownWords).slice(0, 5)));
  await shot(page, 3, 'recently-changed');
  s = await until(page, (x) => x.o.shows >= 1 && !x.o.show, 40, 100);
  const per = Math.min(3, feed.entries.length);
  const round = s.shows.filter((x) => x.round === 0);
  check(`[tour] it goes through the newest few builds, one after another`, round.map((x) => x.id).join() === feed.entries.slice(0, per).map((e) => e.id).join() && round.every((x, i) => x.n === i + 1 && x.of === per), JSON.stringify(round));
  s = await until(page, (x) => !x.show.box && x.state !== 'showing' && x.speed > 1, 30, 100);
  check(`[tour] then it's back to the walk, the strip and the map with it`, !s.show.box && s.o.show === null && s.stats.shows === 1 && s.o.shows === 1 && s.state !== 'showing' && s.speed > 1 && !!s.side.box && s.banner.seen && s.map.seen, JSON.stringify({ state: s.state, shows: s.stats.shows, speed: +s.speed.toFixed(1), banner: s.banner.seen, map: s.map.seen }));
  // (Round a corner or two since: the arrow has turned with the walker.)
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1 && turn(compass(x.yaw), compass(facing.yaw)) > 25, 60, 100);
  check(`[tour] and the arrow turns as the walker does`, turn(compass(s.yaw), compass(facing.yaw)) > 25 && turn(s.map.heading, compass(s.yaw)) < 3 && turn(s.map.heading, facing.map.heading) > 20, JSON.stringify({ was: Math.round(facing.map.heading), now: Math.round(s.map.heading), facing: Math.round(compass(s.yaw)) }));
  // (The panel goes round the builds by itself meanwhile.)
  s = await until(page, (x) => x.o.build && x.o.build.id !== first.o.build.id && x.side.in, 15, 100);
  check(`[tour] and the panel beside it goes round the builds too`, s.o.build && s.o.build.id !== first.o.build.id && s.o.builds === feed.entries.length && s.side.what === s.o.build.text, JSON.stringify({ was: first.o.build.id, now: s.o.build?.id }));

  // Nobody's playing: keys, clicks and the wheel go nowhere.
  // (H is the one key that does anything, and what it does is host mode: [host], below.)
  await page.keyboard.down('KeyA');
  await page.keyboard.press('KeyW');
  await page.keyboard.press('KeyF');
  await page.keyboard.press('KeyP');
  await page.keyboard.press('Escape');
  await page.mouse.click(W / 3, H / 2);
  await page.mouse.wheel(0, 400);
  await sleep(300);
  s = await look(page);
  await page.keyboard.up('KeyA');
  check(`[tour] keys, clicks and the wheel don't reach the game, and the tour keeps the walker`, s.keys === 0 && s.hostKeys === 0 && !s.host.on && !s.host.wanted && !s.tag.seen && !s.lock && !/hints-off/.test(s.body), JSON.stringify({ keys: s.keys, host: s.host, lock: s.lock, body: s.body }));

  // Stopped by something: it finds the way again from where it is.
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  let was = s;
  await page.evaluate(() => stream.poke('stuck'));
  s = await until(page, (x) => x.stats.reroutes > was.stats.reroutes && x.stats.stops > was.stats.stops, 60);
  check(`[tour] stuck: it finds the way again and gets there on foot`, s.stats.reroutes === was.stats.reroutes + 1 && s.stats.stops > was.stats.stops && s.stats.cuts === was.stats.cuts, JSON.stringify({ reroutes: s.stats.reroutes, stops: s.stats.stops, cuts: s.stats.cuts, log: s.stats.log }));

  // No way there at all: a cut to the stop, and on it goes.
  s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  was = s;
  const spot = await page.evaluate(() => {
    // (The route finder as it is, but finding no way to this one stop. Only this one: a place the walk is only passing through
    // isn't stopped at, so it's on its way to the next the moment it's stood here, and that way it must find.)
    const to = stream._spot(stream.stop);
    stream.__nav = stream._nav;
    stream._nav = (fine) => {
      const real = stream.__nav(fine);
      return Object.assign(Object.create(real), { route: (from, at, ...more) => (Math.hypot(at[0] - to[0], at[1] - to[1]) < 1 ? { path: null, short: 0, length: 0, run: () => true } : real.route(from, at, ...more)) });
    };
    stream.poke('stuck');
    return to;
  });
  s = await until(page, (x) => x.stats.cuts > was.stats.cuts && x.state !== 'cut', 30, 50);
  const landed = s.at && dist(s.at, spot);
  await page.evaluate(() => (stream._nav = stream.__nav));
  // (Stood there, or a step or two on from there already: a place that's only on the way isn't stopped at.)
  check(`[tour] no way there: a cut, and the walker's stood at the stop it was going to`, s.stats.cuts === was.stats.cuts + 1 && landed < 4 && (s.stop === was.stop || s.hop.from === was.stop), JSON.stringify({ cuts: s.stats.cuts, landed: landed && +landed.toFixed(2), stop: s.stop, from: s.hop.from, was: was.stop, log: s.stats.log }));
  // (If that stop was the courts, there's a frame of bocce first.)
  s = await until(page, (x) => x.stats.stops > was.stats.stops && x.stop !== was.stop && x.state === 'walking' && x.speed > 1, 240);
  check(`[tour] and the walk goes on from there`, s.stats.stops > was.stats.stops && s.stop !== was.stop && s.speed > 1 && s.stats.walked > 50, JSON.stringify({ stops: s.stats.stops, was: was.stats.stops, walked: Math.round(s.stats.walked), stop: s.stop, state: s.state }));

  // "Recently changed" has come round again meanwhile, or soon does.
  if (feed.entries.length > 3) {
    s = await until(page, (x) => x.shows.some((y) => y.round === 1), 90, 100);
    check(`[tour] the next time "Recently changed" comes, it carries on with the builds after those`, s.shows.find((y) => y.round === 1)?.id === feed.entries[3].id, JSON.stringify({ shows: s.shows.map((y) => `${y.round}:${y.id}`), want: feed.entries[3].id }));
    s = await until(page, (x) => !x.o.show && x.state !== 'showing', 40);
  }

  check(`[tour] it never left the street: no elevator, no office (not for a frame, and not fetched), no video, nothing from another site`, s.world === 'lobby' && s.worlds.join() === 'lobby' && s.rides === 0 && !t.asked.some((u) => /\/assets\/office\/office\.glb|purz|youtube/i.test(u)) && s.frames === 0 && outside(t.asked).length === 0 && !('rides' in s.stats) && !('pingpong' in s.stats), JSON.stringify({ world: s.world, worlds: s.worlds, rides: s.rides, frames: s.frames, outside: outside(t.asked).slice(0, 3), office: t.asked.filter((u) => /office/.test(u)).slice(0, 2) }));
  s = await until(page, (x) => x.state === 'walking' && x.ahead.length >= 1 && x.map.ahead === x.ahead.length, 60);
  const linked = (key) => LINKS.some(([a, b]) => key === `${a}>${b}` || key === `${b}>${a}`);
  check(`[tour] by now the map has had the way to everywhere the walk has been going: every stretch from a place to the next`, s.map.ahead === s.ahead.length && s.ahead.every(linked) && s.map.legs >= 4 && s.stats.planned >= s.map.legs && s.walk.trail.length >= 1 && s.walk.picks >= 1, JSON.stringify({ ahead: s.ahead, legs: s.map.legs, planned: s.stats.planned, trail: s.walk.trail }));
  check(`[tour] nothing went wrong on the way`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ the explorer: where the walk goes

if (!skip.includes('explore')) {
  // With a seed and nothing built lately, the page's walk is the explorer's own (src/stream/Tour.js; tests/tour-test.mjs is the
  // choosing by itself): the same places, in the same order, as it gives here.
  const quiet = { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]) };
  // (Seed 275 from Pier 5: Broadway, back to Pier 3, then off north. Its first two walks are short, so three choices are a few minutes.)
  let t = await open('stream=1&pace=brisk&seed=275&from=pier-5', { routes: quiet });
  let { page } = t;
  await going(page);
  const here = new Explorer({ seed: 275, at: 'pier-5' });
  const want = [];
  while (here.picks < 3 || here.path.length) want.push(here.step().id);
  let s = await look(page);
  check(`[explore] ?seed= in the address is the walk's seed, and it begins where it's told`, s.walk.seed === '275' && s.stop === 'pier-5' && s.hop.arrive && s.walk.picks <= 1, JSON.stringify({ seed: s.walk.seed, stop: s.stop, picks: s.walk.picks }));
  // (Every place it sets out for, as it does: nothing's missed between two looks.)
  await page.evaluate(() => {
    window.__hops = [];
    window.__outside = 0;
    let was = null;
    const tick = () => {
      if (stream.hop !== was && stream.hop.from) window.__hops.push({ ...stream.hop, dest: stream.walk.dest });
      was = stream.hop;
      const w = game.players[game.localSide].walk;
      if (w && stream.state === 'walking' && !(w.pos.x > -2700 && w.pos.x < 60 && w.pos.z > -640 && w.pos.z < 40)) window.__outside++;
      requestAnimationFrame(tick);
    };
    tick();
  });
  s = await until(page, (x) => x.walk.picks >= 3 && x.walk.trail.length >= 3, 420, 250);
  const went = await page.evaluate(() => ({ hops: window.__hops, outside: window.__outside }));
  const ids = went.hops.map((h) => h.id);
  check(`[explore] the same seed, the same walk: the places it goes to on the page are the ones the explorer gives here`, s.walk.trail.slice(0, 3).join() === here.trail.slice(0, 3).join() && ids.length >= 2 && ids.join() === want.slice(0, ids.length).join(), JSON.stringify({ page: s.walk.trail, here: here.trail, hops: ids, want: want.slice(0, ids.length) }));
  check(`[explore] it goes from a place to one next to it, on foot (no cuts), and never leaves the border: the Embarcadero from the Ferry Building to Pier 39, and Spear, Howard and Steuart`, went.hops.every((h) => LINKS.some(([a, b]) => (a === h.from && b === h.id) || (b === h.from && a === h.id))) && went.outside === 0 && s.stats.cuts === 1 && s.world === 'lobby' && s.at[0] >= BORDER.minX && s.at[0] <= BORDER.maxX && s.at[1] >= BORDER.minZ - 40 && s.at[1] <= BORDER.maxZ, JSON.stringify({ outside: went.outside, cuts: s.stats.cuts, at: s.at.map(Math.round), log: s.stats.log }));
  const names = s.walk.trail.map((id) => TOUR[order(id)].name);
  check(`[explore] where it's been lately is remembered, and it hasn't gone to the same place twice`, new Set(names).size === names.length && names.slice(0, -1).every((n) => n in s.walk.seen) && JSON.parse(s.kept).walk.picks >= 2, JSON.stringify({ names, seen: s.walk.seen }));
  // Every stretch of the street it might take can be walked, both ways: the route finder the walk uses finds a way along each.
  const ways = await page.evaluate(async (links) => {
    const spot = (id) => stream._spot(stream.walk.places.get(id));
    const bad = [];
    let found = 0;
    for (const [a, b] of links) {
      for (const [from, to] of [[a, b], [b, a]]) {
        const job = stream._nav(!!stream.walk.places.get(to).fine).route(spot(from), spot(to));
        let done = false;
        for (let k = 0; k < 600 && !done; k++) {
          done = job.run(12);
          if (!done) await new Promise((r) => setTimeout(r, 0));
        }
        if (done && job.path?.length > 1) found++;
        else bad.push(`${from}>${to}`);
      }
    }
    return { found, bad };
  }, LINKS);
  check(`[explore] every stretch of street between two places next to each other can be walked, both ways (${LINKS.length * 2} of them)`, ways.bad.length === 0 && ways.found === LINKS.length * 2, JSON.stringify(ways));
  check(`[explore] nothing went wrong on the way`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // Without a seed it's a different walk each time; and what's just been built is where it leans.
  const built = [
    { id: 'aaaaaaa', time: new Date(Date.now() - 20 * 60e3).toISOString(), previous: { id: feed.entries[0].id, time: feed.entries[0].time }, text: 'Match the Pier 9 Embarcadero entrance and curb lamp to the street elevation', image: feed.entries[0].image, size: feed.entries[0].size, before: feed.entries[0].before, after: feed.entries[0].after },
    { id: 'bbbbbbb', time: new Date(Date.now() - 30 * 3600e3).toISOString(), previous: { id: feed.entries[0].id, time: feed.entries[0].time }, text: 'Set recessed mortar and mottled aggregate into the bocce terrace', image: feed.entries[0].image, size: feed.entries[0].size, before: feed.entries[0].before, after: feed.entries[0].after },
  ];
  const routes = { '**/stream/feed.json': json({ entries: built }), '**/stream/approved.json': json([]), '**/stream/sidebar.json': json({ building: { label: 'Ferry Building west facade', status: 'Codex is building this right now' } }) };
  const trails = [];
  for (let k = 0; k < 2; k++) {
    t = await open('stream=1&pace=brisk&from=pier-23', { routes });
    page = t.page;
    await going(page);
    s = await until(page, (x) => x.walk.picks >= 1 && x.o.builds === 2 && x.walk.heat.length > 0, 60);
    if (k === 0) {
      const lines = await page.evaluate(() => stream._built());
      const hot = new Map(s.walk.heat);
      const wantHot = heatOf([...built.map((e) => ({ text: e.text, time: e.time })), { text: 'Ferry Building west facade' }]);
      check(`[explore] what's been built lately, and what "Building now" says, are what the walk leans toward: Pier 9 and the Embarcadero (just built), the Ferry Building (being built), the bocce courts a little (yesterday)`, lines.length === 3 && lines.some((l) => l.text === 'Ferry Building west facade' && l.time === undefined) && [...wantHot.keys()].sort().join() === [...hot.keys()].sort().join() && hot.get('pier-9') > 0.9 && hot.get('embarcadero') > 0.9 && hot.get('ferry-bayside') === 1 && hot.get('bocce') < 0.4 && !hot.has('pier-39') && !hot.has('lobby'), JSON.stringify({ lines: lines.map((l) => l.text), heat: s.walk.heat }));
    }
    // (Sent on a few times, with nothing walked: only the choosing. Ten choices each.)
    trails.push(await page.evaluate(() => {
      const ex = new stream.walk.constructor({ at: 'pier-23' });
      ex.heat = stream.walk.heat;
      const out = [];
      while (out.length < 10) {
        const h = ex.step();
        if (h.arrive) out.push(h.id);
      }
      return { seed: stream.walk.seed, first: stream.walk.trail[0], ten: out };
    }));
    await t.ctx.close();
  }
  check(`[explore] with no seed it isn't the same walk twice: two pages, two different ways`, trails.every((x) => x.seed === null && x.ten.length === 10 && new Set(x.ten).size >= 9) && trails[0].ten.join() !== trails[1].ten.join(), JSON.stringify(trails));
}

// ------------------------------------------------------------------ bocce

if (!skip.includes('bocce')) {
  const t = await open('stream=1&pace=brisk&from=bocce');
  const { page } = t;
  await going(page);
  let s = await until(page, (x) => x.state === 'bocce', 60);
  // Both sides throw, and nobody's asked to.
  const game = await page.evaluate(
    () =>
      new Promise((done) => {
        const seen = { turns: new Set(), phases: new Set(), thrown: 0, mine: 0, name: '', hint: false, t0: performance.now() };
        const tick = () => {
          const b = window.game.bocce;
          const p = b.play;
          if (p) {
            seen.turns.add(p.turn);
            seen.phases.add(p.phase);
            seen.thrown = Math.max(seen.thrown, p.balls.length);
            seen.mine = Math.max(seen.mine, p.balls.filter((x) => x.side === 0).length);
            seen.name = b.panel.querySelector('.you .nm')?.textContent ?? '';
            const r = b.panel.getBoundingClientRect();
            if (r.width) seen.board = [r.left, r.width];
            for (const sel of ['.bocce .bc-turn', '.bocce .bc-hint']) {
              const e = document.querySelector(sel);
              if (e && getComputedStyle(e).display !== 'none' && e.textContent.trim()) seen.hint = true;
            }
          }
          if (stream.stats.bocce >= 1 || performance.now() - seen.t0 > 280000) return done({ ...seen, turns: [...seen.turns], phases: [...seen.phases], played: stream.stats.bocce, score: p?.score, left: !b.play, auto: b.auto });
          requestAnimationFrame(tick);
        };
        tick();
      }),
  );
  check(`[bocce] ?from=bocce begins at the courts, and there's a frame of bocce, the computer throwing for both sides`, s.state === 'bocce' && s.resumed === '' && game.played === 1 && game.turns.includes(0) && game.turns.includes(1) && game.mine >= 1 && game.thrown >= 4 && game.phases.includes('frameEnd'), JSON.stringify(game));
  check(`[bocce] the board says who's throwing, and nobody's told to press anything`, game.name === 'Matt' && !game.hint, JSON.stringify({ name: game.name, hint: game.hint }));
  check(`[bocce] the score is over the middle of the walk, not under the panel, and below the strip along the top`, !!game.board && near(game.board[0] + game.board[1] / 2, W / 3, W * 0.02) && game.board[0] + game.board[1] < (W * 2) / 3 && !!s.board && !!s.banner.box && s.board.y >= s.banner.box.y + s.banner.box.h, JSON.stringify({ board: game.board, y: s.board?.y, strip: s.banner.box?.h }));
  check(`[bocce] the map stays, with the courts on it`, s.map.seen && dist([s.map.x, s.map.z], s.at ?? [s.map.x, s.map.z]) < 12 && s.map.target === 'Bocce courts', JSON.stringify({ seen: s.map.seen, at: [s.map.x, s.map.z], target: s.map.target }));
  await shot(page, 4, 'bocce');
  s = await until(page, (x) => x.active && x.state === 'walking' && x.stop !== 'bocce', 60);
  const after = await page.evaluate(() => ({ play: !!game.bocce.play, auto: game.bocce.auto }));
  check(`[bocce] then it leaves the court and walks on, to a place next to it; the next game is on the other court`, s.active && ['harry-bridges', 'steuart'].includes(s.stop) && s.walk.dest !== 'bocce' && s.games === 1 && JSON.parse(s.kept).games === 1 && !after.play && !after.auto, JSON.stringify({ stop: s.stop, dest: s.walk.dest, games: s.games, state: s.state, ...after }));
  check(`[bocce] nothing went wrong`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ round again

if (!skip.includes('loop')) {
  // (A walk remembered at a stop of the old way round, "back-howard", is picked up at the place that was: Howard St.)
  const t = await open('stream=1&pace=brisk&from=back-howard', { w: 1280, h: 720 });
  const { page } = t;
  await going(page);
  let s = await look(page);
  const began = s.stop;
  // Now and then the walk looks in at the lobby again. (Here it's sent: left to itself that's once in a long while.)
  const sent = await page.evaluate(() => stream.walk.head('lobby'));
  s = await until(page, (x) => x.lap === 1 && x.stop === 'lobby' && (x.state === 'lingering' || x.state === 'showing'), 120);
  check(`[loop] the walk comes back to the lobby: in at the doors from Spear St, on foot`, began === 'howard' && sent && s.lap === 1 && s.stop === 'lobby' && s.hop.arrive && s.hop.from === 'spear-out' && s.where?.zone === 'lobby' && dist(s.at, [6.0, 7.4]) < 2.5 && s.stats.cuts === 1 && s.world === 'lobby', JSON.stringify({ began, lap: s.lap, stop: s.stop, hop: s.hop, where: s.where, cuts: s.stats.cuts, log: s.stats.log }));
  s = await until(page, (x) => x.lap === 1 && !['lobby', 'spear-out'].includes(x.stop) && x.where?.zone !== 'lobby' && x.state === 'walking', 90);
  check(`[loop] and sets out again from there to somewhere else, never having gone upstairs`, s.lap === 1 && s.walk.dest !== 'lobby' && s.walk.picks >= 2 && s.where?.zone !== 'lobby' && s.stats.cuts === 1 && s.worlds.join() === 'lobby' && s.rides === 0 && !t.asked.some((u) => /\/assets\/office\/office\.glb/.test(u)), JSON.stringify({ lap: s.lap, stop: s.stop, dest: s.walk.dest, zone: s.where?.zone, cuts: s.stats.cuts, worlds: s.worlds }));
  check(`[loop] at 720p the strip and the map are the same picture, smaller`, s.banner.seen && near(s.banner.box.w, (1280 * 2) / 3, 2) && s.banner.line <= s.banner.box.w - 5 && s.map.seen && s.map.box.w >= 1280 * 0.146 && s.map.box.w <= 1280 * 0.167 && s.map.box.x + s.map.box.w < (1280 * 2) / 3, JSON.stringify({ banner: s.banner.box, map: s.map.box }));
  check(`[loop] nothing went wrong, nothing from another site`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ carrying on: a new build, a page loaded again, a new feed

if (!skip.includes('update')) {
  // A new build of the game is being served: it's loaded at the next stop, and the walk carries on from that stop.
  let t = await open('stream=1&pace=brisk', { w: 1280, h: 720 });
  let { page } = t;
  await going(page);
  let s = await until(page, (x) => x.stats.stops >= 3 && x.state === 'walking', 90);
  const was = s;
  check(`[update] the stop the walk has got to is kept as it goes, with where it's heading and where it's been lately`, !!s.kept && order(JSON.parse(s.kept).stop) >= 1 && Date.now() - JSON.parse(s.kept).time < 60000 && JSON.parse(s.kept).walk?.at === JSON.parse(s.kept).stop && order(JSON.parse(s.kept).walk.dest) >= 1 && 'Lobby' in JSON.parse(s.kept).walk.seen, String(s.kept));
  // (The page asks for its own address to see what's being served: that's answered with another build's page, until the page itself
  // is loaded again. The asking is done from here, not by the page's own timer, so it's known how many times it's been asked.)
  await page.evaluate(() => clearInterval(stream._asking));
  let faking = true;
  let loads = 0;
  await page.route(
    (url) => url.origin === ORIGIN && url.pathname === new globalThis.URL(URL).pathname,
    (route) => {
      if (route.request().resourceType() === 'document') {
        faking = false;
        loads++;
      }
      return faking ? route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>A new build</title><div id="app"></div><script type="module" crossorigin src="/assets/index-NEWBUILD.js"></script>' }) : route.continue();
    },
  );
  await page.route('**/assets/index-NEWBUILD.js', (route) => route.fulfill({ status: 200, contentType: 'text/javascript', body: '' }));
  await page.evaluate(() => (window.__mark = 'before the new build'));
  const once = await page.evaluate(() => stream.checkBuild());
  s = await look(page);
  const still = s.mark === 'before the new build' && loads === 0;
  const twice = await page.evaluate(() => stream.checkBuild());
  check(`[update] a new build being served is noticed (once it's been seen twice), and nothing's loaded yet`, once === false && twice === true && still, JSON.stringify({ once, twice, still }));
  // It's loaded when the walker next reaches a stop.
  const end = Date.now() + 90000;
  let last = was;
  while (loads === 0 && Date.now() < end) {
    last = await look(page).catch(() => last);
    await sleep(100);
  }
  await page.waitForLoadState('domcontentloaded').catch(() => {});
  await going(page);
  s = await look(page);
  const said = await page.evaluate(() => window.__seen.said);
  const resumedAt = TOUR[order(s.resumed)];
  const next = (a, b) => a === b || LINKS.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
  check(`[update] the page is loaded again when the walker reaches a stop`, loads === 1 && s.mark === null && last.mark === 'before the new build' && last.stats.stops >= was.stats.stops && order(s.resumed) >= 1 && s.resumed === last.stop, JSON.stringify({ loads, resumed: s.resumed, lastStop: last.stop, lastState: last.state }));
  check(
    `[update] and the walk carries on from that stop, not from the lobby: to where it was going before, and not back to where it's just been`,
    !!resumedAt && s.resumed !== 'lobby' && next(s.stop, s.resumed) && s.lap === 0 && s.stats.cuts === 1 && Array.isArray(resumedAt.at) && dist(s.at, resumedAt.at) < 30 && s.where?.zone !== 'lobby' && /Picking the walk back up/.test(said) && s.walk.picks >= last.walk.picks && (last.walk.dest === last.stop || s.walk.dest === last.walk.dest) && 'Lobby' in s.walk.seen,
    JSON.stringify({ resumed: s.resumed, stop: s.stop, at: s.at?.map((v) => +v.toFixed(1)), spot: resumedAt?.at, said, was: last.walk, now: s.walk, log: s.stats.log }),
  );
  await page.evaluate(() => (window.__mark = 'after'));
  s = await until(page, (x) => x.stats.stops >= 2, 60);
  s = await until(page, (x) => !!x.build.served, 15); // (it asks by itself, every three seconds at this pace: the build that's served is the one it is)
  await sleep(4000);
  s = await look(page);
  check(`[update] it goes on from there, and isn't loaded again`, s.stats.stops >= 2 && s.stop !== s.resumed && s.mark === 'after' && loads === 1 && !s.waiting && !!s.build.mine && s.build.served === s.build.mine && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ stops: s.stats.stops, stop: s.stop, mark: s.mark, loads, errors: [...fine(t.errors), ...s.stats.errors].slice(0, 3) }));
  await t.ctx.close();

  // A page that's opened a minute after it was last walking carries on; one that's opened hours after starts in the lobby.
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, keep: { 'stream-walk': JSON.stringify({ stop: 'pier-39', lap: 2, time: Date.now() - 60e3 }) } });
  await going(t.page);
  s = await look(t.page);
  check(`[update] opened again a minute later: on from the stop that was kept, the lap too`, s.resumed === 'pier-39' && s.stop === 'pier-39' && s.lap === 2 && dist(s.at, TOUR[order('pier-39')].at) < 30 && s.stats.cuts === 1, JSON.stringify({ resumed: s.resumed, stop: s.stop, lap: s.lap, at: s.at?.map((v) => +v.toFixed(0)) }));
  await t.ctx.close();
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, keep: { 'stream-walk': JSON.stringify({ stop: 'pier-39', lap: 2, time: Date.now() - 3 * 3600e3 }) } });
  await going(t.page);
  s = await look(t.page);
  check(`[update] opened hours later: from the lobby`, s.resumed === '' && s.stop === 'lobby' && s.lap === 0 && s.where?.zone === 'lobby', JSON.stringify({ resumed: s.resumed, stop: s.stop, lap: s.lap, zone: s.where?.zone }));
  await t.ctx.close();

  // A new feed is shown where the old one was, with no reload.
  const older = { ...feed, entries: feed.entries.slice(1) };
  const made = { id: 'fffffff', time: new Date(Date.now() - 5 * 60e3).toISOString(), previous: { id: feed.entries[0].id, time: feed.entries[0].time }, text: 'Hang the lanterns along Pier 7', image: feed.entries[0].image, size: feed.entries[0].size, before: feed.entries[0].before, after: feed.entries[0].after };
  let serving = json(older);
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': () => serving } });
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.o.build && x.side.in, 30);
  const loadsBefore = s.o.loads;
  check(`[update] the feed as it is at first`, s.o.builds === older.entries.length && older.entries.some((e) => e.id === s.o.build.id) && s.o.build.id !== 'fffffff', JSON.stringify({ builds: s.o.builds, id: s.o.build?.id }));
  await page.evaluate(() => (window.__mark = 'same page'));
  serving = json({ ...feed, entries: [made, ...feed.entries.slice(1)] });
  s = await until(page, (x) => x.o.build?.id === 'fffffff' && x.side.in && x.side.what === made.text, 30, 100);
  check(`[update] a new build in the feed is in the panel within a few seconds, with no reload`, s.o.build?.id === 'fffffff' && s.side.what === made.text && s.o.build.index === 0 && s.o.builds === feed.entries.length && s.o.loads > loadsBefore && s.mark === 'same page' && DATE.test(s.side.dates[0]?.when) && DATE.test(s.side.dates[1]?.when), JSON.stringify({ id: s.o.build?.id, what: s.side.what, builds: s.o.builds, loads: s.o.loads, mark: s.mark }));
  s = await until(page, (x) => x.o.show?.id === 'fffffff' && x.show.in, 90, 100);
  check(`[update] and "Recently changed" begins with it the next time`, s.o.show?.id === 'fffffff' && s.o.show.n === 1 && s.show.what === made.text && s.mark === 'same page', JSON.stringify({ show: s.o.show, what: s.show.what }));
  // (The site not answering for a while leaves what's showing as it is.)
  serving = { status: 503, contentType: 'text/plain', body: 'Busy' };
  const n = s.o.loads;
  s = await until(page, (x) => x.o.loads >= n + 2, 30);
  check(`[update] the feed not answering leaves the builds as they are`, s.o.loads >= n + 2 && s.o.builds === feed.entries.length && !!s.side.box && s.mark === 'same page' && s.stats.errors.length === 0, JSON.stringify({ loads: s.o.loads, builds: s.o.builds }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ the map's city, and where the walker is in words

if (!skip.includes('map')) {
  const U = Math.min(W / 100, H / 56.25);
  // By the corner of Spear and Howard: streets and buildings, no water.
  let t = await open('stream=1&pace=brisk&from=spear-howard');
  let { page } = t;
  await going(page);
  let s = await until(page, (x) => x.map.seen && !!x.map.city && x.map.kept >= 2 && x.place.seen && !!x.place.text, 30, 100);
  let ink = await mapInk(page);
  check(`[map] the city is under the map's ground: the land, several hundred footprints, the streets and green round the block`, !!s.map.city && s.map.city.land >= 1 && s.map.city.blocks > 300 && s.map.city.streets > 20 && s.map.city.parks > 5, JSON.stringify(s.map.city));
  check(`[map] it's bright, and drawn all over: on the street it's land, blocks and pale ground, no bay`, !!ink && ink.drawn > 0.97 && ink.bright > 0.45 && ink.pale > 0.04 && ink.water < 0.02 && ink.colours >= 8, JSON.stringify(ink));
  check(`[map] its names are larger (a quarter as big again: ${(1.3 * U).toFixed(0)}px of this frame), and it shows more of the way round`, s.map.type >= 1.25 && s.map.span >= 190 && s.map.span <= 260 && s.map.labels.length >= 1, JSON.stringify({ type: s.map.type, span: s.map.span, labels: s.map.labels }));
  check(`[map] whose map it is, is said beside it, small: "© OpenStreetMap"`, s.credit.seen && s.credit.text === '© OpenStreetMap' && s.map.credit === '© OpenStreetMap' && s.credit.type >= 0.8 * U && s.credit.type <= 1.3 * U && s.credit.box.x >= s.map.box.x + s.map.box.w && s.credit.box.x + s.credit.box.w < s.place.box.x && s.credit.box.y + s.credit.box.h <= H - 4 && s.credit.box.y > H * 0.9, JSON.stringify(s.credit));
  // Where the walker is, in words.
  const side = s.side;
  check(
    `[place] in the walk's bottom right corner, just left of the panel: the street, large, and the part of town under it`,
    s.place.seen && s.place.text === 'Spear St' && s.place.under === 'Rincon Hill' && !!side.box && s.place.box.x + s.place.box.w <= side.box.x - 8 && s.place.box.x + s.place.box.w >= side.box.x - W * 0.05 && s.place.box.y + s.place.box.h >= H * 0.95 && s.place.box.y + s.place.box.h <= H - 4 && s.place.box.y > H * 0.78 && s.place.box.x > s.map.box.x + s.map.box.w + W * 0.05,
    JSON.stringify({ text: s.place.text, under: s.place.under, box: s.place.box, side: side.box?.x }),
  );
  check(`[place] it's large enough to read at a glance: the name ${(4.6 * U).toFixed(0)}px of this frame, the part of town ${(2.15 * U).toFixed(0)}px`, s.place.type >= 4.2 * U && s.place.small >= 1.9 * U && s.place.type > s.place.small * 1.8, JSON.stringify({ type: s.place.type, small: s.place.small }));
  // It walks on, down Howard: the name follows.
  s = await until(page, (x) => x.place.text === 'Howard St', 60, 100);
  check(`[place] it changes as the walker goes: round the corner it's "Howard St"`, s.place.text === 'Howard St' && s.place.under === 'Rincon Hill' && s.place.name === 'Howard St' && s.where?.zone === 'howard' && s.place.changes >= 1, JSON.stringify({ text: s.place.text, zone: s.where?.zone, changes: s.place.changes }));
  let w = await words(page);
  check(`[privacy] no building's number in it, or anywhere on the page with it`, !/\d/.test(`${s.place.text} ${s.place.under}`) && addresses(w).length === 0, JSON.stringify(addresses(w).slice(0, 3)));
  if (SHOTS) await shot(page, 10, 'map-street');
  check(`[map] nothing went wrong, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0 && t.asked.some((u) => /assets\/view\/bayview\.json/.test(u)), JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // By the water.
  t = await open('stream=1&pace=brisk&from=ferry-bayside');
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.map.seen && !!x.map.city && x.map.kept >= 2 && x.place.text === 'Ferry Building', 30, 100);
  ink = await mapInk(page);
  check(`[map] by the water the bay is on it, blue, as a shape`, !!ink && ink.water > 0.2 && ink.water < 0.85 && ink.pale > 0.02 && ink.drawn > 0.97, JSON.stringify(ink));
  check(`[place] behind the Ferry Building it's "Ferry Building", in the Financial District`, s.place.text === 'Ferry Building' && s.place.under === 'Financial District' && s.place.seen, JSON.stringify({ text: s.place.text, under: s.place.under }));
  s = await until(page, (x) => x.place.text === 'The Embarcadero', 90, 100);
  check(`[place] and walking on along the water, "The Embarcadero"`, s.place.text === 'The Embarcadero' && ['Financial District', 'Northeast Waterfront'].includes(s.place.under), JSON.stringify({ text: s.place.text, under: s.place.under, at: s.at }));
  if (SHOTS) await shot(page, 11, 'map-water');
  // "Recently changed" has the screen: the readout and the credit are put away with the map.
  await page.evaluate(() => (stream._showAt = 0));
  s = await until(page, (x) => !!x.o.show, 90, 50);
  await sleep(700);
  s = await look(page);
  check(`[place] while "Recently changed" has the screen, the readout and the credit are put away with the map`, !!s.o.show && !s.place.seen && !s.credit.seen && !s.map.seen, JSON.stringify({ show: !!s.o.show, place: s.place.seen, credit: s.credit.seen }));
  await t.ctx.close();

  // At the far end, with no panel beside the walk: the corner is the page's.
  t = await open('stream=1&pace=brisk&from=pier-39', { routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]) } });
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.place.seen && x.place.text === 'Pier 39' && x.map.kept >= 2, 30, 100);
  ink = await mapInk(page);
  check(`[place] at the far end it's "Pier 39", in Fisherman's Wharf: a pier's number is the only number it ever has`, s.place.text === 'Pier 39' && s.place.under === "Fisherman's Wharf" && !!ink && ink.water > 0.2, JSON.stringify({ text: s.place.text, under: s.place.under, water: ink?.water }));
  check(`[place] with no panel beside the walk, it's in the page's own bottom right corner`, !s.side.box && s.place.box.x + s.place.box.w >= W * 0.95 && s.place.box.x + s.place.box.w <= W - 8 && s.place.box.y + s.place.box.h >= H * 0.95, JSON.stringify({ box: s.place.box }));
  await t.ctx.close();

  // The game's map files gone: the map is the ground alone, as it was, and nothing's credited. A phone held sideways, too.
  t = await open('stream=1&pace=brisk&from=harry-bridges', { w: 844, h: 390, routes: { '**/assets/view/bayview.json': gone, '**/assets/view/street.json': gone } });
  page = t.page;
  await going(page, 120);
  s = await until(page, (x) => x.map.seen && x.map.kept >= 1 && x.place.seen && !!x.place.text, 60, 100);
  ink = await mapInk(page);
  check(`[map] without the game's map files it's the ground alone on the dark, and nobody's credited`, s.map.city === null && !s.credit.seen && s.map.seen && !!ink && ink.water < 0.01 && ink.drawn < 0.9 && ink.drawn > 0.03, JSON.stringify({ city: s.map.city, credit: s.credit, ink }));
  check(`[place] at a phone's width the readout is clear of the map and inside the walk`, s.place.seen && s.place.text === 'Harry Bridges Plaza' && s.place.box.x > s.map.box.x + s.map.box.w + 8 && (!s.side.box || s.place.box.x + s.place.box.w <= s.side.box.x - 4) && s.place.box.y + s.place.box.h <= 390 - 2, JSON.stringify({ place: s.place.box, map: s.map.box, side: s.side.box?.x }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ music

/** The music as it is: the player's own account of itself, both players, and the credit. */
const tune = (page) =>
  page.evaluate(() => {
    const m = stream.music;
    const c = document.querySelector('.so-tune');
    const r = c.getBoundingClientRect();
    return {
      ...JSON.parse(JSON.stringify(m.state)),
      players: m.players.map((a) => ({ paused: a.paused, volume: +a.volume.toFixed(3), time: a.currentTime, length: a.duration || 0, src: a.src.split('/').pop() })),
      tags: document.querySelectorAll('audio').length,
      credit: { seen: !c.hidden && getComputedStyle(c).visibility !== 'hidden' && +getComputedStyle(c).opacity > 0.05, text: c.textContent, type: parseFloat(getComputedStyle(c).fontSize), box: { x: r.x, y: r.y, w: r.width, h: r.height } },
      page: document.body.innerText,
      mark: window.__music ?? null,
      host: stream.host.on,
    };
  });
const untilTune = async (page, test, seconds, every = 100) => {
  const end = Date.now() + seconds * 1000;
  let m;
  for (;;) {
    m = await tune(page);
    if (test(m) || Date.now() > end) return m;
    await sleep(every);
  }
};

if (!skip.includes('music')) {
  const U = Math.min(W / 100, H / 56.25);
  const listed = JSON.parse(readFileSync(path.join(ROOT, 'public/stream/music/tracks.json'), 'utf8')).tracks;
  const about = (v, want, by = 0.012) => Math.abs(v - want) <= by;
  // The control file, as this check would have it: nothing in it to begin with.
  const remote = { says: null };
  let t = await open('stream=1&pace=brisk', { routes: { '**/stream/control.json': () => json(remote.says) } });
  let { page } = t;
  await going(page);
  await page.evaluate(() => (window.__music = 'same page'));
  let m = await untilTune(page, (x) => x.playing && x.time > 0.5 && about(x.volume, 0.3), 30);
  const then = Date.now();
  await sleep(2000);
  let n = await tune(page);
  check(`[music] it plays: the track's own clock goes on (${(n.time - m.time).toFixed(1)} s in ${((Date.now() - then) / 1000).toFixed(1)} s), one of the ${listed.length} listed`, m.playing && n.playing && n.time - m.time > 1.2 && n.tracks === listed.length && n.track >= 0 && n.track < listed.length && listed[n.track].file === n.file && /^[\w-]+\.mp3$/.test(n.file) && n.players[0].src === n.file && n.plays === 1 && n.errors === 0 && n.tags === 2, JSON.stringify({ time: [m.time, n.time], file: n.file, plays: n.plays, errors: n.errors }));
  check(`[music] quietly: ${VOLUME} of full, to sit under the street's own sound`, about(n.volume, VOLUME) && n.volume >= 0.25 && n.volume <= 0.35 && !n.ducked && !n.muted, JSON.stringify({ volume: n.volume, level: n.level }));
  check(`[music] nothing about the track is on the screen: only a small "${CREDIT}" by the map`, n.credit.seen && n.credit.text === CREDIT && n.credit.type <= 1.3 * U && n.credit.box.y > H * 0.9 && n.credit.box.x < W * 0.35 && listed.every((x) => !n.page.includes(x.title) && !n.page.includes(x.file)) && !/lo-?fi|rhodes|bossa|jazz|chillhop|downtempo/i.test(n.page), JSON.stringify(n.credit));
  if (SHOTS) await shot(page, 12, 'music');

  // Host mode, and the microphone: turned down to about 30%.
  await page.keyboard.press('KeyH');
  m = await untilTune(page, (x) => x.host && about(x.volume, VOLUME * DUCK), 10, 50);
  check(`[music] in host mode it's turned down to ${DUCK * 100}% (${(VOLUME * DUCK).toFixed(2)} of full), and plays on`, m.host && m.ducked && about(m.volume, VOLUME * DUCK) && m.playing, JSON.stringify({ volume: m.volume, ducked: m.ducked }));
  await page.keyboard.press('KeyH');
  m = await untilTune(page, (x) => !x.host && about(x.volume, VOLUME), 10, 50);
  check(`[music] and back up when the tour has the walker again`, !m.ducked && about(m.volume, VOLUME), JSON.stringify({ volume: m.volume }));
  await page.keyboard.press('KeyT');
  m = await untilTune(page, (x) => x.mic && about(x.volume, VOLUME * DUCK), 10, 50);
  const talking = m;
  await page.keyboard.press('KeyT');
  m = await untilTune(page, (x) => !x.mic && about(x.volume, VOLUME), 10, 50);
  check(`[music] T says the microphone's live: down to ${DUCK * 100}%, and up again at the next T`, talking.mic && talking.ducked && about(talking.volume, VOLUME * DUCK) && !talking.host && !m.mic && about(m.volume, VOLUME), JSON.stringify({ talking: talking.volume, after: m.volume }));

  // M: off, and on again.
  await page.keyboard.press('KeyM');
  m = await untilTune(page, (x) => x.muted && !x.playing, 10, 50);
  await sleep(1200);
  n = await tune(page);
  check(`[music] M turns it off: faded out and stopped where it was, and the credit goes`, m.muted && !m.playing && n.volume === 0 && n.players.every((a) => a.paused) && n.time === m.time && !n.credit.seen, JSON.stringify({ muted: m.muted, playing: n.playing, volume: n.volume, stood: n.time - m.time, credit: n.credit.seen }));
  await page.keyboard.press('KeyM');
  n = await untilTune(page, (x) => !x.muted && x.playing && about(x.volume, VOLUME) && x.time > m.time + 0.5, 10, 50);
  check(`[music] M again: it carries on from there, as loud as it was`, !n.muted && n.playing && about(n.volume, VOLUME) && n.time > m.time && n.time < m.time + 8 && n.file === m.file && n.credit.seen, JSON.stringify({ was: m.time, now: n.time, volume: n.volume }));

  // From somewhere else: the control file, read every few seconds. No reload.
  remote.says = { music: false };
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => x.muted && !x.playing, 10, 50);
  check(`[music] "music": false in the control file turns it off with no reload`, m.muted && !m.playing && m.mark === 'same page', JSON.stringify({ muted: m.muted, playing: m.playing, mark: m.mark }));
  remote.says = { music: true, mic: true };
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => !x.muted && x.playing && x.mic && about(x.volume, VOLUME * DUCK), 10, 50);
  check(`[music] "music": true brings it back, and "mic": true turns it down, the same way`, !m.muted && m.playing && m.mic && about(m.volume, VOLUME * DUCK) && m.mark === 'same page', JSON.stringify({ muted: m.muted, mic: m.mic, volume: m.volume }));
  remote.says = { music: true, mic: false, volume: 0.2 };
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => !x.mic && about(x.volume, 0.2), 10, 50);
  check(`[music] and "volume" there says how loud`, about(m.volume, 0.2) && m.loud === 0.2 && !m.ducked, JSON.stringify({ volume: m.volume, loud: m.loud }));
  remote.says = null;
  await page.evaluate(() => (stream.music._poll = 0));
  m = await untilTune(page, (x) => about(x.volume, VOLUME), 10, 50);
  check(`[music] with the file gone it's as it would have been: playing, at ${VOLUME}`, about(m.volume, VOLUME) && m.playing && !m.muted, JSON.stringify({ volume: m.volume }));
  // (It does read it by itself, every few seconds.)
  const reads = m.control;
  await sleep(5500);
  m = await tune(page);
  check(`[music] the control file is read again every few seconds`, m.control > reads, `${m.control - reads} more in 5.5 s`);

  // One track into the next.
  const ran = [m.track];
  let crossed = true;
  let both = null;
  for (let k = 0; k < 3; k++) {
    const before = await tune(page);
    await page.evaluate(() => (stream.music.now.currentTime = stream.music.now.duration - 5));
    const mid = await untilTune(page, (x) => x.fading && x.players.every((a) => !a.paused && a.volume > 0.05), 8, 50);
    both ??= mid;
    const after = await untilTune(page, (x) => !x.fading && x.track !== before.track && x.playing && about(x.volume, VOLUME), 10, 50);
    crossed &&= mid.fading && mid.players.every((a) => !a.paused && a.volume > 0.05 && a.volume < VOLUME) && !after.fading && after.track !== before.track && after.players.filter((a) => !a.paused).length === 1 && about(after.volume, VOLUME) && after.plays === before.plays + 1;
    ran.push(after.track);
  }
  check(`[music] near a track's end the next comes in under it and they cross (both sounding, each under full), then the next plays alone`, crossed && !!both, JSON.stringify({ mid: both?.players.map((a) => [a.src, a.volume]), ran }));
  check(`[music] and it's never the same track twice running`, ran.every((v, i) => i === 0 || v !== ran[i - 1]) && ran.every((v) => v >= 0 && v < listed.length), JSON.stringify(ran));
  let s = await look(page);
  check(`[music] nothing went wrong, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0 && t.asked.some((u) => u.startsWith(`${ORIGIN}/stream/music/music-0`)), JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // ?music=0: none, and none fetched. M starts it.
  t = await open('stream=1&pace=brisk&music=0', { w: 1280, h: 720 });
  page = t.page;
  await going(page);
  await sleep(2500);
  m = await tune(page);
  check(`[music] ?music=0: no music, and none fetched`, m.muted && !m.playing && m.plays === 0 && !m.credit.seen && !t.asked.some((u) => /\/stream\/music\//.test(u)), JSON.stringify({ muted: m.muted, playing: m.playing, asked: t.asked.filter((u) => /music/.test(u)).length }));
  await page.keyboard.press('KeyM');
  m = await untilTune(page, (x) => x.playing && x.time > 0.3 && about(x.volume, VOLUME), 20, 50);
  check(`[music] M starts it all the same`, m.playing && !m.muted && about(m.volume, VOLUME) && m.credit.seen, JSON.stringify({ playing: m.playing, volume: m.volume }));
  await t.ctx.close();

  // ?mic=1: down from the start.
  t = await open('stream=1&pace=brisk&mic=1', { w: 1280, h: 720 });
  page = t.page;
  await going(page);
  m = await untilTune(page, (x) => x.playing && about(x.volume, VOLUME * DUCK), 20, 50);
  check(`[music] ?mic=1: turned down from the start`, m.playing && m.mic && m.ducked && about(m.volume, VOLUME * DUCK), JSON.stringify({ mic: m.mic, volume: m.volume }));
  await t.ctx.close();

  // Files that aren't there are passed over (here, all but the last on the list); none there at all, and it's a silent stream with nothing wrong.
  let missed = 0;
  const lost = () => (missed++, gone);
  const others = listed.slice(0, -1).map((x) => x.file);
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: Object.fromEntries(others.map((f) => [`**/stream/music/${f}`, lost])) });
  page = t.page;
  await going(page);
  m = await untilTune(page, (x) => x.playing && x.time > 0.3, 30, 50);
  check(`[music] a track that can't be played is passed over: with ${others.length} of the ${listed.length} gone, the one that's left is found and played`, m.playing && m.file === listed.at(-1).file && m.plays === 1 && m.errors === missed && m.errors <= others.length, JSON.stringify({ file: m.file, errors: m.errors, plays: m.plays, missed }));
  await t.ctx.close();
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/music/tracks.json': gone } });
  page = t.page;
  await going(page);
  await sleep(2500);
  m = await tune(page);
  s = await look(page);
  check(`[music] with no list of tracks it's a silent stream, and nothing's wrong`, !m.playing && m.tracks === 0 && !m.credit.seen && s.stats.errors.length === 0 && fine(t.errors).length === 0 && ['routing', 'walking', 'lingering'].includes(s.state), JSON.stringify({ tracks: m.tracks, state: s.state, errors: fine(t.errors).slice(0, 3) }));
  await t.ctx.close();

  // A browser that keeps a page silent till it's been touched (OBS doesn't: an ordinary window does): it starts at the
  // first key or click. (The browser the checks run in lets anything play, whatever it's told, so its rule is stood in
  // for here: play() is refused, the way a browser refuses it, until the page has had a key or a click.)
  const sctx = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const spage = await sctx.newPage();
  const serrors = [];
  spage.on('pageerror', (e) => serrors.push(String(e)));
  for (const f of ['ideas', 'vote', 'control']) await spage.route(`**/stream/${f}.json`, (route) => route.fulfill({ status: 200, contentType: 'application/json', body: 'null' }));
  await spage.addInitScript(() => {
    let touched = false;
    for (const type of ['keydown', 'pointerdown', 'mousedown', 'touchstart']) window.addEventListener(type, () => (touched = true), { capture: true });
    const play = HTMLMediaElement.prototype.play;
    window.__refused = 0;
    HTMLMediaElement.prototype.play = function () {
      if (touched) return play.call(this);
      window.__refused++;
      return Promise.reject(new DOMException("play() failed because the user didn't interact with the document first.", 'NotAllowedError'));
    };
  });
  await spage.goto(`${URL}?stream=1&pace=brisk`);
  await going(spage);
  m = await untilTune(spage, (x) => x.blocked, 20, 100);
  await sleep(1500);
  n = await tune(spage);
  s = await look(spage);
  check(`[music] where the browser keeps an untouched page silent, it waits, and the walk goes on with nothing wrong`, m.blocked && !n.playing && n.time === 0 && !n.credit.seen && (await spage.evaluate(() => window.__refused)) >= 1 && serrors.length === 0 && s.stats.errors.length === 0 && ['routing', 'walking', 'lingering'].includes(s.state), JSON.stringify({ blocked: m.blocked, playing: n.playing, errors: serrors.slice(0, 2), state: s.state }));
  await spage.mouse.click(300, 300);
  n = await untilTune(spage, (x) => x.playing && x.time > 0.5 && about(x.volume, VOLUME), 20, 50);
  check(`[music] and starts at the first click`, n.playing && !n.blocked && n.time > 0.5 && about(n.volume, VOLUME) && n.credit.seen, JSON.stringify({ blocked: n.blocked, playing: n.playing, time: n.time }));
  await sctx.close();
}

// ------------------------------------------------------------------ music: the list of tracks, changed with the stream going

if (!skip.includes('tracks')) {
  const about = (v, want, by = 0.012) => Math.abs(v - want) <= by;
  // (Three of the tracks that are there. The list is this check's own, whatever the folder's has in it by now.)
  const [A, B, C] = musicFiles(JSON.parse(readFileSync(path.join(ROOT, 'public/stream/music/tracks.json'), 'utf8')));
  const tracks = (...names) => json({ tracks: names.map((file) => ({ file, title: 'A title that is never read' })) });
  const list = { says: tracks(A, B) };
  let t = await open('stream=1&pace=brisk', { routes: { '**/stream/music/tracks.json': () => list.says } });
  let { page } = t;
  await going(page);
  await page.evaluate(() => (window.__music = 'same page'));
  let m = await untilTune(page, (x) => x.playing && x.time > 0.5 && about(x.volume, VOLUME), 30);
  const X = m.file;
  const Y = X === A ? B : A;
  /** The list is read now (not at its half minute), and this waits for what's read to have been taken in. */
  const reread = async (test, seconds = 10) => {
    await page.evaluate(() => (stream.music._due = 0));
    return untilTune(page, test, seconds, 50);
  };
  /** A couple of seconds of it, looked at often: is it the track it was, playing on, with nothing begun again and nothing faded? */
  const steady = async (from, seconds = 2) => {
    const seen = [];
    const end = Date.now() + seconds * 1000;
    while (Date.now() < end) {
      seen.push(await tune(page));
      await sleep(120);
    }
    const on = seen.every((x, i) => x.playing && !x.fading && x.file === from.file && x.plays === from.plays && x.errors === from.errors && about(x.volume, VOLUME) && x.time >= (i ? seen[i - 1].time : from.time) && x.players.map((a) => `${a.src} ${a.paused}`).join() === from.players.map((a) => `${a.src} ${a.paused}`).join());
    return { on, looks: seen.length, went: seen.at(-1).time - from.time, last: seen.at(-1) };
  };
  /** The track that's playing is taken to its last seconds: it fades into the next. */
  const cross = async () => {
    const before = await tune(page);
    await page.evaluate(() => (stream.music.now.currentTime = stream.music.now.duration - 5));
    const mid = await untilTune(page, (x) => x.fading && x.players.every((a) => !a.paused && a.volume > 0.05), 10, 50);
    const after = await untilTune(page, (x) => !x.fading && x.file !== before.file && x.playing && about(x.volume, VOLUME), 12, 50);
    return { before, mid, after };
  };

  // ---- A track's added (at the head of the list, so everything else's place in it moves).
  list.says = tracks(C, A, B);
  let n = await reread((x) => x.tracks === 3);
  let still = await steady(m);
  check(
    `[tracks] a track added to tracks.json with the stream going is on the list at its next reading, with no reload; and what's playing plays on, the same track with its clock going on (${still.went.toFixed(1)} s more, looked at ${still.looks} times), nothing begun again`,
    m.tracks === 2 && m.track === [A, B].indexOf(X) && n.tracks === 3 && n.changes === m.changes + 1 && n.track === [C, A, B].indexOf(X) && n.file === X && still.on && still.went > 1.2 && still.last.mark === 'same page',
    JSON.stringify({ was: [m.tracks, m.track, m.file, m.time], now: [n.tracks, n.track, n.file, still.last.time], on: still.on }),
  );
  const next = [(await cross()).after.file, (await cross()).after.file];
  check(`[tracks] and the new track is played in the round that's going: the next two are it and the one that hadn't been played, before the first comes round again`, new Set(next).size === 2 && next.includes(C) && next.includes(Y) && !next.includes(X), JSON.stringify({ first: X, next }));

  // ---- The track that's playing is taken off the list.
  m = await tune(page);
  const Z = m.file;
  const rest = [C, A, B].filter((f) => f !== Z);
  list.says = tracks(...rest);
  n = await reread((x) => x.tracks === 2);
  still = await steady(m);
  check(
    `[tracks] a track taken off the list while it's playing plays on (${still.went.toFixed(1)} s more), and is still known by its name, with no place in the list`,
    n.tracks === 2 && n.file === Z && n.track === -1 && still.on && still.went > 1.2 && still.last.file === Z && still.last.track === -1,
    JSON.stringify({ Z, now: [n.tracks, n.track, n.file], on: still.on }),
  );
  const out = await cross();
  const since = [out.after.file, (await cross()).after.file, (await cross()).after.file];
  check(
    `[tracks] at its end it fades into a track that is on the list, as any track does, and it isn't played again`,
    out.mid.fading && out.mid.players.some((a) => a.src === Z && !a.paused) && out.mid.players.some((a) => rest.includes(a.src) && !a.paused) && since.every((f, i) => rest.includes(f) && f !== (i ? since[i - 1] : Z)),
    JSON.stringify({ Z, mid: out.mid.players.map((a) => [a.src, a.volume]), since }),
  );

  // ---- A list that can't be read, or isn't one: nothing changes.
  m = await tune(page);
  const bad = {
    'the server answers 500': { status: 500, contentType: 'text/plain', body: 'Internal Server Error' },
    'the file is gone (404)': gone,
    'the connection drops': CUT,
    'the file is half written': { status: 200, contentType: 'application/json', body: '{ "tracks": [ { "file": "mus' },
    'the file says nothing': json(null),
    'there is no list in it': json({ updated: 'today' }),
    'its list is not one': json({ tracks: 'all of them' }),
    'its list has no track of this folder in it': json({ tracks: [{ file: '../../secret.mp3' }, { file: 'https://example.com/a.mp3' }] }),
  };
  const changed = [];
  for (const [what, reply] of Object.entries(bad)) {
    const was = await tune(page);
    list.says = reply;
    const now = await reread((x) => x.lists > was.lists);
    if (now.kept !== was.kept + 1 || now.tracks !== 2 || now.changes !== was.changes || now.file !== m.file || !now.playing || now.plays !== m.plays || now.fading) changed.push(what);
  }
  still = await steady(m, 1.5);
  check(
    `[tracks] a tracks.json that can't be read, or isn't a list, changes nothing (${Object.keys(bad).length} ways: ${Object.keys(bad).join('; ')}): the list is as it was, and the same track plays on through all of it (${still.went.toFixed(1)} s)`,
    changed.length === 0 && still.on && still.last.tracks === 2 && still.last.kept === m.kept + Object.keys(bad).length && still.last.mark === 'same page',
    JSON.stringify({ changed, on: still.on, kept: [m.kept, still.last.kept], tracks: still.last.tracks }),
  );
  list.says = tracks(A, B, C);
  n = await reread((x) => x.tracks === 3);
  still = await steady(m, 1);
  check(`[tracks] and the next one that can be read is taken, with the same track still playing`, n.tracks === 3 && n.file === m.file && n.track === [A, B, C].indexOf(m.file) && still.on, JSON.stringify({ tracks: n.tracks, track: n.track, file: n.file }));
  let s = await look(page);
  n = await tune(page);
  check(
    `[tracks] through all of that nothing went wrong, nothing was asked of anywhere else, and the screen's as it was: only "${CREDIT}", and nothing about a track`,
    fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0 && n.errors === 0 && n.tags === 2 && n.credit.seen && n.credit.text === CREDIT && ![A, B, C].some((f) => n.page.includes(f)) && !/never read|\.mp3|tracks?\b/i.test(n.page),
    JSON.stringify({ errors: [...fine(t.errors), ...s.stats.errors].slice(0, 4), outside: outside(t.asked).slice(0, 3), credit: n.credit.text }),
  );
  if (SHOTS) await shot(page, 13, 'tracks');
  await t.ctx.close();

  // ---- No tracks at first (no file, then a list with nothing in it): a silent stream. Given some, it starts by itself.
  list.says = gone;
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/music/tracks.json': () => list.says } });
  page = t.page;
  await going(page);
  await page.evaluate(() => (window.__music = 'same page'));
  await sleep(2000);
  const missing = await tune(page);
  list.says = tracks();
  await reread((x) => x.lists > missing.lists);
  await sleep(800);
  const silent = await tune(page);
  s = await look(page);
  check(
    `[tracks] with no tracks.json, and then with one that has no tracks in it, it's a silent stream with nothing wrong`,
    [missing, silent].every((x) => !x.playing && x.tracks === 0 && x.plays === 0 && x.errors === 0 && !x.credit.seen && x.players.every((a) => a.paused && a.src === '')) && missing.kept >= 1 && silent.lists > missing.lists && silent.kept === missing.kept && s.stats.errors.length === 0 && fine(t.errors).length === 0 && ['routing', 'walking', 'lingering'].includes(s.state),
    JSON.stringify({ missing: [missing.lists, missing.kept], silent: [silent.lists, silent.kept, silent.tracks], state: s.state, errors: fine(t.errors).slice(0, 3) }),
  );
  // (Now there are tracks. Nothing tells the page to look: it does, within its half minute.)
  list.says = tracks(A, B, C);
  const given = Date.now();
  n = await untilTune(page, (x) => x.playing && x.time > 0.5 && about(x.volume, VOLUME), LIST + 20, 200);
  const took = (Date.now() - given) / 1000;
  check(
    `[tracks] given tracks, it starts playing by itself at the list's next reading (${took.toFixed(0)} s on; it's read every ${LIST} s), with no reload, and the credit comes`,
    n.playing && n.tracks === 3 && [A, B, C].includes(n.file) && n.plays === 1 && n.errors === 0 && n.credit.seen && n.mark === 'same page' && took <= LIST + 8 && n.lists > silent.lists,
    JSON.stringify({ took, playing: n.playing, tracks: n.tracks, file: n.file, plays: n.plays, lists: [silent.lists, n.lists] }),
  );
  await t.ctx.close();
}

// ------------------------------------------------------------------ chat: the vote, the board, what was picked

/** The panel: which card is up, what it says, how small its smallest words are (in hundredths of the frame), and whether they're all inside it. */
const panel = (page) =>
  page.evaluate(() => {
    const side = document.querySelector('.so-side');
    const r = side.getBoundingClientRect();
    const u = Math.min(innerWidth / 100, innerHeight / 56.25);
    const on = [...side.querySelectorAll('.so-card')].filter((c) => c.classList.contains('on'));
    const card = on[0];
    const leaves = card ? [...card.querySelectorAll('*')].filter((e) => e.textContent.trim() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) : [];
    const li = (sel) => [...side.querySelectorAll(sel)].map((e) => ({ n: e.querySelector('.so-n')?.textContent ?? '', title: e.querySelector('.so-idea')?.textContent ?? '', count: +(e.querySelector('.so-pts')?.textContent ?? NaN), lead: e.classList.contains('lead'), bar: parseFloat(e.querySelector('.so-bar i')?.style.width ?? '0'), hidden: e.hidden }));
    return {
      shown: !side.hidden,
      on: on.map((c) => c.className.replace(/\b(so-card|on)\b/g, '').trim().replace(/^so-/, '')),
      seen: card ? +getComputedStyle(card).opacity : 0,
      head: card?.querySelector('.so-head, .so-title')?.textContent ?? '',
      sub: card?.querySelector('.so-sub')?.textContent ?? '',
      foot: card?.querySelector('.so-foot')?.textContent ?? '',
      text: card?.textContent ?? '',
      every: side.textContent + ' ' + document.body.innerText,
      smallest: leaves.length ? Math.min(...leaves.map((e) => parseFloat(getComputedStyle(e).fontSize))) / u : 0,
      inside: leaves.every((e) => {
        const b = e.getBoundingClientRect();
        return b.width === 0 || (b.left >= r.left - 1 && b.right <= r.right + 1 && b.top >= r.top - 1 && b.bottom <= r.bottom + 1);
      }),
      options: li('.so-vote .so-opts li'),
      ideas: li('.so-board .so-ideas li'),
      over: card ? card.scrollHeight - card.clientHeight : 0,
      state: JSON.parse(JSON.stringify(stream.overlay.state.chat)),
      card: stream.overlay.state.card,
      voting: stream.overlay.voting,
      side: stream.overlay.state.side,
      shows: stream.stats.shows,
      showing: !!stream.overlay.state.show,
    };
  });
const untilPanel = async (page, test, seconds, every = 100) => {
  const end = Date.now() + seconds * 1000;
  let p;
  for (;;) {
    p = await panel(page);
    if (test(p) || Date.now() > end) return p;
    await sleep(every);
  }
};

/** The strip along the top, and what the panel's doing under it: lighter than look(), for watching it many times a second. */
const stripOf = (page) =>
  page.evaluate(() => {
    const o = stream.overlay;
    const chip = document.querySelector('.so-pill');
    const strip = document.querySelector('.so-banner');
    const stage = document.querySelector('.so-show');
    const vis = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && +getComputedStyle(e).opacity > 0.05 && e.getClientRects().length > 0;
    const r = chip?.firstElementChild?.getBoundingClientRect();
    return {
      at: performance.now() / 1000,
      wall: Date.now(),
      pill: vis(chip),
      text: chip?.textContent ?? '',
      closing: !!chip?.classList.contains('closing'),
      box: r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null,
      // (Laid over "Recently changed" when that has the screen: no lower than it, and after it.)
      over: !!chip && !!stage && +getComputedStyle(chip).zIndex >= +getComputedStyle(stage).zIndex && !!(stage.compareDocumentPosition(chip) & Node.DOCUMENT_POSITION_FOLLOWING),
      strip: vis(strip),
      words: strip.innerText.replace(/\s+/g, ' ').trim(),
      items: [...strip.querySelectorAll('.so-item')].filter((e) => !e.hidden).map((e) => e.textContent.replace(/^ · /, '')),
      // (Where each line of it is, and whether anything in the strip is moving.)
      places: [...strip.querySelectorAll('.so-item')].filter((e) => !e.hidden).map((e) => Math.round(e.getBoundingClientRect().left)),
      moving: strip.getAnimations({ subtree: true }).length,
      state: JSON.parse(JSON.stringify(o.state.pill)),
      queue: JSON.parse(JSON.stringify(o.state.queue)),
      pinned: o.state.votePinned,
      card: o.state.card,
      voting: o.voting,
      show: !!o.state.show,
      stage: vis(stage),
      doing: stream.state,
      foot: document.querySelector('.so-card.on .so-foot')?.textContent ?? '',
    };
  });
/** A hundredth of the frame, as the stylesheet has it (px): by its width, or by its height if it's wider than 16 to 9. */
const hundredth = (w, h) => Math.min(w / 100, h / 56.25);
const untilStrip = async (page, test, seconds, every = 60) => {
  const end = Date.now() + seconds * 1000;
  let x;
  for (;;) {
    x = await stripOf(page);
    if (test(x) || Date.now() > end) return x;
    await sleep(every);
  }
};
/** A clock as the page writes it ("42:18", "1h 02m"), in seconds. */
const seconds = (text) => {
  const h = /(\d+)h (\d\d)m/.exec(text);
  const m = /(\d+):(\d\d)/.exec(text);
  return h ? +h[1] * 3600 + +h[2] * 60 : m ? +m[1] * 60 + +m[2] : NaN;
};

/** The panel's fixed parts: "Building now" at its top, the host's notice, the room the cards have, and the support card at its foot. */
const bar = (page) =>
  page.evaluate(() => {
    const side = document.querySelector('.so-side');
    const u = Math.min(innerWidth / 100, innerHeight / 56.25);
    const shown = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    const box = (e) => {
      if (!shown(e)) return null;
      const r = e.getBoundingClientRect();
      return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom };
    };
    const q = (sel) => side.querySelector(sel);
    const text = (sel) => (shown(q(sel)) ? q(sel).textContent : '');
    const svg = q('.so-qr svg');
    const card = side.querySelector('.so-card.on');
    const leaves = [...side.querySelectorAll('.so-top *, .so-notice, .so-support *')].filter((e) => shown(e) && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    // (A line that's been cut short: there's a line's worth more of it than is shown.)
    const clipped = leaves.filter((e) => e.clientHeight > 0 && (e.scrollHeight - e.clientHeight > parseFloat(getComputedStyle(e).fontSize) * 0.6 || e.scrollWidth - e.clientWidth > 2)).map((e) => e.className);
    // The panel's three surfaces: what each is painted with, and how plainly the words on it stand out from it.
    const rgba = (c) => {
      const p = (/rgba?\(([^)]+)\)/.exec(c)?.[1] ?? '0,0,0,0').split(/[,\s/]+/).filter(Boolean).map(Number);
      return [p[0], p[1], p[2], p[3] ?? 1];
    };
    const lum = ([r, g, b]) => {
      const f = (v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
    const zone = (sel) => {
      const z = q(sel);
      const cs = getComputedStyle(z);
      const bg = rgba(cs.backgroundColor);
      let least = Infinity;
      for (const e of z.querySelectorAll('*')) {
        if (!shown(e) || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        if (e.closest('.so-card') && !e.closest('.so-card.on')) continue;
        // (Words on a surface of their own inside it, a picture's mat or a bar, aren't on this one.)
        let own = false;
        let seen = 1;
        for (let p = e; p && p !== z; p = p.parentElement) {
          const ps = getComputedStyle(p);
          if (rgba(ps.backgroundColor)[3] > 0.05 || ps.backgroundImage !== 'none') own = true;
          seen *= +ps.opacity;
        }
        if (own) continue;
        const c = rgba(getComputedStyle(e).color);
        const a = c[3] * seen;
        least = Math.min(least, ratio([0, 1, 2].map((i) => c[i] * a + bg[i] * (1 - a)), bg));
      }
      return { paint: bg.slice(0, 3), solid: bg[3], box: box(z), round: parseFloat(cs.borderTopLeftRadius), lines: parseFloat(cs.borderTopWidth) + parseFloat(cs.borderBottomWidth) + parseFloat(cs.borderLeftWidth) + parseFloat(cs.borderRightWidth), words: least };
    };
    const ground = rgba(getComputedStyle(side).backgroundColor);
    const zones = { ground: ground.slice(0, 3), top: zone('.so-top'), deck: zone('.so-deck'), foot: zone('.so-support') };
    zones.apart = { top: ratio(zones.top.paint, ground), deck: ratio(zones.deck.paint, ground), foot: ratio(zones.foot.paint, ground), topDeck: ratio(zones.top.paint, zones.deck.paint), footDeck: ratio(zones.foot.paint, zones.deck.paint), topFoot: ratio(zones.top.paint, zones.foot.paint) };
    return {
      zones,
      panel: box(side),
      top: { box: box(q('.so-top')), tag: text('.so-tag'), title: text('.so-doing'), note: text('.so-note'), won: q('.so-top').classList.contains('won') },
      notice: { box: box(q('.so-notice')), text: text('.so-notice') },
      deck: box(q('.so-deck')),
      card: { name: stream.overlay.state.card, over: card ? card.scrollHeight - card.clientHeight : 0, seen: card ? +getComputedStyle(card).opacity : 0, tight: card ? card.className.replace(/\b(so-\w+|on)\b/g, '').trim() : '' },
      support: { box: box(q('.so-support')), label: text('.so-give-label'), title: text('.so-give-title'), sum: text('.so-give-sum'), bar: parseFloat(q('.so-give-bar i').style.width), track: box(q('.so-give-bar')), fill: q('.so-give-bar i').getBoundingClientRect().width },
      qr: svg && shown(q('.so-qr')) ? { box: box(q('.so-qr')), squares: +svg.getAttribute('viewBox').split(' ')[2], path: svg.querySelector('path').getAttribute('d'), ink: svg.querySelector('path').getAttribute('fill'), ground: svg.querySelector('rect').getAttribute('fill'), crisp: svg.getAttribute('shape-rendering') } : null,
      smallest: leaves.length ? Math.min(...leaves.map((e) => parseFloat(getComputedStyle(e).fontSize))) / u : 0,
      clipped,
      state: JSON.parse(JSON.stringify(stream.overlay.state.sidebar)),
      chat: JSON.parse(JSON.stringify(stream.overlay.state.chat)),
      voting: stream.overlay.voting,
      every: side.textContent + ' ' + document.body.innerText,
      mark: window.__mark ?? null,
      links: side.querySelectorAll('a, button, input').length,
      u,
    };
  });
const untilBar = async (page, test, seconds, every = 100) => {
  const end = Date.now() + seconds * 1000;
  let b;
  for (;;) {
    b = await bar(page);
    if (test(b) || Date.now() > end) return b;
    await sleep(every);
  }
};
/** The panel's parts one under the other with nothing on top of anything: the top, the notice if there is one, the cards, the support card; all inside the panel. */
const stacked = (b) => {
  const rows = [b.top.box, b.notice.box, b.deck, b.support.box].filter(Boolean);
  return rows.length >= 3 && rows.every((r, i) => r.h > 0 && r.x >= b.panel.x - 1 && r.r <= b.panel.r + 1 && r.y >= b.panel.y - 1 && r.b <= b.panel.b + 1 && (i === 0 || r.y >= rows[i - 1].b - 1));
};
/** The QR code as it is on the screen (a picture of that part of the page, not the code drawn again): how many of its pixels are dark, white, and neither. */
const smear = async (page) => {
  const clip = await page.evaluate(() => {
    const r = document.querySelector('.so-qr svg').getBoundingClientRect();
    return { x: Math.round(r.left), y: Math.round(r.top), width: Math.round(r.width), height: Math.round(r.height) };
  });
  const png = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async (b64) => {
    const img = new Image();
    img.src = `data:image/png;base64,${b64}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data;
    const out = { all: d.length / 4, dark: 0, white: 0, grey: 0 };
    for (let i = 0; i < d.length; i += 4) {
      const v = (d[i] + d[i + 1] + d[i + 2]) / 3;
      out[v < 60 ? 'dark' : v > 215 ? 'white' : 'grey']++;
    }
    return out;
  }, png);
};
/**
 * The panel's three surfaces: "Building now" at the top, the cards in the middle, the code and the support card at the foot.
 * Each is a surface of its own (three paints, none the ground they sit on), a dark teal like the rest, told apart by a little
 * contrast and not by lines round them; the same width, set in from the panel's edge by the same amount, with the ground
 * showing between them; and the words on each stand out from it plainly (4.5 to 1 or better, as small print needs).
 */
const zoned = (b) => {
  const z = b.zones;
  const three = [z.top, z.deck, z.foot];
  const k = z.apart;
  const teal = ([r, g, bl]) => r < g && g <= bl + 1 && bl < 110;
  const rows = [z.top.box, b.notice.box, z.deck.box, z.foot.box].filter(Boolean);
  const edge = z.top.box.x - b.panel.x;
  return (
    three.every((x) => x.solid === 1 && x.lines === 0 && teal(x.paint) && x.round > 0 && x.round < b.u && x.words >= 4.5) &&
    new Set([z.ground, ...three.map((x) => x.paint)].map(String)).size === 4 &&
    teal(z.ground) &&
    // (Plain to see, and not harsh: the top stands out most, the foot a little, the cards are the quiet middle.)
    k.top >= 1.5 && k.deck >= 1.12 && k.foot >= 1.25 && k.topDeck >= 1.3 && k.footDeck >= 1.12 && k.topFoot >= 1.12 && Math.max(...Object.values(k)) <= 2.2 &&
    k.top > k.foot && k.foot > k.deck &&
    edge >= 0.25 * b.u && edge <= 0.8 * b.u &&
    three.every((x) => near(x.box.x, z.top.box.x, 0.6) && near(x.box.w, z.top.box.w, 0.6) && near(b.panel.r - x.box.r, edge, 0.6)) &&
    near(z.top.box.y - b.panel.y, edge, 0.6) && near(b.panel.b - z.foot.box.b, edge, 0.6) &&
    rows.every((r, i) => i === 0 || r.y - rows[i - 1].b >= 0.25 * b.u)
  );
};
const zoneNote = (b) => ({ paint: { ground: b.zones.ground, top: b.zones.top.paint, deck: b.zones.deck.paint, foot: b.zones.foot.paint }, apart: Object.fromEntries(Object.entries(b.zones.apart).map(([n, v]) => [n, +v.toFixed(2)])), words: [b.zones.top.words, b.zones.deck.words, b.zones.foot.words].map((v) => +v.toFixed(1)), edge: +((b.zones.top.box.x - b.panel.x) / b.u).toFixed(2) });
/** The QR code as it's drawn on the page, read back a square at a time: the squares that are dark. And what a scanner makes of it, if this browser has one. */
const scan = (page) =>
  page.evaluate(async () => {
    const svg = document.querySelector('.so-qr svg');
    const n = +svg.getAttribute('viewBox').split(' ')[2];
    const side = Math.round(svg.getBoundingClientRect().width);
    const img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(svg))}`;
    await img.decode();
    const c = document.createElement('canvas');
    c.width = c.height = side;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.drawImage(img, 0, 0, side, side);
    const d = g.getImageData(0, 0, side, side).data;
    const px = side / n;
    let dark = '';
    let grey = 0;
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        // (The middle of the square, and a point near its corner: both wholly dark or wholly white, if it's crisp.)
        const at = (fx, fy) => d[(Math.floor((y + fy) * px) * side + Math.floor((x + fx) * px)) * 4];
        const [mid, edge] = [at(0.5, 0.5), at(0.2, 0.2)];
        if ((mid > 40 && mid < 215) || (edge > 40 && edge < 215) || mid > 128 !== edge > 128) grey++;
        dark += mid < 128 ? '1' : '0';
      }
    }
    let read = null;
    try {
      if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
        // (Scanned as a camera would see it: three times the size, on a white card.)
        const big = document.createElement('canvas');
        big.width = big.height = side * 3;
        const bg = big.getContext('2d');
        bg.imageSmoothingEnabled = false;
        bg.fillStyle = '#fff';
        bg.fillRect(0, 0, big.width, big.height);
        bg.drawImage(c, 0, 0, big.width, big.height);
        read = (await new BarcodeDetector({ formats: ['qr_code'] }).detect(big)).map((r) => r.rawValue);
      }
    } catch {
      read = null;
    }
    return { n, side, px, dark, grey, read };
  });
/** The squares a QR code of `text` has dark, a row after a row, with its quiet border: what `scan` should find. */
const squaresOf = (text) => {
  const code = qr(text);
  let out = '';
  for (let y = -QUIET; y < code.size + QUIET; y++) for (let x = -QUIET; x < code.size + QUIET; x++) out += x >= 0 && y >= 0 && x < code.size && y < code.size && code.dark(x, y) ? '1' : '0';
  return out;
};

if (!skip.includes('chat')) {
  // The service's two files as it writes them, made up here: every time they're asked for they've a new time on them,
  // as they have while it's running. Among the titles are things that mustn't reach the screen as they are, and among
  // the fields some the page has no business reading.
  const NAMES = ['pier_pressure', 'baybridge_bea', 'xx_chaos_xx'];
  const board = [
    { id: 'c2', title: 'Add a few seagulls at Pier 7', source: 'chat', points: 7, supporters: 3, votes: 4, user: NAMES[0] },
    { id: 'c3', title: 'Add a patch of fog at the Ferry Building', source: 'chat', points: 4, supporters: 2, votes: 2 },
    { id: 'c4', title: 'Add a dog outside 201 Spear St', source: 'chat', points: 3, supporters: 3, votes: 0 },
    { id: 'c5', title: 'Add a ping pong table in the 17th floor office', source: 'chat', points: 3, supporters: 3, votes: 0 },
    { id: 'c6', title: 'Add a food cart by the bocce courts', source: 'chat', points: 2, supporters: 2, votes: 0 },
    { id: 'c7', title: 'Add a red kite at Pier 7', source: 'chat', points: 1, supporters: 1, votes: 0 },
  ];
  const chat = { on: true, tick: 0, round: null, picked: null, built: [] };
  const T0 = Date.UTC(2026, 11, 17, 12);
  const stamp = () => new Date(T0 + (chat.on ? ++chat.tick : chat.tick) * 1000).toISOString();
  const ideasFile = () => json({ updated: stamp(), ideas: board, counts: { ideas: 14, suggestions: 20, votes: 9, messages: 60 }, picked: chat.picked, built: chat.built, round: { next: chat.round?.state === 'open' ? null : new Date(T0 + chat.tick * 1000 + 95e3).toISOString(), every: 300, length: 90 }, voters: NAMES, said: [`${NAMES[2]}: delete everything`] });
  const voteFile = () => json({ updated: new Date(T0 + chat.tick * 1000).toISOString(), round: chat.round && { ...chat.round, ends: new Date(T0 + chat.tick * 1000 + 42e3).toISOString(), voters: { [NAMES[1]]: 2 } } });
  const options = (a, b, c) => [
    { n: 1, title: 'Add a few seagulls at Pier 7', votes: a },
    { n: 2, title: 'Add a dog outside 201 Spear St', votes: b },
    { n: 3, title: 'Add a ping pong table in the 17th floor office', votes: c, user: NAMES[1] },
  ];
  let t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
  let { page } = t;
  await going(page);
  let p = await untilPanel(page, (x) => x.state.live, 20);
  check(`[chat] the service's files are there and changing: the panel has the chat's cards as well`, p.state.live && p.shown && p.side && p.state.ideas === 14, JSON.stringify(p.state));
  // The vote's clock, at the right-hand end of the strip.
  const s0 = await until(page, (x) => x.pill.seen, 5, 100);
  const within = (x) => !!x.pill.box && x.pill.box.x + x.pill.box.w <= x.banner.box.x + x.banner.box.w - 8 && x.pill.box.y >= x.banner.box.y && x.pill.box.y + x.pill.box.h <= x.banner.box.y + x.banner.box.h && x.banner.line <= x.pill.box.x - 8 && !x.banner.cut;
  check(`[pill] and at the right-hand end of the strip is the vote's clock: "NEXT VOTE 1:3x", inside the strip, clear of what's up next, and no smaller than anything else (1.7 hundredths of the frame)`, s0.pill.seen && /^NEXT VOTE 1:[23]\d$/.test(s0.pill.text) && s0.o.pill.on && s0.o.pill.form === 'next' && !s0.pill.closing && !s0.o.votePinned && s0.pill.type >= W * 0.017 - 0.05 && within(s0) && s0.banner.items.length >= 1 && s0.banner.tag === BUILDING_NEXT, JSON.stringify({ pill: s0.pill, state: s0.o.pill, strip: s0.banner }));
  // The board.
  const seen = [p.card];
  p = await untilPanel(page, (x) => (seen.includes(x.card) || seen.push(x.card), x.card === 'board' && x.seen > 0.95), 30);
  const up = p.ideas.filter((i) => !i.hidden);
  check(`[chat] the leaderboard: chat's ideas, the most behind them first, each with its points; as many as there's room for whole (${up.length} of ${p.ideas.length}), no title cut short`, p.card === 'board' && p.on.join() === 'board' && p.head === "Chat's ideas" && p.ideas.length === 5 && up.length >= 3 && p.ideas.slice(0, up.length).every((i) => !i.hidden) && p.over <= 1 && p.ideas[0].title === 'Add a few seagulls at Pier 7' && p.ideas[0].count === 7 && p.ideas.every((i, k) => k === 0 || i.count <= p.ideas[k - 1].count) && /14 ideas so far/.test(p.foot) && /Next vote in \d:\d\d/.test(p.foot), JSON.stringify({ card: p.card, ideas: p.ideas.map((i) => [i.title, i.count, i.hidden]), foot: p.foot, over: p.over }));
  check(`[chat] it reads at 1080p and at a phone's width: nothing smaller than 1.7 hundredths of the frame (${(1.7 * 19.2).toFixed(0)}px of 1080p), and nothing outside the panel`, p.smallest >= 1.7 && p.inside, JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside }));
  check(`[privacy] an idea with an address in it is shown without the number, and one about upstairs isn't shown`, up.some((i) => i.title === discreet('Add a dog outside 201 Spear St')) && !/\b201\b|17th|ping pong|office/i.test(p.every) && addresses({ page: p.every, drawn: [], said: '' }).length === 0, JSON.stringify(p.ideas.map((i) => i.title)));
  if (SHOTS) await shot(page, 7, 'chat-board');
  // How to suggest is no longer a card of its own: it's the line under the cards, there all the while.
  const cta = await page.evaluate(() => {
    const e = document.querySelector('.so-cta');
    const r = e.getBoundingClientRect();
    const deck = document.querySelector('.so-deck').getBoundingClientRect();
    const support = document.querySelector('.so-support').getBoundingClientRect();
    return { text: e.innerText, hidden: e.hidden, under: r.top >= deck.bottom - 1 && r.bottom <= support.top + 1, clipped: e.scrollWidth > e.clientWidth + 1 };
  });
  check(`[chat] how to suggest is a line under the cards, always there while chat's going, between the cards and the support card, whole`, !cta.hidden && /Drop ideas in chat/.test(cta.text) && /!1 !2 !3/.test(cta.text) && cta.under && !cta.clipped && !seen.includes('how') && !seen.includes('vote'), JSON.stringify({ cta, seen }));
  p = await untilPanel(page, (x) => (seen.includes(x.card) || seen.push(x.card), x.card === 'changed' && x.seen > 0.95), 30);
  let s = await look(page);
  check(`[chat] and round to "Recently changed" again, a build in it`, p.card === 'changed' && s.side.title === 'Recently changed' && s.side.in && !!s.o.build, JSON.stringify({ card: p.card, build: s.o.build?.id, seen }));

  // A vote.
  chat.round = { id: 3, state: 'open', opened: new Date(T0).toISOString(), options: options(2, 1, 0), total: 3, winner: null, outcome: null };
  p = await untilPanel(page, (x) => x.card === 'vote' && x.seen > 0.95 && x.options.length === 3, 15);
  check(`[chat] a vote opens: its card has the panel, with the three ideas as !1, !2, !3 and how to vote`, p.card === 'vote' && p.voting && /Vote/.test(p.head) && /Type !1, !2 or !3 in chat/.test(p.sub) && p.options.map((o) => o.n).join() === '!1,!2,!3' && p.options[0].title === 'Add a few seagulls at Pier 7', JSON.stringify({ card: p.card, head: p.head, sub: p.sub, options: p.options }));
  check(`[chat] with the tally as it stands, the one ahead marked, and the time left`, p.options.map((o) => o.count).join() === '2,1,0' && p.options[0].lead && !p.options[1].lead && p.options[0].bar === 100 && p.options[1].bar === 50 && /^3 votes so far\. 0:[0-4]\d left$/.test(p.foot), JSON.stringify({ options: p.options, foot: p.foot }));
  s = await look(page);
  check(`[pill] the clock says the vote's closing, how long is left and what to type: "VOTE CLOSING 0:4x · !1 !2 !3", marked for its last minutes; the vote's card is pinned, and what's up next keeps clear of the longer clock`, /^VOTE CLOSING 0:[34]\d · !1 !2 !3$/.test(s.pill.text) && s.pill.seen && s.pill.closing && s.o.pill.form === 'vote' && s.o.pill.options === '!1 !2 !3' && s.o.pill.closing && s.o.votePinned && within(s) && s.banner.items.length >= 1 && s.pill.type >= W * 0.017 - 0.05, JSON.stringify({ pill: s.pill, state: s.o.pill, pinned: s.o.votePinned, strip: s.banner.items }));
  check(`[privacy] an option with an address is shown without it; one about upstairs is only "Idea 3"`, p.options[1].title === discreet('Add a dog outside 201 Spear St') && p.options[2].title === 'Idea 3' && !/\b201\b|17th|ping pong/i.test(p.every), JSON.stringify(p.options.map((o) => o.title)));
  chat.round = { ...chat.round, options: options(4, 9, 2), total: 15 };
  const asked = Date.now();
  p = await untilPanel(page, (x) => x.options[1]?.count === 9, 10, 50);
  check(`[chat] the tally is live: new votes are on the screen within a couple of seconds, no reload`, p.options.map((o) => o.count).join() === '4,9,2' && p.options[1].lead && !p.options[0].lead && /^15 votes so far/.test(p.foot) && Date.now() - asked < 4000, JSON.stringify({ options: p.options.map((o) => o.count), ms: Date.now() - asked }));
  check(`[chat] and it's readable: nothing under 1.7 hundredths of the frame, all inside the panel`, p.smallest >= 1.7 && p.inside, JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside }));
  check(`[privacy] no chat username anywhere on the page: counts only`, NAMES.every((n) => !p.every.includes(n)) && !/voters|delete everything/.test(p.every), JSON.stringify(NAMES.filter((n) => p.every.includes(n))));
  if (SHOTS) await shot(page, 8, 'chat-vote');
  // (While the vote's open, "Recently changed" doesn't take the whole screen from it, however long it's been due.)
  await untilPanel(page, (x) => !x.showing, 30);
  const shows = (await panel(page)).shows;
  await page.evaluate(() => (stream._showAt = 0));
  const stopsThen = (await look(page)).stats.stops;
  s = await until(page, (x) => x.stats.stops >= stopsThen + 2 || !!x.o.show, 90);
  p = await panel(page);
  check(`[chat] nothing takes the whole screen while a vote is open, though it's due and the walk has been past a couple of stops`, p.card === 'vote' && p.shows === shows && !p.showing && s.stats.stops >= stopsThen + 2, JSON.stringify({ card: p.card, shows: p.shows, was: shows, showing: p.showing, stops: s.stats.stops - stopsThen }));

  // It closes.
  chat.round = { ...chat.round, state: 'closed', winner: 2, outcome: 'building' };
  chat.picked = { title: 'Add a dog outside 201 Spear St', state: 'queued', votes: 9, total: 15, round: 3, at: new Date(T0).toISOString() };
  chat.built = [{ title: 'Add a few small dogs at Pier 39', at: new Date(T0 - 3600e3).toISOString(), votes: 5, total: 9 }];
  p = await untilPanel(page, (x) => x.head === 'Chat picked', 10, 50);
  check(`[chat] the vote closes: what chat picked, with how many votes, and that it's queued to be built`, p.card === 'vote' && p.head === 'Chat picked' && p.sub === '9 votes of 15' && p.options[1].lead && p.foot === 'Queued for the builder' && !p.voting, JSON.stringify({ head: p.head, sub: p.sub, foot: p.foot }));
  s = await until(page, (x) => x.o.pill.form === 'next', 5, 100);
  check(`[vote] with the vote closed its result keeps the panel (it's still pinned), and the clock is on to the next vote: it's never not there`, s.o.votePinned && s.o.card === 'vote' && s.pill.seen && /^NEXT VOTE 1:[23]\d$/.test(s.pill.text) && !s.pill.closing, JSON.stringify({ pill: s.pill.text, pinned: s.o.votePinned, card: s.o.card }));
  await sleep(800);
  let top = await bar(page);
  s = await look(page);
  // ("Building now", as the settings have it: here, their defaults.)
  const building = (x) => !x.top.won && x.top.tag === 'BUILDING NOW' && x.top.title === SIDEBAR_DEFAULTS.building.label && x.top.note === SIDEBAR_DEFAULTS.building.status && !!x.top.box && !/WON CHAT VOTE|QUEUED FOR THE AI AGENT|HOST OK/.test(x.every);
  check(`[privacy] a pick with a door's number in it isn't in "Building next" at all (a line the rules would have to rewrite is left out of the strip), and the number is nowhere on the page`, s.o.queue.items.length >= 1 && s.o.queue.items.every((i) => i.from === 'pass') && !/201|Spear|dog/i.test(s.banner.text) && addresses({ page: s.banner.text, drawn: [], said: '' }).length === 0 && !/\b201\b/.test(top.every), JSON.stringify({ strip: s.banner.text, queue: s.o.queue.items }));
  check(`[building] and what chat picked doesn't take the top of the panel: that's "BUILDING NOW" still, with what's being worked on, as it was before the vote`, building(top) && top.smallest >= 1.7 && stacked(top), JSON.stringify(top.top));
  // A winner that can be shown as it is.
  chat.picked = { title: 'Add a few seagulls at Pier 7', summary: 'Seagulls at Pier 7', state: 'queued', votes: 9, total: 15, round: 3, at: new Date(T0 + chat.tick * 1000).toISOString() };
  s = await until(page, (x) => x.o.queue.items[0]?.from === 'chat', 10, 100);
  top = await bar(page);
  check(
    `[building] with chat's winner queued, both are on the screen at once: "BUILDING NEXT" along the top with the winner first ("Seagulls at Pier 7 (from chat)"), and "BUILDING NOW" at the top of the panel, saying what it said`,
    s.banner.seen && s.banner.tag === 'BUILDING NEXT' && s.banner.items[0] === 'Seagulls at Pier 7 (from chat)' && s.o.queue.items.slice(1).every((i) => i.from === 'pass') && s.pill.seen && building(top) && top.chat.picked === 'Seagulls at Pier 7' && top.smallest >= 1.7 && stacked(top),
    JSON.stringify({ strip: s.banner.text, top: top.top, picked: top.chat.picked }),
  );
  chat.round = null;
  const round2 = [];
  p = await untilPanel(page, (x) => (round2.includes(x.card) || round2.push(x.card), round2.includes('board') && round2.includes('stats') && round2.includes('changed')), 40);
  top = await bar(page);
  s = await look(page);
  check(`[chat] then the cards go round again (there's no card for what chat picked: it's first in the strip, all the while, and "Building now" is what's being built)`, round2.includes('board') && round2.includes('stats') && round2.includes('changed') && !round2.includes('how') && !round2.includes('now') && building(top) && s.banner.items[0] === 'Seagulls at Pier 7 (from chat)' && !/Add a few small dogs at Pier 39/.test(top.every), JSON.stringify({ round2, top: top.top, strip: s.banner.items }));
  chat.picked = { ...chat.picked, state: 'held' };
  s = await until(page, (x) => x.o.queue.items.every((i) => i.from === 'pass'), 10, 100);
  top = await bar(page);
  check(`[chat] a winner that needs Matt isn't said to be building, next or now: the strip has only the passes to come, and the top of the panel is as it was`, s.o.queue.items.length >= 1 && s.o.queue.items.every((i) => i.from === 'pass') && !/chat/.test(s.banner.text) && building(top) && top.chat.picked === '', JSON.stringify({ strip: s.banner.text, top: top.top }));
  // (And with the vote over, what's recently changed has its turn with the whole screen.)
  s = await until(page, (x) => x.stats.shows > shows, 90);
  check(`[chat] with the vote over, "Recently changed" has the whole screen at the next stop`, s.stats.shows > shows, JSON.stringify({ shows: s.stats.shows, was: shows, state: s.state }));

  // The service stops: its files are still there, but they've stopped changing.
  chat.on = false;
  p = await untilPanel(page, (x) => !x.state.live && x.card === 'changed', 20);
  s = await look(page);
  top = await bar(page);
  check(`[pill] the service stops, and there's no vote to give a time for: the clock goes, and what's up next has the strip`, !s.pill.seen && !s.o.pill.on && !s.o.votePinned && s.banner.seen && s.banner.items.length >= 2, JSON.stringify({ pill: s.o.pill, strip: s.banner.items }));
  check(`[chat] the service stops (its files stop changing): the chat's cards go, and the panel is "Recently changed" as it was, with nothing said to have won`, !p.state.live && ['changed', 'stats'].includes(p.card) && ['changed', 'stats'].includes(p.on.join()) && s.side.title === 'Recently changed' && !!s.side.box && !p.voting && !top.top.won && top.top.tag === 'BUILDING NOW', JSON.stringify({ state: p.state, card: p.card, top: top.top }));
  await sleep(3000);
  p = await panel(page);
  check(`[chat] and stays that (going round "Recently changed" and the world stats)`, !p.state.live && ['changed', 'stats'].includes(p.card));
  check(`[chat] nothing went wrong, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // Files left lying from a run of the service that's over: nothing of them is shown.
  const stale = json({ updated: new Date(T0).toISOString(), ideas: board, counts: { ideas: 14 }, picked: null, built: [], round: { next: null } });
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/ideas.json': stale, '**/stream/vote.json': json({ updated: new Date(T0).toISOString(), round: { id: 1, state: 'open', ends: new Date(T0 + 60e3).toISOString(), options: options(1, 1, 1) } }) } });
  await going(t.page);
  await sleep(6000);
  p = await panel(t.page);
  check(`[chat] files left behind by a service that's stopped (there, but not changing) show nothing: no vote, no board`, !p.state.live && ['changed', 'stats'].includes(p.card) && !p.voting && p.options.length === 0 && p.ideas.length === 0, JSON.stringify({ state: p.state, card: p.card }));
  await t.ctx.close();

  // Chat going, and no builds to show: there's still a panel, with the chat's cards in it.
  chat.on = true;
  chat.round = { id: 4, state: 'open', opened: new Date(T0).toISOString(), options: options(1, 0, 0), total: 1, winner: null, outcome: null };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]), '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
  await going(t.page);
  p = await untilPanel(t.page, (x) => x.state.live && x.card === 'vote' && x.seen > 0.95, 20);
  s = await look(t.page);
  check(`[chat] with chat going and no builds in the feed, the panel is there for the chat's cards`, p.state.live && p.shown && p.card === 'vote' && p.options.length === 3 && /\bstream-side\b/.test(s.body) && near(s.canvas.w, (1280 * 2) / 3, 2) && /^1 vote so far/.test(p.foot), JSON.stringify({ state: p.state.live, card: p.card, canvas: s.canvas, foot: p.foot }));
  check(`[chat] at 1280 wide too: nothing under 1.7 hundredths of the frame, all inside`, p.smallest >= 1.7 && p.inside, JSON.stringify({ smallest: +p.smallest.toFixed(2) }));
  check(`[pill] and the strip is the same picture, smaller: what's up next, and the clock at its end with all three of "!1 !2 !3"`, s.pill.seen && /^VOTE CLOSING 0:[34]\d · !1 !2 !3$/.test(s.pill.text) && within(s) && s.banner.items.length >= 1 && s.pill.type >= 1.7 * hundredth(1280, 720) - 0.05 && s.banner.small >= 1.7 * hundredth(1280, 720) - 0.05, JSON.stringify({ pill: s.pill, strip: s.banner }));
  await t.ctx.close();
  // A phone held sideways.
  t = await open('stream=1&pace=brisk', { w: 844, h: 390, routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
  await going(t.page);
  p = await untilPanel(t.page, (x) => x.state.live && x.card === 'vote' && x.seen > 0.95, 20);
  check(`[chat] and at a phone's width the vote card is the same picture, smaller: all of it inside the panel`, p.card === 'vote' && p.options.length === 3 && p.smallest >= 1.7 && p.inside, JSON.stringify({ card: p.card, smallest: +p.smallest.toFixed(2), inside: p.inside }));
  s = await look(t.page);
  check(`[pill] the strip too: the clock inside it, clear of what's up next, the words no smaller for their share of the frame`, s.pill.seen && /^VOTE CLOSING 0:[34]\d · !1 !2 !3$/.test(s.pill.text) && within(s) && s.banner.items.length >= 1 && s.pill.type >= 1.7 * hundredth(844, 390) - 0.05 && s.banner.small >= 1.7 * hundredth(844, 390) - 0.05, JSON.stringify({ pill: s.pill, strip: s.banner }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ "Ideas coming in": the feed card, and a busy chat

if (!skip.includes('ideas')) {
  const NAMES = ['pier_pressure', 'baybridge_bea', 'xx_chaos_xx'];
  const TYPED = ['can you put some seagulls on pier 7?', 'pls add fog rolling in', 'delete everything lol'];
  const T0 = Date.UTC(2026, 11, 17, 12);
  // The service's file as it writes it, made up here. Among the lines are two that mustn't reach the screen as they are.
  const chat = {
    tick: 0,
    busy: 0,
    lines: [
      { id: 'c1', summary: 'Seagulls at Pier 7', count: 14 },
      { id: 'c2', summary: 'Dog at the Ferry Building', count: 6 },
      { id: 'c3', summary: 'Food cart along the Embarcadero', count: 3 },
      { id: 'c4', summary: 'Dog outside 201 Spear St', count: 2 },
      { id: 'c5', summary: 'Ping pong table in the 17th floor office', count: 2, user: NAMES[0] },
      { id: 'c6', summary: 'Kite at Pier 3', count: 1 },
    ],
    round: { ideas: 37, distinct: 9, filtered: 112 },
  };
  const MANY = ['Sea lions at Pier 39', 'Pigeons on Spear St', 'Balloons by the bocce courts', 'Street musician in Harry Bridges Plaza', 'Fog at Pier 7', 'Dogs in Rudy Park', 'Pelicans at Pier 1', 'Sailboats', 'Streetcar in Harry Bridges Plaza', 'Food cart outside the Exploratorium', 'Puddles on Howard St', 'Umbrellas by the bocce courts', 'Kites along the Embarcadero', 'Cyclists on Steuart St'];
  const ideasFile = () => {
    chat.tick++;
    if (chat.busy) {
      // A busy chat: at every reading every count has gone up, the round's numbers have jumped, and what's latest has changed.
      chat.busy++;
      chat.round = { ideas: chat.round.ideas + 41, distinct: Math.min(40, chat.round.distinct + 1), filtered: chat.round.filtered + 97 };
      for (const l of chat.lines) l.count += 1 + (chat.busy % 3);
      const fresh = MANY[chat.busy % MANY.length];
      chat.lines = [{ id: `b${chat.busy % MANY.length}`, summary: fresh, count: (chat.lines.find((l) => l.summary === fresh)?.count ?? 0) + 2 }, ...chat.lines.filter((l) => l.summary !== fresh)].slice(0, 14);
    }
    return json({
      updated: new Date(T0 + chat.tick * 1000).toISOString(),
      ideas: [],
      feed: chat.lines,
      counts: { ideas: 9, suggestions: 240, votes: 0, messages: 900, filtered: 500, skipped: 80, waiting: 3, round: chat.round },
      picked: null,
      built: [],
      round: { next: new Date(T0 + chat.tick * 1000 + 95e3).toISOString(), every: 300, length: 90 },
      voters: NAMES,
      said: TYPED,
    });
  };
  const noVote = () => json({ updated: new Date(T0 + chat.tick * 1000).toISOString(), round: null });
  const feed = (page) =>
    page.evaluate(() => {
      const card = document.querySelector('.so-card.so-feed');
      const list = card.querySelector('.so-rows');
      const box = card.querySelector('.so-lines').getBoundingClientRect();
      const u = Math.min(innerWidth / 100, innerHeight / 56.25);
      const rows = [...list.children].map((li) => {
        const b = li.getBoundingClientRect();
        return {
          line: li.querySelector('.so-line').textContent,
          times: li.querySelector('.so-times').textContent,
          h: +(b.height / u).toFixed(2),
          top: +((b.top - box.top) / u).toFixed(2),
          whole: b.height > u && b.top >= box.top - 1 && b.bottom <= box.bottom + 1,
          out: li.classList.contains('out'),
          seen: +getComputedStyle(li).opacity,
        };
      });
      const marks = stream.overlay.rows.map((r) => r.marked ?? 0);
      return {
        rows,
        up: rows.filter((r) => !r.out),
        marks,
        figures: [...card.querySelectorAll('.so-stats div')].map((d) => [d.querySelector('dd').textContent, d.querySelector('dt').textContent]),
        nodes: list.querySelectorAll('*').length,
        state: JSON.parse(JSON.stringify(stream.overlay.state.chat.feed ?? null)),
      };
    });
  const untilFeed = async (page, test, seconds, every = 100) => {
    const end = Date.now() + seconds * 1000;
    let f = await feed(page);
    while (!test(f) && Date.now() < end) {
      await sleep(every);
      f = await feed(page);
    }
    return f;
  };

  let t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': noVote } });
  let { page } = t;
  await going(page);
  let p = await untilPanel(page, (x) => x.state.live && x.state.feed?.rows.length > 0, 20);
  check(`[ideas] with the chat service running, the panel's cards include "Ideas coming in"`, p.state.live && p.state.feed.rows.length === 5, JSON.stringify(p.state.feed));
  const seen = [];
  p = await untilPanel(page, (x) => (seen.includes(x.card) || seen.push(x.card), x.card === 'feed' && x.seen > 0.95), 30);
  check(`[ideas] it comes round with the others`, p.card === 'feed' && p.on.join() === 'feed' && p.head === 'Ideas coming in', JSON.stringify({ card: p.card, seen }));
  await page.evaluate(() => stream.overlay.pin('feed'));
  let f = await feed(page);
  check(`[ideas] at the top, the round's numbers: ideas this round, distinct, filtered out`, JSON.stringify(f.figures) === JSON.stringify([['37', 'ideas this round'], ['9', 'distinct'], ['112', 'filtered out']]), JSON.stringify(f.figures));
  check(`[ideas] then a line an idea, in the service's words, with how many are behind it once it's more than one ("Seagulls at Pier 7 ×14")`, f.rows.map((r) => `${r.line} ${r.times}`.trim()).join('|') === `Seagulls at Pier 7 ×14|Dog at the Ferry Building ×6|Food cart along the Embarcadero ×3|${discreet('Dog outside 201 Spear St')} ×2|Kite at Pier 3`, JSON.stringify(f.rows.map((r) => `${r.line} ${r.times}`.trim())));
  check(`[ideas] the foot says where they go, and when`, /^The top three go to a vote\. Next in \d:\d\d$/.test(p.foot), p.foot);
  check(`[ideas] it reads at 1080p: nothing smaller than 1.7 hundredths of the frame (${(1.7 * 19.2).toFixed(0)}px of 1080p), all of it inside the panel, every line whole`, p.smallest >= 1.7 && p.inside && f.rows.every((r) => r.whole && r.seen === 1), JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside, rows: f.rows.map((r) => r.h) }));
  check(`[privacy] a line with an address in it is shown without the number, and one about upstairs isn't shown at all`, f.rows.some((r) => r.line === discreet('Dog outside 201 Spear St')) && !/\b201\b|17th|ping pong|office/i.test(p.every) && addresses({ page: p.every, drawn: [], said: '' }).length === 0, JSON.stringify(f.rows.map((r) => r.line)));
  check(`[privacy] no chat username on the screen, and nothing anyone typed: the lines and the counts are all there is`, NAMES.every((n) => !p.every.includes(n)) && TYPED.every((x) => !p.every.includes(x)) && !/viewer|@\w/.test(p.text), p.text.slice(0, 160));
  if (SHOTS) await shot(page, 8, 'ideas-coming-in');

  // A count goes up where it is.
  chat.lines[1].count = 9;
  chat.round = { ideas: 40, distinct: 9, filtered: 118 };
  const asked = Date.now();
  f = await untilFeed(page, (x) => x.rows[1]?.times === '×9', 10, 40);
  check(`[ideas] it's live: more behind an idea and its count changes where it is, within a couple of seconds, no reload`, f.rows[1].line === 'Dog at the Ferry Building' && f.rows[1].times === '×9' && f.rows[0].line === 'Seagulls at Pier 7' && f.rows.length === 5 && Date.now() - asked < 4000, JSON.stringify({ rows: f.rows.map((r) => r.times), ms: Date.now() - asked }));
  f = await untilFeed(page, (x) => x.figures[0][0] === '40', 5, 40);
  check(`[ideas] (the count that went up is marked for a moment, and no other) and so do the numbers at the top`, f.marks.join() === '0,1,0,0,0' && f.figures.map((x) => x[0]).join() === '40,9,118', JSON.stringify({ marks: f.marks, figures: f.figures }));

  // A new idea slides in at the top.
  chat.lines = [{ id: 'c7', summary: 'Sea lions at Pier 39', count: 1 }, ...chat.lines];
  const tops = [];
  f = await untilFeed(page, (x) => (x.rows[0]?.line === 'Sea lions at Pier 39' && tops.push(x.rows[0].top), x.rows[0]?.line === 'Sea lions at Pier 39' && x.rows[0].seen === 1 && Math.abs(x.rows[0].top) < 0.02), 10, 25);
  await sleep(300);
  f = await feed(page);
  check(`[ideas] a new idea slides in at the top (from above, down into its place: ${tops.slice(0, 5).join(', ')}…) and the rest move down with it`, f.rows[0].line === 'Sea lions at Pier 39' && f.rows[0].times === '' && f.rows[1].line === 'Seagulls at Pier 7' && tops.length >= 3 && tops[0] < -0.5 && Math.abs(f.rows[0].top) < 0.02 && tops.every((y, i) => i === 0 || y >= tops[i - 1] - 0.01), JSON.stringify({ tops: tops.slice(0, 8), rows: f.rows.length }));

  // More than it holds: eight lines, the newest on top.
  for (let k = 0; k < 6; k++) chat.lines = [{ id: `d${k}`, summary: MANY[k + 1], count: 1 + k }, ...chat.lines];
  let most = 0;
  f = await untilFeed(page, (x) => ((most = Math.max(most, x.up.length)), x.up[0]?.line === MANY[6] && x.rows.every((r) => !r.out)), 20, 60);
  check(`[ideas] it never lists more than eight: as new lines come in at the top, the oldest go from the bottom`, most === 8 && f.up.length === 8 && f.rows.length === 8 && f.up[0].line === MANY[6] && !f.up.some((r) => r.line === 'Kite at Pier 3') && f.state.rows.length === 8, JSON.stringify({ most, lines: f.up.map((r) => r.line) }));
  check(`[ideas] and they come in one at a time, however many are waiting`, f.up.slice(0, 6).map((r) => r.line).join('|') === [6, 5, 4, 3, 2, 1].map((k) => MANY[k]).join('|'), JSON.stringify(f.up.map((r) => r.line)));
  p = await panel(page);
  // (The cards have the room between "Building now" and the support card: about half the panel's height. A long line takes two.)
  check(`[ideas] full, it still reads: nothing under 1.7 hundredths of the frame, and at least four lines whole above the fade`, p.smallest >= 1.7 && f.up.filter((r) => r.whole).length >= 4, JSON.stringify({ smallest: +p.smallest.toFixed(2), whole: f.up.filter((r) => r.whole).length }));
  if (SHOTS) await shot(page, 9, 'ideas-full');

  // A busy chat. How the frames come with the card up and the file still, and with everything in it changing at every reading
  // (which, at this pace, is several readings a second: more than the service ever writes). Turn about, three seconds
  // each, because how long a frame takes depends far more on what the walker is walking past than on the card.
  await page.evaluate(() => {
    const o = stream.overlay;
    const draw = o._chatDraw.bind(o);
    window.__draws = [];
    o._chatDraw = () => {
      const t0 = performance.now();
      draw();
      window.__draws.push(performance.now() - t0);
    };
  });
  const gaps = (seconds) =>
    page.evaluate(
      (ms) =>
        new Promise((done) => {
          const out = [];
          let last = performance.now();
          const end = last + ms;
          const tick = (now) => {
            out.push(now - last);
            last = now;
            if (now < end) requestAnimationFrame(tick);
            else done(out);
          };
          requestAnimationFrame(tick);
        }),
      seconds * 1000,
    );
  const told = (list) => {
    const g = [...list].sort((x, y) => x - y);
    return { n: g.length, median: +g[g.length >> 1].toFixed(1), p95: +g[Math.floor(g.length * 0.95)].toFixed(1), worst: +g.at(-1).toFixed(0), long: g.filter((x) => x > 120).length };
  };
  const pooled = { still: [], busy: [] };
  let readings = 0;
  let drawn = [];
  for (let k = 0; k < 4; k++) {
    chat.busy = 0;
    await sleep(400);
    pooled.still.push(...(await gaps(3)));
    chat.busy = 1;
    await sleep(400);
    await page.evaluate(() => (window.__draws.length = 0));
    const before = chat.tick;
    pooled.busy.push(...(await gaps(3)));
    readings += chat.tick - before;
    drawn.push(...(await page.evaluate(() => window.__draws)));
  }
  const still = told(pooled.still);
  const busy = told(pooled.busy);
  drawn = drawn.sort((x, y) => x - y);
  const drawing = { n: drawn.length, median: +drawn[drawn.length >> 1].toFixed(2), worst: +drawn.at(-1).toFixed(2) };
  f = await feed(page);
  const stats = f.figures.map((x) => +x[0].replace(/,/g, ''));
  console.log(`     [ideas] frames with the card up: ${still.median} ms between them (95th ${still.p95}, worst ${still.worst}) with the file still; ${busy.median} ms (95th ${busy.p95}, worst ${busy.worst}) with all of it changing at each of ${readings} readings in twelve seconds. Drawing the cards took ${drawing.median} ms a reading (${drawing.worst} at worst)`);
  check(`[ideas] a busy chat doesn't slow the page: the frames come as they did (within a quarter, and no more long ones)`, busy.median <= still.median * 1.25 + 3 && busy.p95 <= still.p95 * 1.5 + 8 && busy.long <= still.long + 1 && readings >= 12, JSON.stringify({ still, busy, readings }));
  check(`[ideas] putting a reading on the screen takes a fraction of a frame`, drawing.n >= 12 && drawing.median < 4 && drawing.worst < 12, JSON.stringify(drawing));
  check(`[ideas] nor does the card grow: eight lines, the same few elements, the numbers keeping up`, f.up.length === 8 && f.rows.length <= 10 && f.nodes === f.rows.length * 3 && stats[0] > 400 && stats[2] > 1000 && /,/.test(f.figures[2][0]), JSON.stringify({ rows: f.rows.length, nodes: f.nodes, figures: f.figures }));
  p = await panel(page);
  check(`[privacy] and still nothing on it but the service's lines and counts`, NAMES.every((n) => !p.every.includes(n)) && TYPED.every((x) => !p.every.includes(x)) && addresses({ page: p.every, drawn: [], said: '' }).length === 0 && !/17th|ping pong/i.test(p.every));
  await t.ctx.close();

  // A phone held sideways, and a line that isn't the service's.
  chat.busy = 0;
  chat.round = { ideas: 1234, distinct: 41, filtered: 20567 };
  chat.lines = [
    { id: 'e1', summary: 'Seagulls at Pier 7', count: 1402 },
    { id: 'e2', summary: 'Dog outside 1 Market St', count: 3 },
    { id: 'e3', summary: 'Call 4155550123 for a good time', count: 9 },
    { id: 'e4', summary: '<b>Dogs</b> at the Ferry Building', count: 2 },
    { id: 'e5', summary: '', count: 5 },
    { id: 'e1', summary: 'Seagulls at Pier 7', count: 99 },
    { summary: 'No id', count: 4 },
    { id: 'e6', summary: 'Kites and fog along the Embarcadero', count: 0 },
  ];
  t = await open('stream=1&pace=brisk', { w: 844, h: 390, routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': noVote } });
  await going(t.page);
  await untilPanel(t.page, (x) => x.state.live && x.state.feed?.rows.length > 0, 20);
  await t.page.evaluate(() => stream.overlay.pin('feed'));
  p = await untilPanel(t.page, (x) => x.card === 'feed' && x.seen > 0.95, 10);
  f = await feed(t.page);
  check(`[ideas] at a phone's width it's the same picture, smaller: all inside the panel, and big numbers have their commas`, p.card === 'feed' && p.smallest >= 1.7 && p.inside && f.figures.map((x) => x[0]).join(' ') === '1,234 41 20,567' && f.rows[0].times === '×1,402', JSON.stringify({ smallest: +p.smallest.toFixed(2), inside: p.inside, figures: f.figures }));
  check(`[privacy] whatever the file says, a line is plain words: no address, no long number, no markup read as markup, nothing empty, nothing twice`, f.rows.map((r) => r.line).join('|') === `Seagulls at Pier 7|${discreet('Dog outside 1 Market St')}|<b>Dogs</b> at the Ferry Building|Kites and fog along the Embarcadero` && !/\d{3}/.test(f.rows.map((r) => r.line).join(' ')) && (await t.page.evaluate(() => document.querySelectorAll('.so-rows b:not(.so-times)').length)) === 0 && f.rows[3].times === '', JSON.stringify(f.rows.map((r) => [r.line, r.times])));
  await t.ctx.close();
}

// ------------------------------------------------------------------ the panel's own: what's building, a notice, support

if (!skip.includes('sidebar')) {
  const D = SIDEBAR_DEFAULTS;
  const S = JSON.stringify;
  // The file as Matt was given it.
  const given = { support: { title: 'Support the AI Compute', raised: 0, goal: 500, unit: '/mo', url: 'https://buymeacoffee.com/yOd1JU9MQe' }, notice: '' };

  // ---- The settings, read. (No browser.)
  const tracked = read('sidebar.json');
  check(`[sidebar] public/stream/sidebar.json is the one file of settings, with the defaults in it: the support card (title, raised 0, goal 500, "/mo", the link), an empty notice, and what's building meanwhile`, S(tracked.support) === S(given.support) && tracked.notice === '' && S(tracked.building) === S({ label: 'Refining SF waterfront details', status: 'Waiting for next 2h chat vote winner' }) && S(readSidebar(tracked)) === S(D), S(tracked));
  check(`[sidebar] read with nothing in it, or with only some of it, the rest is the defaults: "$0 / $500 mo", "Support the AI Compute", "Keep the AI Running"`, S(readSidebar({})) === S(D) && S(readSidebar(given)) === S(D) && raisedOf(D.support) === '$0 / $500 mo' && D.support.title === 'Support the AI Compute' && D.support.label === 'Keep the AI Running' && D.support.url === 'https://buymeacoffee.com/yOd1JU9MQe' && D.notice === '' && readSidebar({ support: { raised: 40 } }).support.goal === 500 && readSidebar({ support: { raised: 40 } }).support.raised === 40, S(readSidebar({})));
  check(`[sidebar] what isn't a file of settings is no file (null, a list, a word, a number), and a part that's wrong is the default for that part`, [null, undefined, [], [1], 'sidebar', 7, true].every((f) => readSidebar(f) === null) && S(readSidebar({ support: { raised: 'lots', goal: 0, url: 'javascript:alert(1)', title: 7, unit: 9 }, notice: 5, building: 'x' })) === S(D) && S(readSidebar({ support: [], building: null })) === S(D) && readSidebar({ support: { raised: -5, goal: -1 } }).support.raised === 0 && readSidebar({ support: { url: `https://example.com/${'x'.repeat(200)}` } }).support.url === D.support.url);
  const sums = [
    [{ raised: 0, goal: 500, unit: '/mo' }, '$0 / $500 mo'],
    [{ raised: 125, goal: 500, unit: '/mo' }, '$125 / $500 mo'],
    [{ raised: 1250, goal: 5000, unit: 'mo' }, '$1,250 / $5,000 mo'],
    [{ raised: 12.5, goal: 500, unit: '/mo' }, '$12.50 / $500 mo'],
    [{ raised: '$1,200', goal: '2000', unit: ' / month ' }, '$1,200 / $2,000 month'],
    [{ raised: 20, goal: 100, unit: '' }, '$20 / $100'],
  ].map(([s, want]) => [raisedOf(readSidebar({ support: s }).support), want]);
  check(`[sidebar] how much of the goal there is, is said plainly: "$0 / $500 mo" ("/mo" is "mo"), with commas in thousands and cents only when there are any`, sums.every(([got, want]) => got === want), S(sums));
  check(`[sidebar] a notice is one line of the host's; "announcement" is read if there's no notice`, readSidebar({ notice: '  Back in\nfive   minutes ' }).notice === 'Back in five minutes' && readSidebar({ announcement: 'Voting at noon' }).notice === 'Voting at noon' && readSidebar({ notice: 'This one', announcement: 'Not this' }).notice === 'This one' && readSidebar({ notice: '   ', announcement: 'This then' }).notice === 'This then' && readSidebar({ notice: 'x'.repeat(400) }).notice.length <= 140);
  const hidden = ['Come up to the 17th floor office', 'Ping pong upstairs at five', 'We are in the elevator'].map((n) => readSidebar({ notice: n, building: { label: n, title: n, status: n }, support: { title: n } }));
  const numbered = readSidebar({ notice: 'Say hi outside 201 Spear St', building: { label: 'Fixing the doors at 201 Spear St', status: 'Then on to 1 Market St', title: 'Add a dog outside 201 Spear St' }, support: { title: 'Tips to 201 Spear St' } });
  check(`[privacy] whoever wrote the file: a door number in a notice, a title or a label is taken out before it's shown, and a line about upstairs isn't shown at all`, hidden.every((r) => r.notice === '' && r.building.label === D.building.label && r.building.title === '' && r.building.status === '' && r.support.title === D.support.title) && !/\d/.test(S([numbered.notice, numbered.building, numbered.support.title])) && numbered.notice === discreet('Say hi outside 201 Spear St') && numbered.building.title === discreet('Add a dog outside 201 Spear St') && !addressed(numbered.notice) && !addressed(numbered.building.label), S([numbered.notice, numbered.building, hidden[0].notice]));
  check(`[sidebar] what's being built can be said by hand: a title (and whether it's building, queued, held or built; "building" unless it says)`, S(readSidebar({ building: { title: 'Add a dog at Pier 7' } }).building) === S({ ...D.building, title: 'Add a dog at Pier 7', state: 'building' }) && ['building', 'queued', 'held', 'built'].every((st) => readSidebar({ building: { title: 'A kite', state: st } }).building.state === st) && readSidebar({ building: { title: 'A kite', state: 'exploded' } }).building.state === 'building' && readSidebar({ building: { state: 'queued' } }).building.state === '' && readSidebar({ building: { title: 'A kite', at: '2026-12-17T19:20:00Z' } }).building.at === '2026-12-17T19:20:00Z' && readSidebar({ building: { title: 'A kite', at: 'teatime' } }).building.at === '' && Object.values(BUILD_STATES).every((t) => /^WON CHAT VOTE • /.test(t)) && BUILD_STATES.building === 'WON CHAT VOTE • BUILDING NOW' && BUILD_STATES.queued === 'WON CHAT VOTE • QUEUED FOR THE AI AGENT');
  // How long is left, said.
  const clocks = [[0, '0:00'], [42, '0:42'], [65, '1:05'], [3599, '59:59'], [3600, '1h 00m'], [3661, '1h 01m'], [7185, '1h 59m'], [7199.9, '1h 59m'], [7200, '2h 00m'], [14400, '4h 00m'], [-5, '0:00'], [NaN, '0:00']].map(([s, want]) => [s, clock(s), want]);
  check(`[timer] a long countdown is said in hours and minutes: "1h 59m", not "119:45"; under an hour it's minutes and seconds as it was`, clocks.every(([, got, want]) => got === want), S(clocks.filter(([, got, want]) => got !== want)));

  // ---- The QR code. (No browser.)
  const code = qr(D.support.url);
  const finder = (x0, y0) => {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) if (code.dark(x0 + x, y0 + y) !== (x === 0 || x === 6 || y === 0 || y === 6 || (x >= 2 && x <= 4 && y >= 2 && y <= 4))) return false;
    return true;
  };
  const timing = Array.from({ length: code.size - 16 }, (_, i) => code.dark(8 + i, 6) === (i % 2 === 0) && code.dark(6, 8 + i) === (i % 2 === 0)).every(Boolean);
  check(`[qr] the link is made into a QR code here, by the page's own code: a version 3 code (29 squares), with its three corner marks, its timing lines and its dark square where the standard has them`, code.version === 3 && code.size === 29 && finder(0, 0) && finder(code.size - 7, 0) && finder(0, code.size - 7) && timing && code.dark(8, code.size - 8) && code.mask >= 0 && code.mask <= 7 && QUIET === 4, S({ version: code.version, size: code.size, mask: code.mask, timing }));
  const sizes = ['A', 'https://example.com/tip', 'x'.repeat(60), 'x'.repeat(120), 'x'.repeat(180)].map((t) => qr(t)?.size);
  check(`[qr] a longer link is a bigger code (${sizes.join(', ')} squares); nothing, or more than it can hold, is no code`, sizes.every((n, i) => Number.isInteger(n) && (n - 17) % 4 === 0 && (i === 0 || n >= sizes[i - 1])) && sizes[0] === 21 && sizes.at(-1) > 45 && qr('') === null && qr('x'.repeat(181)) === null && qr(null) === null && /^(?:M\d+ \d+h\d+v1h-\d+z)+$/.test(qrPath(code)), S(sizes));
  const pageCode = readFileSync(path.join(ROOT, 'src/stream/Qr.js'), 'utf8') + readFileSync(path.join(ROOT, 'src/stream/Sidebar.js'), 'utf8');
  check(`[qr] made with nothing from anywhere else: no library, no other site, no image fetched`, !/\bimport\b[^\n]*from\s+'(?!\.\/)/.test(pageCode) && !/fetch\(|XMLHttpRequest|<img|new Image|https?:\/\/(?!buymeacoffee\.com\/)/.test(pageCode.replace(/\/\*[\s\S]*?\*\//g, '')));

  // ---- A build doesn't take a hand-edited file with it.
  {
    const tmp = mkdtempSync(path.join(tmpdir(), 'keep-live-'));
    const out = path.join(tmp, 'dist');
    const file = path.join(out, 'stream/sidebar.json');
    const fromPublic = readFileSync(path.join(ROOT, 'public/stream/sidebar.json'));
    /** What a build does to dist: empties it, and copies public into it. */
    const build = async (plugin) => {
      plugin.configResolved({ root: tmp, build: { outDir: 'dist' } });
      await plugin.buildStart();
      rmSync(out, { recursive: true, force: true });
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, fromPublic);
      await plugin.closeBundle();
      return readFileSync(file, 'utf8');
    };
    const first = await build(keepLive());
    const mine = S({ support: { ...given.support, raised: 135 }, notice: 'edited by hand, while live' });
    writeFileSync(file, mine);
    const second = await build(keepLive());
    const config = readFileSync(path.join(ROOT, 'vite.config.js'), 'utf8');
    check(`[sidebar] the first build puts the default file in dist; a build after that leaves dist's own as it was edited (npm run build doesn't undo a change made by hand)`, first === String(fromPublic) && second === mine && LIVE_FILES.includes('stream/sidebar.json') && keepLive().apply === 'build' && /^\s*keepLive\(\),?$/m.test(config), S({ first: first.slice(0, 40), second: second.slice(0, 60) }));
    rmSync(tmp, { recursive: true, force: true });
  }

  // ---- On the page, with no file: the defaults.
  const file = { body: null, raw: null, asked: 0 };
  const sideFile = () => (file.asked++, file.raw ?? json(file.body));
  let t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/sidebar.json': () => (file.asked++, gone) } });
  let { page } = t;
  await going(page);
  let b = await untilBar(page, (x) => x.state.loads >= 2 && !!x.qr, 20);
  check(`[sidebar] with no sidebar.json at all the panel has the defaults: "Building now" at the top, the support card at the foot, and no notice`, b.state.loads >= 2 && b.state.ok === false && b.top.tag === 'BUILDING NOW' && b.top.title === D.building.label && b.top.note === D.building.status && !b.top.won && b.notice.box === null && b.notice.text === '' && b.support.title === 'Support the AI Compute', S({ top: b.top, notice: b.notice, state: b.state }));
  check(`[support] the card at the foot of the panel: "Keep the AI Running", "Support the AI Compute", and a bar that says "$0 / $500 mo" with nothing in it yet`, b.support.label === 'Keep the AI Running' && b.support.title === 'Support the AI Compute' && b.support.sum === '$0 / $500 mo' && b.support.bar === 0 && b.support.fill === 0 && b.support.track.w > 10 * b.u && b.state.support.part === 0, S(b.support));
  const perSquare = b.qr ? b.qr.box.w / b.qr.squares : 0;
  check(`[qr] beside it, the link as a QR code: dark on white, square, ${b.qr?.squares} squares with the quiet border, each a whole number of pixels (${perSquare}) and on whole pixels, so none is blurred`, !!b.qr && b.qr.path === qrPath(qr(D.support.url)) && b.qr.squares === 29 + 2 * QUIET && b.qr.ground === '#fff' && /^#0[0-9a-f]1[0-9a-f]{3}$/.test(b.qr.ink) && b.qr.crisp === 'crispEdges' && near(b.qr.box.w, b.qr.box.h, 0.01) && Number.isInteger(+perSquare.toFixed(3)) && perSquare >= 4 && near(b.qr.box.x, Math.round(b.qr.box.x), 0.01) && near(b.qr.box.y, Math.round(b.qr.box.y), 0.01) && b.qr.box.w >= 8 * b.u, S(b.qr && { ...b.qr, path: b.qr.path.length }));
  let seenCode = await scan(page);
  check(`[qr] drawn at its size on the page, every square is the one the code has: wholly dark or wholly white, none grey`, seenCode.dark === squaresOf(D.support.url) && seenCode.grey === 0 && seenCode.n === b.qr.squares && Number.isInteger(seenCode.px), S({ n: seenCode.n, px: seenCode.px, grey: seenCode.grey, same: seenCode.dark === squaresOf(D.support.url) }));
  let onScreen = await smear(page);
  check(`[qr] and on the screen itself (a picture of the page, at 1920 by 1080) every pixel of it is dark or white: no grey line down the side of any square`, onScreen.grey === 0 && onScreen.dark > 0.2 * onScreen.all && onScreen.white > 0.4 * onScreen.all && onScreen.all === b.qr.box.w * b.qr.box.h, S(onScreen));
  if (seenCode.read) check(`[qr] and a scanner reads the link from it`, seenCode.read.length === 1 && seenCode.read[0] === D.support.url, S(seenCode.read));
  else console.log(`     [qr] (this browser has no scanner of its own to read it back with: it's checked square by square above)`);
  check(`[sidebar] nothing is on top of anything: the top, the cards and the support card are one under the other, inside the panel, and the card that's up fits its room`, stacked(b) && b.card.over <= 1 && b.clipped.length === 0, S({ top: b.top.box, deck: b.deck, support: b.support.box, panel: b.panel, card: b.card, clipped: b.clipped }));
  for (let q = 0; q < 12; q++) { console.log('DEBUG', JSON.stringify(await page.evaluate(() => ({ t: Math.round(performance.now()), card: window.stream.overlay.state.card, show: window.stream.overlay.state.show, cards: [...document.querySelectorAll('.so-card')].map((e) => e.className.replace('so-card ', '') + '=' + (+getComputedStyle(e).opacity).toFixed(2)).join(' '), deckKids: [...document.querySelector('.so-deck').querySelectorAll('*')].filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && getComputedStyle(e).visibility !== 'hidden' && (!e.closest('.so-card') || e.closest('.so-card.on'))).map((e) => (e.className || e.tagName) + ':' + getComputedStyle(e).color + ':' + getComputedStyle(e).opacity) })))); await new Promise((r) => setTimeout(r, 500)); }
  check(`[sidebar] the panel is three surfaces, each its own: "Building now" at the top (the one that stands out), the cards in the middle, the code and the support card at the foot; dark teal all three, told apart by a little contrast and the ground showing between them, with no lines drawn round anything`, zoned(b), S(zoneNote(b)));
  check(`[sidebar] the words on each surface stand out from it plainly (the least of them ${Math.min(b.zones.top.words, b.zones.deck.words, b.zones.foot.words).toFixed(1)} to 1; small print needs 4.5), and the code is still on white with its quiet border, inside the foot`, [b.zones.top, b.zones.deck, b.zones.foot].every((x) => x.words >= 4.5) && b.qr.ground === '#fff' && b.qr.box.y >= b.zones.foot.box.y && b.qr.box.b <= b.zones.foot.box.b && b.qr.box.x >= b.zones.foot.box.x && b.top.box.y === b.zones.top.box.y, S({ words: zoneNote(b).words, qr: b.qr.box, foot: b.zones.foot.box }));
  check(`[sidebar] it reads at 1080p: nothing in them smaller than 1.7 hundredths of the frame (${(1.7 * 19.2).toFixed(0)}px of 1080p), and nothing in the panel to press: a link is only a picture`, b.smallest >= 1.7 && b.links === 0 && !/buymeacoffee/.test(b.every), S({ smallest: +b.smallest.toFixed(2), links: b.links }));
  check(`[privacy] no address on it, and nothing of upstairs`, addresses({ page: b.every, drawn: [], said: '' }).length === 0 && !/\b201\b|17th|office/i.test(b.every));
  if (SHOTS) await shot(page, 10, 'sidebar');
  await t.ctx.close();

  // ---- Live: the file changes, and so does the panel, with no reload.
  file.body = given;
  file.asked = 0;
  t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/sidebar.json': sideFile } });
  page = t.page;
  await going(page);
  b = await untilBar(page, (x) => x.state.ok && !!x.qr, 20);
  check(`[sidebar] with the file as it's given, the same: "Support the AI Compute", "$0 / $500 mo", no notice, "Refining SF waterfront details"`, b.state.ok && b.support.title === given.support.title && b.support.sum === '$0 / $500 mo' && b.notice.box === null && b.top.title === 'Refining SF waterfront details' && b.top.note === 'Waiting for next 2h chat vote winner', S({ support: b.support.sum, top: b.top }));
  await page.evaluate(() => (window.__mark = 'the same page'));
  const polls = file.asked;
  await sleep(2500);
  check(`[sidebar] the file is asked for again every few seconds (${file.asked - polls} times in 2.5 s at this pace), each time afresh: never from a cache`, file.asked - polls >= 2 && file.asked - polls <= 6 && Math.abs(t.asked.filter((u) => /\/stream\/sidebar\.json$/.test(u)).length - file.asked) <= 1 && /_json\(SIDEBAR_URL\)/.test(readFileSync(path.join(ROOT, 'src/stream/Overlay.js'), 'utf8')) && /fetch\(url, \{ cache: 'no-store' \}\)/.test(readFileSync(path.join(ROOT, 'src/stream/Overlay.js'), 'utf8')), String(file.asked - polls));
  file.body = { support: { ...given.support, raised: 125 }, notice: 'Voting is open: type !1, !2 or !3', building: { label: 'Tuning the fog on the bay', status: 'Next chat vote in a few minutes' } };
  let asked = Date.now();
  b = await untilBar(page, (x) => x.support.sum === '$125 / $500 mo' && !!x.notice.text && x.top.title === 'Tuning the fog on the bay', 10, 40);
  const took = Date.now() - asked;
  check(`[sidebar] it's live: the file is edited (a notice, $125 raised, what's building) and all three are on the screen ${(took / 1000).toFixed(1)} s later, on the same page, nothing reloaded`, b.support.sum === '$125 / $500 mo' && b.notice.text === 'Voting is open: type !1, !2 or !3' && b.top.title === 'Tuning the fog on the bay' && b.top.note === 'Next chat vote in a few minutes' && b.top.tag === 'BUILDING NOW' && b.mark === 'the same page' && took < 5000, S({ sum: b.support.sum, notice: b.notice.text, top: b.top, took }));
  b = await untilBar(page, (x) => near(x.support.fill / x.support.track.w, 0.25, 0.01), 5, 50);
  check(`[support] the bar fills with what's raised: a quarter of it at $125 of $500`, b.support.bar === 25 && near(b.support.fill / b.support.track.w, 0.25, 0.01) && b.state.support.part === 0.25, S(b.support));
  check(`[notice] the notice has a line of its own between "Building now" and the cards, and the cards make room: still nothing on top of anything, and the card that's up still fits`, !!b.notice.box && b.notice.box.y >= b.top.box.b - 1 && b.notice.box.b <= b.deck.y + 1 && stacked(b) && b.card.over <= 1 && b.smallest >= 1.7, S({ notice: b.notice.box, top: b.top.box, deck: b.deck, card: b.card }));
  // (Every card, in the room that's left with a notice up.)
  const fits = {};
  for (const name of ['changed', 'feed', 'how']) {
    await page.evaluate((n) => stream.overlay.pin(n), name);
    const x = await untilBar(page, (y) => y.card.name === name && y.card.seen > 0.95, 10);
    fits[name] = x.card.name === name && x.card.over <= 1 && stacked(x);
  }
  await page.evaluate(() => stream.overlay.pin(''));
  check(`[notice] with a notice up every card still fits its room`, Object.values(fits).every(Boolean), S(fits));
  if (SHOTS) await shot(page, 11, 'sidebar-notice');
  file.body = given;
  asked = Date.now();
  b = await untilBar(page, (x) => x.support.sum === '$0 / $500 mo' && !x.notice.box && x.top.title === D.building.label, 10, 40);
  check(`[notice] the notice is taken out of the file again and it goes from the screen; the amount and what's building go back too`, b.notice.box === null && b.notice.text === '' && b.support.sum === '$0 / $500 mo' && b.support.bar === 0 && b.top.title === D.building.label && b.top.note === D.building.status && b.mark === 'the same page' && Date.now() - asked < 5000 && stacked(b), S({ notice: b.notice, sum: b.support.sum, top: b.top }));
  file.body = { ...given, announcement: 'Back in five minutes' };
  b = await untilBar(page, (x) => !!x.notice.text, 10, 40);
  check(`[notice] "announcement" does as well as "notice"`, b.notice.text === 'Back in five minutes' && !!b.notice.box);
  file.body = { ...given, notice: 'Come and say hi outside 201 Spear St', building: { label: 'Fixing the doors at 201 Spear St', status: 'Then the lobby' } };
  b = await untilBar(page, (x) => /say hi/.test(x.notice.text) && /Fixing/.test(x.top.title), 10, 40);
  check(`[privacy] a notice with a door number in it is shown without the number, and so is what's building`, b.notice.text === discreet('Come and say hi outside 201 Spear St') && b.top.title === discreet('Fixing the doors at 201 Spear St') && !/\b201\b/.test(b.every) && addresses({ page: b.every, drawn: [], said: '' }).length === 0, S([b.notice.text, b.top.title]));
  file.body = { ...given, notice: 'Come up to the 17th floor office for ping pong' };
  b = await untilBar(page, (x) => !x.notice.box, 10, 40);
  check(`[privacy] and a notice about upstairs isn't shown at all`, b.notice.box === null && !/17th|office|ping pong/i.test(b.every) && b.top.title === D.building.label, S(b.notice));

  // A file that's broken, or gone, changes nothing: what was last read stays.
  file.body = { support: { ...given.support, raised: 240, title: 'Buy the walker a coffee' }, notice: 'Hold tight', building: { label: 'Planting trees on the Embarcadero' } };
  b = await untilBar(page, (x) => x.support.sum === '$240 / $500 mo', 10, 40);
  const good = S([b.support.sum, b.support.title, b.notice.text, b.top.title, b.qr.path]);
  const kept = [];
  for (const [what, raw] of [
    ['cut off half way', { status: 200, contentType: 'application/json', body: '{ "support": { "raised": 3' }],
    ['not there', gone],
    ['a list', json([1, 2, 3])],
    ['the page itself', { status: 200, contentType: 'text/html', body: '<!doctype html><title>x</title>' }],
    ['the server falling over', { status: 503, contentType: 'text/plain', body: 'no' }],
  ]) {
    file.raw = raw;
    const from = file.asked;
    await untilBar(page, () => file.asked >= from + 2, 10, 60);
    await sleep(150);
    b = await bar(page);
    kept.push([what, S([b.support.sum, b.support.title, b.notice.text, b.top.title, b.qr.path]) === good]);
  }
  check(`[sidebar] a file that's cut off half way, missing, not settings at all, or not answered: the panel keeps what it last read ("$240 / $500 mo", the notice, what's building) and nothing goes wrong`, kept.every(([, same]) => same) && b.support.sum === '$240 / $500 mo' && b.support.title === 'Buy the walker a coffee' && b.notice.text === 'Hold tight' && b.state.ok === false && fine(t.errors).length === 0, S({ kept, errors: fine(t.errors).slice(0, 3) }));
  file.raw = null;
  file.body = { ...given, support: { ...given.support, raised: 620, url: 'https://example.com/tip' } };
  b = await untilBar(page, (x) => x.support.sum === '$620 / $500 mo' && near(x.support.fill, x.support.track.w, 0.6), 10, 40);
  seenCode = await scan(page);
  check(`[support] mended, it's read again. Over the goal the bar is full and no more; and a new link is a new code`, b.state.ok && b.support.sum === '$620 / $500 mo' && b.support.bar === 100 && near(b.support.fill, b.support.track.w, 0.6) && b.qr.path === qrPath(qr('https://example.com/tip')) && seenCode.dark === squaresOf('https://example.com/tip') && seenCode.grey === 0 && Number.isInteger(seenCode.px) && b.notice.box === null && stacked(b), S({ sum: b.support.sum, bar: b.support.bar, squares: b.qr.squares, px: seenCode.px }));
  if (seenCode.read) check(`[qr] which a scanner reads as the new link`, seenCode.read[0] === 'https://example.com/tip', S(seenCode.read));

  // What's building, said by hand.
  file.body = { ...given, building: { title: 'Add a dog outside 201 Spear St', state: 'building', at: '2026-12-17T19:20:00' } };
  b = await untilBar(page, (x) => x.top.won, 10, 40);
  check(`[building] the host can say what's being built: its title (no door number), "WON CHAT VOTE • BUILDING NOW", and when it was picked`, b.top.won && b.top.tag === 'WON CHAT VOTE • BUILDING NOW' && b.top.title === discreet('Add a dog outside 201 Spear St') && b.top.note === 'Picked 7:20 pm' && b.state.building.from === 'host' && !/\b201\b/.test(b.every) && stacked(b) && b.clipped.length === 0, S(b.top));
  file.body = { ...given, building: { title: 'Teach the avatar to dance', state: 'queued' } };
  b = await untilBar(page, (x) => /QUEUED/.test(x.top.tag), 10, 40);
  check(`[building] or that it's queued: "WON CHAT VOTE • QUEUED FOR THE AI AGENT"`, b.top.tag === 'WON CHAT VOTE • QUEUED FOR THE AI AGENT' && b.top.title === 'Teach the avatar to dance' && b.top.note === 'Picked by chat', S(b.top));
  file.body = given;
  b = await untilBar(page, (x) => !x.top.won, 10, 40);
  check(`[building] the title taken away, it's back to what's being worked on meanwhile`, !b.top.won && b.top.tag === 'BUILDING NOW' && b.top.title === D.building.label && b.top.note === D.building.status, S(b.top));
  check(`[sidebar] through all of it nothing went wrong, and nothing was asked of anywhere else (not for the code, not for the link)`, fine(t.errors).length === 0 && outside(t.asked).length === 0, S([...fine(t.errors), ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // ---- Chat: waiting for an idea; an hour's rounds (an hour's wait, an hour's vote); what chat picked.
  const T0 = Date.UTC(2026, 11, 17, 12);
  const HOUR = 3600;
  const svc = { on: true, tick: 0, ideas: [], feed: [], picked: null, built: [], round: null, next: 3585, left: 3585 };
  const now = () => T0 + svc.tick * 1000;
  const ideasFile = () => {
    if (svc.on) svc.tick++;
    return json({ updated: new Date(now()).toISOString(), ideas: svc.ideas, feed: svc.feed, counts: { ideas: svc.ideas.length, suggestions: 0, votes: 0, messages: 0, filtered: 0, round: { ideas: svc.feed.length, distinct: svc.feed.length, filtered: 0 } }, picked: svc.picked, built: svc.built, round: { next: svc.round?.state === 'open' ? null : new Date(now() + svc.next * 1000).toISOString(), every: HOUR, length: HOUR } });
  };
  const voteFile = () => json({ updated: new Date(now()).toISOString(), round: svc.round && { ...svc.round, ends: new Date(now() + svc.left * 1000).toISOString() } });
  file.body = given;
  t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/sidebar.json': sideFile, '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
  page = t.page;
  await going(page);
  let p = await untilPanel(page, (x) => x.state.live, 20);
  const round = [];
  const ticks = [];
  const end = Date.now() + 14000;
  while (Date.now() < end) {
    p = await panel(page);
    if (round.at(-1) !== p.card) round.push(p.card);
    ticks.push(await stripOf(page));
    await sleep(120);
  }
  check(`[waiting] real chat, and nobody's suggested anything yet: the cards are "Recently changed", the invitation and how to join in. No board, no vote, nothing made up`, p.state.live && p.state.waiting && round.includes('feed') && round.includes('stats') && round.includes('changed') && !round.includes('how') && !round.includes('board') && !round.includes('vote') && p.options.length === 0 && p.ideas.length === 0 && p.state.picked === '', S({ round, state: p.state }));
  await page.evaluate(() => stream.overlay.pin('feed'));
  p = await untilPanel(page, (x) => x.card === 'feed' && x.seen > 0.95, 10);
  const none = await page.evaluate(() => {
    const card = document.querySelector('.so-card.so-feed');
    const seen = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    return { none: card.classList.contains('none'), text: card.querySelector('.so-none p')?.textContent ?? '', such: [...card.querySelectorAll('.so-such li')].map((li) => li.textContent), shown: seen(card.querySelector('.so-none')), stats: seen(card.querySelector('.so-stats')), rows: card.querySelectorAll('.so-rows li').length, over: card.scrollHeight - card.clientHeight };
  });
  check(`[waiting] with no ideas the card invites one: "Drop an idea in chat!", "Waiting for chat ideas. Suggest a new SF detail or an avatar ability", and a few of each to start from`, p.head === 'Drop an idea in chat!' && none.none && none.shown && /^Waiting for chat ideas\. Suggest a new SF detail or an avatar ability/.test(none.text) && none.such.length === 3 && !none.such.some((x) => /danc/i.test(x)) && none.such.every((x) => PROMPT_BANK.details.some((b) => b.say === x) || PROMPT_BANK.abilities.some((b) => b.say === x)) && none.such.filter((x) => PROMPT_BANK.abilities.some((b) => b.say === x)).length === 1 && !none.stats && none.rows === 0 && none.over <= 1 && p.smallest >= 1.7 && p.inside, S({ head: p.head, none, smallest: +p.smallest.toFixed(2) }));
  check(`[timer] and says when the vote is: most of an hour off, "Next in 59:4x"`, /^The top three go to a vote\. Next in 59:[34]\d$/.test(p.foot), p.foot);
  check(
    `[pill] the same time is at the end of the strip, whichever card is up: looked at ${ticks.length} times while the cards took their turns, "NEXT VOTE 59:4x" was there every time, in the same place`,
    ticks.length >= 30 && ticks.every((x) => x.pill && /^NEXT VOTE 59:[34]\d$/.test(x.text) && x.state.form === 'next' && !x.closing && !x.pinned) && new Set(ticks.map((x) => x.card)).size >= 3 && new Set(ticks.map((x) => Math.round(x.box.x + x.box.w))).size === 1 && new Set(ticks.map((x) => Math.round(x.box.w))).size === 1,
    S({ cards: [...new Set(ticks.map((x) => x.card))], texts: [...new Set(ticks.map((x) => x.text))], missing: ticks.filter((x) => !x.pill).length }),
  );
  b = await bar(page);
  check(`[building] nothing's been picked in this round: "Building now" says what's being worked on, and that chat's vote is what it's waiting for`, !b.top.won && b.top.tag === 'BUILDING NOW' && b.top.title === 'Refining SF waterfront details' && b.top.note === 'Waiting for next 2h chat vote winner' && b.state.building.from === 'settings' && stacked(b), S(b.top));
  if (SHOTS) await shot(page, 12, 'sidebar-waiting');
  // The first idea.
  svc.feed = [{ id: 'c1', summary: 'Dance for the avatar', count: 1 }];
  svc.ideas = [{ id: 'c1', title: 'Teach the avatar to dance', source: 'chat', points: 1, supporters: 1, votes: 0 }];
  p = await untilPanel(page, (x) => x.head === 'Ideas coming in', 10, 50);
  const some = await page.evaluate(() => {
    const card = document.querySelector('.so-card.so-feed');
    const seen = (e) => !!e && getComputedStyle(e).display !== 'none' && e.getClientRects().length > 0;
    return { none: card.classList.contains('none'), shown: seen(card.querySelector('.so-none')), stats: seen(card.querySelector('.so-stats')), rows: [...card.querySelectorAll('.so-rows li .so-line')].map((e) => e.textContent) };
  });
  check(`[waiting] the first idea comes in and the invitation gives way to it: "Ideas coming in", with the idea and the round's numbers`, p.head === 'Ideas coming in' && !none.stats && some.stats && !some.none && !some.shown && some.rows.join() === 'Dance for the avatar' && !p.state.waiting, S(some));
  // The board, with a long wait.
  svc.ideas = [
    { id: 'c1', title: 'Teach the avatar to dance', source: 'chat', points: 5, supporters: 5, votes: 0 },
    { id: 'c2', title: 'Add a few seagulls at Pier 7', source: 'chat', points: 4, supporters: 4, votes: 0 },
    { id: 'c3', title: 'Add a dog outside 201 Spear St', source: 'chat', points: 2, supporters: 2, votes: 0 },
  ];
  await page.evaluate(() => stream.overlay.pin('board'));
  p = await untilPanel(page, (x) => x.card === 'board' && x.seen > 0.95 && x.ideas.length === 3, 10);
  check(`[timer] the board says how long till the vote the same way: "Next vote in 59:4x"`, /^3 ideas so far\. Next vote in 59:[34]\d$/.test(p.foot) && p.ideas[0].title === 'Teach the avatar to dance' && p.ideas[2].title === discreet('Add a dog outside 201 Spear St'), p.foot);
  svc.next = 3725;
  p = await untilPanel(page, (x) => /1h 0\dm/.test(x.foot), 10, 50);
  svc.next = 3599;
  const under = await untilPanel(page, (x) => /59:\d\d$/.test(x.foot), 10, 50);
  check(`[timer] a wait of an hour and a bit (a longer round than the stream's) is "1h 02m"; under the hour it's minutes and seconds again ("59:${under.foot.slice(-2)}")`, /Next vote in 1h 0[12]m$/.test(p.foot) && /Next vote in 59:\d\d$/.test(under.foot), S([p.foot, under.foot]));
  await page.evaluate(() => stream.overlay.pin(''));

  // An hour's vote.
  const options = (a, b2, c) => [
    { n: 1, title: 'Teach the avatar to dance', votes: a },
    { n: 2, title: 'Add a few seagulls at Pier 7', votes: b2 },
    { n: 3, title: 'Add a dog outside 201 Spear St', votes: c },
  ];
  svc.round = { id: 1, state: 'open', opened: new Date(T0).toISOString(), options: options(0, 0, 0), total: 0, winner: null, outcome: null };
  svc.left = 3585;
  p = await untilPanel(page, (x) => x.card === 'vote' && x.seen > 0.95 && x.options.length === 3, 15);
  check(`[timer] a vote opens for an hour: its card comes up at once, and says "59:4x left", and that nobody's voted yet`, p.card === 'vote' && /^Vote/.test(p.head) && /Type !1, !2 or !3 in chat/.test(p.sub) && /^No votes yet\. Be the first! 59:[34]\d left$/.test(p.foot) && p.options.every((o) => o.count === 0 && !o.lead) && p.smallest >= 1.7 && p.inside, S({ card: p.card, head: p.head, foot: p.foot }));
  if (SHOTS) await shot(page, 13, 'sidebar-long-vote');
  const turns = [];
  const during = [];
  const until2 = Date.now() + 16000;
  while (Date.now() < until2) {
    p = await panel(page);
    if (turns.at(-1) !== p.card) turns.push(p.card);
    during.push(await stripOf(page));
    await sleep(100);
  }
  const others = turns.filter((c) => c !== 'vote');
  check(
    `[pill] and while its card is away the clock isn't: "VOTE CLOSING 59:xx · !1 !2 !3" at the end of the strip every time it was looked at (${during.length} times), not yet marked, the vote not yet pinned`,
    during.length >= 30 && during.every((x) => x.pill && /^VOTE CLOSING 59:[0-4]\d · !1 !2 !3$/.test(x.text) && x.state.form === 'vote' && !x.closing && !x.pinned) && during.some((x) => x.card !== 'vote') && during.some((x) => x.card === 'vote'),
    S({ texts: [...new Set(during.map((x) => x.text))].slice(0, 4), missing: during.filter((x) => !x.pill).length, pinned: during.filter((x) => x.pinned).length }),
  );
  check(`[vote] a vote with most of an hour to go doesn't keep the panel to itself: it takes turns with the other cards (the vote, a card, the vote, the next card), and isn't yet "voting" as far as the whole screen goes`, turns.length >= 5 && turns.every((c, i) => i === 0 || (c === 'vote') !== (turns[i - 1] === 'vote')) && new Set(others).size >= 2 && !p.voting && p.state.round?.open, S(turns));
  svc.round = { ...svc.round, options: options(4, 9, 2), total: 15 };
  svc.left = 3000;
  await page.evaluate(() => stream.overlay.pin('vote'));
  p = await untilPanel(page, (x) => x.card === 'vote' && x.options[1]?.count === 9 && /^15 votes/.test(x.foot), 10, 50);
  check(`[timer] with fifty minutes to go it's "15 votes so far. 49:59 left"`, /^15 votes so far\. (?:50:00|49:\d\d) left$/.test(p.foot) && p.options[1].lead && !p.voting, p.foot);
  await page.evaluate(() => stream.overlay.pin(''));
  svc.left = 240;
  p = await untilPanel(page, (x) => x.voting && x.card === 'vote', 15, 50);
  const held = [];
  const until3 = Date.now() + 7000;
  while (Date.now() < until3) {
    const x = await panel(page);
    if (held.at(-1) !== x.card) held.push(x.card);
    await sleep(100);
  }
  p = await panel(page);
  // (Four minutes are left when the service is read, so in the frame it's read in the line says "4:00", and "3:59" from the next.)
  check(`[vote] in its last five minutes the vote has the panel to itself, as a short one always does ("3:5x left")`, p.voting && held.join() === 'vote' && /^15 votes so far\. (?:4:00|3:[45]\d) left$/.test(p.foot), S({ held, foot: p.foot, voting: p.voting }));
  let tk = await stripOf(page);
  check(`[vote] it's pinned (the cards that were taking turns with it get none), and the clock is marked: "VOTE CLOSING 3:5x · !1 !2 !3"`, tk.pinned && tk.card === 'vote' && tk.pill && tk.closing && tk.state.closing && /^VOTE CLOSING (?:4:00|3:[45]\d) · !1 !2 !3$/.test(tk.text), S({ pinned: tk.pinned, text: tk.text, closing: tk.closing }));

  // It closes: what chat picked is first in "Building next", along the top. "Building now" is what it was.
  const building = (x) => !x.top.won && x.top.tag === 'BUILDING NOW' && x.top.title === D.building.label && x.top.note === D.building.status && x.state.building.from === 'settings' && !!x.top.box && !/WON CHAT VOTE|QUEUED FOR THE AI AGENT|HOST OK/.test(x.every);
  svc.round = { ...svc.round, state: 'closed', winner: 2, outcome: 'building' };
  svc.picked = { title: 'Add a few seagulls at Pier 7', state: 'queued', votes: 9, total: 15, round: 1, at: new Date(now()).toISOString() };
  tk = await untilStrip(page, (x) => x.queue.items[0]?.from === 'chat', 10);
  const after = tk.queue.items.slice(1);
  check(`[queue] chat's vote is won: the winner is first in "Building next" along the top, said to be from chat, with the passes to come after it; the vote's result still has the panel, and the clock is on to the next vote`, tk.items[0] === 'Add a few seagulls at Pier 7 (from chat)' && tk.queue.items[0].text === tk.items[0] && after.length >= 2 && after.every((i) => i.from === 'pass' && queuePass(i.text) === i.text) && tk.words.startsWith('BUILDING NEXT Add a few seagulls at Pier 7 (from chat)') && tk.strip && tk.pinned && tk.card === 'vote' && tk.pill && /^NEXT VOTE 59:\d\d$/.test(tk.text) && !tk.closing, S({ items: tk.items, queue: tk.queue.items, text: tk.text, pinned: tk.pinned }));
  b = await bar(page);
  check(`[building] and "Building now" isn't taken over by it: with chat's winner queued, the top of the panel is still "BUILDING NOW", with what's being worked on and the line under it, as before the vote. Both are on the screen at once`, building(b) && b.chat.picked === 'Add a few seagulls at Pier 7' && stacked(b) && b.clipped.length === 0 && b.smallest >= 1.7, S(b.top));
  svc.picked = { ...svc.picked, summary: 'Seagulls at Pier 7' };
  tk = await untilStrip(page, (x) => /^Seagulls/.test(x.items[0] ?? ''), 5);
  check(`[queue] in the service's own short form of it, when it gives one: "Seagulls at Pier 7 (from chat)"`, tk.items[0] === 'Seagulls at Pier 7 (from chat)' && tk.items.length >= 1 && tk.queue.items.length === after.length + 1, S(tk.items));
  if (SHOTS) await shot(page, 14, 'sidebar-won');
  svc.round = null;
  svc.picked = { ...svc.picked, state: 'held' };
  // (The strip is drawn again as the files are read; the panel's cards are let go at the next frame after.)
  tk = await untilStrip(page, (x) => x.queue.items.every((i) => i.from === 'pass') && !x.pinned, 5);
  b = await bar(page);
  check(`[queue] a pick that's waiting for the host's OK isn't said to be building next: only what's queued to be built is`, tk.queue.items.length === after.length && tk.queue.items.every((i) => i.from === 'pass') && !/chat/.test(tk.words) && !tk.pinned && b.chat.picked === '', S(tk.items));
  check(`[building] nor is it said at the top of the panel: "Building now" is as it was`, building(b), S(b.top));
  svc.picked = { ...svc.picked, state: 'building' };
  await sleep(900);
  b = await bar(page);
  tk = await stripOf(page);
  check(`[building] whatever the chat service says of its pick, the top of the panel is the settings' "BUILDING NOW", and only a queued one is next`, building(b) && tk.queue.items.every((i) => i.from === 'pass'), S(b.top));
  svc.picked = { title: 'Add a dog outside 201 Spear St', state: 'queued', votes: 3, total: 4, round: 1, at: new Date(now()).toISOString() };
  await sleep(900);
  b = await bar(page);
  tk = await stripOf(page);
  check(`[privacy] a winner with a door number in it isn't put in "Building next" at all, with the number or without it: the strip has only the waterfront's public places, and the number is nowhere on the page`, building(b) && !/\b201\b/.test(b.every) && addresses({ page: b.every, drawn: [], said: '' }).length === 0 && tk.queue.items.length === after.length && tk.queue.items.every((i) => i.from === 'pass' && queuePass(i.text) === i.text) && !/201|Spear|dog|chat/i.test(tk.words), tk.words);
  svc.picked = { title: 'Add a ping pong table in the 17th floor office', state: 'queued', votes: 3, total: 4, round: 1, at: new Date(now()).toISOString() };
  await sleep(900);
  b = await bar(page);
  tk = await stripOf(page);
  check(`[privacy] and one about upstairs isn't shown anywhere: not at the top of the panel, not in the strip`, building(b) && !/17th|ping pong|office/i.test(b.every) && tk.queue.items.every((i) => i.from === 'pass') && !/17th|ping pong|office|floor|chat/i.test(tk.words), S({ top: b.top, strip: tk.words }));
  // The host's word.
  svc.picked = { title: 'Add a few seagulls at Pier 7', state: 'queued', votes: 9, total: 15, round: 1, at: new Date(now()).toISOString() };
  tk = await untilStrip(page, (x) => x.queue.items[0]?.from === 'chat', 10);
  file.body = { ...given, building: { ...tracked.building, title: 'Teach the avatar to dance', state: 'building' } };
  b = await untilBar(page, (x) => x.top.title === 'Teach the avatar to dance', 10, 40);
  check(`[building] the one thing said over it is a title the host puts in sidebar.json by hand`, b.top.title === 'Teach the avatar to dance' && b.top.tag === 'WON CHAT VOTE • BUILDING NOW' && b.state.building.from === 'host', S(b.top));
  tk = await stripOf(page);
  check(`[queue] and what the host says is being built now isn't what's building next: chat's queued pick still is`, tk.items[0] === 'Add a few seagulls at Pier 7 (from chat)' && !/dance/i.test(tk.words), tk.words);
  file.body = given;
  b = await untilBar(page, (x) => building(x), 10, 40);
  // The host's own list of what's coming up.
  file.body = { ...given, queue: ['Pier 39 entrance', '201 Spear lobby', 'the 17th floor office', 'Elevator doors', 'Spear St entrance', 'Ferry Building clock tower', 7, null] };
  tk = await untilStrip(page, (x) => x.queue.items.some((i) => /entrance/.test(i.text)), 10);
  const before = await bar(page);
  check(`[queue] a "queue" in sidebar.json is the list of what's coming, after chat's pick: read while it's live, no reload`, J(tk.queue.items.map((i) => i.text)) === J(['Add a few seagulls at Pier 7 (from chat)', 'Pier 39 entrance', 'Ferry Building clock tower']) && tk.items[0] === 'Add a few seagulls at Pier 7 (from chat)', S(tk.queue.items));
  check(`[privacy] of the host's lines, the ones with an address, a street's doorway or anything of upstairs aren't shown: checked the same as anybody's, twice, and for words that aren't a public place's`, !/201|Spear|17th|office|Elevator|floor/i.test(tk.words) && tk.queue.items.slice(1).every((i) => queuePass(i.text) === i.text) && addresses({ page: tk.words, drawn: [], said: '' }).length === 0, tk.words);
  check(`[building] and none of it touches "Building now": the top of the panel is as it was`, J(before.top) === J(b.top) && building(before), S(before.top));
  file.body = given;
  tk = await untilStrip(page, (x) => !x.queue.items.some((i) => /entrance/.test(i.text)), 10);
  check(`[queue] the list taken out of the file, it's back to the passes the walk comes to next`, tk.queue.items.length === after.length + 1 && J(tk.queue.items.slice(1)) === J(after), S(tk.queue.items));
  // An old pick isn't news.
  svc.picked = { ...svc.picked, at: new Date(now() - (2 * HOUR + 60) * 1000).toISOString() };
  tk = await untilStrip(page, (x) => x.queue.items.every((i) => i.from === 'pass'), 10);
  b = await bar(page);
  check(`[queue] a pick from before the last round isn't said to be building next (a demo's "picked" winner, left lying, never is)`, tk.queue.items.length === after.length && tk.queue.items.every((i) => i.from === 'pass') && b.chat.picked === '' && building(b), S({ strip: tk.items, top: b.top }));
  svc.picked = { ...svc.picked, at: new Date(now() - (2 * HOUR - 600) * 1000).toISOString() };
  tk = await untilStrip(page, (x) => x.queue.items[0]?.from === 'chat', 10);
  check(`[queue] (one from this round, or the one before with its build not yet due to be replaced, is)`, tk.items[0] === 'Add a few seagulls at Pier 7 (from chat)', S(tk.items));
  // The service stops.
  svc.on = false;
  b = await untilBar(page, (x) => !x.chat.live, 20);
  tk = await untilStrip(page, (x) => !x.pill, 5);
  check(`[pill] with it the clock goes, and chat's pick from "Building next": what's left is the passes to come`, !tk.pill && !tk.state.on && tk.queue.items.length === after.length && tk.queue.items.every((i) => i.from === 'pass'), S({ pill: tk.state, items: tk.items }));
  check(`[building] the chat service stops (its files stop changing): what it picked isn't shown either, only what's being worked on`, !b.chat.live && !b.top.won && b.top.title === D.building.label && b.support.sum === '$0 / $500 mo' && stacked(b), S(b.top));
  check(`[sidebar] nothing went wrong in any of that`, fine(t.errors).length === 0 && outside(t.asked).length === 0, S([...fine(t.errors), ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();

  // ---- Smaller screens: the same picture.
  svc.on = true;
  svc.round = { id: 2, state: 'open', opened: new Date(T0).toISOString(), options: options(4, 9, 2), total: 15, winner: null, outcome: null };
  svc.left = 200;
  svc.picked = null;
  file.body = { ...given, notice: 'Voting is open: type !1, !2 or !3' };
  for (const [w, h, what] of [[1280, 720, 'at 1280 by 720'], [844, 390, "at a phone's width"]]) {
    t = await open('stream=1&pace=brisk', { w, h, routes: { '**/stream/sidebar.json': sideFile, '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile } });
    await going(t.page);
    await untilPanel(t.page, (x) => x.state.live && x.card === 'vote' && x.seen > 0.95, 20);
    b = await untilBar(t.page, (x) => !!x.notice.box && !!x.qr, 10);
    const sq = b.qr ? b.qr.box.w / b.qr.squares : 0;
    seenCode = await scan(t.page);
    onScreen = await smear(t.page);
    const sv = await look(t.page);
    check(`[pill] ${what} the strip is the same picture, smaller: "VOTE CLOSING 3:xx · !1 !2 !3" inside it, marked, clear of what's up next, nothing under 1.7 hundredths of the frame`, sv.pill.seen && sv.pill.closing && /^VOTE CLOSING 3:[12]\d · !1 !2 !3$/.test(sv.pill.text) && sv.pill.box.x + sv.pill.box.w <= sv.banner.box.x + sv.banner.box.w - 4 && sv.banner.line <= sv.pill.box.x - 4 && !sv.banner.cut && sv.banner.items.length >= 1 && sv.pill.type >= 1.7 * hundredth(w, h) - 0.05 && sv.banner.small >= 1.7 * hundredth(w, h) - 0.05 && sv.o.votePinned, S({ pill: sv.pill, strip: sv.banner }));
    check(`[sidebar] ${what}, with a notice and a vote up: the top, the notice, the vote and the support card all there, one under the other, nothing on top of anything, the three surfaces as plain as at 1080p; the code's squares still whole pixels (${sq}), and none smeared on the screen`, stacked(b) && zoned(b) && b.card.name === 'vote' && b.card.over <= 1 && b.smallest >= 1.7 && Number.isInteger(+sq.toFixed(3)) && sq >= 2 && seenCode.grey === 0 && onScreen.grey === 0 && seenCode.dark === squaresOf(D.support.url) && b.support.sum === '$0 / $500 mo', S({ top: b.top.box, notice: b.notice.box, deck: b.deck, support: b.support.box, panel: b.panel, card: b.card, smallest: +b.smallest.toFixed(2), sq }));
    await t.ctx.close();
  }
}

// ------------------------------------------------------------------ the strip's clock, kept steady; a vote between two; pinned to its end

if (!skip.includes('strip')) {
  // The chat service as it really is. Its files are written every so often and read more often than that, so most
  // readings are of a file that's a while old: on the stream, written every five seconds on a quiet chat and read every
  // two; here, at the quick pace, every second and a half and every third of a second (the same five to one). The times
  // in them are real ones, as the service's are, and what's in a file is what was so when it was written.
  const WRITE = 1500;
  const began = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const svc = {
    next: began + 2650e3,
    round: null,
    // (The one idea of the round before, picked with no vote: server/chat/service.mjs.)
    picked: { title: 'Teach the avatar to juggle', summary: 'Avatar juggling', state: 'queued', votes: 0, total: 0, round: 1, at: iso(began - 60e3), alone: true },
    ideas: [{ id: 'c2', title: 'Add a few seagulls at Pier 7', source: 'chat', points: 2, supporters: 2, votes: 0 }],
  };
  const file = { at: 0, ideas: null, vote: null };
  const written = () => {
    const at = began + Math.floor((Date.now() - began) / WRITE) * WRITE;
    if (at !== file.at) {
      file.at = at;
      file.ideas = { updated: iso(at), ideas: svc.ideas, feed: [{ id: 'c2', summary: 'Seagulls at Pier 7', count: 2 }], counts: { ideas: svc.ideas.length, suggestions: 2, votes: 0, messages: 4, filtered: 0, round: { ideas: 1, distinct: 1, filtered: 0 } }, picked: svc.picked, built: [], round: { next: svc.round?.state === 'open' ? null : iso(svc.next), every: 3600, length: 3600 } };
      file.vote = { updated: iso(at), round: svc.round };
    }
    return file;
  };
  const t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/ideas.json': () => json(written().ideas), '**/stream/vote.json': () => json(written().vote) } });
  const { page } = t;
  await going(page);
  let x = await untilStrip(page, (y) => y.pill && y.queue.items.length > 0, 20);
  const top = await bar(page);
  const first0 = await look(page);
  check(`[queue] the one idea of a round, picked with no vote, is first in "Building next": "Avatar juggling (from chat)", then the passes to come`, x.items[0] === 'Avatar juggling (from chat)' && x.queue.items[0].from === 'chat' && x.queue.items.slice(1).every((i) => i.from === 'pass' && queuePass(i.text) === i.text) && x.queue.items.length >= 3 && x.words.startsWith('BUILDING NEXT Avatar juggling (from chat)'), JSON.stringify({ items: x.items, words: x.words }));
  check(
    `[building] and "BUILDING NOW" is in the top right-hand card at the same time: with chat's pick queued, the card still says what's being built (the settings' own words), and the strip beside it is badged "BUILDING NEXT", its clock at its right-hand end`,
    !top.top.won && top.top.tag === 'BUILDING NOW' && top.top.title === SIDEBAR_DEFAULTS.building.label && top.top.note === SIDEBAR_DEFAULTS.building.status && !!top.top.box && top.top.box.x >= W * (2 / 3) - 2 && top.top.box.y < H * 0.05 && !/WON CHAT VOTE|QUEUED FOR THE AI AGENT/.test(top.every) && top.chat.picked === 'Avatar juggling' && first0.banner.seen && first0.banner.tag === 'BUILDING NEXT' && first0.banner.items[0] === 'Avatar juggling (from chat)' && first0.pill.seen && /^NEXT VOTE 4\d:\d\d$/.test(first0.pill.text) && first0.banner.line <= first0.pill.box.x - 8 && first0.pill.box.x + first0.pill.box.w <= top.top.box.x,
    JSON.stringify({ top: top.top, strip: first0.banner.text, pill: first0.pill.text }),
  );
  // (No shows of its own meanwhile: the one below is asked for.)
  await page.evaluate(() => (stream._showAt = Infinity));

  // ---- The time to the next vote, watched for eight seconds, many times a second.
  await page.evaluate(() => stream.overlay.pin('feed'));
  await sleep(2500);
  let seen = [];
  let end = Date.now() + 8000;
  while (Date.now() < end) {
    seen.push(await stripOf(page));
    await sleep(40);
  }
  const ups = (list) => list.filter((y, i) => i > 0 && seconds(y.text) > seconds(list[i - 1].text)).length;
  const backs = (list) => list.filter((y, i) => i > 0 && y.state.left > list[i - 1].state.left + 0.02).length;
  const first = seen[0];
  const last = seen.at(-1);
  const ran = last.at - first.at;
  const fell = first.state.left - last.state.left;
  // (How far the page's time is from the real one: never early, and late by no more than one reading and the time it takes to fetch.)
  const late = last.state.left - (svc.next - last.wall) / 1000;
  check(
    `[timer] the clock only counts down: read ${seen.length} times in ${ran.toFixed(1)} s from files up to a second and a half old, "NEXT VOTE ${first.state.text.slice(-5)}" to "${last.state.text.slice(-5)}", it never once stepped back up (it used to, with every reading of a file some seconds old)`,
    seen.length >= 60 && seen.every((y) => y.pill && y.state.form === 'next' && /^NEXT VOTE 4[0-4]:\d\d$/.test(y.text)) && ups(seen) === 0 && backs(seen) === 0 && new Set(seen.map((y) => y.text)).size >= 7,
    JSON.stringify({ ups: ups(seen), backs: backs(seen), texts: [...new Set(seen.map((y) => y.text))] }),
  );
  check(`[timer] and it keeps time: ${fell.toFixed(2)} s counted off in ${ran.toFixed(2)} s, ${late.toFixed(2)} s behind the service's own clock and never ahead of it`, near(fell, ran, 0.2) && late > -0.3 && late < 0.9, JSON.stringify({ fell, ran, late }));
  check(
    `[queue] and what's up next doesn't scroll or take turns: through those ${ran.toFixed(0)} seconds every line of it stayed where it was (${first.items.join(' · ')}), and the clock's box didn't move as its figures changed`,
    first.items.length >= 2 && seen.every((y) => J(y.items) === J(first.items) && J(y.places) === J(first.places) && y.moving === 0 && y.strip) && new Set(seen.map((y) => `${Math.round(y.box.x)} ${Math.round(y.box.w)}`)).size === 1,
    JSON.stringify({ items: first.items, places: [...new Set(seen.map((y) => J(y.places)))], moving: seen.filter((y) => y.moving).length, boxes: [...new Set(seen.map((y) => `${Math.round(y.box.x)} ${Math.round(y.box.w)}`))] }),
  );
  const feet = seen.filter((y) => y.card === 'feed' && /Next in/.test(y.foot));
  check(`[timer] the card in the panel says the same time as the strip, to the second, every time (${feet.length} looked at)`, feet.length >= 30 && feet.every((y) => y.foot.endsWith(` ${y.text.replace('NEXT VOTE ', '')}`)), JSON.stringify(feet.filter((y) => !y.foot.endsWith(` ${y.text.replace('NEXT VOTE ', '')}`)).slice(0, 3).map((y) => [y.foot, y.text])));
  await page.evaluate(() => stream.overlay.pin(''));

  // ---- A vote between two, opened while "Recently changed" has the whole screen, with a little over five minutes to go.
  await page.evaluate(() => (stream._showAt = 0));
  x = await untilStrip(page, (y) => y.doing === 'showing' && y.show && y.stage, 120, 40);
  const showing = x.doing === 'showing' && x.stage;
  const shows = await page.evaluate(() => stream.stats.shows);
  const two = [
    { n: 1, title: 'Add a few seagulls at Pier 7', votes: 3 },
    { n: 2, title: 'Add a patch of fog at the Ferry Building', votes: 1 },
  ];
  const ends = Date.now() + (HOLD + 3.6) * 1000;
  svc.round = { id: 2, state: 'open', opened: iso(Date.now()), ends: iso(ends), options: two, total: 4, winner: null, outcome: null };
  seen = [];
  end = Date.now() + 9500;
  while (Date.now() < end) {
    seen.push(await stripOf(page));
    await sleep(40);
  }
  const voteSeen = seen.filter((y) => y.state.form === 'vote');
  const flip = voteSeen.findIndex((y) => y.pinned);
  // (The clock is marked "closing" by the frame that reads the vote and the pin lands with the next, so one look can fall between the two: the last of the early ones.)
  const early = flip > 0 ? voteSeen.slice(0, flip) : [];
  const pinnedFrom = flip >= 0 ? voteSeen.slice(flip) : [];
  const flips = voteSeen.filter((y, i) => i > 0 && y.pinned !== voteSeen[i - 1].pinned).length;
  check(
    `[pill] a vote between two: the clock says "VOTE CLOSING 5:0x · !1 !2", only the two there are (no "!3")`,
    voteSeen.length >= 60 && voteSeen.every((y) => y.pill && /^VOTE CLOSING (?:5:0[0-3]|4:5\d) · !1 !2$/.test(y.text) && y.state.options === '!1 !2' && !/!3/.test(y.text)) && /^VOTE CLOSING 5:0[0-3] · !1 !2$/.test(voteSeen[0]?.text ?? ''),
    JSON.stringify([...new Set(voteSeen.map((y) => y.text))]),
  );
  check(
    `[pill] while "Recently changed" has the whole screen, the strip and the map are put away and the clock isn't: it's laid over it, where it always is (${early.filter((y) => y.stage).length} looks)`,
    showing && early.filter((y) => y.stage && y.show).length >= 5 && early.filter((y) => y.stage).every((y, i, a) => y.pill && y.over && !y.strip && (!y.closing || i === a.length - 1)) && seen.filter((y) => y.stage).every((y) => y.pill),
    JSON.stringify({ showing, early: early.length, staged: early.filter((y) => y.stage).length, strip: early.filter((y) => y.stage && y.strip).length }),
  );
  const at = pinnedFrom[0];
  const cut = pinnedFrom.filter((y) => y.at > (at?.at ?? 0) + 1.6);
  check(
    `[vote] with five minutes to go the vote is pinned: once, at "${at?.text.slice(13, 17)}", and it stays pinned (the reading of a file a second old doesn't unpin it for a moment), the clock marked from then on`,
    flip > 0 && flips === 1 && early.length >= 5 && early.every((y) => !y.pinned) && early.slice(0, -1).every((y) => !y.voting && !y.closing) && pinnedFrom.length >= 30 && pinnedFrom.every((y) => y.pinned && y.voting && y.closing) && at.state.left <= HOLD + 0.01 && at.state.left > HOLD - 0.5 && ups(voteSeen) === 0 && backs(voteSeen) === 0,
    JSON.stringify({ flip, flips, at: at?.state, ups: ups(voteSeen), backs: backs(voteSeen), early: early.length, held: pinnedFrom.length, odd: voteSeen.filter((y) => y.pinned !== y.closing || y.pinned !== y.voting).length }),
  );
  check(
    `[vote] and "Recently changed", which had the whole screen, gives it back at once: the vote's card is under it. The walk goes on, and that show isn't counted as shown`,
    showing && flip > 0 && voteSeen[flip - 1].stage && cut.length >= 10 && cut.every((y) => !y.stage && !y.show && y.doing !== 'showing' && y.card === 'vote' && y.strip) && (await page.evaluate(() => stream.stats.shows)) === shows,
    JSON.stringify({ before: voteSeen[flip - 1]?.stage, after: cut.filter((y) => y.stage || y.doing === 'showing').length, cards: [...new Set(cut.map((y) => y.card))], shows }),
  );
  let p = await untilPanel(page, (y) => y.card === 'vote' && y.seen > 0.95, 5);
  check(`[vote] its card has the two ideas as !1 and !2, and says "Type !1 or !2 in chat"`, p.options.length === 2 && p.options.map((o) => o.n).join() === '!1,!2' && p.sub === 'Type !1 or !2 in chat' && p.options[0].count === 3 && p.options[0].lead && /^4 votes so far\. 4:5\d left$/.test(p.foot) && p.smallest >= 1.7 && p.inside, JSON.stringify({ sub: p.sub, options: p.options, foot: p.foot }));
  if (SHOTS) await shot(page, 15, 'strip-vote-closing');

  // ---- To its end: the last seconds, the count, the result. Nothing else has the panel, and the clock is never away.
  await page.evaluate(() => (stream._showAt = 0));
  svc.round = { ...svc.round, ends: iso(Date.now() + 5500) };
  seen = [];
  end = Date.now() + 9000;
  while (Date.now() < end) {
    seen.push(await stripOf(page));
    await sleep(40);
  }
  const counted = seen.filter((y) => /^VOTE CLOSING 0:00/.test(y.text)).length;
  svc.round = { ...svc.round, state: 'closed', winner: 1, outcome: 'building' };
  svc.picked = { title: 'Add a few seagulls at Pier 7', summary: 'Seagulls at Pier 7', state: 'queued', votes: 3, total: 4, round: 2, at: iso(Date.now()) };
  svc.next = Date.now() + 3600e3;
  end = Date.now() + 6000;
  const closed = [];
  while (Date.now() < end) {
    closed.push(await stripOf(page));
    await sleep(40);
  }
  const all = [...seen, ...closed];
  const result = closed.filter((y) => y.state.form === 'next');
  check(
    `[vote] it's pinned to the end: through its last seconds, the count ("0:00", ${counted} looks) and the result, ${all.length} looks in all, the card was the vote's every time; and until it closed nothing took the whole screen, though "Recently changed" was due`,
    all.length >= 150 && all.every((y) => y.pinned && y.card === 'vote') && seen.every((y) => !y.stage && !y.show && y.doing !== 'showing') && counted >= 10 && result.length >= 20,
    JSON.stringify({ unpinned: all.filter((y) => !y.pinned).length, cards: [...new Set(all.map((y) => y.card))], staged: seen.filter((y) => y.stage).length, counted, result: result.length }),
  );
  check(
    `[pill] and the clock was there every time: closing, then counted down to "0:00", then on to the next vote ("NEXT VOTE 59:5x") with the mark off`,
    all.every((y) => y.pill && y.state.on) && ups(seen) === 0 && seen.some((y) => /^VOTE CLOSING 0:0[1-5] · !1 !2$/.test(y.text) && y.closing) && result.every((y) => /^NEXT VOTE (?:60:00|59:5\d)$/.test(y.text) && !y.closing) && ups(result) === 0,
    JSON.stringify({ away: all.filter((y) => !y.pill).length, texts: [...new Set(all.map((y) => y.text))].slice(-6) }),
  );
  x = closed.at(-1);
  check(`[queue] what won is up next, first in the strip: "Seagulls at Pier 7 (from chat)"`, x.items[0] === 'Seagulls at Pier 7 (from chat)' && x.queue.items[0].from === 'chat' && x.queue.items.slice(1).every((i) => i.from === 'pass'), JSON.stringify(x.items));
  if (SHOTS) await shot(page, 16, 'strip-chat-picked');
  // The page reads the service's two files one after the other. A vote that closes between the two readings is closed in
  // one, with the time of the next vote not yet in the other: for that reading there's no time to give.
  await page.route('**/stream/ideas.json', (route) => route.fulfill(json({ ...written().ideas, round: { ...written().ideas.round, next: null } })));
  const torn = [];
  end = Date.now() + 500;
  while (Date.now() < end) {
    torn.push(await stripOf(page));
    await sleep(40);
  }
  await page.unroute('**/stream/ideas.json');
  await page.route('**/stream/ideas.json', (route) => route.fulfill(json(written().ideas)));
  end = Date.now() + 1500;
  while (Date.now() < end) {
    torn.push(await stripOf(page));
    await sleep(40);
  }
  check(
    `[pill] a reading with the vote closed and no time yet for the next (the two files read a moment apart) doesn't put the clock away: it's there every time (${torn.length} looks), and counting on from "NEXT VOTE 59:xx" after`,
    torn.length >= 20 && torn.every((y) => y.pill && y.state.on && /^NEXT VOTE 59:\d\d$/.test(y.text)) && new Set(torn.map((y) => y.text)).size >= 2 && torn.at(-1).state.form === 'next',
    JSON.stringify({ away: torn.filter((y) => !y.pill).length, texts: [...new Set(torn.map((y) => y.text))] }),
  );
  // The service takes the result away: the cards have their turns again.
  svc.round = null;
  x = await untilStrip(page, (y) => !y.pinned, 6);
  const turns = [];
  end = Date.now() + 12000;
  while (Date.now() < end) {
    const y = await stripOf(page);
    if (turns.at(-1) !== y.card) turns.push(y.card);
    seen.push(y);
    await sleep(80);
  }
  check(`[vote] with the result taken away it's unpinned, and the cards take their turns again (${turns.join(', ')}); the clock still there`, !x.pinned && new Set(turns).size >= 2 && !turns.includes('vote') && seen.every((y) => y.pill), JSON.stringify({ turns, pinned: x.pinned }));

  // ---- The service's files not there for a moment (a build of the game empties the folder they're in), in a vote's last minutes.
  svc.round = { id: 3, state: 'open', opened: iso(Date.now()), ends: iso(Date.now() + 200e3), options: two, total: 4, winner: null, outcome: null };
  x = await untilStrip(page, (y) => y.pinned && y.state.form === 'vote', 6);
  const was = x.pinned && x.card === 'vote';
  await page.route('**/stream/ideas.json', (route) => route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' }));
  await page.route('**/stream/vote.json', (route) => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><p>hello' }));
  seen = [];
  end = Date.now() + 900;
  while (Date.now() < end) {
    seen.push(await stripOf(page));
    await sleep(40);
  }
  await page.unroute('**/stream/ideas.json');
  await page.unroute('**/stream/vote.json');
  await page.route('**/stream/ideas.json', (route) => route.fulfill(json(written().ideas)));
  await page.route('**/stream/vote.json', (route) => route.fulfill(json(written().vote)));
  end = Date.now() + 2500;
  while (Date.now() < end) {
    seen.push(await stripOf(page));
    await sleep(40);
  }
  check(
    `[vote] the service's files gone for a moment in a vote's last minutes (a build of the game does that: three readings running find nothing): the vote stays pinned and the clock goes on counting, with no step back when they return`,
    was && seen.length >= 40 && seen.every((y) => y.pinned && y.card === 'vote' && y.pill && y.closing && /^VOTE CLOSING 3:[012]\d · !1 !2$/.test(y.text)) && ups(seen) === 0 && backs(seen) === 0,
    JSON.stringify({ was, unpinned: seen.filter((y) => !y.pinned).length, away: seen.filter((y) => !y.pill).length, ups: ups(seen), texts: [...new Set(seen.map((y) => y.text))].slice(0, 8) }),
  );
  // A pick whose one line is long, beside a vote's longer clock: there isn't the room for all of it.
  svc.picked = { title: 'Add a few street musicians in Harry Bridges Plaza', summary: 'Street musicians in Harry Bridges Plaza', state: 'queued', votes: 3, total: 4, round: 2, at: iso(Date.now()) };
  x = await untilStrip(page, (y) => /^Street musicians/.test(y.items[0] ?? ''), 8);
  const tight = await look(page);
  check(
    `[queue] a pick too long for the room beside the clock is cut at a word, with "…", and still says it's from chat ("${x.items[0]}"); nothing runs under the clock, and the words are no smaller than the rest of the frame's`,
    /^Street musicians(?: in(?: Harry(?: Bridges)?)?)?… \(from chat\)$/.test(x.items[0] ?? '') && x.queue.items[0].text === 'Street musicians in Harry Bridges Plaza (from chat)' && J(x.queue.up) === J(x.items) && !tight.banner.cut && tight.banner.line <= tight.pill.box.x - 8 && tight.banner.small >= 1.7 * hundredth(W, H) - 0.05 && tight.pill.seen,
    JSON.stringify({ items: x.items, line: tight.banner.line, pill: tight.pill.box, small: tight.banner.small }),
  );
  const s = await look(page);
  check(`[strip] nothing went wrong in any of that, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors, ...outside(t.asked)].slice(0, 5)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ "!dance": chat makes the avatar dance; what the panel says back; what it suggests

if (!skip.includes('emote')) {
  const S = JSON.stringify;
  const iso = (ms) => new Date(ms).toISOString();
  // A chat service's files, as it would write them: real times, a new file every half second.
  const svc = { action: null, acks: [], picked: null, built: [], round: null, commands: [{ cmd: 'dance', cooldown: 75 }, { cmd: 'cheer', cooldown: 75 }] };
  const ideasFile = () => json({ updated: iso(Date.now()), ideas: [], feed: [], counts: { ideas: 0, suggestions: 0, votes: 0, messages: 3, filtered: 0, round: { ideas: 0, distinct: 0, filtered: 0 } }, picked: svc.picked, built: svc.built, commands: svc.commands, action: svc.action, acks: svc.acks, round: { next: svc.round ? null : iso(Date.now() + 2400e3), every: 3600, length: 3600 } });
  const voteFile = () => json({ updated: iso(Date.now()), round: svc.round });
  // (The host's settings, as the page first finds them: something chat picked a while ago, built.)
  const side = { body: { building: { title: 'Add a dog at the Ferry Building', state: 'built' } } };
  const action = (cmd, ago = 0, id = `${cmd}-${Math.random().toString(36).slice(2, 9)}`) => ({ id, cmd, at: iso(Date.now() - ago * 1000), cooldownUntil: iso(Date.now() - ago * 1000 + 75e3) });
  /** The walker, the callout and the panel's line, as they are. */
  const see = (page) =>
    page.evaluate(() => {
      const u = Math.min(innerWidth / 100, innerHeight / 56.25);
      const p = game.players[game.localSide];
      const w = p.walk;
      const ex = game.explore;
      const o = stream.overlay;
      const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
      let hand = null;
      p.model?.traverse((b) => (hand ??= b.isBone && /hand/i.test(b.name) && !/thumb|index|middle|ring|pinky/i.test(b.name) ? b : null));
      const m = hand?.matrixWorld.elements;
      const box = (e) => {
        if (!e || e.hidden || getComputedStyle(e).display === 'none') return null;
        const r = e.getBoundingClientRect();
        const cs = getComputedStyle(e);
        return { x: r.x, y: r.y, w: r.width, h: r.height, opacity: +cs.opacity, text: e.textContent, size: parseFloat(cs.fontSize) / u };
      };
      const shout = document.querySelector('.so-shout');
      const ack = document.querySelector('.so-ack');
      return {
        state: stream.state,
        stop: stream.stop?.id ?? '',
        zone: stream.where?.zone ?? '',
        emote: { ...stream.emote, waiting: !!stream.emote.waiting },
        speed: w?.speed ?? 0,
        at: w ? [w.pos.x, w.pos.z] : null,
        facing: w ? Math.abs(wrap((w._body ?? w.yaw) - ex.yaw)) : null,
        stick: [ex.stick.x, ex.stick.y],
        dist: ex.dist,
        clip: p._emote?.getClip?.().name ?? '',
        hand: m && w ? [m[12] - w.pos.x, m[13], m[14] - w.pos.z] : null,
        said: o.state.emote,
        ack: o.state.ack,
        prompts: o.state.prompts,
        commands: o.state.commands,
        card: o.state.card,
        shout: box(shout),
        shoutParts: shout ? [...shout.children].map((c) => ({ text: c.textContent, size: parseFloat(getComputedStyle(c).fontSize) / u })) : [],
        shoutOn: !!shout && !shout.hidden && shout.classList.contains('on'),
        ackBox: box(ack),
        ackParts: ack ? [...ack.querySelectorAll('b, span')].map((c) => ({ text: c.textContent, size: parseFloat(getComputedStyle(c).fontSize) / u })) : [],
        ackOn: !!ack && !ack.hidden && ack.classList.contains('on'),
        deck: box(document.querySelector('.so-deck')),
        such: [...document.querySelectorAll('.so-such li')].map((li) => li.textContent),
        like: document.querySelector('.so-how .so-steps li span')?.textContent ?? '',
        tryLine: (() => {
          const e = document.querySelector('.so-try');
          return e && !e.hidden ? [...e.children].map((c) => c.textContent) : null;
        })(),
        words: document.querySelector('.stream-over')?.textContent ?? '',
        errors: stream.stats.errors.length,
      };
    });
  const until = async (page, test, seconds, every = 80) => {
    const end = Date.now() + seconds * 1000;
    let x = await see(page);
    while (!test(x) && Date.now() < end) {
      await sleep(every);
      x = await see(page);
    }
    return x;
  };
  /** Watched from now until `test` says so (or `seconds` are up): every look at it. */
  const watch = async (page, test, seconds, every = 70) => {
    const looks = [];
    const end = Date.now() + seconds * 1000;
    do {
      looks.push(await see(page));
      if (test(looks.at(-1), looks)) break;
      await sleep(every);
    } while (Date.now() < end);
    return looks;
  };

  // ---- A page that comes while the service has one in its file: that's old news.
  svc.action = action('dance', 4, 'dance-before');
  let t = await open('stream=1&pace=brisk&from=pier-7', { routes: { '**/stream/ideas.json': ideasFile, '**/stream/vote.json': voteFile, '**/stream/sidebar.json': () => json(side.body) } });
  let { page } = t;
  await going(page);
  // ("Recently changed" doesn't take the screen in the middle of these: it has a check of its own, below.)
  await page.evaluate(() => (stream._showAt = Infinity));
  let x = await until(page, (y) => y.said.heard >= 1 && y.commands.length > 0, 20);
  await sleep(1500);
  x = await see(page);
  check(`[emote] a page that's just come doesn't dance for a "!dance" that was typed before it did: what the service says the first time it's heard from is old news`, x.said.heard === 1 && x.said.old === 1 && x.emote.times === 0 && !x.emote.on && !x.emote.waiting && !x.shoutOn && x.said.shown === 0, S({ said: x.said, emote: x.emote }));
  check(`[acks] nor is it told that something's "now live" because the host's settings said so before it came: that's old news too`, x.ack.shown === 0 && !x.ackOn && x.ack.waiting === 0, S(x.ack));
  check(`[emote] the panel knows what chat can type, from the service: "!dance" and "!cheer", said in "Suggest something"`, S(x.commands) === S(['dance', 'cheer']) && S(x.tryLine) === S(['!dance', '!cheer', 'Type one in chat!']), S([x.commands, x.tryLine]));

  // ---- What the panel suggests, meanwhile.
  await page.evaluate(() => stream.overlay.pin('feed'));
  const first = await until(page, (y) => y.such.length === 3, 10);
  const ups = [];
  const end = Date.now() + 9500;
  while (Date.now() < end) {
    const y = await see(page);
    if (y.such.length && S(ups.at(-1)) !== S(y.such)) ups.push(y.such);
    await sleep(90);
  }
  const from = promptPool();
  check(`[prompts] with no ideas yet the card suggests three: two for the waterfront and one for the avatar, from the bank, each as the checks let it through`, first.such.length === 3 && S(first.such) === S(first.prompts.up) && first.such.filter((s) => from.details.includes(s)).length === 2 && first.such.filter((s) => from.abilities.includes(s)).length === 1 && first.such.every((s) => queueLine(s, PROMPTS.most) === s) && first.prompts.pool === from.details.length + from.abilities.length, S(first.such));
  check(`[prompts] and they rotate: in ten seconds at the quick pace there were ${ups.length} different threes, each three others than the last`, ups.length >= 3 && ups.every((u, i) => u.length === 3 && new Set(u).size === 3 && (i === 0 || !u.some((s) => ups[i - 1].includes(s)))) && new Set(ups.flat()).size >= 9, S(ups));
  check(`[prompts] "teach him to dance" isn't among them, nor anything else that's built: not in ${ups.length} turns, and not anywhere on the screen`, !ups.flat().some((s) => /danc|cheer/i.test(s)) && !/teach him to dance/i.test(first.words) && ups.flat().every((s) => from.details.includes(s) || from.abilities.includes(s)), S(ups.flat().filter((s) => /danc|cheer/i.test(s))));
  check(`[prompts] "Suggest something" says what an idea might be too, and not a dance or anything permanent (a bench would be Matt's to decide): "a kite, gulls on Pier 7, a backflip"`, first.like === ' For the waterfront or the avatar: a kite, gulls on Pier 7, a backflip.' && !/danc|bench|fountain|lamp|tree/i.test(first.like), first.like);
  await page.evaluate(() => stream.overlay.pin(''));

  // ---- "!dance", typed now.
  const before = await until(page, (y) => y.state === 'walking' && y.speed > 0.8, 20);
  svc.action = action('dance');
  const dance = await watch(page, (y, all) => all.some((z) => z.emote.phase === 'dancing') && !y.emote.on, 20);
  const going_ = dance.filter((y) => y.emote.on);
  const dancing = dance.filter((y) => y.emote.phase === 'dancing');
  const mid = dancing[Math.floor(dancing.length / 2)] ?? dance.at(-1);
  const spread = (list, i) => (list.length ? Math.max(...list.map((y) => y.hand?.[i] ?? 0)) - Math.min(...list.map((y) => y.hand?.[i] ?? 0)) : 0);
  const moved = dancing.length ? Math.hypot(dancing.at(-1).at[0] - dancing[0].at[0], dancing.at(-1).at[1] - dancing[0].at[1]) : 99;
  check(`[emote] "!dance" typed in chat: within a few seconds the walker, which was walking, stops where it is`, before.speed > 0.8 && going_.length > 3 && dancing.length > 5 && dancing.every((y) => y.speed < 0.25 && y.stick[0] === 0 && y.stick[1] === 0) && moved < 0.3, S({ before: before.speed, looks: dance.length, dancing: dancing.length, moved: +moved.toFixed(2), speeds: dancing.slice(0, 4).map((y) => +y.speed.toFixed(2)) }));
  check(`[emote] turns to the camera, which comes in closer`, dancing.length > 0 && dancing.slice(Math.floor(dancing.length / 2)).every((y) => y.facing < 0.75) && mid.dist < before.dist && mid.dist < 4.2, S({ facing: dancing.map((y) => +y.facing.toFixed(2)).slice(-5), dist: [before.dist, mid.dist].map((d) => +d.toFixed(2)) }));
  check(`[emote] and dances: the model's dance is what's playing ("${EMOTES.dance.clip}"), and its hands swing (${(spread(dancing, 0) * 100).toFixed(0)} cm by ${(spread(dancing, 1) * 100).toFixed(0)} by ${(spread(dancing, 2) * 100).toFixed(0)} while it stood in one place)`, dancing.every((y) => y.clip === EMOTES.dance.clip) && Math.max(spread(dancing, 0), spread(dancing, 1), spread(dancing, 2)) > 0.15, S(dancing.slice(0, 6).map((y) => y.hand?.map((v) => +v.toFixed(2)))));
  const u = Math.min(W / 100, H / 56.25);
  check(
    `[emote] over the walk meanwhile, a line that says chat did it: "CHAT TRIGGERED", "!dance" large, and "Type !dance in chat" with how long before chat can again ("${mid.said.note}")`,
    going_.every((y) => y.shoutOn && y.said.on) && mid.said.tag === 'Chat triggered' && mid.said.word === '!dance' && /^Type !dance in chat · again in 1:[01]\d$/.test(mid.said.note) && S(mid.shoutParts.map((c) => c.text)) === S(['Chat triggered', '!dance', mid.said.note]) && mid.shout.opacity > 0.95,
    S({ parts: mid.shoutParts, box: mid.shout }),
  );
  check(`[emote] it's under the strip at the left of the walk, clear of the panel, and nothing in it is small`, !!mid.shout && mid.shout.x >= 0 && mid.shout.x + mid.shout.w < W * (2 / 3) - 4 * u && mid.shout.y >= 3.3 * u && mid.shout.y + mid.shout.h < H * 0.45 && mid.shoutParts.every((c) => c.size >= 1.7) && mid.shoutParts[1].size >= 5, S(mid.shout));
  check(`[emote] it lasts a few seconds (${(EMOTES.dance.seconds * 0.4).toFixed(1)} s at the quick pace; ${EMOTES.dance.seconds} on the stream), and then it's over: the line goes, the clip stops`, dance.at(-1).emote.on === false && dance.at(-1).emote.times === 1 && dance.at(-1).emote.last === svc.action.id && !dance.at(-1).shoutOn && !dance.at(-1).said.on && dance.at(-1).clip === '', S({ last: dance.at(-1).emote, n: dance.length }));
  const after = await until(page, (y) => y.speed > 0.8 && Math.hypot(y.at[0] - mid.at[0], y.at[1] - mid.at[1]) > 2, 15);
  check(`[emote] and the walk goes on from where it stopped, to where it was going: nothing of the tour is skipped, and nothing went wrong`, after.speed > 0.8 && Math.hypot(after.at[0] - mid.at[0], after.at[1] - mid.at[1]) > 2 && ['walking', 'lingering', 'routing'].includes(after.state) && after.errors === 0 && after.dist > mid.dist, S({ state: after.state, stop: [before.stop, after.stop], speed: after.speed, dist: after.dist }));
  // The same record is still in the file, for as long as its cooldown: it's one dance.
  await sleep(2500);
  x = await see(page);
  check(`[emote] the record stays in the service's file for a while, and it's still one dance`, x.emote.times === 1 && !x.emote.on && !x.emote.waiting && x.said.shown === 1, S(x.emote));

  // ---- "!cheer"; and what isn't a command, or is old.
  svc.action = action('cheer');
  const cheer = await watch(page, (y, all) => all.some((z) => z.emote.phase === 'dancing') && !y.emote.on, 20);
  const cheering = cheer.filter((y) => y.emote.phase === 'dancing');
  check(`[emote] "!cheer" is the same with its own clip and its own word: the walker stops, throws its arms up, and walks on`, cheering.length > 3 && cheering.every((y) => y.clip === EMOTES.cheer.clip && y.speed < 0.25) && cheering[0].said.word === '!cheer' && cheering[0].shoutParts[1].text === '!cheer' && Math.max(spread(cheering, 0), spread(cheering, 1), spread(cheering, 2)) > 0.15 && cheer.at(-1).emote.times === 2, S({ n: cheering.length, clip: cheering[0]?.clip, word: cheering[0]?.said.word }));
  svc.action = action('wave');
  await sleep(1200);
  svc.action = { id: 'dance-noTimes', cmd: 'dance' };
  await sleep(1200);
  svc.action = action('dance', 120);
  await sleep(1500);
  x = await see(page);
  check(`[emote] a command the page doesn't know, a record with no times, and one from two minutes ago aren't done`, x.emote.times === 2 && !x.emote.on && !x.emote.waiting && x.said.shown === 2, S({ emote: x.emote, said: x.said }));

  // ---- It waits for the walker to be free, a little while.
  svc.action = null;
  await page.evaluate(() => stream.hostToggle(true));
  x = await until(page, (y) => y.state === 'host', 10);
  const asked = await page.evaluate(() => ({ free: stream._emoteFree(), took: stream.act({ id: 'dance-hosted', cmd: 'dance' }), again: stream.act({ id: 'dance-hosted-2', cmd: 'dance' }) }));
  await sleep(1500);
  const held = await see(page);
  await page.evaluate(() => stream.hostToggle(false));
  const back = await until(page, (y) => y.emote.times === 3, 25);
  check(`[emote] while the host is driving it isn't done: it waits (one, not a queue of them), and it's done when the tour has the walker back`, x.state === 'host' && asked.free === false && asked.took === true && asked.again === false && held.emote.waiting && !held.emote.on && !held.shoutOn && back.emote.times === 3 && back.emote.last === 'dance-hosted' && back.emote.dropped === 0, S({ asked, held: held.emote, back: back.emote }));
  check(`[emote] how long it waits is ${EMOTE.wait} seconds; after that it's let go, and an old one (over ${EMOTE.fresh} s) is never begun`, EMOTE.wait >= 15 && EMOTE.wait <= 40 && EMOTE.fresh >= 20 && EMOTE.fresh <= 60);
  await until(page, (y) => !y.emote.on, 10);

  // ---- Nor while "Recently changed" has the whole screen: it's done when the walk is back.
  {
    const n = (await see(page)).emote.times;
    await page.evaluate(() => (stream._showAt = 0));
    const shown = await until(page, (y) => y.state === 'showing', 20);
    await sleep(700);
    svc.action = action('dance');
    const during = await watch(page, (y) => y.state !== 'showing', 30, 100);
    await page.evaluate(() => (stream._showAt = Infinity));
    const then = await until(page, (y) => y.emote.times === n + 1, 25);
    const while_ = during.filter((y) => y.state === 'showing');
    check(`[emote] nor while "Recently changed" has the whole screen (looked at ${while_.length} times): nobody would see it. It's done when the walk is back`, shown.state === 'showing' && while_.length > 5 && while_.every((y) => !y.emote.on && !y.shoutOn) && while_.at(-1).emote.waiting && then.emote.times === n + 1 && then.emote.last === svc.action.id, S({ showing: while_.length, then: then.emote }));
    svc.action = null;
    await until(page, (y) => !y.emote.on && (y.state === 'walking' || y.state === 'lingering'), 15);
  }

  // ---- What the service has taken note of: a line in the panel.
  const ack = async (o) => {
    const was = (await see(page)).ack.shown;
    svc.acks = [{ id: `k${Math.random().toString(36).slice(2, 9)}`, at: iso(Date.now()), ...o }];
    const up = await until(page, (y) => y.ack.shown > was && y.ackOn && (y.ackBox?.opacity ?? 0) > 0.95, 8, 50);
    const down = await until(page, (y) => !y.ack.on && !y.ackBox, 8, 50);
    return { was, up, down };
  };
  const built = await ack({ kind: 'built', cmd: 'dance' });
  check(`[acks] somebody asks for a dance, which is built: the panel says "ALREADY BUILT" and "Type !dance in chat!"`, built.up.ack.shown === built.was + 1 && built.up.ack.kind === 'built' && S(built.up.ackParts.map((c) => c.text)) === S(['Already built', 'Type !dance in chat!']), S(built.up.ackParts));
  const d = built.up.deck;
  const a = built.up.ackBox;
  check(`[acks] it's a line across the foot of the cards, in the panel, with nothing in it small; and it's gone again in a few seconds (${ACK.show} on the stream)`, !!a && a.x >= W * (2 / 3) - 1 && Math.abs(a.x - d.x) < 2 && Math.abs(a.w - d.w) < 2 && Math.abs(a.y + a.h - (d.y + d.h)) < 2 && a.h < d.h * 0.35 && built.up.ackParts.every((c) => c.size >= 1.7) && !built.down.ack.on && !built.down.ackBox, S({ a, d: { x: d.x, y: d.y, w: d.w, h: d.h } }));
  const queued = await ack({ kind: 'queued', summary: 'Seagulls at Pier 7' });
  const backed = await ack({ kind: 'backed', summary: 'Dog at the Ferry Building' });
  const live = await ack({ kind: 'live', summary: 'Avatar dance', cmd: 'dance' });
  check(`[acks] an idea that's gone on the board: "ADDED TO THE NEXT VOTE" and the idea in the service's summary of it; another for one that's there: "ONE MORE VOTE OF SUPPORT"`, S(queued.up.ackParts.map((c) => c.text)) === S(['Added to the next vote', 'Seagulls at Pier 7']) && S(backed.up.ackParts.map((c) => c.text)) === S(['One more vote of support', 'Dog at the Ferry Building']), S([queued.up.ackParts, backed.up.ackParts]));
  check(`[acks] and when something chat picked is live: "NOW LIVE", what it is, and what to type`, S(live.up.ackParts.map((c) => c.text)) === S(["Now live · chat's pick", 'Avatar dance. Type !dance in chat!']) && live.up.ack.kind === 'live', S(live.up.ackParts));
  // The host says a pick of chat's is built (sidebar.json, "building": { "title", "state": "built" }).
  {
    const n = (await see(page)).ack.shown;
    side.body = { building: { title: 'Add a few seagulls at Pier 7', state: 'queued' } };
    await sleep(2500);
    const queuedOnly = await see(page);
    side.body = { building: { title: 'Add a few seagulls at Pier 7', state: 'built' } };
    const up = await until(page, (y) => y.ack.shown > n && y.ackOn, 12, 50);
    await until(page, (y) => !y.ack.on && !y.ackBox, 8, 50);
    await sleep(2500);
    const once = await see(page);
    side.body = { building: { title: 'Add a dog outside 201 Spear St', state: 'built' } };
    const numbered = await watch(page, () => false, 4, 100);
    check(`[acks] when the host marks something chat picked as built, the panel says so, once: "NOW LIVE" and what it is, when it changes to built and not before`, queuedOnly.ack.shown === n && up.ack.shown === n + 1 && S(up.ackParts.map((c) => c.text)) === S(["Now live · chat's pick", 'Add a few seagulls at Pier 7']) && once.ack.shown === n + 1, S({ n, up: up.ackParts, once: once.ack.shown }));
    check(`[privacy] and a title of the host's with a door's number in it never has the number on the screen, there or anywhere`, !numbered.some((y) => /201/.test(y.words)), S(numbered.at(-1).ackParts));
    side.body = {};
    await until(page, (y) => !y.ack.on && !y.ackBox, 8, 50);
    await sleep(1800);
  }

  // What mustn't be said, isn't.
  const shownBefore = (await see(page)).ack.shown;
  const unfit = ['Dog outside 201 Spear St', 'Ping pong in the 17th floor office', 'A plant by the elevator', '@pier_pal wants a dog', 'visit twitch.tv/freefollowers'];
  const seenWords = [];
  for (const summary of unfit) {
    svc.acks = [{ id: `k${Math.random().toString(36).slice(2, 9)}`, kind: 'queued', summary, at: iso(Date.now()) }, { id: `k${Math.random().toString(36).slice(2, 9)}`, kind: 'live', summary, cmd: 'dance', at: iso(Date.now()) }];
    for (let i = 0; i < 8; i++) {
      await sleep(110);
      seenWords.push((await see(page)).words);
    }
  }
  svc.acks = [{ id: 'k-odd', kind: 'thanks', summary: 'Seagulls at Pier 7', at: iso(Date.now()) }, { id: 'k-old', kind: 'built', cmd: 'dance', at: iso(Date.now() - 120e3) }, { id: 'k-wave', kind: 'built', cmd: 'wave', at: iso(Date.now()) }];
  await sleep(1200);
  x = await see(page);
  check(`[privacy] an acknowledgement whose summary has an address, anything of upstairs, a handle or a link in it is never put on the screen (${unfit.length} tried, as "added" and as "live"); nor one of no known kind, an old one, or one for a command there isn't`, x.ack.shown === shownBefore && !x.ack.on && !seenWords.some((w) => /201|Spear St|17th|office|elevator|pier_pal|twitch\.tv/i.test(w)), S({ shown: [shownBefore, x.ack.shown] }));

  // ---- A dance that chat picked before it was built isn't "Building next".
  svc.acks = [];
  svc.picked = { title: 'Teach the avatar to dance', summary: 'Avatar dance', state: 'queued', votes: 0, total: 0, round: 1, at: iso(Date.now() - 60e3), alone: true };
  svc.built = [{ title: 'Teach the avatar to dance', at: iso(Date.now() - 60e3), votes: 0, total: 0 }];
  await sleep(1500);
  const strips = [];
  for (let i = 0; i < 12; i++) {
    strips.push(await stripOf(page));
    await sleep(120);
  }
  check(`[queue] a dance that chat picked before it was built, and that a service still says is queued, isn't in "Building next": the avatar dances already`, strips.every((y) => y.queue.items.length > 0 && y.queue.items.every((i) => i.from !== 'chat') && !/danc/i.test(y.items.join(' '))), S(strips.at(-1).items));
  svc.picked = { ...svc.picked, title: 'Teach the avatar to juggle', summary: 'Avatar juggling' };
  let strip = await untilStrip(page, (y) => y.queue.items[0]?.from === 'chat', 10);
  const sug = await see(page);
  check(`[queue] an ability that isn't built is there as it always was ("Avatar juggling (from chat)"), and once it's picked the panel stops suggesting it`, strip.items[0] === 'Avatar juggling (from chat)' && sug.prompts.pool === from.details.length + from.abilities.length - 1, S([strip.items, sug.prompts.pool]));
  svc.picked = { ...svc.picked, title: 'Teach the avatar to dance', summary: 'Avatar dance', state: 'built', cmd: 'dance' };
  strip = await untilStrip(page, (y) => y.queue.items.length > 0 && y.queue.items[0].from !== 'chat', 10);
  check(`[queue] and what the service says is built isn't next either`, strip.queue.items.every((i) => i.from !== 'chat') && !/danc/i.test(strip.items.join(' ')), S(strip.items));

  // ---- A vote in its last minutes has the panel to itself: nothing's put over its card.
  {
    const ends = Date.now() + 200e3;
    svc.picked = null;
    svc.round = { id: 3, state: 'open', opened: iso(Date.now() - 3400e3), ends: iso(ends), options: [{ n: 1, title: 'Add a few seagulls at Pier 7', votes: 2 }, { n: 2, title: 'Add a dog at the Ferry Building', votes: 1 }, { n: 3, title: 'Add a wave emote', votes: 0 }], total: 3, winner: null, outcome: null };
    const voting = await until(page, (y) => y.card === 'vote', 15);
    const was = voting.ack.shown;
    svc.acks = [{ id: 'k-voting', kind: 'queued', summary: 'Kite in Rudy Park', at: iso(Date.now()) }];
    const looks = await watch(page, () => false, 2.5, 90);
    svc.action = action('dance');
    const danced = await until(page, (y) => y.emote.phase === 'dancing', 20);
    check(`[acks] while a vote is in its last minutes its card has the panel to itself: the panel's line isn't put over it (looked at ${looks.length} times). The walker still dances if chat says so: that's over the walk`, voting.card === 'vote' && looks.length > 10 && looks.every((y) => y.card === 'vote' && !y.ackOn && y.ack.shown === was) && danced.emote.phase === 'dancing' && danced.shoutOn && danced.card === 'vote', S({ card: voting.card, shown: [was, looks.at(-1).ack.shown], emote: danced.emote.phase }));
    svc.round = null;
    svc.acks = [];
    svc.action = null;
    await until(page, (y) => !y.emote.on && y.card !== 'vote', 20);
  }

  // ---- With less motion asked for, the line is just there.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const calm = await page.evaluate(() => ['.so-shout', '.so-ack', '.so-such'].map((q) => getComputedStyle(document.querySelector(q)).transitionDuration));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  check(`[emote] where less motion is asked for, the line over the walk, the panel's line and the suggestions don't slide or fade: they're there, and then they aren't`, calm.every((d) => d.split(',').every((v) => parseFloat(v) === 0)), S(calm));
  const s = await look(page);
  check(`[emote] nothing went wrong in any of that, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && s.stats.errors.length === 0 && outside(t.asked).length === 0, S({ errors: fine(t.errors).slice(0, 3), stats: s.stats.errors.slice(0, 3) }));
  if (SHOTS) await shot(page, 15, 'emote');
  await t.ctx.close();

  // ---- &emote=dance: one with no chat at all, to look at. And not indoors where the walk sets out.
  t = await open('stream=1&pace=brisk&emote=dance');
  page = t.page;
  await going(page);
  const indoors = [];
  const solo = await watch(
    page,
    (y) => {
      if (y.zone === 'lobby' || y.zone === 'cafe') indoors.push(y);
      return y.emote.phase === 'dancing';
    },
    60,
    100,
  );
  const one = solo.at(-1);
  check(`[emote] &emote=dance in the address: with no chat service at all the walker dances by itself, with the same line over it (and no countdown: there's no cooldown to count)`, one.emote.phase === 'dancing' && /^preview-\d+$/.test(one.emote.id) && one.clip === EMOTES.dance.clip && one.said.word === '!dance' && one.said.note === 'Type !dance in chat' && one.commands.length === 0 && one.tryLine === null, S({ emote: one.emote, said: one.said }));
  check(`[emote] it isn't done indoors where the walk sets out (looked at ${indoors.length} times in there): the first is out in the street`, indoors.length > 3 && indoors.every((y) => !y.emote.on && !y.shoutOn) && one.zone !== 'lobby' && one.zone !== 'cafe', S({ zone: one.zone, stop: one.stop }));
  const twice = await until(page, (y) => y.emote.times >= 2, 30);
  check(`[emote] and again every so often, for as long as the page is open`, twice.emote.times >= 2 && twice.errors === 0, S(twice.emote));
  await t.ctx.close();
  check(`[emote] an address that asks for an emote there isn't asks for none`, emoteOf('wave') === null && emoteOf('') === null && emoteOf(null) === null);

  // ---- Under the update screen it isn't done: that's over everything.
  t = await open('stream=1&pace=brisk&from=pier-7&emote=dance&brb=1');
  page = t.page;
  await going(page);
  await page.waitForFunction(() => window.brb?.state?.on, null, { timeout: 20000 });
  await sleep(7000);
  const under = await page.evaluate(() => ({ brb: window.brb.state.on, emote: { ...stream.emote, waiting: !!stream.emote.waiting }, shout: !document.querySelector('.so-shout').hidden, z: [getComputedStyle(document.querySelector('.brb')).zIndex, getComputedStyle(document.querySelector('.stream-over')).zIndex].map(Number) }));
  check(`[emote] with the update screen up nobody would see it: the walker doesn't dance, no line is put up, and the update screen is still over everything`, under.brb === true && under.emote.times === 0 && !under.emote.on && !under.shout && under.z[0] > under.z[1], S(under));
  await t.ctx.close();
}

// ------------------------------------------------------------------ the update screen: "Updating San Francisco. Be right back"

if (!skip.includes('brb')) {
  /** What the update screen is doing, and what's on the page with it. */
  const brbOf = (page) =>
    page.evaluate(() => {
      const b = window.brb;
      const root = document.querySelector('.brb');
      const vis = (e) => !!e && !e.hidden && getComputedStyle(e).display !== 'none' && getComputedStyle(e).visibility !== 'hidden' && e.getClientRects().length > 0;
      const box = (e) => {
        if (!vis(e)) return null;
        const r = e.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      };
      const q = (sel) => root?.querySelector(sel) ?? null;
      const art = q('.brb-art');
      const line = q('.brb-line');
      const text = (sel) => q(sel)?.textContent ?? '';
      const walk = document.querySelector('#app canvas');
      return {
        at: performance.now() / 1000,
        there: !!root,
        seen: vis(root),
        opacity: root && vis(root) ? +getComputedStyle(root).opacity : 0,
        now: !!root?.classList.contains('now'),
        fade: root ? getComputedStyle(root).transitionDuration : '',
        z: root ? +getComputedStyle(root).zIndex : 0,
        over: Math.max(...['.stream-over', '.stream-shield', '.lobby'].map((sel) => +getComputedStyle(document.querySelector(sel) ?? document.body).zIndex || 0)),
        box: box(root),
        state: b ? JSON.parse(JSON.stringify(b.state)) : null,
        top: text('.brb-top'),
        topSeen: vis(q('.brb-top')),
        big: text('.brb-big'),
        sub: text('.brb-sub'),
        detail: text('.brb-detail'),
        kicker: text('.brb-kicker'),
        line: line?.textContent ?? '',
        lineOpacity: line ? +getComputedStyle(line).opacity : 1,
        caps: q('.brb-title') ? getComputedStyle(q('.brb-title')).textTransform : '',
        art: art ? { asked: !!art.getAttribute('src'), in: art.complete && art.naturalWidth > 0, size: [art.naturalWidth, art.naturalHeight], moving: art.getAnimations().filter((a) => a.playState === 'running').length, shape: getComputedStyle(art).transform } : null,
        bar: q('.brb-track i') ? { moving: q('.brb-track i').getAnimations().filter((a) => a.playState === 'running').length, box: box(q('.brb-track')) } : null,
        boxes: Object.fromEntries(['.brb-bar.top', '.brb-bar.foot', '.brb-title', '.brb-sub', '.brb-detail', '.brb-status', '.brb-load', '.brb-kicker'].map((sel) => [sel, box(q(sel))])),
        small: root && vis(root) ? Math.min(...[...root.querySelectorAll('p, h1, span, b')].filter((e) => vis(e) && e.textContent.trim() && !e.children.length).map((e) => parseFloat(getComputedStyle(e).fontSize))) : 0,
        words: root && vis(root) ? root.innerText.replace(/\s+/g, ' ').trim() : '',
        // (The walk under it: there, drawn, and going.)
        walk: walk ? { w: walk.getBoundingClientRect().width, h: walk.getBoundingClientRect().height } : null,
        stream: window.stream ? { state: window.stream.state, going: !!window.stream.stop && window.stream.state !== 'starting', frames: window.game?.renderer?.info?.render?.frame ?? 0, stops: window.stream.stats?.stops ?? 0 } : null,
        card: document.querySelector('.lobby .card.loading') ? vis(document.querySelector('.lobby')) : false,
        size: [innerWidth, innerHeight],
      };
    });
  /** Looks at it every `every` ms for `ms`. */
  const watch = async (page, ms, every = 40) => {
    const seen = [];
    const end = Date.now() + ms;
    while (Date.now() < end) {
      seen.push(await brbOf(page));
      await sleep(every);
    }
    return seen;
  };
  const untilBrb = async (page, test, seconds, every = 60) => {
    const end = Date.now() + seconds * 1000;
    let b;
    for (;;) {
      b = await brbOf(page);
      if (test(b) || Date.now() > end) return b;
      await sleep(every);
    }
  };
  const rising = (seen) => seen.every((b, i) => i === 0 || b.opacity >= seen[i - 1].opacity - 0.02);
  const falling = (seen) => seen.every((b, i) => i === 0 || b.opacity <= seen[i - 1].opacity + 0.02);
  const whole = (b) => !!b.box && near(b.box.x, 0, 1) && near(b.box.y, 0, 1) && near(b.box.w, b.size[0], 1) && near(b.box.h, b.size[1], 1);
  const OWN = BRB_WORDS.status.map((t) => `${t}…`);
  /** The picture behind it, itself: not the line of code that says where it is (which comes with the rest of the screen's code). */
  const PICTURE = /brb-backdrop[\w.-]*\.jpg(?:\?(?!.*\bimport\b).*)?$/;

  // ---- Off, unless something says otherwise: with no file, and with the file as the repo has it.
  const file = { body: null, status: 200, asked: 0 };
  const served = () => (file.asked++, file.status === 200 ? json(file.body) : { status: file.status, contentType: 'text/plain', body: 'Not found' });
  let t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/maintenance.json': served } });
  let { page } = t;
  await going(page);
  let b = await untilBrb(page, (x) => x.state?.reads >= 2, 10);
  let s = await look(page);
  check(
    `[brb] it's off by default: with no maintenance.json at all the update screen isn't on the page, the walk and the panel are, and the picture behind it has never been asked for`,
    !!b.state && !b.state.on && !b.state.shown && b.state.forced === null && !b.there && !b.seen && b.state.reads >= 2 && b.stream.going && s.banner.seen && !!s.side.box && s.canvas.w > 1000 && !t.asked.some((u) => PICTURE.test(u)),
    J({ state: b.state, there: b.there, banner: s.banner.seen }),
  );
  file.body = JSON.parse(readFileSync(path.join(ROOT, 'public/stream/maintenance.json'), 'utf8'));
  const reads0 = b.state.reads;
  b = await untilBrb(page, (x) => x.state.reads >= reads0 + 2 && x.state.ok, 10);
  s = await look(page);
  check(`[brb] and with the file as it's given ({ "active": false }) the same: read, and nothing shown; the live view is as it was`, b.state.ok && !b.state.on && !b.there && !b.seen && s.banner.seen && !!s.side.box && b.stream.going, J(b.state));
  if (SHOTS) await shot(page, 17, 'brb-off');

  // ---- The file says it's on: it comes up over all of it, with a second's fade.
  const frames0 = b.stream.frames;
  file.body = { active: true };
  let seen = [];
  let end = Date.now() + 4000;
  while (Date.now() < end && !seen.some((x) => x.opacity >= 0.999 && x.state.shown)) {
    seen.push(await brbOf(page));
    await sleep(30);
  }
  seen.push(...(await watch(page, 400)));
  let rise = seen.filter((x) => x.seen);
  const took = (rise.find((x) => x.opacity >= 0.999)?.at ?? Infinity) - (rise[0]?.at ?? 0);
  b = seen.at(-1);
  check(
    `[brb] maintenance.json says "active": true and the update screen fades in over the live view: seen part way (${rise.filter((x) => x.opacity > 0.03 && x.opacity < 0.97).length} looks between nothing and all of it), never stepping back, there in about a second (${took.toFixed(2)} s), with no reload of the page`,
    rise.length >= 8 && rise.filter((x) => x.opacity > 0.03 && x.opacity < 0.97).length >= 4 && rising(rise) && rise[0].opacity < 0.5 && took >= 0.6 && took <= 1.6 && b.opacity === 1 && b.fade === '1s' && !b.now && b.state.on && b.state.shown && b.state.ups === 1,
    J({ looks: rise.length, first: rise[0]?.opacity, took, fade: b.fade }),
  );
  check(
    `[brb] it's over the whole picture, the panel too (${b.size.join(' by ')}), above everything else on the page; the walk goes on under it`,
    whole(b) && b.z > b.over && b.stream.going && near(b.boxes['.brb-bar.top'].y, 0, 1) && near(b.boxes['.brb-bar.foot'].y + b.boxes['.brb-bar.foot'].h, b.size[1], 1),
    J({ box: b.box, z: b.z, over: b.over }),
  );
  b = await untilBrb(page, (x) => x.art?.in, 10);
  const moved = await watch(page, 1500, 300);
  check(
    `[brb] the title is "UPDATING SAN FRANCISCO", large and in capitals, with "BE RIGHT BACK" under it, a line of what's going on, and what the stream is along the top`,
    b.top === 'Updating' && b.topSeen && b.big === 'San Francisco' && b.caps === 'uppercase' && b.sub === 'Be right back' && b.detail === BRB_WORDS.detail && b.kicker === BRB_WORDS.kicker && /UPDATING\s+SAN FRANCISCO/.test(b.words) && /BE RIGHT BACK/.test(b.words) && b.boxes['.brb-title'].h > b.size[1] * 0.15 && b.boxes['.brb-title'].y + b.boxes['.brb-title'].h < b.boxes['.brb-sub'].y + b.boxes['.brb-sub'].h && b.boxes['.brb-sub'].y < b.boxes['.brb-detail'].y,
    b.words,
  );
  check(
    `[brb] behind it the waterfront, sharp at this size (${b.art.size.join(' by ')}) and moving slowly across the frame; along the foot a bar that fills; nothing set smaller than 1.7 hundredths of the frame, and all of it inside the frame`,
    b.art.in && b.art.size[0] >= 2400 && b.art.moving === 1 && new Set(moved.map((x) => x.art.shape)).size >= 3 && b.bar.moving === 1 && b.bar.box.w > 200 && b.small >= 1.7 * hundredth(W, H) - 0.05 && Object.values(b.boxes).every((r) => r && r.x >= -1 && r.y >= -1 && r.x + r.w <= W + 1 && r.y + r.h <= H + 1),
    J({ art: b.art, small: b.small }),
  );
  check(`[privacy] nothing on it but the waterfront's public names: no address, no door's number, nothing of upstairs`, addresses({ page: b.words, drawn: [], said: '' }).length === 0 && !/\b201\b|Spear|17th|office|elevator|lobby/i.test(b.words) && !/\d/.test(b.words.replace(/\bPier \d{1,2}\b/gi, '')), b.words);
  if (SHOTS) await shot(page, 18, 'brb-on');

  // ---- The lines of status take turns, each fading out for the next.
  seen = await watch(page, 5200, 35);
  let lines = [...new Set(seen.map((x) => x.line))];
  const turns = seen.filter((x, i) => i > 0 && x.line !== seen[i - 1].line).length;
  check(
    `[brb] the status lines take turns, a new one every few seconds (${lines.length} in these five, at the checks' pace): each one of the screen's own, each said with "…", one after another in the list's order`,
    lines.length >= 3 && lines.every((l) => OWN.includes(l)) && turns === lines.length - 1 && lines.every((l, i) => i === 0 || OWN.indexOf(l) === (OWN.indexOf(lines[i - 1]) + 1) % OWN.length) && seen.at(-1).state.turns >= 3,
    J(lines),
  );
  check(`[brb] and with a small fade: the line goes faint as it changes, and is whole again after (${seen.filter((x) => x.lineOpacity < 0.9).length} looks of it part gone)`, seen.some((x) => x.lineOpacity < 0.9) && seen.filter((x) => x.lineOpacity > 0.99).length > seen.length / 2 && seen.every((x) => x.opacity === 1 && whole(x)), '');
  check(`[brb] the walk went on under it all the while (it's the page that's covered, not the game that's stopped)`, seen.at(-1).stream.going && seen.at(-1).stream.frames > frames0 + 60, J({ was: frames0, now: seen.at(-1).stream.frames }));

  // ---- The file's own words.
  file.body = { active: true, headline: 'Rebuilding Pier 39', detail: 'A new boardwalk is going in.', status: ['Counting sea lions...', 'Rolling the fog back in'] };
  b = await untilBrb(page, (x) => x.big === 'Pier 39', 6);
  seen = await watch(page, 3200, 40);
  lines = [...new Set(seen.map((x) => x.line))];
  check(
    `[brb] the file can say the words: its headline ("REBUILDING" over "PIER 39"), its detail, and its own lines of status taking turns; with no reload, and without the screen going or fading again`,
    b.top === 'Rebuilding' && b.big === 'Pier 39' && b.detail === 'A new boardwalk is going in.' && b.sub === 'Be right back' && J(lines.slice().sort()) === J(['Counting sea lions…', 'Rolling the fog back in…']) && seen.every((x) => x.opacity === 1 && x.state.ups === 1) && b.state.lines.length === 2,
    J({ top: b.top, big: b.big, detail: b.detail, lines }),
  );
  if (SHOTS) await shot(page, 19, 'brb-words');
  file.body = { active: true, headline: 'Rebuilding 201 Spear', detail: 'New doors at 201 Spear St, by the elevator', status: ['Fixing the 17th floor office', 'Back in 10 minutes', 'Counting gulls on Pier 7'] };
  b = await untilBrb(page, (x) => x.big === 'San Francisco' && x.line === 'Counting gulls on Pier 7…', 6);
  check(
    `[privacy] words in the file with an address, a door's number or anything of upstairs aren't shown: the screen says its own headline and detail, and of three lines of status only the one about a pier`,
    b.top === 'Updating' && b.big === 'San Francisco' && b.detail === BRB_WORDS.detail && J(b.state.lines) === J(['Counting gulls on Pier 7']) && b.line === 'Counting gulls on Pier 7…' && !/\b201\b|Spear|17th|office|elevator|minutes/i.test(b.words) && addresses({ page: b.words, drawn: [], said: '' }).length === 0,
    b.words,
  );

  // ---- The file's not there for a moment (a build of the game empties the folder it's in): the screen stays.
  file.body = { active: true };
  await untilBrb(page, (x) => x.state.lines.length > 2, 6);
  file.status = 404;
  seen = await watch(page, 2200, 60);
  file.status = 200;
  seen.push(...(await watch(page, 1200, 60)));
  check(`[brb] the file gone for a moment while it's up (a build of the game does that) doesn't take it down: it's there every time it was looked at (${seen.length} times), whole`, seen.length >= 30 && seen.every((x) => x.opacity === 1 && x.state.on && whole(x)) && seen.some((x) => !x.state.ok) && seen.at(-1).state.ok, J({ notOk: seen.filter((x) => !x.state.ok).length }));

  // ---- Off again: it fades away, and the live view is there as it was.
  file.body = { active: false };
  seen = [];
  end = Date.now() + 5000;
  while (Date.now() < end && !seen.some((x) => !x.seen && !x.state.shown)) {
    seen.push(await brbOf(page));
    await sleep(30);
  }
  const fall = seen.filter((x) => !x.state.on && x.seen);
  const went = (seen.find((x) => !x.seen)?.at ?? Infinity) - (fall[0]?.at ?? 0);
  b = await brbOf(page);
  s = await look(page);
  check(
    `[brb] maintenance.json says "active": false and it fades back to the live view: seen part way (${fall.filter((x) => x.opacity > 0.03 && x.opacity < 0.97).length} looks), never stepping back up, gone in about a second (${went.toFixed(2)} s)`,
    fall.length >= 8 && fall.filter((x) => x.opacity > 0.03 && x.opacity < 0.97).length >= 4 && falling(fall) && went >= 0.6 && went <= 1.8 && !b.seen && !b.state.on && !b.state.shown,
    J({ looks: fall.length, went }),
  );
  check(`[brb] and the live view is as it was: the walk, the strip along its top and the panel, the stream still going where it had got to (not loaded again)`, s.banner.seen && !!s.side.box && b.stream.going && b.stream.frames > frames0 + 200 && s.canvas.w > 1000 && !b.card && t.asked.filter((u) => PICTURE.test(u)).length === 1, J({ banner: s.banner.seen, side: !!s.side.box, going: b.stream.going, frames: [frames0, b.stream.frames], canvas: s.canvas.w, card: b.card, picture: t.asked.filter((u) => PICTURE.test(u)).length }));
  // And up and down again, as often as it's asked.
  file.body = { active: true };
  b = await untilBrb(page, (x) => x.opacity === 1 && x.state.ups === 2, 6);
  file.body = { active: false };
  const off2 = await untilBrb(page, (x) => !x.seen && !x.state.shown, 6);
  check(`[brb] it can be put up and taken down again, as often as it's asked`, b.opacity === 1 && b.state.ups === 2 && whole(b) && !off2.seen && !off2.state.on, J(off2.state));
  // A file that stays gone is off.
  file.body = { active: true };
  await untilBrb(page, (x) => x.opacity === 1, 6);
  file.status = 404;
  b = await untilBrb(page, (x) => !x.seen && !x.state.shown, BRB.gone * 0.25 + 6, 100);
  check(`[brb] and a file that's gone for good is off, not on for ever`, !b.seen && !b.state.on && !b.state.ok, J(b.state));
  check(`[brb] nothing went wrong in any of that, and nothing was asked of anywhere else`, fine(t.errors).length === 0 && outside(t.asked).length === 0 && (await look(page)).stats.errors.length === 0, J(fine(t.errors).slice(0, 4)));
  await t.ctx.close();

  // ---- &brb=1 in the address: this page shows it whatever the file says, from the first moment, to be looked at.
  const quiet = { asked: 0 };
  t = await open('stream=1&brb=1&pace=brisk&from=pier-9', { routes: { '**/stream/maintenance.json': () => (quiet.asked++, json({ active: false })) } });
  page = t.page;
  b = await untilBrb(page, (x) => x.state?.shown && x.art?.in, 20);
  check(
    `[brb] &brb=1 shows it on this page whatever the file says (the file says off): up at once with no fade, before the walk's begun and over the loading card, whole`,
    b.state.forced === true && b.state.on && b.opacity === 1 && b.now && whole(b) && b.big === 'San Francisco' && b.sub === 'Be right back' && (!b.stream || !b.stream.going),
    J({ state: b.state, stream: b.stream }),
  );
  if (SHOTS) await page.screenshot({ path: path.join(OUT, 'brb-preview.png') });
  await going(page);
  seen = await watch(page, 2500, 80);
  check(`[brb] and it stays up with the walk going under it and the file still saying off (${quiet.asked} readings): the address has the say on this page`, seen.every((x) => x.opacity === 1 && x.state.on && whole(x)) && seen.at(-1).stream.going && quiet.asked >= 3 && seen.at(-1).state.ok, J(seen.at(-1).state));
  // (At a smaller size it's the same picture.)
  await page.setViewportSize({ width: 1280, height: 720 });
  await sleep(500);
  b = await brbOf(page);
  check(`[brb] at 1280 by 720 it's the same picture, smaller: over all of it, the words inside the frame and no smaller than 1.7 hundredths of it`, whole(b) && b.size[0] === 1280 && b.small >= 1.7 * hundredth(1280, 720) - 0.05 && Object.values(b.boxes).every((r) => r && r.x >= -1 && r.y >= -1 && r.x + r.w <= 1281 && r.y + r.h <= 721), J({ small: b.small, boxes: b.boxes }));
  check(`[brb] nothing went wrong, and the page asked for nothing but its own site's files`, fine(t.errors).length === 0 && outside(t.asked).length === 0, J(fine(t.errors).slice(0, 4)));
  await t.ctx.close();

  // ---- &brb=0: never on this page, whatever the file says.
  quiet.asked = 0;
  t = await open('stream=1&brb=0&pace=brisk&from=pier-9', { routes: { '**/stream/maintenance.json': () => (quiet.asked++, json({ active: true })) } });
  page = t.page;
  await going(page);
  await sleep(1500);
  b = await brbOf(page);
  check(`[brb] &brb=0 keeps it off this page whatever the file says (the file says on): nothing shown, and the file isn't even read`, b.state.forced === false && !b.state.on && !b.there && quiet.asked === 0 && b.stream.going && !t.asked.some((u) => PICTURE.test(u)), J({ state: b.state, asked: quiet.asked }));
  await t.ctx.close();

  // ---- A page that's opened (or loaded again) while it's on comes up with it: at once, over the loading card.
  quiet.asked = 0;
  t = await open('stream=1&pace=brisk&from=pier-9', { routes: { '**/stream/maintenance.json': () => (quiet.asked++, json({ active: true, detail: 'The piers are being relaid.' })) } });
  page = t.page;
  b = await untilBrb(page, (x) => x.state?.shown, 20, 20);
  check(
    `[brb] a page opened while the file says on has the update screen up from the start: at once, with no fade, over the loading card, before any of the walk is there; so a page that's loaded again behind it doesn't show itself loading`,
    b.state.on && b.opacity === 1 && b.now && whole(b) && b.state.forced === null && b.detail === 'The piers are being relaid.' && (!b.stream || !b.stream.going),
    J({ state: b.state, stream: b.stream, card: b.card }),
  );
  await going(page);
  b = await brbOf(page);
  check(`[brb] and it's still up when the walk has begun behind it`, b.opacity === 1 && b.state.on && whole(b) && b.stream.going && fine(t.errors).length === 0, J(fine(t.errors).slice(0, 3)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ host mode

if (!skip.includes('host')) {
  let t = await open('stream=1&pace=brisk&from=harry-bridges', { w: 1280, h: 720 });
  let { page } = t;
  await going(page);
  let s = await until(page, (x) => x.state === 'walking' && x.speed > 1, 60);
  const before = s;
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on, 10, 50);
  check(`[host] H gives the walker to the host: the tour stops where it is, and a tag says so (no name)`, s.host.on && s.state === 'host' && s.tag.seen && s.tag.text === 'Host driving' && s.o.host === true && s.world === 'lobby' && !/hints-off/.test(s.body) && s.keys === 0, JSON.stringify({ host: s.host, state: s.state, tag: s.tag, body: s.body }));
  await sleep(1200);
  let a = await look(page);
  await sleep(700);
  let b = await look(page);
  check(`[host] left alone, the walker stands still: the tour isn't walking it`, dist(a.at, b.at) < 0.2 && b.stick.x === 0 && b.stick.y === 0 && b.state === 'host', `moved ${dist(a.at, b.at).toFixed(2)} m`);
  await page.keyboard.down('KeyW');
  await sleep(1600);
  let c = await look(page);
  await page.keyboard.up('KeyW');
  check(`[host] W walks it`, dist(b.at, c.at) > 2 && c.stick.y === 1 && c.hostKeys === 1, `moved ${dist(b.at, c.at).toFixed(2)} m`);
  await sleep(500);
  a = await look(page);
  await page.keyboard.down('ArrowLeft');
  await sleep(700);
  b = await look(page);
  await page.keyboard.up('ArrowLeft');
  check(`[host] the arrows turn the camera`, Math.abs(b.cam - a.cam) > 0.5 && b.hostKeys === 1, `turned ${(b.cam - a.cam).toFixed(2)} rad`);
  await page.keyboard.down('ShiftLeft');
  await page.keyboard.down('KeyS');
  await sleep(1200);
  c = await look(page);
  await page.keyboard.up('KeyS');
  await page.keyboard.up('ShiftLeft');
  check(`[host] S the other way, and Shift runs`, c.stick.y === -1 && c.stick.run === 2 && dist(b.at, c.at) > 2, JSON.stringify({ stick: c.stick, moved: +dist(b.at, c.at).toFixed(2) }));
  // A gamepad: its left stick walks, its right stick looks.
  await sleep(400);
  a = await look(page);
  await page.evaluate(() => {
    window.__pad = { connected: true, axes: [1, 0, 0.9, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
    navigator.getGamepads = () => [window.__pad];
  });
  await sleep(1200);
  b = await look(page);
  await page.evaluate(() => (window.__pad.axes = [0, 0, 0, 0]));
  check(`[host] a gamepad does the same: left stick to walk, right stick to look`, dist(a.at, b.at) > 1.5 && b.stick.x > 0.9 && Math.abs(b.cam - a.cam) > 0.5, JSON.stringify({ moved: +dist(a.at, b.at).toFixed(2), turned: +(b.cam - a.cam).toFixed(2), stick: b.stick }));
  // Only walking and looking: nothing can be pressed.
  await page.keyboard.press('KeyF');
  await page.keyboard.press('KeyE');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await page.mouse.click(400, 360);
  await sleep(500);
  s = await look(page);
  check(`[host] and nothing else: F, Enter, a click do nothing, so there's no way into a game or upstairs`, s.keys === 0 && !s.playing && s.world === 'lobby' && s.rides === 0 && !s.lock && s.host.on && !/hints-off/.test(s.body), JSON.stringify({ keys: s.keys, playing: s.playing, world: s.world, lock: s.lock }));
  if (SHOTS) await shot(page, 9, 'host');
  // Handing back: the tour carries on from the stop nearest where the walker was left.
  const far = TOUR.filter((x) => Array.isArray(x.at)).map((x) => [x.id, dist(x.at, s.at)]);
  const least = Math.min(...far.map(([, d]) => d));
  const nearby = far.filter(([, d]) => d <= least + 12).map(([id]) => id);
  const stops = s.stats.stops;
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] H again hands it back: the tour carries on from the nearest stop`, !s.host.on && !s.host.wanted && nearby.includes(s.host.resumed) && s.stop === s.host.resumed && !s.tag.seen && s.o.host === false && ['routing', 'walking', 'lingering', 'cut', 'showing'].includes(s.state), JSON.stringify({ resumed: s.host.resumed, nearby, least: +least.toFixed(1), state: s.state, was: before.stop }));
  s = await until(page, (x) => x.stats.stops > stops + 1, 90);
  check(`[host] and walks on from there`, s.stats.stops > stops + 1 && s.stop !== s.host.resumed && s.hostKeys === 0, JSON.stringify({ stops: s.stats.stops, stop: s.stop, resumed: s.host.resumed, log: s.stats.log }));
  // Left alone in host mode, the tour takes it back by itself.
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on, 10, 50);
  await page.evaluate(() => (stream.host.idle = 1.5));
  const at = Date.now();
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] nobody at the controls for a while (five minutes; a moment here): the tour has it back`, !s.host.on && s.host.times === 2 && Date.now() - at < 6000 && Date.now() - at > 1000, `${Date.now() - at} ms`);
  // Esc hands back too.
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on, 10, 50);
  await page.keyboard.press('Escape');
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] Esc hands back too`, !s.host.on && s.host.times === 3);
  // A gamepad's Start is H.
  await page.evaluate(() => (window.__pad.buttons[9] = { pressed: true, value: 1 }));
  s = await until(page, (x) => x.host.on, 10, 50);
  await page.evaluate(() => (window.__pad.buttons[9] = { pressed: false, value: 0 }));
  await sleep(300);
  const held = (await look(page)).host.on;
  await page.evaluate(() => (window.__pad.buttons[9] = { pressed: true, value: 1 }));
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  check(`[host] and Start on a gamepad is H`, held && !s.host.on && s.host.times === 4);
  s = await until(page, (x) => x.stats.stops > stops + 2, 60);
  check(`[host] through all of it the walk never left the street, and nothing went wrong`, s.worlds.join() === 'lobby' && s.rides === 0 && s.world === 'lobby' && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ worlds: s.worlds, errors: [...fine(t.errors), ...s.stats.errors].slice(0, 4) }));
  await t.ctx.close();

  // &host=1: it begins in host mode.
  t = await open('stream=1&pace=brisk&host=1', { w: 1280, h: 720 });
  page = t.page;
  await going(page);
  s = await until(page, (x) => x.host.on, 20, 50);
  check(`[host] &host=1 begins with the host walking, in the lobby`, s.host.on && s.state === 'host' && s.stop === 'lobby' && s.where?.zone === 'lobby' && s.tag.seen && s.world === 'lobby', JSON.stringify({ host: s.host, state: s.state, stop: s.stop, zone: s.where?.zone }));
  // (During the whole-screen "Recently changed", H brings the walk straight back.)
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => !x.host.on && x.state !== 'host', 10, 50);
  s = await until(page, (x) => !!x.o.show, 90, 50);
  const showing = !!s.o.show;
  await page.keyboard.press('KeyH');
  s = await until(page, (x) => x.host.on && !x.o.show, 10, 50);
  check(`[host] H while "Recently changed" has the whole screen: the walk is back at once, and it's the host's`, showing && s.host.on && !s.o.show && !s.show.box, JSON.stringify({ showing, host: s.host.on, show: s.o.show }));
  check(`[host] nothing went wrong`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 4)));
  await t.ctx.close();
}

// ------------------------------------------------------------------ its files missing, broken, or odd

if (!skip.includes('broken')) {
  let t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': gone, '**/stream/approved.json': { status: 200, contentType: 'text/html', body: '<!doctype html><p>hello' } } });
  await going(t.page);
  await sleep(4000);
  let s = await until(t.page, (x) => x.stats.stops >= 2, 60);
  check(`[broken] no feed: no panel, the walk has the whole screen, and it goes on`, !s.side.box && !s.show.box && s.o.builds === 0 && !s.o.side && !/\bstream-side\b/.test(s.body) && near(s.canvas.w, 1280, 1) && s.stats.stops >= 2 && s.stats.shows === 0 && !s.next.shown, JSON.stringify({ side: s.side.box, canvas: s.canvas, stops: s.stats.stops }));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // A feed whose first picture is missing, with an entry that says nothing, one without its views marked or its
  // earlier date, and rubbish; and an idea approved.
  const real = feed.entries[0];
  const odd = { entries: [{ ...real, id: 'nopic', image: 'img/not-there-change.jpg' }, { id: 'notext', time: real.time, image: real.image }, { ...real, id: 'whole', before: null, after: null, previous: undefined }, null, 7] };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json(odd), '**/stream/img/not-there-change.jpg': gone, '**/stream/approved.json': json([{ id: 'SF-99', title: 'Sea lions on the floats at Pier 39' }, { id: 'SF-98' }]) } });
  await going(t.page);
  s = await until(t.page, (x) => x.side.in && x.o.builds === 1 && x.side.prints.length === 1, 40);
  const whole = s.side.prints[0];
  check(
    `[broken] a build whose picture is missing is passed over; one without its views marked is shown whole, a date line for each half`,
    s.o.builds === 1 && s.o.build?.id === 'whole' && s.side.what === real.text && whole?.kind === 'whole' && !!whole.mat && whole.mat.w > 300 && s.side.dates.length === 2 && s.side.dates[0].tag === 'before' && s.side.dates[0].when === '' && s.side.dates[1].tag === 'after' && DATE.test(s.side.dates[1].when),
    JSON.stringify({ builds: s.o.builds, id: s.o.build?.id, prints: s.side.prints, dates: s.side.dates.map((d) => `${d.tag} ${d.when}`) }),
  );
  check(`[broken] an approved idea shows as "Up next" at the foot of the panel (text only), and it all still fits`, s.next.shown && s.next.text === 'Up next: Sea lions on the floats at Pier 39' && s.side.box.h <= 720, JSON.stringify(s.next));
  check(`[broken] and nothing's thrown`, fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify([...fine(t.errors), ...s.stats.errors].slice(0, 5)));
  await t.ctx.close();

  // A feed written by somebody else: builds of the office in it (said to be, or just by their words), an address in
  // what was done, something with the building's number on it, and an idea with an address.
  const lines = { office: 'Match the walnut table setting to the walkthrough', words: 'Fit the 17th-floor ping pong room lights', lift: 'Match the brushed steel inside the elevator', number: 'Model the raised canopy address and glass lip', street: 'Polish the brass pulls at 201 Spear', other: 'Reflect the skyline in the glass of 211 Main' };
  const mixed = { entries: [{ ...real, id: 'aaaaaa1', text: lines.office, place: 'office' }, { ...real, id: 'aaaaaa2', text: lines.words }, { ...real, id: 'aaaaaa3', text: lines.lift, place: 'lobby' }, { ...real, id: 'aaaaaa4', text: lines.number }, { ...real, id: 'bbbbbb1', text: lines.street, place: 'lobby' }, { ...real, id: 'bbbbbb2', text: lines.other }] };
  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json(mixed), '**/stream/approved.json': json([{ id: 'SF-97', title: 'A sandwich board outside 201 Spear St' }]) } });
  await going(t.page);
  const texts = new Set();
  const end = Date.now() + 45000;
  let showed = 0;
  while (Date.now() < end && !(texts.size >= 2 && showed >= 2)) {
    s = await look(t.page);
    for (const what of [s.side.what, s.show.what]) if (what) texts.add(what);
    if (s.o.show) showed = Math.max(showed, s.o.show.n);
    await sleep(120);
  }
  const mixedWords = await words(t.page);
  check(
    `[broken] a feed with office builds in it: they're never shown (by where they are, or by their words), beside the walk or over it`,
    s.o.builds === 2 && texts.size === 2 && showed >= 2 && ![...texts].some((x) => upstairs(x) || numbered(x) || [lines.office, lines.words, lines.lift, lines.number].includes(x)),
    JSON.stringify({ builds: s.o.builds, showed, texts: [...texts] }),
  );
  check(
    `[broken] and what was done is shown without the address that was in it; "Up next" too`,
    texts.has('Polish the brass pulls at the lobby') && texts.has('Reflect the skyline in the glass of Main St') && s.next.text === 'Up next: A sandwich board outside the lobby' && addresses(mixedWords).length === 0 && s.stats.errors.length === 0,
    JSON.stringify({ texts: [...texts], next: s.next.text, addresses: addresses(mixedWords).slice(0, 4) }),
  );
  await t.ctx.close();

  t = await open('stream=1&pace=brisk', { w: 1280, h: 720, routes: { '**/stream/feed.json': json({ entries: [] }), '**/stream/approved.json': json([]) } });
  await going(t.page);
  await sleep(2500);
  s = await look(t.page);
  check(`[broken] an empty feed: no panel, nothing over the walk`, !s.side.box && !s.show.box && !s.next.shown && near(s.canvas.w, 1280, 1) && fine(t.errors).length === 0 && s.stats.errors.length === 0, JSON.stringify({ side: s.side.box, canvas: s.canvas }));
  check(`[broken] the strip then runs the whole width of the walk, and the map is still in its corner`, s.banner.seen && near(s.banner.box.w, 1280, 2) && s.banner.tag === BUILDING_NEXT && s.banner.items.join() === 'Bocce courts,Harry Bridges Plaza,Ferry Building' && !s.pill.seen && s.map.seen && s.map.box.x < 1280 * 0.04 && s.map.box.y + s.map.box.h > 720 * 0.95, JSON.stringify({ banner: s.banner.box, map: s.map.box }));
  await t.ctx.close();
}

// ------------------------------------------------------------------ without ?stream=1

if (!skip.includes('normal')) {
  const t = await open('', { w: 1280, h: 800 });
  const { page } = t;
  await enter(page, { start: 'street' });
  await sleep(500);
  const n = await page.evaluate(() => ({
    menu: window.__seen.menu,
    stream: typeof window.stream,
    game: typeof game.stream,
    body: document.body.className,
    tv: typeof game.tv?.update,
    narrator: !!game.narrator,
    auto: game.bocce.auto,
    over: !!document.querySelector('.stream-over, .stream-shield'),
    help: getComputedStyle(document.querySelector('.hud .explore-help') ?? document.body).display,
    start: localStorage.getItem('start'),
    kept: localStorage.getItem('stream-walk'),
    wide: game.renderer.domElement.getBoundingClientRect().width,
    lens: game.camera.fov,
    hush: typeof window.__hush,
    signs: [...window.__drawn].filter((t) => /\b201\b/.test(t)),
    map: !!document.querySelector('.so-map, .so-banner, .so-pill'),
  }));
  check(`[normal] without ?stream=1: the start screen, your choice remembered, and no stream`, n.menu > 0 && n.stream === 'undefined' && n.game === 'undefined' && !/\bstream\b/.test(n.body) && !n.over && n.start === 'street' && n.kept === null, JSON.stringify(n));
  check(`[normal] the game has the whole window and its own lens; the TV and the narrator are there, and bocce is yours to throw`, n.wide === 1280 && n.lens === 50 && n.tv === 'function' && n.narrator && n.auto === false, JSON.stringify(n));
  check(`[normal] none of the stream's code or files is fetched`, !t.asked.some((u) => /\/stream\/|\/Stream[-.]|stream\.css|Overlay|Tour[-.]|Nav[-.]|Minimap|Discreet|Queue[-.]|Brb[-.]|brb-|Maintenance[-.]|Emotes[-.]|Prompts[-.]|\/scripts\/building\//.test(u.slice(ORIGIN.length))), JSON.stringify(t.asked.filter((u) => /stream/i.test(u.slice(ORIGIN.length))).slice(0, 4)));
  check(`[normal] and the street's signs are as they were: the stream's rule about door numbers is the stream's alone`, n.hush === 'undefined' && n.signs.includes('201 SPEAR') && !n.map, JSON.stringify({ hush: n.hush, signs: n.signs }));
  // And the keys are yours.
  const at = await page.evaluate(() => [game.players[game.localSide].walk.pos.x, game.players[game.localSide].walk.pos.z]);
  await page.keyboard.down('KeyW');
  await sleep(900);
  const held = await page.evaluate(() => game.explore.keys.has('KeyW'));
  await page.keyboard.up('KeyW');
  const now = await page.evaluate(() => [game.players[game.localSide].walk.pos.x, game.players[game.localSide].walk.pos.z]);
  check(`[normal] and W walks you`, held && dist(at, now) > 0.5, `moved ${dist(at, now).toFixed(2)} m`);
  check(`[normal] nothing went wrong`, fine(t.errors).length === 0, JSON.stringify(fine(t.errors).slice(0, 5)));
  await t.ctx.close();
}

await browser.close();
done();
